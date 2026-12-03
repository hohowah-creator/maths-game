import { renderGeometryDiagram, renderScaffoldSVG } from './svg-assets.js';

const escapeHtml = value => String(value ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

export function createScaffoldSession() {
  return { level: 0, wrongAttempts: 0, stepIndex: 0, timer: null, stepFeedback: '' };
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
  return session.level;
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
      ? `<mark class="rounded bg-amber-300/25 px-0.5 text-amber-200">${escapeHtml(part)}</mark>`
      : escapeHtml(part);
  }).join('');
}

function normalizeAnswer(value) {
  return String(value ?? '').trim().replace(/\s+/g, '').replace(/，/g, ',').replace(/／/g, '/').toLowerCase();
}

export function submitScaffoldStep(session, q, value) {
  const steps = q?.scaffold?.subSteps || [];
  const current = steps[session.stepIndex];
  if (!current) return { correct: false, complete: session.stepIndex >= steps.length };
  const accepted = [current.answer, ...(Array.isArray(current.acceptedAnswers) ? current.acceptedAnswers : [])]
    .filter(answer => answer !== undefined && answer !== null)
    .map(normalizeAnswer);
  const correct = accepted.includes(normalizeAnswer(value));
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
  const largeGeometry = ['m12', 'm13', 'm14'].includes(q?.modId);
  const steps = q?.scaffold?.subSteps || [];
  const activeStep = steps[session.stepIndex];
  let content = `<p class="text-xs text-slate-400">${tx('scaffoldWait')}</p>`;
  if (level >= 1) {
    content = `<div class="space-y-2"><h3 class="font-black text-amber-200">${tx('scaffoldTier1')}</h3><p class="text-sm text-amber-100">${escapeHtml(bi(q.scaffold.step1Hint))}</p></div>`;
  }
  if (level >= 2) {
    const isGeometry = ['m5', 'm12', 'm13', 'm14'].includes(q?.modId) && q?.diagram;
    const visual = isGeometry
      ? renderGeometryDiagram(q.diagram, lang, 'scaffold', q.scaffold?.visual)
      : renderScaffoldSVG(q?.scaffold?.visual, lang);
    const skeleton = q?.scaffold?.visual?.expression;
    content += `<div class="mt-3 space-y-2"><h3 class="font-black text-sky-200">${tx('scaffoldTier2')}</h3>${visual ? `<div class="rounded-xl bg-slate-950/60 ${largeGeometry ? 'p-1' : 'p-2'}">${visual}</div>` : ''}${!visual && skeleton ? `<p class="font-mono text-lg text-sky-100">${escapeHtml(skeleton)}</p>` : ''}</div>`;
  }
  if (level >= 3) {
    const priorSteps = steps.slice(0, session.stepIndex).map(item =>
      `<li class="text-emerald-200">✓ ${escapeHtml(bi(item.prompt, lang))} <strong>${escapeHtml(item.answer)}</strong></li>`
    ).join('');
    const stepContent = activeStep
      ? `<p class="mb-2 text-sm text-violet-100">${escapeHtml(bi(activeStep.prompt, lang))}</p>
        <form data-scaffold-form class="flex flex-wrap gap-2">
          <label class="sr-only" for="scaffold-answer">${tx('scaffoldStepPrompt')}</label>
          <input id="scaffold-answer" data-scaffold-input autocomplete="off" inputmode="decimal" class="min-w-0 flex-1 rounded-xl border border-violet-300/50 bg-slate-950 px-3 py-2 text-white" placeholder="${tx('scaffoldStepPrompt')}" required>
          <button class="rounded-xl bg-violet-500 px-4 py-2 font-bold text-white" type="submit">${tx('scaffoldNext')}</button>
        </form>
        ${session.stepFeedback ? `<p class="mt-2 text-xs text-rose-200">${tx('scaffoldStepWrong')}</p>` : ''}`
      : `<p class="text-sm font-bold text-emerald-200">${tx('scaffoldStepsDone')}</p>`;
    content += `<div class="mt-3 space-y-2"><h3 class="font-black text-violet-200">${tx('scaffoldTier3')}</h3>${priorSteps ? `<ol class="space-y-1 text-xs">${priorSteps}</ol>` : ''}${stepContent}</div>`;
  }
  const tierLabels = [tx('scaffoldTier1'), tx('scaffoldTier2'), tx('scaffoldTier3')];
  const nextLevel = Math.min(3, level + 1);
  const unlockButton = hideUnlockButton ? '' : `<button type="button" data-scaffold-unlock ${level >= 3 ? 'disabled' : ''} class="sky-btn rounded-xl px-3 py-1.5 text-xs font-extrabold text-amber-200 disabled:opacity-50">${tx('scaffoldBtn')}${level ? ` · ${tierLabels[nextLevel - 1]}` : ''}</button>`;
  return `<section class="mb-4 rounded-2xl border border-amber-300/35 bg-slate-900/75 p-4" aria-live="polite">
    <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
      <strong class="text-amber-200">${tx('scaffoldTitle')} · ${level}/3</strong>
      ${unlockButton}
    </div>${session.wrongMessage ? `<p class="mb-3 text-sm font-bold text-rose-200">${escapeHtml(session.wrongMessage)}</p>` : ''}${content}
  </section>`;
}
