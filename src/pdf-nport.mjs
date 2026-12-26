// NPORTXML Local v1.0.1 — Pure-JS A4 Redacted Vector Audit PDF Pack.
// Red top unofficial SEC banner, masked ******** CCC, wrapTextToWidth(535pt) proving maxX1 <= 571.0 pt, line-by-line pagination, keepWithNext, overflow box.
import {
  lineCmd, rectCmd, txtCmd, rightTxtCmd, clipTextToWidth, diagonalWatermarkCmd, wrapTextToWidth, assemblePdf
} from './pdf-primitives.mjs';
import {
  formatUsdScaled8, formatScaled8, redactPiiInText,
  safeSubTypeDisplay, safeLiveTestDisplay, safeCikDisplay, safeIsoDateDisplay
} from './nport-math-pii.mjs';

const MARGIN_L = 24;
const CONTENT_W = 547;
const WRAP_W = 535;
const MAX_Y = 780;
export const PDF_MAX_HOLDINGS = 28;
export const PDF_MAX_NOTES = 16;
export const PDF_MAX_RESCUES = 20;
export const PDF_MAX_FINDINGS = 28;

function createPageCtx(metaLine, statusLabel) {
  const pages = [];
  let cmds = [], y = 86;

  function startPage() {
    cmds = [];
    cmds.push(diagonalWatermarkCmd(42, 540, 18, 'UNOFFICIAL SEC FORM N-PORT AUDIT WORKPAPER'));
    cmds.push('0.76 0.11 0.14 rg', rectCmd(MARGIN_L, 20, CONTENT_W, 18, true), '1 1 1 rg');
    cmds.push(txtCmd('F2', 6.1, MARGIN_L + 8, 32, 'UNOFFICIAL SEC FORM N-PORT v1.13 AUDIT PACK - NOT AFFILIATED WITH THE U.S. SEC OR EDGAR'));
    cmds.push('0.06 0.17 0.31 rg', rectCmd(MARGIN_L, 42, CONTENT_W, 28, true), '1 1 1 rg');
    cmds.push(txtCmd('F2', 8.8, MARGIN_L + 10, 56, 'NPORTXML Local v1.0.1 - SEC Form N-PORT XML v1.13 (Rel 25.1) Redacted Audit Pack'));
    cmds.push(txtCmd('F1', 6.4, MARGIN_L + 10, 66, clipTextToWidth('F1', 6.4, metaLine, 425)));
    cmds.push(rightTxtCmd('F2', 7.1, MARGIN_L + CONTENT_W - 10, 56, `STATUS: ${statusLabel}`), '0 0 0 rg');
    pages.push({ cmds });
    y = 86;
  }

  function ensureSpace(needH) { if (y + needH > MAX_Y) startPage(); }

  function sectionHeader(title, keepNextH = 34) {
    ensureSpace(22 + keepNextH);
    cmds.push('0.90 0.94 0.99 rg', rectCmd(MARGIN_L, y, CONTENT_W, 17, true), '0.07 0.22 0.40 rg');
    cmds.push(txtCmd('F2', 7.6, MARGIN_L + 6, y + 12, clipTextToWidth('F2', 7.6, title, CONTENT_W - 12)), '0 0 0 rg');
    y += 21;
  }

  function drawOverflowBox(text) {
    const wrapped = wrapTextToWidth('F2', 6.5, text, WRAP_W);
    const boxH = wrapped.length * 9.5 + 8;
    ensureSpace(boxH + 4);
    cmds.push('0.99 0.96 0.88 rg', rectCmd(MARGIN_L, y, CONTENT_W, boxH, true));
    cmds.push('0.78 0.45 0.06 RG 0.6 w', rectCmd(MARGIN_L, y, CONTENT_W, boxH, false), '0.48 0.22 0.02 rg');
    for (let i = 0; i < wrapped.length; i += 1) {
      cmds.push(txtCmd('F2', 6.5, MARGIN_L + 6, y + 10 + i * 9.5, clipTextToWidth('F2', 6.5, wrapped[i], WRAP_W)));
    }
    cmds.push('0 0 0 rg');
    y += boxH + 5;
  }

  function drawWrappedLines(font, size, text, colorCmd = '0 0 0 rg', lineH = 9.5) {
    const lines = wrapTextToWidth(font, size, text, WRAP_W);
    if (y + lineH > MAX_Y) startPage();
    cmds.push(colorCmd);
    for (const ln of lines) {
      if (y + lineH > MAX_Y) {
        startPage();
        cmds.push(colorCmd);
      }
      cmds.push(txtCmd(font, size, MARGIN_L + 6, y + Math.max(8, size + 1.5), clipTextToWidth(font, size, ln, WRAP_W)));
      y += lineH;
    }
    cmds.push('0 0 0 rg');
    y += 2;
  }

  function finalize() {
    const total = pages.length;
    return pages.map((p, idx) => {
      const c = p.cmds;
      c.push('1 1 1 rg', rightTxtCmd('F1', 6.8, MARGIN_L + CONTENT_W - 10, 66, `Page ${idx + 1} of ${total}`));
      c.push('0.70 0.75 0.82 RG 0.6 w', lineCmd(MARGIN_L, 794, MARGIN_L + CONTENT_W, 794), '0.28 0.34 0.42 rg');
      c.push(txtCmd('F1', 6.0, MARGIN_L, 805, clipTextToWidth('F1', 6.0, 'Independent browser-local tool (v1.13 / Release 25.1). NOT affiliated with U.S. SEC. Run EDGAR TEST check before LIVE submission.', CONTENT_W)));
      c.push(txtCmd('F1', 6.0, MARGIN_L, 814, clipTextToWidth('F1', 6.0, 'CCC masked (********) and free-text PII redacted; valid CIK/LEI/CUSIP/ISIN/amounts/ISO dates preserved. Out-of-MVP: C.11 derivs, C.10 repos, Part D.', CONTENT_W)));
      return c.join('\n');
    });
  }

  startPage();
  return { get cmds() { return cmds; }, get y() { return y; }, set y(v) { y = v; }, ensureSpace, sectionHeader, drawOverflowBox, drawWrappedLines, finalize };
}

export function buildNportAuditPdfBytes(validation) {
  const v = validation || {};
  const f = v.filing || {};
  const ro = v.redactOpts || {};
  const s = v.summary || {};
  const subType = safeSubTypeDisplay(f.header?.submissionType);
  const mode = safeLiveTestDisplay(f.header?.liveTestFlag);
  const cik = safeCikDisplay(f.header?.cik);
  const repDate = safeIsoDateDisplay(f.partA?.repPdDate);
  const metaLine = `${subType} (${mode}) | Filer CIK ${cik} | RepDate ${repDate} | Conf:${f.header?.isConfidential ? 'true' : 'false'} | CCC: ********`;
  const ctx = createPageCtx(metaLine, v.status || 'EMPTY');
  let secNo = 1;

  ctx.sectionHeader(`${secNo++}. Filing Overview, Part A & Exact BigInt Decimal NAV Reconciliation`, 116);
  const kpis = [
    ['Submission & Mode', `${subType} | ${mode} | Confidential: ${f.header?.isConfidential ? 'true' : 'false'}${f.header?.accessionNumber ? ` | Acc: ${f.header.accessionNumber}` : ''}`],
    ['Registrant Legal Name', redactPiiInText(f.partA?.regName || 'MISSING', ro)],
    ['Registrant CIK & LEI', `CIK ${cik} | LEI ${f.partA?.regLei || 'MISSING'} | File ${f.partA?.regFileNumber || 'MISSING'}`],
    ['Series & Period', `${redactPiiInText(f.partA?.seriesName || 'MISSING', ro)} | FYE ${safeIsoDateDisplay(f.partA?.repPdEnd)} | AsOf ${repDate}`],
    ['B.1 Assets / Liabs', `Assets ${formatUsdScaled8(s.totAssetsScaled8)} | Liabs ${formatUsdScaled8(s.totLiabsScaled8)} | NAV ${formatUsdScaled8(s.netAssetsScaled8)}`],
    ['Part C & Cash Sum', `Holdings: ${s.holdingCount || 0} | SUM(valUSD) ${formatUsdScaled8(s.sumValUsdScaled8)} | Cash ${formatUsdScaled8(s.cashScaled8)}`],
    ['Audit Gate & CCC', `SUM(pctVal) ${formatScaled8(s.sumPctValScaled8, 2, 4)}% | FATAL: ${v.fatalCount || 0} | WARN: ${v.warnCount || 0} | CCC ********`],
    ['Version & Scope', 'NPORTXML Local v1.0.1 | Browser-Local 5-XSD | PII Redacted']
  ];
  for (let i = 0; i < kpis.length; i += 2) {
    ctx.ensureSpace(24);
    for (let col = 0; col < 2 && i + col < kpis.length; col += 1) {
      const [label, val] = kpis[i + col];
      const bx = MARGIN_L + col * 276;
      ctx.cmds.push('0.96 0.97 0.99 rg', rectCmd(bx, ctx.y, 270, 21, true), '0.82 0.86 0.92 RG 0.4 w', rectCmd(bx, ctx.y, 270, 21, false));
      ctx.cmds.push('0.30 0.36 0.46 rg', txtCmd('F2', 6.1, bx + 5, ctx.y + 8, label));
      ctx.cmds.push('0.05 0.08 0.14 rg', txtCmd('F1', 6.8, bx + 5, ctx.y + 17, clipTextToWidth('F1', 6.8, val, 260)));
    }
    ctx.y += 24;
  }

  ctx.sectionHeader(`${secNo++}. Part C Portfolio Holdings (${(f.holdings || []).length} total)`, 34);
  const holdings = f.holdings || [];
  for (const [idx, h] of holdings.slice(0, PDF_MAX_HOLDINGS).entries()) {
    const curInfo = h.curCd === 'USD' || h.curCd === 'N/A' ? h.curCd : `${h.curCd}@${h.exchangeRt}`;
    const line = `#${idx + 1} ${redactPiiInText(h.name || '-', ro)} (${redactPiiInText(h.title || '-', ro)}) | CUSIP:${h.cusip || '-'} | ISIN:${h.isin || '-'} | Cat:${h.assetCat}/${h.issuerCat} | ${h.balance} ${h.units} | ${curInfo} | USD ${h.valUSD} (${h.pctVal}%) | Ctry:${h.invCountry} | FV:${h.fairValLevel}${h.includeDebtSec ? ` | Debt:${h.maturityDt} ${h.annualizedRt}%` : ''}`;
    ctx.drawWrappedLines('F1', 6.4, line);
  }
  if (holdings.length > PDF_MAX_HOLDINGS) {
    ctx.drawOverflowBox(`Truncated ${holdings.length - PDF_MAX_HOLDINGS} additional Part C holding rows in PDF summary; download the Redacted Audit CSV for the complete schedule.`);
  }

  if ((f.includeNotes && (f.notes || []).length > 0) || f.includePartFDoc) {
    ctx.sectionHeader(`${secNo++}. Part E Explanatory Notes & Part F Exhibit`, 24);
    if (f.includeNotes) {
      const notes = f.notes || [];
      for (const n of notes.slice(0, PDF_MAX_NOTES)) {
        ctx.drawWrappedLines('F1', 8.5, `[${n.noteItem}] ${redactPiiInText(n.note, ro)}`, '0 0 0 rg', 13.0);
      }
      if (notes.length > PDF_MAX_NOTES) {
        ctx.drawOverflowBox(`Truncated ${notes.length - PDF_MAX_NOTES} additional Part E explanatory note(s) in PDF summary; inspect the compiled Form N-PORT XML for all ${notes.length} notes.`);
      }
    }
    if (f.includePartFDoc) {
      ctx.drawWrappedLines('F1', 6.5, `Part F Exhibit: ${f.partFDoc?.conformedName || '-'} (${f.partFDoc?.conformedDocumentType || '-'}) - ${redactPiiInText(f.partFDoc?.description || '', ro)}`);
    }
  }

  if ((v.rescues || []).length > 0) {
    ctx.sectionHeader(`${secNo++}. Auditable Unicode & Format Auto-Rescue Log (${v.rescues.length})`, 24);
    for (const r of v.rescues.slice(0, PDF_MAX_RESCUES)) {
      ctx.drawWrappedLines('F1', 6.4, `[${r.code}] ${r.scope}.${r.field}: "${redactPiiInText(r.before, ro)}" -> "${redactPiiInText(r.after, ro)}" (${r.note})`);
    }
    if (v.rescues.length > PDF_MAX_RESCUES) ctx.drawOverflowBox(`Truncated ${v.rescues.length - PDF_MAX_RESCUES} additional auto-rescue log entries.`);
  }

  ctx.sectionHeader(`${secNo++}. 5-XSD Validation Findings (${v.fatalCount || 0} FATAL / ${v.warnCount || 0} WARN)`, 24);
  if ((v.findings || []).length === 0) {
    ctx.drawWrappedLines('F2', 6.8, 'PASS: 0 FATAL / 0 WARN across SEC Form N-PORT v1.13 5-XSD structural, conditional, and BigInt Decimal checks.', '0.04 0.45 0.25 rg');
  } else {
    for (const item of v.findings.slice(0, PDF_MAX_FINDINGS)) {
      const col = item.severity === 'FATAL' ? '0.70 0.08 0.14 rg' : '0.58 0.34 0.02 rg';
      ctx.drawWrappedLines('F1', 6.5, `[${item.severity}] ${item.code} (${item.scope}.${item.field}): ${item.message}`, col);
    }
    if (v.findings.length > PDF_MAX_FINDINGS) ctx.drawOverflowBox(`Truncated ${v.findings.length - PDF_MAX_FINDINGS} additional findings; see Redacted Audit CSV for complete list.`);
  }
  return assemblePdf(ctx.finalize());
}
