// NPORTXML Local v1.0.1 — Safe HTML Escaping & Form Control Helpers for 3-Tab Workbench.

export function esc(v) {
  return String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function optsHtml(list, selected, allowBlank = false, blankLabel = '—') {
  const cur = String(selected ?? '');
  const allowed = list.map((v) => (typeof v === 'string' ? v : v.value));
  const items = [];
  if (cur !== '' && !allowed.includes(cur)) {
    items.push(`<option value="${esc(cur)}" selected>[INVALID: ${esc(cur)}]</option>`);
  }
  if (allowBlank) {
    items.push(`<option value=""${cur === '' ? ' selected' : ''}>${esc(blankLabel)}</option>`);
  }
  for (const v of list) {
    const val = typeof v === 'string' ? v : v.value;
    const lbl = typeof v === 'string' ? v : v.label;
    items.push(`<option value="${esc(val)}"${cur === val ? ' selected' : ''}>${esc(lbl)}</option>`);
  }
  return items.join('');
}

export function fieldInput(id, label, val, { type = 'text', placeholder = '', maxLen = '', inputmode = '' } = {}) {
  const ml = maxLen ? ` maxlength="${maxLen}"` : '';
  const im = inputmode ? ` inputmode="${inputmode}"` : '';
  const ac = type === 'password' ? ' autocomplete="off"' : '';
  return `<div class="field"><label for="${id}">${esc(label)}</label><input id="${id}" data-bind="${id}" type="${type}" value="${esc(val)}" placeholder="${esc(placeholder)}"${ml}${im}${ac}></div>`;
}

export function fieldSelect(id, label, list, val, allowBlank = false) {
  return `<div class="field"><label for="${id}">${esc(label)}</label><select id="${id}" data-bind="${id}">${optsHtml(list, val, allowBlank)}</select></div>`;
}

export function toggleBox(id, label, checked) {
  return `<label class="toggle-label"><input type="checkbox" id="${id}" data-toggle="${id}"${checked ? ' checked' : ''}><span>${esc(label)}</span></label>`;
}
