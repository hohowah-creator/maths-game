import { SFX } from "../core/audio.js";
import { state } from "../core/state.js";
import { tx as translate } from "../config/i18n.js";
const tx = key => translate(key, state.lang);

/* =========================================================================
   * 8. STARLIGHT SCRATCHPAD (Pointer Lock + Column Grid + Question Peek + SVG)
   * ========================================================================= */
export let spMem = { strokes: [], color: '#fbbf24', eraser: false, autoClr: false, grid: false };

export class Scratchpad {
    constructor(root, peekText = '', peekSvg = '') {
      this.root = root; this.cv = root.querySelector('canvas'); this.ctx = this.cv.getContext('2d');
      this.strokes = spMem.strokes; this.cur = null; this.color = spMem.color; this.eraser = spMem.eraser;
      this.autoClr = spMem.autoClr; this.grid = spMem.grid; this.down = false; this.activePtr = null;
      this.setPeek(peekText, peekSvg);

      root.querySelectorAll('[data-sc]').forEach(b => b.onclick = () => {
        SFX.click(); this.eraser = spMem.eraser = false; this.color = spMem.color = b.dataset.sc; this.sync();
      });
      root.querySelector('[data-se]').onclick = () => { SFX.click(); this.eraser = spMem.eraser = true; this.sync(); };
      root.querySelector('[data-sg]').onclick = () => { SFX.click(); this.grid = spMem.grid = !this.grid; this.sync(); };
      root.querySelector('[data-su]').onclick = () => { SFX.click(); this.strokes.pop(); this.draw(); };
      root.querySelector('[data-sx]').onclick = () => { SFX.click(); this.clear(); };
      const ck = root.querySelector('[data-sa]'); ck.checked = spMem.autoClr;
      ck.onchange = () => { this.autoClr = spMem.autoClr = ck.checked; };
      this.sync();

      const pos = e => { const r = this.cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / Math.max(1, r.width), y: (e.clientY - r.top) / Math.max(1, r.height) }; };
      this.cv.addEventListener('pointerdown', e => {
        if (this.down && this.activePtr !== e.pointerId) return;
        e.preventDefault();
        try { this.cv.setPointerCapture(e.pointerId); } catch {}
        this.down = true; this.activePtr = e.pointerId;
        this.cur = { c: this.color, er: this.eraser, w: this.eraser ? 16 : 3, pts: [pos(e)] };
        this.strokes.push(this.cur); this.draw();
      });
      this.cv.addEventListener('pointermove', e => {
        if (!this.down || this.activePtr !== e.pointerId || !this.cur) return;
        e.preventDefault(); this.cur.pts.push(pos(e)); this.draw();
      });
      const stop = e => {
        if (!this.down || (e.pointerId !== undefined && this.activePtr !== e.pointerId)) return;
        this.down = false; this.activePtr = null; this.cur = null;
        try { this.cv.releasePointerCapture(e.pointerId); } catch {}
      };
      this.cv.addEventListener('pointerup', stop);
      this.cv.addEventListener('pointercancel', stop);
      this.ro = new ResizeObserver(() => this.resize());
      this.ro.observe(this.cv.parentElement);
      requestAnimationFrame(() => this.resize());
    }
    setPeek(text, svg = '') {
      const el = this.root.querySelector('[data-sp-peek]');
      if (el) el.textContent = text || '';
      const sEl = this.root.querySelector('[data-sp-svg]');
      if (sEl) {
        sEl.innerHTML = svg || '';
        sEl.classList.toggle('hidden', !svg);
      }
    }
    sync() {
      this.root.querySelectorAll('[data-sc]').forEach(b => b.classList.toggle('ring-2', !this.eraser && b.dataset.sc === this.color));
      this.root.querySelector('[data-se]').classList.toggle('ring-2', this.eraser);
      const gBtn = this.root.querySelector('[data-sg]');
      if (gBtn) {
        gBtn.classList.toggle('ring-2', this.grid);
        gBtn.classList.toggle('bg-emerald-900/70', this.grid);
      }
      if (this.cv && this.cv.parentElement) {
        this.cv.parentElement.classList.toggle('scratch-grid', this.grid);
      }
    }
    resize() {
      const box = this.cv.parentElement; if (!box) return;
      const w = box.clientWidth, h = box.clientHeight || 250; if (w < 10 || h < 10) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.cv.width = Math.round(w * dpr); this.cv.height = Math.round(h * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0); this.w = w; this.h = h; this.draw();
    }
    draw() {
      if (!this.w) return;
      const g = this.ctx; g.clearRect(0, 0, this.w, this.h);
      for (const s of this.strokes) {
        if (!s.pts.length) continue;
        g.save(); g.lineCap = g.lineJoin = 'round'; g.lineWidth = s.w;
        g.globalCompositeOperation = s.er ? 'destination-out' : 'source-over';
        g.strokeStyle = s.er ? '#000' : s.c;
        g.beginPath(); g.moveTo(s.pts[0].x * this.w, s.pts[0].y * this.h);
        if (s.pts.length === 1) g.lineTo(s.pts[0].x * this.w + 0.1, s.pts[0].y * this.h + 0.1);
        else for (let i = 1; i < s.pts.length; i++) g.lineTo(s.pts[i].x * this.w, s.pts[i].y * this.h);
        g.stroke(); g.restore();
      }
    }
    clear() { spMem.strokes.length = 0; this.strokes = spMem.strokes; this.draw(); }
    nextQ() { if (spMem.autoClr) this.clear(); }
    destroy() { if (this.ro) this.ro.disconnect(); }
  }

export const spHTML = () => `
    <div class="card rounded-2xl p-3 flex flex-col h-full">
      <div class="flex flex-wrap items-center justify-between gap-2 mb-2">
        <span class="text-xs sm:text-sm font-black text-amber-200">✏️ ${tx('spTitle')}</span>
        <label class="inline-flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer"><input type="checkbox" data-sa class="accent-amber-400"/>${tx('autoClr')}</label>
      </div>
      <div class="mb-2 px-2.5 py-1.5 rounded-xl bg-slate-950/75 border border-amber-300/25 text-xs text-amber-100">
        <div class="truncate"><span class="font-black text-amber-300">${tx('peek')}</span><span data-sp-peek></span></div>
        <div data-sp-svg class="sp-mini-svg hidden mt-1.5 pt-1.5 border-t border-slate-800/80"></div>
      </div>
      <div class="flex flex-wrap items-center gap-1.5 mb-2">
        <button data-sc="#fbbf24" class="px-2.5 py-1.5 rounded-lg bg-slate-800 text-xs font-bold text-amber-300 ring-amber-300">${tx('gold')}</button>
        <button data-sc="#f8fafc" class="px-2.5 py-1.5 rounded-lg bg-slate-800 text-xs font-bold text-white ring-amber-300">${tx('white')}</button>
        <button data-sc="#38bdf8" class="px-2.5 py-1.5 rounded-lg bg-slate-800 text-xs font-bold text-sky-300 ring-amber-300">${tx('blue')}</button>
        <button data-se class="px-2.5 py-1.5 rounded-lg bg-slate-800 text-xs font-bold text-pink-200 ring-amber-300">🧽 ${tx('eraser')}</button>
        <button data-sg class="px-2.5 py-1.5 rounded-lg bg-slate-800 text-xs font-bold text-emerald-300 ring-amber-300">⊞ ${tx('gridBtn')}</button>
        <button data-su class="px-2.5 py-1.5 rounded-lg bg-slate-800 text-xs font-bold text-slate-200 ml-auto">↩️ ${tx('undo')}</button>
        <button data-sx class="px-2.5 py-1.5 rounded-lg bg-rose-950/70 border border-rose-500/30 text-xs font-bold text-rose-200">🗑️ ${tx('clear')}</button>
      </div>
      <div class="relative flex-1 min-h-[250px] lg:min-h-[320px] rounded-xl overflow-hidden border border-slate-700 scratch-bg"><canvas class="w-full h-full block"></canvas></div>
    </div>`;
