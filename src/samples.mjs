// NPORTXML Local v1.0.0 — 4 Compliant Synthetic Presets (RFC 2606 @example.com, Masked Demo CCC, .NET 5-XSD Verified).
import { createEmptyFiling, createEmptyHolding } from './nport-state.mjs';

export const PRESET_META = Object.freeze([
  { id: 'nport_p_equity', label: '1. NPORT-P — US Equity / ETF + B.11 Names Rule' },
  { id: 'nport_p_debt_fx', label: '2. NPORT-P — Debt + Non-USD (EUR currencyConditional)' },
  { id: 'nport_np_partf', label: '3. NPORT-NP — Confidential + Foreign + Part E & Part F' },
  { id: 'nport_pa_amend', label: '4. NPORT-P/A — Amendment with Accession Number' }
]);

function baseCompliantFiling() {
  const f = createEmptyFiling();
  Object.assign(f.header, {
    submissionType: 'NPORT-P', isConfidential: false, isAmendment: false, accessionNumber: '',
    liveTestFlag: 'TEST', cik: '0001999001', ccc: 'demo#123',
    confirmingCopyFlag: false, fileNumber: '', returnCopyFlag: false, overrideInternetFlag: false,
    includeContact: true, contactName: 'Fund Ops Desk', contactPhone: '212-555-0199', contactEmail: 'compliance@example.com',
    includeNotifications: true, notificationEmails: ['ops@example.com', '', ''],
    includeSeriesClass: true, seriesId: 'S000099001', classIds: 'C000099001',
    invstCompanyType: 'N-1A'
  });
  Object.assign(f.partA, {
    regName: 'Example Registered Investment Trust', regFileNumber: '811-29901',
    regCik: '0001999001', regLei: '5493001KJTIIGC8Y1R12',
    regStreet1: '100 Compliance Plaza', regStreet2: 'Suite 400', regCity: 'New York',
    isForeignRegistrant: false, regState: 'US-NY', regCountry: '',
    regZipOrPostalCode: '10001', regPhone: '212-555-0100',
    seriesName: 'Example Core Equity ETF', seriesId: 'S000099001', seriesLei: 'N/A',
    repPdEnd: '2026-12-31', repPdDate: '2026-11-30', isFinalFiling: 'N'
  });
  Object.assign(f.partB, {
    totAssets: '2000000.00', totLiabs: '250000.00', netAssets: '1750000.00',
    amtPayOneYrOther: '250000.00', cshNotRptdInCorD: '250000.00',
    returnClassId: 'C000099001', rtn1: '1.25', rtn2: '-0.40', rtn3: '2.10',
    othMon1Gain: '1200.00', othMon1Appr: '15400.00',
    othMon2Gain: '-300.00', othMon2Appr: '-4100.00',
    othMon3Gain: '850.00', othMon3Appr: '22000.00',
    mon1Sales: '50000.00', mon1Reinv: '1200.00', mon1Redemp: '10000.00',
    mon2Sales: '35000.00', mon2Reinv: '0.00', mon2Redemp: '15000.00',
    mon3Sales: '80000.00', mon3Reinv: '2500.00', mon3Redemp: '5000.00'
  });
  Object.assign(f.signature, {
    dateSigned: '2026-12-27', nameOfApplicant: 'Example Registered Investment Trust',
    signature: '/s/ Jordan Lee', signerName: 'Jordan Lee', title: 'Chief Financial Officer'
  });
  return f;
}

function makeEquityHolding() {
  return {
    ...createEmptyHolding(),
    name: 'Example Global Equity Corp', lei: '5493001KJTIIGC8Y1R12', title: 'Common Stock',
    cusip: '037833100', isin: 'US0378331005', ticker: 'EXMP',
    balance: '10000', units: 'NS', curCd: 'USD', valUSD: '1400000.00', pctVal: '80.000000',
    isIncluded80Pct: 'Y', payoffProfile: 'Long', assetCat: 'EC', issuerCat: 'CORP',
    invCountry: 'US', isRestrictedSec: 'N', liquidityMode: 'BUCKETS', liqHli: '100', fairValLevel: '1'
  };
}

function makeStivHolding() {
  return {
    ...createEmptyHolding(),
    name: 'US Treasury Short-Term Reserve', lei: 'N/A', title: 'Treasury Bill 90-Day',
    cusip: '912797AA1', isin: 'US912797AA12',
    balance: '350000', units: 'PA', curCd: 'USD', valUSD: '350000.00', pctVal: '20.000000',
    payoffProfile: 'Long', assetCat: 'STIV', issuerCat: 'UST',
    invCountry: 'US', isRestrictedSec: 'N', liquidityMode: 'NA', fairValLevel: '2'
  };
}

function makeEuroDebtHolding() {
  return {
    ...createEmptyHolding(),
    name: 'Euro Sovereign Treasury', lei: 'N/A', title: '2.50% Sovereign Bond 2030',
    cusip: 'N/A', isin: 'DE0001102507',
    balance: '1000000', units: 'PA', curCd: 'EUR', exchangeRt: '1.0850',
    valUSD: '1085000.00', pctVal: '62.000000',
    payoffProfile: 'Long', assetCat: 'DBT', issuerCat: 'NUSS',
    invCountry: 'DE', isRestrictedSec: 'N', liquidityMode: 'NA', fairValLevel: '2',
    includeDebtSec: true, maturityDt: '2030-08-15', couponKind: 'Fixed', annualizedRt: '2.500',
    isDefault: 'N', areIntrstPmntsInArrs: 'N', isPaidKind: 'N'
  };
}

function makeUsdCorpDebtHolding() {
  return {
    ...createEmptyHolding(),
    name: 'Northstar Industrial Holdings Inc', lei: '54930088123456789012', title: '5.125% Senior Note 2029',
    cusip: '667040AA5', isin: 'US667040AA51',
    balance: '665000', units: 'PA', curCd: 'USD', valUSD: '665000.00', pctVal: '38.000000',
    payoffProfile: 'Long', assetCat: 'DBT', issuerCat: 'CORP',
    invCountry: 'US', isRestrictedSec: 'N', liquidityMode: 'BUCKETS', liqHli: '60', liqMli: '40',
    liqCircumstance: 'DIFF_LIQUIDITY_FEATURES', fairValLevel: '2',
    includeDebtSec: true, maturityDt: '2029-05-01', couponKind: 'Fixed', annualizedRt: '5.125',
    isDefault: 'N', areIntrstPmntsInArrs: 'N', isPaidKind: 'N',
    isLoanByFund: 'Y', loanVal: '125000.00'
  };
}

export function loadPreset(id = 'nport_p_equity') {
  const f = baseCompliantFiling();
  if (id === 'nport_p_debt_fx') {
    f.partA.regState = 'US-MA';
    f.partA.regCity = 'Boston';
    f.partA.regZipOrPostalCode = '02110';
    f.partA.seriesName = 'Example Global Fixed Income Fund';
    f.holdings = [makeEuroDebtHolding(), makeUsdCorpDebtHolding()];
    return f;
  }
  if (id === 'nport_np_partf') {
    f.header.submissionType = 'NPORT-NP';
    f.header.isConfidential = true;
    f.header.isAmendment = false;
    f.partA.isForeignRegistrant = true;
    f.partA.regState = '';
    f.partA.regCountry = 'GB';
    f.partA.regCity = 'London';
    f.partA.regZipOrPostalCode = 'EC2N 4AY';
    f.partA.seriesName = 'Example Non-Public Monthly Series';
    f.partB.includeLiquidInvst = true;
    f.partB.highlyLiquidInvst = '85.00';
    f.partB.daysOfHolding = '3';
    f.partB.isChangeRepPd = 'N';
    f.holdings = [makeEquityHolding(), makeStivHolding()];
    f.includeNotes = true;
    f.notes = [{ noteItem: 'B.1.a', note: 'Cash balance reconciled to custodian trial balance as of month end.' }];
    f.includePartFDoc = true;
    f.partFDoc = {
      conformedName: 'partf_schedule.txt',
      conformedDocumentType: 'NPORT-EX',
      description: 'Part F Supplemental Portfolio Schedule',
      textContent: 'SPECIMEN PART F SUPPLEMENTAL SCHEDULE\nSeries: Example Non-Public Monthly Series\nTotal Assets: $2,000,000.00\n'
    };
    return f;
  }
  if (id === 'nport_pa_amend') {
    f.header.submissionType = 'NPORT-P/A';
    f.header.isConfidential = false;
    f.header.isAmendment = true;
    f.header.accessionNumber = '0001999001-26-000042';
    f.holdings = [makeEquityHolding(), makeStivHolding()];
    f.includeNotes = true;
    f.notes = [{ noteItem: 'C.2.c', note: 'Amended filing correcting month-end valuation for Example Global Equity Corp.' }];
    return f;
  }
  f.partB.includeNamesRule = true;
  f.partB.namesRuleTerm = 'Equity';
  f.partB.namesRuleDef = 'At least 80% of net assets invested in common stocks and equity ETFs.';
  f.partB.fundsEightyPercentBasket = '80.00';
  f.holdings = [makeEquityHolding(), makeStivHolding()];
  return f;
}
