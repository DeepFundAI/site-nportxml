// NPORTXML Local v1.0.1 — Tab 2: Part C Holdings Table & CSV Import, Advanced C.1/C.6/C.7/C.9/C.12 Editor, Part E, Signature & Part F.
import {
  UNIT_TYPES, PAYOFF_PROFILES, MVP_ASSET_CATEGORIES, MVP_ASSET_SET, ISSUER_CATEGORIES, ISSUER_CATEGORY_SET,
  FAIR_VALUE_LEVELS, COUPON_CATEGORIES, LIQUIDITY_CIRCUMSTANCES, PART_F_DOC_TYPES, YES_NO
} from './sec-nport-spec.mjs';
import { ALL_CURRENCIES_WITH_USD, ACTIVE_ISO_COUNTRIES, ACTIVE_ISO_COUNTRY_SET } from './sec-geo-currency.mjs';
import { createEmptyHolding, syncConditionalFields } from './nport-state.mjs';
import { importHoldingsCsv, STARTER_CSV_TEMPLATE } from './csv-codec.mjs';
import { esc, optsHtml, fieldInput, fieldSelect, toggleBox } from './ui-helpers.mjs';

const QUICK_COUNTRIES = ['US', 'GB', 'DE', 'FR', 'CA', 'JP', 'CH', 'IE', 'NL', 'AU', 'SG', 'HK', 'LU', 'KY', 'N/A', ...ACTIVE_ISO_COUNTRIES.filter((c) => !['US', 'GB', 'DE', 'FR', 'CA', 'JP', 'CH', 'IE', 'NL', 'AU', 'SG', 'HK', 'LU', 'KY'].includes(c))];

function shouldOpenHoldingAdv(r, idx, validation) {
  if (r.outOfMvpFlag) return true;
  if (r.otherId || r.otherIdDesc || r.invOthCountry || r.isIncluded80Pct || r.liqLli || r.liqIli || r.liqCircumstance) return true;
  if (r.isRestrictedSec !== 'N' || r.isDefault !== 'N' || r.areIntrstPmntsInArrs !== 'N' || r.isPaidKind !== 'N') return true;
  if (r.isCashCollateral !== 'N' || r.isNonCashCollateral !== 'N' || r.isLoanByFund !== 'N') return true;
  if (!MVP_ASSET_SET.has(r.assetCat) || !ISSUER_CATEGORY_SET.has(r.issuerCat)) return true;
  if (r.invCountry !== 'N/A' && !ACTIVE_ISO_COUNTRY_SET.has(r.invCountry)) return true;
  if (!UNIT_TYPES.includes(r.units) || !FAIR_VALUE_LEVELS.includes(r.fairValLevel) || !PAYOFF_PROFILES.includes(r.payoffProfile)) return true;
  if (r.liquidityMode !== 'NA' && r.liquidityMode !== 'BUCKETS') return true;
  const sc = `holding[${idx + 1}]`;
  return Boolean((validation?.findings || []).some((x) => x.scope === sc));
}

export function renderHoldingsTab(container, filing, markDirty, showNotice, onDownloadTemplate, validation = null) {
  if (!container) return;
  const rows = filing.holdings || [];
  const s = filing.signature;
  const d = filing.partFDoc;

  const rowHtml = rows.map((r, i) => {
    const advOpen = shouldOpenHoldingAdv(r, i, validation);
    const liqDis = r.liquidityMode === 'BUCKETS' ? '' : ' disabled';
    const debtDis = r.includeDebtSec ? '' : ' disabled';
    const cashDis = r.isCashCollateral === 'Y' ? '' : ' disabled';
    const nonCashDis = r.isNonCashCollateral === 'Y' ? '' : ' disabled';
    const loanDis = r.isLoanByFund === 'Y' ? '' : ' disabled';
    return `
    <tr>
      <td data-label="Issuer / Title">
        <div class="cell-stack">
          <input data-h="${i}.name" value="${esc(r.name)}" placeholder="Issuer Name">
          <input data-h="${i}.title" value="${esc(r.title)}" placeholder="Security Title">
          <input data-h="${i}.lei" value="${esc(r.lei)}" placeholder="LEI / RSSD / N/A">
        </div>
      </td>
      <td data-label="IDs">
        <div class="cell-stack">
          <input data-h="${i}.cusip" value="${esc(r.cusip)}" placeholder="CUSIP or N/A">
          <input data-h="${i}.isin" value="${esc(r.isin)}" placeholder="ISIN (12-char)">
          <input data-h="${i}.ticker" value="${esc(r.ticker)}" placeholder="Ticker">
        </div>
      </td>
      <td data-label="Qty / Units">
        <div class="cell-stack">
          <input data-h="${i}.balance" value="${esc(r.balance)}" placeholder="Balance" inputmode="decimal">
          <select data-h="${i}.units" data-rerender="1">${optsHtml(UNIT_TYPES, r.units)}</select>
          ${r.units === 'OU' ? `<input data-h="${i}.descOthUnits" value="${esc(r.descOthUnits)}" placeholder="Other Units Desc">` : ''}
        </div>
      </td>
      <td data-label="FX / Value">
        <div class="cell-stack">
          <select data-h="${i}.curCd" data-rerender="1">${optsHtml(ALL_CURRENCIES_WITH_USD, r.curCd)}</select>
          ${r.curCd !== 'USD' && r.curCd !== 'N/A' ? `<input data-h="${i}.exchangeRt" value="${esc(r.exchangeRt)}" placeholder="FX Rate" inputmode="decimal">` : ''}
          <input data-h="${i}.valUSD" value="${esc(r.valUSD)}" placeholder="valUSD" inputmode="decimal">
          <input data-h="${i}.pctVal" value="${esc(r.pctVal)}" placeholder="pctVal %" inputmode="decimal">
        </div>
      </td>
      <td data-label="Cat / Geo">
        <div class="cell-stack">
          <select data-h="${i}.assetCat" data-rerender="1">${optsHtml(MVP_ASSET_CATEGORIES, r.assetCat)}</select>
          ${r.assetCat === 'OTHER' ? `<input data-h="${i}.assetDesc" value="${esc(r.assetDesc)}" placeholder="Asset Desc">` : ''}
          <select data-h="${i}.issuerCat" data-rerender="1">${optsHtml(ISSUER_CATEGORIES, r.issuerCat)}</select>
          ${r.issuerCat === 'OTHER' ? `<input data-h="${i}.issuerDesc" value="${esc(r.issuerDesc)}" placeholder="Issuer Desc">` : ''}
          <select data-h="${i}.invCountry">${optsHtml(QUICK_COUNTRIES, r.invCountry)}</select>
        </div>
      </td>
      <td data-label="C.7 / FV / C.9">
        <div class="cell-stack">
          <select data-h="${i}.liquidityMode" data-rerender="1">${optsHtml([{ value: 'NA', label: 'C.7 N/A' }, { value: 'BUCKETS', label: 'C.7 Buckets' }], r.liquidityMode)}</select>
          ${r.liquidityMode === 'BUCKETS' ? `<input data-h="${i}.liqHli" value="${esc(r.liqHli)}" placeholder="HLI %" inputmode="decimal"><input data-h="${i}.liqMli" value="${esc(r.liqMli)}" placeholder="MLI %" inputmode="decimal">` : ''}
          <select data-h="${i}.fairValLevel">${optsHtml(FAIR_VALUE_LEVELS, r.fairValLevel)}</select>
          <select data-h="${i}.payoffProfile">${optsHtml(PAYOFF_PROFILES, r.payoffProfile)}</select>
          <label class="toggle-label"><input type="checkbox" data-htog="${i}.includeDebtSec"${r.includeDebtSec ? ' checked' : ''}><span>C.9 Debt</span></label>
          ${r.includeDebtSec ? `<input data-h="${i}.maturityDt" value="${esc(r.maturityDt)}" placeholder="YYYY-MM-DD"><select data-h="${i}.couponKind">${optsHtml(COUPON_CATEGORIES, r.couponKind)}</select><input data-h="${i}.annualizedRt" value="${esc(r.annualizedRt)}" placeholder="Rate %">` : ''}
        </div>
      </td>
      <td data-label="Action">
        <button type="button" class="btn btn-sm btn-danger" data-del-h="${i}">Remove</button>
      </td>
    </tr>
    <tr class="holding-adv-row">
      <td colspan="7" class="holding-adv-cell">
        <details class="details-box holding-adv"${advOpen ? ' open' : ''}>
          <summary>Row #${i + 1} Advanced Part C Fields — C.1 Other ID, C.2/C.5/C.6 Geo &amp; Restricted, C.7 LLI/ILI, C.9 Flags, C.12 Lending &amp; Out-of-MVP</summary>
          <div class="form-grid-4 mt-12">
            <div class="field"><label>C.1 Other ID</label><input data-h="${i}.otherId" value="${esc(r.otherId)}" placeholder="Other Identifier" maxlength="150"></div>
            <div class="field"><label>C.1 Other ID Desc</label><input data-h="${i}.otherIdDesc" value="${esc(r.otherIdDesc)}" placeholder="Other ID Description" maxlength="150"></div>
            <div class="field"><label>C.5.b Other Country</label><select data-h="${i}.invOthCountry">${optsHtml(QUICK_COUNTRIES, r.invOthCountry, true, '— None —')}</select></div>
            <div class="field"><label>C.2.e 80% Basket</label><select data-h="${i}.isIncluded80Pct">${optsHtml(YES_NO, r.isIncluded80Pct, true, '— Omit —')}</select></div>
            <div class="field"><label>C.6 Restricted Sec</label><select data-h="${i}.isRestrictedSec">${optsHtml(YES_NO, r.isRestrictedSec)}</select></div>
            <div class="field"><label>C.7 LLI %</label><input data-h="${i}.liqLli" value="${esc(r.liqLli)}" placeholder="LLI %" inputmode="decimal"${liqDis}></div>
            <div class="field"><label>C.7 ILI %</label><input data-h="${i}.liqIli" value="${esc(r.liqIli)}" placeholder="ILI %" inputmode="decimal"${liqDis}></div>
            <div class="field"><label>C.7.b Circumstance</label><select data-h="${i}.liqCircumstance"${liqDis}>${optsHtml(LIQUIDITY_CIRCUMSTANCES, r.liqCircumstance, true, '— None —')}</select></div>
            <div class="field"><label>C.9 In Default</label><select data-h="${i}.isDefault"${debtDis}>${optsHtml(YES_NO, r.isDefault)}</select></div>
            <div class="field"><label>C.9 Int in Arrears</label><select data-h="${i}.areIntrstPmntsInArrs"${debtDis}>${optsHtml(YES_NO, r.areIntrstPmntsInArrs)}</select></div>
            <div class="field"><label>C.9 Paid-in-Kind</label><select data-h="${i}.isPaidKind"${debtDis}>${optsHtml(YES_NO, r.isPaidKind)}</select></div>
            <div class="field"><label>C.12 Cash Collateral</label><select data-h="${i}.isCashCollateral" data-rerender="1">${optsHtml(YES_NO, r.isCashCollateral)}</select></div>
            <div class="field"><label>C.12 Cash Collat USD</label><input data-h="${i}.cashCollateralVal" value="${esc(r.cashCollateralVal)}" placeholder="Cash Collat USD" inputmode="decimal"${cashDis}></div>
            <div class="field"><label>C.12 Non-Cash Collat</label><select data-h="${i}.isNonCashCollateral" data-rerender="1">${optsHtml(YES_NO, r.isNonCashCollateral)}</select></div>
            <div class="field"><label>C.12 Non-Cash USD</label><input data-h="${i}.nonCashCollateralVal" value="${esc(r.nonCashCollateralVal)}" placeholder="Non-Cash Collat USD" inputmode="decimal"${nonCashDis}></div>
            <div class="field"><label>C.12 Loan By Fund</label><select data-h="${i}.isLoanByFund" data-rerender="1">${optsHtml(YES_NO, r.isLoanByFund)}</select></div>
            <div class="field"><label>C.12 Loan Value USD</label><input data-h="${i}.loanVal" value="${esc(r.loanVal)}" placeholder="On-Loan Value USD" inputmode="decimal"${loanDis}></div>
            <div class="field"><label>Out-of-MVP Flag (Clear to Resolve)</label><input data-h="${i}.outOfMvpFlag" value="${esc(r.outOfMvpFlag)}" placeholder="Empty (MVP compliant)"></div>
          </div>
        </details>
      </td>
    </tr>`;
  }).join('');

  container.innerHTML = `
  <div class="card">
    <div class="card-head">
      <h2>Part C — Portfolio Holdings (&lt;invstOrSecs&gt; · ${rows.length} row(s))</h2>
      <div class="toolbar">
        <label class="btn btn-sm file-label">Import Holdings CSV<input type="file" id="csvUploadInput" accept=".csv,text/csv" class="sr-only"></label>
        <button type="button" class="btn btn-sm" id="btnCsvTplTab2">Download CSV Template</button>
        <button type="button" class="btn btn-primary btn-sm" id="btnAddHolding">+ Add Holding</button>
      </div>
    </div>
    <p class="field-hint">Excel-stripped 7-8 digit numeric CUSIPs are auto-rescued on validation. Non-USD currencies emit <code>&lt;currencyConditional curCd exchangeRt/&gt;</code>. Derivative rows (DCO/DCR/DE/DFE/DIR/DO) are flagged FATAL Out-of-MVP.</p>
    <div class="table-wrap mt-12">
      <table class="stack-mobile">
        <thead><tr><th>Issuer / Title / LEI</th><th>CUSIP / ISIN / Ticker</th><th>Balance / Units</th><th>Currency / USD / %NAV</th><th>Asset / Issuer / Country</th><th>C.7 / FairVal / C.9 Debt</th><th>Action</th></tr></thead>
        <tbody>${rowHtml || '<tr><td colspan="7">No Part C holdings yet. Import CSV, load a preset, or add a holding row.</td></tr>'}</tbody>
      </table>
    </div>
  </div>

  <div class="card">
    <div class="card-head">
      <h2>Part E — Explanatory Notes (&lt;explntrNotes&gt;)</h2>
      ${toggleBox('f.includeNotes', 'Emit Part E Notes', filing.includeNotes)}
    </div>
    ${filing.includeNotes ? `
      <div class="toolbar"><button type="button" class="btn btn-sm" id="btnAddNote">+ Add Note</button></div>
      <div class="mt-12">${(filing.notes || []).map((n, idx) => `
        <div class="subcard"><div class="form-grid">
          ${fieldInput(`n.${idx}.noteItem`, 'Item Ref (e.g. B.1.a, C.2.c)', n.noteItem, { maxLen: 20 })}
          ${fieldInput(`n.${idx}.note`, 'Explanatory Note (<=5000)', n.note, { maxLen: 5000 })}
          <div class="field"><label>Remove</label><button type="button" class="btn btn-sm btn-danger" data-del-n="${idx}">Delete Note</button></div>
        </div></div>`).join('')}
      </div>` : '<p class="field-hint">Optional Part E explanatory notes disabled.</p>'}
  </div>

  <div class="card">
    <div class="card-head"><h2>Signature (&lt;ncom:*&gt;) &amp; Optional Part F Exhibit (&lt;com:document&gt;)</h2></div>
    <div class="form-grid">
      ${fieldInput('s.dateSigned', 'Date Signed (YYYY-MM-DD)', s.dateSigned, { maxLen: 10 })}
      ${fieldInput('s.nameOfApplicant', 'Name of Applicant', s.nameOfApplicant, { maxLen: 150 })}
      ${fieldInput('s.signature', 'Signature (e.g. /s/ Name)', s.signature, { maxLen: 150 })}
      ${fieldInput('s.signerName', 'Signer Name', s.signerName, { maxLen: 150 })}
      ${fieldInput('s.title', 'Signer Title', s.title, { maxLen: 150 })}
    </div>
    <div class="toolbar mt-12">${toggleBox('f.includePartFDoc', 'Emit Part F Base64 Exhibit (<documents>)', filing.includePartFDoc)}</div>
    ${filing.includePartFDoc ? `<div class="subcard mt-12"><div class="form-grid">
      ${fieldInput('d.conformedName', 'EDGAR Filename (<=32 chars .txt/.htm)', d.conformedName, { placeholder: 'partf_schedule.txt', maxLen: 32 })}
      ${fieldSelect('d.conformedDocumentType', 'Document Type', PART_F_DOC_TYPES, d.conformedDocumentType)}
      ${fieldInput('d.description', 'Description (Optional <=255)', d.description, { maxLen: 255 })}
    </div><div class="field mt-12"><label for="d.textContent">Exhibit ASCII Text (Auto Base64-Encoded)</label><textarea id="d.textContent" data-bind="d.textContent">${esc(d.textContent)}</textarea></div></div>` : ''}
  </div>`;

  container.querySelector('#btnCsvTplTab2')?.addEventListener('click', () => onDownloadTemplate(STARTER_CSV_TEMPLATE));
  container.querySelector('#btnAddHolding')?.addEventListener('click', () => { filing.holdings.push(createEmptyHolding()); markDirty(true); });
  container.querySelector('#csvUploadInput')?.addEventListener('change', async (ev) => {
    const file = ev.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = importHoldingsCsv(text);
    if (!res.ok) { showNotice('err', res.error); return; }
    filing.holdings = res.holdings;
    markDirty(true);
    showNotice('warn', `Imported ${res.importedRows} Part C holding row(s) from CSV into browser RAM. Click Validate & Auto-Rescue to reconcile & unlock XML/PDF.`);
  });
  container.querySelectorAll('[data-h]').forEach((el) => {
    const evt = el.tagName === 'SELECT' ? 'change' : 'input';
    el.addEventListener(evt, () => {
      const [idx, key] = el.dataset.h.split('.');
      filing.holdings[Number(idx)][key] = el.value;
      if (el.dataset.rerender) { syncConditionalFields(filing); markDirty(true); } else markDirty(false);
    });
  });
  container.querySelectorAll('[data-htog]').forEach((el) => {
    el.addEventListener('change', () => {
      const [idx, key] = el.dataset.htog.split('.');
      filing.holdings[Number(idx)][key] = el.checked;
      syncConditionalFields(filing);
      markDirty(true);
    });
  });
  container.querySelectorAll('[data-del-h]').forEach((b) => b.addEventListener('click', () => { filing.holdings.splice(Number(b.dataset.delH), 1); markDirty(true); }));
  container.querySelector('#btnAddNote')?.addEventListener('click', () => { filing.notes.push({ noteItem: 'B.1.a', note: '' }); markDirty(true); });
  container.querySelectorAll('[data-del-n]').forEach((b) => b.addEventListener('click', () => { filing.notes.splice(Number(b.dataset.delN), 1); markDirty(true); }));
  container.querySelectorAll('[data-bind]').forEach((el) => {
    const evt = el.tagName === 'SELECT' ? 'change' : 'input';
    el.addEventListener(evt, () => {
      const parts = el.dataset.bind.split('.');
      if (parts[0] === 's') s[parts[1]] = el.value;
      else if (parts[0] === 'd') d[parts[1]] = el.value;
      else if (parts[0] === 'n') filing.notes[Number(parts[1])][parts[2]] = el.value;
      markDirty(false);
    });
  });
  container.querySelectorAll('[data-toggle]').forEach((el) => {
    el.addEventListener('change', () => {
      const [, key] = el.dataset.toggle.split('.');
      filing[key] = el.checked;
      if (key === 'includeNotes' && el.checked && filing.notes.length === 0) filing.notes.push({ noteItem: 'B.1.a', note: '' });
      syncConditionalFields(filing);
      markDirty(true);
    });
  });
}
