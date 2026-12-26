// NPORTXML Local v1.0.1 — Canonical Filing State Factory & Single-Boolean Transition Helpers (Zero UI Deadlock).
import { isAmendmentType, isConfidentialType } from './sec-nport-spec.mjs';

export function createEmptyHolding() {
  return {
    name: '', lei: 'N/A', title: '', cusip: 'N/A',
    isin: '', ticker: '', otherId: '', otherIdDesc: '',
    balance: '', units: 'NS', descOthUnits: '',
    curCd: 'USD', exchangeRt: '', valUSD: '', pctVal: '',
    isIncluded80Pct: '',
    payoffProfile: 'Long',
    assetCat: 'EC', assetDesc: '',
    issuerCat: 'CORP', issuerDesc: '',
    invCountry: 'US', invOthCountry: '',
    isRestrictedSec: 'N',
    liquidityMode: 'NA', // 'NA' | 'BUCKETS'
    liqHli: '', liqMli: '', liqLli: '', liqIli: '', liqCircumstance: '',
    fairValLevel: '1',
    includeDebtSec: false,
    maturityDt: '', couponKind: 'Fixed', annualizedRt: '',
    isDefault: 'N', areIntrstPmntsInArrs: 'N', isPaidKind: 'N',
    isCashCollateral: 'N', cashCollateralVal: '',
    isNonCashCollateral: 'N', nonCashCollateralVal: '',
    isLoanByFund: 'N', loanVal: '',
    outOfMvpFlag: ''
  };
}

export function createEmptyFiling() {
  return {
    header: {
      submissionType: 'NPORT-P',
      isConfidential: false,
      isAmendment: false,
      accessionNumber: '',
      liveTestFlag: 'TEST',
      cik: '', ccc: '',
      confirmingCopyFlag: false, fileNumber: '',
      returnCopyFlag: false, overrideInternetFlag: false,
      includeContact: false, contactName: '', contactPhone: '', contactEmail: '',
      includeNotifications: false, notificationEmails: ['', '', ''],
      includeSeriesClass: false, seriesId: '', classIds: '',
      invstCompanyType: 'N-1A'
    },
    partA: {
      regName: '', regFileNumber: '', regCik: '', regLei: '',
      regStreet1: '', regStreet2: '', regCity: '',
      isForeignRegistrant: false, regState: 'US-NY', regCountry: '',
      regZipOrPostalCode: '', regPhone: '',
      seriesName: '', seriesId: '', seriesLei: 'N/A',
      repPdEnd: '', repPdDate: '', isFinalFiling: 'N'
    },
    partB: {
      totAssets: '', totLiabs: '0.00', netAssets: '',
      assetsAttrMiscSec: '0.00', assetsInvested: '0.00',
      amtPayOneYrBanksBorr: '0.00', amtPayOneYrCtrldComp: '0.00', amtPayOneYrOthAffil: '0.00', amtPayOneYrOther: '0.00',
      amtPayAftOneYrBanksBorr: '0.00', amtPayAftOneYrCtrldComp: '0.00', amtPayAftOneYrOthAffil: '0.00', amtPayAftOneYrOther: '0.00',
      delayDeliv: '0.00', standByCommit: '0.00', liquidPref: '0.00',
      cshNotRptdInCorD: '',
      returnClassId: '', rtn1: 'N/A', rtn2: 'N/A', rtn3: 'N/A',
      othMon1Gain: '0.00', othMon1Appr: '0.00',
      othMon2Gain: '0.00', othMon2Appr: '0.00',
      othMon3Gain: '0.00', othMon3Appr: '0.00',
      mon1Sales: '0.00', mon1Reinv: '0.00', mon1Redemp: '0.00',
      mon2Sales: '0.00', mon2Reinv: '0.00', mon2Redemp: '0.00',
      mon3Sales: '0.00', mon3Reinv: '0.00', mon3Redemp: '0.00',
      includeLiquidInvst: false, highlyLiquidInvst: '', daysOfHolding: 'N/A', isChangeRepPd: 'N', rptPdChangeVal: '',
      includeNamesRule: false, namesRuleTerm: '', namesRuleDef: '', fundsEightyPercentBasket: ''
    },
    holdings: [],
    includeNotes: false,
    notes: [],
    signature: {
      dateSigned: '', nameOfApplicant: '', signature: '', signerName: '', title: ''
    },
    includePartFDoc: false,
    partFDoc: {
      conformedName: '', conformedDocumentType: 'NPORT-EX', description: '', textContent: ''
    }
  };
}

export function applySubmissionTypeChange(filing, newType) {
  filing.header.submissionType = newType;
  filing.header.isAmendment = isAmendmentType(newType);
  filing.header.isConfidential = isConfidentialType(newType);
  if (!filing.header.isAmendment) filing.header.accessionNumber = '';
}

export function applyRegistrantCountryMode(filing, isForeign) {
  filing.partA.isForeignRegistrant = Boolean(isForeign);
  if (filing.partA.isForeignRegistrant) {
    filing.partA.regState = '';
    if (!filing.partA.regCountry) filing.partA.regCountry = 'GB';
  } else {
    filing.partA.regCountry = '';
    if (!filing.partA.regState) filing.partA.regState = 'US-NY';
  }
}

export function syncConditionalFields(filing) {
  const h = filing.header;
  h.isAmendment = isAmendmentType(h.submissionType);
  h.isConfidential = isConfidentialType(h.submissionType);
  if (!h.isAmendment) h.accessionNumber = '';
  if (!h.confirmingCopyFlag) h.fileNumber = '';
  if (!h.includeContact) { h.contactName = ''; h.contactPhone = ''; h.contactEmail = ''; }
  if (!h.includeNotifications) h.notificationEmails = ['', '', ''];
  if (!h.includeSeriesClass) { h.seriesId = ''; h.classIds = ''; }
  if (filing.partA.isForeignRegistrant) filing.partA.regState = '';
  else filing.partA.regCountry = '';
  if (!filing.partB.includeLiquidInvst) {
    filing.partB.highlyLiquidInvst = ''; filing.partB.daysOfHolding = 'N/A';
    filing.partB.isChangeRepPd = 'N'; filing.partB.rptPdChangeVal = '';
  } else if (filing.partB.isChangeRepPd !== 'Y') {
    filing.partB.rptPdChangeVal = '';
  }
  if (!filing.partB.includeNamesRule) {
    filing.partB.namesRuleTerm = ''; filing.partB.namesRuleDef = ''; filing.partB.fundsEightyPercentBasket = '';
  }
  if (!filing.includeNotes) filing.notes = [];
  if (!filing.includePartFDoc) {
    filing.partFDoc = { conformedName: '', conformedDocumentType: 'NPORT-EX', description: '', textContent: '' };
  }
  for (const row of filing.holdings || []) {
    if (row.units !== 'OU') row.descOthUnits = '';
    if (row.curCd === 'USD' || row.curCd === 'N/A') row.exchangeRt = '';
    if (row.assetCat !== 'OTHER') row.assetDesc = '';
    if (row.issuerCat !== 'OTHER') row.issuerDesc = '';
    if (row.liquidityMode !== 'BUCKETS') {
      row.liqHli = ''; row.liqMli = ''; row.liqLli = ''; row.liqIli = ''; row.liqCircumstance = '';
    }
    if (!row.includeDebtSec) {
      row.maturityDt = ''; row.annualizedRt = '';
      row.isDefault = 'N'; row.areIntrstPmntsInArrs = 'N'; row.isPaidKind = 'N';
    }
    if (row.isCashCollateral !== 'Y') row.cashCollateralVal = '';
    if (row.isNonCashCollateral !== 'Y') row.nonCashCollateralVal = '';
    if (row.isLoanByFund !== 'Y') row.loanVal = '';
  }
}
