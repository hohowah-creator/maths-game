import assert from 'node:assert/strict';
import { MODS } from '../js/config/constants.js';
import { GEN } from '../js/math/generators.js';

const generatorIds = MODS.map(mod => mod.id);

for (const modId of generatorIds) {
  const generate = GEN[modId];
  assert.equal(typeof generate, 'function', `Missing generator ${modId}`);

  for (let i = 0; i < 500; i++) {
    const question = generate();
    assert.equal(question.opts.length, 4, `${modId} question ${i}: expected four options`);
    const optionValues = question.opts.map(option => String(option.v ?? option.zh ?? option.en));
    assert.equal(new Set(optionValues).size, 4, `${modId} question ${i}: duplicate options`);
    assert.ok(Number.isInteger(question.ansIdx) && question.ansIdx >= 0 && question.ansIdx < 4,
      `${modId} question ${i}: invalid answer index`);

    const selected = question.opts[question.ansIdx];
    if (question.numAns !== undefined && question.numAns !== null) {
      assert.equal(String(selected.v ?? selected.zh), String(question.numAns),
        `${modId} question ${i}: answer index does not match numAns`);
    } else {
      assert.ok(question.answer, `${modId} question ${i}: missing answer metadata`);
      if (typeof question.answer === 'string' || typeof question.answer === 'number') {
        assert.equal(String(selected.v ?? selected.zh), String(question.answer),
          `${modId} question ${i}: answer index does not match answer metadata`);
      } else {
        assert.deepEqual(selected, question.answer,
          `${modId} question ${i}: answer index does not match answer metadata`);
      }
    }
  }
}

console.log(`Passed 500 generated questions for each of ${generatorIds.length} active modules (${generatorIds.join(', ')}).`);
