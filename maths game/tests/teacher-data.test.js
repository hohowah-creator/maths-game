import assert from "node:assert/strict";
import { freshState, recordMistake, recordSubAttempt, replaceState, sanitizeState, state } from "../js/core/state.js";
import {
  decodePlayer, formatAccuracy, getOverallScaffoldMetrics, getScaffoldMetrics,
  normalizeClass, TEACHER_PIN_SHA256
} from "../js/ui/teacher-data.js";

const question = {
  modId: "m1",
  subType: "m1_2x2",
  q: { zh: "計算：12 × 12 = ?", en: "Calculate: 12 × 12 = ?" },
  opts: ["144", "124", "134", "154"],
  ansIdx: 0,
  numAns: "144"
};

replaceState(freshState());
recordSubAttempt(question, true);
recordSubAttempt(question, false, 2);
recordSubAttempt(question, true, 3);
assert.deepEqual(state.subStats.m1_2x2, { c: 2, t: 3 });
assert.deepEqual(state.scaffoldStats.m1, {
  independentCorrect: 1,
  assistedCorrect: 1,
  independentAttemptsKnown: 1,
  assistedAttemptsKnown: 2,
  scaffoldLevels: { l0: 1, l1: 0, l2: 1, l3: 1 }
});
assert.deepEqual(
  sanitizeState(JSON.parse(JSON.stringify(state))).scaffoldStats.m1,
  state.scaffoldStats.m1
);

recordMistake(question, question.opts[1], 1);
recordMistake(question, question.opts[2]);
assert.equal(state.subErr.m1_2x2, 2);
assert.equal(state.mistakes.length, 1);
assert.equal(state.mistakes[0].errorCount, 2);
assert.equal(state.mistakes[0].userAnswer, question.opts[2]);
assert.equal(state.mistakes[0].scaffoldLevel, 1);

replaceState({
  ...freshState(),
  scaffoldStats: { m1: { 0: 2, 1: 1, 2: 0, 3: 0 } }
});
recordSubAttempt(question, true);
assert.equal(getScaffoldMetrics(state.scaffoldStats.m1).independentCorrectRate, 1 / 3);
assert.equal(state.scaffoldStats.m1.independentAttemptsKnown, 3);

assert.equal(normalizeClass(" 4a "), "4A");
assert.equal(normalizeClass(" 4b "), "4B");
assert.equal(normalizeClass(" "), "未分班");
assert.equal(formatAccuracy(0, 0), "—");
assert.equal(formatAccuracy(3, 0), "—");
assert.equal(formatAccuracy(3, 4), "75%");
assert.equal(formatAccuracy(Number.NaN, Number.NaN), "—");

const scaffoldStats = {
  independentCorrect: 1,
  assistedCorrect: 1,
  scaffoldLevels: { l0: 2, l1: 1, l2: 1, l3: 0 }
};
const scaffoldMetrics = getScaffoldMetrics(scaffoldStats);
assert.equal(scaffoldMetrics.independentCorrectRate, 0.5);
assert.equal(scaffoldMetrics.scaffoldUsageRate, 0.5);
assert.equal(scaffoldMetrics.scaffoldUsed, 2);
assert.deepEqual(getOverallScaffoldMetrics({ m1: scaffoldStats }).levels, scaffoldStats.scaffoldLevels);
assert.equal(getScaffoldMetrics({
  independentCorrect: 0,
  assistedCorrect: 0,
  scaffoldLevels: { l0: 0, l1: 0, l2: 0, l3: 0 }
}).independentCorrectRate, null);
assert.equal(getScaffoldMetrics({
  independentCorrect: 0,
  assistedCorrect: 0,
  scaffoldLevels: { l0: 0, l1: 0, l2: 0, l3: 0 }
}).scaffoldUsageRate, null);
const emptyScaffoldMetrics = getOverallScaffoldMetrics({
  m1: {
    independentCorrect: 0,
    assistedCorrect: 0,
    independentAttemptsKnown: 0,
    assistedAttemptsKnown: 0,
    scaffoldLevels: { l0: 0, l1: 0, l2: 0, l3: 0 }
  }
});
assert.equal(emptyScaffoldMetrics.independentCorrectRate, null);
assert.equal(emptyScaffoldMetrics.scaffoldUsageRate, null);

const legacyPlayer = decodePlayer("legacy", {
  cls: " 4c ",
  no: 8,
  nick: "Star Hero",
  stars: 12
});
assert.equal(legacyPlayer.cls, "4C");
assert.equal(legacyPlayer.name, "Star Hero");
assert.equal(legacyPlayer.totalCorrect, 0);
assert.equal(legacyPlayer.totalQuestions, 0);
assert.equal(legacyPlayer.mistakes.length, 0);
assert.equal(formatAccuracy(legacyPlayer.totalCorrect, legacyPlayer.totalQuestions), "—");
assert.equal(legacyPlayer.scaffoldMetrics.independentCorrectRate, null);
assert.equal(legacyPlayer.scaffoldMetrics.scaffoldUsageRate, null);
assert.equal(decodePlayer("unassigned").cls, "未分班");
assert.equal(sanitizeState({ stu: { name: "Legacy" } }).scaffoldStats.m1.independentCorrect, null);

const oldTierCounts = decodePlayer("older-scaffold", {
  saveJson: { scaffoldStats: { m1: { 0: 2, 1: 1, 2: 0, 3: 0 } } }
});
assert.equal(oldTierCounts.scaffoldStats.m1.independentCorrect, null);
assert.equal(oldTierCounts.scaffoldMetrics.independentCorrectRate, null);
assert.equal(oldTierCounts.scaffoldMetrics.scaffoldUsageRate, 1 / 3);

const pinDigest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("2026"));
const pinHash = [...new Uint8Array(pinDigest)].map(byte => byte.toString(16).padStart(2, "0")).join("");
assert.equal(pinHash, TEACHER_PIN_SHA256);

console.log("Passed teacher dashboard analytics data tracking.");
