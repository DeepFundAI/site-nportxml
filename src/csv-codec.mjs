// NPORTXML Local v1.0.1 — RFC-4180 Holdings CSV Importer, Starter Template & Redacted Formula-Safe Audit CSV Exporter.
import { csvCell, redactPiiInText, safeCikDisplay, safeSubTypeDisplay, formatUsdScaled8, formatScaled8 } from './nport-math-pii.mjs';
import { createEmptyHolding } from './nport-state.mjs';

export function parseCsvRows(text) {
  const clean = String(text ?? '').replace(/^\uFEFF/, '');
  const rows = [];
  let row = [], cell = '', inQuotes = false;
  for (let i = 0; i < clean.length; i += 1) {
    const ch = clean[i];
    if (inQuotes) {
      if (ch === '"') {
        if (clean[i + 1] === '"') { cell += '"'; i += 1; }
        else inQuotes = false;
      } else cell += ch;
    } else if (ch === '"' && cell.length === 0) {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell); cell = '';
    } else if (ch === '\r') {
      if (clean[i + 1] === '\n') i += 1;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else if (ch === '\n') {
      row.push(cell); rows.push(row); row = []; cell = '';
    } else cell += ch;
  }
  if (inQuotes) {
    return { ok: false, error: 'Malformed CSV: unclosed double quote before end of file.' };
  }
  if (cell.length > 0 || row.length > 0) { row.push(cell); rows.push(row); }
  return { ok: true, rows: rows.filter((r) => r.some((c) => String(c).trim() !== '')) };
}

function normKey(s) {
  return String(s ?? '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
}

const COL_ALIASES = {
  name: ['name', 'issuer_name', 'issuer'],
  lei: ['lei', 'issuer_lei'],
  title: ['title', 'security_title', 'issue_title'],
  cusip: ['cusip'],
  isin: ['isin'],
  ticker: ['ticker', 'symbol'],
  otherId: ['other_id', 'other_identifier'],
  otherIdDesc: ['other_id_desc', 'other_desc'],
  balance: ['balance', 'quantity', 'shares', 'par'],
  units: ['units', 'unit_type'],
  descOthUnits: ['desc_oth_units', 'other_units_desc'],
  curCd: ['cur_cd', 'currency', 'curr'],
  exchangeRt: ['exchange_rt', 'exchange_rate', 'fx_rate'],
  valUSD: ['val_usd', 'valusd', 'market_value_usd', 'value_usd'],
  pctVal: ['pct_val', 'pctval', 'pct_nav', 'weight_pct'],
  isIncluded80Pct: ['is_included_80pct', 'included_80pct', 'basket_80'],
  payoffProfile: ['payoff_profile', 'payoff'],
  assetCat: ['asset_cat', 'asset_category'],
  assetDesc: ['asset_desc', 'asset_other_desc'],
  issuerCat: ['issuer_cat', 'issuer_category'],
  issuerDesc: ['issuer_desc', 'issuer_other_desc'],
  invCountry: ['inv_country', 'country'],
  invOthCountry: ['inv_oth_country', 'other_country'],
  isRestrictedSec: ['is_restricted_sec', 'is_restricted', 'restricted'],
  liquidityMode: ['liquidity_mode', 'liq_mode'],
  liqHli: ['liq_hli', 'hli_pct'],
  liqMli: ['liq_mli', 'mli_pct'],
  liqLli: ['liq_lli', 'lli_pct'],
  liqIli: ['liq_ili', 'ili_pct'],
  liqCircumstance: ['liq_circumstance', 'circumstances'],
  fairValLevel: ['fair_val_level', 'fair_value_level', 'fv_level'],
  includeDebtSec: ['include_debt_sec', 'include_debt', 'is_debt'],
  maturityDt: ['maturity_dt', 'maturity_date'],
  couponKind: ['coupon_kind', 'coupon_type'],
  annualizedRt: ['annualized_rt', 'coupon_rate', 'annualized_rate'],
  isDefault: ['is_default'],
  areIntrstPmntsInArrs: ['are_intrst_pmnts_in_arrs', 'in_arrears'],
  isPaidKind: ['is_paid_kind', 'is_pik'],
  isCashCollateral: ['is_cash_collateral', 'is_cash_collat'],
  cashCollateralVal: ['cash_collateral_val', 'cash_collat_val'],
  isNonCashCollateral: ['is_non_cash_collateral', 'is_noncash_collat'],
  nonCashCollateralVal: ['non_cash_collateral_val', 'noncash_collat_val'],
  isLoanByFund: ['is_loan_by_fund', 'is_loan'],
  loanVal: ['loan_val', 'on_loan_val'],
  notDissem: ['not_dissem', 'part_d'],
  derivCat: ['deriv_cat', 'derivative_cat'],
  repoFlag: ['repo_flag', 'is_repo'],
  isConvertible: ['is_convertible', 'is_convrtbl'],
  isMandatoryConvertible: ['is_mandatory_convrtbl', 'is_mandatory_convertible'],
  isContingentConvertible: ['is_contngt_convrtbl', 'is_contingent_convertible']
};

export function importHoldingsCsv(csvText) {
  const parsed = parseCsvRows(csvText);
  if (!parsed.ok) return parsed;
  const rows = parsed.rows;
  if (rows.length < 2) return { ok: false, error: 'CSV requires a header row and at least 1 holding row.' };
  const headers = rows[0].map(normKey);
  const idxOf = (key) => {
    for (const a of COL_ALIASES[key] || [key]) {
      const i = headers.indexOf(a);
      if (i !== -1) return i;
    }
    return -1;
  };
  const get = (r, key) => { const i = idxOf(key); return i >= 0 ? String(r[i] ?? '').trim() : ''; };
  const holdings = [];
  for (let i = 1; i < rows.length; i += 1) {
    const r = rows[i];
    const h = createEmptyHolding();
    for (const k of ['name', 'lei', 'title', 'cusip', 'isin', 'ticker', 'otherId', 'otherIdDesc', 'balance', 'units', 'descOthUnits', 'curCd', 'exchangeRt', 'valUSD', 'pctVal', 'isIncluded80Pct', 'payoffProfile', 'assetCat', 'assetDesc', 'issuerCat', 'issuerDesc', 'invCountry', 'invOthCountry', 'isRestrictedSec', 'liqHli', 'liqMli', 'liqLli', 'liqIli', 'liqCircumstance', 'fairValLevel', 'maturityDt', 'couponKind', 'annualizedRt', 'isDefault', 'areIntrstPmntsInArrs', 'isPaidKind', 'isCashCollateral', 'cashCollateralVal', 'isNonCashCollateral', 'nonCashCollateralVal', 'isLoanByFund', 'loanVal']) {
      const v = get(r, k);
      if (v) h[k] = v;
    }
    const rawLm = get(r, 'liquidityMode');
    const lm = rawLm.toUpperCase();
    if (!lm) {
      h.liquidityMode = (h.liqHli || h.liqMli || h.liqLli || h.liqIli) ? 'BUCKETS' : 'NA';
    } else if (lm === 'NA' || lm === 'N/A') {
      h.liquidityMode = 'NA';
    } else if (lm === 'BUCKETS') {
      h.liquidityMode = 'BUCKETS';
    } else {
      return { ok: false, error: `CSV row ${i + 1}: invalid liq_mode "${rawLm}" (allowed: NA, N/A, BUCKETS, or blank).` };
    }
    const rawDebt = get(r, 'includeDebtSec');
    const dFlag = rawDebt.toLowerCase();
    if (!dFlag) {
      h.includeDebtSec = Boolean(h.maturityDt && h.maturityDt.toUpperCase() !== 'N/A');
    } else if (['1', 'true', 'y', 'yes'].includes(dFlag)) {
      h.includeDebtSec = true;
    } else if (['0', 'false', 'n', 'no'].includes(dFlag)) {
      h.includeDebtSec = false;
    } else {
      return { ok: false, error: `CSV row ${i + 1}: invalid include_debt "${rawDebt}" (allowed: Y/N, true/false, 1/0, or blank).` };
    }
    const oom = [];
    if (/^(1|true|y|yes)$/i.test(get(r, 'notDissem'))) oom.push('Part D notDissem');
    if (get(r, 'derivCat')) oom.push(`C.11 derivative (${get(r, 'derivCat')})`);
    if (/^(1|true|y|yes)$/i.test(get(r, 'repoFlag'))) oom.push('C.10 repurchase agreement');
    if (/^(1|true|y|yes)$/i.test(get(r, 'isConvertible'))) oom.push('C.9 convertible debt');
    if (/^(1|true|y|yes)$/i.test(get(r, 'isMandatoryConvertible'))) oom.push('C.9 mandatory convertible debt');
    if (/^(1|true|y|yes)$/i.test(get(r, 'isContingentConvertible'))) oom.push('C.9 contingent convertible debt');
    if (oom.length) h.outOfMvpFlag = oom.join('; ');
    holdings.push(h);
  }
  return { ok: true, holdings, importedRows: holdings.length };
}

export const STARTER_CSV_TEMPLATE = [
  'name,lei,title,cusip,isin,ticker,balance,units,cur_cd,exchange_rt,val_usd,pct_val,payoff_profile,asset_cat,issuer_cat,inv_country,is_restricted_sec,liq_mode,liq_hli,fair_val_level,include_debt,maturity_dt,coupon_kind,annualized_rt,is_loan,loan_val',
  'Example Global Equity Corp,5493001KJTIIGC8Y1R12,Common Stock,037833100,US0378331005,EXMP,10000,NS,USD,,1200000.00,68.571429,Long,EC,CORP,US,N,BUCKETS,100,1,N,,,,,',
  'Euro Sovereign Treasury,N/A,2.50% Sovereign Bond 2030,N/A,DE0001102507,,400000,PA,EUR,1.0850,434000.00,24.800000,Long,DBT,NUSS,DE,N,NA,,2,Y,2030-08-15,Fixed,2.500,N,',
  'US Treasury Bill 90D,N/A,Treasury Bill 2027-02-28,912797AA1,US912797AA12,,116000,PA,USD,,116000.00,6.628571,Long,STIV,UST,US,N,BUCKETS,100,2,N,,,,,'
].join('\r\n') + '\r\n';

export function buildRedactedAuditCsv(validation) {
  const v = validation || {};
  const f = v.filing || {};
  const ro = v.redactOpts || {};
  const s = v.summary || {};
  const st = safeSubTypeDisplay(f.header?.submissionType);
  const cik = safeCikDisplay(f.header?.cik);
  const lines = [
    ['Section', 'Index', 'SubType', 'FilerCIK', 'CCC_Masked', 'Code_or_Cat', 'Identifier', 'Title_or_Field', 'Currency', 'ValUSD_or_Amt', 'PctVal', 'Country', 'Details'].map(csvCell).join(',')
  ];
  lines.push(['Summary', 1, st, cik, '********', 'NAV_RECON', f.partA?.regLei || '', 'totAssets/totLiabs/netAssets', 'USD', `${formatUsdScaled8(s.totAssetsScaled8)} / ${formatUsdScaled8(s.totLiabsScaled8)} / ${formatUsdScaled8(s.netAssetsScaled8)}`, `${formatScaled8(s.sumPctValScaled8, 2, 4)}%`, f.partA?.isForeignRegistrant ? f.partA?.regCountry : f.partA?.regState, `Holdings:${s.holdingCount || 0} Cash:${formatUsdScaled8(s.cashScaled8)}`].map(csvCell).join(','));
  (f.holdings || []).forEach((h, i) => {
    const rawIdent = h.cusip !== 'N/A' ? h.cusip : (h.isin || h.ticker || h.otherId);
    const safeIdent = redactPiiInText(rawIdent, ro);
    const safeDetails = redactPiiInText(`Units:${h.units} FV:${h.fairValLevel} Debt:${h.includeDebtSec ? 'Y' : 'N'}`, ro);
    lines.push(['PartC', i + 1, st, cik, '********', `${h.assetCat}/${h.issuerCat}`, safeIdent, redactPiiInText(`${h.name} - ${h.title}`, ro), h.curCd, h.valUSD, h.pctVal, h.invCountry, safeDetails].map(csvCell).join(','));
  });
  (v.findings || []).forEach((item, i) => {
    lines.push(['Finding', i + 1, st, cik, '********', item.severity, item.code, `${item.scope}.${item.field}`, '', '', '', '', redactPiiInText(item.message, ro)].map(csvCell).join(','));
  });
  return lines.join('\r\n') + '\r\n';
}
