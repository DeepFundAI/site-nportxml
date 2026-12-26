// NPORTXML Local v1.0.1 — Validation Helpers, Residual Non-ASCII Gate & Redaction Context Builder.
import { XSD_PATTERNS } from './sec-nport-spec.mjs';
import { parseDecimal24, parseIsoDateStrict, redactPiiInText } from './nport-math-pii.mjs';

export function pushFinding(findings, severity, code, scope, field, message, ro) {
  findings.push({
    severity,
    code,
    scope,
    field,
    message: redactPiiInText(message, ro)
  });
}

export function checkAsciiText(findings, ro, scope, field, raw, { required = false, maxLen = 150, nonEntity = false, entity = false } = {}) {
  const s = String(raw ?? '');
  if (!s.trim()) {
    if (required) pushFinding(findings, 'FATAL', 'REQUIRED_FIELD', scope, field, `${field} is required by SEC Form N-PORT 5-XSD.`, ro);
    return false;
  }
  if (XSD_PATTERNS.controlChars.test(s) || XSD_PATTERNS.nonAscii.test(s)) {
    pushFinding(findings, 'FATAL', 'RESIDUAL_NON_ASCII', scope, field, `${field} contains non-ASCII or control character(s) after Auto-Rescue. Replace with printable EDGAR ASCII.`, ro);
    return false;
  }
  if (s.length > maxLen) {
    pushFinding(findings, 'FATAL', 'MAX_LENGTH_EXCEEDED', scope, field, `${field} exceeds maximum length of ${maxLen} characters (got ${s.length}).`, ro);
    return false;
  }
  if (nonEntity && !XSD_PATTERNS.nonEntityType.test(s)) {
    pushFinding(findings, 'FATAL', 'INVALID_EDGAR_CHAR', scope, field, `${field} contains characters disallowed by NON_ENTITY_TYPE.`, ro);
    return false;
  }
  if (entity && !XSD_PATTERNS.entityType.test(s)) {
    pushFinding(findings, 'FATAL', 'INVALID_ENTITY_CHAR', scope, field, `${field} contains characters disallowed by ENTITY_TYPE.`, ro);
    return false;
  }
  return true;
}

export function checkDecimalField(findings, ro, scope, field, raw, opts = {}) {
  const { required = true, ...decOpts } = opts;
  const s = String(raw ?? '');
  if (!s) {
    if (required) pushFinding(findings, 'FATAL', 'REQUIRED_DECIMAL', scope, field, `${field} is required (enter valid decimal${decOpts.allowNA ? ' or N/A' : ''}).`, ro);
    return null;
  }
  const p = parseDecimal24(s, decOpts);
  if (!p.ok) {
    pushFinding(findings, 'FATAL', `INVALID_DECIMAL_${p.reason}`, scope, field, `${field} invalid decimal (${p.reason}): must satisfy SEC DECIMAL_TYPE_24${decOpts.allowNegative === false ? ' (>= 0)' : ''}.`, ro);
    return null;
  }
  return p;
}

export function checkDateField(findings, ro, scope, field, raw, opts = {}) {
  const { required = true, ...dateOpts } = opts;
  const s = String(raw ?? '');
  if (!s) {
    if (required) pushFinding(findings, 'FATAL', 'REQUIRED_DATE', scope, field, `${field} is required (YYYY-MM-DD${dateOpts.allowNA ? ' or N/A' : ''}).`, ro);
    return null;
  }
  const p = parseIsoDateStrict(s, dateOpts);
  if (!p.ok) {
    pushFinding(findings, 'FATAL', `INVALID_DATE_${p.reason}`, scope, field, `${field} must be a valid calendar date YYYY-MM-DD (${dateOpts.minYear || 1980}-${dateOpts.maxYear || 2500}).`, ro);
    return null;
  }
  return p;
}

export function collectRedactOpts(filing) {
  const preserveCiks = [filing.header?.cik, filing.partA?.regCik].filter((x) => XSD_PATTERNS.cik.test(String(x || '').trim())).map((x) => String(x).trim().padStart(10, '0'));
  const preserveLeis = [filing.partA?.regLei, filing.partA?.seriesLei].filter(Boolean);
  const preserveCusips = [];
  const preserveIsins = [];
  const preserveNumbers = [
    filing.header?.accessionNumber,
    filing.partB?.totAssets, filing.partB?.totLiabs, filing.partB?.netAssets, filing.partB?.cshNotRptdInCorD
  ].filter(Boolean);
  const preserveDates = [filing.partA?.repPdEnd, filing.partA?.repPdDate, filing.signature?.dateSigned].filter(Boolean);

  for (const r of filing.holdings || []) {
    if (r.lei && r.lei !== 'N/A') preserveLeis.push(r.lei);
    if (r.cusip && r.cusip !== 'N/A') preserveCusips.push(r.cusip);
    if (r.isin && r.isin !== 'N/A') preserveIsins.push(r.isin);
    for (const n of [r.balance, r.valUSD, r.pctVal, r.exchangeRt, r.cashCollateralVal, r.nonCashCollateralVal, r.loanVal]) {
      if (n) preserveNumbers.push(String(n));
    }
    if (r.maturityDt && r.maturityDt !== 'N/A') preserveDates.push(r.maturityDt);
  }
  const secrets = filing.header?.ccc ? [String(filing.header.ccc)] : [];
  return { secrets, preserveCiks, preserveLeis, preserveCusips, preserveIsins, preserveNumbers, preserveDates };
}
