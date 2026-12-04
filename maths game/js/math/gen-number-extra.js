import { pick, randInt as rnd, shuffle } from './random-tools.js';
import { renderFractionVisualSVG } from '../ui/svg-assets.js';

function options(answer, distractors) {
  const values = [String(answer)];
  for (const candidate of distractors) {
    const value = String(candidate);
    if (!values.includes(value) && values.length < 4) values.push(value);
  }
  for (let offset = 1; values.length < 4; offset++) {
    const candidate = String(Number(answer) + offset);
    if (!values.includes(candidate)) values.push(candidate);
  }
  const opts = shuffle(values).map(value => ({ zh: value, en: value, v: value }));
  return { opts, ansIdx: opts.findIndex(option => option.v === String(answer)), answer: String(answer), numAns: String(answer) };
}

function parseFractionValue(str) {
  const s = String(str ?? '').trim();
  const mixed = s.match(/^(\d+)\s+(\d+)\/(\d+)$/);
  if (mixed) {
    const w = Number(mixed[1]), n = Number(mixed[2]), d = Number(mixed[3]);
    return d > 0 ? { n: w * d + n, d } : null;
  }
  const frac = s.match(/^(\d+)\/(\d+)$/);
  if (frac) {
    const n = Number(frac[1]), d = Number(frac[2]);
    return d > 0 ? { n, d } : null;
  }
  if (/^\d+$/.test(s)) return { n: Number(s), d: 1 };
  return null;
}

function sameFractionValue(a, b) {
  const pa = parseFractionValue(a), pb = parseFractionValue(b);
  if (!pa || !pb) return String(a) === String(b);
  return pa.n * pb.d === pb.n * pa.d;
}

function formatMixedFraction(num, den) {
  const g = greatestCommonDivisor(num, den);
  const sn = num / g, sd = den / g;
  if (sn % sd === 0) return String(sn / sd);
  if (sn > sd) return `${Math.floor(sn / sd)} ${sn % sd}/${sd}`;
  return `${sn}/${sd}`;
}

function fractionOptions(correctStr, distractors, allowEquivalent = false) {
  const values = [String(correctStr)];
  const isDup = cand => values.some(v => v === cand || (!allowEquivalent && sameFractionValue(v, cand)));
  for (const candidate of distractors) {
    const value = String(candidate);
    if (value && !isDup(value) && values.length < 4) values.push(value);
  }
  const parsed = parseFractionValue(correctStr) || { n: 1, d: 4 };
  const baseDen = Math.max(2, parsed.d);
  for (let delta = 1; values.length < 4 && delta < 30; delta++) {
    const cand = formatMixedFraction(Math.max(1, parsed.n + delta), baseDen);
    if (!isDup(cand)) values.push(cand);
  }
  const opts = shuffle(values).map(value => ({ zh: value, en: value, v: value }));
  return { opts, ansIdx: opts.findIndex(o => o.v === String(correctStr)), answer: String(correctStr), numAns: null };
}

function decimalStringOptions(correctStr, distractors) {
  const values = [String(correctStr)];
  const isDup = cand => values.some(v => v === cand || (Number.isFinite(Number(v)) && Number.isFinite(Number(cand)) && Number(v) === Number(cand)));
  for (const candidate of distractors) {
    const value = String(candidate);
    if (value && Number(value) >= 0 && !isDup(value) && values.length < 4) values.push(value);
  }
  for (let delta = 1; values.length < 4 && delta < 30; delta++) {
    const cand = (Number(correctStr) + delta * 0.05).toFixed(2);
    if (!isDup(cand)) values.push(cand);
  }
  const opts = shuffle(values).map(value => ({ zh: value, en: value, v: value }));
  return { opts, ansIdx: opts.findIndex(o => o.v === String(correctStr)), answer: String(correctStr), numAns: null };
}

const translated = (zh, en) => ({ zh, en });
const step = (zh, en, answer) => ({ prompt: translated(zh, en), answer: String(answer) });
const greatestCommonDivisor = (a, b) => b ? greatestCommonDivisor(b, a % b) : a;
const numberModules = new Set(['m1', 'm2', 'm6', 'm7', 'm8', 'm10', 'm11']);

function numberValues(text) {
  return (String(text || '').match(/\d+(?:\.\d+)?/g) || []).map(Number).filter(Number.isFinite);
}

function groupedBar(label, total, groupSize, groupCount, remainder = 0) {
  return {
    type: 'bar-model',
    model: 'groups',
    bars: [{ label: String(label), total, groupSize, groupCount, remainder }],
    caption: translated('每一格代表相同數量；餘數另列。', 'Each section is an equal-sized group; any remainder is shown separately.')
  };
}

function partsBar(parts, total, caption) {
  return {
    type: 'bar-model',
    model: 'part-whole',
    bars: [{ label: '', total, segments: parts.map(value => ({ label: String(value), value: Math.abs(Number(value)) })) }],
    caption: translated(caption[0], caption[1])
  };
}

function factorBar(number) {
  const factors = Array.from({ length: Math.max(0, Math.floor(number)) }, (_, index) => index + 1)
    .filter(factor => number % factor === 0);
  return {
    type: 'bar-model',
    model: 'factor-list',
    bars: [{ label: String(number), values: factors }],
    caption: translated('每格列出一個因數；配對因數的乘積等於整體。', 'Each section is a factor; paired factors multiply to make the whole.')
  };
}

function numberBarModel(question, modId, answer) {
  const stem = String(question.q?.zh || '');
  const values = numberValues(stem);
  const subtype = question.subType || '';
  const answerNumber = Number(answer);
  const options = (question.opts || []).map(option => Number(option.v)).filter(Number.isFinite);

  if (modId === 'm1' && values.length >= 2) {
    if (subtype === 'm1_est') {
      const first = Math.round(values[0] / 10) * 10;
      const second = Math.round(values[1] / 10) * 10;
      return groupedBar(`${first} × ${second}`, first * second, first, second, 0);
    }
    if (subtype === 'm1_smart') {
      const split = question.exp?.zh?.match(/拆成\s*(\d+)\s*×\s*(\d+)/);
      if (split) {
        const groupSize = values[0] * Number(split[1]);
        const groupCount = Number(split[2]);
        return {
          ...groupedBar(`(${values[0]} × ${split[1]}) × ${groupCount}`, answerNumber, groupSize, groupCount),
          caption: translated('先把一個因數配成整十或整百，再計算相同大小的組。', 'Pair one factor to make tens or hundreds, then count equal groups.')
        };
      }
    }
    if (subtype === 'm1_assoc' && values.length >= 3) {
      const groupSize = values[0] * values[2];
      return groupedBar(`${values[0]} × ${values[1]} × ${values[2]}`, answerNumber, groupSize, values[1]);
    }
    if (subtype === 'm1_puzzle') {
      const factor1 = Number(question.scaffold?.subSteps?.[0]?.answer) || Math.round(values[1] / values[0]);
      return {
        ...groupedBar(`${factor1} × ${values[0]}`, values[1], factor1, values[0]),
        caption: translated('先用積除以已知乘數求出原數，再找出缺漏的個位數字。', 'Divide the product by the known factor to find the missing digit.')
      };
    }
    return groupedBar(`${values[0]} × ${values[1]}`, answerNumber, values[0], values[1]);
  }

  if (modId === 'm2') {
    if (['m2_div2510', 'm2_div3', 'm2_divrange', 'm2_divmulti'].includes(subtype) && options.length) {
      const divisibilityHint = (subtype === 'm2_div3' || subtype === 'm2_divmulti')
        ? translated('判斷 3 的倍數：把各位數字相加，再檢查總和。', 'For divisibility by 3, add the digits and check the digit sum.')
        : subtype === 'm2_div2510'
          ? translated('比較各選項的數值，留意個位數所提供的整除線索。', 'Compare the values and use the final digit as a divisibility clue.')
          : translated('把各選項放在同一數值尺度上比較。', 'Compare each choice on the same number scale.');
      return {
        type: 'bar-model',
        model: 'compare',
        bars: options.map((value, index) => ({ label: String.fromCharCode(65 + index), value })),
        caption: divisibilityHint
      };
    }

    let total, groupSize, groupCount, remainder = 0;
    if (subtype === 'm2_maxrem' && values.length >= 1) {
      groupSize = values[0];
      remainder = groupSize - 1;
      groupCount = values.length >= 2 ? values[1] : 1;
      total = values.length >= 2 ? answerNumber : groupSize + remainder;
    } else if (subtype === 'm2_inv' && values.length >= 3) {
      [groupSize, groupCount, remainder] = values;
      total = Number(answer);
    } else if (subtype === 'm2_bus' && values.length >= 2) {
      [total, groupSize] = values;
      groupCount = Math.floor(total / groupSize);
      remainder = total % groupSize;
    } else if (subtype === 'm2_crayon' && values.length >= 2) {
      [groupSize, total] = values;
      groupCount = Math.floor(total / groupSize);
      remainder = total % groupSize;
    } else if (values.length >= 2) {
      [total, groupSize] = values;
      const remainderMatch = String(answer).match(/(\d+)\D+(\d+)/);
      groupCount = remainderMatch ? Number(remainderMatch[1]) : answerNumber;
      remainder = remainderMatch ? Number(remainderMatch[2]) : total % groupSize;
    }
    if (Number.isFinite(total) && Number.isFinite(groupSize) && groupSize > 0 && Number.isFinite(groupCount)) {
      return {
        ...groupedBar(`${total} ÷ ${groupSize}`, total, groupSize, groupCount, remainder),
        caption: subtype === 'm2_bus'
          ? translated('每輛車載相同人數；未滿一車的人仍需另一輛車。', 'Each bus carries an equal group; any remaining people need another bus.')
          : subtype === 'm2_crayon'
            ? translated('把總金額分成每盒相同價錢的組，剩餘金額不足以再買一盒。', 'Split the money into equal-price boxes; the remainder is not enough for another box.')
            : translated('把被除數分成相同大小的組，餘數小於除數。', 'Partition the dividend into equal groups; the remainder is smaller than the divisor.')
      };
    }
  }

  if (modId === 'm6' && values.length) {
    const number = subtype === 'm6_revfac' ? Math.max(...values) : values[0];
    if (subtype === 'm6_faccount' || subtype === 'm6_revfac') return factorBar(number);
    if (subtype === 'm6_nthmul' && values.length >= 2) {
      return groupedBar(`${values[1]} × ${values[0]}`, answerNumber, values[0], values[1]);
    }
    if (subtype === 'm6_isfac' && answerNumber > 0 && number % answerNumber === 0) {
      return groupedBar(String(number), number, answerNumber, number / answerNumber);
    }
    if (subtype === 'm6_dual' && answerNumber > 0
      && answerNumber % values[0] === 0 && values[1] % answerNumber === 0) {
      return {
        type: 'bar-model',
        model: 'groups',
        bars: [
          { label: String(answerNumber), total: answerNumber, groupSize: values[0], groupCount: answerNumber / values[0] },
          { label: String(values[1]), total: values[1], groupSize: answerNumber, groupCount: values[1] / answerNumber }
        ],
        caption: translated('答案先是第一個數的倍數，再是第二個數的因數。', 'The answer is a multiple of the first number and a factor of the second.')
      };
    }
    if (subtype === 'm6_self') return groupedBar(String(number), number, number, 1);
    if (subtype === 'm6_prime' && options.length) {
      return {
        type: 'bar-model',
        model: 'compare',
        bars: options.map((value, index) => ({ label: String.fromCharCode(65 + index), value })),
        caption: translated('質數只有 1 和它自己兩個因數；檢查每個選項能否被其他數整除。', 'A prime number has only 2 factors (1 and itself); check each option for divisors.')
      };
    }
    return factorBar(number);
  }

  if (modId === 'm7' && values.length >= 2) {
    const [first, second] = subtype === 'm7_range_cm' ? values.slice(2, 4) : values;
    const answerValue = Number(answer);
    if (subtype === 'm7_hcf' || subtype === 'm7_cfcount' || (subtype === 'm7_word' && question.exp?.en?.includes('H.C.F.')) || (subtype === 'm7_rel' && question.q?.en?.includes('H.C.F.'))) {
      const hcf = greatestCommonDivisor(first, second);
      if (subtype === 'm7_cfcount') {
        const commonFactors = Array.from({ length: hcf }, (_, index) => index + 1).filter(value => hcf % value === 0);
        return {
          type: 'bar-model',
          model: 'factor-list',
          bars: [
            { label: String(first), values: Array.from({ length: first }, (_, index) => index + 1).filter(value => first % value === 0), commonValues: commonFactors },
            { label: String(second), values: Array.from({ length: second }, (_, index) => index + 1).filter(value => second % value === 0), commonValues: commonFactors }
          ],
          caption: translated('找出兩行都有的因數，再數共有多少個。', 'Find the factors present in both rows, then count them.')
        };
      }
      return {
        type: 'bar-model',
        model: 'groups',
        bars: [
          { label: String(first), total: first, groupSize: hcf, groupCount: first / hcf },
          { label: String(second), total: second, groupSize: hcf, groupCount: second / hcf }
        ],
        caption: translated('兩條棒都能分成同樣大小的最大組；每組大小是最大公因數。', 'Both bars split into the same largest equal groups; the group size is the HCF.')
      };
    }
    if (subtype === 'm7_rem_lcm') {
      const rem = values[2] || 1;
      const base = Number.isFinite(answerValue) && answerValue > rem ? answerValue - rem : first * second;
      return {
        type: 'bar-model',
        model: 'groups',
        bars: [
          { label: String(first), total: base + rem, groupSize: first, groupCount: Math.floor(base / first), remainder: rem },
          { label: String(second), total: base + rem, groupSize: second, groupCount: Math.floor(base / second), remainder: rem }
        ],
        caption: translated('先找兩數的最小公倍數，再加上餘下的數量。', 'Find the L.C.M. of both numbers, then add the leftover amount.')
      };
    }
    const commonMultiple = Number.isFinite(answerValue) && answerValue > 0 ? answerValue : first * second;
    return {
      type: 'bar-model',
      model: 'groups',
      bars: [
        { label: String(first), total: commonMultiple, groupSize: first, groupCount: commonMultiple / first },
        { label: String(second), total: commonMultiple, groupSize: second, groupCount: commonMultiple / second }
      ],
      caption: subtype === 'm7_nthcm'
        ? translated('兩條棒的共同終點按公倍數次序排列；所求是指定的第幾個共同終點。', 'The shared endpoints are common multiples; identify the requested one in order.')
        : subtype === 'm7_range_cm'
          ? translated('兩條棒的共同終點代表公倍數，再檢查它是否落在指定範圍內。', 'Shared endpoints are common multiples; check which one lies in the given range.')
          : translated('兩條棒從同一長度開始；第一個共同終點是最小公倍數。', 'Both bars end at the same length; the first shared endpoint is the LCM.')
    };
  }

  if (modId === 'm8' && values.length) {
    if (subtype === 'm8_mix_bracket' && values.length >= 3) {
      const intermediate = Number(question.scaffold?.subSteps?.[0]?.answer);
      const bracket = stem.match(/\((\d+)\s*([+\-])\s*(\d+)\)\s*([×÷])\s*(\d+)/);
      const leftProduct = stem.match(/(\d+)\s*×\s*\((\d+)\s*-\s*(\d+)\)/);
      if (bracket) {
        const [, first, operation, second, outerOperation, finalValue] = bracket;
        const a = Number(first), b = Number(second), c = Number(finalValue);
        const inside = operation === '+' ? a + b : a - b;
        if (outerOperation === '×') return groupedBar(`${inside} × ${c}`, answerNumber, inside, c);
        return groupedBar(`${inside} ÷ ${c}`, inside, answerNumber, c);
      }
      if (leftProduct) {
        const [, multiplier, minuend, subtrahend] = leftProduct;
        const diff = Number(minuend) - Number(subtrahend);
        return groupedBar(`${diff} × ${multiplier}`, answerNumber, diff, Number(multiplier));
      }
      if (stem.includes('÷') && Number.isFinite(intermediate) && values.at(-1) > 0) {
        return groupedBar(`${intermediate} ÷ ${values.at(-1)}`, intermediate, answerNumber, values.at(-1));
      }
    }
    if (subtype === 'm8_muldiv' && values.length >= 3) {
      const quotient = values[0] / values[1];
      return groupedBar(`${quotient} × ${values[2]}`, answerNumber, quotient, values[2]);
    }
    if (subtype === 'm8_twoprod' && values.length >= 4) {
      const firstProduct = values[0] * values[1];
      const secondProduct = values[2] * values[3];
      const subtract = stem.includes(' - ');
      return subtract
        ? partsBar([answerNumber, secondProduct], firstProduct, ['從第一個乘積扣去第二個乘積。', 'Subtract the second product from the first product.'])
        : partsBar([firstProduct, secondProduct], answerNumber, ['兩個乘積合成整體。', 'The two products combine to make the whole.']);
    }
    if (subtype === 'm8_order' && values.length >= 3) {
      const expression = stem.match(/(\d+)\s*([+\-])\s*(\d+)\s*([×÷])\s*(\d+)/);
      if (expression) {
        const [, first, firstOp, second, secondOp, third] = expression;
        const a = Number(first), b = Number(second), c = Number(third);
        const rightResult = secondOp === '×' ? b * c : b / c;
        if (firstOp === '+') return partsBar([a, rightResult], answerNumber, ['先完成乘除，再與另一部分合成整體。', 'Complete multiplication or division first, then combine the parts.']);
        return partsBar([answerNumber, rightResult], a, ['先完成乘除，再從整體扣去該部分。', 'Complete multiplication or division first, then subtract from the whole.']);
      }
    }
    if (subtype === 'm8_mix_word' && values.length >= 3) {
      if (stem.includes('每盒')) {
        const boxedItems = values[0] * values[1];
        return partsBar([boxedItems, values[2]], answerNumber, ['盒內物品和額外物品合成總數。', 'Items in the boxes and the extra items make the total.']);
      }
      if (stem.includes('找回') || stem.includes('故事書')) {
        const spent = values[0] * values[1];
        return partsBar([spent, answerNumber], values[2], ['付出的金額由購物總額和找續組成。', 'The amount paid is made up of the purchase cost and the change.']);
      }
      if (values.length >= 4 && stem.includes('合共')) {
        return partsBar([values[0] * values[1], values[2] * values[3]], answerNumber, ['把兩類物品的總額分別算出後相加。', 'Find the cost of each group, then add them together.']);
      }
      const each = Math.floor(values[0] / values[1]);
      return partsBar([answerNumber, values[2]], each, ['每人的份量再分成送出或吃掉的和剩下的。', 'Each person’s share is split into the used amount and the amount left.']);
    }
    if (Array.isArray(question.scaffold?.subSteps)) {
      const intermediate = Number(question.scaffold.subSteps[0]?.answer);
      const operation = stem.match(/\s([+\-])\s/);
      const lastValue = values.at(-1);
      if (Number.isFinite(intermediate) && Number.isFinite(lastValue) && operation) {
        if (operation[1] === '+') {
          return partsBar([intermediate, lastValue], answerNumber, ['先完成的運算和剩餘部分合成整體。', 'The first result and the remaining part make the whole.']);
        }
        return partsBar([answerNumber, lastValue], intermediate, ['從整體扣去部分，剩下的就是答案。', 'Subtract the known part from the whole to find the remainder.']);
      }
    }
  }

  if (modId === 'm10') {
    const existingVis = question.scaffold?.visual;
    if (existingVis?.type === 'bar-model' && existingVis.model === 'fraction') {
      return existingVis;
    }
    const fracMatch = stem.match(/(\d+)\s+(\d+)\/(\d+)/) || stem.match(/(\d+)\/(\d+)/);
    const ansParsed = parseFractionValue(answer);
    let numerator = 3, denominator = 4;
    if (fracMatch && fracMatch.length === 4) {
      denominator = Number(fracMatch[3]);
      numerator = Number(fracMatch[1]) * denominator + Number(fracMatch[2]);
    } else if (fracMatch && fracMatch.length === 3) {
      numerator = Number(fracMatch[1]);
      denominator = Number(fracMatch[2]);
    } else if (ansParsed) {
      numerator = ansParsed.n;
      denominator = ansParsed.d;
    }
    return {
      type: 'bar-model',
      model: 'fraction',
      numerator: Math.max(1, numerator),
      denominator: Math.max(2, denominator),
      label: `${numerator}/${denominator}`,
      caption: translated('每一整條棒代表 1；分母是等分份數，分子是佔的份數。', 'Each whole bar is 1; the denominator is equal parts and the numerator is shaded parts.')
    };
  }

  if (modId === 'm11') {
    if (subtype === 'm11_dec_place') {
      const value = stem.match(/\d+\.\d+/)?.[0] || '0.00';
      const [ones, decimal = ''] = value.split('.');
      return {
        type: 'bar-model',
        model: 'place-value',
        bars: [
          { label: ones, place: translated('個位', 'ones') },
          { label: decimal[0] || '0', place: translated('十分位', 'tenths') },
          { label: decimal[1] || '0', place: translated('百分位', 'hundredths') }
        ],
        caption: translated('小數點左邊是個位，右邊依次是十分位和百分位。', 'To the right of the decimal point are tenths, then hundredths.')
      };
    }
    if (subtype === 'm11_dec_convert') {
      const fraction = stem.match(/(\d+)\s*\/\s*(\d+)/);
      const decimal = stem.match(/\d+\.\d+/);
      let numerator = fraction ? Number(fraction[1]) : 0;
      let denominator = fraction ? Number(fraction[2]) : 100;
      if (!fraction && decimal) {
        const digits = decimal[0].split('.')[1].length;
        denominator = 10 ** digits;
        numerator = Math.round(Number(decimal[0]) * denominator);
      }
      return {
        type: 'bar-model',
        model: 'fraction',
        numerator: Math.max(0, numerator),
        denominator: Math.max(1, denominator),
        caption: translated('整條棒代表 1；等分後，著色部分表示分子。', 'The whole bar is 1; equal sections show the denominator and the shaded part shows the numerator.')
      };
    }
    if (subtype === 'm11_dec_units') {
      const answerStr = String(answer || '0.00');
      const [ones = '0', dec = '00'] = answerStr.split('.');
      return {
        type: 'bar-model',
        model: 'place-value',
        bars: [
          { label: ones, place: translated('整數（元／米）', 'Whole ($ / m)') },
          { label: dec[0] || '0', place: translated('十分位（角／10cm）', 'Tenths (10¢ / 10cm)') },
          { label: dec[1] || '0', place: translated('百分位（分／cm）', 'Hundredths (1¢ / cm)') }
        ],
        caption: translated('1 元 = 100 分，1 米 = 100 厘米；不足 10 的要補 0 佔十分位。', '$1 = 100¢ and 1 m = 100 cm; use 0 in the tenths place when under 10.')
      };
    }
    if ((subtype === 'm11_dec_compare' || subtype === 'm11_dec_cards') && options.length) {
      return {
        type: 'bar-model',
        model: 'compare',
        bars: options.map((value, index) => ({ label: String.fromCharCode(65 + index), value })),
        caption: translated('把小數放在相同刻度上，從個位、十分位到百分位逐位比較。', 'Compare decimals on the same scale, from ones to tenths and hundredths.')
      };
    }
  }

  const fallback = options.length ? options : values.slice(0, 4);
  return {
    type: 'bar-model',
    model: 'compare',
    bars: fallback.map((value, index) => ({ label: String.fromCharCode(65 + index), value })),
    caption: translated('比較各數量的大小和關係，再按題目要求作答。', 'Compare the quantities and their relationships before answering.')
  };
}

function mixedQuestion({ subType, tier, zh, en, answer, distractors, keywords, visual, subSteps, exp }) {
  const firstStepHints = {
    m8_mix_mul_add: translated('先找出算式中的乘法部分，乘法要先於加減法計算。', 'Find the multiplication part first; multiplication comes before addition or subtraction.'),
    m8_mix_div_sub: translated('先找出除法部分，除法要先於加減法計算。', 'Find the division part first; division comes before addition or subtraction.'),
    m8_muldiv: translated('只有乘和除時，要「由左至右」依序計算，不要先乘後除。', 'When only × and ÷ appear, calculate strictly from left to right.'),
    m8_order: translated('謹記「先乘除，後加減」：先算出乘法或除法部分，最後再加減。', 'Follow order of operations: multiply or divide first, then add or subtract.'),
    m8_mix_bracket: translated('先看小括號，括號內的運算要先完成。', 'Look at the brackets first and complete the operation inside them.'),
    m8_twoprod: translated('先分別算出兩組乘法，再把兩個積相加或相減。', 'Find both products first, then add or subtract them.'),
    m8_mix_word: translated('圈出題目中的數量，判斷第一步要用乘法還是除法。', 'Identify the quantities and decide whether to multiply or divide first.')
  };
  return {
    subType, ...(tier ? { tier } : {}), q: translated(zh, en), keywords, ...options(answer, distractors), numAns: null, exp: translated(exp.zh, exp.en),
    scaffold: {
      step1Hint: firstStepHints[subType] || translated('先看清小數點和題目要求的位值。', 'Check the decimal point and the place value requested.'),
      visual,
      subSteps
    }
  };
}

function pickCoprimeNumerator(den) {
  const cands = [];
  for (let n = 1; n < den; n++) {
    if (greatestCommonDivisor(n, den) === 1) cands.push(n);
  }
  return pick(cands.length ? cands : [1]);
}

const GEN_EXTRA = {
  m8(tier = 0) {
    const level = [1, 2, 3].includes(tier) ? tier : rnd(1, 3);
    if (level === 1) {
      const mode = rnd(0, 2);
      if (mode === 0) {
        const a = rnd(12, 38), b = rnd(3, 9), add = Math.random() < 0.5;
        const c = add ? rnd(12, 45) : rnd(2, Math.max(2, a * b - 1));
        const product = a * b, answer = add ? product + c : product - c;
        const sign = add ? '+' : '-';
        return mixedQuestion({
          subType: 'm8_mix_mul_add', tier: 1,
          zh: `計算：${a} × ${b} ${sign} ${c} = ?`,
          en: `Calculate: ${a} × ${b} ${sign} ${c} = ?`,
          answer, distractors: [a * (b + c), product, answer + b],
          keywords: translated(`${a} × ${b}`, add ? `multiply then + ${c}` : `multiply then - ${c}`),
          visual: { type: 'equation-skeleton', expression: `${a} × ${b} ${sign} ${c} → □ ${sign} ${c}` },
          subSteps: [
            step(`先算乘法：${a} × ${b} = ?`, `Multiply first: ${a} × ${b} = ?`, product),
            step(`再算 ${product} ${sign} ${c} = ?`, `Then calculate ${product} ${sign} ${c} = ?`, answer)
          ],
          exp: { zh: `先算 ${a}×${b}=${product}，再${add ? '加' : '減'} ${c}，答案是 ${answer}。`, en: `First ${a}×${b}=${product}, then ${add ? 'add' : 'subtract'} ${c}: ${answer}.` }
        });
      }
      if (mode === 1) {
        const divisor = rnd(3, 9), quotient = rnd(5, 24), dividend = divisor * quotient;
        const add = Math.random() < 0.5;
        const extra = add ? rnd(2, 35) : rnd(1, quotient - 1);
        const answer = add ? quotient + extra : quotient - extra;
        const sign = add ? '+' : '-';
        return mixedQuestion({
          subType: 'm8_mix_div_sub', tier: 1,
          zh: `計算：${dividend} ÷ ${divisor} ${sign} ${extra} = ?`,
          en: `Calculate: ${dividend} ÷ ${divisor} ${sign} ${extra} = ?`,
          answer, distractors: [Math.max(1, Math.round(dividend / (divisor + extra))), quotient, answer + divisor],
          keywords: translated(`${dividend} ÷ ${divisor}`, add ? `divide then + ${extra}` : `divide then - ${extra}`),
          visual: { type: 'equation-skeleton', expression: `${dividend} ÷ ${divisor} ${sign} ${extra} → □ ${sign} ${extra}` },
          subSteps: [
            step(`先算除法：${dividend} ÷ ${divisor} = ?`, `Divide first: ${dividend} ÷ ${divisor} = ?`, quotient),
            step(`再算 ${quotient} ${sign} ${extra} = ?`, `Then calculate ${quotient} ${sign} ${extra} = ?`, answer)
          ],
          exp: { zh: `先算 ${dividend}÷${divisor}=${quotient}，再${add ? '加' : '減'} ${extra}，答案是 ${answer}。`, en: `First ${dividend}÷${divisor}=${quotient}, then ${add ? 'add' : 'subtract'} ${extra}: ${answer}.` }
        });
      }
      const b = pick([4, 6, 8, 9]), c = pick([2, 3, 4]), q = rnd(4, 10), a = b * q, answer = q * c;
      const trap = (b * c > 0 && a % (b * c) === 0) ? a / (b * c) : answer + c;
      return mixedQuestion({
        subType: 'm8_muldiv', tier: 1,
        zh: `計算：${a} ÷ ${b} × ${c} = ?`,
        en: `Calculate: ${a} ÷ ${b} × ${c} = ?`,
        answer, distractors: [trap, answer + b, Math.max(1, answer - 2)],
        keywords: translated(`${a} ÷ ${b} × ${c}`, `${a} ÷ ${b} × ${c}`),
        visual: { type: 'equation-skeleton', expression: `${a} ÷ ${b} × ${c} → □ × ${c}` },
        subSteps: [
          step(`由左至右先算除法：${a} ÷ ${b} = ?`, `Left to right, divide first: ${a} ÷ ${b} = ?`, q),
          step(`再算乘法：${q} × ${c} = ?`, `Then multiply: ${q} × ${c} = ?`, answer)
        ],
        exp: { zh: `乘除混合由左至右：先算 ${a} ÷ ${b} = ${q}，再算 ${q} × ${c} = ${answer}。`, en: `Left to right: ${a} ÷ ${b} = ${q}, then ${q} × ${c} = ${answer}.` }
      });
    }

    if (level === 2) {
      if (Math.random() < 0.45) {
        if (Math.random() < 0.5) {
          const a = rnd(10, 36), b = rnd(4, 12), c = rnd(3, 9), prod = b * c, answer = a + prod;
          return mixedQuestion({
            subType: 'm8_order', tier: 2,
            zh: `計算：${a} + ${b} × ${c} = ?`,
            en: `Calculate: ${a} + ${b} × ${c} = ?`,
            answer, distractors: [(a + b) * c, answer + c, Math.max(1, answer - b)],
            keywords: translated(`${b} × ${c}`, `${b} × ${c}`),
            visual: { type: 'equation-skeleton', expression: `${a} + ${b} × ${c} → ${a} + □` },
            subSteps: [
              step(`先乘除後加減：${b} × ${c} = ?`, `Multiply first: ${b} × ${c} = ?`, prod),
              step(`再算 ${a} + ${prod} = ?`, `Then calculate ${a} + ${prod} = ?`, answer)
            ],
            exp: { zh: `先乘除後加減：先算 ${b}×${c}=${prod}，再加 ${a} 得 ${answer}。`, en: `Multiply first: ${b}×${c}=${prod}, then + ${a} = ${answer}.` }
          });
        }
        const c = rnd(3, 9), q = rnd(4, 12), b = c * q, sub = Math.random() < 0.5;
        const a = sub ? rnd(q + 15, q + 48) : rnd(12, 38);
        const answer = sub ? a - q : a + q, sign = sub ? '-' : '+';
        return mixedQuestion({
          subType: 'm8_order', tier: 2,
          zh: `計算：${a} ${sign} ${b} ÷ ${c} = ?`,
          en: `Calculate: ${a} ${sign} ${b} ÷ ${c} = ?`,
          answer, distractors: [sub ? a + q : Math.max(1, answer - 2), answer + 2, Math.max(1, Math.round((sub ? Math.abs(a - b) : a + b) / c))],
          keywords: translated(`${b} ÷ ${c}`, `${b} ÷ ${c}`),
          visual: { type: 'equation-skeleton', expression: `${a} ${sign} ${b} ÷ ${c} → ${a} ${sign} □` },
          subSteps: [
            step(`先算除法：${b} ÷ ${c} = ?`, `Divide first: ${b} ÷ ${c} = ?`, q),
            step(`再算 ${a} ${sign} ${q} = ?`, `Then calculate ${a} ${sign} ${q} = ?`, answer)
          ],
          exp: { zh: `先乘除後加減：先算 ${b}÷${c}=${q}，再算 ${a} ${sign} ${q} = ${answer}。`, en: `Divide first: ${b}÷${c}=${q}, then ${a} ${sign} ${q} = ${answer}.` }
        });
      }
      const pMode = rnd(1, 4);
      if (pMode === 1) {
        const a = rnd(8, 26), b = rnd(2, 12), c = rnd(2, 8), sum = a + b, answer = sum * c;
        return mixedQuestion({
          subType: 'm8_mix_bracket', tier: 2,
          zh: `計算：(${a} + ${b}) × ${c} = ?`,
          en: `Calculate: (${a} + ${b}) × ${c} = ?`,
          answer, distractors: [a + b * c, answer + c, Math.max(1, answer - c)],
          keywords: translated(`(${a} + ${b})`, `(${a} + ${b})`),
          visual: { type: 'equation-skeleton', expression: `(${a} + ${b}) × ${c} → □ × ${c}` },
          subSteps: [
            step(`先算括號：${a} + ${b} = ?`, `Brackets first: ${a} + ${b} = ?`, sum),
            step(`再算 ${sum} × ${c} = ?`, `Then calculate ${sum} × ${c} = ?`, answer)
          ],
          exp: { zh: `先算括號 ${a}+${b}=${sum}，再乘 ${c} 得 ${answer}。`, en: `Brackets first: ${a}+${b}=${sum}, then × ${c} = ${answer}.` }
        });
      }
      if (pMode === 2) {
        const a = rnd(3, 9), b = rnd(18, 36), c = rnd(6, b - 4), diff = b - c, answer = a * diff;
        return mixedQuestion({
          subType: 'm8_mix_bracket', tier: 2,
          zh: `計算：${a} × (${b} - ${c}) = ?`,
          en: `Calculate: ${a} × (${b} - ${c}) = ?`,
          answer, distractors: [a * b - c, answer + a, Math.max(1, answer - a)],
          keywords: translated(`(${b} - ${c})`, `(${b} - ${c})`),
          visual: { type: 'equation-skeleton', expression: `${a} × (${b} - ${c}) → ${a} × □` },
          subSteps: [
            step(`先算括號：${b} - ${c} = ?`, `Brackets first: ${b} - ${c} = ?`, diff),
            step(`再算 ${a} × ${diff} = ?`, `Then calculate ${a} × ${diff} = ?`, answer)
          ],
          exp: { zh: `先算括號 ${b}-${c}=${diff}，再算 ${a}×${diff}=${answer}。`, en: `Brackets first: ${b}-${c}=${diff}, then ${a}×${diff}=${answer}.` }
        });
      }
      if (pMode === 3) {
        const c = rnd(3, 8), answer = rnd(5, 14), sum = c * answer, a = rnd(8, sum - 6), b = sum - a;
        return mixedQuestion({
          subType: 'm8_mix_bracket', tier: 2,
          zh: `計算：(${a} + ${b}) ÷ ${c} = ?`,
          en: `Calculate: (${a} + ${b}) ÷ ${c} = ?`,
          answer, distractors: [answer + 1, Math.max(1, answer - 1), sum],
          keywords: translated(`(${a} + ${b})`, `(${a} + ${b})`),
          visual: { type: 'equation-skeleton', expression: `(${a} + ${b}) ÷ ${c} → □ ÷ ${c}` },
          subSteps: [
            step(`先算括號：${a} + ${b} = ?`, `Brackets first: ${a} + ${b} = ?`, sum),
            step(`再算 ${sum} ÷ ${c} = ?`, `Then calculate ${sum} ÷ ${c} = ?`, answer)
          ],
          exp: { zh: `先算括號 ${a}+${b}=${sum}，再除以 ${c} 得 ${answer}。`, en: `Brackets first: ${a}+${b}=${sum}, then ÷ ${c} = ${answer}.` }
        });
      }
      const divisor = rnd(2, 8), answer = rnd(4, 13), diff = divisor * answer, b = rnd(8, 22), a = diff + b;
      return mixedQuestion({
        subType: 'm8_mix_bracket', tier: 2,
        zh: `計算：(${a} - ${b}) ÷ ${divisor} = ?`,
        en: `Calculate: (${a} - ${b}) ÷ ${divisor} = ?`,
        answer, distractors: [answer + 2, Math.max(1, answer - 1), diff],
        keywords: translated(`(${a} - ${b})`, `(${a} - ${b})`),
        visual: { type: 'equation-skeleton', expression: `(${a} - ${b}) ÷ ${divisor} → □ ÷ ${divisor}` },
        subSteps: [
          step(`先算括號：${a} - ${b} = ?`, `Brackets first: ${a} - ${b} = ?`, diff),
          step(`再算 ${diff} ÷ ${divisor} = ?`, `Then calculate ${diff} ÷ ${divisor} = ?`, answer)
        ],
        exp: { zh: `先算括號 ${a}-${b}=${diff}，再除以 ${divisor} 得 ${answer}。`, en: `Brackets first: ${a}-${b}=${diff}, then ÷ ${divisor} = ${answer}.` }
      });
    }

    // Tier 3: two products & multi-step word problems
    if (Math.random() < 0.45) {
      const a = rnd(6, 14), b = rnd(3, 7), c = rnd(4, 10), d = rnd(2, 5);
      const p1 = a * b, p2 = c * d;
      if (p1 > p2 + 6 && Math.random() < 0.5) {
        const answer = p1 - p2;
        return mixedQuestion({
          subType: 'm8_twoprod', tier: 3,
          zh: `計算：${a} × ${b} - ${c} × ${d} = ?`,
          en: `Calculate: ${a} × ${b} - ${c} × ${d} = ?`,
          answer, distractors: [answer + 10, p1 + p2, Math.max(1, answer - 4)],
          keywords: translated(`${a} × ${b}`, `${c} × ${d}`),
          visual: { type: 'equation-skeleton', expression: `${a} × ${b} - ${c} × ${d} → □ - □` },
          subSteps: [
            step(`先算第一組乘法：${a} × ${b} = ?`, `First product: ${a} × ${b} = ?`, p1),
            step(`再算第二組乘法：${c} × ${d} = ?`, `Second product: ${c} × ${d} = ?`, p2),
            step(`相減：${p1} - ${p2} = ?`, `Subtract: ${p1} - ${p2} = ?`, answer)
          ],
          exp: { zh: `先算兩組乘法：${a}×${b}=${p1}，${c}×${d}=${p2}，再相減得 ${p1} - ${p2} = ${answer}。`, en: `Multiply first: ${a}×${b}=${p1} and ${c}×${d}=${p2}, then ${p1} - ${p2} = ${answer}.` }
        });
      }
      const answer = p1 + p2;
      return mixedQuestion({
        subType: 'm8_twoprod', tier: 3,
        zh: `計算：${a} × ${b} + ${c} × ${d} = ?`,
        en: `Calculate: ${a} × ${b} + ${c} × ${d} = ?`,
        answer, distractors: [answer + 10, Math.abs(p1 - p2) || answer + 4, (a + c) * d],
        keywords: translated(`${a} × ${b}`, `${c} × ${d}`),
        visual: { type: 'equation-skeleton', expression: `${a} × ${b} + ${c} × ${d} → □ + □` },
        subSteps: [
          step(`先算第一組乘法：${a} × ${b} = ?`, `First product: ${a} × ${b} = ?`, p1),
          step(`再算第二組乘法：${c} × ${d} = ?`, `Second product: ${c} × ${d} = ?`, p2),
          step(`相加：${p1} + ${p2} = ?`, `Add: ${p1} + ${p2} = ?`, answer)
        ],
        exp: { zh: `先算兩組乘法：${a}×${b}=${p1}，${c}×${d}=${p2}，再相加得 ${p1} + ${p2} = ${answer}。`, en: `Multiply first: ${a}×${b}=${p1} and ${c}×${d}=${p2}, then ${p1} + ${p2} = ${answer}.` }
      });
    }
    const wMode = rnd(0, 4);
    if (wMode === 0) {
      const divisor = rnd(2, 8), each = rnd(5, 18), share = divisor * each, extra = rnd(2, 20), answer = share + extra;
      return mixedQuestion({
        subType: 'm8_mix_word', tier: 3,
        zh: `每盒有 ${divisor} 枝筆，買了 ${each} 盒後再多買 ${extra} 枝，共有多少枝筆？`,
        en: `There are ${divisor} pens in each box. ${each} boxes and ${extra} extra pens make how many pens?`,
        answer, distractors: [divisor + each + extra, share, answer + divisor],
        keywords: translated(`每盒 ${divisor} 枝`, `each box ${divisor}`),
        visual: { type: 'bar-model', labels: [`${each} × ${divisor}`, `+ ${extra}`, '□'] },
        subSteps: [
          step(`先算 ${each} 盒共有多少枝：${each} × ${divisor} = ?`, `Find pens in ${each} boxes: ${each} × ${divisor} = ?`, share),
          step(`再加上 ${extra} 枝：${share} + ${extra} = ?`, `Add ${extra} extra pens: ${share} + ${extra} = ?`, answer)
        ],
        exp: { zh: `先算 ${each}×${divisor}=${share} 枝，再加 ${extra} 枝，共 ${answer} 枝。`, en: `First ${each}×${divisor}=${share}, then add ${extra}: ${answer} pens.` }
      });
    }
    if (wMode === 1) {
      const divisor = rnd(2, 8), groups = rnd(4, 12), total = divisor * groups, taken = rnd(1, groups - 1), answer = groups - taken;
      return mixedQuestion({
        subType: 'm8_mix_word', tier: 3,
        zh: `${total} 張貼紙平均分給 ${divisor} 位同學，其中一人送出 ${taken} 張，他還有多少張？`,
        en: `${total} stickers are shared equally among ${divisor} students. One gives away ${taken}. How many remain?`,
        answer, distractors: [total - taken, groups, answer + divisor],
        keywords: translated(`平均分給 ${divisor} 位`, `shared equally among ${divisor}`),
        visual: { type: 'bar-model', labels: [`${total} ÷ ${divisor}`, `− ${taken}`, '□'] },
        subSteps: [
          step(`先算每人分得多少張：${total} ÷ ${divisor} = ?`, `Find stickers per student: ${total} ÷ ${divisor} = ?`, groups),
          step(`再減去送出的 ${taken} 張：${groups} - ${taken} = ?`, `Subtract the ${taken} given away: ${groups} - ${taken} = ?`, answer)
        ],
        exp: { zh: `先算 ${total}÷${divisor}=${groups} 張，再減 ${taken} 張，餘下 ${answer} 張。`, en: `First ${total}÷${divisor}=${groups}, then subtract ${taken}: ${answer} stickers remain.` }
      });
    }
    if (wMode === 2) {
      const price = rnd(12, 24), qty = rnd(2, 4), spent = price * qty, paid = spent > 50 ? 100 : 50, answer = paid - spent;
      return mixedQuestion({
        subType: 'm8_mix_word', tier: 3,
        zh: `每本故事書售 $${price}，美玲買了 ${qty} 本並付 $${paid}，應找回多少元？`,
        en: `Each storybook costs $${price}. May buys ${qty} books and pays $${paid}. How much change should she get?`,
        answer, distractors: [spent, paid - price, answer + 10],
        keywords: translated(`$${price}`, `$${paid}`),
        visual: { type: 'bar-model', labels: [`${price} × ${qty}`, `− ${paid}`, '□'] },
        subSteps: [
          step(`先算買 ${qty} 本故事書共需多少元：${price} × ${qty} = ?`, `Total cost for ${qty} books: ${price} × ${qty} = ?`, spent),
          step(`再算找回多少元：${paid} - ${spent} = ?`, `Change: ${paid} - ${spent} = ?`, answer)
        ],
        exp: { zh: `${paid} - ${price} × ${qty} = ${paid} - ${spent} = $${answer}。`, en: `${paid} - ${price} × ${qty} = ${paid} - ${spent} = $${answer}.` }
      });
    }
    if (wMode === 3) {
      const kids = rnd(4, 8), each = rnd(8, 14), tot = kids * each, ate = rnd(2, 5), answer = each - ate;
      return mixedQuestion({
        subType: 'm8_mix_word', tier: 3,
        zh: `把 ${tot} 粒糖果平均分給包括小明在內的 ${kids} 位同學，小明吃了自己那份中的 ${ate} 粒後，他還餘多少粒？`,
        en: `${tot} candies are shared equally among ${kids} students including Ming. After eating ${ate} of his share, how many candies does Ming have left?`,
        answer, distractors: [each, answer + 2, tot - ate],
        keywords: translated(`平均分給`, `shared equally`),
        visual: { type: 'bar-model', labels: [`${tot} ÷ ${kids}`, `− ${ate}`, '□'] },
        subSteps: [
          step(`先算每人分得多少粒：${tot} ÷ ${kids} = ?`, `Candies per student: ${tot} ÷ ${kids} = ?`, each),
          step(`再減吃掉的 ${ate} 粒：${each} - ${ate} = ?`, `Subtract ${ate} eaten: ${each} - ${ate} = ?`, answer)
        ],
        exp: { zh: `${tot} ÷ ${kids} - ${ate} = ${each} - ${ate} = ${answer}（粒）。`, en: `${tot} ÷ ${kids} - ${ate} = ${each} - ${ate} = ${answer} candies.` }
      });
    }
    const p1 = rnd(6, 15), q1 = rnd(2, 5), p2 = rnd(5, 14), q2 = rnd(2, 5);
    const c1 = p1 * q1, c2 = p2 * q2, answer = c1 + c2;
    return mixedQuestion({
      subType: 'm8_mix_word', tier: 3,
      zh: `每包餅乾售 $${p1}，每盒果汁售 $${p2}。小強買了 ${q1} 包餅乾和 ${q2} 盒果汁，合共要付多少元？`,
      en: `Biscuits cost $${p1} per pack and juice costs $${p2} per box. Ken buys ${q1} packs of biscuits and ${q2} boxes of juice. How much does he pay altogether?`,
      answer, distractors: [p1 + p2 + q1 + q2, c1, answer + p1],
      keywords: translated(`合共`, `altogether`),
      visual: { type: 'bar-model', labels: [`${p1} × ${q1}`, `${p2} × ${q2}`, '□'] },
      subSteps: [
        step(`餅乾總價：${p1} × ${q1} = ?`, `Biscuits cost: ${p1} × ${q1} = ?`, c1),
        step(`果汁總價：${p2} × ${q2} = ?`, `Juice cost: ${p2} × ${q2} = ?`, c2),
        step(`合共要付：${c1} + ${c2} = ?`, `Total: ${c1} + ${c2} = ?`, answer)
      ],
      exp: { zh: `${p1} × ${q1} + ${p2} × ${q2} = ${c1} + ${c2} = $${answer}。`, en: `${p1} × ${q1} + ${p2} × ${q2} = ${c1} + ${c2} = $${answer}.` }
    });
  },

  m10(tier = 0) {
    const level = [1, 2, 3].includes(tier) ? tier : rnd(1, 3);
    if (level === 1) {
      if (Math.random() < 0.5) {
        // m10_frac_type: proper / improper / mixed recognition
        const kind = pick(['proper', 'improper', 'mixed']);
        const den = pick([3, 4, 5, 6, 7, 8, 9]);
        const labels = {
          proper: translated('真分數', 'Proper fraction'),
          improper: translated('假分數', 'Improper fraction'),
          mixed: translated('帶分數', 'Mixed number'),
          whole: translated('整數', 'Whole number')
        };
        if (Math.random() < 0.55) {
          let fracStr, numVal;
          if (kind === 'proper') {
            numVal = rnd(1, den - 1);
            fracStr = `${numVal}/${den}`;
          } else if (kind === 'improper') {
            numVal = rnd(den, den * 2 + 2);
            fracStr = `${numVal}/${den}`;
          } else {
            const w = rnd(1, 3), r = rnd(1, den - 1);
            numVal = w * den + r;
            fracStr = `${w} ${r}/${den}`;
          }
          const ansObj = labels[kind];
          const opts = shuffle([labels.proper, labels.improper, labels.mixed, labels.whole]);
          return {
            subType: 'm10_frac_type', tier: 1,
            q: translated(`分數 ${fracStr} 屬於哪一種分數？`, `What type of fraction is ${fracStr}?`),
            keywords: [translated(fracStr, fracStr), translated('哪一種分數', 'type of fraction')],
            opts, ansIdx: opts.indexOf(ansObj), answer: ansObj, numAns: null,
            exp: kind === 'proper'
              ? translated(`${fracStr} 的分子 (${numVal}) 小於分母 (${den})，所以是真分數。`, `The numerator (${numVal}) is smaller than the denominator (${den}), so ${fracStr} is a proper fraction.`)
              : kind === 'improper'
                ? translated(`${fracStr} 的分子 (${numVal}) 大於或等於分母 (${den})，所以是假分數。`, `The numerator (${numVal}) is greater than or equal to the denominator (${den}), so ${fracStr} is an improper fraction.`)
                : translated(`${fracStr} 由整數部分和真分數組成，所以是帶分數。`, `${fracStr} has a whole number and a proper fraction, so it is a mixed number.`),
            scaffold: {
              step1Hint: translated('先看有沒有整數部分；如果沒有，再比較分子和分母的大小。', 'Check for a whole-number part first; otherwise compare the numerator and denominator.'),
              visual: {
                type: 'bar-model', model: 'fraction', numerator: numVal, denominator: den, label: fracStr,
                caption: translated('分子 < 分母是真分數；分子 ≥ 分母是假分數；整數加真分數是帶分數。', 'Num < Den: proper; Num ≥ Den: improper; whole + proper: mixed.')
              },
              subSteps: [
                step(`${fracStr} 的分母是多少？`, `What is the denominator of ${fracStr}?`, den),
                {
                  ...step(`所以 ${fracStr} 是哪一種分數？`, `So what type of fraction is ${fracStr}?`, ansObj.zh),
                  acceptedAnswers: [ansObj.en]
                }
              ]
            }
          };
        }
        // Pick-the-matching-fraction mode
        const properEx = `${rnd(1, den - 1)}/${den}`;
        const improperEx = `${rnd(den, den * 2 + 1)}/${den}`;
        const mixedEx = `${rnd(1, 3)} ${rnd(1, den - 1)}/${den}`;
        const decEx = `0.${rnd(1, 9)}`;
        const correctStr = kind === 'proper' ? properEx : kind === 'improper' ? improperEx : mixedEx;
        const pool = [properEx, improperEx, mixedEx, decEx];
        const opts = shuffle(pool).map(v => ({ zh: v, en: v, v }));
        const parsed = parseFractionValue(correctStr) || { n: 1, d: den };
        return {
          subType: 'm10_frac_type', tier: 1,
          q: translated(`以下哪一個是${labels[kind].zh}？`, `Which of the following is a ${labels[kind].en.toLowerCase()}?`),
          keywords: [labels[kind]],
          opts, ansIdx: opts.findIndex(o => o.v === correctStr), answer: correctStr, numAns: null,
          exp: translated(`${correctStr} 符合${labels[kind].zh}的定義。`, `${correctStr} matches the definition of a ${labels[kind].en.toLowerCase()}.`),
          scaffold: {
            step1Hint: translated('真分數：分子 < 分母；假分數：分子 ≥ 分母；帶分數：整數 ＋ 真分數。', 'Proper: numerator < denominator; Improper: numerator ≥ denominator; Mixed: whole + proper fraction.'),
            visual: {
              type: 'bar-model', model: 'fraction', numerator: parsed.n, denominator: parsed.d, label: correctStr,
              caption: translated('比較分子與分母的大小，或留意是否帶有整數部分。', 'Compare numerator and denominator, or check for a whole number part.')
            },
            subSteps: [
              step(`正確選項的分母是多少？`, `What is the denominator of the matching fraction?`, parsed.d),
              step(`選出正確的${labels[kind].zh}。`, `Enter the matching ${labels[kind].en.toLowerCase()}.`, correctStr)
            ]
          }
        };
      }
      // m10_frac_visual: fraction bar / pie model
      const kind = pick(['bar', 'pie']);
      const den = pick([3, 4, 5, 6, 8]);
      const isMixed = Math.random() < 0.4;
      const whole = isMixed ? rnd(1, 2) : 0;
      const rem = pickCoprimeNumerator(den);
      const totalNum = whole * den + rem;
      const answer = isMixed ? `${whole} ${rem}/${den}` : `${rem}/${den}`;
      const svg = renderFractionVisualSVG({ kind, denominator: den, numerator: totalNum });
      const distractors = isMixed
        ? [`${whole} ${Math.max(1, (rem % (den - 1)) + 1)}/${den}`, `${whole + 1} ${rem}/${den}`, `${rem}/${den}`, `${whole} ${den - rem}/${den}`]
        : [`${den - rem}/${den}`, `${rem}/${den + 1}`, `${Math.min(den - 1, rem + 1)}/${den}`, `${Math.max(1, rem - 1)}/${den}`];
      const fracOpts = fractionOptions(answer, distractors, false);
      return {
        subType: 'm10_frac_visual', tier: 1,
        q: isMixed
          ? translated('圖中著色部分代表哪一個帶分數？', 'Which mixed number is represented by the shaded part?')
          : translated('圖中著色部分佔整個圖形的幾分之幾？', 'What fraction of the shape is shaded?'),
        keywords: [translated('著色部分', 'shaded'), translated(isMixed ? '帶分數' : '幾分之幾', isMixed ? 'mixed number' : 'fraction')],
        svgBi: { zh: svg, en: svg },
        ...fracOpts,
        exp: isMixed
          ? translated(`每個完整圖形平分 ${den} 份，著色了 ${whole} 個完整圖形和 ${rem} 份，所以是 ${answer}。`, `Each whole has ${den} equal parts; ${whole} whole(s) and ${rem} extra part(s) are shaded, giving ${answer}.`)
          : translated(`圖形平分為 ${den} 等份，其中 ${rem} 份著色，所以是 ${answer}。`, `The whole is split into ${den} equal parts and ${rem} are shaded, giving ${answer}.`),
        scaffold: {
          step1Hint: translated(`先數一個完整圖形被平分成多少等份（分母），再數共有多少著色部分。`, 'Count the equal parts in one whole (denominator), then count the shaded parts.'),
          visual: {
            type: 'bar-model', model: 'fraction', numerator: totalNum, denominator: den, label: `?/${den}`,
            caption: translated('先確定每 1 份的大小（分母），再點算著色份數（分子）。', 'Identify the equal parts per whole (denominator), then count the shaded parts.')
          },
          subSteps: [
            step('一個完整圖形被平分成幾等份（分母）？', 'How many equal parts make one whole (denominator)?', den),
            step('寫出著色部分代表的分數。', 'Write the fraction shown by the shaded parts.', answer)
          ]
        }
      };
    }

    if (level === 2) {
      if (Math.random() < 0.5) {
        // m10_frac_convert: improper <-> mixed
        const den = pick([3, 4, 5, 6, 7, 8, 9]);
        const whole = rnd(1, 4);
        const rem = pickCoprimeNumerator(den);
        const impNum = whole * den + rem;
        const mixedStr = `${whole} ${rem}/${den}`;
        const impStr = `${impNum}/${den}`;
        if (Math.random() < 0.5) {
          const fracOpts = fractionOptions(mixedStr, [
            `${whole + 1} ${rem}/${den}`,
            `${rem} ${whole}/${den}`,
            `${whole} ${Math.max(1, (rem % (den - 1)) + 1)}/${den}`,
            `${Math.max(1, whole - 1)} ${rem}/${den}`
          ], false);
          return {
            subType: 'm10_frac_convert', tier: 2,
            q: translated(`把假分數 ${impStr} 化成帶分數。`, `Convert the improper fraction ${impStr} to a mixed number.`),
            keywords: [translated(impStr, impStr), translated('帶分數', 'mixed number')],
            ...fracOpts,
            exp: translated(`${impNum} ÷ ${den} = ${whole} 餘 ${rem}，所以 ${impStr} = ${mixedStr}。`, `${impNum} ÷ ${den} = ${whole} remainder ${rem}, so ${impStr} = ${mixedStr}.`),
            scaffold: {
              step1Hint: translated(`用分子 ${impNum} 除以分母 ${den}：商是整數部分，餘數是新分子。`, `Divide numerator ${impNum} by denominator ${den}: quotient is the whole part, remainder is the new numerator.`),
              visual: {
                type: 'bar-model', model: 'fraction', numerator: impNum, denominator: den, label: impStr,
                caption: translated(`每 ${den} 份組成 1 個整數；看看共有幾個整數和餘下幾份。`, `Every ${den} parts make 1 whole; count the wholes and leftover parts.`)
              },
              subSteps: [
                step(`${impNum} ÷ ${den} 的商（整數部分）是多少？`, `What is the quotient (whole part) of ${impNum} ÷ ${den}?`, whole),
                step(`餘數（新分子）是多少？`, `What is the remainder (new numerator)?`, rem),
                step(`寫出帶分數：`, `Write the mixed number:`, mixedStr)
              ]
            }
          };
        }
        const fracOpts = fractionOptions(impStr, [
          `${whole * den + 1}/${den}`,
          `${whole + rem}/${den}`,
          `${impNum + den}/${den}`,
          `${Math.max(1, impNum - 1)}/${den}`
        ], false);
        return {
          subType: 'm10_frac_convert', tier: 2,
          q: translated(`把帶分數 ${mixedStr} 化成假分數。`, `Convert the mixed number ${mixedStr} to an improper fraction.`),
          keywords: [translated(mixedStr, mixedStr), translated('假分數', 'improper fraction')],
          ...fracOpts,
          exp: translated(`(${whole} × ${den} + ${rem}) / ${den} = ${impStr}。`, `(${whole} × ${den} + ${rem}) / ${den} = ${impStr}.`),
          scaffold: {
            step1Hint: translated(`假分數的分子 ＝ 整數 × 分母 ＋ 分子，分母保持不變 (${den})。`, `Improper numerator = whole × denominator + numerator, keeping denominator ${den}.`),
            visual: {
              type: 'bar-model', model: 'fraction', numerator: impNum, denominator: den, label: mixedStr,
              caption: translated(`把 ${whole} 個整數全部切成分母 ${den} 份，再加上 ${rem} 份。`, `Split ${whole} whole(s) into ${den}ths each, then add ${rem} more.`)
            },
            subSteps: [
              step(`先算整數部分共有多少份：${whole} × ${den} = ?`, `Parts in the whole number: ${whole} × ${den} = ?`, whole * den),
              step(`再加上原有分子 ${rem}：${whole * den} + ${rem} = ?`, `Add the numerator ${rem}: ${whole * den} + ${rem} = ?`, impNum),
              step(`寫出假分數：`, `Write the improper fraction:`, impStr)
            ]
          }
        };
      }
      // m10_frac_expand: expand or simplify
      const b = pick([3, 4, 5, 6, 7, 8, 9]);
      const a = pickCoprimeNumerator(b);
      const k = rnd(2, 5);
      const bigA = a * k, bigB = b * k;
      if (Math.random() < 0.5) {
        const askNum = Math.random() < 0.5;
        const answer = String(askNum ? bigA : bigB);
        const eqStr = askNum ? `${a}/${b} = ?/${bigB}` : `${a}/${b} = ${bigA}/?`;
        return {
          subType: 'm10_frac_expand', tier: 2,
          q: translated(`等值分數擴分：${eqStr}，？是多少？`, `Equivalent fractions: ${eqStr}. What is ?`),
          keywords: [translated('擴分', 'Equivalent'), translated(eqStr, eqStr)],
          ...options(answer, [String(Number(answer) + k), String(Math.max(1, Number(answer) - k)), String(askNum ? a + (bigB - b) : b + (bigA - a))]),
          numAns: null,
          exp: translated(`分子和分母同時乘 ${k}：${a}×${k}/${b}×${k} = ${bigA}/${bigB}，所以 ？= ${answer}。`, `Multiply numerator and denominator by ${k}: ${a}×${k}/${b}×${k} = ${bigA}/${bigB}, so ? = ${answer}.`),
          scaffold: {
            step1Hint: translated('比較已知的分子或分母乘了多少倍，另一邊也要乘相同的倍數。', 'Find what multiplier was used on the known term, then multiply the other term by the same number.'),
            visual: {
              type: 'bar-model', model: 'fraction', numerator: a, denominator: b, label: `${a}/${b} = ${bigA}/${bigB}`,
              caption: translated('擴分時，分子和分母同乘一個非零數，分數大小不變。', 'Multiplying top and bottom by the same number keeps the fraction value equal.')
            },
            subSteps: [
              step(`${askNum ? `分母由 ${b} 變成 ${bigB}` : `分子由 ${a} 變成 ${bigA}`}，乘了多少倍？`, `${askNum ? `Denominator went from ${b} to ${bigB}` : `Numerator went from ${a} to ${bigA}`}. Multiply by what?`, k),
              step(`${askNum ? `${a} × ${k}` : `${b} × ${k}`} = ?`, `${askNum ? `${a} × ${k}` : `${b} × ${k}`} = ?`, answer)
            ]
          }
        };
      }
      const answer = `${a}/${b}`;
      const fracOpts = fractionOptions(answer, [
        `${a}/${b + 1}`,
        `${Math.max(1, a - 1)}/${b}`,
        `${Math.min(b - 1, a + 1)}/${b}`,
        `${a}/${Math.max(2, b - 1)}`
      ], false);
      return {
        subType: 'm10_frac_expand', tier: 2,
        q: translated(`把分數 ${bigA}/${bigB} 約成最簡分數。`, `Simplify ${bigA}/${bigB} to its lowest terms.`),
        keywords: [translated(`${bigA}/${bigB}`, `${bigA}/${bigB}`), translated('最簡分數', 'lowest terms')],
        ...fracOpts,
        exp: translated(`分子與分母同除以最大公因數 ${k}：(${bigA}÷${k}) / (${bigB}÷${k}) = ${answer}。`, `Divide numerator and denominator by H.C.F. ${k}: (${bigA}÷${k}) / (${bigB}÷${k}) = ${answer}.`),
        scaffold: {
          step1Hint: translated(`先找出 ${bigA} 和 ${bigB} 的最大公因數，再把分子和分母同除以該數。`, `Find the H.C.F. of ${bigA} and ${bigB}, then divide both numerator and denominator by it.`),
          visual: {
            type: 'bar-model', model: 'fraction', numerator: bigA, denominator: bigB, label: `${bigA}/${bigB}`,
            caption: translated('約分時，分子和分母同除以最大公因數，直至互質。', 'Divide top and bottom by their H.C.F. until no common factor > 1 remains.')
          },
          subSteps: [
            step(`${bigA} 和 ${bigB} 的最大公因數是多少？`, `What is the H.C.F. of ${bigA} and ${bigB}?`, k),
            step(`把 ${bigA}/${bigB} 約成最簡分數：`, `Simplify ${bigA}/${bigB} to lowest terms:`, answer)
          ]
        }
      };
    }

    // Tier 3: same-denominator add/sub (with carrying/borrowing/simplifying) & word problems
    if (Math.random() < 0.55) {
      const den = pick([4, 5, 6, 8, 9, 10, 12]);
      const isAdd = Math.random() < 0.5;
      if (isAdd) {
        const w1 = rnd(0, 1);
        const n1 = rnd(2, den - 1);
        const n2 = rnd(Math.max(1, den - n1), den - 1); // ensures carrying/whole >= 1
        const totalNum = w1 * den + n1 + n2;
        const answer = formatMixedFraction(totalNum, den);
        const leftStr = w1 > 0 ? `${w1} ${n1}/${den}` : `${n1}/${den}`;
        const rightStr = `${n2}/${den}`;
        const fracOpts = fractionOptions(answer, [
          formatMixedFraction(totalNum + 1, den),
          formatMixedFraction(Math.max(1, totalNum - 1), den),
          `${n1 + n2}/${den * 2}`,
          formatMixedFraction(totalNum + den, den)
        ], false);
        return {
          subType: 'm10_frac_addsub', tier: 3,
          q: translated(`計算：${leftStr} + ${rightStr} = ?（答案化成最簡分數或帶分數）`, `Calculate: ${leftStr} + ${rightStr} = ? (Give your answer in simplest form)`),
          keywords: [translated(leftStr, leftStr), translated(rightStr, rightStr), translated('最簡', 'simplest')],
          ...fracOpts,
          exp: translated(`分母不變，分子相加得 ${totalNum}/${den}，化簡後是 ${answer}。`, `Keep denominator ${den} and add numerators to get ${totalNum}/${den} = ${answer}.`),
          scaffold: {
            step1Hint: translated(`同分母分數相加，分母 (${den}) 不變，只把分子相加，再化簡或進位成帶分數。`, `For like denominators (${den}), add the numerators, then convert/simplify.`),
            visual: {
              type: 'bar-model', model: 'fraction', numerator: totalNum, denominator: den, label: `${totalNum}/${den}`,
              caption: translated(`先算同分母分子總和 (${totalNum}/${den})，再進位與約簡。`, `Find total ${den}ths (${totalNum}/${den}), then carry wholes and simplify.`)
            },
            subSteps: [
              step(`分母保持 ${den}，相加後的總分子是多少？`, `Keeping denominator ${den}, what is the total numerator?`, totalNum),
              step(`把 ${totalNum}/${den} 化成最簡帶分數或整數：`, `Write ${totalNum}/${den} in simplest form:`, answer)
            ]
          }
        };
      }
      // Subtraction with borrowing from 1 whole or mixed number
      const w1 = rnd(1, 2);
      const n1 = Math.random() < 0.45 ? 0 : rnd(1, den - 2);
      const n2 = rnd(n1 + 1, den - 1);
      const leftTotal = w1 * den + n1;
      const resNum = leftTotal - n2;
      const answer = formatMixedFraction(resNum, den);
      const leftStr = n1 > 0 ? `${w1} ${n1}/${den}` : String(w1);
      const rightStr = `${n2}/${den}`;
      const fracOpts = fractionOptions(answer, [
        formatMixedFraction(resNum + 1, den),
        formatMixedFraction(Math.max(1, resNum - 1), den),
        formatMixedFraction(resNum + den, den),
        `${Math.max(1, n2 - n1)}/${den}`
      ], false);
      return {
        subType: 'm10_frac_addsub', tier: 3,
        q: translated(`計算：${leftStr} − ${rightStr} = ?（答案化成最簡分數或帶分數）`, `Calculate: ${leftStr} − ${rightStr} = ? (Give your answer in simplest form)`),
        keywords: [translated(leftStr, leftStr), translated(rightStr, rightStr), translated('最簡', 'simplest')],
        ...fracOpts,
        exp: translated(`把 ${leftStr} 化作 ${leftTotal}/${den}，減去 ${rightStr} 得 ${resNum}/${den} = ${answer}。`, `Rewrite ${leftStr} as ${leftTotal}/${den}, subtract ${rightStr} to get ${resNum}/${den} = ${answer}.`),
        scaffold: {
          step1Hint: translated(`先從整數借 1 化成 ${den}/${den}（${leftStr} = ${leftTotal}/${den}），再把分子相減。`, `Borrow 1 as ${den}/${den} (${leftStr} = ${leftTotal}/${den}), then subtract numerators.`),
          visual: {
            type: 'bar-model', model: 'fraction', numerator: resNum, denominator: den, label: `${leftTotal}/${den} − ${n2}/${den}`,
            caption: translated(`把 1 個整數換成 ${den}/${den} 再相減，最後記得約簡。`, `Trade 1 whole for ${den}/${den}, subtract, then simplify.`)
          },
          subSteps: [
            step(`把 ${leftStr} 化成分母 ${den} 的假分數，分子是多少？`, `Write ${leftStr} over ${den}: what is the numerator?`, leftTotal),
            step(`分子相減：${leftTotal} − ${n2} = ?`, `Subtract numerators: ${leftTotal} − ${n2} = ?`, resNum),
            step(`把 ${resNum}/${den} 化成最簡形式：`, `Write ${resNum}/${den} in simplest form:`, answer)
          ]
        }
      };
    }
    // m10_frac_word: HK P4 fraction word problems
    const den = pick([4, 6, 8, 10, 12]);
    const wType = rnd(0, 2);
    if (wType === 0) {
      const a = rnd(2, den - 1), b = rnd(Math.max(2, den - a), den - 1);
      const totalNum = a + b, answer = formatMixedFraction(totalNum, den);
      const fracOpts = fractionOptions(answer, [
        formatMixedFraction(totalNum + 1, den),
        formatMixedFraction(Math.max(1, totalNum - 1), den),
        `${a + b}/${den * 2}`
      ], false);
      return {
        subType: 'm10_frac_word', tier: 3,
        q: translated(`紅絲帶長 ${a}/${den} 米，藍絲帶長 ${b}/${den} 米。兩條絲帶合共長多少米？（以最簡形式表示）`, `A red ribbon is ${a}/${den} m long and a blue ribbon is ${b}/${den} m long. What is their total length in metres? (Simplest form)`),
        keywords: [translated(`${a}/${den}`, `${a}/${den}`), translated(`${b}/${den}`, `${b}/${den}`), translated('合共', 'total')],
        ...fracOpts,
        exp: translated(`${a}/${den} + ${b}/${den} = ${totalNum}/${den} = ${answer} 米。`, `${a}/${den} + ${b}/${den} = ${totalNum}/${den} = ${answer} m.`),
        scaffold: {
          step1Hint: translated('求「合共」長度用加法；分母相同時，把分子相加後化簡。', '"Total length" means addition; add numerators with the same denominator, then simplify.'),
          visual: {
            type: 'bar-model', model: 'fraction', numerator: totalNum, denominator: den, label: `${a}/${den} + ${b}/${den}`,
            caption: translated('兩條絲帶接在一起就是把兩個同分母分數相加。', 'Joining the two ribbons means adding the two like fractions.')
          },
          subSteps: [
            step(`分子相加：${a} + ${b} = ?`, `Add numerators: ${a} + ${b} = ?`, totalNum),
            step(`把 ${totalNum}/${den} 化成最簡帶分數或整數：`, `Write ${totalNum}/${den} in simplest form:`, answer)
          ]
        }
      };
    }
    if (wType === 1) {
      const a = rnd(1, den - 2), b = rnd(a + 1, den - 1);
      const startNum = den + a, resNum = startNum - b, answer = formatMixedFraction(resNum, den);
      const fracOpts = fractionOptions(answer, [
        formatMixedFraction(resNum + 1, den),
        formatMixedFraction(Math.max(1, resNum - 1), den),
        formatMixedFraction(startNum + b, den)
      ], false);
      return {
        subType: 'm10_frac_word', tier: 3,
        q: translated(`水壺原有 1 ${a}/${den} 升果汁，志華喝了 ${b}/${den} 升後，還餘多少升？（以最簡形式表示）`, `A jug has 1 ${a}/${den} L of juice. After Sam drinks ${b}/${den} L, how many litres remain? (Simplest form)`),
        keywords: [translated(`1 ${a}/${den}`, `1 ${a}/${den}`), translated(`${b}/${den}`, `${b}/${den}`), translated('還餘', 'remain')],
        ...fracOpts,
        exp: translated(`1 ${a}/${den} − ${b}/${den} = ${startNum}/${den} − ${b}/${den} = ${resNum}/${den} = ${answer} 升。`, `1 ${a}/${den} − ${b}/${den} = ${startNum}/${den} − ${b}/${den} = ${resNum}/${den} = ${answer} L.`),
        scaffold: {
          step1Hint: translated(`先將 1 ${a}/${den} 化成假分數 ${startNum}/${den}，再減去 ${b}/${den}。`, `Convert 1 ${a}/${den} to ${startNum}/${den}, then subtract ${b}/${den}.`),
          visual: {
            type: 'bar-model', model: 'fraction', numerator: resNum, denominator: den, label: `${startNum}/${den} − ${b}/${den}`,
            caption: translated('原有果汁減去喝掉的部分，記得約簡成最簡分數。', 'Subtract the amount drunk from the starting amount, then simplify.')
          },
          subSteps: [
            step(`1 ${a}/${den} 化成假分數，分子是多少？`, `Convert 1 ${a}/${den} to an improper fraction: numerator?`, startNum),
            step(`餘下多少升（最簡形式）？`, `How many litres remain (simplest form)?`, answer)
          ]
        }
      };
    }
    const eaten1 = rnd(1, Math.floor(den / 2) - 1);
    const eaten2 = rnd(1, Math.floor(den / 2));
    const eatenSum = eaten1 + eaten2;
    const remNum = den - eatenSum;
    const answer = formatMixedFraction(remNum, den);
    const fracOpts = fractionOptions(answer, [
      formatMixedFraction(eatenSum, den),
      formatMixedFraction(remNum + 1, den),
      formatMixedFraction(Math.max(1, remNum - 1), den)
    ], false);
    return {
      subType: 'm10_frac_word', tier: 3,
      q: translated(`一個薄餅平分成 ${den} 塊，哥哥吃了 ${eaten1}/${den} 個，妹妹吃了 ${eaten2}/${den} 個，還餘下幾分之幾個薄餅？（最簡分數）`, `A pizza has ${den} equal slices. Brother eats ${eaten1}/${den} and sister eats ${eaten2}/${den}. What fraction of the pizza is left? (Simplest form)`),
      keywords: [translated(`${eaten1}/${den}`, `${eaten1}/${den}`), translated(`${eaten2}/${den}`, `${eaten2}/${den}`), translated('餘下', 'left')],
      ...fracOpts,
      exp: translated(`兩人共吃 ${eatenSum}/${den} 個，餘下 1 − ${eatenSum}/${den} = ${remNum}/${den} = ${answer} 個。`, `Together they ate ${eatenSum}/${den}; remaining = 1 − ${eatenSum}/${den} = ${remNum}/${den} = ${answer}.`),
      scaffold: {
        step1Hint: translated('先算兩人合共吃了多少，再用 1 個薄餅減去已吃的部分。', 'Add the two eaten fractions first, then subtract from 1 whole pizza.'),
        visual: {
          type: 'bar-model', model: 'fraction', numerator: remNum, denominator: den, label: `1 − ${eatenSum}/${den}`,
          caption: translated(`1 個薄餅 = ${den}/${den}，減去合共吃掉的 ${eatenSum}/${den}。`, `1 whole pizza = ${den}/${den}; subtract the ${eatenSum}/${den} eaten.`)
        },
        subSteps: [
          step(`兩人合共吃了多少塊（分子）？`, `How many slices did they eat in total (numerator)?`, eatenSum),
          step(`還餘下多少塊（分子）？`, `How many slices are left (numerator)?`, remNum),
          step(`餘下薄餅寫成最簡分數：`, `Write the remaining fraction in simplest form:`, answer)
        ]
      }
    };
  },

  m11(tier = 0) {
    const level = [1, 2, 3].includes(tier) ? tier : rnd(1, 3);
    if (level === 1) {
      const whole = rnd(1, 8), tenths = rnd(0, 9), hundredths = rnd(0, 9);
      const value = `${whole}.${tenths}${hundredths}`;
      const askTenths = Math.random() < 0.5;
      const digit = askTenths ? tenths : hundredths;
      const place = askTenths ? '十分位' : '百分位';
      const placeEn = askTenths ? 'tenths' : 'hundredths';
      const answer = String(digit);
      return mixedQuestion({
        subType: 'm11_dec_place', tier: 1,
        zh: `小數 ${value} 中，${place}上的數字是多少？`,
        en: `In ${value}, what digit is in the ${placeEn} place?`,
        answer, distractors: [String((digit + 1) % 10), String((digit + 3) % 10), String((digit + 7) % 10)],
        keywords: translated(`${value} ${place}`, `${value} ${placeEn} place`),
        visual: { type: 'place-value-chart', values: [String(whole), String(tenths), String(hundredths)] },
        subSteps: [
          step(`先看小數點右邊第 1 位是十分位；${value} 的十分位數字是？`, `The 1st digit after the decimal point is tenths. In ${value}, which digit is it?`, tenths),
          step(`再看第 2 位是百分位；${value} 的百分位數字是？`, `The 2nd digit after the decimal point is hundredths. Which digit is it?`, hundredths)
        ],
        exp: { zh: `${value} 的十分位是 ${tenths}，百分位是 ${hundredths}。`, en: `In ${value}, the tenths digit is ${tenths} and the hundredths digit is ${hundredths}.` }
      });
    }
    if (level === 2) {
      if (Math.random() < 0.55) {
        const denominator = pick([10, 100]);
        const numerator = rnd(1, denominator - 1);
        const decimal = denominator === 10 ? `0.${numerator}` : `0.${String(numerator).padStart(2, '0')}`;
        const fractionFirst = Math.random() < 0.5;
        const divisor = greatestCommonDivisor(numerator, denominator);
        const simplifiedNumerator = numerator / divisor;
        const simplifiedDenominator = denominator / divisor;
        const answer = `${simplifiedNumerator}/${simplifiedDenominator}`;
        if (fractionFirst) {
          const fraction = `${numerator}/${denominator}`;
          const decimalAnswer = Number(numerator / denominator).toFixed(denominator === 10 ? 1 : 2);
          const decOpts = decimalStringOptions(decimalAnswer, [
            (Number(decimalAnswer) + (denominator === 10 ? 0.1 : 0.01)).toFixed(denominator === 10 ? 1 : 2),
            Math.max(0, Number(decimalAnswer) - (denominator === 10 ? 0.1 : 0.01)).toFixed(denominator === 10 ? 1 : 2),
            (Number(decimalAnswer) + (denominator === 10 ? 0.2 : 0.02)).toFixed(denominator === 10 ? 1 : 2)
          ]);
          return {
            subType: 'm11_dec_convert', tier: 2,
            q: translated(`把分數 ${fraction} 化成小數。`, `Convert the fraction ${fraction} to a decimal.`),
            keywords: translated(`${fraction} 小數`, `${fraction} decimal`),
            ...decOpts,
            exp: translated(`${fraction} 表示 ${numerator} ÷ ${denominator} = ${decimalAnswer}。`, `${fraction} means ${numerator} ÷ ${denominator} = ${decimalAnswer}.`),
            scaffold: {
              step1Hint: translated('分母是 10 或 100；想一想小數點後要有幾位。', 'The denominator is 10 or 100; decide how many decimal places are needed.'),
              visual: { type: 'fraction-bar', parts: denominator, filled: numerator },
              subSteps: [
                step(`分數 ${fraction} 的分母是 ${denominator}，小數點後有幾位？`, `The denominator of ${fraction} is ${denominator}. How many decimal places?`, denominator === 10 ? 1 : 2),
                step(`把 ${fraction} 化成小數。`, `Write ${fraction} as a decimal.`, decimalAnswer)
              ]
            }
          };
        }
        const wrongValues = [
          `${numerator}/${denominator * 10}`,
          `${numerator + 1}/${denominator}`,
          `${simplifiedNumerator}/${simplifiedDenominator + 1}`,
          `${Math.max(1, simplifiedNumerator - 1)}/${simplifiedDenominator}`
        ];
        const fracOpts = fractionOptions(answer, wrongValues, false);
        return {
          subType: 'm11_dec_convert', tier: 2,
          q: translated(`把小數 ${decimal} 化成最簡分數。`, `Convert ${decimal} to a fraction in simplest form.`),
          keywords: translated(`${decimal} 分數 最簡`, `${decimal} fraction simplest form`),
          ...fracOpts,
          exp: translated(`${decimal} = ${numerator}/${denominator}${answer !== `${numerator}/${denominator}` ? ` = ${answer}` : ''}。`, `${decimal} = ${numerator}/${denominator}${answer !== `${numerator}/${denominator}` ? ` = ${answer}` : ''}.`),
          scaffold: {
            step1Hint: translated('小數點後有幾位，就先看分母是 10 還是 100。', 'Use 10 or 100 as the denominator, based on the number of decimal places.'),
            visual: { type: 'fraction-bar', parts: denominator, filled: numerator },
            subSteps: [
              step(`把 ${decimal} 寫成分母 ${denominator} 的分數：分子是多少？`, `Write ${decimal} over ${denominator}: what is the numerator?`, numerator),
              step(`把 ${numerator}/${denominator} 約成最簡分數。`, `Simplify ${numerator}/${denominator} to its simplest form.`, answer)
            ]
          }
        };
      }
      const uniqueNumbers = [];
      while (uniqueNumbers.length < 4) {
        const candidate = `0.${rnd(1, 9)}${rnd(0, 9)}`;
        if (!uniqueNumbers.includes(candidate)) uniqueNumbers.push(candidate);
      }
      const sorted = uniqueNumbers.slice().sort((a, b) => Number(a) - Number(b));
      const askLargest = Math.random() < 0.5;
      const opts = shuffle(uniqueNumbers).map(value => ({ zh: value, en: value, v: value }));
      const answer = askLargest ? sorted[3] : sorted[0];
      return {
        subType: 'm11_dec_compare', tier: 2,
        q: translated(`以下哪個小數${askLargest ? '最大' : '最小'}？`, `Which decimal is the ${askLargest ? 'largest' : 'smallest'}?`),
        keywords: translated(`小數 ${askLargest ? '最大' : '最小'} 比較`, `decimal ${askLargest ? 'largest' : 'smallest'} compare`),
        opts, ansIdx: opts.findIndex(option => option.v === answer), answer, numAns: null,
        exp: translated(`先比較十分位，再比較百分位；${answer} 是${askLargest ? '最大' : '最小'}的小數。`, `Compare tenths first, then hundredths. ${answer} is the ${askLargest ? 'largest' : 'smallest'} decimal.`),
        scaffold: {
          step1Hint: translated('先把小數點對齊，比較十分位；相同時再比較百分位。', 'Line up the decimal points and compare tenths first, then hundredths.'),
          visual: { type: 'place-value-chart', values: [null, '□', '□'] },
          subSteps: [
            step(`比較選項的十分位，${askLargest ? '最大' : '最小'}的十分位數字是多少？`, `Compare the tenths digits. What is the ${askLargest ? 'largest' : 'smallest'} tenths digit?`, String(Math[askLargest ? 'max' : 'min'](...uniqueNumbers.map(value => Number(value[2]))))),
            step(`十分位相同時比較百分位；正確小數是？`, `If tenths are equal, compare hundredths. Which decimal is correct?`, answer)
          ]
        }
      };
    }

    // Tier 3: m11_dec_cards (digit cards / 3-decimal ordering) & m11_dec_units (HKD & length conversion)
    if (Math.random() < 0.5) {
      if (Math.random() < 0.55) {
        const digits = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 3);
        const asc = digits.slice().sort((a, b) => a - b);
        const desc = asc.slice().reverse();
        const askLargest = Math.random() < 0.5;
        const chosen = askLargest ? desc : asc;
        const answer = `${chosen[0]}.${chosen[1]}${chosen[2]}`;
        const perms = [
          `${chosen[0]}.${chosen[2]}${chosen[1]}`,
          `${chosen[1]}.${chosen[0]}${chosen[2]}`,
          `${chosen[2]}.${chosen[1]}${chosen[0]}`,
          `${chosen[1]}.${chosen[2]}${chosen[0]}`
        ];
        const decOpts = decimalStringOptions(answer, perms);
        return {
          subType: 'm11_dec_cards', tier: 3,
          q: translated(`用數字卡 ${digits.join('、')} 各一次，組成${askLargest ? '最大' : '最小'}的兩位小數是多少？`, `Using digit cards ${digits.join(', ')} once each, what is the ${askLargest ? 'largest' : 'smallest'} 2-decimal-place number?`),
          keywords: [translated('數字卡', 'digit cards'), translated(askLargest ? '最大' : '最小', askLargest ? 'largest' : 'smallest')],
          ...decOpts,
          exp: translated(`把${askLargest ? '最大' : '最小'}的數字放在個位 (${chosen[0]})，接著十分位 (${chosen[1]})、百分位 (${chosen[2]})，得到 ${answer}。`, `Place the ${askLargest ? 'largest' : 'smallest'} digit in ones (${chosen[0]}), then tenths (${chosen[1]}) and hundredths (${chosen[2]}): ${answer}.`),
          scaffold: {
            step1Hint: translated(`要組成${askLargest ? '最大' : '最小'}的小數，先把${askLargest ? '最大' : '最小'}的數字卡放在個位！`, `To form the ${askLargest ? 'largest' : 'smallest'} decimal, put the ${askLargest ? 'largest' : 'smallest'} digit in the ones place first!`),
            visual: { type: 'place-value-chart', values: [String(chosen[0]), String(chosen[1]), String(chosen[2])] },
            subSteps: [
              step(`個位應放哪張數字卡？`, `Which card goes in the ones place?`, chosen[0]),
              step(`十分位應放哪張數字卡？`, `Which card goes in the tenths place?`, chosen[1]),
              step(`組成的兩位小數是多少？`, `What is the 2-decimal-place number?`, answer)
            ]
          }
        };
      }
      // 3-decimal ordering (find the middle decimal among 3 mixed 1dp/2dp decimals)
      const whole = rnd(1, 5), t = rnd(2, 7);
      const trio = [`${whole}.${t}`, `${whole}.${t - 1}${rnd(4, 9)}`, `${whole}.${t}${rnd(1, 9)}`];
      const shuffledTrio = shuffle(trio);
      const sorted = trio.slice().sort((a, b) => Number(a) - Number(b));
      const middle = sorted[1];
      const extra = `${whole}.${Math.min(9, t + 1)}`;
      const opts = shuffle([...trio, extra]).map(v => ({ zh: v, en: v, v }));
      return {
        subType: 'm11_dec_cards', tier: 3,
        q: translated(`把 ${shuffledTrio.join('、')} 由小至大排列，排在中間的小數是多少？`, `Arrange ${shuffledTrio.join(', ')} from smallest to largest. Which decimal is in the middle?`),
        keywords: [translated('由小至大', 'smallest to largest'), translated('中間', 'middle')],
        opts, ansIdx: opts.findIndex(o => o.v === middle), answer: middle, numAns: null,
        exp: translated(`由小至大排列：${sorted.join(' < ')}，所以中間的小數是 ${middle}。`, `Smallest to largest: ${sorted.join(' < ')}, so the middle decimal is ${middle}.`),
        scaffold: {
          step1Hint: translated('先在一位小數末尾補 0（例如 2.4 = 2.40），令所有數都有兩位小數再比較！', 'Add a trailing 0 to 1-decimal-place numbers (e.g. 2.4 = 2.40) so all have two decimal places!'),
          visual: { type: 'place-value-chart', values: [String(whole), '□', '□'] },
          subSteps: [
            step(`三個數中最小的小數是哪個？`, `Which of the three decimals is the smallest?`, sorted[0]),
            step(`排在中間的小數是多少？`, `Which decimal is in the middle?`, middle)
          ]
        }
      };
    }
    // m11_dec_units: HKD & length unit conversion
    const uMode = rnd(0, 2);
    if (uMode === 0) {
      const dollars = rnd(1, 9), cents = rnd(1, 9);
      const answer = `${dollars}.${String(cents).padStart(2, '0')}`;
      const decOpts = decimalStringOptions(answer, [`${dollars}.${cents}`, `${dollars}.${cents}5`, `0.${dollars}${cents}`]);
      return {
        subType: 'm11_dec_units', tier: 3,
        q: translated(`${dollars} 元 ${cents} 分用小數表示是多少元？`, `Express ${dollars} dollars ${cents} cents as a decimal in dollars.`),
        keywords: [translated(`${dollars} 元 ${cents} 分`, `${dollars} dollars ${cents} cents`), translated('小數', 'decimal')],
        ...decOpts,
        exp: translated(`1 元 = 100 分，${cents} 分 = 0.0${cents} 元，所以 ${dollars} 元 ${cents} 分 = ${answer} 元。`, `$1 = 100 cents, so ${cents} cents = $0.0${cents} and the total is $${answer}.`),
        scaffold: {
          step1Hint: translated('1 元 = 100 分；分位不足 10 時，十分位要寫 0 佔位！', '$1 = 100 cents; when cents < 10, write 0 in the tenths place!'),
          visual: { type: 'place-value-chart', values: [String(dollars), '0', String(cents)] },
          subSteps: [
            step('1 元等於多少分？', 'How many cents make 1 dollar?', 100),
            step(`${dollars} 元 ${cents} 分寫成小數是多少元？`, `Write ${dollars} dollars ${cents} cents in dollars:`, answer)
          ]
        }
      };
    }
    if (uMode === 1) {
      const m = rnd(1, 8), cm = rnd(1, 9);
      const answer = `${m}.${String(cm).padStart(2, '0')}`;
      const decOpts = decimalStringOptions(answer, [`${m}.${cm}`, `${m}${cm}.0`, `0.${m}${cm}`]);
      return {
        subType: 'm11_dec_units', tier: 3,
        q: translated(`${m} 米 ${cm} 厘米等於多少米？（用小數表示）`, `Convert ${m} m ${cm} cm to metres (as a decimal).`),
        keywords: [translated(`${m} 米 ${cm} 厘米`, `${m} m ${cm} cm`), translated('米', 'metres')],
        ...decOpts,
        exp: translated(`1 米 = 100 厘米，${cm} 厘米 = 0.0${cm} 米，所以合共 ${answer} 米。`, `1 m = 100 cm, so ${cm} cm = 0.0${cm} m, giving ${answer} m.`),
        scaffold: {
          step1Hint: translated('1 米 = 100 厘米；厘米寫在百分位，十分位要補 0！', '1 m = 100 cm; put single-digit cm in hundredths and 0 in tenths!'),
          visual: { type: 'place-value-chart', values: [String(m), '0', String(cm)] },
          subSteps: [
            step('1 米等於多少厘米？', 'How many cm make 1 m?', 100),
            step(`${m} 米 ${cm} 厘米等於多少米？`, `Convert ${m} m ${cm} cm to metres:`, answer)
          ]
        }
      };
    }
    const m = rnd(1, 6), tens = rnd(1, 9), ones = rnd(1, 9);
    const totalCm = m * 100 + tens * 10 + ones;
    const answer = `${m}.${tens}${ones}`;
    const decOpts = decimalStringOptions(answer, [`${m}${tens}.${ones}`, `0.${m}${tens}`, `${m}.${ones}${tens}`]);
    return {
      subType: 'm11_dec_units', tier: 3,
      q: translated(`把 ${totalCm} 厘米換算成米，用小數表示是多少米？`, `Convert ${totalCm} cm to metres as a decimal.`),
      keywords: [translated(`${totalCm} 厘米`, `${totalCm} cm`), translated('米', 'metres')],
      ...decOpts,
      exp: translated(`100 厘米 = 1 米，${totalCm} ÷ 100 = ${answer} 米。`, `100 cm = 1 m, so ${totalCm} ÷ 100 = ${answer} m.`),
      scaffold: {
        step1Hint: translated('1 米 = 100 厘米，把厘米換算成米，小數點向左移兩位！', '1 m = 100 cm, so divide by 100 (move the decimal point 2 places left)!'),
        visual: { type: 'place-value-chart', values: [String(m), String(tens), String(ones)] },
        subSteps: [
          step(`${totalCm} 厘米入面有多少個 100 厘米（整米數）？`, `How many full 100 cm (whole metres) are in ${totalCm} cm?`, m),
          step(`${totalCm} 厘米等於多少米？`, `Convert ${totalCm} cm to metres:`, answer)
        ]
      }
    };
  }
};

const keywordPatterns = {
  zh: /計算|小數|分數|十分位|百分位|括號|乘法|除法|平均|最多|最少|最大|最小|比較|位|每|共|相差|加|減|乘|除|整除|多少|多少張|多少枝|數字|(?:\d+(?:\.\d+)?(?:\s*[×÷+\-=]\s*\d+(?:\.\d+)?)?)/g,
  en: /\b(?:calculate|decimal|fraction|tenths|hundredths|brackets|multiply|multiplication|divide|division|average|largest|smallest|compare|each|total|difference|how many|how much|equal|share|pens|stickers|books|students|apples|oranges|(?:\d+(?:\.\d+)?(?:\s*[×÷+\-=]\s*\d+(?:\.\d+)?)?))\b/gi
};

function keywordsFor(question) {
  const result = [];
  for (const lang of ['zh', 'en']) {
    const stem = String(question.q?.[lang] || '');
    result.push([...new Set(stem.match(keywordPatterns[lang]) || [])]);
  }
  if (!result[0].length && question.q?.zh) result[0].push(String(question.q.zh).slice(0, 4));
  if (!result[1].length && question.q?.en) result[1].push(String(question.q.en).split(/\s+/).slice(0, 3).join(' '));
  const count = Math.max(result[0].length, result[1].length);
  return Array.from({ length: count }, (_, index) => ({
    zh: result[0][index] || '',
    en: result[1][index] || ''
  })).filter(item => item.zh || item.en);
}

export function standardizeScaffold(question, modId, firstStepHint) {
  const answer = question.numAns ?? question.opts?.[question.ansIdx]?.v ?? question.opts?.[question.ansIdx]?.zh ?? question.answer?.v ?? question.answer?.zh ?? question.answer ?? '';
  const stem = String(question.q?.zh || '');
  const arithmetic = stem.match(/(\d+(?:\.\d+)?)\s*([×÷+\-])\s*(\d+(?:\.\d+)?)/);
  let visual = { type: 'equation-skeleton', expression: arithmetic ? `${arithmetic[0]} → □` : '□' };
  let customSteps = null;
  const isHcfQuestion = modId === 'm7' && (
    question.subType === 'm7_hcf'
    || question.subType === 'm7_cfcount'
    || (question.subType === 'm7_word' && question.exp?.en?.includes('H.C.F.'))
  );
  if (isHcfQuestion) {
    const [first, second] = (stem.match(/\d+/g) || []).slice(0, 2).map(Number);
    if (Number.isInteger(first) && Number.isInteger(second)) {
      const factorsOf = value => Array.from({ length: value }, (_, index) => index + 1)
        .filter(factor => value % factor === 0);
      const firstFactors = factorsOf(first);
      const secondFactors = factorsOf(second);
      const commonFactors = firstFactors.filter(factor => secondFactors.includes(factor));
      visual = {
        type: 'factor-lists',
        numbers: [
          { value: first, factors: firstFactors },
          { value: second, factors: secondFactors }
        ],
        commonFactors
      };
      const commonFactorList = commonFactors.join(', ');
      const hcf = commonFactors.at(-1);
      const steps = [
        step(`列出 ${first} 的所有因數（用逗號分隔）。`, `List all factors of ${first} (comma-separated).`, firstFactors.join(', ')),
        step(`哪些因數同時整除 ${first} 和 ${second}？（用逗號分隔。）`, `Which factors divide both ${first} and ${second}? (Comma-separated.)`, commonFactorList)
      ];
      if (question.subType === 'm7_cfcount') {
        steps.push(step(`共有多少個共同因數？`, `How many common factors are there?`, commonFactors.length));
      } else if (question.subType === 'm7_word') {
        steps.push(step(`最多可分成多少個禮袋？`, `What is the greatest number of gift bags?`, hcf));
      } else {
        steps.push(step(`最大的共同因數是多少？`, `What is the greatest common factor?`, hcf));
      }
      customSteps = steps;
    }
  }
  if (modId === 'm9') visual = {
    type: 'bar-model',
    labels: [
      { zh: '項目數量', en: 'Item amount' },
      { zh: '每格數值', en: 'Value per unit' },
      { zh: '總數', en: 'Total' }
    ]
  };
  if (modId === 'm11' && question.subType === 'm11_dec_place') {
    const value = stem.match(/\d+\.\d+/)?.[0] || '0.00';
    visual = { type: 'place-value-chart', values: [value.split('.')[0], value.split('.')[1]?.[0], value.split('.')[1]?.[1]] };
  }
  const existing = question.scaffold || {};
  const subSteps = customSteps || (Array.isArray(existing.subSteps) && existing.subSteps.length
    ? existing.subSteps
    : [{ prompt: translated('完成這道題目，答案是多少？', 'Solve the question. What is the answer?'), answer: String(answer), isFallback: true }]);
  const scaffoldVisual = numberModules.has(modId)
    ? numberBarModel(question, modId, answer)
    : customSteps ? visual : existing.visual || visual;
  return {
    ...question,
    keywords: Array.isArray(question.keywords) && question.keywords.length
      ? question.keywords
      : (question.keywords && (question.keywords.zh || question.keywords.en)
        ? [question.keywords]
        : keywordsFor(question)),
    scaffold: {
      step1Hint: existing.step1Hint || firstStepHint || translated('先圈出題目中的數字和關鍵字，想一想應先做哪一步。', 'Identify the numbers and key words, then decide what to do first.'),
      visual: scaffoldVisual,
      subSteps
    }
  };
}

export { GEN_EXTRA };
