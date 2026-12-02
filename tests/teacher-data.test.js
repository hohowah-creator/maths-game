import assert from "node:assert/strict";
import { freshState, recordMistake, recordSubAttempt, replaceState, state } from "../js/core/state.js";
import { decodePlayer, formatAccuracy, normalizeClass, TEACHER_PIN_SHA256 } from "../js/ui/teacher-data.js";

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
recordSubAttempt(question, false);
assert.deepEqual(state.subStats.m1_2x2, { c: 1, t: 2 });

recordMistake(question, question.opts[1]);
recordMistake(question, question.opts[2]);
assert.equal(state.subErr.m1_2x2, 2);
assert.equal(state.mistakes.length, 1);
assert.equal(state.mistakes[0].errorCount, 2);
assert.equal(state.mistakes[0].userAnswer, question.opts[2]);

assert.equal(normalizeClass(" 4a "), "4A");
assert.equal(normalizeClass(" 4b "), "4B");
assert.equal(normalizeClass(" "), "未分班");
assert.equal(formatAccuracy(0, 0), "—");
assert.equal(formatAccuracy(3, 0), "—");
assert.equal(formatAccuracy(3, 4), "75%");
assert.equal(formatAccuracy(Number.NaN, Number.NaN), "—");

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
assert.equal(decodePlayer("unassigned").cls, "未分班");

const pinDigest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("2026"));
const pinHash = [...new Uint8Array(pinDigest)].map(byte => byte.toString(16).padStart(2, "0")).join("");
assert.equal(pinHash, TEACHER_PIN_SHA256);

console.log("Passed teacher dashboard analytics data tracking.");
