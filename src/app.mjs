// NPORTXML Local v1.0.1 — Main Browser Controller (Dirty Lock, Clear RAM, Pricing Modal, 0-pageerror Boundary).
import { PRESET_META, loadPreset } from './samples.mjs';
import { createEmptyFiling } from './nport-state.mjs';
import { rescueNportFiling } from './nport-rescue.mjs';
import { validateNportFiling } from './nport-validator.mjs';
import { buildNportXml } from './nport-xml.mjs';
import { buildRedactedAuditCsv, STARTER_CSV_TEMPLATE } from './csv-codec.mjs';
import { buildNportAuditPdfBytes } from './pdf-nport.mjs';
import { safeFilenameTag } from './nport-math-pii.mjs';
import { renderSetupTab } from './ui-setup-tab.mjs';
import { renderHoldingsTab } from './ui-holdings-tab.mjs';
import { renderAuditTab } from './ui-audit-tab.mjs';

const DEFAULT_CFG = Object.freeze({
  productSlug: 'nportxml-local', productName: 'NPORTXML Local', version: '1.0.1',
  launchPhase: 'free_preview', checkoutEnabled: false, salesEnabled: false, paymentsEnabled: false,
  checkoutUrl: '', supportEmail: 'support@deepfundai.com',
  plans: [
    { id: 'solo', name: 'Solo Fund', priceUsd: 59, billing: 'one-time' },
    { id: 'fund-admin-batch', name: 'Boutique Fund Admin Batch', priceUsd: 69, billing: 'one-time', seats: 'unlimited-series' }
  ]
});

const state = {
  activeTab: 'setup',
  filing: loadPreset('nport_p_equity'),
  dirty: true,
  validation: null,
  lastXml: ''
};

function getConfig() { return window.NPORTXML_CHECKOUT_CONFIG || DEFAULT_CFG; }

function triggerDownload(filename, content, mime) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function showNotice(kind, msg) {
  const el = document.getElementById('globalNotice');
  if (!el) return;
  el.className = `notice ${kind === 'err' ? 'notice-err' : kind === 'warn' ? 'notice-warn' : 'notice-ok'}`;
  el.textContent = msg;
  el.hidden = false;
}

function clearNotice() {
  const el = document.getElementById('globalNotice');
  if (el) { el.hidden = true; el.textContent = ''; }
}

function updateStatusPill() {
  const pill = document.getElementById('statusPill');
  if (!pill) return;
  if (state.dirty || !state.validation) {
    pill.className = 'pill pill-warn';
    pill.textContent = 'DIRTY · LOCKED';
  } else if (state.validation.canExport) {
    pill.className = 'pill pill-ok';
    pill.textContent = 'READY · 0 FATAL';
  } else {
    pill.className = 'pill pill-err';
    pill.textContent = `BLOCKED · ${state.validation.fatalCount} FATAL`;
  }
}

function switchTab(tab) {
  state.activeTab = tab;
  document.querySelectorAll('.tab-btn').forEach((b) => {
    const active = b.dataset.tab === tab;
    b.classList.toggle('active', active);
    b.setAttribute('aria-selected', String(active));
  });
  document.getElementById('panelSetup').hidden = tab !== 'setup';
  document.getElementById('panelHoldings').hidden = tab !== 'holdings';
  document.getElementById('panelAudit').hidden = tab !== 'audit';
  renderAll();
}

function markDirty(rerender = false) {
  state.dirty = true;
  state.validation = null;
  state.lastXml = '';
  updateStatusPill();
  if (rerender) renderAll();
  else renderAuditTab(document.getElementById('panelAudit'), state, auditHandlers);
}

function runValidate() {
  try {
    const { statePatch, rescues } = rescueNportFiling(state.filing);
    state.filing = statePatch;
    state.validation = validateNportFiling(state.filing, { rescues });
    state.dirty = false;
    state.lastXml = state.validation.canExport ? buildNportXml(state.filing) : '';
    updateStatusPill();
    renderAll();
    if (state.validation.canExport) {
      showNotice('ok', `READY: 0 FATAL findings (${state.validation.warnCount} warning(s), ${rescues.length} auto-rescue(s)). XML, Audit CSV & A4 PDF unlocked.`);
    } else {
      showNotice('err', `BLOCKED: ${state.validation.fatalCount} FATAL finding(s). Inspect Tab 3 for exact SEC 5-XSD remediation.`);
    }
  } catch (err) {
    showNotice('err', `Validation error: ${err?.message || String(err)}`);
  }
}

const auditHandlers = {
  onValidate: runValidate,
  onDownloadXml() {
    if (state.dirty || !state.validation?.canExport) return;
    const tag = `${safeFilenameTag(state.filing.header?.submissionType, 'nport')}_${safeFilenameTag(state.filing.header?.cik, 'draft')}`;
    triggerDownload(`nportxml_${tag}.xml`, state.lastXml, 'application/xml;charset=utf-8');
  },
  onDownloadCsv() {
    if (state.dirty || !state.validation?.canExport) return;
    const csv = buildRedactedAuditCsv(state.validation);
    triggerDownload(`nportxml_audit_${safeFilenameTag(state.filing.header?.cik, 'draft')}.csv`, csv, 'text/csv;charset=utf-8');
  },
  onDownloadPdf() {
    if (state.dirty || !state.validation?.canExport) return;
    const bytes = buildNportAuditPdfBytes(state.validation);
    triggerDownload(`nportxml_audit_${safeFilenameTag(state.filing.header?.cik, 'draft')}.pdf`, bytes, 'application/pdf');
  }
};

function downloadTemplate() {
  triggerDownload('nportxml_holdings_template_v1.13.csv', STARTER_CSV_TEMPLATE, 'text/csv;charset=utf-8');
}

function renderAll() {
  renderSetupTab(document.getElementById('panelSetup'), state.filing, markDirty);
  renderHoldingsTab(document.getElementById('panelHoldings'), state.filing, markDirty, showNotice, downloadTemplate, state.validation);
  renderAuditTab(document.getElementById('panelAudit'), state, auditHandlers);
  updateStatusPill();
}

export function buildInquiryMailtoHref(cfg = DEFAULT_CFG) {
  const email = String(cfg?.supportEmail || DEFAULT_CFG.supportEmail).trim();
  const version = String(cfg?.version || DEFAULT_CFG.version).trim();
  return `mailto:${email}?subject=${encodeURIComponent(`NPORTXML Local v${version} License Inquiry`)}`;
}

function initPricingModal() {
  const modal = document.getElementById('pricingModal');
  const cfg = getConfig();
  const mailto = document.getElementById('btnInquiryMailto');
  if (mailto) mailto.href = buildInquiryMailtoHref(cfg);
  const closeModal = () => { modal.hidden = true; };
  document.getElementById('btnPricing')?.addEventListener('click', () => { modal.hidden = false; });
  document.getElementById('btnClosePricing')?.addEventListener('click', closeModal);
  modal?.addEventListener('click', (ev) => { if (ev.target === modal) closeModal(); });
  window.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && !modal.hidden) closeModal(); });
  document.getElementById('btnCopyInquiry')?.addEventListener('click', async () => {
    const tpl = `To: ${cfg.supportEmail}\nSubject: NPORTXML Local v${cfg.version} License Inquiry\n\nPlan of interest: [Solo Fund $59 / Boutique Fund Admin Batch $69]\nSeries count / monthly filing volume:\nNotes:`;
    const st = document.getElementById('copyInquiryStatus');
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(tpl);
      if (st) st.textContent = 'License inquiry template copied locally to clipboard (zero network call).';
    } catch {
      if (st) st.textContent = `Copy manually: email ${cfg.supportEmail} ($59 Solo Fund or $69 Boutique Fund Admin Batch).`;
    }
  });
}

function init() {
  try {
    const sel = document.getElementById('presetSelect');
    if (sel) sel.innerHTML = PRESET_META.map((p) => `<option value="${p.id}">${p.label}</option>`).join('');
    document.getElementById('btnLoadPreset')?.addEventListener('click', () => {
      state.filing = loadPreset(sel.value);
      clearNotice();
      markDirty(true);
      showNotice('warn', `Loaded synthetic preset "${sel.value}". Click Validate & Auto-Rescue to reconcile & unlock XML/CSV/PDF.`);
    });
    document.getElementById('btnDownloadTemplateTop')?.addEventListener('click', downloadTemplate);
    document.getElementById('btnValidateTop')?.addEventListener('click', () => { runValidate(); switchTab('audit'); });
    document.getElementById('btnClearRam')?.addEventListener('click', () => {
      state.filing = createEmptyFiling();
      state.dirty = true; state.validation = null; state.lastXml = '';
      renderAll();
      showNotice('ok', 'RAM cleared: all header, CCC credentials, Part A/B/C/E/F buffers wiped from memory; exports locked.');
    });
    document.querySelectorAll('.tab-btn').forEach((b) => b.addEventListener('click', () => switchTab(b.dataset.tab)));
    initPricingModal();
    renderAll();
  } catch (err) {
    showNotice('err', `Initialization error: ${err?.message || String(err)}`);
  }
}

if (typeof document !== 'undefined') init();
