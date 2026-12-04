import { BADGES, BOSSES, GEAR, MODS, QUESTS, SUB_NAMES } from "../config/constants.js";
import { L, bi as translateBi, tx as translate } from "../config/i18n.js";
import { SFX } from "../core/audio.js";
import { checkBadges, claimDailyReward, freshState, getActiveStoreKey, getBossReadiness, getDailyQuestStatus, getStats, getTierStatus, getTopErrorSubTypes, recordBossVictory, recordMistake, recordSubAttempt, recordTierAttempt, removeMistakeByUid, replaceState, save, spawnStarShower, state } from "../core/state.js";
import { getAuthSession, loginAsGuest, loginAsStudent, logoutAuth, restoreAuthSession } from "../core/auth.js";
import { GEN, getFirstStepHint, inferSubType, makeQ, makeUniqueQ, pick, shuf } from "../math/generators.js";
import { applyKpKey, bindKeypad, getNumAnswer, keypadHTML, normMathStr, parseMathInput } from "../math/keypad.js";
import { bossSVG, gearSVG, islandSVG, renderGeometryDiagram, renderPrinceSVG } from "./svg-assets.js";
import { mountArena2d, mountPracticeArena as mountPracticeArenaCanvas } from "./arena2d.js";
import { mountOverworld2d } from "./overworld2d.js";
import { advanceScaffold, clearScaffoldTimer, createScaffoldSession, hasInteractiveSubSteps, hasTier2DiagramOverlay, highlightQuestion, renderScaffoldPanel, setScaffoldViewTier, startScaffoldTimer, submitScaffoldStep } from "./scaffold-panel.js";
import { Scratchpad, spHTML, spMem } from "./scratchpad.js";
import { createReportExport } from "./report-export.js";



export const VIEW_TABS = Object.freeze(['map', 'mistakes', 'quests', 'shop', 'boss', 'report']);

export function renderView({ tab, islandId, revRun, bossRun, app, views }) {
  if (tab === 'map') return (islandId ? views.practice : views.map)(app);
  if (tab === 'mistakes') return (revRun ? views.revenge : views.mistakes)(app);
  if (tab === 'quests') return views.quests(app);
  if (tab === 'shop') return views.shop(app);
  if (tab === 'boss') return (bossRun ? views.bossFight : views.bossList)(app);
  return views.report(app);
}

export function startGame() {
  let authSession = restoreAuthSession();
  const tx = key => translate(key, state.lang);
  const bi = value => translateBi(value, state.lang);
  const escHtml = value => String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  function getRank() {
    const c = state.totC, b = state.bosses.length;
    if (c >= 200 && b >= 10) return { zh: '蔡榮星傳奇大宗師', en: 'TWSPS Grandmaster' };
    if (c >= 140) return { zh: '明日領袖大師', en: 'Tomorrow\'s Leader Master' };
    if (c >= 90) return { zh: '榮星金陽師', en: 'Wing Sing Gold Sun' };
    if (c >= 50) return { zh: '忠信銀月使', en: 'Loyal Silver Moon' };
    if (c >= 20) return { zh: '勤學銅星士', en: 'Diligent Bronze Star' };
    return { zh: '榮星見習生', en: 'Wing Sing Trainee' };
  }

  function hasLongOptions(opts) {
    return Array.isArray(opts) && opts.some(o => {
      const s = String(bi(o) || '').trim();
      return /[\u4e00-\u9fff]/.test(s) ? s.length >= 8 : s.length >= 14;
    });
  }

  function findWeakestModule() {
    let best = MODS[0], bestScore = Infinity, bestSub = '';
    const modIdFromSub = k => {
      if (k.startsWith('bar_')) return 'm9';
      if (k.startsWith('dir_')) return 'm5';
      if (k.startsWith('peri_')) return 'm12';
      if (k.startsWith('area_')) return 'm13';
      if (k.startsWith('mix_')) return 'm8';
      if (k.startsWith('dec_')) return 'm11';
      return k.split('_')[0];
    };
    MODS.forEach(m => {
      const st = state.st[m.id] || { c: 0, t: 0 };
      const score = st.t === 0 ? -1 : (st.c / st.t);
      if (score < bestScore) { bestScore = score; best = m; }
    });
    const topErrs = getTopErrorSubTypes(3);
    const errInMod = topErrs.find(e => modIdFromSub(e.key) === best.id);
    if (errInMod) bestSub = errInMod.key;
    else if (topErrs.length) {
      const mPrefix = modIdFromSub(topErrs[0].key);
      const found = MODS.find(x => x.id === mPrefix);
      if (found && bestScore >= 0.7) { best = found; bestSub = topErrs[0].key; }
    }
    return { mod: best, subType: bestSub };
  }

  const { exportPNG, copyReport } = createReportExport({ getRank, verifyCode, getTopErrorSubTypes, toast });
  /* =========================================================================
   * 10. RUNTIME CONTROLLER, HUD & TOASTS
   * ========================================================================= */
  let tab = 'map', islandId = null, targetSub = '', practiceTier = 1, pQ = null, pAns = false, pAnsRes = null, pScaffold = null;
  let roundRec = [], roundDone = false, roundSeen = new Set();
  let kpPref = true, kpVal = '', bossKp = true, bossKpVal = '';
  let spOpen = false, spInst = null;
  let mFilter = 'all', mVariant = true, mOpen = new Set(), revRun = null;
  let shopCat = 'weapon', shopPreviewTier = null, shopSpark = false, bossPreviewId = 1, bossRun = null, bossTimer = null, bossArena = null, practiceArena = null, overworldCtrl = null, practiceArenaFeedback = null, focusScaffoldNext = false;
  let scene3dPromise = null;

  function loadScene3d() {
    if (!scene3dPromise) scene3dPromise = import('./scene3d.js').catch(() => null);
    return scene3dPromise;
  }
  function disposeScene3d() {
    if (scene3dPromise) scene3dPromise.then(api => api?.disposeActive());
  }
  function mountScene3d(host, mount) {
    loadScene3d().then(api => {
      if (api && host.isConnected) mount(api);
    });
  }

  const stopTimer = () => { if (bossTimer) { clearInterval(bossTimer); bossTimer = null; } };
  function disposeBossArena() {
    bossArena?.stop();
    bossArena = null;
  }
  function disposePracticeArena() {
    practiceArena?.stop();
    practiceArena = null;
  }
  function disposeOverworld() {
    overworldCtrl?.stop();
    overworldCtrl = null;
  }
  function bossModalOpen() {
    return ['reset-modal', 'twsps-ol-modal'].some(id => {
      const modal = document.getElementById(id);
      return modal && !modal.classList.contains('hidden');
    });
  }
  function mountBossArena(canvas, run) {
    bossArena = mountArena2d(canvas, {
      boss: run.boss,
      getState: () => ({
        pHp: run.pHp, pMax: run.pMax, bHp: run.bHp, bMax: run.bMax,
        charge: run.chg, bossName: bi(run.boss.n), playerName: state.stu.name || 'TWSPS Leader',
        equip: state.eq
      }),
      isPaused: bossModalOpen
    });
  }
  function mountPracticeArena(canvas, module) {
    practiceArena = mountPracticeArenaCanvas(canvas, {
      guardianColor: module.c,
      getState: () => ({
        guardianName: state.lang === 'zh' ? '守塔者' : 'Tower Guardian',
        stars: state.stars,
        equip: state.eq
      }),
      isPaused: bossModalOpen
    });
  }
  function updateBossLowHealth() {
    const warning = document.getElementById('boss-low-health');
    if (warning) warning.classList.toggle('is-visible', Boolean(
      bossRun && !bossRun.over && bossRun.pHp / bossRun.pMax < 0.3
    ));
  }
  function spawnCombatFloat(targetId, text, kind = 'damage') {
    const target = document.getElementById(targetId);
    if (!target || !text) return;
    const pop = document.createElement('span');
    pop.className = `combat-float combat-float-${kind}`;
    pop.setAttribute('role', 'status');
    pop.setAttribute('aria-live', 'polite');
    pop.textContent = text;
    target.appendChild(pop);
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!reducedMotion) pop.addEventListener('animationend', () => pop.remove(), { once: true });
    setTimeout(() => pop.remove(), reducedMotion ? 450 : 950);
  }
  function beginPracticeScaffold() {
    if (pScaffold) clearScaffoldTimer(pScaffold);
    const session = createScaffoldSession();
    pScaffold = session;
    startScaffoldTimer(session, () => {
      if (pScaffold !== session || pAns) return;
      advanceScaffold(session, 1);
      render();
    });
  }
  const killSp = () => { if (spInst) { spInst.destroy(); spInst = null; } };
  const clearSpMem = () => { spMem.strokes.length = 0; if (spInst) spInst.clear(); };
  const onSpNextQ = () => { if (spMem.autoClr) clearSpMem(); };
  const scrollTopMobile = () => { if (window.innerWidth < 1024) window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const resetRoute = () => {
    islandId = null; targetSub = ''; practiceTier = 1; pQ = null; pAns = false; pAnsRes = null;
    if (pScaffold) clearScaffoldTimer(pScaffold);
    pScaffold = null;
    roundRec = []; roundDone = false; roundSeen = new Set();
    kpVal = ''; bossKpVal = ''; revRun = null; bossRun = null;
    stopTimer(); clearSpMem();
  };

  function toast(msg, warn = false) {
    const el = document.createElement('div');
    el.className = `${warn ? 'bg-[#881337] border-[#fda4af] text-rose-50' : 'bg-[#1e2942] border-[#fbbf24] text-amber-100'} border-[1.5px] px-4 py-2.5 rounded-xl shadow-[0_4px_0_#0b1120] text-sm font-extrabold text-center transition-all duration-300`;
    el.textContent = msg;
    document.getElementById('toasts').appendChild(el);
    setTimeout(() => { el.style.opacity = '0'; }, 1900);
    setTimeout(() => el.remove(), 2250);
  }

  function startIsland(modId, subType = '', reqTier = 1) {
    clearSpMem();
    tab = 'map';
    islandId = modId;
    targetSub = subType;
    const tierSt = getTierStatus(modId);
    practiceTier = Math.max(1, Math.min(tierSt.unlocked, Number(reqTier) || 1));
    roundRec = [];
    roundDone = false;
    roundSeen = new Set();
    pQ = makeUniqueQ(modId, roundSeen, subType, practiceTier);
    pAns = false;
    pAnsRes = null;
    beginPracticeScaffold();
    kpVal = '';
    render();
  }

  function startWeakestTraining() {
    const { mod, subType } = findWeakestModule();
    SFX.click();
    startIsland(mod.id, subType);
    toast(`${tx('weakestToast')}${mod.code} ${bi(mod.topic)}`);
  }

  function claimableCount() {
    let n = getDailyQuestStatus().claimable ? 1 : 0;
    QUESTS.forEach(q => { if (!state.claimedQ.includes(q.id) && q.fn(state) >= q.tgt) n++; });
    return n;
  }

  function updateHUD() {
    const s = getStats();
    document.documentElement.lang = state.lang === 'zh' ? 'zh-HK' : 'en';
    document.getElementById('hud-school-tag').textContent = tx('schoolFull');
    document.getElementById('hud-motto').textContent = `${bi(getRank())} ｜ ${tx('mottoPill')}`;
    document.getElementById('hud-title').textContent = tx('title');
    document.getElementById('hud-stars').textContent = state.stars;
    document.getElementById('hud-atk').textContent = s.tot.atk;
    document.getElementById('hud-hp').textContent = s.tot.hp;
    document.getElementById('hud-def').textContent = s.tot.def;
    document.getElementById('hud-pwr').textContent = s.power;
    document.getElementById('hud-boss').textContent = `${state.bosses.length}/10`;
    const authPill = document.getElementById('hud-auth-pill');
    if (authPill) {
      if (authSession?.mode === 'student') {
        const stuName = state.lang === 'zh' ? (authSession.zh || authSession.en) : (authSession.en || authSession.zh);
        const noLabel = state.lang === 'zh' ? `${authSession.no}號` : `#${authSession.no}`;
        authPill.textContent = `${authSession.cls} (${noLabel}) ${stuName}`;
        authPill.classList.remove('hidden', 'is-guest');
      } else if (authSession?.mode === 'guest') {
        authPill.textContent = tx('guestPill');
        authPill.classList.remove('hidden');
        authPill.classList.add('is-guest');
      } else {
        authPill.classList.add('hidden');
      }
    }
    document.getElementById('btn-mute').textContent = state.mute ? '🔇' : '🔊';
    document.getElementById('btn-lang').textContent = tx('lang');
    document.getElementById('btn-reset').textContent = tx('reset');
    document.getElementById('btn-reset').setAttribute('aria-label', tx('reset'));
    document.getElementById('btn-reset').title = tx('reset');
    const logoutBtn = document.getElementById('btn-logout');
    if (logoutBtn) {
      logoutBtn.textContent = tx('logoutBtn');
      logoutBtn.setAttribute('aria-label', tx('logoutBtn'));
      logoutBtn.title = tx('logoutBtn');
    }
    document.getElementById('hud-avatar').innerHTML = renderPrinceSVG(state.eq, 58);

    const qBadge = claimableCount(), mBadge = state.mistakes.length;
    document.getElementById('nav-bar').innerHTML = VIEW_TABS.map(k => {
      const cnt = k === 'quests' ? qBadge : k === 'mistakes' ? mBadge : 0;
      const bg = k === 'mistakes' ? 'bg-amber-400 text-slate-950' : 'bg-rose-600 text-white';
      return `<button data-tab="${k}" class="game-nav-btn relative shrink-0 text-sm font-black ${tab === k ? 'is-active' : ''}">
        <span>${L[state.lang].tabs[k]}</span>${cnt ? `<span class="nav-count-badge ${bg}">${cnt}</span>` : ''}
      </button>`;
    }).join('');
    document.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => {
      SFX.click(); tab = b.dataset.tab;
      if (tab === 'map') { islandId = null; targetSub = ''; }
      if (tab === 'mistakes') revRun = null;
      if (tab === 'boss') { stopTimer(); bossRun = null; }
      if (!(tab === 'map' && islandId)) clearScaffoldTimer(pScaffold);
      render();
    });
  }

  function render() {
    killSp();
    disposeScene3d();
    disposeBossArena();
    disposePracticeArena();
    disposeOverworld();
    if (tab !== 'boss') stopTimer();
    updateHUD();
    const app = document.getElementById('app');
    renderView({ tab, islandId, revRun, bossRun, app, views: {
      map: viewMap, practice: viewPractice, mistakes: viewMistakes, revenge: viewRevenge,
      quests: viewQuests, shop: viewShop, bossList: viewBossList, bossFight: viewBossFight,
      report: viewReport
    } });
  }

  /* -------------------------------------------------------------------------
   * TAB 1: ARCHIPELAGO MAP & 5-QUESTION ROUND PRACTICE ARENA
   * ------------------------------------------------------------------------- */
  function viewMap(app) {
    const mapPositions = [
      [14, 15], [38, 14], [62, 14], [86, 15],
      [89, 44], [69, 43], [50, 44], [31, 43], [11, 44],
      [22, 74], [44, 73], [66, 74], [87, 73],
      [86, 82]
    ];
    const overworldData = MODS.map((m, i) => {
      const st = state.st[m.id] || { c: 0, t: 0 }, acc = st.t ? Math.round((st.c / st.t) * 100) : null;
      const tierSt = getTierStatus(m.id);
      const stars = !st.c ? 0 : (st.c >= 8 && acc >= 80 ? 3 : st.c >= 4 && acc >= 65 ? 2 : 1);
      const isMastered = stars === 3;
      const isPracticed = st.t > 0 && !isMastered;
      const [x, y] = mapPositions[i] || [50, 74];
      return {
        id: m.id, code: m.code, title: bi(m.topic), xPct: x, yPct: y,
        color: m.c, done: isMastered, practiced: isPracticed, acc, stars, st,
        tierUnlocked: tierSt.unlocked
      };
    });

    const islands = overworldData.map(item => {
      const stateCls = item.done ? 'is-mastered' : item.practiced ? 'is-practiced' : 'is-new';
      const statusTxt = item.done
        ? (state.lang === 'zh' ? '精通' : 'Mastered')
        : item.practiced
          ? `${item.acc}%`
          : (state.lang === 'zh' ? '出發' : 'Go');
      const tierBadge = `T${item.tierUnlocked}/3`;
      return `
        <button data-isl="${item.id}" class="map-island map-signpost ${stateCls}" style="--map-x:${item.xPct}%;--map-y:${item.yPct}%;--island-color:${item.color}" aria-label="${item.code} ${item.title}, ${tierBadge}, ${item.st.c} ${tx('done')}, ${item.stars} ${state.lang === 'zh' ? '顆星' : 'stars'}">
          <span class="map-island-top">
            <span class="map-island-code">${item.code}</span>
            <span class="map-island-stars" aria-hidden="true">${[1, 2, 3].map(n => `<span class="${n <= item.stars ? 'earned' : ''}">★</span>`).join('')}</span>
          </span>
          <span class="map-island-name">${item.title}</span>
          <span class="map-island-chip"><span class="map-island-tier">${tierBadge}</span> · ${item.st.t > 0 ? `${tx('done')} ${item.st.t} · ${statusTxt}` : statusTxt}</span>
        </button>`;
    }).join('');

    app.innerHTML = `
      <section class="overworld-shell">
        <div class="overworld-bar flex flex-wrap items-center justify-between gap-2 mb-2">
          <div class="flex flex-wrap items-center gap-2 min-w-0">
            <h2 class="hud-display-title text-base sm:text-lg font-black text-white drop-shadow-sm">${tx('mapT')}</h2>
            <span class="ws-badge border-amber-300 bg-[#12384c] text-amber-200">${tx('streak')}: ${state.streak}</span>
            <span class="overworld-hint-pill hidden lg:inline-flex">${tx('owControlsHint')}</span>
          </div>
          <div class="flex items-center gap-2">
            <button id="ow-enter-btn" class="hidden portal-orange-btn px-3.5 py-1.5 text-xs font-black"></button>
            <button id="map-weakest" class="gold-btn px-4 py-2 text-xs font-black">${tx('trainWeakest')}</button>
          </div>
        </div>
        <div class="archipelago-map overworld-stage" role="group" aria-label="${state.lang === 'zh' ? '榮星群島單元地圖' : 'Wing Sing module island map'}">
          <canvas id="overworld-canvas" class="overworld-canvas" aria-hidden="true"></canvas>
          <div class="overworld-sign-layer">${islands}</div>
          <div class="ow-dpad" aria-label="Touch D-Pad">
            <button type="button" class="ow-dpad-btn ow-dpad-up" data-dir="0,-1" aria-label="Up">▲</button>
            <button type="button" class="ow-dpad-btn ow-dpad-left" data-dir="-1,0" aria-label="Left">◀</button>
            <button type="button" class="ow-dpad-btn ow-dpad-right" data-dir="1,0" aria-label="Right">▶</button>
            <button type="button" class="ow-dpad-btn ow-dpad-down" data-dir="0,1" aria-label="Down">▼</button>
          </div>
          <div class="map-compass" aria-hidden="true">N ▲</div>
        </div>
      </section>`;

    document.getElementById('map-weakest').onclick = startWeakestTraining;
    const owEnterBtn = document.getElementById('ow-enter-btn');
    const owCanvas = document.getElementById('overworld-canvas');
    overworldCtrl = mountOverworld2d(owCanvas, {
      islands: overworldData,
      lang: state.lang,
      onEnterIsland: id => {
        SFX.click();
        startIsland(id);
      },
      onNearbyChange: node => {
        if (!owEnterBtn) return;
        if (node) {
          owEnterBtn.textContent = `${tx('owEnterPrefix')}${node.code} ${node.title}`;
          owEnterBtn.classList.remove('hidden');
        } else {
          owEnterBtn.classList.add('hidden');
        }
      }
    });
    if (owEnterBtn) {
      owEnterBtn.onclick = () => overworldCtrl?.triggerEnter();
    }
    app.querySelectorAll('.ow-dpad-btn').forEach(btn => {
      const [dx, dy] = btn.dataset.dir.split(',').map(Number);
      const startMove = e => { e.preventDefault(); overworldCtrl?.setMove(dx, dy); };
      const stopMove = () => overworldCtrl?.setMove(0, 0);
      btn.addEventListener('pointerdown', startMove);
      btn.addEventListener('pointerup', stopMove);
      btn.addEventListener('pointerleave', stopMove);
      btn.addEventListener('pointercancel', stopMove);
    });
    app.querySelectorAll('[data-isl]').forEach(b => b.onclick = () => {
      SFX.click();
      startIsland(b.dataset.isl);
    });
  }

  function viewPractice(app) {
    const mIdx = Math.max(0, MODS.findIndex(x => x.id === islandId));
    const m = MODS[mIdx];
    const nextMod = MODS[(mIdx + 1) % MODS.length];

    if (roundDone) {
      const okCnt = roundRec.filter(Boolean).length;
      const chestRw = [5, 10, 15, 25, 35, 50][okCnt] || 15;
      app.innerHTML = `
        <section class="card p-6 max-w-lg mx-auto text-center">
          <div class="ws-badge mb-3 border-amber-400 bg-[#2b2110] text-amber-200 text-xs font-black">5 / 5 COMPLETE</div>
          <h2 class="text-2xl font-black text-amber-200 mb-1">${tx('chestT')}</h2>
          <p class="text-xs sm:text-sm text-slate-200 mb-4">${tx('chestS')}</p>
          <div class="flex justify-center gap-2 mb-4">
            ${[0, 1, 2, 3, 4].map(i => `<span class="w-9 h-9 rounded-lg flex items-center justify-center text-sm font-black border-[1.5px] ${roundRec[i] ? 'bg-[#064e3b] border-[#34d399] text-emerald-100' : 'bg-[#881337] border-[#fda4af] text-rose-100'}">${roundRec[i] ? '✓' : '✕'}</span>`).join('')}
          </div>
          <div class="surface-inset mb-5 p-4">
            <div class="text-xs text-slate-300 font-bold mb-1">${tx('chestScore')}</div>
            <div class="text-2xl font-black text-white mb-2">${okCnt} / 5</div>
            <div class="ws-badge px-4 py-1.5 border-amber-400 bg-[#2b2110] text-amber-200 text-sm font-black">+${chestRw} ★</div>
          </div>
          <div class="flex flex-wrap justify-center gap-2.5">
            <button id="ch-map" class="sky-btn px-4 py-2.5 text-xs sm:text-sm font-bold">${tx('backMap')}</button>
            <button id="ch-next" class="gold-btn px-5 py-2.5 text-xs sm:text-sm font-black">${tx('nextRound')}</button>
            <button id="ch-next-isl" class="sky-btn px-4 py-2.5 text-xs sm:text-sm font-extrabold">${tx('nextIsland')} (${nextMod.code})</button>
          </div>
        </section>`;
      document.getElementById('ch-map').onclick = () => { SFX.click(); islandId = null; targetSub = ''; roundDone = false; render(); };
      document.getElementById('ch-next').onclick = () => {
        SFX.click(); roundRec = []; roundDone = false;
        pQ = makeUniqueQ(m.id, roundSeen, targetSub, practiceTier); pAns = false; pAnsRes = null; kpVal = ''; beginPracticeScaffold(); render();
      };
      document.getElementById('ch-next-isl').onclick = () => {
        SFX.click(); startIsland(nextMod.id);
      };
      return;
    }

    const tierStatus = getTierStatus(m.id);
    if (practiceTier > tierStatus.unlocked) practiceTier = tierStatus.unlocked;
    if (practiceTier < 1) practiceTier = 1;
    if (!pQ || pQ.modId !== m.id) { pQ = makeUniqueQ(m.id, roundSeen, targetSub, practiceTier); pAns = false; pAnsRes = null; kpVal = ''; beginPracticeScaffold(); }
    const q = pQ, svg = q.svgBi ? q.svgBi[state.lang] : '';
    const diagram = q.diagram ? renderGeometryDiagram(q.diagram, state.lang, 'base', q.scaffold?.visual) : '';
    const largeGeometry = ['m9', 'm12', 'm13'].includes(q.modId);
    const longOpts = hasLongOptions(q.opts);
    const numAns = getNumAnswer(q), useKp = pAns && pAnsRes ? pAnsRes.viaKp : Boolean(numAns && kpPref);
    const stepNo = Math.min(5, roundRec.length + (pAns ? 0 : 1));
    const isFifthDone = pAns && roundRec.length >= 5;
    const renderTierHeaderInner = ts => {
      const activeRw = practiceTier === 3 ? 26 : practiceTier === 2 ? 18 : 12;
      const tierBtns = [1, 2, 3].map(t => {
        const unlocked = t <= ts.unlocked;
        const active = t === practiceTier;
        const starsMark = '★'.repeat(t);
        const prevCount = t === 2 ? Math.min(ts.reqPerTier, ts.t1C) : (ts.unlocked >= 2 ? Math.min(ts.reqPerTier, ts.t2C) : 0);
        const cls = `practice-tier-btn is-t${t}${active ? ' is-active' : ''}${unlocked ? '' : ' is-locked'}`;
        return `<button type="button" data-tier="${t}" class="${cls}" aria-pressed="${active ? 'true' : 'false'}" ${unlocked ? '' : 'aria-disabled="true"'}>
          <span>${unlocked ? '' : '🔒 '}${tx(`tier${t}`)}</span>
          ${unlocked
            ? `<span class="practice-tier-stars" aria-hidden="true">${starsMark}</span>`
            : `<span class="practice-tier-lock-prog">${prevCount}/${ts.reqPerTier}</span>`}
        </button>`;
      }).join('');
      const hintTxt = ts.nextTierHint
        ? `${tx('tierProgress')} ${tx(`tier${ts.nextTierHint.targetTier}`)} ${ts.nextTierHint.current}/${ts.nextTierHint.required}`
        : `${tx('tier3')} ★★★`;
      return `
        <div class="practice-tier-bar" role="group" aria-label="${state.lang === 'zh' ? '題目難度切換' : 'Difficulty tier switcher'}">${tierBtns}</div>
        <div class="practice-tier-meta"><span class="practice-tier-rw">+${activeRw}★</span><span class="practice-tier-hint">${hintTxt}</span></div>`;
    };

    app.innerHTML = `
      <div class="practice-combat-screen">
        <section class="practice-top-hud" aria-label="${state.lang === 'zh' ? '練習狀態' : 'Practice status'}">
          <div class="practice-hud-player">
            <button id="b-map" class="practice-back-btn sky-btn" aria-label="${tx('backMap')}">↩ ${tx('backMap')}</button>
            <span class="practice-p1">P1</span>
            <strong class="practice-stars" id="practice-stars">⭐ ${state.stars}</strong>
          </div>
          <div class="practice-hud-progress">
            <div class="practice-module-title"><span class="practice-module-chip" style="--module-color:${m.c}">${m.code}</span><strong>${bi(m.topic)}</strong></div>
            <div class="practice-round-label">${state.lang === 'zh' ? `第 ${stepNo} / 5 題` : `QUESTION ${stepNo} / 5`}</div>
            <div class="practice-round-dots" aria-label="${state.lang === 'zh' ? `五題進度 ${roundRec.length} / 5` : `Question progress ${roundRec.length} / 5`}">
              ${[0, 1, 2, 3, 4].map(i => {
                const status = i < roundRec.length ? (roundRec[i] ? 'is-correct' : 'is-wrong') : i === roundRec.length ? 'is-current' : '';
                const label = i < roundRec.length
                  ? `${state.lang === 'zh' ? `第 ${i + 1} 題` : `Question ${i + 1}`} ${roundRec[i] ? tx('right') : tx('wrong')}`
                  : `${state.lang === 'zh' ? `第 ${i + 1} 題` : `Question ${i + 1}`} ${i === roundRec.length ? (state.lang === 'zh' ? '進行中' : 'Current') : (state.lang === 'zh' ? '未開始' : 'Upcoming')}`;
                const mark = i < roundRec.length ? (roundRec[i] ? '✓' : '✕') : i === roundRec.length ? '•' : '';
                return `<span class="practice-round-dot ${status}" role="img" aria-label="${label}"><span aria-hidden="true">${mark}</span></span>`;
              }).join('')}
            </div>
          </div>
          <div class="practice-hud-tools">
            <span class="practice-guardian-tag" style="--module-color:${m.c}">${state.lang === 'zh' ? '守塔者' : 'Tower Guardian'}</span>
            ${numAns && !pAns ? `<button id="b-kp" class="sky-btn practice-tool-btn">${kpPref ? tx('mcMode') : tx('kpOn')}</button>` : ''}
            <button id="b-sp" class="sky-btn practice-tool-btn ${spOpen ? 'is-selected' : ''}">${tx('spBtn')}</button>
          </div>
        </section>
        <div class="practice-arena-frame" id="practice-arena-frame">
          <canvas id="practice-arena-canvas" class="practice-arena-canvas" aria-label="${state.lang === 'zh' ? '2.5D 俯視斜角守塔競技場' : '2.5D isometric tower guardian arena'}"></canvas>
        </div>
        <section class="practice-question-card">
          <div class="practice-tier-header" id="practice-tier-header">
            ${renderTierHeaderInner(tierStatus)}
          </div>
          <div class="practice-question-scroll">
            <p class="practice-question-text">${highlightQuestion(q, state.lang, pScaffold?.level || 0)}</p>
            ${(() => {
              const scLevel = pScaffold?.level || 0;
              const scView = scLevel >= 1 ? Math.max(1, Math.min(scLevel, pScaffold.activeViewTier || scLevel)) : 0;
              const hideDup = scView === 2 && hasTier2DiagramOverlay(q);
              return `${(!hideDup && diagram) ? `<div class="practice-question-visual ${largeGeometry ? 'is-geometry' : ''}">${diagram}</div>` : ''}${(!hideDup && svg) ? `<div class="practice-question-visual">${svg}</div>` : ''}`;
            })()}
            ${(pScaffold && (pScaffold.level >= 1 || pScaffold.wrongMessage)) ? renderScaffoldPanel(q, pScaffold, state.lang, tx, bi, { hideUnlockButton: true }) : ''}
            ${useKp ? keypadHTML(numAns.includes('...'), pAns, pAns && pAnsRes ? pAnsRes.userDisp : kpVal) : ''}
            ${spOpen ? `<div id="sp-box">${spHTML()}</div>` : ''}
            <div id="p-fb" class="hidden p-3 text-xs sm:text-sm mt-2"></div>
          </div>
          <div class="practice-skill-bar">
            ${(() => {
              const scLevel = pScaffold?.level || 0;
              const hintLabel = scLevel === 0 ? tx('scaffoldHintNext1')
                : scLevel === 1 ? tx('scaffoldHintNext2')
                : scLevel === 2 ? tx('scaffoldHintNext3')
                : tx('scaffoldAllOpen');
              const encouraged = ((pAnsRes && !pAnsRes.ok) || pScaffold?.wrongMessage) && scLevel < 3 ? 'is-encouraged' : '';
              if (useKp) {
                return `<button id="practice-hint" type="button" ${!pScaffold || scLevel >= 3 ? 'disabled' : ''} class="practice-hint-skill practice-hint-keypad ${encouraged}">${hintLabel}</button>`;
              }
              return `<div class="practice-answer-grid">
                ${q.opts.map((o, i) => {
                  let cls = `battle-answer practice-answer${longOpts ? ' is-long-opt' : ''}`;
                  const correct = pAns && pAnsRes && i === q.ansIdx;
                  const wrong = pAns && pAnsRes && i === pAnsRes.chIdx && !pAnsRes.ok;
                  if (correct) cls += ' is-correct';
                  else if (wrong) cls += ' is-wrong';
                  return `<button data-o="${i}" ${pAns ? 'disabled' : ''} class="${cls}"><span class="battle-answer-letter">${'ABCD'[i]}</span><span class="battle-answer-copy">${bi(o)}</span>${correct ? '<span class="battle-answer-mark">✓</span>' : wrong ? '<span class="battle-answer-mark">✕</span>' : ''}</button>`;
                }).join('')}
                <button id="practice-hint" type="button" ${!pScaffold || scLevel >= 3 ? 'disabled' : ''} class="practice-hint-skill ${encouraged}">${hintLabel}</button>
              </div>`;
            })()}
            <button id="p-next" class="hidden gold-btn practice-next-btn">${isFifthDone ? tx('openChestBtn') : tx('next')}</button>
          </div>
        </section>
      </div>`;

    if (spOpen) spInst = new Scratchpad(document.getElementById('sp-box'), bi(q.q), svg);
    mountPracticeArena(document.getElementById('practice-arena-canvas'), m);
    if (practiceArenaFeedback === 'shield') practiceArena?.guardianShield();
    practiceArenaFeedback = null;
    if (focusScaffoldNext) {
      focusScaffoldNext = false;
      const scPanel = app.querySelector('.scaffold-panel');
      const scInput = app.querySelector('[data-scaffold-input]');
      if (scPanel) scPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      if (scInput) scInput.focus({ preventScroll: true });
    }
    document.getElementById('b-map').onclick = () => {
      SFX.click();
      if (pScaffold) clearScaffoldTimer(pScaffold);
      islandId = null; targetSub = ''; render();
    };
    document.getElementById('b-sp').onclick = () => { SFX.click(); spOpen = !spOpen; render(); };
    function bindTierSwitcher() {
      app.querySelectorAll('[data-tier]').forEach(btn => {
        btn.onclick = () => {
          const pickedTier = Number(btn.dataset.tier);
          const curTierStatus = getTierStatus(m.id);
          if (pickedTier > curTierStatus.unlocked) {
            SFX.wrong();
            toast(tx('tierLockedMsg'), true);
            return;
          }
          if (pickedTier === practiceTier) return;
          SFX.click();
          practiceTier = pickedTier;
          if (pScaffold) clearScaffoldTimer(pScaffold);
          onSpNextQ();
          pQ = makeUniqueQ(m.id, roundSeen, targetSub, practiceTier);
          pAns = false;
          pAnsRes = null;
          kpVal = '';
          beginPracticeScaffold();
          render();
        };
      });
    }
    bindTierSwitcher();
    const unlockBtn = document.getElementById('practice-hint');
    if (unlockBtn) unlockBtn.onclick = () => {
      if (!pScaffold || pScaffold.level >= 3) return;
      advanceScaffold(pScaffold);
      focusScaffoldNext = true;
      SFX.click();
      render();
    };
    app.querySelectorAll('[data-scaffold-tab]').forEach(tabBtn => {
      tabBtn.onclick = () => {
        if (!pScaffold) return;
        setScaffoldViewTier(pScaffold, Number(tabBtn.dataset.scaffoldTab));
        focusScaffoldNext = true;
        SFX.click();
        render();
      };
    });
    const scaffoldForm = app.querySelector('[data-scaffold-form]');
    if (scaffoldForm) scaffoldForm.onsubmit = event => {
      event.preventDefault();
      if (!pScaffold || pAns) return;
      const input = app.querySelector('[data-scaffold-input]');
      const userAnswer = input?.value;
      const result = submitScaffoldStep(pScaffold, q, userAnswer);
      if (result.correct) {
        SFX.click();
        pScaffold.wrongMessage = '';
      } else {
        SFX.wrong();
      }
      focusScaffoldNext = true;
      render();
    };
    const kpBtn = document.getElementById('b-kp');
    if (kpBtn) kpBtn.onclick = () => { SFX.click(); kpPref = !kpPref; kpVal = ''; render(); };

    const fb = document.getElementById('p-fb'), nx = document.getElementById('p-next');

    function renderPracticeFb(res) {
      if (roundRec.length >= 5) nx.textContent = tx('openChestBtn');
      if (res.ok) {
        fb.className = 'paper-fb-ok p-3 mt-2 text-xs sm:text-sm';
        fb.innerHTML = `<div class="font-black text-sm mb-1">✓ ${tx('right')} +${res.earn}★${res.cBonus ? ` (${tx('combo')} +10★)` : ''}${res.kBonus ? ` (${tx('antiGuess')})` : ''}</div><div><strong>${tx('exp')}：</strong>${bi(q.exp)}</div>`;
      } else {
        const extra = res.viaKp ? `<div class="mb-1 font-bold text-rose-900">${tx('yourAns')}<strong>${escHtml(res.userDisp)}</strong> · ${tx('ansIs')}<strong>${escHtml(numAns)}</strong></div>` : '';
        fb.className = 'paper-fb-err p-3 mt-2 text-xs sm:text-sm';
        fb.innerHTML = `<div class="font-black text-sm mb-1">✕ ${tx('wrong')} <span class="text-xs font-extrabold">(${tx('savedBox')})</span></div>${extra}<div><strong>${tx('exp')}：</strong>${bi(q.exp)}</div>`;
      }
      fb.classList.remove('hidden'); nx.classList.remove('hidden');
    }

    if (pAns && pAnsRes) renderPracticeFb(pAnsRes);

    function finishPractice(ok, viaKp, userDisp = '', chIdx = -1) {
      pAns = true;
      if (!state.st[m.id]) state.st[m.id] = { c: 0, t: 0 };
      state.totA++; state.st[m.id].t++;
      clearScaffoldTimer(pScaffold);
      recordSubAttempt(q, ok, pScaffold?.level || 0);
      const activeTier = Math.max(1, Math.min(3, Number(practiceTier) || Number(q.tier) || 1));
      const tierRes = recordTierAttempt(m.id, activeTier, ok);
      roundRec.push(ok);
      if (roundRec.length >= 5) {
        const okCnt = roundRec.filter(Boolean).length;
        const chestRw = [3, 6, 10, 15, 22, 30][okCnt] || 10;
        state.stars += chestRw;
        if (okCnt === 5) state.perfectRounds = (state.perfectRounds || 0) + 1;
      }
      if (ok) {
        state.totC++; state.st[m.id].c++; state.streak++;
        state.bestStreak = Math.max(state.bestStreak || 0, state.streak);
        const tierBase = activeTier === 3 ? 26 : activeTier === 2 ? 18 : 12;
        const cBonus = state.streak % 3 === 0 ? 6 : 0, kBonus = viaKp ? 3 : 0, earn = tierBase + cBonus + kBonus;
        state.stars += earn; SFX.correct(state.streak);
        pAnsRes = { ok: true, viaKp, userDisp, chIdx, earn, cBonus, kBonus };
      } else {
        state.streak = 0; recordMistake(q, chIdx >= 0 ? q.opts[chIdx] : userDisp, pScaffold?.level || 0); SFX.wrong();
        pAnsRes = { ok: false, viaKp, userDisp, chIdx, earn: 0, cBonus: 0, kBonus: 0 };
      }
      if (tierRes.newlyUnlockedTier) {
        toast(`${tx('tierUnlockedToast')}${tx(`tier${tierRes.newlyUnlockedTier}`)}`);
      }
      const tierHeader = document.getElementById('practice-tier-header');
      if (tierHeader) {
        tierHeader.innerHTML = renderTierHeaderInner(getTierStatus(m.id));
        bindTierSwitcher();
      }
      const currentStarTotal = document.getElementById('practice-stars');
      if (currentStarTotal) currentStarTotal.textContent = `⭐ ${state.stars}`;
      if (ok) practiceArena?.rewardStars(pAnsRes.earn);
      else practiceArena?.guardianShield();
      renderPracticeFb(pAnsRes);
      if (viaKp) {
        const kpWrap = document.getElementById('kp-wrap');
        if (kpWrap) kpWrap.outerHTML = keypadHTML(numAns.includes('...'), true, userDisp);
      }
      checkBadges(toast); save(); updateHUD();
    }

    if (useKp) {
      const disp = document.getElementById('kp-disp');
      const syncKp = () => { if (disp) disp.textContent = kpVal || '_'; };
      syncKp();
      const onKey = k => {
        if (pAns) return;
        SFX.click(); kpVal = applyKpKey(kpVal, k, numAns.includes('...')); syncKp();
      };
      const onSubmit = () => {
        if (pAns) return;
        if (pScaffold?.level >= 3 && hasInteractiveSubSteps(q) && pScaffold.stepIndex < (q.scaffold?.subSteps?.length ?? 0)) {
          setScaffoldViewTier(pScaffold, 3);
          focusScaffoldNext = true;
          SFX.wrong();
          toast(tx('scaffoldFinishStepsFirst'), true);
          render();
          return;
        }
        const res = parseMathInput(kpVal, numAns);
        if (res.err) { SFX.wrong(); toast(tx(res.err), true); return; }
        const ok = res.val === normMathStr(numAns);
        if (!ok && pScaffold && pScaffold.wrongAttempts < 2) {
          pScaffold.wrongAttempts++;
          pScaffold.wrongMessage = tx(pScaffold.wrongAttempts === 1 ? 'scaffoldWrong1' : 'scaffoldWrong2');
          advanceScaffold(pScaffold, pScaffold.wrongAttempts + 1);
          kpVal = '';
          practiceArenaFeedback = 'shield';
          focusScaffoldNext = true;
          SFX.wrong();
          render();
          return;
        }
        finishPractice(ok, true, res.val);
      };
      bindKeypad(onKey, onSubmit);
    } else {
      const btns = app.querySelectorAll('[data-o]');
      btns.forEach(b => b.onclick = () => {
        if (pAns) return;
        if (pScaffold?.level >= 3 && hasInteractiveSubSteps(q) && pScaffold.stepIndex < (q.scaffold?.subSteps?.length ?? 0)) {
          setScaffoldViewTier(pScaffold, 3);
          focusScaffoldNext = true;
          SFX.wrong();
          toast(tx('scaffoldFinishStepsFirst'), true);
          render();
          return;
        }
        const ch = +b.dataset.o, ok = ch === q.ansIdx;
        if (!ok && pScaffold && pScaffold.wrongAttempts < 2) {
          pScaffold.wrongAttempts++;
          pScaffold.wrongMessage = tx(pScaffold.wrongAttempts === 1 ? 'scaffoldWrong1' : 'scaffoldWrong2');
          advanceScaffold(pScaffold, pScaffold.wrongAttempts + 1);
          practiceArenaFeedback = 'shield';
          focusScaffoldNext = true;
          SFX.wrong();
          render();
          return;
        }
        btns.forEach(x => {
          const i = +x.dataset.o;
          x.disabled = true;
          if (i === q.ansIdx || i === ch) {
            x.classList.add(i === q.ansIdx ? 'is-correct' : 'is-wrong');
            const mark = document.createElement('span');
            mark.className = 'battle-answer-mark';
            mark.textContent = i === q.ansIdx ? '✓' : '✕';
            x.appendChild(mark);
          }
        });
        finishPractice(ok, false, '', ch);
      });
    }

    nx.onclick = () => {
      SFX.click();
      scrollTopMobile();
      if (roundRec.length >= 5) {
        roundDone = true; SFX.win(); spawnStarShower(26); render(); return;
      }
      onSpNextQ();
      pQ = makeUniqueQ(m.id, roundSeen, targetSub, practiceTier);
      pAns = false;
      pAnsRes = null;
      beginPracticeScaffold();
      kpVal = '';
      render();
    };
  }

  /* -------------------------------------------------------------------------
   * TAB 2: MISTAKE BOX & REVENGE BATTLE
   * ------------------------------------------------------------------------- */
  function startRevenge(items) {
    if (!items || !items.length) return;
    clearSpMem();
    const seen = new Set(items.map(i => i.q?.zh).filter(Boolean));
    const queue = items.map(item => {
      const needsImg = ['m3', 'm4', 'm5', 'm9', 'm12', 'm13'].includes(item.modId) && !item.svgBi && !item.diagram;
      if (mVariant || needsImg) {
        const sub = item.subType || inferSubType(item);
        const vq = makeUniqueQ(item.modId, seen, sub);
        return { ...vq, uid: item.uid, isVar: true };
      }
      return {
        modId: item.modId, q: item.q, svgBi: item.svgBi || null, diagram: item.diagram || null,
        opts: item.opts, ansIdx: item.ansIdx, numAns: item.numAns ?? null, exp: item.exp,
        uid: item.uid, isVar: false
      };
    });
    revRun = {
      queue, idx: 0, ans: false, ansRes: null, hint: false, kpVal: '',
      cleared: 0, earned: 0, done: false
    };
    render();
  }

  function viewMistakes(app) {
    const list = mFilter === 'all' ? state.mistakes : state.mistakes.filter(m => m.modId === mFilter);
    const filterPills = [
      `<button data-mf="all" class="shrink-0 px-3 py-1.5 text-xs font-extrabold ${mFilter === 'all' ? 'gold-btn' : 'sky-btn'}">${tx('allMods')} (${state.mistakes.length})</button>`,
      ...MODS.map(m => {
        const cnt = state.mistakes.filter(x => x.modId === m.id).length;
        return `<button data-mf="${m.id}" class="shrink-0 px-3 py-1.5 text-xs font-extrabold ${mFilter === m.id ? 'gold-btn' : 'sky-btn'}">${m.code} (${cnt})</button>`;
      })
    ].join('');

    const cards = list.map(item => {
      const m = MODS.find(x => x.id === item.modId) || MODS[0];
      const subKey = item.subType || inferSubType(item);
      const subObj = subKey && SUB_NAMES[subKey] ? SUB_NAMES[subKey] : null;
      const open = mOpen.has(item.uid);
      const ansText = item.numAns || (item.opts && item.opts[item.ansIdx] ? bi(item.opts[item.ansIdx]) : '');
      const svg = item.svgBi ? item.svgBi[state.lang] : '';
      const diagram = item.diagram ? renderGeometryDiagram(item.diagram, state.lang, 'base', item.scaffold?.visual) : '';
      return `
        <div class="surface-inset p-4">
          <div class="flex flex-wrap items-center justify-between gap-2 mb-2.5">
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="ws-badge" style="color:${m.c}">${m.code} · ${bi(m.topic)}</span>
              ${subObj ? `<span class="ws-badge border-indigo-400 bg-[#1e1b4b] text-indigo-100">${bi(subObj)}</span>` : ''}
            </div>
            <div class="flex items-center gap-2">
              <button data-mexp="${item.uid}" class="sky-btn px-3 py-1.5 text-xs font-bold">${open ? tx('hideExp') : tx('showExp')}</button>
              <button data-mone="${item.uid}" class="gold-btn px-3.5 py-1.5 text-xs font-black">${tx('retryOne')}</button>
            </div>
          </div>
          <p class="text-base sm:text-lg font-bold text-white leading-relaxed mb-2.5">${bi(item.q)}</p>
          ${diagram ? `<div class="mist-diagram mb-2.5 p-2.5 rounded-xl bg-[#11192c] border border-[#425475]">${diagram}</div>` : ''}
          ${svg
            ? `<div class="mist-svg mb-2.5 p-2.5 rounded-xl bg-[#11192c] border border-[#425475]">${svg}</div>`
            : (!item.diagram && ['m3', 'm4', 'm5', 'm9', 'm12', 'm13'].includes(item.modId)
              ? `<div class="mb-2.5 px-3 py-2 rounded-xl bg-[#11192c] border border-[#425475] text-xs font-bold text-sky-200">${state.lang === 'zh' ? '圖形題（跨裝置存檔已精簡圖片，點擊「單題重練」將自動生成新圖）' : 'Diagram Question (image omitted in compact save; click "Retry" to generate a new diagram)'}</div>`
              : '')}
          ${open ? `
            <div class="mt-2.5 p-3.5 rounded-xl bg-[#0b2920] border-[1.5px] border-[#34d399] text-xs sm:text-sm text-emerald-50">
              <div class="font-black text-emerald-300 mb-1">${tx('ansIs')}${escHtml(ansText)}</div>
              <div><strong>${tx('exp')}：</strong>${bi(item.exp)}</div>
            </div>` : ''}
        </div>`;
    }).join('');

    app.innerHTML = `
      <section class="card p-4 sm:p-6">
        <div class="flex flex-wrap items-start justify-between gap-3 mb-4">
          <div>
            <h2 class="text-xl sm:text-2xl font-black text-amber-200">${tx('mTitle')}</h2>
            <p class="text-xs sm:text-sm text-slate-200 mt-1">${tx('mSub')}</p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <button id="m-mode-var" class="px-3.5 py-2 text-xs font-extrabold ${mVariant ? 'gold-btn' : 'sky-btn'}">${tx('revVar')}</button>
            <button id="m-mode-orig" class="px-3.5 py-2 text-xs font-extrabold ${!mVariant ? 'gold-btn' : 'sky-btn'}">${tx('revOrig')}</button>
            ${list.length ? `<button id="m-start-all" class="gold-btn px-4 py-2 text-xs sm:text-sm font-black">${tx('startRev')} (${Math.min(5, list.length)})</button>` : ''}
          </div>
        </div>
        <div class="flex gap-2 overflow-x-auto no-sb pb-3 mb-3">${filterPills}</div>
        ${list.length ? `<div class="space-y-3">${cards}</div>` : `
          <div class="surface-inset py-12 text-center">
            <div class="ws-badge mb-2 border-emerald-400 bg-[#064e3b] text-emerald-100">ALL CLEAR</div>
            <p class="text-sm sm:text-base font-bold text-emerald-200">${tx('mEmpty')}</p>
          </div>`}
      </section>`;

    document.getElementById('m-mode-var').onclick = () => { SFX.click(); mVariant = true; render(); };
    document.getElementById('m-mode-orig').onclick = () => { SFX.click(); mVariant = false; render(); };
    const startAll = document.getElementById('m-start-all');
    if (startAll) startAll.onclick = () => { SFX.click(); startRevenge(shuf(list).slice(0, 5)); };
    app.querySelectorAll('[data-mf]').forEach(b => b.onclick = () => { SFX.click(); mFilter = b.dataset.mf; render(); });
    app.querySelectorAll('[data-mexp]').forEach(b => b.onclick = () => {
      SFX.click();
      const id = b.dataset.mexp;
      if (mOpen.has(id)) mOpen.delete(id); else mOpen.add(id);
      render();
    });
    app.querySelectorAll('[data-mone]').forEach(b => b.onclick = () => {
      SFX.click();
      const found = state.mistakes.find(x => x.uid === b.dataset.mone);
      if (found) startRevenge([found]);
    });
  }

  function viewRevenge(app) {
    const r = revRun;
    if (!r) return;
    if (r.done) {
      const total = r.queue.length;
      const title = r.cleared === total ? tx('revEndAll') : (r.cleared > 0 ? tx('revEndPart') : tx('revEndZero'));
      app.innerHTML = `
        <section class="card p-6 max-w-lg mx-auto text-center">
          <div class="ws-badge mb-3 border-amber-400 bg-[#2b2110] text-amber-200 font-black">${r.cleared > 0 ? 'VICTORY' : 'KEEP GOING'}</div>
          <h2 class="text-2xl font-black text-amber-200 mb-3">${title}</h2>
          <div class="surface-inset mb-5 grid grid-cols-2 gap-3 p-4">
            <div><div class="text-xs text-slate-300 font-bold">${tx('revCleared')}</div><div class="text-2xl font-black text-emerald-300">${r.cleared} / ${total}</div></div>
            <div><div class="text-xs text-slate-300 font-bold">${tx('revEarn')}</div><div class="text-2xl font-black text-amber-300">+${r.earned} ★</div></div>
          </div>
          <button id="rv-back" class="gold-btn px-6 py-3 text-sm font-black">${tx('backMist')}</button>
        </section>`;
      document.getElementById('rv-back').onclick = () => { SFX.click(); revRun = null; render(); };
      return;
    }

    const q = r.queue[r.idx];
    const m = MODS.find(x => x.id === q.modId) || MODS[0];
    const svg = q.svgBi ? q.svgBi[state.lang] : '';
    const diagram = q.diagram ? renderGeometryDiagram(q.diagram, state.lang, 'base', q.scaffold?.visual) : '';
    const largeGeometry = ['m9', 'm12', 'm13'].includes(q.modId);
    const longOpts = hasLongOptions(q.opts);
    const numAns = getNumAnswer(q), useKp = r.ans && r.ansRes ? r.ansRes.viaKp : Boolean(numAns && kpPref);
    const revDots = r.queue.map((_, i) => {
      const status = i < r.idx ? 'is-correct' : i === r.idx ? 'is-current' : '';
      const mark = i < r.idx ? '✓' : i === r.idx ? '•' : '';
      return `<span class="practice-round-dot ${status}" aria-hidden="true">${mark}</span>`;
    }).join('');

    app.innerHTML = `
      <div class="practice-combat-screen" data-mode="revenge">
        <section class="practice-top-hud" aria-label="${state.lang === 'zh' ? '錯題復仇對戰資訊' : 'Revenge battle status'}">
          <div class="practice-hud-player">
            <button id="rv-exit" class="practice-back-btn sky-btn">↩ ${tx('backMist')}</button>
            <span class="practice-p1">P1</span>
            <strong id="revenge-stars" class="practice-stars">★ ${state.stars}</strong>
          </div>
          <div class="practice-hud-progress">
            <div class="practice-module-title">
              <span class="practice-module-chip" style="--module-color:#f97316">${m.code}</span>
              <strong>${bi(m.topic)}</strong>
              <span class="ws-badge border-amber-400 bg-[#422006] text-amber-100 text-[10px]">${q.isVar ? tx('varTag') : tx('revOrig')}</span>
            </div>
            <div class="practice-round-label">${state.lang === 'zh' ? `第 ${r.idx + 1} / ${r.queue.length} 題` : `QUESTION ${r.idx + 1} / ${r.queue.length}`}</div>
            <div class="practice-round-dots">${revDots}</div>
          </div>
          <div class="practice-hud-tools">
            <span class="practice-guardian-tag" style="--module-color:#f97316">${state.lang === 'zh' ? '錯題幻影' : 'Mistake Phantom'}</span>
            ${numAns && !r.ans ? `<button id="rv-kp" class="sky-btn practice-tool-btn">${kpPref ? tx('mcMode') : tx('kpOn')}</button>` : ''}
            <button id="rv-sp" class="sky-btn practice-tool-btn ${spOpen ? 'is-selected' : ''}">${tx('spBtn')}</button>
          </div>
        </section>
        <div class="practice-arena-frame" id="revenge-arena-frame">
          <canvas id="revenge-arena-canvas" class="practice-arena-canvas" aria-label="${state.lang === 'zh' ? '2.5D 錯題復仇競技場' : '2.5D mistake revenge arena'}"></canvas>
        </div>
        <section class="practice-question-card">
          <div class="practice-question-scroll">
            <p class="practice-question-text">${bi(q.q)}</p>
            ${diagram ? `<div class="practice-question-visual ${largeGeometry ? 'is-geometry' : ''}">${diagram}</div>` : ''}
            ${svg ? `<div class="practice-question-visual">${svg}</div>` : ''}
            ${r.hint ? `<div class="battle-scaffold-hint"><strong>${tx('hintLabel')}</strong>${bi(getFirstStepHint(q))}</div>` : ''}
            ${useKp ? keypadHTML(numAns.includes('...'), r.ans, r.ans && r.ansRes ? r.ansRes.userDisp : r.kpVal) : ''}
            ${spOpen ? `<div id="rv-sp-box">${spHTML()}</div>` : ''}
            <div id="rv-fb" class="hidden p-3 text-xs sm:text-sm mt-2"></div>
          </div>
          <div class="practice-skill-bar">
            ${useKp ? '' : `<div class="practice-answer-grid">
              ${q.opts.map((o, i) => {
                let cls = `battle-answer practice-answer${longOpts ? ' is-long-opt' : ''}`;
                const correct = r.ans && r.ansRes && i === q.ansIdx;
                const wrong = r.ans && r.ansRes && i === r.ansRes.chIdx && !r.ansRes.ok;
                const dimmed = r.ans && !correct && !wrong;
                if (correct) cls += ' is-correct';
                else if (wrong) cls += ' is-wrong';
                else if (dimmed) cls += ' is-dimmed';
                return `<button data-ro="${i}" ${r.ans ? 'disabled' : ''} class="${cls}"><span class="battle-answer-letter">${'ABCD'[i]}</span><span class="battle-answer-copy">${bi(o)}</span>${correct ? '<span class="battle-answer-mark">✓</span>' : wrong ? '<span class="battle-answer-mark">✕</span>' : ''}</button>`;
              }).join('')}
              <button id="rv-hint" type="button" ${r.hint || r.ans ? 'disabled' : ''} class="practice-hint-skill">${r.hint ? tx('hintOn') : tx('hintBtn')}</button>
            </div>`}
            ${useKp ? `<button id="rv-hint" type="button" ${r.hint || r.ans ? 'disabled' : ''} class="practice-hint-skill practice-hint-keypad">${r.hint ? tx('hintOn') : tx('hintBtn')}</button>` : ''}
            <button id="rv-nx" class="hidden gold-btn practice-next-btn">${tx('next')}</button>
          </div>
        </section>
      </div>`;

    if (spOpen) spInst = new Scratchpad(document.getElementById('rv-sp-box'), bi(q.q), svg);
    mountPracticeArena(document.getElementById('revenge-arena-canvas'), { ...m, c: '#f97316' });
    document.getElementById('rv-exit').onclick = () => { SFX.click(); revRun = null; render(); };
    document.getElementById('rv-sp').onclick = () => { SFX.click(); spOpen = !spOpen; render(); };
    const hBtn = document.getElementById('rv-hint');
    if (hBtn) hBtn.onclick = () => {
      if (r.hint || r.ans) return;
      if (state.stars < 5) { SFX.wrong(); toast(tx('noStar'), true); return; }
      state.stars -= 5; r.hint = true; SFX.click(); save(); render();
    };
    const kpBtn = document.getElementById('rv-kp');
    if (kpBtn) kpBtn.onclick = () => { SFX.click(); kpPref = !kpPref; r.kpVal = ''; render(); };

    const fb = document.getElementById('rv-fb'), nx = document.getElementById('rv-nx');
    function renderRevFb(res) {
      if (res.ok) {
        fb.className = 'paper-fb-ok p-3 mt-2 text-xs sm:text-sm';
        fb.innerHTML = `<div class="font-black text-sm mb-1">✓ ${tx('right')} +${res.earn}★ (${tx('revBonus')})</div><div><strong>${tx('exp')}：</strong>${bi(q.exp)}</div>`;
      } else {
        const extra = res.viaKp ? `<div class="mb-1 font-bold text-rose-900">${tx('yourAns')}<strong>${escHtml(res.userDisp)}</strong> · ${tx('ansIs')}<strong>${escHtml(numAns)}</strong></div>` : '';
        fb.className = 'paper-fb-err p-3 mt-2 text-xs sm:text-sm';
        fb.innerHTML = `<div class="font-black text-sm mb-1">✕ ${tx('wrong')}</div>${extra}<div><strong>${tx('exp')}：</strong>${bi(q.exp)}</div>`;
      }
      fb.classList.remove('hidden'); nx.classList.remove('hidden');
    }

    if (r.ans && r.ansRes) renderRevFb(r.ansRes);

    function finishRev(ok, viaKp, userDisp = '', chIdx = -1) {
      r.ans = true;
      state.totA++; state.st[m.id].t++;
      recordSubAttempt(q, ok);
      if (ok) {
        state.totC++; state.st[m.id].c++; state.streak++;
        state.bestStreak = Math.max(state.bestStreak || 0, state.streak);
        removeMistakeByUid(q.uid);
        state.revCleared = (state.revCleared || 0) + 1;
        const earn = 15 + (viaKp ? 3 : 0);
        state.stars += earn;
        r.cleared++; r.earned += earn;
        SFX.correct(state.streak);
        r.ansRes = { ok: true, viaKp, userDisp, chIdx, earn };
      } else {
        state.streak = 0; recordMistake(q, chIdx >= 0 ? q.opts[chIdx] : userDisp); SFX.wrong();
        r.ansRes = { ok: false, viaKp, userDisp, chIdx, earn: 0 };
      }
      const revStarsEl = document.getElementById('revenge-stars');
      if (revStarsEl) revStarsEl.textContent = `★ ${state.stars}`;
      if (ok) practiceArena?.rewardStars(r.ansRes.earn);
      else practiceArena?.guardianShield();
      renderRevFb(r.ansRes);
      if (viaKp) {
        const kpWrap = document.getElementById('kp-wrap');
        if (kpWrap) kpWrap.outerHTML = keypadHTML(numAns.includes('...'), true, userDisp);
      }
      checkBadges(toast); save(); updateHUD();
    }

    if (useKp) {
      const disp = document.getElementById('kp-disp');
      const syncKp = () => { if (disp) disp.textContent = r.kpVal || '_'; };
      syncKp();
      bindKeypad(k => {
        if (r.ans) return;
        SFX.click(); r.kpVal = applyKpKey(r.kpVal, k, numAns.includes('...')); syncKp();
      }, () => {
        if (r.ans) return;
        const res = parseMathInput(r.kpVal, numAns);
        if (res.err) { SFX.wrong(); toast(tx(res.err), true); return; }
        finishRev(res.val === normMathStr(numAns), true, res.val);
      });
    } else {
      const btns = app.querySelectorAll('[data-ro]');
      btns.forEach(b => b.onclick = () => {
        if (r.ans) return;
        const ch = +b.dataset.ro, ok = ch === q.ansIdx;
        btns.forEach(x => {
          const i = +x.dataset.ro; x.disabled = true;
          if (i === q.ansIdx || i === ch) {
            x.classList.add(i === q.ansIdx ? 'is-correct' : 'is-wrong');
            const mark = document.createElement('span');
            mark.className = 'battle-answer-mark';
            mark.textContent = i === q.ansIdx ? '✓' : '✕';
            x.appendChild(mark);
          } else {
            x.classList.add('is-dimmed');
          }
        });
        finishRev(ok, false, '', ch);
      });
    }

    nx.onclick = () => {
      SFX.click();
      scrollTopMobile();
      if (r.idx + 1 >= r.queue.length) { r.done = true; if (r.cleared > 0) { SFX.win(); spawnStarShower(20); } render(); return; }
      onSpNextQ();
      r.idx++; r.ans = false; r.ansRes = null; r.hint = false; r.kpVal = ''; render();
    };
  }

  /* -------------------------------------------------------------------------
   * TAB 3: LEADER QUESTS
   * ------------------------------------------------------------------------- */
  function viewQuests(app) {
    const daily = getDailyQuestStatus();
    const rows = QUESTS.map(q => {
      const done = state.claimedQ.includes(q.id), cur = Math.min(q.tgt, q.fn(state)), pct = Math.round((cur / q.tgt) * 100);
      return `
        <div class="surface-inset ${done ? 'is-complete' : ''} flex flex-wrap items-center justify-between gap-3 p-4">
          <div class="flex-1 min-w-[200px]">
            <div class="flex items-center gap-2 mb-1">
              <h3 class="text-sm sm:text-base font-black text-white">${bi(q.n)}</h3>
              <span class="ws-badge border-amber-400 bg-[#2b2110] text-amber-200">+${q.rw} ★</span>
            </div>
            <p class="text-xs text-slate-200 mb-2">${bi(q.d)}</p>
            <div class="flex items-center gap-2">
              <div class="flex-1 h-2.5 rounded-full bg-[#0b1222] border border-[#3d4e6b] overflow-hidden"><div class="h-full bg-amber-400" style="width:${pct}%"></div></div>
              <span class="text-xs font-black text-slate-200">${cur}/${q.tgt}</span>
            </div>
          </div>
          <div>
            ${done
              ? `<span class="ws-badge px-3.5 py-2 border-emerald-400 bg-[#064e3b] text-xs font-black text-emerald-100">✓ ${tx('claimed')}</span>`
              : cur >= q.tgt
                ? `<button data-qcl="${q.id}" class="gold-btn px-4 py-2.5 text-xs sm:text-sm font-black">${tx('claim')} +${q.rw}★</button>`
                : `<span class="ws-badge px-3.5 py-2 border-slate-500 bg-[#1e293b] text-xs font-bold text-slate-200">${tx('prog')}</span>`}
          </div>
        </div>`;
    }).join('');

    app.innerHTML = `
      <section class="card p-4 sm:p-6">
        <h2 class="text-xl sm:text-2xl font-black text-amber-200">${tx('qTitle')}</h2>
        <p class="text-xs sm:text-sm text-slate-200 mt-1 mb-5">${tx('qSub')}</p>
        <div class="p-4 rounded-[18px] bg-[#242c44] border-[1.5px] border-amber-400 mb-5 flex flex-wrap items-center justify-between gap-3 shadow-[0_3px_0_#0b1120]">
          <div>
            <h3 class="text-base font-black text-amber-200">${tx('dailyT')}</h3>
            <p class="text-xs text-slate-100 mt-0.5">${tx('dailyD')} · ${tx('dailyProgress')}: <strong>${daily.correct}/5</strong>${daily.claimed ? ` · ${tx('dailyClaimed')}` : ''}</p>
          </div>
          <button id="q-daily" ${!daily.claimable ? 'disabled' : ''} class="gold-btn px-5 py-2.5 text-xs sm:text-sm font-black">${daily.claimable ? `${tx('claim')} +80★` : daily.claimed ? tx('claimed') : `${daily.correct}/5`}</button>
        </div>
        <div class="space-y-3">${rows}</div>
      </section>`;

    document.getElementById('q-daily').onclick = () => {
      if (!claimDailyReward()) return;
      SFX.buy(); spawnStarShower(22); toast('+80⭐!'); save(); render();
    };
    app.querySelectorAll('[data-qcl]').forEach(b => b.onclick = () => {
      const q = QUESTS.find(x => x.id === b.dataset.qcl);
      if (!q || state.claimedQ.includes(q.id) || q.fn(state) < q.tgt) return;
      state.claimedQ.push(q.id); state.stars += q.rw;
      SFX.buy(); spawnStarShower(22); toast(`+${q.rw}⭐!`); save(); render();
    });
  }

  /* -------------------------------------------------------------------------
   * TAB 4: WING SING ARMORY (GEAR SHOP & DRESS-UP STAGE)
   * ------------------------------------------------------------------------- */
  function viewShop(app) {
    const s = getStats();
    const totOwned = (state.own.weapon.length - 1) + (state.own.cape.length - 1) + (state.own.pet.length - 1);
    const items = GEAR[shopCat];
    const maxOwnedTier = Math.max(...state.own[shopCat]);
    const previewTier = shopPreviewTier ?? state.eq[shopCat];
    const equippedItem = items.find(it => it.t === state.eq[shopCat]) || items[0];
    const previewItem = items.find(it => it.t === previewTier) || equippedItem;
    const previewEquipment = { ...state.eq, [shopCat]: previewTier };
    const previewStats = [
      ['atk', 'ATK'], ['hp', 'HP'], ['def', 'DEF']
    ].map(([key, label]) => {
      const difference = previewItem[key] - equippedItem[key];
      const change = difference > 0 ? `+${difference}` : String(difference);
      return `<span class="shop-stat-compare"><span>${label}</span> ${equippedItem[key]} <span aria-hidden="true">→</span> <b>${previewItem[key]}</b> <small class="${difference > 0 ? 'up' : difference < 0 ? 'down' : ''}">${change}</small></span>`;
    }).join('');

    const previewOwned = state.own[shopCat].includes(previewItem.t);
    const previewEqd = state.eq[shopCat] === previewItem.t;
    const previewForgeable = !previewOwned && previewItem.t === maxOwnedTier + 1;
    const primaryActionBtn = previewEqd
      ? `<button disabled class="w-full py-2.5 rounded-xl text-sm font-black">✓ ${tx('eqd')}</button>`
      : previewOwned
        ? `<button data-geq="${previewItem.t}" class="portal-blue-btn w-full py-2.5 text-sm font-black">${tx('eq')}</button>`
        : previewForgeable
          ? `<button data-gbuy="${previewItem.t}" class="portal-orange-btn w-full py-2.5 text-sm font-black">${tx('buy')} (${previewItem.p} ★)</button>`
          : `<button disabled class="w-full py-2.5 rounded-xl text-sm font-bold">${tx('needPrevGear')} Tier ${previewItem.t - 1}</button>`;

    const cards = items.map(it => {
      const owned = state.own[shopCat].includes(it.t);
      const eqd = state.eq[shopCat] === it.t;
      const canForge = !owned && it.t === maxOwnedTier + 1;
      const selected = previewItem.t === it.t;
      return `
        <button type="button" data-gpreview="${it.t}" class="gear-tile ${selected ? 'is-selected' : ''} ${eqd ? 'is-equipped' : canForge ? 'is-forgeable' : owned ? 'is-owned' : 'is-locked'}">
          <div class="flex items-center justify-between gap-1 w-full">
            <span class="gear-tier-pill">${it.t === 0 ? tx('starter') : `T${it.t}`}</span>
            ${eqd
              ? `<span class="gear-status-pill is-eqd">${tx('eqd')}</span>`
              : canForge
                ? `<span class="gear-status-pill is-forge">★ ${it.p}</span>`
                : owned
                  ? `<span class="gear-status-pill is-owned">✓</span>`
                  : `<span class="gear-price-locked">★ ${it.p}</span>`}
          </div>
          <div class="gear-tile-art">${gearSVG(shopCat, it.t)}</div>
          <div class="gear-tile-name">${bi(it.n)}</div>
        </button>`;
    }).join('');

    app.innerHTML = `
      <section class="armory-shell">
        <div class="armory-head flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h2 class="hud-display-title text-xl sm:text-2xl font-black text-white">${tx('sTitle')}</h2>
            <p class="text-xs font-bold text-white/95">${tx('sSub')}</p>
          </div>
          <div class="flex items-center gap-2">
            <div class="shop-progress">
              <div class="flex justify-between gap-3 text-[11px] font-black text-amber-100"><span>${tx('gearProg')}</span><span>${totOwned}/27</span></div>
              <div class="shop-progress-track"><span style="width:${Math.min(100, (totOwned / 27) * 100)}%"></span></div>
            </div>
            <button id="sh-best" class="gold-btn px-3.5 py-2 text-xs font-black shrink-0">${tx('equipBest')}</button>
          </div>
        </div>
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div class="armory-hero-stage lg:col-span-5 text-center relative">
            <div class="shop-stage-shell relative">
              <span class="shop-360-badge absolute top-2.5 right-2.5 z-10">${state.lang === 'zh' ? '像素換裝台' : 'PIXEL STAGE'}</span>
              ${shopSpark ? `<div class="sparkle-burst absolute inset-0 z-10 flex items-center justify-center text-4xl font-black text-amber-300">✦</div>` : ''}
              <div class="shop-pixel-pedestal" aria-label="Pixel RPG equipped adventurer preview">
                <div class="shop-hero-bob">${renderPrinceSVG(previewEquipment, 186, previewEquipment.cape >= 7)}</div>
              </div>
              <div class="armory-power-pill">PWR ${s.power} · ATK ${s.tot.atk} · HP ${s.tot.hp} · DEF ${s.tot.def}</div>
            </div>
            <div class="shop-preview-detail mt-3 text-left">
              <div class="flex justify-between items-center gap-2">
                <div>
                  <span class="shop-preview-label">${tx('previewing')}</span>
                  <h4 class="text-base font-black text-[#12384c] mt-0.5">${bi(previewItem.n)}</h4>
                </div>
                <span class="shop-tier-chip">${previewItem.t === 0 ? tx('starter') : `Tier ${previewItem.t}`}</span>
              </div>
              <div class="shop-stat-grid mb-3">${previewStats}</div>
              ${primaryActionBtn}
            </div>
          </div>
          <div class="lg:col-span-7">
            <div class="flex gap-2 mb-3">
              ${['weapon', 'cape', 'pet'].map(cat => `<button data-scat="${cat}" class="min-h-12 flex-1 text-xs sm:text-sm font-black ${shopCat === cat ? 'gold-btn' : 'sky-btn'}">${L[state.lang].cats[cat]}</button>`).join('')}
            </div>
            <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">${cards}</div>
          </div>
        </div>
      </section>`;

    shopSpark = false;
    document.getElementById('sh-best').onclick = () => {
      SFX.buy();
      ['weapon', 'cape', 'pet'].forEach(cat => { state.eq[cat] = Math.max(...state.own[cat]); });
      shopSpark = true; save(); toast(tx('equipBestOk')); render();
    };
    app.querySelectorAll('[data-scat]').forEach(b => b.onclick = () => { SFX.click(); shopCat = b.dataset.scat; shopPreviewTier = null; render(); });
    app.querySelectorAll('[data-gpreview]').forEach(b => b.onclick = () => {
      SFX.click();
      shopPreviewTier = +b.dataset.gpreview;
      render();
    });
    app.querySelectorAll('[data-geq]').forEach(b => b.onclick = () => {
      const t = +b.dataset.geq;
      if (!state.own[shopCat].includes(t)) return;
      state.eq[shopCat] = t; shopSpark = true; SFX.click(); save(); render();
    });
    app.querySelectorAll('[data-gbuy]').forEach(b => b.onclick = () => {
      const t = +b.dataset.gbuy, it = GEAR[shopCat][t];
      if (!it || state.own[shopCat].includes(t)) return;
      if (state.stars < it.p) { SFX.wrong(); toast(tx('noStar'), true); return; }
      state.stars -= it.p; state.own[shopCat].push(t); state.eq[shopCat] = t;
      shopSpark = true; SFX.buy(); checkBadges(toast); save(); render();
    });
  }

  /* -------------------------------------------------------------------------
   * TAB 5: SHADOW TRIALS (10 BOSSES & TURN/TIMER COMBAT)
   * ------------------------------------------------------------------------- */
  function startBossBattle(boss) {
    clearSpMem();
    stopTimer();
    const s = getStats();
    const seen = new Set();
    const q = makeUniqueQ(pick(boss.mods), seen);
    bossRun = {
      boss, seen, q, ans: false, ansRes: null, hintUsed: false, elim: [],
      pHp: s.tot.hp, pMax: s.tot.hp, bHp: boss.hp, bMax: boss.hp,
      chg: 0, ult: 0, paused: false, over: false, win: false,
      rewardEarned: false
    };
    bossKpVal = '';
    bossTimer = setInterval(() => {
      if (!bossRun || bossRun.over || bossRun.ans || bossRun.paused || tab !== 'boss') return;
      const resetModal = document.getElementById('reset-modal');
      const onlineModal = document.getElementById('twsps-ol-modal');
      if ((resetModal && !resetModal.classList.contains('hidden')) || (onlineModal && !onlineModal.classList.contains('hidden'))) return;
      const enraged = bossRun.bHp <= bossRun.bMax * 0.35;
      const step = (100 / (bossRun.boss.chgSec * 10)) * (enraged ? 1.25 : 1);
      bossRun.chg = Math.min(100, bossRun.chg + step);
      const bar = document.getElementById('bf-chg-bar');
      if (bar) {
        bar.style.width = `${bossRun.chg.toFixed(1)}%`;
        bar.classList.toggle('is-danger', bossRun.chg >= 70);
        bar.parentElement?.classList.toggle('is-danger', bossRun.chg >= 70);
        bar.parentElement?.setAttribute('aria-valuenow', bossRun.chg.toFixed(0));
      }
      const secEl = document.getElementById('bf-chg-sec');
      if (secEl) {
        const remSec = Math.max(0, ((100 - bossRun.chg) / 100) * (bossRun.boss.chgSec / (enraged ? 1.25 : 1)));
        secEl.textContent = `${remSec.toFixed(1)}s`;
      }
      const chargeLabel = document.getElementById('bf-chg-label');
      if (chargeLabel) chargeLabel.textContent = `${bossRun.chg.toFixed(0)}%`;
      if (bossRun.chg >= 100) {
        bossRun.chg = 0;
        if (bar) {
          bar.style.width = '0%';
          bar.classList.remove('is-danger');
          bar.parentElement?.classList.remove('is-danger');
          bar.parentElement?.setAttribute('aria-valuenow', '0');
        }
        const st = getStats();
        const rawDmg = bossRun.boss.atk * (enraged ? 1.25 : 1);
        const dmg = Math.max(6, Math.round(rawDmg - st.tot.def * 0.45));
        const blocked = Math.max(0, Math.round(rawDmg - dmg));
        const blockedText = blocked ? `🛡️ ${tx('shieldBlock')} ${blocked}` : '';
        bossRun.prevPHp = bossRun.pHp;
        bossRun.pHp = Math.max(0, bossRun.pHp - dmg);
        SFX.bossHit();
        bossArena?.attackPlayer(dmg, blockedText);
        const pHpTxt = document.getElementById('bf-php-txt');
        if (pHpTxt) pHpTxt.textContent = `${bossRun.pHp}/${bossRun.pMax}`;
        const pHpBar = document.getElementById('bf-php-bar');
        if (pHpBar) {
          const hpPercent = Math.round((bossRun.pHp / bossRun.pMax) * 100);
          pHpBar.style.width = `${hpPercent}%`;
          pHpBar.classList.toggle('is-critical', hpPercent < 30);
          pHpBar.parentElement?.setAttribute('aria-valuenow', String(hpPercent));
        }
        const hpBuffer = document.getElementById('bf-php-buffer');
        if (hpBuffer) hpBuffer.style.width = `${Math.round((bossRun.pHp / bossRun.pMax) * 100)}%`;
        const hpTrack = document.getElementById('bf-php-track');
        hpTrack?.setAttribute('aria-valuenow', String(Math.round((bossRun.pHp / bossRun.pMax) * 100)));
        updateBossLowHealth();

        if (bossRun.pHp <= 0) {
          bossRun.over = true; bossRun.win = false; stopTimer(); render();
          bossArena?.attackPlayer(dmg, blockedText);
        }
      }
    }, 100);
    render();
  }

  function viewBossList(app) {
    const s = getStats();
    const cards = BOSSES.map(b => {
      const readiness = getBossReadiness(b, s.power);
      const cleared = readiness.cleared;
      const prevOk = cleared || readiness.previousCleared;
      const passedCnt = cleared ? b.mods.length : readiness.passedCount;
      const prereqOk = cleared || readiness.prerequisitesMet;
      const weakMod = readiness.moduleProgress.find(progress => !progress.passed)?.moduleId;
      const weakObj = weakMod ? MODS.find(m => m.id === weakMod) : null;
      const powerOk = cleared || readiness.powerMet;
      const masteryHint = b.mastery ? ` · ${tx('masteryReq')}` : '';

      return `
        <div class="surface-inset boss-list-card ${cleared ? 'is-cleared' : prevOk && prereqOk ? 'is-ready' : ''} flex flex-col justify-between p-4">
          <div>
            <div class="flex items-center justify-between gap-2 mb-1.5">
              <span class="ws-badge font-black" style="color:${b.c}">Boss #${b.id}</span>
              <span class="ws-badge text-xs font-black ${powerOk ? 'border-emerald-400 bg-[#064e3b] text-emerald-100' : 'border-amber-400 bg-[#2b2110] text-amber-200'}">${tx('rec')}: ${b.rec} (${powerOk ? tx('ready') : tx('warn')})</span>
            </div>
            <div class="my-2 flex justify-center">${bossSVG(b.id, b.c, 60)}</div>
            <h3 class="text-base font-black text-white text-center mt-1">${bi(b.n)}</h3>
            <p class="text-xs text-slate-200 text-center mb-2.5">${bi(b.sub)}</p>
            <button data-bpreview="${b.id}" class="sky-btn w-full min-h-12 py-2 text-xs font-extrabold mb-3">${b.id === bossPreviewId ? '◉ ' : ''}${state.lang === 'zh' ? '3D 預覽' : '3D Preview'}</button>
            <div class="text-center text-[11px] font-bold text-slate-300 mb-3">
              ${tx('prereqPre')}${b.reqC}${tx('prereqSuf')}${masteryHint} · ${tx('passedMods')}: <span class="${prereqOk ? 'text-emerald-300' : 'text-amber-300'} font-black">${passedCnt}/${b.mods.length}</span>
            </div>
          </div>
          <div>
            ${!prevOk
              ? `<button disabled class="w-full py-2.5 rounded-xl text-xs font-bold">${tx('locked')}</button>`
              : !prereqOk && weakObj
                ? `<button data-btrain="${weakObj.id}|${b.reqC}|${b.mastery ? 1 : 0}" class="sky-btn w-full py-2.5 text-xs font-extrabold">${tx('goTrain')} ${weakObj.code} (${b.mastery ? tx('masteryTrain') : `${tx('needMore')} ${Math.max(0, b.reqC - (state.st[weakObj.id]?.c || 0))} ${tx('qUnit')}`})</button>`
                : !powerOk
                  ? `<button disabled class="w-full py-2.5 rounded-xl text-xs font-bold">${tx('needPower')}${b.rec - s.power}${tx('powerShort')}</button>`
                : `<button data-bfight="${b.id}" class="${cleared ? 'sky-btn' : 'gold-btn'} w-full py-2.5 text-xs sm:text-sm font-black">${cleared ? `${tx('def')} · ${tx('refight')}` : `${tx('fight')} (+${b.rw}★)`}</button>`}
          </div>
        </div>`;
    }).join('');

    app.innerHTML = `
      <section class="card p-4 sm:p-6">
        <div class="flex flex-wrap items-end justify-between gap-2 mb-4">
          <div>
            <h2 class="text-xl sm:text-2xl font-black text-amber-200">${tx('bTitle')}</h2>
            <p class="text-xs sm:text-sm text-slate-200 mt-1">${tx('bSub')}</p>
          </div>
          <span class="ws-badge px-3 py-2 border-amber-400 bg-[#2b2110] text-xs font-black text-amber-200">PWR ${tx('yours')}: ${s.power}</span>
        </div>
        <div class="scene3d-host boss-scene mb-2" id="boss-preview-3d" aria-label="3D boss preview"></div>
        <p class="text-center text-sm font-black text-amber-100 mb-5">${bi(BOSSES.find(b => b.id === bossPreviewId)?.n || BOSSES[0].n)} · ${state.lang === 'zh' ? '拖曳旋轉檢視' : 'Drag to rotate and inspect'}</p>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">${cards}</div>
      </section>`;

    app.querySelectorAll('[data-bpreview]').forEach(button => button.onclick = () => {
      SFX.click();
      bossPreviewId = +button.dataset.bpreview;
      render();
    });
    const previewBoss = BOSSES.find(b => b.id === bossPreviewId) || BOSSES[0];
    mountScene3d(document.getElementById('boss-preview-3d'), api => api.mountBossPreview(
      document.getElementById('boss-preview-3d'), previewBoss
    ));
    app.querySelectorAll('[data-btrain]').forEach(b => b.onclick = () => {
      const [mid, req, mastery] = b.dataset.btrain.split('|');
      SFX.click(); startIsland(mid);
      toast(mastery === '1'
        ? `${tx('trainMasteryToastPre')}${req}${tx('trainMasteryToastSuf')}`
        : `${tx('trainToastPre')}${req}${tx('trainToastSuf')}`);
    });
    app.querySelectorAll('[data-bfight]').forEach(b => b.onclick = () => {
      const boss = BOSSES.find(x => x.id === +b.dataset.bfight);
      if (!boss) return;
      const readiness = getBossReadiness(boss);
      if (!readiness.canChallenge) {
        const message = !readiness.previousCleared
          ? tx('locked')
          : !readiness.prerequisitesMet ? tx('lockedPrereq')
            : `${tx('needPower')}${Math.max(0, boss.rec - getStats().power)}${tx('powerShort')}`;
        toast(message, true);
        return;
      }
      SFX.click(); startBossBattle(boss);
    });
  }

  function viewBossFight(app) {
    const r = bossRun;
    if (!r) return;
    if (r.over) {
      const b = r.boss;
      app.innerHTML = `
        <section class="card p-5 max-w-3xl mx-auto text-center">
          <div class="boss-arena-frame boss-result-frame mb-4" id="boss-result-arena-frame">
            <canvas class="boss-arena-canvas" id="boss-result-arena" aria-label="${state.lang === 'zh' ? '2.5D 魔王競技場' : '2.5D boss arena'}"></canvas>
          </div>
          <div class="ws-badge mb-2 ${r.win ? 'border-amber-400 bg-[#2b2110] text-amber-200' : 'border-rose-400 bg-[#4c0519] text-rose-100'}">${r.win ? 'VICTORY' : 'RETREAT'}</div>
          <h2 class="text-2xl font-black ${r.win ? 'text-amber-200' : 'text-rose-200'} mb-1">${r.win ? tx('winT') : tx('loseT')}</h2>
          <p class="text-xs sm:text-sm text-slate-200 mb-4">${r.win ? tx('winS') : tx('loseS')}</p>
          ${r.win ? `<div class="ws-badge px-5 py-2 border-amber-400 bg-[#2b2110] text-base font-black text-amber-200 mb-5">${r.rewardEarned ? `${tx('reward')}: +${b.rw} ★` : tx('repeatNoReward')}</div>` : ''}
          <div class="flex justify-center gap-3">
            <button id="bf-back" class="sky-btn px-5 py-2.5 text-sm font-bold">${tx('backBoss')}</button>
            ${!r.win ? `<button id="bf-retry" class="gold-btn px-5 py-2.5 text-sm font-black">${tx('refight')}</button>` : ''}
          </div>
        </section>`;
      document.getElementById('bf-back').onclick = () => { SFX.click(); bossRun = null; render(); };
      const retry = document.getElementById('bf-retry');
      if (retry) retry.onclick = () => { SFX.click(); startBossBattle(b); };
      mountBossArena(document.getElementById('boss-result-arena'), r);
      return;
    }

    const b = r.boss, q = r.q, svg = q.svgBi ? q.svgBi[state.lang] : '';
    const diagram = q.diagram ? renderGeometryDiagram(q.diagram, state.lang, 'base', q.scaffold?.visual) : '';
    const largeGeometry = ['m9', 'm12', 'm13'].includes(q.modId);
    const longOpts = hasLongOptions(q.opts);
    const m = MODS.find(x => x.id === q.modId) || MODS[0];
    const numAns = getNumAnswer(q), useKp = r.ans && r.ansRes ? r.ansRes.viaKp : Boolean(numAns && bossKp);
    const enraged = r.bHp <= r.bMax * 0.35;
    const remSec = Math.max(0, ((100 - r.chg) / 100) * (b.chgSec / (enraged ? 1.25 : 1)));
    const hpPercent = Math.round((r.pHp / r.pMax) * 100);
    const bossHpPercent = Math.round((r.bHp / r.bMax) * 100);
    const displayedPhp = Math.round(((r.prevPHp ?? r.pHp) / r.pMax) * 100);
    const displayedBhp = Math.round(((r.prevBhp ?? r.bHp) / r.bMax) * 100);

    app.innerHTML = `
      <div class="boss-combat-screen">
        <div id="boss-low-health" class="boss-low-health-vignette ${hpPercent < 30 ? 'is-visible' : ''}" aria-hidden="true"></div>
        <section class="boss-top-hud" aria-label="${state.lang === 'zh' ? '戰鬥狀態' : 'Battle status'}">
          <div class="boss-hud-unit">
            <div class="boss-hud-heading"><span>${state.lang === 'zh' ? '玩家 HP' : 'PLAYER HP'}</span><strong id="bf-php-txt">${r.pHp}/${r.pMax}</strong></div>
            <div id="bf-php-track" class="boss-hud-health" role="progressbar" aria-label="${state.lang === 'zh' ? '玩家生命值' : 'Player health'}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${hpPercent}">
              <span id="bf-php-buffer" class="boss-hud-health-buffer" style="width:${displayedPhp}%"></span>
              <span id="bf-php-bar" class="boss-hud-health-fill boss-hud-health-player ${hpPercent < 30 ? 'is-critical' : ''}" style="width:${displayedPhp}%"></span>
            </div>
          </div>
          <div class="boss-hud-charge">
            <div class="boss-hud-heading"><span id="bf-q-count">${state.lang === 'zh' ? `第 ${r.seen.size} 題` : `QUESTION ${r.seen.size}`}</span><strong><span id="bf-chg-label">${r.chg.toFixed(0)}%</span> · <span id="bf-chg-sec">${r.paused ? tx('pausedTag') : `${remSec.toFixed(1)}s`}</span></strong></div>
            <div id="bf-chg-track" class="boss-hud-charge-track ${r.chg >= 70 && !r.paused ? 'is-danger' : ''}" role="progressbar" aria-label="${tx('charge')}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${r.chg.toFixed(0)}">
              <span id="bf-chg-bar" class="boss-hud-charge-fill ${r.chg >= 70 && !r.paused ? 'is-danger' : ''}" style="width:${r.chg.toFixed(1)}%"></span>
            </div>
            <div class="boss-hud-charge-caption">${tx('charge')}</div>
          </div>
          <div class="boss-hud-unit boss-hud-unit-right">
            <div class="boss-hud-heading"><span>${state.lang === 'zh' ? '魔王 HP' : 'BOSS HP'}</span><strong id="bf-bhp-txt">${r.bHp}/${r.bMax}</strong></div>
            <div class="boss-hud-health" role="progressbar" aria-label="${state.lang === 'zh' ? '魔王生命值' : 'Boss health'}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round((r.bHp / r.bMax) * 100)}">
              <span class="boss-hud-health-buffer boss-hud-health-buffer-boss" style="width:${displayedBhp}%"></span>
              <span id="bf-bhp-bar" class="boss-hud-health-fill boss-hud-health-boss" style="width:${displayedBhp}%"></span>
            </div>
          </div>
        </section>
        <div class="boss-arena-frame" id="boss-arena-frame">
          <canvas id="boss-arena-canvas" class="boss-arena-canvas" aria-label="${state.lang === 'zh' ? '2.5D 俯視斜角競技場' : '2.5D isometric arena'}"></canvas>
        </div>
        <section class="battle-question-card boss-question-card">
          <div class="battle-question-heading">
          <span>${state.lang === 'zh' ? '挑戰題目' : 'CHALLENGE QUESTION'} <span class="battle-module-chip">${m.code}</span></span>
            <div class="boss-question-tools">
              <button id="bf-exit" class="sky-btn" aria-label="${tx('backBoss')}">↩ ${tx('backBoss')}</button>
              <button id="bf-ult" ${r.ult < 100 || r.ans ? 'disabled' : ''} class="${r.ult >= 100 ? 'gold-btn' : 'sky-btn'}" aria-label="${tx('ult')}">★ ${tx('ult')} (${r.ult}%)</button>
              <button id="bf-sp" class="sky-btn ${spOpen ? 'is-selected' : ''}">${tx('spBtn')}</button>
              ${numAns && !r.ans ? `<button id="bf-kp" class="sky-btn">${bossKp ? tx('mcMode') : tx('kpOn')}</button>` : ''}
            </div>
          </div>
          <div class="battle-question-content">
            <p class="battle-question-text">${bi(q.q)}</p>
            ${diagram ? `<div class="battle-question-visual ${largeGeometry ? 'p-1' : 'p-2'}">${diagram}</div>` : ''}
            ${svg ? `<div class="battle-question-visual p-2">${svg}</div>` : ''}
            ${r.hintUsed ? `<div class="battle-scaffold-hint" role="status"><strong>${tx('hintLabel')}</strong>${bi(getFirstStepHint(q))}</div>` : ''}
            ${useKp ? keypadHTML(numAns.includes('...'), r.ans, r.ans && r.ansRes ? r.ansRes.userDisp : bossKpVal) : `
              <div class="battle-answer-grid">
                ${q.opts.map((o, i) => {
                  const elim = r.elim.includes(i);
                  const correct = r.ans && r.ansRes && i === q.ansIdx;
                  const wrong = r.ans && r.ansRes && i === r.ansRes.chIdx && !r.ansRes.ok;
                  const dimmed = r.ans && !elim && !correct && !wrong;
                  const cls = `battle-answer${longOpts ? ' is-long-opt' : ''} ${elim ? 'is-eliminated' : ''} ${correct ? 'is-correct' : ''} ${wrong ? 'is-wrong' : ''} ${dimmed ? 'is-dimmed' : ''}`;
                  return `<button data-bo="${i}" ${elim || r.ans ? 'disabled' : ''} class="${cls}"><span class="battle-answer-letter">${'ABCD'[i]}</span><span class="battle-answer-copy">${bi(o)}</span>${correct ? '<span class="battle-answer-mark">✓</span>' : wrong ? '<span class="battle-answer-mark">✕</span>' : ''}</button>`;
                }).join('')}
                <button id="bf-hint" ${r.hintUsed ? 'disabled' : ''} class="boss-hint-skill ${r.ansRes && !r.ansRes.ok && !r.hintUsed ? 'is-encouraged' : ''}">${tx('hint')}</button>
              </div>`}
            ${useKp ? `<div class="boss-hint-row"><button id="bf-hint" ${r.hintUsed ? 'disabled' : ''} class="boss-hint-skill ${r.ansRes && !r.ansRes.ok && !r.hintUsed ? 'is-encouraged' : ''}">${tx('hint')}</button></div>` : ''}
            <div id="bf-fb" class="hidden p-3 mt-2.5 text-sm" role="status" aria-live="polite"></div>
            <div class="boss-question-footer"><button id="bf-nx" class="hidden gold-btn">${tx('next')}</button></div>
            ${spOpen ? `<div id="bf-sp-box" class="mt-3">${spHTML()}</div>` : ''}
          </div>
        </section>
      </div>`;

    if (spOpen) spInst = new Scratchpad(document.getElementById('bf-sp-box'), bi(q.q), svg);
    const arenaCanvas = document.getElementById('boss-arena-canvas');
    mountBossArena(arenaCanvas, r);
    void arenaCanvas.offsetWidth;
    requestAnimationFrame(() => {
      if (!arenaCanvas.isConnected) return;
      const playerBar = document.getElementById('bf-php-bar');
      const playerBuffer = document.getElementById('bf-php-buffer');
      const bossBar = document.getElementById('bf-bhp-bar');
      const bossBuffer = document.querySelector('.boss-hud-health-buffer-boss');
      if (playerBar) playerBar.style.width = `${hpPercent}%`;
      if (playerBuffer) playerBuffer.style.width = `${hpPercent}%`;
      if (bossBar) bossBar.style.width = `${bossHpPercent}%`;
      if (bossBuffer) bossBuffer.style.width = `${bossHpPercent}%`;
      r.prevPHp = r.pHp;
      r.prevBhp = r.bHp;
    });
    document.getElementById('bf-exit').onclick = () => { SFX.click(); stopTimer(); bossRun = null; render(); };
    document.getElementById('bf-sp').onclick = () => { SFX.click(); spOpen = !spOpen; render(); };
    const kpBtn = document.getElementById('bf-kp');
    if (kpBtn) kpBtn.onclick = () => { SFX.click(); bossKp = !bossKp; bossKpVal = ''; render(); };

    document.getElementById('bf-hint').onclick = () => {
      if (r.hintUsed) return;
      r.hintUsed = true; r.paused = true;
      const wrongIdxs = [0, 1, 2, 3].filter(i => i !== q.ansIdx);
      r.elim = shuf(wrongIdxs).slice(0, 2);
      SFX.click();
      toast(useKp ? tx('hintKpMsg') : tx('hintMsg'));
      render();
    };

    document.getElementById('bf-ult').onclick = () => {
      if (r.ult < 100 || r.ans) return;
      const s = getStats();
      const dmg = Math.round(s.tot.atk * 2.5);
      const heal = Math.round(r.pMax * 0.25);
      r.ult = 0; r.chg = 0;
      r.prevBhp = r.bHp;
      r.prevPHp = r.pHp;
      r.bHp = Math.max(0, r.bHp - dmg);
      r.pHp = Math.min(r.pMax, r.pHp + heal);
      SFX.ult();
      if (r.bHp <= 0) {
        r.over = true; r.win = true; stopTimer();
        r.rewardEarned = recordBossVictory(b);
        SFX.win(); if (r.rewardEarned) spawnStarShower(32); checkBadges(toast); save();
      }
      render();
      bossArena?.attackBoss(dmg, '#fde047', tx('ultPop'));
      if (heal > 0 && !r.over) spawnCombatFloat('boss-arena-frame', `+${heal} ❤️`, 'heal');
      updateBossLowHealth();
    };

    const fb = document.getElementById('bf-fb'), nx = document.getElementById('bf-nx');
    function renderBossFb(res) {
      if (res.ok) {
        fb.className = 'paper-fb-ok p-3 mt-2.5 text-xs sm:text-sm';
        fb.innerHTML = `<div class="font-black text-sm mb-1">✓ ${tx('right')} (-${res.dmg} HP)</div><div><strong>${tx('exp')}：</strong>${bi(q.exp)}</div>`;
      } else {
        const extra = res.viaKp ? `<div class="mb-1 font-bold text-rose-900">${tx('yourAns')}<strong>${escHtml(res.userDisp)}</strong> · ${tx('ansIs')}<strong>${escHtml(numAns)}</strong></div>` : '';
        fb.className = 'paper-fb-err p-3 mt-2.5 text-xs sm:text-sm';
        fb.innerHTML = `<div class="font-black text-sm mb-1">✕ ${tx('wrong')} (-${res.dmg} HP)</div>${extra}<div><strong>${tx('exp')}：</strong>${bi(q.exp)}</div>`;
      }
      fb.classList.remove('hidden'); nx.classList.remove('hidden');
    }

    if (r.ans && r.ansRes) renderBossFb(r.ansRes);

    function finishBossQ(ok, viaKp, userDisp = '', chIdx = -1) {
      r.ans = true; r.paused = true;
      let floatKind = 'damage';
      const m = MODS.find(x => x.id === q.modId) || MODS[0];
      state.totA++; state.st[m.id].t++;
      recordSubAttempt(q, ok);
      if (ok) {
        state.totC++; state.st[m.id].c++; state.streak++;
        state.bestStreak = Math.max(state.bestStreak || 0, state.streak);
        const s = getStats();
        const isCrit = Math.random() < 0.25;
        const dmg = Math.round(s.tot.atk * (viaKp ? 1.25 : 1) * (isCrit ? 1.5 : 1));
        r.prevBhp = r.bHp;
        r.bHp = Math.max(0, r.bHp - dmg);
        r.ult = Math.min(100, r.ult + 35);
        floatKind = isCrit ? 'critical' : 'damage';
        isCrit ? SFX.crit() : SFX.atk();
        if (r.bHp <= 0) {
          r.over = true; r.win = true; stopTimer();
          r.rewardEarned = recordBossVictory(b);
          SFX.win(); if (r.rewardEarned) spawnStarShower(32); checkBadges(toast); save(); render();
          bossArena?.attackBoss(dmg, isCrit ? '#fde047' : m.c, isCrit ? tx('crit') : viaKp ? tx('bossKpBoost') : '');
          return;
        }
        r.ansRes = { ok: true, viaKp, userDisp, chIdx, dmg };
      } else {
        state.streak = 0; recordMistake(q, chIdx >= 0 ? q.opts[chIdx] : userDisp);
        const s = getStats();
        const incomingDmg = b.atk * 0.75;
        const rawDmg = incomingDmg - s.tot.def * 0.4;
        const dmg = Math.max(6, Math.round(rawDmg));
        const blocked = Math.max(0, Math.round(incomingDmg - dmg));
        r.prevPHp = r.pHp;
        r.pHp = Math.max(0, r.pHp - dmg);
        SFX.bossHit();
        if (r.pHp <= 0) {
          r.over = true; r.win = false; stopTimer(); checkBadges(toast); save(); render();
          bossArena?.attackPlayer(dmg, blocked ? `🛡️ ${tx('shieldBlock')} ${blocked}` : '');
          return;
        }
        r.ansRes = { ok: false, viaKp, userDisp, chIdx, dmg, blocked };
      }
      checkBadges(toast); save(); render();
      if (r.ansRes?.ok) bossArena?.attackBoss(r.ansRes.dmg, floatKind === 'critical' ? '#fde047' : m.c, floatKind === 'critical' ? tx('crit') : r.ansRes.viaKp ? tx('bossKpBoost') : '');
      else if (r.ansRes) bossArena?.attackPlayer(r.ansRes.dmg, r.ansRes.blocked ? `🛡️ ${tx('shieldBlock')} ${r.ansRes.blocked}` : '');
      updateBossLowHealth();
    }

    if (useKp) {
      const disp = document.getElementById('kp-disp');
      const syncKp = () => { if (disp) disp.textContent = bossKpVal || '_'; };
      syncKp();
      bindKeypad(k => {
        if (r.ans) return;
        SFX.click(); bossKpVal = applyKpKey(bossKpVal, k, numAns.includes('...')); syncKp();
      }, () => {
        if (r.ans) return;
        const res = parseMathInput(bossKpVal, numAns);
        if (res.err) { SFX.wrong(); toast(tx(res.err), true); return; }
        finishBossQ(res.val === normMathStr(numAns), true, res.val);
      });
    } else {
      const btns = app.querySelectorAll('[data-bo]');
      btns.forEach(btn => btn.onclick = () => {
        if (r.ans) return;
        const ch = +btn.dataset.bo, ok = ch === q.ansIdx;
        btns.forEach(x => {
          const i = +x.dataset.bo; x.disabled = true;
          if (i === q.ansIdx || i === ch) {
            x.classList.add(i === q.ansIdx ? 'is-correct' : 'is-wrong');
            const mark = document.createElement('span');
            mark.className = 'battle-answer-mark';
            mark.textContent = i === q.ansIdx ? '✓' : '✕';
            x.appendChild(mark);
          } else {
            x.classList.add('is-dimmed');
          }
        });
        finishBossQ(ok, false, '', ch);
      });
    }

    nx.onclick = () => {
      SFX.click();
      scrollTopMobile();
      onSpNextQ();
      r.q = makeUniqueQ(pick(b.mods), r.seen);
      r.ans = false; r.ansRes = null; r.hintUsed = false; r.elim = []; r.paused = false;
      bossKpVal = '';
      render();
    };
  }

  /* -------------------------------------------------------------------------
   * TAB 6: REPORT CARD, HIGH-RES PNG EXPORT & CROSS-DEVICE SAVE
   * ------------------------------------------------------------------------- */
  function verifyCode() {
    const raw = `${state.stu.name}|${state.stu.cls}|${state.stu.no}|${state.totC}|${state.totA}|${state.bosses.length}|${state.stars}`;
    let h = 2166136261;
    for (let i = 0; i < raw.length; i++) { h ^= raw.charCodeAt(i); h = Math.imul(h, 16777619); }
    return `TWSPS-${(h >>> 0).toString(16).toUpperCase().padStart(8, '0').slice(0, 6)}`;
  }

  function buildSaveCode() {
    const compact = {
      v: 7,
      updatedAt: state.updatedAt || Date.now(),
      stars: state.stars, own: state.own, eq: state.eq, st: state.st,
      streak: state.streak, bestStreak: state.bestStreak, totC: state.totC, totA: state.totA,
      perfectRounds: state.perfectRounds, revCleared: state.revCleared,
      bosses: state.bosses, claimedQ: state.claimedQ, dailyCnt: state.dailyCnt,
      dailyDate: state.dailyDate, dailyCorrect: state.dailyCorrect, dailyClaimed: state.dailyClaimed,
      recentAttempts: state.recentAttempts,
      subErr: state.subErr, subStats: state.subStats, scaffoldStats: state.scaffoldStats,
      badges: state.badges, stu: state.stu,
      mistakes: state.mistakes.slice(0, 12).map(m => ({ ...m, svgBi: null }))
    };
    const jsonStr = JSON.stringify(compact);
    const bytes = new TextEncoder().encode(jsonStr);
    let bin = '';
    bytes.forEach(b => { bin += String.fromCharCode(b); });
    return `TWSPS-SAVE:${btoa(bin)}`;
  }

  function exportSaveCode() {
    try {
      const code = buildSaveCode();
      const svIn = document.getElementById('sv-in');
      if (svIn) { svIn.value = code; svIn.focus(); svIn.select(); }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(code).catch(() => {});
      }
      const ta = document.createElement('textarea'); ta.value = code; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); } catch {}
      document.body.removeChild(ta);
      SFX.buy(); toast(tx('saveOk'));
    } catch { SFX.wrong(); toast(tx('loadErr'), true); }
  }

  function exportSaveFile() {
    try {
      const code = buildSaveCode();
      const blob = new Blob([code], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `TWSPS_Math_Save_${state.stu.cls || '4A'}_${state.stu.no || '00'}.txt`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      SFX.buy(); toast(tx('fileOk'));
    } catch { SFX.wrong(); toast(tx('loadErr'), true); }
  }

  function importSaveCode(raw) {
    try {
      const s = String(raw || '').replace(/\s+/g, '');
      const idx = s.indexOf('TWSPS-SAVE:');
      if (idx === -1) throw new Error('bad');
      const bin = atob(s.slice(idx + 11));
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const parsed = JSON.parse(new TextDecoder().decode(bytes));
      if (!parsed || typeof parsed !== 'object' || !parsed.st) throw new Error('bad');
      const keepLang = state.lang, keepMute = state.mute;
      replaceState(parsed);
      state.lang = keepLang; state.mute = keepMute;
      save(); SFX.win(); spawnStarShower(24); toast(tx('loadOk')); render();
    } catch { SFX.wrong(); toast(tx('loadErr'), true); }
  }

  function viewReport(app) {
    const acc = state.totA ? Math.round((state.totC / state.totA) * 100) : 0;
    const str = [], foc = [];
    MODS.forEach(m => {
      const st = state.st[m.id] || { c: 0, t: 0 }, a = st.t ? Math.round((st.c / st.t) * 100) : null;
      if (a !== null && a >= 80 && st.t >= 3) str.push(`${m.code} ${bi(m.topic)} (${a}%)`);
      if (a === null || a < 70) foc.push(`${m.code} ${bi(m.topic)} (${a === null ? tx('unp') : `${a}%`})`);
    });
    const topErrs = getTopErrorSubTypes(3);

    const rows = MODS.map(m => {
      const st = state.st[m.id] || { c: 0, t: 0 }, a = st.t ? Math.round((st.c / st.t) * 100) : null;
      const bar = a === null ? 'bg-slate-600' : a >= 80 ? 'bg-emerald-400' : a >= 60 ? 'bg-amber-400' : 'bg-rose-400';
      return `<div class="surface-inset p-3">
        <div class="flex justify-between text-xs font-bold mb-1.5"><span style="color:${m.c}">${m.code} · ${bi(m.topic)}</span><span class="text-slate-100">${st.c}/${st.t} ${a !== null ? `(${a}%)` : `(${tx('unp')})`}</span></div>
        <div class="h-2.5 rounded-full bg-[#0b1222] border border-[#3d4e6b] overflow-hidden"><div class="h-full ${bar}" style="width:${a ?? 0}%"></div></div>
      </div>`;
    }).join('');

    const badgeCards = BADGES.map(b => {
      const has = state.badges.includes(b.id);
      return `<div class="p-3 rounded-[18px] border-[1.5px] text-center ${has ? 'bg-[#2b2110] border-amber-400' : 'bg-[#141d32] border-[#425475]'}">
        <div class="flex items-center justify-between gap-1 mb-1">
          <span class="text-xl" aria-hidden="true">${b.ic}</span>
          <span class="ws-badge text-[10px] ${has ? 'border-amber-400 bg-[#78350f] text-amber-100' : 'border-slate-500 bg-[#1e293b] text-slate-200'}">${has ? tx('badgeUnlocked') : tx('badgeLocked')}</span>
        </div>
        <div class="text-xs font-black ${has ? 'text-amber-200' : 'text-slate-100'}">${bi(b.n)}</div>
        <div class="text-[11px] text-slate-300 mt-0.5">${bi(b.d)}</div>
      </div>`;
    }).join('');

    app.innerHTML = `
      <section class="card p-4 sm:p-6">
        <div class="flex flex-wrap items-center justify-between gap-2 mb-1">
          <h2 class="text-xl sm:text-2xl font-black text-amber-200">${tx('repT')}</h2>
          <span class="ws-badge px-3 py-1 border-amber-400 bg-[#2b2110] text-xs font-black text-amber-200">${tx('rankLbl')}：${bi(getRank())}</span>
        </div>
        <p class="text-xs sm:text-sm text-slate-200 mt-1 mb-5">${tx('repS')}</p>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
          <div><label class="block text-xs font-bold text-slate-200 mb-1">${tx('name')}</label><input id="st-n" value="${escHtml(state.stu.name)}" placeholder="${tx('nameP')}" class="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl bg-[#111827] border-[1.5px] border-[#64748b] text-sm text-white"/></div>
          <div><label class="block text-xs font-bold text-slate-200 mb-1">${tx('cls')}</label><input id="st-c" value="${escHtml(state.stu.cls)}" placeholder="${tx('clsP')}" class="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl bg-[#111827] border-[1.5px] border-[#64748b] text-sm text-white"/></div>
          <div><label class="block text-xs font-bold text-slate-200 mb-1">${tx('no')}</label><input id="st-no" value="${escHtml(state.stu.no)}" placeholder="${tx('noP')}" class="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl bg-[#111827] border-[1.5px] border-[#64748b] text-sm text-white"/></div>
        </div>
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5 text-center">
          <div class="surface-inset p-3"><div class="text-xs text-slate-300 font-bold">${tx('ansd')}</div><div class="text-xl font-black text-white">${state.totC}/${state.totA}</div></div>
          <div class="surface-inset p-3"><div class="text-xs text-slate-300 font-bold">${tx('acc')}</div><div class="text-xl font-black text-emerald-300">${acc}%</div></div>
          <div class="surface-inset p-3"><div class="text-xs text-slate-300 font-bold">${tx('bClr')}</div><div class="text-xl font-black text-amber-300">${state.bosses.length}/10</div></div>
          <div class="surface-inset p-3"><div class="text-xs text-slate-300 font-bold">${tx('vCode')}</div><div id="v-code" class="text-sm sm:text-base font-black text-sky-300 mt-1">${verifyCode()}</div></div>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div class="p-4 rounded-[18px] bg-[#0b2920] border-[1.5px] border-[#34d399]"><h3 class="text-sm font-black text-emerald-200 mb-2">${tx('str')}</h3><p class="text-xs sm:text-sm text-emerald-50">${str.length ? str.join('、') : tx('noneYet')}</p></div>
          <div class="p-4 rounded-[18px] bg-[#2b2110] border-[1.5px] border-[#fbbf24]">
            <div class="flex flex-wrap items-center justify-between gap-2 mb-2">
              <h3 class="text-sm font-black text-amber-200">${tx('foc')}</h3>
              <button id="rep-weakest" class="gold-btn px-3 py-1.5 text-xs font-black">${tx('trainWeakest')}</button>
            </div>
            <p class="text-xs sm:text-sm text-amber-50">${foc.length ? foc.join('、') : tx('allStr')}</p>
          </div>
        </div>

        <div class="p-4 rounded-[18px] bg-[#361120] border-[1.5px] border-[#fb7185] mb-5">
          <h3 class="text-sm font-black text-rose-100 mb-2">${tx('topErrT')}</h3>
          ${topErrs.length ? `<div class="flex flex-wrap gap-2">${topErrs.map((e, idx) => `<span class="ws-badge px-3 py-1.5 border-rose-400 bg-[#4c0519] text-xs font-bold text-rose-50">#${idx + 1} ${bi(e.label)} <strong class="text-amber-300">(${e.count}${tx('errUnit')})</strong></span>`).join('')}</div>`
            : `<p class="text-xs text-rose-100">${tx('topErrNone')}</p>`}
        </div>

        <div class="mb-5">
          <div class="flex items-center justify-between mb-2">
            <h3 class="text-sm font-black text-amber-200">${tx('badgeWallT')}</h3>
            <span class="ws-badge text-xs font-bold text-slate-200">${state.badges.length} / ${BADGES.length}</span>
          </div>
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5">${badgeCards}</div>
        </div>

        <h3 class="text-sm font-black text-amber-200 mb-3">${tx('breakdown')}</h3>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">${rows}</div>
        <div class="flex flex-wrap gap-3 mb-6">
          <button id="r-png" class="gold-btn px-5 py-3 text-sm font-black">${tx('dlPng')}</button>
          <button id="r-cpy" class="sky-btn px-5 py-3 text-sm font-extrabold">${tx('copyTxt')}</button>
        </div>
        <div class="surface-inset p-4">
          <h3 class="text-sm font-black text-sky-200 mb-1">${tx('saveBoxT')}</h3>
          <p class="text-xs text-slate-200 mb-3">${tx('saveBoxD')}</p>
          <div class="flex flex-wrap gap-2 mb-2.5">
            <button id="sv-exp" class="sky-btn px-4 py-2 text-xs font-extrabold">${tx('saveCopy')}</button>
            <button id="sv-file-dl" class="sky-btn px-4 py-2 text-xs font-extrabold">${tx('saveFile')}</button>
            <button id="sv-file-ul" class="sky-btn px-4 py-2 text-xs font-extrabold">${tx('loadFile')}</button>
            <input id="sv-file-in" type="file" accept=".txt,text/plain" class="hidden"/>
          </div>
          <div class="flex flex-wrap gap-2">
            <input id="sv-in" placeholder="${tx('savePh')}" class="flex-1 min-w-[200px] min-h-[48px] px-3 py-2 rounded-xl bg-[#111827] border-[1.5px] border-[#64748b] text-xs text-white font-mono"/>
            <button id="sv-imp" class="gold-btn px-4 py-2 text-xs font-black">${tx('saveLoad')}</button>
          </div>
        </div>
      </section>`;

    const bind = (id, key) => { document.getElementById(id).oninput = e => { state.stu[key] = e.target.value.slice(0, 24); save(); document.getElementById('v-code').textContent = verifyCode(); }; };
    bind('st-n', 'name'); bind('st-c', 'cls'); bind('st-no', 'no');
    document.getElementById('rep-weakest').onclick = startWeakestTraining;
    document.getElementById('r-png').onclick = exportPNG;
    document.getElementById('r-cpy').onclick = copyReport;
    document.getElementById('sv-exp').onclick = exportSaveCode;
    document.getElementById('sv-file-dl').onclick = exportSaveFile;
    const fIn = document.getElementById('sv-file-in');
    document.getElementById('sv-file-ul').onclick = () => { SFX.click(); fIn.click(); };
    fIn.onchange = e => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = ev => importSaveCode(ev.target?.result || '');
      reader.onerror = () => { SFX.wrong(); toast(tx('loadErr'), true); };
      reader.readAsText(file);
      fIn.value = '';
    };
    document.getElementById('sv-imp').onclick = () => importSaveCode(document.getElementById('sv-in').value);
  }

  /* =========================================================================
   * 11. LOGIN GATE, HEADER CONTROLS, PHYSICAL KEYBOARD & BOOTSTRAP
   * ========================================================================= */
  const gateEl = document.getElementById('login-gate');
  const shellEl = document.getElementById('game-shell');
  const gateForm = document.getElementById('gate-student-form');
  const gateAcIn = document.getElementById('gate-ac');
  const gatePwIn = document.getElementById('gate-pw');
  const gatePwToggle = document.getElementById('gate-pw-toggle');
  const gateErrEl = document.getElementById('gate-err');
  const gateStuBtn = document.getElementById('gate-stu-btn');
  const gateGuestBtn = document.getElementById('gate-guest-btn');
  const gateLangBtn = document.getElementById('gate-lang-btn');

  function setGateError(msg = '') {
    if (!gateErrEl) return;
    if (!msg) {
      gateErrEl.textContent = '';
      gateErrEl.classList.add('hidden');
      return;
    }
    gateErrEl.textContent = msg;
    gateErrEl.classList.remove('hidden');
  }

  function renderLoginGate() {
    if (!gateEl) return;
    document.documentElement.lang = state.lang === 'zh' ? 'zh-HK' : 'en';
    const setText = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    setText('gate-school-tag', tx('schoolFull'));
    setText('gate-grade-pill', tx('gateGradePill'));
    setText('gate-lang-btn', tx('lang'));
    setText('gate-title', tx('gateTitle'));
    setText('gate-subtitle', tx('gateSubtitle'));
    setText('gate-desc', tx('gateDesc'));
    setText('gate-guest-badge', tx('gateGuestBadge'));
    setText('gate-guest-title', tx('gateGuestTitle'));
    setText('gate-guest-desc', tx('gateGuestDesc'));
    setText('gate-guest-btn', tx('gateGuestBtn'));
    setText('gate-stu-badge', tx('gateStuBadge'));
    setText('gate-stu-title', tx('gateStuTitle'));
    setText('gate-stu-desc', tx('gateStuDesc'));
    setText('gate-ac-lbl', tx('gateAcLbl'));
    setText('gate-pw-lbl', tx('gatePwLbl'));
    if (gateAcIn) gateAcIn.placeholder = tx('gateAcPh');
    if (gatePwIn) gatePwIn.placeholder = tx('gatePwPh');
    if (gatePwToggle && gatePwIn) {
      gatePwToggle.textContent = gatePwIn.type === 'text' ? tx('gatePwHide') : tx('gatePwShow');
    }
    if (gateStuBtn && !gateStuBtn.disabled) gateStuBtn.textContent = tx('gateStuBtn');
    setText('gate-stu-foot', tx('gateStuFoot'));
    setText('gate-preview-tag', tx('gatePreviewTag'));
    setText('gate-feat-1-t', tx('gateFeat1T'));
    setText('gate-feat-1-d', tx('gateFeat1D'));
    setText('gate-feat-2-t', tx('gateFeat2T'));
    setText('gate-feat-2-d', tx('gateFeat2D'));
    setText('gate-feat-3-t', tx('gateFeat3T'));
    setText('gate-feat-3-d', tx('gateFeat3D'));
    setText('gate-footer-motto', tx('gateFooterMotto'));
  }

  function syncAuthVisibility() {
    authSession = getAuthSession();
    const authed = Boolean(authSession);
    gateEl?.classList.toggle('hidden', authed);
    shellEl?.classList.toggle('hidden', !authed);
    if (!authed) {
      killSp();
      disposeScene3d();
      disposeBossArena();
      disposePracticeArena();
      disposeOverworld();
      stopTimer();
      clearScaffoldTimer(pScaffold);
      renderLoginGate();
    }
    return authed;
  }

  if (gateLangBtn) {
    gateLangBtn.onclick = () => {
      state.lang = state.lang === 'zh' ? 'en' : 'zh';
      SFX.click();
      setGateError('');
      renderLoginGate();
      window.dispatchEvent(new Event('twsps:language-changed'));
    };
  }

  if (gatePwToggle && gatePwIn) {
    gatePwToggle.onclick = () => {
      const nextShow = gatePwIn.type === 'password';
      gatePwIn.type = nextShow ? 'text' : 'password';
      gatePwToggle.textContent = nextShow ? tx('gatePwHide') : tx('gatePwShow');
      gatePwIn.focus();
    };
  }

  if (gateGuestBtn) {
    gateGuestBtn.onclick = () => {
      SFX.click();
      setGateError('');
      resetRoute();
      tab = 'map';
      authSession = loginAsGuest();
      syncAuthVisibility();
      if (!applyUrlParams()) render();
    };
  }

  if (gateForm) {
    gateForm.onsubmit = async e => {
      e.preventDefault();
      const ac = (gateAcIn?.value || '').trim();
      const pw = gatePwIn?.value || '';
      if (!ac || !pw.trim()) {
        SFX.wrong();
        setGateError(tx('gateErrEmpty'));
        (ac ? gatePwIn : gateAcIn)?.focus();
        return;
      }
      setGateError('');
      if (gateStuBtn) {
        gateStuBtn.disabled = true;
        gateStuBtn.textContent = tx('gateChecking');
      }
      try {
        const res = await loginAsStudent(ac, pw);
        if (!res.ok) {
          SFX.wrong();
          setGateError(tx('gateErrBad'));
          if (gateStuBtn) {
            gateStuBtn.disabled = false;
            gateStuBtn.textContent = tx('gateStuBtn');
          }
          gatePwIn?.focus();
          gatePwIn?.select();
          return;
        }
        SFX.click();
        if (gatePwIn) {
          gatePwIn.value = '';
          gatePwIn.type = 'password';
        }
        if (gateStuBtn) {
          gateStuBtn.disabled = false;
          gateStuBtn.textContent = tx('gateStuBtn');
        }
        resetRoute();
        tab = 'map';
        authSession = res.session;
        syncAuthVisibility();
        if (!applyUrlParams()) render();
        const stuName = state.lang === 'zh' ? (res.session.zh || res.session.en) : (res.session.en || res.session.zh);
        toast(`${tx('gateWelcomeToast')}${stuName}`);
      } catch {
        SFX.wrong();
        setGateError(tx('gateErrBad'));
        if (gateStuBtn) {
          gateStuBtn.disabled = false;
          gateStuBtn.textContent = tx('gateStuBtn');
        }
      }
    };
  }

  const logoutBtn = document.getElementById('btn-logout');
  if (logoutBtn) {
    logoutBtn.onclick = () => {
      SFX.click();
      resetRoute();
      tab = 'map';
      logoutAuth();
      authSession = null;
      if (gatePwIn) {
        gatePwIn.value = '';
        gatePwIn.type = 'password';
      }
      setGateError('');
      syncAuthVisibility();
    };
  }

  document.getElementById('hud-avatar').onclick = () => { SFX.click(); tab = 'shop'; render(); };
  document.getElementById('btn-mute').onclick = () => { state.mute = !state.mute; save(); updateHUD(); toast(state.mute ? tx('sndOff') : tx('sndOn')); };
  document.getElementById('btn-lang').onclick = () => {
    state.lang = state.lang === 'zh' ? 'en' : 'zh';
    SFX.click();
    save();
    render();
    window.dispatchEvent(new Event('twsps:language-changed'));
  };

  const rModal = document.getElementById('reset-modal');
  document.getElementById('btn-reset').onclick = () => {
    SFX.click();
    document.getElementById('rm-title').textContent = tx('rTitle');
    document.getElementById('rm-desc').textContent = tx('rDesc');
    document.getElementById('rm-cancel').textContent = tx('cancel');
    document.getElementById('rm-ok').textContent = tx('ok');
    rModal.classList.remove('hidden'); rModal.classList.add('flex');
  };
  document.getElementById('rm-cancel').onclick = () => { SFX.click(); rModal.classList.add('hidden'); rModal.classList.remove('flex'); };
  document.getElementById('rm-ok').onclick = () => {
    const keepLang = state.lang, keepMute = state.mute;
    replaceState(freshState()); state.lang = keepLang; state.mute = keepMute;
    if (authSession?.mode === 'student') {
      state.stu = { name: authSession.zh || authSession.en, cls: authSession.cls, no: authSession.no };
    }
    resetRoute();
    try { localStorage.setItem(getActiveStoreKey(), JSON.stringify(state)); } catch {}
    window.dispatchEvent(new Event('twsps:local-reset'));
    rModal.classList.add('hidden'); rModal.classList.remove('flex');
    SFX.wrong(); toast(tx('rDone')); render();
  };

  window.addEventListener('keydown', e => {
    if (!getAuthSession()) return;
    const rOpen = rModal && !rModal.classList.contains('hidden');
    const olModal = document.getElementById('twsps-ol-modal');
    const olOpen = olModal && !olModal.classList.contains('hidden');

    if (e.key === 'Escape') {
      if (rOpen) {
        e.preventDefault();
        SFX.click();
        rModal.classList.add('hidden');
        rModal.classList.remove('flex');
        return;
      }
      if (olOpen) {
        e.preventDefault();
        SFX.click();
        olModal.classList.add('hidden');
        olModal.classList.remove('flex');
        return;
      }
    }

    if (rOpen || olOpen) return;

    const tag = document.activeElement && document.activeElement.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    if (e.key === 'Enter' || e.key === ' ') {
      const nextBtn = ['p-next', 'rv-nx', 'bf-nx']
        .map(id => document.getElementById(id))
        .find(el => el && !el.classList.contains('hidden'));
      if (nextBtn) {
        e.preventDefault();
        nextBtn.click();
        return;
      }
    }

    const okBtn = document.getElementById('kp-ok');
    if (okBtn) {
      let k = null;
      if (/^[0-9]$/.test(e.key)) k = e.key;
      else if (e.key === 'Backspace') k = '⌫';
      else if (e.key === 'Delete' || e.key === 'Escape') k = 'C';
      else if (e.key === '.' || e.key === 'r' || e.key === 'R') k = 'REM';
      else if (e.key === 'Enter') { e.preventDefault(); okBtn.click(); return; }
      if (k) {
        const btn = document.querySelector(`[data-kp="${k}"]`);
        if (btn) { e.preventDefault(); btn.click(); }
      }
      return;
    }

    const mcIdx = { '1': 0, '2': 1, '3': 2, '4': 3, a: 0, b: 1, c: 2, d: 3 }[e.key.toLowerCase()];
    if (mcIdx !== undefined) {
      const choiceBtn = document.querySelector(`[data-o="${mcIdx}"], [data-ro="${mcIdx}"], [data-bo="${mcIdx}"]`);
      if (choiceBtn && !choiceBtn.disabled) {
        e.preventDefault();
        choiceBtn.click();
      }
    }
  });

  function applyUrlParams() {
    try {
      const params = new URLSearchParams(window.location.search);
      const rawMod = (params.get('mod') || '').toLowerCase().trim();
      const rawTab = (params.get('tab') || '').toLowerCase().trim();
      if (rawMod) {
        const aliasMap = { '4bm1': 'm10', '4n7': 'm10', '4n8': 'm11' };
        const mapAlias = aliasMap[rawMod] || rawMod;
        const found = MODS.find(m => m.id === mapAlias || m.code.toLowerCase().replace(/\s+/g, '') === rawMod);
        if (found) {
          startIsland(found.id);
          toast(`${tx('urlModToast')}${found.code} ${bi(found.topic)}`);
          return true;
        }
      }
      if (rawTab && ['map', 'mistakes', 'quests', 'shop', 'boss', 'report'].includes(rawTab)) {
        tab = rawTab;
      }
    } catch {}
    return false;
  }
  window.addEventListener('twsps:cloud-state-loaded', event => {
    if (!getAuthSession()) return;
    if (!event.detail?.preserveRoute) resetRoute();
    render();
  });
  window.addEventListener('twsps:local-reset', () => {
    if (!getAuthSession()) return;
    resetRoute();
    render();
  });
  syncAuthVisibility();
  window.addEventListener('load', () => {
    if (syncAuthVisibility()) {
      if (!applyUrlParams()) render();
    }
  });

}
