import assert from "node:assert/strict";
import { freshState, recordMistake, recordSubAttempt, replaceState, state } from "../js/core/state.js";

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

console.log("Passed teacher dashboard analytics data tracking.");
