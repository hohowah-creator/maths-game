import { MODS } from "../config/constants.js";
import { inferSubType } from "../math/generators.js";

export const TEACHER_PIN_SHA256 = "158a323a7ba44870f23d96f1516dd70aa48e9a72db4ebb026b0a89e212a208ab";

const count = value => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.max(0, parsed) : 0;
};

export function normalizeClass(value) {
  const cls = String(value ?? "").trim().toUpperCase();
  return cls || "未分班";
}

export function formatAccuracy(correct, total) {
  const questions = count(total);
  if (questions === 0) return "—";
  return `${Math.round(count(correct) / questions * 100)}%`;
}

export function normalizeScaffoldStats(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const source = raw.scaffoldLevels && typeof raw.scaffoldLevels === "object" && !Array.isArray(raw.scaffoldLevels)
    ? raw.scaffoldLevels
    : raw;
  const hasLevels = [0, 1, 2, 3].some(level =>
    Object.hasOwn(source, `l${level}`) || Object.hasOwn(source, level)
  );
  const readCorrect = key => raw[key] === null || raw[key] === undefined
    ? null
    : count(raw[key]);
  return {
    independentCorrect: readCorrect("independentCorrect"),
    assistedCorrect: readCorrect("assistedCorrect"),
    independentAttemptsKnown: raw.independentAttemptsKnown === null || raw.independentAttemptsKnown === undefined
      ? null
      : count(raw.independentAttemptsKnown),
    assistedAttemptsKnown: raw.assistedAttemptsKnown === null || raw.assistedAttemptsKnown === undefined
      ? null
      : count(raw.assistedAttemptsKnown),
    scaffoldLevels: hasLevels
      ? Object.fromEntries([0, 1, 2, 3].map(level => [
          `l${level}`,
          count(source[`l${level}`] ?? source[level])
        ]))
      : null
  };
}

export function getScaffoldMetrics(stats) {
  const levels = stats?.scaffoldLevels;
  if (!levels) {
    return {
      independentCorrectRate: null,
      scaffoldUsageRate: null,
      independentCorrect: stats?.independentCorrect ?? null,
      assistedCorrect: stats?.assistedCorrect ?? null,
      assistedAttemptsKnown: stats?.assistedAttemptsKnown ?? null,
      independentAttempts: 0,
      scaffoldAttempts: 0,
      scaffoldUsed: 0,
      levels: null
    };
  }
  const normalizedLevels = Object.fromEntries([0, 1, 2, 3].map(level => [
    `l${level}`,
    count(levels[`l${level}`])
  ]));
  const scaffoldAttempts = Object.values(normalizedLevels).reduce((sum, value) => sum + value, 0);
  const scaffoldUsed = normalizedLevels.l1 + normalizedLevels.l2 + normalizedLevels.l3;
  const independentAttempts = stats.independentCorrect === null || stats.independentCorrect === undefined
    ? 0
    : stats.independentAttemptsKnown === null || stats.independentAttemptsKnown === undefined
      ? normalizedLevels.l0
      : count(stats.independentAttemptsKnown);
  return {
    independentCorrectRate: independentAttempts
      ? count(stats.independentCorrect) / independentAttempts
      : null,
    scaffoldUsageRate: scaffoldAttempts ? scaffoldUsed / scaffoldAttempts : null,
    independentCorrect: stats.independentCorrect ?? null,
    assistedCorrect: stats.assistedCorrect ?? null,
    assistedAttemptsKnown: stats.assistedAttemptsKnown ?? null,
    independentAttempts,
    scaffoldAttempts,
    scaffoldUsed,
    levels: normalizedLevels
  };
}

export function getOverallScaffoldMetrics(scaffoldStats = {}) {
  const total = {
    independentCorrect: 0,
    assistedCorrect: 0,
    independentAttempts: 0,
    assistedAttempts: 0,
    scaffoldAttempts: 0,
    scaffoldUsed: 0,
    levels: { l0: 0, l1: 0, l2: 0, l3: 0 },
    hasLevels: false
  };
  Object.values(scaffoldStats || {}).forEach(stats => {
    const metrics = getScaffoldMetrics(stats);
    if (metrics.levels) {
      total.hasLevels = true;
      total.scaffoldAttempts += metrics.scaffoldAttempts;
      total.scaffoldUsed += metrics.scaffoldUsed;
      [0, 1, 2, 3].forEach(level => { total.levels[`l${level}`] += metrics.levels[`l${level}`]; });
    }
    if (metrics.independentAttempts) {
      total.independentAttempts += metrics.independentAttempts;
      total.independentCorrect += count(metrics.independentCorrect);
    }
    if (metrics.assistedCorrect !== null) {
      total.assistedCorrect += count(metrics.assistedCorrect);
      total.assistedAttempts += count(metrics.assistedAttemptsKnown);
    }
  });
  return {
    ...total,
    independentCorrectRate: total.independentAttempts
      ? total.independentCorrect / total.independentAttempts
      : null,
    scaffoldUsageRate: total.scaffoldAttempts
      ? total.scaffoldUsed / total.scaffoldAttempts
      : null,
    levels: total.hasLevels ? total.levels : null
  };
}

export function decodePlayer(id, raw = {}) {
  let save = {};
  if (typeof raw.saveJson === "string") {
    try { save = JSON.parse(raw.saveJson); }
    catch (error) { console.warn(`Invalid saveJson for player ${id}`, error); }
  } else if (raw.saveJson && typeof raw.saveJson === "object") {
    save = raw.saveJson;
  }
  const student = save.stu && typeof save.stu === "object" ? save.stu : {};
  const stats = save.st && typeof save.st === "object" ? save.st : {};
  const mistakes = Array.isArray(save.mistakes) ? save.mistakes : [];
  const subErr = save.subErr && typeof save.subErr === "object" ? save.subErr : {};
  const subStats = save.subStats && typeof save.subStats === "object" ? save.subStats : {};
  const savedScaffold = save.scaffoldStats && typeof save.scaffoldStats === "object" ? save.scaffoldStats : {};
  const modules = Object.fromEntries(MODS.map(module => {
    const stat = stats[module.id] && typeof stats[module.id] === "object" ? stats[module.id] : {};
    return [module.id, { c: count(stat.c), t: count(stat.t) }];
  }));
  const scaffoldStats = Object.fromEntries(MODS.map(module => [
    module.id,
    normalizeScaffoldStats(savedScaffold[module.id])
  ]));
  const moduleCorrect = Object.values(modules).reduce((sum, item) => sum + item.c, 0);
  const moduleQuestions = Object.values(modules).reduce((sum, item) => sum + item.t, 0);
  const totalCorrect = count(save.totC) || moduleCorrect;
  const totalQuestions = count(save.totA) || moduleQuestions;
  const subErrors = { ...subErr };
  if (!Object.keys(subErrors).length) {
    mistakes.forEach(mistake => {
      const key = mistake.subType || inferSubType(mistake);
      if (key) subErrors[key] = count(subErrors[key]) + count(mistake.errorCount || 1);
    });
  }
  return {
    id,
    cls: normalizeClass(raw.cls || student.cls),
    no: String(raw.no || student.no || ""),
    name: String(student.name || raw.name || raw.nick || ""),
    stars: count(raw.stars ?? save.stars),
    totalCorrect,
    totalQuestions,
    modules,
    scaffoldStats,
    scaffoldMetrics: getOverallScaffoldMetrics(scaffoldStats),
    mistakes,
    subErrors,
    subStats,
    updatedAt: count(raw.updatedAt) || count(save.updatedAt)
  };
}
