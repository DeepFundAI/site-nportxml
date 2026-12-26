// NPORTXML Local v1.0.1 — Auditable Unicode & Format Auto-Rescue (Never Silently Strips Residual Non-ASCII).
import { tryRescueDecimal24, tryRescueIsoDate, maskCcc } from './nport-math-pii.mjs';
import { normalizeUsStateCode } from './sec-geo-currency.mjs';
import { syncConditionalFields } from './nport-state.mjs';

export function rescueText(raw) {
  const original = String(raw ?? '');
  const after = original
    .replace(/^\uFEFF/, '')
    .replace(/[\u200B-\u200D\u2060]/g, '')
    .replace(/\u00A0/g, ' ')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014\u2212]/g, '-')
    .trim();
  return { after, changed: after !== original };
}

function logRescue(rescues, code, scope, field, before, after, note, isSecret = false) {
  rescues.push({
    code, scope, field,
    before: isSecret ? maskCcc(before) : String(before ?? ''),
    after: isSecret ? maskCcc(after) : String(after ?? ''),
    note
  });
}

function applyText(obj, key, scope, rescues, upper = false) {
  const before = String(obj[key] ?? '');
  const { after } = rescueText(before);
  const fin = upper ? after.toUpperCase() : after;
  if (fin !== before) {
    obj[key] = fin;
    logRescue(rescues, 'TEXT_RESCUE', scope, key, before, fin, upper ? 'Normalized Unicode/whitespace & uppercased' : 'Normalized Unicode quotes/dashes/whitespace');
  }
}

function applyDec(obj, key, scope, rescues, opts = {}) {
  const before = String(obj[key] ?? '');
  if (!before.trim()) { obj[key] = ''; return; }
  const r = tryRescueDecimal24(before, opts);
  if (r.ok && r.changed) {
    obj[key] = r.canonical;
    logRescue(rescues, 'DECIMAL_RESCUE', scope, key, before, r.canonical, 'Normalized currency/commas/decimal format');
  } else {
    applyText(obj, key, scope, rescues);
  }
}

function applyDate(obj, key, scope, rescues, opts = {}) {
  const before = String(obj[key] ?? '');
  if (!before.trim()) { obj[key] = ''; return; }
  const r = tryRescueIsoDate(before, opts);
  if (r.ok && r.changed) {
    obj[key] = r.canonical;
    logRescue(rescues, 'DATE_RESCUE', scope, key, before, r.canonical, 'Normalized date to YYYY-MM-DD');
  } else {
    applyText(obj, key, scope, rescues);
  }
}

function applyCik(obj, key, scope, rescues) {
  const before = String(obj[key] ?? '');
  const t = rescueText(before).after;
  if (/^\d{1,10}$/.test(t)) {
    const padded = t.padStart(10, '0');
    if (padded !== before) {
      obj[key] = padded;
      logRescue(rescues, 'CIK_PAD', scope, key, before, padded, 'Zero-padded CIK to 10 digits');
    }
  } else if (t !== before) {
    obj[key] = t;
    logRescue(rescues, 'TEXT_RESCUE', scope, key, before, t, 'Trimmed CIK whitespace');
  }
}

export function rescueNportFiling(filing) {
  const f = structuredClone(filing);
  const rescues = [];
  syncConditionalFields(f);

  const h = f.header;
  applyCik(h, 'cik', 'header', rescues);
  // CCC: NEVER trim inner spaces; only strip BOM/zero-width so 8-space CCC still fails FATAL!
  if (/^\uFEFF|[\u200B-\u200D\u2060]/.test(String(h.ccc ?? ''))) {
    const b = String(h.ccc ?? '');
    h.ccc = b.replace(/^\uFEFF/, '').replace(/[\u200B-\u200D\u2060]/g, '');
    logRescue(rescues, 'CCC_BOM_RESCUE', 'header', 'ccc', b, h.ccc, 'Removed invisible BOM/zero-width from CCC', true);
  }
  applyText(h, 'accessionNumber', 'header', rescues);
  applyText(h, 'fileNumber', 'header', rescues, true);
  applyText(h, 'contactName', 'header', rescues);
  applyText(h, 'contactPhone', 'header', rescues);
  if (h.includeContact && /^\+\d/.test(String(h.contactPhone ?? ''))) {
    const rawPhone = String(h.contactPhone);
    const body = rawPhone.slice(1);
    const rescuedPhone = (`00${body}`).length <= 20 ? `00${body}` : body;
    h.contactPhone = rescuedPhone;
    logRescue(rescues, 'PHONE_PREFIX_RESCUE', 'header', 'contactPhone', rawPhone, rescuedPhone, 'Replaced leading + with EDGAR_PHONE_TYPE-safe international prefix');
  }
  applyText(h, 'contactEmail', 'header', rescues);
  h.notificationEmails = (h.notificationEmails || []).map((em, i) => {
    const { after, changed } = rescueText(em);
    if (changed) logRescue(rescues, 'TEXT_RESCUE', 'header', `notificationEmails[${i}]`, em, after, 'Normalized email whitespace');
    return after;
  });
  applyText(h, 'seriesId', 'header', rescues, true);
  applyText(h, 'classIds', 'header', rescues, true);

  const a = f.partA;
  applyText(a, 'regName', 'partA', rescues);
  applyText(a, 'regFileNumber', 'partA', rescues, true);
  applyCik(a, 'regCik', 'partA', rescues);
  applyText(a, 'regLei', 'partA', rescues, true);
  applyText(a, 'regStreet1', 'partA', rescues);
  applyText(a, 'regStreet2', 'partA', rescues);
  applyText(a, 'regCity', 'partA', rescues);
  if (!a.isForeignRegistrant) {
    const norm = normalizeUsStateCode(a.regState);
    if (norm !== a.regState) { logRescue(rescues, 'US_STATE_ISO', 'partA', 'regState', a.regState, norm, 'Normalized US state to ISO US-XX'); a.regState = norm; }
  } else {
    applyText(a, 'regCountry', 'partA', rescues, true);
  }
  applyText(a, 'regZipOrPostalCode', 'partA', rescues);
  applyText(a, 'regPhone', 'partA', rescues);
  applyText(a, 'seriesName', 'partA', rescues);
  applyText(a, 'seriesId', 'partA', rescues, true);
  applyText(a, 'seriesLei', 'partA', rescues, true);
  applyDate(a, 'repPdEnd', 'partA', rescues, { minYear: 1980, maxYear: 2500 });
  applyDate(a, 'repPdDate', 'partA', rescues, { minYear: 1980, maxYear: 2500 });

  const b = f.partB;
  applyDec(b, 'totAssets', 'partB', rescues, { allowNegative: true });
  applyDec(b, 'totLiabs', 'partB', rescues, { allowNegative: false });
  applyDec(b, 'netAssets', 'partB', rescues, { allowNegative: true });
  for (const k of ['assetsAttrMiscSec', 'assetsInvested', 'amtPayOneYrBanksBorr', 'amtPayOneYrCtrldComp', 'amtPayOneYrOthAffil', 'amtPayOneYrOther', 'amtPayAftOneYrBanksBorr', 'amtPayAftOneYrCtrldComp', 'amtPayAftOneYrOthAffil', 'amtPayAftOneYrOther', 'delayDeliv', 'standByCommit', 'liquidPref', 'cshNotRptdInCorD']) {
    applyDec(b, k, 'partB', rescues, { allowNegative: false });
  }
  applyText(b, 'returnClassId', 'partB', rescues, true);
  for (const k of ['rtn1', 'rtn2', 'rtn3']) applyDec(b, k, 'partB', rescues, { allowNegative: true, allowNA: true });
  for (const k of ['othMon1Gain', 'othMon1Appr', 'othMon2Gain', 'othMon2Appr', 'othMon3Gain', 'othMon3Appr', 'mon1Sales', 'mon1Reinv', 'mon2Sales', 'mon2Reinv', 'mon3Sales', 'mon3Reinv']) {
    applyDec(b, k, 'partB', rescues, { allowNegative: true, allowNA: true });
  }
  for (const k of ['mon1Redemp', 'mon2Redemp', 'mon3Redemp']) applyDec(b, k, 'partB', rescues, { allowNegative: false, allowNA: true });
  if (b.includeLiquidInvst) {
    applyDec(b, 'highlyLiquidInvst', 'partB', rescues, { allowNegative: true, allowNA: true });
    applyText(b, 'daysOfHolding', 'partB', rescues, true);
    applyDec(b, 'rptPdChangeVal', 'partB', rescues, { allowNegative: false, allowNA: true });
  }
  if (b.includeNamesRule) {
    applyText(b, 'namesRuleTerm', 'partB', rescues);
    applyText(b, 'namesRuleDef', 'partB', rescues);
    applyDec(b, 'fundsEightyPercentBasket', 'partB', rescues, { allowNegative: false, allowNA: true });
  }

  for (const [idx, r] of (f.holdings || []).entries()) {
    const sc = `holding[${idx + 1}]`;
    applyText(r, 'name', sc, rescues);
    applyText(r, 'lei', sc, rescues, true);
    applyText(r, 'title', sc, rescues);
    const rawCusip = String(r.cusip ?? '');
    const cleanCusip = rescueText(rawCusip).after.toUpperCase();
    if (/^\d{7,8}$/.test(cleanCusip)) {
      r.cusip = cleanCusip.padStart(9, '0');
      logRescue(rescues, 'CUSIP_LEADING_ZERO_RESCUE', sc, 'cusip', rawCusip, r.cusip, 'Restored Excel-stripped leading zero(s) on numeric CUSIP');
    } else if (cleanCusip !== rawCusip) {
      r.cusip = cleanCusip;
      logRescue(rescues, 'TEXT_RESCUE', sc, 'cusip', rawCusip, cleanCusip, 'Normalized CUSIP casing/whitespace');
    }
    applyText(r, 'isin', sc, rescues, true);
    applyText(r, 'ticker', sc, rescues, true);
    applyText(r, 'otherId', sc, rescues);
    applyText(r, 'otherIdDesc', sc, rescues);
    applyDec(r, 'balance', sc, rescues, { allowNegative: true, allowNA: true });
    applyText(r, 'units', sc, rescues, true);
    applyText(r, 'descOthUnits', sc, rescues);
    applyText(r, 'curCd', sc, rescues, true);
    if (r.curCd !== 'USD' && r.curCd !== 'N/A') applyDec(r, 'exchangeRt', sc, rescues, { allowNegative: true, allowNA: true });
    applyDec(r, 'valUSD', sc, rescues, { allowNegative: true, allowNA: true });
    applyDec(r, 'pctVal', sc, rescues, { allowNegative: true, allowNA: true });
    applyText(r, 'assetCat', sc, rescues, true);
    applyText(r, 'assetDesc', sc, rescues);
    applyText(r, 'issuerCat', sc, rescues, true);
    applyText(r, 'issuerDesc', sc, rescues);
    applyText(r, 'invCountry', sc, rescues, true);
    applyText(r, 'invOthCountry', sc, rescues, true);
    for (const k of ['liqHli', 'liqMli', 'liqLli', 'liqIli']) applyDec(r, k, sc, rescues, { allowNegative: false });
    if (r.includeDebtSec) {
      applyDate(r, 'maturityDt', sc, rescues, { minYear: 1980, maxYear: 9999, allowNA: true });
      applyDec(r, 'annualizedRt', sc, rescues, { allowNegative: true, allowNA: true });
    }
    if (r.isCashCollateral === 'Y') applyDec(r, 'cashCollateralVal', sc, rescues, { allowNegative: true });
    if (r.isNonCashCollateral === 'Y') applyDec(r, 'nonCashCollateralVal', sc, rescues, { allowNegative: true });
    if (r.isLoanByFund === 'Y') applyDec(r, 'loanVal', sc, rescues, { allowNegative: true });
  }
  for (const [idx, n] of (f.notes || []).entries()) {
    applyText(n, 'noteItem', `note[${idx + 1}]`, rescues);
    applyText(n, 'note', `note[${idx + 1}]`, rescues);
  }
  applyDate(f.signature, 'dateSigned', 'signature', rescues, { minYear: 1980, maxYear: 2500 });
  for (const k of ['nameOfApplicant', 'signature', 'signerName', 'title']) applyText(f.signature, k, 'signature', rescues);
  if (f.includePartFDoc) {
    applyText(f.partFDoc, 'conformedName', 'partF', rescues);
    applyText(f.partFDoc, 'conformedDocumentType', 'partF', rescues, true);
    applyText(f.partFDoc, 'description', 'partF', rescues);
  }
  return { statePatch: f, rescues };
}
