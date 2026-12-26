// NPORTXML Local v1.0.1 — Exact BigInt Fixed-Point Decimal Math (scale 10^8, <=24 digits), ISO Dates & Full-Surface PII Redaction.
import { SUBMISSION_TYPES, LIVE_TEST_FLAGS, XSD_PATTERNS } from './sec-nport-spec.mjs';

export const SCALE8 = 100000000n;
const ZERO = 0n;

export function parseDecimal24(raw, opts = {}) {
  const { allowNegative = true, allowNA = false, minScaled8 = null, maxScaled8 = null } = opts;
  const s = String(raw ?? '');
  if (!s) return { ok: false, reason: 'EMPTY' };
  if (/^\s|\s$/.test(s)) return { ok: false, reason: 'WHITESPACE' };
  if (s === 'N/A') return allowNA ? { ok: true, isNA: true, scaled8: null, canonical: 'N/A' } : { ok: false, reason: 'NA_NOT_ALLOWED' };
  if (/[eE]/.test(s)) return { ok: false, reason: 'SCIENTIFIC' };
  if (/[$,€£%]/.test(s)) return { ok: false, reason: 'SYMBOL_OR_COMMA' };
  const m = /^([+-])?(\d+)(?:\.(\d+))?$/.exec(s);
  if (!m) return { ok: false, reason: 'NON_NUMERIC' };
  const neg = m[1] === '-';
  if (neg && !allowNegative) return { ok: false, reason: 'NEGATIVE' };
  const intRaw = m[2].replace(/^0+(?=\d)/, '');
  const fracRaw = m[3] ?? '';
  if (fracRaw.length > 8) return { ok: false, reason: 'TOO_MANY_DECIMALS' };
  const totalDigits = (intRaw === '0' && fracRaw.length > 0 ? 0 : intRaw.length) + fracRaw.length;
  if (Math.max(1, totalDigits) > 24) return { ok: false, reason: 'OVERFLOW_24_DIGITS' };
  const absScaled8 = BigInt(intRaw) * SCALE8 + BigInt(fracRaw.padEnd(8, '0'));
  const scaled8 = neg && absScaled8 !== ZERO ? -absScaled8 : absScaled8;
  if (!allowNegative && scaled8 < ZERO) return { ok: false, reason: 'NEGATIVE' };
  if (minScaled8 !== null && scaled8 < minScaled8) return { ok: false, reason: 'BELOW_MIN' };
  if (maxScaled8 !== null && scaled8 > maxScaled8) return { ok: false, reason: 'ABOVE_MAX' };
  const sign = scaled8 < ZERO ? '-' : '';
  const canonical = fracRaw.length > 0 ? `${sign}${intRaw}.${fracRaw}` : `${sign}${intRaw}`;
  return { ok: true, isNA: false, scaled8, canonical, fracDigits: fracRaw.length };
}

export function tryRescueDecimal24(raw, opts = {}) {
  const original = String(raw ?? '');
  let cand = original.trim().replace(/\u2212/g, '-');
  if (!cand) return { ok: false, reason: 'EMPTY' };
  if (cand.toUpperCase() === 'N/A' || cand.toUpperCase() === 'NA') {
    const p = parseDecimal24('N/A', opts);
    return p.ok ? { ...p, changed: original !== 'N/A' } : p;
  }
  if (/[eE]/.test(cand)) return { ok: false, reason: 'SCIENTIFIC' };
  if (/[€£]/.test(cand)) return { ok: false, reason: 'FOREIGN_SYMBOL' };
  if (/^\(.+\)$/.test(cand) && opts.allowNegative !== false) {
    cand = `-${cand.slice(1, -1).trim()}`;
  }
  cand = cand.replace(/^(?:USD|\$)\s*/i, '').replace(/\s*(?:USD|%)$/i, '').trim();
  if (/^[+-]?\d{1,3}(?:,\d{3})+(?:\.\d+)?$/.test(cand)) cand = cand.replace(/,/g, '');
  const parsed = parseDecimal24(cand, opts);
  if (!parsed.ok) return parsed;
  return { ...parsed, changed: parsed.canonical !== original };
}

export function computeExpectedPctValScaled8(valUsdScaled8, netAssetsScaled8) {
  if (netAssetsScaled8 === null || netAssetsScaled8 <= ZERO) {
    return { ok: false, reason: 'NON_POSITIVE_NET_ASSETS' };
  }
  const num = valUsdScaled8 * 100n * SCALE8;
  const neg = num < ZERO;
  const absNum = neg ? -num : num;
  const q = (absNum + netAssetsScaled8 / 2n) / netAssetsScaled8;
  return { ok: true, scaled8: neg ? -q : q };
}

export function absBigInt(v) { return v < ZERO ? -v : v; }

export function formatScaled8(scaled8, minFrac = 2, maxFrac = 6) {
  if (scaled8 === null || scaled8 === undefined) return 'N/A';
  const neg = scaled8 < ZERO;
  const abs = neg ? -scaled8 : scaled8;
  const whole = (abs / SCALE8).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  let frac = (abs % SCALE8).toString().padStart(8, '0').slice(0, maxFrac).replace(/0+$/, '');
  if (frac.length < minFrac) frac = frac.padEnd(minFrac, '0');
  return `${neg ? '-' : ''}${whole}${frac ? `.${frac}` : ''}`;
}

export function formatUsdScaled8(scaled8) {
  if (scaled8 === null || scaled8 === undefined) return 'N/A';
  const neg = scaled8 < ZERO;
  const abs = neg ? -scaled8 : scaled8;
  const cents = (abs + 500000n) / 1000000n;
  const whole = (cents / 100n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const frac = (cents % 100n).toString().padStart(2, '0');
  return `${neg ? '-' : ''}$${whole}.${frac}`;
}

export function isRealCalendarDate(y, m, d, minYear = 1980, maxYear = 2500) {
  if (!Number.isInteger(y) || !Number.isInteger(m) || !Number.isInteger(d)) return false;
  if (y < minYear || y > maxYear || m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export function parseIsoDateStrict(raw, { minYear = 1980, maxYear = 2500, allowNA = false } = {}) {
  const s = String(raw ?? '');
  if (s === 'N/A') return allowNA ? { ok: true, isNA: true, canonical: 'N/A' } : { ok: false, reason: 'NA_NOT_ALLOWED' };
  if (!XSD_PATTERNS.isoDate.test(s)) return { ok: false, reason: 'FORMAT' };
  const [y, m, d] = s.split('-').map(Number);
  if (!isRealCalendarDate(y, m, d, minYear, maxYear)) return { ok: false, reason: 'CALENDAR' };
  return { ok: true, isNA: false, canonical: s };
}

export function tryRescueIsoDate(raw, opts = {}) {
  const original = String(raw ?? '');
  const s = original.trim();
  if (!s) return { ok: false, reason: 'EMPTY' };
  if (s.toUpperCase() === 'N/A') return parseIsoDateStrict('N/A', opts);
  const { minYear = 1980, maxYear = 2500 } = opts;
  const iso = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(s);
  if (iso) {
    const y = Number(iso[1]), m = Number(iso[2]), d = Number(iso[3]);
    if (!isRealCalendarDate(y, m, d, minYear, maxYear)) return { ok: false, reason: 'CALENDAR' };
    const canonical = `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    return { ok: true, canonical, changed: canonical !== original };
  }
  const us = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(s);
  if (us) {
    const m = Number(us[1]), d = Number(us[2]), y = Number(us[3]);
    if (!isRealCalendarDate(y, m, d, minYear, maxYear)) return { ok: false, reason: 'CALENDAR' };
    const canonical = `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    return { ok: true, canonical, changed: canonical !== original };
  }
  return { ok: false, reason: 'FORMAT' };
}

export function maskCcc(raw) { return String(raw ?? '').trim() ? '********' : ''; }

export function redactPiiInText(input, opts = {}) {
  let s = String(input ?? '');
  if (!s) return s;
  s = s.replace(/(<ccc>)([\s\S]*?)(<\/ccc>)/gi, '$1********$3');
  s = s.replace(/(&lt;ccc&gt;)([\s\S]*?)(&lt;\/ccc&gt;)/gi, '$1********$3');
  const stashed = [];
  const stash = (full) => { const t = `\u0001NPKEEP_${stashed.length}_\u0002`; stashed.push(full); return t; };
  // Exempt legitimate CIKs, LEIs, CUSIPs, ISINs, accession numbers, monetary amounts, share balances, pctVal, exchangeRt, ISO dates
  s = s.replace(/(<(?:cik|regCik|regLei|seriesLei|lei|cusip|accessionNumber|totAssets|totLiabs|netAssets|valUSD|pctVal|balance|cshNotRptdInCorD|repPdEnd|repPdDate|maturityDt|ncom:dateSigned)>)([^<]+)(<\/(?:cik|regCik|regLei|seriesLei|lei|cusip|accessionNumber|totAssets|totLiabs|netAssets|valUSD|pctVal|balance|cshNotRptdInCorD|repPdEnd|repPdDate|maturityDt|ncom:dateSigned)>)/gi, stash);
  s = s.replace(/<isin\s+value="[A-Z0-9#*@&]{12}"\s*\/>/gi, stash);
  for (const sec of (opts.secrets || []).map((x) => String(x || '').trim()).filter((x) => x.length >= 4)) {
    s = s.replace(new RegExp(sec.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), '********');
  }
  const keepSet = new Set([
    ...(opts.preserveCiks || []), ...(opts.preserveLeis || []),
    ...(opts.preserveCusips || []), ...(opts.preserveIsins || []),
    ...(opts.preserveNumbers || []), ...(opts.preserveDates || [])
  ].map((x) => String(x || '').trim()).filter(Boolean));
  s = s.replace(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, '[EMAIL-REDACTED]');
  s = s.replace(/(?<!\d)\d{3}[-\s]\d{2}[-\s]\d{4}(?!\d)/g, '***-**-****');
  // International phones (+44 20 7946 0958, +49 30 12345678, +33 1 42 68 53 00, +44 (0)20 7946 0958, 0044 ...)
  s = s.replace(/(?<![A-Za-z\d.])(?:\+[1-9]\d{0,2}|00[1-9]\d{0,2})(?:[\s.-]+(?:\(\d{1,3}\)\s*)?\d{1,10}){1,5}(?![A-Za-z\d.])/g, (m) => {
    if (!/[\s()-]/.test(m)) return m;
    if (/^\d{4}-\d{2}-\d{2}$/.test(m) || /^\d{1,10}-\d{1,2}-\d{1,6}$/.test(m)) return m;
    const digits = m.replace(/\D/g, '');
    const eff = m.startsWith('00') ? digits.slice(2) : digits;
    if (eff.length < 8 || eff.length > 15) return m;
    return (keepSet.has(m) || keepSet.has(digits)) ? m : '[PHONE-REDACTED]';
  });
  s = s.replace(/(?<![A-Za-z\d.])(?:\+?1[\s.-]?)?\(?[2-9]\d{2}\)?[\s.-]?[2-9]\d{2}[\s.-]?\d{4}(?![A-Za-z\d.])/g, (m) => {
    const digits = m.replace(/\D/g, '');
    return (keepSet.has(m) || keepSet.has(digits)) ? m : '[PHONE-REDACTED]';
  });
  s = s.replace(/(?<![A-Za-z\d.])\d{9}(?![A-Za-z\d.])/g, (m) => (keepSet.has(m) ? m : '***-**-****'));
  for (let i = 0; i < stashed.length; i += 1) s = s.replace(`\u0001NPKEEP_${i}_\u0002`, () => stashed[i]);
  return s;
}

export function csvCell(value) {
  let s = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  if (/[",\r\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function safeSubTypeDisplay(v) { return SUBMISSION_TYPES.includes(v) ? v : (String(v ?? '').trim() ? 'INVALID' : 'MISSING'); }
export function safeLiveTestDisplay(v) { return LIVE_TEST_FLAGS.includes(v) ? v : (String(v ?? '').trim() ? 'INVALID' : 'MISSING'); }
export function safeCikDisplay(v) { const s = String(v ?? '').trim(); return !s ? 'MISSING' : (XSD_PATTERNS.cik.test(s) ? s.padStart(10, '0') : 'INVALID'); }
export function safeIsoDateDisplay(v) { const s = String(v ?? '').trim(); return !s ? 'MISSING' : (parseIsoDateStrict(s).ok ? s : 'INVALID'); }
export function safeFilenameTag(v, fallback = 'draft') { return String(v ?? '').trim().replace(/\//g, '_').replace(/[^A-Za-z0-9_-]/g, '') || fallback; }
