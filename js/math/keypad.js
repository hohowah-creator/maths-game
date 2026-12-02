import { state } from "../core/state.js";
import { tx } from "../config/i18n.js";

const t = key => tx(key, state.lang);
const escHtml = value => String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function getNumAnswer(q) {
  if (!q || q.numAns === null) return null;
  if (typeof q.numAns === 'string' && q.numAns.trim()) return q.numAns.trim();
  if (!Array.isArray(q.opts) || q.opts.length !== 4) return null;
  const allNum = q.opts.every(o => {
    const s = String(o?.v ?? o?.zh ?? '').trim();
    return /^\d+(\s*\.\.\.\s*\d+)?$/.test(s);
  });
  if (!allNum) return null;
  const right = q.opts[q.ansIdx];
  return right ? String(right.v ?? right.zh ?? '').trim() : null;
}

export function normMathStr(s) {
  const clean = String(s || '').trim().replace(/\s+/g, '');
  if (!clean) return '';
  if (clean.includes('...')) {
    const [a, b] = clean.split('...');
    return `${Number(a)}...${Number(b)}`;
  }
  return String(Number(clean));
}

export function parseMathInput(raw, expectStr) {
  const s = String(raw || '').trim();
  if (!s || s === '...') return { err: 'needInput' };
  if (s.endsWith('...')) return { err: 'needRem' };
  const expectRem = String(expectStr || '').includes('...');
  if (expectRem && !s.includes('...')) return { err: 'pressRem' };
  if (s.includes('...')) {
    const [qPart, rPart] = s.split('...');
    if (!qPart || !rPart) return { err: 'needRem' };
    return { val: `${Number(qPart)}...${Number(rPart)}` };
  }
  return { val: String(Number(s)) };
}

export function keypadHTML(hasRem, disabled = false, submittedVal = '') {
  if (disabled) {
    return `
      <div id="kp-wrap" class="max-w-sm mx-auto mb-4">
        <div class="px-4 py-2.5 rounded-2xl bg-slate-950/90 border border-amber-300/45 flex items-center justify-between gap-2">
          <span class="text-xs font-bold text-slate-300">🛡️ ${t('kpSubmitted')}</span>
          <span class="text-lg font-black text-amber-200">${escHtml(submittedVal || '_')}</span>
        </div>
      </div>`;
  }
  const keys = ['7', '8', '9', '4', '5', '6', '1', '2', '3', 'C', '0', '⌫'];
  return `
    <div id="kp-wrap" class="max-w-sm mx-auto mb-4">
      ${hasRem ? `<div class="mb-2 px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-400/45 text-center text-xs font-black text-emerald-200">${t('kpRemFmt')}</div>` : ''}
      <div class="p-3 rounded-2xl bg-slate-950/90 border-2 border-amber-300/45 flex items-center justify-between gap-2 mb-3">
        <span class="text-xs font-bold text-slate-400">${t('numHint')}</span>
        <span id="kp-disp" class="text-xl sm:text-2xl font-black tracking-wider text-amber-200 min-h-[32px]">_</span>
      </div>
      <div class="grid grid-cols-3 gap-2 mb-2.5">
        ${keys.map(k => `<button type="button" data-kp="${k}" class="sky-btn py-3 rounded-xl text-lg font-black ${k === 'C' ? 'text-rose-300' : k === '⌫' ? 'text-amber-200' : 'text-white'}">${k}</button>`).join('')}
      </div>
      <div class="grid ${hasRem ? 'grid-cols-2' : 'grid-cols-1'} gap-2">
        ${hasRem ? `<button type="button" data-kp="REM" class="sky-btn py-3 rounded-xl text-sm font-black text-emerald-300">${t('remKey')}</button>` : ''}
        <button type="button" id="kp-ok" class="gold-btn py-3 rounded-xl text-base font-black">✅ ${t('submit')}</button>
      </div>
    </div>`;
}

export function bindKeypad(onKey, onSubmit) {
  document.querySelectorAll('[data-kp]').forEach(b => b.onclick = () => onKey(b.dataset.kp));
  const okBtn = document.getElementById('kp-ok');
  if (okBtn) okBtn.onclick = onSubmit;
}

export function applyKpKey(buf, key, allowRem) {
  if (key === 'C') return '';
  if (key === '⌫') return buf.endsWith(' ... ') ? buf.slice(0, -5) : buf.slice(0, -1);
  if (key === 'REM') {
    if (!allowRem || !buf || buf.includes('...')) return buf;
    return `${buf} ... `;
  }
  if (/^\d$/.test(key)) {
    if (buf.includes('...')) {
      const [qPart, rPart = ''] = buf.split(' ... ');
      if (rPart.length >= 3) return buf;
      const nextR = rPart === '0' ? key : rPart + key;
      return `${qPart} ... ${nextR}`;
    }
    if (buf.length >= 6) return buf;
    return buf === '0' ? key : buf + key;
  }
  return buf;
}
