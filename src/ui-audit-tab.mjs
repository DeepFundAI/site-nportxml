// NPORTXML Local v1.0.1 — Tab 3: 5-XSD Validation Findings, Auto-Rescue Log, Masked XML Preview & Locked Exports.
import { formatUsdScaled8, formatScaled8, redactPiiInText } from './nport-math-pii.mjs';
import { redactNportXmlPreview } from './nport-xml.mjs';
import { esc } from './ui-helpers.mjs';

export function renderAuditTab(container, state, handlers) {
  if (!container) return;
  const v = state.validation;
  const unlocked = Boolean(!state.dirty && v?.canExport);
  const s = v?.summary || {};
  const statusLabel = state.dirty || !v ? 'DIRTY · LOCKED' : (v.canExport ? 'READY · 0 FATAL' : `BLOCKED · ${v.fatalCount} FATAL`);

  const findingRows = (v?.findings || []).map((item) => `
    <tr>
      <td data-label="Severity" class="${item.severity === 'FATAL' ? 'sev-err' : 'sev-warn'}">${esc(item.severity)}</td>
      <td data-label="Rule" class="mono">${esc(item.code)}</td>
      <td data-label="Location" class="mono">${esc(`${item.scope}.${item.field}`)}</td>
      <td data-label="Details">${esc(item.message)}</td>
    </tr>`).join('');

  const ro = v?.redactOpts || {};
  const rescueRows = (v?.rescues || []).map((r) => `
    <tr>
      <td data-label="Rule" class="mono">${esc(r.code)}</td>
      <td data-label="Field" class="mono">${esc(`${r.scope}.${r.field}`)}</td>
      <td data-label="Before" class="mono">${esc(redactPiiInText(r.before, ro))}</td>
      <td data-label="After" class="mono">${esc(redactPiiInText(r.after, ro))}</td>
      <td data-label="Note">${esc(redactPiiInText(r.note, ro))}</td>
    </tr>`).join('');

  const previewXml = unlocked && state.lastXml ? redactNportXmlPreview(state.lastXml, v.redactOpts) : '';

  container.innerHTML = `
  <div class="card">
    <div class="card-head">
      <h2>5-XSD Audit Gate &amp; Export Controls</h2>
      <div class="toolbar">
        <button type="button" class="btn btn-primary" id="btnRunValidate">Validate &amp; Auto-Rescue</button>
        <button type="button" class="btn" id="btnDlXml"${unlocked ? '' : ' disabled'}>Download Form N-PORT XML</button>
        <button type="button" class="btn" id="btnDlCsv"${unlocked ? '' : ' disabled'}>Download Redacted Audit CSV</button>
        <button type="button" class="btn" id="btnDlPdf"${unlocked ? '' : ' disabled'}>Download Redacted A4 PDF</button>
      </div>
    </div>
    <div class="kpi-grid">
      <div class="kpi"><div class="kpi-label">Export Gate</div><div class="kpi-val">${esc(statusLabel)}</div></div>
      <div class="kpi"><div class="kpi-label">B.1 Net Assets (NAV)</div><div class="kpi-val">${v ? esc(formatUsdScaled8(s.netAssetsScaled8)) : '—'}</div></div>
      <div class="kpi"><div class="kpi-label">Part C SUM(valUSD)</div><div class="kpi-val">${v ? esc(formatUsdScaled8(s.sumValUsdScaled8)) : '—'}</div></div>
      <div class="kpi"><div class="kpi-label">SUM(pctVal)</div><div class="kpi-val">${v ? esc(`${formatScaled8(s.sumPctValScaled8, 2, 4)}%`) : '—'}</div></div>
      <div class="kpi"><div class="kpi-label">FATAL / WARN / Rescues</div><div class="kpi-val">${v ? `${v.fatalCount} / ${v.warnCount} / ${(v.rescues || []).length}` : '—'}</div></div>
    </div>
    ${state.dirty ? '<div class="notice notice-warn">Inputs modified or not yet validated. Exports remain locked until Validate &amp; Auto-Rescue finishes with 0 FATAL findings.</div>' : ''}
  </div>

  <div class="card">
    <div class="card-head"><h3>Validation Findings (${v ? (v.findings || []).length : 0})</h3></div>
    <div class="table-wrap">
      <table class="stack-mobile">
        <thead><tr><th>Severity</th><th>Rule</th><th>Location</th><th>Redacted Message</th></tr></thead>
        <tbody>${findingRows || `<tr><td colspan="4">${v ? 'PASS: 0 FATAL and 0 WARNING findings.' : 'Run Validate & Auto-Rescue to inspect 5-XSD findings.'}</td></tr>`}</tbody>
      </table>
    </div>
  </div>

  ${(v?.rescues || []).length > 0 ? `<div class="card">
    <div class="card-head"><h3>Auditable Unicode &amp; Format Auto-Rescue Log (${v.rescues.length})</h3></div>
    <div class="table-wrap">
      <table class="stack-mobile">
        <thead><tr><th>Rule</th><th>Field</th><th>Before</th><th>After</th><th>Note</th></tr></thead>
        <tbody>${rescueRows}</tbody>
      </table>
    </div>
  </div>` : ''}

  <div class="card">
    <div class="card-head">
      <h3>Masked Form N-PORT XML v1.13 Preview (CCC &amp; PII Redacted)</h3>
      <span class="pill">CCC: ********</span>
    </div>
    <p class="field-hint">Preview masks <code>&lt;ccc&gt;</code> as <code>********</code> and redacts free-text PII while preserving CIK/LEI/CUSIP/ISIN/monetary figures. The downloaded XML contains your exact entered EDGAR credentials for SEC TEST/LIVE transmission.</p>
    <pre class="code-preview" id="xmlPreviewBox">${esc(previewXml || 'Validate with 0 FATAL findings to unlock the 5-XSD Form N-PORT XML preview and downloads.')}</pre>
  </div>`;

  container.querySelector('#btnRunValidate')?.addEventListener('click', handlers.onValidate);
  container.querySelector('#btnDlXml')?.addEventListener('click', handlers.onDownloadXml);
  container.querySelector('#btnDlCsv')?.addEventListener('click', handlers.onDownloadCsv);
  container.querySelector('#btnDlPdf')?.addEventListener('click', handlers.onDownloadPdf);
}
