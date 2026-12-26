// NPORTXML Local v1.0.1 — Official SEC Form N-PORT XML v1.13 (EDGAR Release 25.1) 5-XSD Canonical Specification.

export const SPEC_VERSION = '1.13';
export const EDGAR_RELEASE = '25.1';

export const XML_NS = Object.freeze({
  nport: 'http://www.sec.gov/edgar/nport',
  com: 'http://www.sec.gov/edgar/common',
  ncom: 'http://www.sec.gov/edgar/nportcommon'
});

export const SUBMISSION_TYPES = Object.freeze(['NPORT-P', 'NPORT-P/A', 'NPORT-NP', 'NPORT-NP/A']);
export const LIVE_TEST_FLAGS = Object.freeze(['TEST', 'LIVE']);
export const INVESTMENT_COMPANY_TYPES = Object.freeze(['N-1A', 'N-1', 'N-2', 'N-3', 'N-4', 'N-5', 'N-6', 'S-6']);
export const SERIES_CLASS_REQUIRED_TYPES = new Set(['N-1A', 'N-3', 'N-4', 'N-6']);

export const UNIT_TYPES = Object.freeze(['NS', 'PA', 'NC', 'OU']);
export const PAYOFF_PROFILES = Object.freeze(['Long', 'Short', 'N/A']);
export const FAIR_VALUE_LEVELS = Object.freeze(['1', '2', '3', 'N/A']);
export const LIQUIDITY_CATEGORIES = Object.freeze(['HLI', 'MLI', 'LLI', 'ILI']);
export const LIQUIDITY_CIRCUMSTANCES = Object.freeze(['DIFF_LIQUIDITY_FEATURES', 'MULTI_SUBADVISORS', 'POSITION_THRU_EVAL']);
export const COUPON_CATEGORIES = Object.freeze(['Fixed', 'Floating', 'Variable', 'None']);
export const YES_NO = Object.freeze(['Y', 'N']);
export const NO_NA = Object.freeze(['N', 'N/A']);

export const MVP_ASSET_CATEGORIES = Object.freeze([
  'STIV', 'RA', 'EC', 'EP', 'DBT', 'SN', 'LON', 'ABS-MBS', 'ABS-APCP', 'ABS-CBDO', 'ABS-O', 'COMM', 'RE', 'OTHER'
]);
export const OUT_OF_MVP_ASSET_CATEGORIES = Object.freeze(['DCO', 'DCR', 'DE', 'DFE', 'DIR', 'DO']);
export const MVP_ASSET_SET = new Set(MVP_ASSET_CATEGORIES);
export const OUT_OF_MVP_ASSET_SET = new Set(OUT_OF_MVP_ASSET_CATEGORIES);

export const ISSUER_CATEGORIES = Object.freeze(['CORP', 'UST', 'USGA', 'USGSE', 'MUN', 'NUSS', 'PF', 'RF', 'OTHER']);
export const ISSUER_CATEGORY_SET = new Set(ISSUER_CATEGORIES);

export const PART_F_DOC_TYPES = Object.freeze(['NPORT-EX', 'COVER', 'CORRESP']);

export const ITEM_CATEGORIES = Object.freeze((
  'A.1.a A.1.b A.1.c A.1.d A.1.e A.2.a A.2.b A.2.c A.3.a A.3.b A.4 ' +
  'B.1 B.1.a B.1.b B.1.c B.2 B.2.a B.2.b B.2.c B.2.d B.2.e B.2.f B.3 B.3.a B.3.b B.3.c ' +
  'B.4 B.4.a B.4.a.i B.4.a.ii B.4.a.iii B.4.b B.4.b.i B.4.b.ii B.4.b.iii B.5 B.5.a B.5.b B.5.c B.5.d ' +
  'B.6 B.6.a B.6.b B.6.c B.7 B.7.a B.7.b B.7.c B.7.c.i B.8 B.8.1 B.8.2 B.8.3 ' +
  'B.9 B.9.a B.9.b B.9.c B.9.d B.10 B.10.a B.10.b B.10.b.i B.10.b.ii B.10.b.iii B.10.c B.11 B.11.a B.11.b ' +
  'C.1 C.1.a C.1.b C.1.c C.1.d C.1.e.i C.1.e.ii C.1.e.iii C.2 C.2.a C.2.b C.2.c C.2.d C.2.e C.3 C.4 C.4.a C.4.b ' +
  'C.5.a C.5.b C.6 C.7 C.7.a.i C.7.a.ii C.7.a.iii C.7.a.iv C.7.b C.8 C.9 C.9.a C.9.b.i C.9.b.ii C.9.c C.9.d C.9.e ' +
  'C.9.f C.9.f.i C.9.f.ii C.9.f.iii C.9.f.iv C.9.f.v C.10 C.10.a C.10.b.i C.10.b.ii C.10.c C.10.d C.10.e C.10.f ' +
  'C.10.f.i C.10.f.ii C.10.f.iii C.11 C.11.a C.11.b.i C.11.c C.11.c.i C.11.c.ii C.11.c.iii.1 C.11.c.iii.2 ' +
  'C.11.c.iii.3 C.11.c.iv C.11.c.v C.11.c.vi C.11.c.vii C.11.c.viii C.11.d C.11.d.i C.11.d.ii C.11.d.iii ' +
  'C.11.d.iv C.11.d.v C.11.e C.11.e.i C.11.e.ii C.11.e.iii C.11.e.iv C.11.f C.11.f.i.1 C.11.f.i.2 C.11.f.ii ' +
  'C.11.f.iii C.11.f.iv C.11.f.v C.11.g C.11.g.i C.11.g.ii C.11.g.iii C.11.g.iv C.11.g.v C.12 C.12.a C.12.b C.12.c ' +
  'D.1 D.1.a D.1.b D.1.c D.1.d D.1.e.i D.1.e.ii D.1.e.iii D.2 D.2.a D.2.b D.2.c D.2.d D.2.e D.3 D.4 D.4.a D.4.b ' +
  'D.5.a D.5.b D.6 D.7 D.7.a.i D.7.a.ii D.7.a.iii D.7.a.iv D.7.b D.8 D.9 D.9.a D.9.b.i D.9.b.ii D.9.c D.9.d D.9.e ' +
  'D.9.f D.9.f.i D.9.f.ii D.9.f.iii D.9.f.iv D.9.f.v D.10 D.10.a D.10.b.i D.10.b.ii D.10.c D.10.d D.10.e D.10.f ' +
  'D.10.f.i D.10.f.ii D.10.f.iii D.11 D.11.a D.11.b.i D.11.c D.11.c.i D.11.c.ii D.11.c.iii.1 D.11.c.iii.2 ' +
  'D.11.c.iii.3 D.11.c.iv D.11.c.v D.11.c.vi D.11.c.vii D.11.c.viii D.11.d D.11.d.i D.11.d.ii D.11.d.iii ' +
  'D.11.d.iv D.11.d.v D.11.e D.11.e.i D.11.e.ii D.11.e.iii D.11.e.iv D.11.f D.11.f.i.1 D.11.f.i.2 D.11.f.ii ' +
  'D.11.f.iii D.11.f.iv D.11.f.v D.11.g D.11.g.i D.11.g.ii D.11.g.iii D.11.g.iv D.11.g.v D.12 D.12.a D.12.b D.12.c'
).split(' '));
export const ITEM_CATEGORY_SET = new Set(ITEM_CATEGORIES);

export const XSD_PATTERNS = Object.freeze({
  cik: /^\d{1,10}$/,
  cccNoSpace: /^\S{8}$/,
  cccDigit: /\d/,
  cccSpecial: /[@#$*]/,
  accessionNumber: /^\d{1,10}-\d{1,2}-\d{1,6}$/,
  fileNumber: /^(?:\d{1,3}-\d{1,8}(?:-[A-Za-z0-9]{1,4})?|24R-\d{1,8}(?:-[A-Za-z0-9]{1,4})?|NEW)$/,
  seriesId: /^[Ss]\d{9}$/,
  classId: /^[Cc]\d{9}$/,
  regLei: /^[0-9A-Z]{18}[0-9]{2}$/,
  leiRssNa: /^(?:[0-9A-Z]{18}[0-9]{2}|\d{10}|N\/A)$/,
  cusipNa: /^(?:[0-9A-Z]{5}[0-9A-Z#*@&]{3}[0-9]|N\/A)$/,
  isinNa: /^(?:[A-Z]{2}[0-9A-Z]{5}[0-9A-Z#*@&]{3}[A-Z0-9][0-9]|N\/A)$/,
  email: /^([a-zA-Z0-9_\-.]+)@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.)|(([a-zA-Z0-9-]+\.)+))([a-zA-Z]{2,7}|[0-9]{1,3})(\]?)$/,
  edgarPhone: /^[a-zA-Z0-9\s#(),.\-]{1,20}$/,
  isoDate: /^\d{4}-\d{2}-\d{2}$/,
  daysOfHolding: /^(?:[0-9]|[12][0-9]|3[01]|N\/A)$/,
  docName: /^[a-zA-Z0-9][\w._-]*\.(?:htm|txt|pdf|xml|jpg|gif|fil|xsd)$/i,
  nonAscii: /[^\x09\x0A\x0D\x20-\x7E]/,
  controlChars: /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/,
  entityType: /^[a-zA-Z0-9 ./?;:'`!~,@#$%^*()[\]{}_+=|\-&]+$/,
  nonEntityType: /^[a-zA-Z0-9\r\t\n ./?;:'`!~,@#$%^*&\\()[\]{}_+=|\-<|>"]+$/
});

export function isAmendmentType(subType) {
  return subType === 'NPORT-P/A' || subType === 'NPORT-NP/A';
}

export function isConfidentialType(subType) {
  return subType === 'NPORT-NP' || subType === 'NPORT-NP/A';
}

export function isValidCcc(raw) {
  const s = String(raw ?? '');
  return XSD_PATTERNS.cccNoSpace.test(s) && XSD_PATTERNS.cccDigit.test(s) && XSD_PATTERNS.cccSpecial.test(s);
}
