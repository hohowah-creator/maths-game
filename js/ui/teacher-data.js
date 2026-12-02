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
  const modules = Object.fromEntries(MODS.map(module => {
    const stat = stats[module.id] && typeof stats[module.id] === "object" ? stats[module.id] : {};
    return [module.id, { c: count(stat.c), t: count(stat.t) }];
  }));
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
    mistakes,
    subErrors,
    subStats,
    updatedAt: count(raw.updatedAt) || count(save.updatedAt)
  };
}
