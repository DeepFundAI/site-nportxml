// NPORTXML Local v1.0.1 — 5-XSD Compliant SEC Form N-PORT v1.13 XML Emitter (Strict xs:sequence, Zero schemaVersion).
import { XML_NS, isAmendmentType, isConfidentialType } from './sec-nport-spec.mjs';
import { redactPiiInText } from './nport-math-pii.mjs';
import { syncConditionalFields } from './nport-state.mjs';

export function xmlEsc(s) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function el(indent, tag, val) { return `${indent}<${tag}>${xmlEsc(val)}</${tag}>`; }

function toBase64Ascii(str) {
  const bytes = new TextEncoder().encode(String(str ?? ''));
  let bin = '';
  for (let i = 0; i < bytes.length; i += 1) bin += String.fromCharCode(bytes[i]);
  return typeof btoa === 'function' ? btoa(bin) : Buffer.from(bytes).toString('base64');
}

function emitHolding(r) {
  const L = ['      <invstOrSec>'];
  L.push(el('        ', 'name', r.name));
  L.push(el('        ', 'lei', r.lei));
  L.push(el('        ', 'title', r.title));
  L.push(el('        ', 'cusip', r.cusip));
  L.push('        <identifiers>');
  if (String(r.isin ?? '').trim()) L.push(`          <isin value="${xmlEsc(r.isin)}"/>`);
  if (String(r.ticker ?? '').trim()) L.push(`          <ticker value="${xmlEsc(r.ticker)}"/>`);
  if (String(r.otherId ?? '').trim()) L.push(`          <other value="${xmlEsc(r.otherId)}" otherDesc="${xmlEsc(r.otherIdDesc)}"/>`);
  L.push('        </identifiers>');
  L.push(el('        ', 'balance', r.balance));
  L.push(el('        ', 'units', r.units));
  if (r.units === 'OU' && r.descOthUnits) L.push(el('        ', 'descOthUnits', r.descOthUnits));
  if (r.curCd === 'USD' || r.curCd === 'N/A') L.push(el('        ', 'curCd', r.curCd));
  else L.push(`        <currencyConditional curCd="${xmlEsc(r.curCd)}" exchangeRt="${xmlEsc(r.exchangeRt)}"/>`);
  L.push(el('        ', 'valUSD', r.valUSD));
  L.push(el('        ', 'pctVal', r.pctVal));
  if (r.isIncluded80Pct) L.push(el('        ', 'isIncludedFunds80PercentBasket', r.isIncluded80Pct));
  L.push(el('        ', 'payoffProfile', r.payoffProfile));
  if (r.assetCat === 'OTHER') L.push(`        <assetConditional assetCat="OTHER" desc="${xmlEsc(r.assetDesc)}"/>`);
  else L.push(el('        ', 'assetCat', r.assetCat));
  if (r.issuerCat === 'OTHER') L.push(`        <issuerConditional issuerCat="OTHER" desc="${xmlEsc(r.issuerDesc)}"/>`);
  else L.push(el('        ', 'issuerCat', r.issuerCat));
  L.push(el('        ', 'invCountry', r.invCountry));
  if (r.invOthCountry) L.push(el('        ', 'invOthCountry', r.invOthCountry));
  L.push(el('        ', 'isRestrictedSec', r.isRestrictedSec));
  if (r.liquidityMode === 'BUCKETS') {
    L.push('        <fundCats>');
    for (const [cat, val] of [['HLI', r.liqHli], ['MLI', r.liqMli], ['LLI', r.liqLli], ['ILI', r.liqIli]]) {
      if (String(val ?? '').trim() !== '') L.push(`          <fundCat category="${cat}" pct="${xmlEsc(val)}"/>`);
    }
    if (r.liqCircumstance) L.push(el('          ', 'circumstances', r.liqCircumstance));
    L.push('        </fundCats>');
  } else {
    L.push('        <fundCat>N/A</fundCat>');
  }
  L.push(el('        ', 'fairValLevel', r.fairValLevel));
  if (r.includeDebtSec) {
    L.push('        <debtSec>');
    L.push(el('          ', 'maturityDt', r.maturityDt));
    L.push(el('          ', 'couponKind', r.couponKind));
    L.push(el('          ', 'annualizedRt', r.annualizedRt));
    L.push(el('          ', 'isDefault', r.isDefault));
    L.push(el('          ', 'areIntrstPmntsInArrs', r.areIntrstPmntsInArrs));
    L.push(el('          ', 'isPaidKind', r.isPaidKind));
    L.push('        </debtSec>');
  }
  L.push('        <securityLending>');
  L.push(r.isCashCollateral === 'Y' ? `          <cashCollateralCondition isCashCollateral="Y" cashCollateralVal="${xmlEsc(r.cashCollateralVal)}"/>` : '          <isCashCollateral>N</isCashCollateral>');
  L.push(r.isNonCashCollateral === 'Y' ? `          <nonCashCollateralCondition isNonCashCollateral="Y" nonCashCollateralVal="${xmlEsc(r.nonCashCollateralVal)}"/>` : '          <isNonCashCollateral>N</isNonCashCollateral>');
  L.push(r.isLoanByFund === 'Y' ? `          <loanByFundCondition isLoanByFund="Y" loanVal="${xmlEsc(r.loanVal)}"/>` : '          <isLoanByFund>N</isLoanByFund>');
  L.push('        </securityLending>');
  L.push('      </invstOrSec>');
  return L.join('\n');
}

export function buildNportXml(filing) {
  const f = structuredClone(filing);
  syncConditionalFields(f);
  const h = f.header, a = f.partA, b = f.partB, s = f.signature;
  const L = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<edgarSubmission xmlns="${XML_NS.nport}" xmlns:com="${XML_NS.com}" xmlns:ncom="${XML_NS.ncom}">`,
    '  <headerData>',
    el('    ', 'submissionType', h.submissionType),
    el('    ', 'isConfidential', isConfidentialType(h.submissionType) ? 'true' : 'false')
  ];
  if (isAmendmentType(h.submissionType)) L.push(el('    ', 'accessionNumber', h.accessionNumber));
  L.push('    <filerInfo>', el('      ', 'liveTestFlag', h.liveTestFlag), '      <filer>');
  if (h.confirmingCopyFlag && h.fileNumber) L.push(el('        ', 'fileNumber', h.fileNumber));
  L.push('        <issuerCredentials>', el('          ', 'cik', String(h.cik).padStart(10, '0')), el('          ', 'ccc', h.ccc), '        </issuerCredentials>', '      </filer>');
  if (h.includeContact) {
    L.push('      <contact>', el('        ', 'name', h.contactName), el('        ', 'phone', h.contactPhone));
    if (h.contactEmail) L.push(el('        ', 'email', h.contactEmail));
    L.push('      </contact>');
  }
  if (h.includeNotifications) {
    const emails = (h.notificationEmails || []).filter((x) => String(x || '').trim());
    if (emails.length) {
      L.push('      <notifications>');
      emails.forEach((em) => L.push(el('        ', 'notificationEmailAddress', em)));
      L.push('      </notifications>');
    }
  }
  if (h.includeSeriesClass) {
    const cids = String(h.classIds ?? '').split(/[,\s]+/).map((x) => x.trim()).filter(Boolean);
    L.push('      <seriesClassInfo>', el('        ', 'seriesId', h.seriesId));
    cids.forEach((cid) => L.push(el('        ', 'classId', cid)));
    L.push('      </seriesClassInfo>');
  }
  L.push('      <flags>', el('        ', 'returnCopyFlag', String(Boolean(h.returnCopyFlag))), el('        ', 'overrideInternetFlag', String(Boolean(h.overrideInternetFlag))), el('        ', 'confirmingCopyFlag', String(Boolean(h.confirmingCopyFlag))), '      </flags>');
  L.push(el('      ', 'invstCompanyType', h.invstCompanyType), '    </filerInfo>', '  </headerData>', '  <formData>', '    <genInfo>');
  L.push(el('      ', 'regName', a.regName), el('      ', 'regFileNumber', a.regFileNumber), el('      ', 'regCik', String(a.regCik).padStart(10, '0')), el('      ', 'regLei', a.regLei), el('      ', 'regStreet1', a.regStreet1));
  if (a.regStreet2) L.push(el('      ', 'regStreet2', a.regStreet2));
  L.push(el('      ', 'regCity', a.regCity));
  L.push(a.isForeignRegistrant ? el('      ', 'regCountry', a.regCountry) : `      <regStateConditional regCountry="US" regState="${xmlEsc(a.regState)}"/>`);
  L.push(el('      ', 'regZipOrPostalCode', a.regZipOrPostalCode), el('      ', 'regPhone', a.regPhone), el('      ', 'seriesName', a.seriesName));
  if (a.seriesId) L.push(el('      ', 'seriesId', a.seriesId));
  L.push(el('      ', 'seriesLei', a.seriesLei), el('      ', 'repPdEnd', a.repPdEnd), el('      ', 'repPdDate', a.repPdDate), el('      ', 'isFinalFiling', a.isFinalFiling), '    </genInfo>', '    <fundInfo>');
  for (const k of ['totAssets', 'totLiabs', 'netAssets', 'assetsAttrMiscSec', 'assetsInvested', 'amtPayOneYrBanksBorr', 'amtPayOneYrCtrldComp', 'amtPayOneYrOthAffil', 'amtPayOneYrOther', 'amtPayAftOneYrBanksBorr', 'amtPayAftOneYrCtrldComp', 'amtPayAftOneYrOthAffil', 'amtPayAftOneYrOther', 'delayDeliv', 'standByCommit', 'liquidPref']) {
    L.push(el('      ', k, b[k]));
  }
  if (String(b.cshNotRptdInCorD ?? '').trim()) L.push(el('      ', 'cshNotRptdInCorD', b.cshNotRptdInCorD));
  L.push('      <isNonCashCollateral>N</isNonCashCollateral>', '      <returnInfo>', '        <monthlyTotReturns>');
  const cidAttr = b.returnClassId ? ` classId="${xmlEsc(b.returnClassId)}"` : '';
  L.push(`          <monthlyTotReturn rtn1="${xmlEsc(b.rtn1)}" rtn2="${xmlEsc(b.rtn2)}" rtn3="${xmlEsc(b.rtn3)}"${cidAttr}/>`, '        </monthlyTotReturns>');
  L.push(`        <othMon1 netRealizedGain="${xmlEsc(b.othMon1Gain)}" netUnrealizedAppr="${xmlEsc(b.othMon1Appr)}"/>`);
  L.push(`        <othMon2 netRealizedGain="${xmlEsc(b.othMon2Gain)}" netUnrealizedAppr="${xmlEsc(b.othMon2Appr)}"/>`);
  L.push(`        <othMon3 netRealizedGain="${xmlEsc(b.othMon3Gain)}" netUnrealizedAppr="${xmlEsc(b.othMon3Appr)}"/>`, '      </returnInfo>');
  L.push(`      <mon1Flow sales="${xmlEsc(b.mon1Sales)}" reinvestment="${xmlEsc(b.mon1Reinv)}" redemption="${xmlEsc(b.mon1Redemp)}"/>`);
  L.push(`      <mon2Flow sales="${xmlEsc(b.mon2Sales)}" reinvestment="${xmlEsc(b.mon2Reinv)}" redemption="${xmlEsc(b.mon2Redemp)}"/>`);
  L.push(`      <mon3Flow sales="${xmlEsc(b.mon3Sales)}" reinvestment="${xmlEsc(b.mon3Reinv)}" redemption="${xmlEsc(b.mon3Redemp)}"/>`);
  if (b.includeLiquidInvst) {
    L.push('      <liquidInvst>', el('        ', 'highlyLiquidInvst', b.highlyLiquidInvst), el('        ', 'daysOfHolding', b.daysOfHolding));
    if (b.isChangeRepPd === 'Y') L.push('        <liquidInvConditional>', '          <isChangeRepPd>Y</isChangeRepPd>', '          <rptPdChanges>', el('            ', 'rptPdChange', b.rptPdChangeVal), '          </rptPdChanges>', '        </liquidInvConditional>');
    else L.push(el('        ', 'isChangeRepPd', b.isChangeRepPd));
    L.push('      </liquidInvst>');
  }
  if (b.includeNamesRule) {
    L.push('      <namesRuleInvstPolicy>');
    if (b.namesRuleTerm || b.namesRuleDef) {
      L.push('        <terms>', `          <termInformation${b.namesRuleTerm ? ` term="${xmlEsc(b.namesRuleTerm)}"` : ''}${b.namesRuleDef ? ` definitionofTerm="${xmlEsc(b.namesRuleDef)}"` : ''}/>`, '        </terms>');
    }
    if (b.fundsEightyPercentBasket) L.push(el('        ', 'fundsEightyPercentBasket', b.fundsEightyPercentBasket));
    L.push('      </namesRuleInvstPolicy>');
  }
  L.push('    </fundInfo>');
  if ((f.holdings || []).length > 0) {
    L.push('    <invstOrSecs>', ...f.holdings.map(emitHolding), '    </invstOrSecs>');
  }
  if (f.includeNotes && (f.notes || []).length > 0) {
    L.push('    <explntrNotes>');
    f.notes.forEach((n) => L.push(`      <explntrNote noteItem="${xmlEsc(n.noteItem)}" note="${xmlEsc(n.note)}"/>`));
    L.push('    </explntrNotes>');
  }
  L.push('    <signature>', el('      ', 'ncom:dateSigned', s.dateSigned), el('      ', 'ncom:nameOfApplicant', s.nameOfApplicant), el('      ', 'ncom:signature', s.signature), el('      ', 'ncom:signerName', s.signerName), el('      ', 'ncom:title', s.title), '    </signature>', '  </formData>');
  if (f.includePartFDoc) {
    L.push('  <documents>', '    <com:document>', el('      ', 'com:conformedName', f.partFDoc.conformedName), el('      ', 'com:conformedDocumentType', f.partFDoc.conformedDocumentType));
    if (f.partFDoc.description) L.push(el('      ', 'com:description', f.partFDoc.description));
    L.push(el('      ', 'com:contents', toBase64Ascii(f.partFDoc.textContent)), '    </com:document>', '  </documents>');
  }
  L.push('</edgarSubmission>', '');
  return L.join('\n');
}

export function redactNportXmlPreview(xml, ro = {}) {
  return redactPiiInText(xml, { ...ro, preserveNumbers: [] });
}
