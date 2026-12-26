// NPORTXML Local v1.0.1 — Tab 1: Submission Header, Part A General Info & Part B Fund Info / NAV Setup.
import {
  SUBMISSION_TYPES, LIVE_TEST_FLAGS, INVESTMENT_COMPANY_TYPES, YES_NO
} from './sec-nport-spec.mjs';
import { US_ISO_STATES, ACTIVE_FOREIGN_COUNTRIES } from './sec-geo-currency.mjs';
import { applySubmissionTypeChange, applyRegistrantCountryMode, syncConditionalFields } from './nport-state.mjs';
import { esc, fieldInput, fieldSelect, toggleBox } from './ui-helpers.mjs';

function isNonZeroVal(v) {
  const s = String(v ?? '').trim();
  return Boolean(s && !/^[+-]?0+(?:\.0+)?$/.test(s));
}

export function renderSetupTab(container, filing, markDirty) {
  if (!container) return;
  const h = filing.header, a = filing.partA, b = filing.partB;
  const confText = h.isConfidential ? 'true (Non-Public NPORT-NP)' : 'false (Public NPORT-P)';
  const b2ExtraOpen = ['amtPayOneYrBanksBorr', 'amtPayOneYrCtrldComp', 'amtPayOneYrOthAffil', 'amtPayAftOneYrBanksBorr', 'amtPayAftOneYrCtrldComp', 'amtPayAftOneYrOthAffil', 'amtPayAftOneYrOther', 'standByCommit', 'liquidPref'].some((k) => isNonZeroVal(b[k]));
  const b56ExtraOpen = ['othMon1Gain', 'othMon2Gain', 'othMon2Appr', 'othMon3Gain', 'othMon3Appr', 'mon2Sales', 'mon2Reinv', 'mon2Redemp', 'mon3Sales', 'mon3Reinv', 'mon3Redemp'].some((k) => isNonZeroVal(b[k]));

  container.innerHTML = `
  <div class="card">
    <div class="card-head">
      <h2>Header Data (&lt;headerData&gt;)</h2>
      <span class="pill ${h.isConfidential ? 'pill-warn' : 'pill-ok'}">isConfidential: ${esc(confText)}</span>
    </div>
    <div class="form-grid-4">
      ${fieldSelect('h.submissionType', 'Submission Type (4 SEC Forms)', SUBMISSION_TYPES, h.submissionType)}
      ${fieldSelect('h.liveTestFlag', 'EDGAR Mode (TEST Default)', LIVE_TEST_FLAGS, h.liveTestFlag)}
      ${fieldInput('h.cik', 'Filer CIK (1-10 digits)', h.cik, { placeholder: '0001999001', maxLen: 10 })}
      ${fieldInput('h.ccc', 'Filer CCC (8 chars, masked everywhere)', h.ccc, { type: 'password', placeholder: 'demo#123', maxLen: 8 })}
      ${fieldSelect('h.invstCompanyType', 'Investment Company Type', INVESTMENT_COMPANY_TYPES, h.invstCompanyType)}
      ${h.isAmendment ? fieldInput('h.accessionNumber', 'Prior Accession Number (Required for /A)', h.accessionNumber, { placeholder: '0001999001-26-000042', maxLen: 20 }) : ''}
      ${h.confirmingCopyFlag ? fieldInput('h.fileNumber', 'Confirming Copy File Number', h.fileNumber, { placeholder: '811-29901', maxLen: 17 }) : ''}
    </div>
    <div class="toolbar mt-12">
      ${toggleBox('h.includeSeriesClass', 'Emit <seriesClassInfo> (Req N-1A/3/4/6)', h.includeSeriesClass)}
      ${toggleBox('h.includeContact', 'Emit <contact>', h.includeContact)}
      ${toggleBox('h.includeNotifications', 'Emit <notifications> (1-3 emails)', h.includeNotifications)}
      ${toggleBox('h.confirmingCopyFlag', 'Confirming Copy Flag', h.confirmingCopyFlag)}
      ${toggleBox('h.returnCopyFlag', 'Return Copy Flag', h.returnCopyFlag)}
    </div>
    ${h.includeSeriesClass ? `<div class="subcard mt-12"><div class="form-grid-2">
      ${fieldInput('h.seriesId', 'Header Series ID (S000000000)', h.seriesId, { placeholder: 'S000099001', maxLen: 10 })}
      ${fieldInput('h.classIds', 'Class IDs (comma-separated C000000000)', h.classIds, { placeholder: 'C000099001, C000099002' })}
    </div></div>` : ''}
    ${h.includeContact ? `<div class="subcard mt-12"><div class="form-grid">
      ${fieldInput('h.contactName', 'Contact Name (<=30)', h.contactName, { maxLen: 30 })}
      ${fieldInput('h.contactPhone', 'Contact Phone (<=20)', h.contactPhone, { maxLen: 20 })}
      ${fieldInput('h.contactEmail', 'Contact Email (Optional)', h.contactEmail, { maxLen: 80 })}
    </div></div>` : ''}
    ${h.includeNotifications ? `<div class="subcard mt-12"><div class="form-grid">
      ${fieldInput('h.notif0', 'Notification Email #1', h.notificationEmails[0] || '', { maxLen: 80 })}
      ${fieldInput('h.notif1', 'Notification Email #2 (Opt)', h.notificationEmails[1] || '', { maxLen: 80 })}
      ${fieldInput('h.notif2', 'Notification Email #3 (Opt)', h.notificationEmails[2] || '', { maxLen: 80 })}
    </div></div>` : ''}
  </div>

  <div class="card">
    <div class="card-head">
      <h2>Part A — General Information (&lt;genInfo&gt;)</h2>
      ${toggleBox('a.isForeignRegistrant', 'Foreign Registrant (<regCountry>)', a.isForeignRegistrant)}
    </div>
    <div class="form-grid">
      ${fieldInput('a.regName', 'Registrant Name (<=150)', a.regName, { maxLen: 150 })}
      ${fieldInput('a.regFileNumber', 'Reg File Number (e.g. 811-29901)', a.regFileNumber, { maxLen: 17 })}
      ${fieldInput('a.regCik', 'Registrant CIK', a.regCik, { maxLen: 10 })}
      ${fieldInput('a.regLei', 'Registrant LEI (Strict 20-char, NO N/A)', a.regLei, { maxLen: 20 })}
      ${fieldInput('a.regStreet1', 'Street 1 (<=40)', a.regStreet1, { maxLen: 40 })}
      ${fieldInput('a.regStreet2', 'Street 2 (Optional <=40)', a.regStreet2, { maxLen: 40 })}
      ${fieldInput('a.regCity', 'City (<=30)', a.regCity, { maxLen: 30 })}
      ${a.isForeignRegistrant
        ? fieldSelect('a.regCountry', 'Foreign ISO Country (249 active)', ACTIVE_FOREIGN_COUNTRIES, a.regCountry)
        : fieldSelect('a.regState', 'US ISO State (57 US-XX codes)', US_ISO_STATES, a.regState)}
      ${fieldInput('a.regZipOrPostalCode', 'ZIP / Postal Code (<=10)', a.regZipOrPostalCode, { maxLen: 10 })}
      ${fieldInput('a.regPhone', 'Registrant Phone (<=20)', a.regPhone, { maxLen: 20 })}
      ${fieldInput('a.seriesName', 'Series Name (<=150)', a.seriesName, { maxLen: 150 })}
      ${fieldInput('a.seriesId', 'Series ID (Optional S + 9 digits)', a.seriesId, { maxLen: 10 })}
      ${fieldInput('a.seriesLei', 'Series LEI (20-char LEI / 10-digit RSSD / N/A)', a.seriesLei, { maxLen: 20 })}
      ${fieldInput('a.repPdEnd', 'Fiscal Year End (YYYY-MM-DD)', a.repPdEnd, { placeholder: '2026-12-31', maxLen: 10 })}
      ${fieldInput('a.repPdDate', 'Reporting Date As Of (YYYY-MM-DD)', a.repPdDate, { placeholder: '2026-11-30', maxLen: 10 })}
      ${fieldSelect('a.isFinalFiling', 'Is Final N-PORT Filing (A.4)', YES_NO, a.isFinalFiling)}
    </div>
  </div>

  <div class="card">
    <div class="card-head">
      <h2>Part B — Assets, NAV, Returns, Flows &amp; v1.13 Names Rule (&lt;fundInfo&gt;)</h2>
    </div>
    <div class="form-grid-4">
      ${fieldInput('b.totAssets', 'B.1.a Total Assets (USD)', b.totAssets, { inputmode: 'decimal' })}
      ${fieldInput('b.totLiabs', 'B.1.b Total Liabilities (>=0)', b.totLiabs, { inputmode: 'decimal' })}
      ${fieldInput('b.netAssets', 'B.1.c Net Assets (Assets - Liabs)', b.netAssets, { inputmode: 'decimal' })}
      ${fieldInput('b.cshNotRptdInCorD', 'B.2.f Cash Not in C/D (Opt >=0)', b.cshNotRptdInCorD, { inputmode: 'decimal' })}
      ${fieldInput('b.amtPayOneYrOther', 'B.2.c Payables <=1yr Other', b.amtPayOneYrOther, { inputmode: 'decimal' })}
      ${fieldInput('b.assetsAttrMiscSec', 'B.2.a Assets Misc Sec', b.assetsAttrMiscSec, { inputmode: 'decimal' })}
      ${fieldInput('b.assetsInvested', 'B.2.b Assets Invested', b.assetsInvested, { inputmode: 'decimal' })}
      ${fieldInput('b.delayDeliv', 'B.2.d Delayed Delivery', b.delayDeliv, { inputmode: 'decimal' })}
    </div>
    <details class="details-box mt-12"${b2ExtraOpen ? ' open' : ''}>
      <summary>B.2 Full Required Payables, Commitments &amp; Preferred Stock (9 XML fields — 100% DOM Exposed)</summary>
      <div class="form-grid-4 mt-12">
        ${fieldInput('b.amtPayOneYrBanksBorr', 'B.2.c <=1yr Banks Borr (>=0)', b.amtPayOneYrBanksBorr, { inputmode: 'decimal' })}
        ${fieldInput('b.amtPayOneYrCtrldComp', 'B.2.c <=1yr Ctrld Comp (>=0)', b.amtPayOneYrCtrldComp, { inputmode: 'decimal' })}
        ${fieldInput('b.amtPayOneYrOthAffil', 'B.2.c <=1yr Oth Affil (>=0)', b.amtPayOneYrOthAffil, { inputmode: 'decimal' })}
        ${fieldInput('b.amtPayAftOneYrBanksBorr', 'B.2.c >1yr Banks Borr (>=0)', b.amtPayAftOneYrBanksBorr, { inputmode: 'decimal' })}
        ${fieldInput('b.amtPayAftOneYrCtrldComp', 'B.2.c >1yr Ctrld Comp (>=0)', b.amtPayAftOneYrCtrldComp, { inputmode: 'decimal' })}
        ${fieldInput('b.amtPayAftOneYrOthAffil', 'B.2.c >1yr Oth Affil (>=0)', b.amtPayAftOneYrOthAffil, { inputmode: 'decimal' })}
        ${fieldInput('b.amtPayAftOneYrOther', 'B.2.c >1yr Other (>=0)', b.amtPayAftOneYrOther, { inputmode: 'decimal' })}
        ${fieldInput('b.standByCommit', 'B.2.d Standby Commit (>=0)', b.standByCommit, { inputmode: 'decimal' })}
        ${fieldInput('b.liquidPref', 'B.2.e Liquidation Pref (>=0)', b.liquidPref, { inputmode: 'decimal' })}
      </div>
    </details>
    <div class="subcard mt-12">
      <div class="form-grid-4">
        ${fieldInput('b.returnClassId', 'B.5 Class ID (Opt)', b.returnClassId, { maxLen: 10 })}
        ${fieldInput('b.rtn1', 'B.5 Month 1 Return % (or N/A)', b.rtn1, { inputmode: 'decimal' })}
        ${fieldInput('b.rtn2', 'B.5 Month 2 Return % (or N/A)', b.rtn2, { inputmode: 'decimal' })}
        ${fieldInput('b.rtn3', 'B.5 Month 3 Return % (or N/A)', b.rtn3, { inputmode: 'decimal' })}
        ${fieldInput('b.mon1Sales', 'B.6 Mon1 Sales', b.mon1Sales, { inputmode: 'decimal' })}
        ${fieldInput('b.mon1Reinv', 'B.6 Mon1 Reinv', b.mon1Reinv, { inputmode: 'decimal' })}
        ${fieldInput('b.mon1Redemp', 'B.6 Mon1 Redemp (>=0)', b.mon1Redemp, { inputmode: 'decimal' })}
        ${fieldInput('b.othMon1Appr', 'B.5 Mon1 Unrealized Appr', b.othMon1Appr, { inputmode: 'decimal' })}
      </div>
    </div>
    <details class="details-box mt-12"${b56ExtraOpen ? ' open' : ''}>
      <summary>B.5 / B.6 Months 1–3 Realized Gains, Unrealized Appr &amp; Share Flows (11 XML fields — 100% DOM Exposed)</summary>
      <div class="form-grid-4 mt-12">
        ${fieldInput('b.othMon1Gain', 'B.5 Mon1 Realized Gain', b.othMon1Gain, { inputmode: 'decimal' })}
        ${fieldInput('b.othMon2Gain', 'B.5 Mon2 Realized Gain', b.othMon2Gain, { inputmode: 'decimal' })}
        ${fieldInput('b.othMon2Appr', 'B.5 Mon2 Unrealized Appr', b.othMon2Appr, { inputmode: 'decimal' })}
        ${fieldInput('b.othMon3Gain', 'B.5 Mon3 Realized Gain', b.othMon3Gain, { inputmode: 'decimal' })}
        ${fieldInput('b.othMon3Appr', 'B.5 Mon3 Unrealized Appr', b.othMon3Appr, { inputmode: 'decimal' })}
        ${fieldInput('b.mon2Sales', 'B.6 Mon2 Sales', b.mon2Sales, { inputmode: 'decimal' })}
        ${fieldInput('b.mon2Reinv', 'B.6 Mon2 Reinv', b.mon2Reinv, { inputmode: 'decimal' })}
        ${fieldInput('b.mon2Redemp', 'B.6 Mon2 Redemp (>=0)', b.mon2Redemp, { inputmode: 'decimal' })}
        ${fieldInput('b.mon3Sales', 'B.6 Mon3 Sales', b.mon3Sales, { inputmode: 'decimal' })}
        ${fieldInput('b.mon3Reinv', 'B.6 Mon3 Reinv', b.mon3Reinv, { inputmode: 'decimal' })}
        ${fieldInput('b.mon3Redemp', 'B.6 Mon3 Redemp (>=0)', b.mon3Redemp, { inputmode: 'decimal' })}
      </div>
    </details>
    <div class="toolbar mt-12">
      ${toggleBox('b.includeLiquidInvst', 'Emit B.7 <liquidInvst> (HLIM)', b.includeLiquidInvst)}
      ${toggleBox('b.includeNamesRule', 'Emit B.11 v1.13 <namesRuleInvstPolicy>', b.includeNamesRule)}
    </div>
    ${b.includeLiquidInvst ? `<div class="subcard mt-12"><div class="form-grid-4">
      ${fieldInput('b.highlyLiquidInvst', 'B.7.a HLIM % (or N/A)', b.highlyLiquidInvst, { inputmode: 'decimal' })}
      ${fieldInput('b.daysOfHolding', 'B.7.b Days (0-31 or N/A)', b.daysOfHolding, { maxLen: 3 })}
      ${fieldSelect('b.isChangeRepPd', 'B.7.c Changed in Period', ['N', 'N/A', 'Y'], b.isChangeRepPd)}
      ${b.isChangeRepPd === 'Y' ? fieldInput('b.rptPdChangeVal', 'B.7.c.i Changed HLIM Value', b.rptPdChangeVal, { inputmode: 'decimal' }) : ''}
    </div></div>` : ''}
    ${b.includeNamesRule ? `<div class="subcard mt-12"><div class="form-grid">
      ${fieldInput('b.namesRuleTerm', 'B.11 Term (<=100)', b.namesRuleTerm, { maxLen: 100 })}
      ${fieldInput('b.fundsEightyPercentBasket', 'B.11 80% Basket (0-100 or N/A)', b.fundsEightyPercentBasket, { inputmode: 'decimal' })}
      ${fieldInput('b.namesRuleDef', 'B.11 Definition of Term (<=5000)', b.namesRuleDef, { maxLen: 5000 })}
    </div></div>` : ''}
  </div>`;

  container.querySelectorAll('[data-bind]').forEach((el) => {
    const evt = el.tagName === 'SELECT' ? 'change' : 'input';
    el.addEventListener(evt, () => {
      const [grp, key] = el.dataset.bind.split('.');
      if (grp === 'h') {
        if (key === 'submissionType') { applySubmissionTypeChange(filing, el.value); markDirty(true); return; }
        if (key.startsWith('notif')) h.notificationEmails[Number(key.slice(5))] = el.value;
        else h[key] = el.value;
      } else if (grp === 'a') {
        a[key] = el.value;
      } else if (grp === 'b') {
        b[key] = el.value;
        if (key === 'isChangeRepPd') { syncConditionalFields(filing); markDirty(true); return; }
      }
      markDirty(false);
    });
  });
  container.querySelectorAll('[data-toggle]').forEach((el) => {
    el.addEventListener('change', () => {
      const [grp, key] = el.dataset.toggle.split('.');
      if (grp === 'a' && key === 'isForeignRegistrant') applyRegistrantCountryMode(filing, el.checked);
      else if (grp === 'h') h[key] = el.checked;
      else if (grp === 'b') b[key] = el.checked;
      syncConditionalFields(filing);
      markDirty(true);
    });
  });
}
