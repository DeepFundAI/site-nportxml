// NPORTXML Local v1.0.1 — Full 5-XSD Structural, Conditional & BigInt Decimal NAV Reconciliation Validator.
import {
  SUBMISSION_TYPES, LIVE_TEST_FLAGS, INVESTMENT_COMPANY_TYPES, SERIES_CLASS_REQUIRED_TYPES,
  ITEM_CATEGORY_SET, PART_F_DOC_TYPES, YES_NO, NO_NA, XSD_PATTERNS,
  isAmendmentType, isConfidentialType, isValidCcc
} from './sec-nport-spec.mjs';
import { US_ISO_STATE_SET, ACTIVE_FOREIGN_COUNTRY_SET, OBSOLETE_COUNTRY_SET } from './sec-geo-currency.mjs';
import { SCALE8, absBigInt, formatUsdScaled8 } from './nport-math-pii.mjs';
import { pushFinding, checkAsciiText, checkDecimalField, checkDateField, collectRedactOpts } from './nport-validator-helpers.mjs';
import { validateHoldings } from './nport-holdings-validator.mjs';
import { syncConditionalFields } from './nport-state.mjs';

export function validateNportFiling(filing, { rescues = [] } = {}) {
  const f = structuredClone(filing);
  syncConditionalFields(f);
  const ro = collectRedactOpts(f);
  const findings = [];

  // 1. Header Data
  const h = f.header;
  if (!SUBMISSION_TYPES.includes(h.submissionType)) {
    pushFinding(findings, 'FATAL', 'INVALID_SUBMISSION_TYPE', 'header', 'submissionType', 'submissionType must be NPORT-P, NPORT-P/A, NPORT-NP, or NPORT-NP/A.', ro);
  }
  if (h.isConfidential !== isConfidentialType(h.submissionType)) {
    pushFinding(findings, 'FATAL', 'CONFIDENTIAL_MISMATCH', 'header', 'isConfidential', 'isConfidential must be true for NPORT-NP/NP-A and false for NPORT-P/P-A.', ro);
  }
  if (isAmendmentType(h.submissionType)) {
    if (!XSD_PATTERNS.accessionNumber.test(String(h.accessionNumber ?? ''))) {
      pushFinding(findings, 'FATAL', 'INVALID_ACCESSION_NUMBER', 'header', 'accessionNumber', 'Amendments (NPORT-P/A, NPORT-NP/A) require accessionNumber matching XXXXXXXXXX-XX-XXXXXX.', ro);
    }
  } else if (String(h.accessionNumber ?? '').trim()) {
    pushFinding(findings, 'FATAL', 'UNEXPECTED_ACCESSION_NUMBER', 'header', 'accessionNumber', 'accessionNumber must be omitted on non-amendment filings (NPORT-P, NPORT-NP).', ro);
  }
  if (!LIVE_TEST_FLAGS.includes(h.liveTestFlag)) pushFinding(findings, 'FATAL', 'INVALID_LIVE_TEST', 'header', 'liveTestFlag', 'liveTestFlag must be TEST or LIVE.', ro);
  if (!XSD_PATTERNS.cik.test(String(h.cik ?? ''))) pushFinding(findings, 'FATAL', 'INVALID_FILER_CIK', 'header', 'cik', 'Filer CIK must be 1 to 10 digits.', ro);
  if (!isValidCcc(h.ccc)) pushFinding(findings, 'FATAL', 'INVALID_CCC', 'header', 'ccc', 'CCC must be exactly 8 non-whitespace chars with >=1 digit and >=1 of @ # $ *.', ro);
  if (h.confirmingCopyFlag && !XSD_PATTERNS.fileNumber.test(String(h.fileNumber ?? ''))) {
    pushFinding(findings, 'FATAL', 'INVALID_CONFIRMING_FILENUM', 'header', 'fileNumber', 'Confirming copy requires valid EDGAR fileNumber (e.g. 811-29901).', ro);
  }
  if (h.includeContact) {
    checkAsciiText(findings, ro, 'header', 'contactName', h.contactName, { required: true, maxLen: 30 });
    if (!XSD_PATTERNS.edgarPhone.test(String(h.contactPhone ?? ''))) pushFinding(findings, 'FATAL', 'INVALID_CONTACT_PHONE', 'header', 'contactPhone', 'Contact phone must be 1..20 EDGAR phone chars.', ro);
    if (h.contactEmail && (!XSD_PATTERNS.email.test(h.contactEmail) || h.contactEmail.length > 80)) {
      pushFinding(findings, 'FATAL', 'INVALID_CONTACT_EMAIL', 'header', 'contactEmail', 'Contact email must match EDGAR INTERNET_ADDRESS_TYPE (4..80 chars).', ro);
    }
  }
  if (h.includeNotifications) {
    const active = (h.notificationEmails || []).filter((x) => String(x || '').trim() !== '');
    if (active.length === 0) pushFinding(findings, 'FATAL', 'EMPTY_NOTIFICATIONS', 'header', 'notificationEmails', 'Provide 1..3 notification emails or disable Notifications.', ro);
    if (active.length > 3) pushFinding(findings, 'FATAL', 'TOO_MANY_NOTIFICATIONS', 'header', 'notificationEmails', 'Maximum 3 notificationEmailAddress entries allowed by XSD.', ro);
    const seen = new Set();
    active.forEach((em, idx) => {
      if (em.length < 4 || em.length > 80 || !XSD_PATTERNS.email.test(em)) {
        pushFinding(findings, 'FATAL', 'INVALID_NOTIFICATION_EMAIL', 'header', `notificationEmails[${idx}]`, 'Notification email violates EDGAR INTERNET_ADDRESS_TYPE.', ro);
      }
      const low = em.toLowerCase();
      if (seen.has(low)) pushFinding(findings, 'WARNING', 'DUPLICATE_NOTIFICATION_EMAIL', 'header', `notificationEmails[${idx}]`, 'Duplicate notification email address detected.', ro);
      seen.add(low);
    });
  }
  if (!INVESTMENT_COMPANY_TYPES.includes(h.invstCompanyType)) {
    pushFinding(findings, 'FATAL', 'INVALID_INVST_CO_TYPE', 'header', 'invstCompanyType', 'invstCompanyType must be a valid SEC registration form type.', ro);
  }
  if (SERIES_CLASS_REQUIRED_TYPES.has(h.invstCompanyType) && !h.includeSeriesClass) {
    pushFinding(findings, 'FATAL', 'SERIES_CLASS_REQUIRED', 'header', 'includeSeriesClass', `invstCompanyType ${h.invstCompanyType} requires <seriesClassInfo> with seriesId and classId.`, ro);
  }
  if (h.includeSeriesClass) {
    if (!XSD_PATTERNS.seriesId.test(String(h.seriesId ?? ''))) pushFinding(findings, 'FATAL', 'INVALID_HEADER_SERIES_ID', 'header', 'seriesId', 'Header seriesId must match S000000000 (S + 9 digits).', ro);
    const cids = String(h.classIds ?? '').split(/[,\s]+/).map((s) => s.trim()).filter(Boolean);
    if (cids.length === 0) pushFinding(findings, 'FATAL', 'MISSING_CLASS_ID', 'header', 'classIds', 'Provide at least one classId matching C000000000.', ro);
    const cSeen = new Set();
    cids.forEach((cid) => {
      if (!XSD_PATTERNS.classId.test(cid)) pushFinding(findings, 'FATAL', 'INVALID_CLASS_ID', 'header', 'classIds', `classId "${cid}" must match C + 9 digits.`, ro);
      if (cSeen.has(cid.toUpperCase())) pushFinding(findings, 'FATAL', 'DUPLICATE_CLASS_ID', 'header', 'classIds', `Duplicate classId "${cid}" violates XSD unique-classId constraint.`, ro);
      cSeen.add(cid.toUpperCase());
    });
  }

  // 2. Part A General Info
  const a = f.partA;
  checkAsciiText(findings, ro, 'partA', 'regName', a.regName, { required: true, maxLen: 150 });
  if (!XSD_PATTERNS.fileNumber.test(String(a.regFileNumber ?? ''))) pushFinding(findings, 'FATAL', 'INVALID_REG_FILE_NUM', 'partA', 'regFileNumber', 'regFileNumber must match EDGAR FILE_NUMBER_TYPE_2 (e.g. 811-29901).', ro);
  if (!XSD_PATTERNS.cik.test(String(a.regCik ?? ''))) pushFinding(findings, 'FATAL', 'INVALID_REG_CIK', 'partA', 'regCik', 'Registrant CIK must be 1 to 10 digits.', ro);
  if (!XSD_PATTERNS.regLei.test(String(a.regLei ?? ''))) pushFinding(findings, 'FATAL', 'INVALID_REG_LEI', 'partA', 'regLei', 'regLei requires a strict 20-char ISO 17442 LEI (N/A is NOT allowed by XSD LEI_TYPE).', ro);
  checkAsciiText(findings, ro, 'partA', 'regStreet1', a.regStreet1, { required: true, maxLen: 40 });
  if (a.regStreet2) checkAsciiText(findings, ro, 'partA', 'regStreet2', a.regStreet2, { required: false, maxLen: 40 });
  checkAsciiText(findings, ro, 'partA', 'regCity', a.regCity, { required: true, maxLen: 30 });
  if (!a.isForeignRegistrant) {
    if (!US_ISO_STATE_SET.has(a.regState)) pushFinding(findings, 'FATAL', 'INVALID_US_STATE', 'partA', 'regState', 'US registrant requires 57-code ISO state US-XX (e.g. US-NY).', ro);
  } else if (OBSOLETE_COUNTRY_SET.has(a.regCountry)) {
    pushFinding(findings, 'FATAL', 'OBSOLETE_REG_COUNTRY', 'partA', 'regCountry', `Obsolete SEC country code "${a.regCountry}" is rejected.`, ro);
  } else if (!ACTIVE_FOREIGN_COUNTRY_SET.has(a.regCountry)) {
    pushFinding(findings, 'FATAL', 'INVALID_FOREIGN_COUNTRY', 'partA', 'regCountry', 'Foreign registrant requires an active non-US ISO country code.', ro);
  }
  checkAsciiText(findings, ro, 'partA', 'regZipOrPostalCode', a.regZipOrPostalCode, { required: true, maxLen: 10, nonEntity: true });
  checkAsciiText(findings, ro, 'partA', 'regPhone', a.regPhone, { required: true, maxLen: 20, nonEntity: true });
  checkAsciiText(findings, ro, 'partA', 'seriesName', a.seriesName, { required: true, maxLen: 150 });
  if (a.seriesId && !XSD_PATTERNS.seriesId.test(a.seriesId)) pushFinding(findings, 'FATAL', 'INVALID_PARTA_SERIES_ID', 'partA', 'seriesId', 'Part A seriesId must match S + 9 digits.', ro);
  if (!XSD_PATTERNS.leiRssNa.test(String(a.seriesLei ?? ''))) pushFinding(findings, 'FATAL', 'INVALID_SERIES_LEI', 'partA', 'seriesLei', 'seriesLei must be a 20-char LEI, 10-digit RSSD, or N/A.', ro);
  checkDateField(findings, ro, 'partA', 'repPdEnd', a.repPdEnd, { required: true, minYear: 1980, maxYear: 2500 });
  checkDateField(findings, ro, 'partA', 'repPdDate', a.repPdDate, { required: true, minYear: 1980, maxYear: 2500 });
  if (!YES_NO.includes(a.isFinalFiling)) pushFinding(findings, 'FATAL', 'INVALID_FINAL_FILING', 'partA', 'isFinalFiling', 'isFinalFiling must be Y or N.', ro);

  // 3. Part B Fund Info & BigInt NAV Math
  const b = f.partB;
  const pTotA = checkDecimalField(findings, ro, 'partB', 'totAssets', b.totAssets, { required: true, allowNegative: true });
  const pTotL = checkDecimalField(findings, ro, 'partB', 'totLiabs', b.totLiabs, { required: true, allowNegative: false });
  const pNetA = checkDecimalField(findings, ro, 'partB', 'netAssets', b.netAssets, { required: true, allowNegative: true });
  if (pTotA && pTotL && pNetA && (pTotA.scaled8 - pTotL.scaled8 !== pNetA.scaled8)) {
    pushFinding(findings, 'FATAL', 'NAV_BALANCE_MISMATCH', 'partB', 'netAssets', `BigInt NAV mismatch: totAssets (${formatUsdScaled8(pTotA.scaled8)}) - totLiabs (${formatUsdScaled8(pTotL.scaled8)}) != netAssets (${formatUsdScaled8(pNetA.scaled8)}).`, ro);
  }
  if (pNetA && pNetA.scaled8 <= 0n) {
    pushFinding(findings, 'WARNING', 'NON_POSITIVE_NET_ASSETS', 'partB', 'netAssets', 'netAssets <= 0: pctVal ratio check skipped safely to prevent division by zero.', ro);
  }
  for (const k of ['assetsAttrMiscSec', 'assetsInvested', 'amtPayOneYrBanksBorr', 'amtPayOneYrCtrldComp', 'amtPayOneYrOthAffil', 'amtPayOneYrOther', 'amtPayAftOneYrBanksBorr', 'amtPayAftOneYrCtrldComp', 'amtPayAftOneYrOthAffil', 'amtPayAftOneYrOther', 'delayDeliv', 'standByCommit', 'liquidPref']) {
    checkDecimalField(findings, ro, 'partB', k, b[k], { required: true, allowNegative: false });
  }
  const pCash = checkDecimalField(findings, ro, 'partB', 'cshNotRptdInCorD', b.cshNotRptdInCorD, { required: false, allowNegative: false });
  if (b.returnClassId && !XSD_PATTERNS.classId.test(b.returnClassId)) pushFinding(findings, 'FATAL', 'INVALID_RETURN_CLASS_ID', 'partB', 'returnClassId', 'B.5 classId must match C + 9 digits.', ro);
  for (const k of ['rtn1', 'rtn2', 'rtn3']) checkDecimalField(findings, ro, 'partB', k, b[k], { required: true, allowNegative: true, allowNA: true, minScaled8: -100n * SCALE8 });
  for (const k of ['othMon1Gain', 'othMon1Appr', 'othMon2Gain', 'othMon2Appr', 'othMon3Gain', 'othMon3Appr', 'mon1Sales', 'mon1Reinv', 'mon2Sales', 'mon2Reinv', 'mon3Sales', 'mon3Reinv']) {
    checkDecimalField(findings, ro, 'partB', k, b[k], { required: true, allowNegative: true, allowNA: true });
  }
  for (const k of ['mon1Redemp', 'mon2Redemp', 'mon3Redemp']) checkDecimalField(findings, ro, 'partB', k, b[k], { required: true, allowNegative: false, allowNA: true });
  if (b.includeLiquidInvst) {
    checkDecimalField(findings, ro, 'partB', 'highlyLiquidInvst', b.highlyLiquidInvst, { required: true, allowNegative: true, allowNA: true });
    if (!XSD_PATTERNS.daysOfHolding.test(String(b.daysOfHolding ?? ''))) pushFinding(findings, 'FATAL', 'INVALID_DAYS_HOLDING', 'partB', 'daysOfHolding', 'B.7 daysOfHolding must be integer 0..31 or N/A.', ro);
    if (b.isChangeRepPd === 'Y') checkDecimalField(findings, ro, 'partB', 'rptPdChangeVal', b.rptPdChangeVal, { required: true, allowNegative: false, allowNA: true });
    else if (!NO_NA.includes(b.isChangeRepPd)) pushFinding(findings, 'FATAL', 'INVALID_LIQ_CHANGE', 'partB', 'isChangeRepPd', 'B.7.c isChangeRepPd must be N, N/A, or Y.', ro);
  }
  if (b.includeNamesRule) {
    const hasTerm = Boolean(String(b.namesRuleTerm ?? '').trim());
    const hasDef = Boolean(String(b.namesRuleDef ?? '').trim());
    const hasBasket = Boolean(String(b.fundsEightyPercentBasket ?? '').trim());
    if (!hasTerm && !hasDef && !hasBasket) {
      pushFinding(findings, 'WARNING', 'EMPTY_NAMES_RULE_CONTAINER', 'partB', 'includeNamesRule', 'B.11 Names Rule policy is enabled but term, definition, and 80% basket are all empty; disable B.11 or populate at least one field.', ro);
    }
    if (hasTerm) checkAsciiText(findings, ro, 'partB', 'namesRuleTerm', b.namesRuleTerm, { required: false, maxLen: 100 });
    if (hasDef) checkAsciiText(findings, ro, 'partB', 'namesRuleDef', b.namesRuleDef, { required: false, maxLen: 5000 });
    if (hasBasket) checkDecimalField(findings, ro, 'partB', 'fundsEightyPercentBasket', b.fundsEightyPercentBasket, { required: false, allowNegative: false, allowNA: true, maxScaled8: 100n * SCALE8 });
  }

  // 4. Part C Holdings & Portfolio Total Reconciliation
  const hSum = validateHoldings(f, findings, ro, pNetA ? pNetA.scaled8 : null);
  const cashScaled8 = pCash ? pCash.scaled8 : 0n;
  if (hSum.holdingCount === 0 && cashScaled8 <= 0n) {
    pushFinding(findings, 'FATAL', 'ZERO_HOLDINGS_NON_CASH', 'partC', 'holdings', 'Non-cash fund requires at least 1 Part C holding (or report positive B.2.f cshNotRptdInCorD for an all-cash fund).', ro);
  }
  if (pTotA && (hSum.holdingCount > 0 || cashScaled8 > 0n)) {
    const impliedAssets = hSum.sumValUsdScaled8 + cashScaled8;
    const assetGap = absBigInt(pTotA.scaled8 - impliedAssets);
    if (assetGap > SCALE8) { // > $1.00 difference
      pushFinding(findings, 'WARNING', 'PORTFOLIO_ASSETS_RECON_GAP', 'partB', 'totAssets', `Part C SUM(valUSD) + B.2.f Cash (${formatUsdScaled8(impliedAssets)}) differs from B.1 totAssets (${formatUsdScaled8(pTotA.scaled8)}) by ${formatUsdScaled8(assetGap)}.`, ro);
    }
  }

  // 5. Part E Notes, Signature & Part F Document
  if (f.includeNotes) {
    if ((f.notes || []).length === 0) pushFinding(findings, 'FATAL', 'EMPTY_NOTES_ENABLED', 'partE', 'notes', 'Add at least 1 explanatory note or disable Part E.', ro);
    if ((f.notes || []).length > 250) pushFinding(findings, 'FATAL', 'TOO_MANY_NOTES', 'partE', 'notes', 'Maximum 250 Part E explanatory notes allowed.', ro);
    (f.notes || []).forEach((n, idx) => {
      if (!ITEM_CATEGORY_SET.has(n.noteItem)) pushFinding(findings, 'FATAL', 'INVALID_NOTE_ITEM', `note[${idx + 1}]`, 'noteItem', `noteItem "${n.noteItem}" is not in XSD ITEM_CATEGORY_TYPE.`, ro);
      checkAsciiText(findings, ro, `note[${idx + 1}]`, 'note', n.note, { required: true, maxLen: 5000 });
    });
  }
  checkDateField(findings, ro, 'signature', 'dateSigned', f.signature.dateSigned, { required: true, minYear: 1980, maxYear: 2500 });
  for (const k of ['nameOfApplicant', 'signature', 'signerName', 'title']) {
    checkAsciiText(findings, ro, 'signature', k, f.signature[k], { required: true, maxLen: 150, nonEntity: true });
  }
  if (f.includePartFDoc) {
    const d = f.partFDoc;
    if (!d.conformedName || d.conformedName.length > 32 || !XSD_PATTERNS.docName.test(d.conformedName)) {
      pushFinding(findings, 'FATAL', 'INVALID_PARTF_FILENAME', 'partF', 'conformedName', 'Part F filename must be <=32 chars ending in .txt/.htm/.pdf/.xml/.jpg/.gif.', ro);
    }
    if (!PART_F_DOC_TYPES.includes(d.conformedDocumentType)) pushFinding(findings, 'FATAL', 'INVALID_PARTF_DOCTYPE', 'partF', 'conformedDocumentType', `Part F document type must be one of ${PART_F_DOC_TYPES.join(', ')}.`, ro);
    if (d.description) checkAsciiText(findings, ro, 'partF', 'description', d.description, { required: false, maxLen: 255 });
    checkAsciiText(findings, ro, 'partF', 'textContent', d.textContent, { required: true, maxLen: 200000 });
  }

  const fatalCount = findings.filter((x) => x.severity === 'FATAL').length;
  const warnCount = findings.filter((x) => x.severity === 'WARNING').length;
  const canExport = fatalCount === 0;
  return {
    status: canExport ? 'READY' : 'BLOCKED',
    canExport, fatalCount, warnCount, findings, rescues, filing: f, redactOpts: ro,
    summary: {
      holdingCount: hSum.holdingCount,
      noteCount: f.includeNotes ? (f.notes || []).length : 0,
      hasPartF: Boolean(f.includePartFDoc),
      totAssetsScaled8: pTotA ? pTotA.scaled8 : null,
      totLiabsScaled8: pTotL ? pTotL.scaled8 : null,
      netAssetsScaled8: pNetA ? pNetA.scaled8 : null,
      cashScaled8,
      sumValUsdScaled8: hSum.sumValUsdScaled8,
      sumPctValScaled8: hSum.sumPctValScaled8
    }
  };
}
