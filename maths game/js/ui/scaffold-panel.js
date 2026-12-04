import { renderBarChart, renderGeometryDiagram, renderQuadrilateralFacts, renderScaffoldSVG, renderShapeSplitScaffold } from './svg-assets.js';

const escapeHtml = value => String(value ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

export function createScaffoldSession() {
  return { level: 0, activeViewTier: 0, wrongAttempts: 0, stepIndex: 0, timer: null, stepFeedback: '' };
}

export function startScaffoldTimer(session, onIdle) {
  clearScaffoldTimer(session);
  session.timer = setTimeout(() => {
    session.timer = null;
    if (session.level === 0) onIdle();
  }, 15000);
}

export function clearScaffoldTimer(session) {
  if (session?.timer) clearTimeout(session.timer);
  if (session) session.timer = null;
}

export function advanceScaffold(session, targetLevel = session.level + 1) {
  clearScaffoldTimer(session);
  session.level = Math.max(session.level, Math.min(3, targetLevel));
  session.activeViewTier = session.level;
  return session.level;
}

export function setScaffoldViewTier(session, tier) {
  if (!session || session.level < 1) return 0;
  const clamped = Math.max(1, Math.min(session.level, Number(tier) || session.level));
  session.activeViewTier = clamped;
  return clamped;
}

export function hasInteractiveSubSteps(q) {
  const steps = q?.scaffold?.subSteps;
  if (!Array.isArray(steps) || !steps.length) return false;
  if (steps.length === 1 && steps[0]?.isFallback) return false;
  return true;
}

export function hasTier2DiagramOverlay(q) {
  const visualType = q?.scaffold?.visual?.type;
  return Boolean(
    (['m5', 'm12', 'm13'].includes(q?.modId) && q?.diagram)
    || (q?.modId === 'm4' && visualType === 'shape-split')
    || (q?.modId === 'm3' && visualType === 'quadrilateral-analysis')
    || (q?.modId === 'm9' && visualType === 'bar-chart-overlay')
  );
}

function getKeywords(q, lang) {
  return (Array.isArray(q?.keywords) ? q.keywords : [])
    .map(keyword => typeof keyword === 'string' ? keyword : keyword?.[lang])
    .filter(Boolean)
    .sort((a, b) => b.length - a.length);
}

export function highlightQuestion(q, lang, level) {
  const text = String(q?.q?.[lang] ?? q?.q?.zh ?? '');
  if (level < 1) return escapeHtml(text);
  const keywords = getKeywords(q, lang);
  if (!keywords.length) return escapeHtml(text);
  const pattern = new RegExp(`(${keywords.map(value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi');
  return text.split(pattern).map(part => {
    const matched = keywords.some(keyword => keyword.toLocaleLowerCase() === part.toLocaleLowerCase());
    return matched
      ? `<mark class="scaffold-mark">${escapeHtml(part)}</mark>`
      : escapeHtml(part);
  }).join('');
}

function normalizeAnswer(value) {
  return String(value ?? '').trim().replace(/\s+/g, '').replace(/[，、]/g, ',').replace(/／/g, '/').toLowerCase();
}

function normalizeListAnswer(value) {
  const tokens = String(value ?? '').trim().split(/[\s,，、]+/).filter(Boolean).map(t => t.toLowerCase());
  if (tokens.length < 2) return null;
  if (tokens.every(t => /^\d+(?:\.\d+)?$/.test(t))) {
    return [...new Set(tokens)].sort((a, b) => Number(a) - Number(b)).join(',');
  }
  return tokens.join(',');
}

export function submitScaffoldStep(session, q, value) {
  const steps = q?.scaffold?.subSteps || [];
  const current = steps[session.stepIndex];
  if (!current) return { correct: false, complete: session.stepIndex >= steps.length };
  const rawAccepted = [current.answer, ...(Array.isArray(current.acceptedAnswers) ? current.acceptedAnswers : [])]
    .filter(answer => answer !== undefined && answer !== null);
  const normInput = normalizeAnswer(value);
  const normListInput = normalizeListAnswer(value);
  const correct = rawAccepted.some(answer => {
    if (normalizeAnswer(answer) === normInput) return true;
    const expectedList = normalizeListAnswer(answer);
    return Boolean(expectedList && normListInput && expectedList === normListInput);
  });
  if (correct) {
    session.stepIndex++;
    session.stepFeedback = '';
  } else {
    session.stepFeedback = 'wrong';
  }
  return { correct, complete: session.stepIndex >= steps.length };
}

export function renderScaffoldPanel(q, session, lang, tx, bi, { hideUnlockButton = false } = {}) {
  const level = session.level;
  const viewTier = level >= 1 ? Math.max(1, Math.min(level, session.activeViewTier || level)) : 0;
  const largeGeometry = ['m9', 'm12', 'm13'].includes(q?.modId);
  const text = value => {
    if (typeof value === 'string') return value;
    if (value && typeof value === 'object') return String(value[lang] ?? value.zh ?? value.en ?? '');
    return '';
  };
  const scaffold = q?.scaffold && typeof q.scaffold === 'object' ? q.scaffold : {};
  const answer = q?.numAns ?? q?.opts?.[q?.ansIdx]?.v ?? q?.opts?.[q?.ansIdx]?.zh ?? q?.answer ?? '';
  const interactiveSteps = hasInteractiveSubSteps(q);
  const steps = Array.isArray(scaffold.subSteps) && scaffold.subSteps.length
    ? scaffold.subSteps
    : [{
        prompt: { zh: '完成這道題目，答案是多少？', en: 'Solve the question. What is the answer?' },
        answer: String(answer),
        isFallback: true
      }];
  const activeStep = steps[session.stepIndex];
  let content = `<p class="scaffold-wait-copy">${tx('scaffoldWait')}</p>`;
  if (viewTier === 1) {
    const hint = text(scaffold.step1Hint) || (lang === 'en'
      ? 'Identify the numbers and key words, then decide what to do first.'
      : '先圈出題目中的數字和關鍵字，想一想應先做哪一步。');
    content = `<div class="space-y-1"><h3 class="scaffold-tier-heading">${tx('scaffoldTier1')}</h3><p class="scaffold-tier-copy">${escapeHtml(hint)}</p></div>`;
  } else if (viewTier === 2) {
    const isGeometry = ['m5', 'm12', 'm13'].includes(q?.modId) && q?.diagram;
    const isShapeSplit = q?.modId === 'm4' && scaffold.visual?.type === 'shape-split';
    const isQuadrilateral = q?.modId === 'm3' && scaffold.visual?.type === 'quadrilateral-analysis';
    const isQuadrilateralFacts = q?.modId === 'm3' && scaffold.visual?.type === 'quadrilateral-facts';
    const isBarChart = q?.modId === 'm9' && scaffold.visual?.type === 'bar-chart-overlay';
    const hasFigureCaption = isShapeSplit || isQuadrilateral || isBarChart;
    const visual = isGeometry
      ? renderGeometryDiagram(q.diagram, lang, 'scaffold', scaffold.visual)
      : isShapeSplit || isQuadrilateral
        ? renderShapeSplitScaffold(q, scaffold.visual, lang)
        : isQuadrilateralFacts
          ? renderQuadrilateralFacts(scaffold.visual, lang)
          : isBarChart
            ? renderBarChart(scaffold.visual.chart, 'scaffold', lang, scaffold.visual)
      : renderScaffoldSVG(scaffold.visual, lang);
    const skeleton = scaffold.visual?.expression;
    const fallback = lang === 'en'
      ? 'Break the problem into smaller numbers or steps, then check the operation.'
      : '先把題目拆成較小的數字或步驟，再確認要用的運算。';
    content = `<div class="space-y-1.5"><h3 class="scaffold-tier-heading">${tx('scaffoldTier2')}</h3>${visual ? `<div class="scaffold-visual-box ${largeGeometry ? 'p-1' : 'p-2'}">${visual}</div>` : ''}${hasFigureCaption ? `<p class="scaffold-visual-caption">${escapeHtml(text(scaffold.visual.caption))}</p>` : ''}${!visual && skeleton ? `<p class="scaffold-equation-box">${escapeHtml(skeleton)}</p>` : ''}${!visual && !skeleton ? `<p class="scaffold-tier-copy">${escapeHtml(fallback)}</p>` : ''}</div>`;
  } else if (viewTier === 3) {
    if (!interactiveSteps) {
      content = `<div class="space-y-1.5"><h3 class="scaffold-tier-heading">${tx('scaffoldTier3')}</h3><p class="text-sm font-extrabold text-emerald-800">${tx('scaffoldFallbackTip')}</p></div>`;
    } else {
      const priorSteps = steps.slice(0, session.stepIndex).map(item =>
        `<li>✓ ${escapeHtml(text(item.prompt) || text(item.prompt?.[lang]))} <strong>${escapeHtml(item.answer)}</strong></li>`
      ).join('');
      const expectedAns = String(activeStep?.answer ?? '').trim();
      const inputMode = /^\d+(?:\.\d+)?$/.test(expectedAns) ? 'decimal' : 'text';
      const stepContent = activeStep
        ? `<p class="mb-2 scaffold-tier-copy">${escapeHtml(text(activeStep.prompt) || (lang === 'en' ? 'Enter the answer for this step.' : '請輸入這一步的答案。'))}</p>
          <form data-scaffold-form class="flex flex-wrap gap-2">
            <label class="sr-only" for="scaffold-answer">${tx('scaffoldStepPrompt')}</label>
            <input id="scaffold-answer" data-scaffold-input autocomplete="off" inputmode="${inputMode}" class="scaffold-input" placeholder="${tx('scaffoldStepPrompt')}" required>
            <button class="scaffold-submit" type="submit">${tx('scaffoldNext')}</button>
          </form>
          ${session.stepFeedback ? `<p class="mt-2 text-xs font-bold text-rose-800">${tx('scaffoldStepWrong')}</p>` : ''}`
        : `<p class="text-sm font-extrabold text-emerald-800">${tx('scaffoldStepsDone')}</p>`;
      content = `<div class="space-y-1.5"><h3 class="scaffold-tier-heading">${tx('scaffoldTier3')}</h3>${priorSteps ? `<ol class="scaffold-step-done-list space-y-1">${priorSteps}</ol>` : ''}${stepContent}</div>`;
    }
  }
  const tierLabels = [tx('scaffoldTier1'), tx('scaffoldTier2'), tx('scaffoldTier3')];
  const tabLabels = [tx('scaffoldTab1'), tx('scaffoldTab2'), tx('scaffoldTab3')];
  const tierTabs = level >= 1 ? `<div class="scaffold-tier-tabs" role="tablist" aria-label="${tx('scaffoldTitle')}">
    ${[1, 2, 3].map(t => {
      const unlocked = t <= level;
      const active = t === viewTier;
      return `<button type="button" role="tab" aria-selected="${active}" data-scaffold-tab="${t}" ${unlocked ? '' : 'disabled'} class="scaffold-tab-btn ${active ? 'is-active' : ''}">${tabLabels[t - 1]}</button>`;
    }).join('')}
  </div>` : '';
  const nextLevel = Math.min(3, level + 1);
  const unlockButton = hideUnlockButton ? '' : `<button type="button" data-scaffold-unlock ${level >= 3 ? 'disabled' : ''} class="sky-btn px-3 py-1.5 text-xs font-extrabold">${tx('scaffoldBtn')}${level ? ` · ${tierLabels[nextLevel - 1]}` : ''}</button>`;
  return `<section class="scaffold-panel" aria-live="polite">
    <div class="scaffold-panel-head">
      <strong class="scaffold-panel-title">${tx('scaffoldTitle')} · ${level}/3</strong>
      ${tierTabs}
      ${unlockButton}
    </div>${session.wrongMessage ? `<p class="scaffold-wrong-banner">${escapeHtml(session.wrongMessage)}</p>` : ''}${content}
  </section>`;
}
