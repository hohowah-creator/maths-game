import { pick, randInt, shuffle } from './random-tools.js';

const bi = (zh, en) => ({ zh, en });
const step = (zh, en, answer) => ({ prompt: bi(zh, en), answer: String(answer) });

const contexts = [
  {
    title: bi('同學參加課外活動的人數', 'Students in after-school activities'),
    unit: bi('人', 'students'),
    categories: ['足球', '籃球', '游泳', '田徑', '羽毛球'].map((zh, i) =>
      bi(zh, ['Football', 'Basketball', 'Swimming', 'Athletics', 'Badminton'][i]))
  },
  {
    title: bi('圖書館各類圖書的借閱量', 'Library books borrowed by genre'),
    unit: bi('本', 'books'),
    categories: ['故事書', '科學書', '圖畫書', '歷史書', '漫畫書'].map((zh, i) =>
      bi(zh, ['Stories', 'Science', 'Picture books', 'History', 'Comics'][i]))
  },
  {
    title: bi('校園義賣各攤位的籌款額', 'Money raised by school fair stalls'),
    unit: bi('元', 'dollars'),
    categories: ['文具', '小食', '遊戲', '手作', '書籍'].map((zh, i) =>
      bi(zh, ['Stationery', 'Snacks', 'Games', 'Crafts', 'Books'][i]))
  },
  {
    title: bi('同學最喜愛的水果票數', 'Students’ favourite fruits'),
    unit: bi('票', 'votes'),
    categories: ['蘋果', '香蕉', '橙', '西瓜', '士多啤梨'].map((zh, i) =>
      bi(zh, ['Apples', 'Bananas', 'Oranges', 'Watermelons', 'Strawberries'][i]))
  },
  {
    title: bi('校運會各班所得分數', 'Sports day points by class'),
    unit: bi('分', 'points'),
    categories: ['4A 班', '4B 班', '4C 班', '4D 班', '4E 班'].map((zh, i) =>
      bi(zh, ['Class 4A', 'Class 4B', 'Class 4C', 'Class 4D', 'Class 4E'][i]))
  }
];

function answerOptions(answer) {
  const values = [answer];
  for (const offset of [1, -1, 2, -2, 5, -5, 10, -10]) {
    const candidate = answer + offset;
    if (candidate > 0 && !values.includes(candidate)) values.push(candidate);
    if (values.length === 4) break;
  }
  for (let candidate = answer + 1; values.length < 4; candidate++) {
    if (!values.includes(candidate)) values.push(candidate);
  }
  const opts = shuffle(values).map(value => ({ zh: String(value), en: String(value), v: String(value) }));
  return {
    opts,
    ansIdx: opts.findIndex(option => Number(option.v) === answer),
    answer: String(answer),
    numAns: String(answer)
  };
}

function makeBarQuestion(tier = 0) {
  const level = [1, 2, 3].includes(tier) ? tier : randInt(1, 3);
  const context = pick(contexts);
  const orientation = Math.random() < 0.5 ? 'vertical' : 'horizontal';
  const scaleStep = level === 1
    ? pick([1, 2, 5, 10])
    : level === 2
      ? pick([2, 5, 10, 50])
      : pick([10, 50, 100]);
  const divisions = level === 1 ? 6 : level === 2 ? 8 : 10;
  const axisMax = scaleStep * divisions;
  const categoryCount = level === 1 ? 4 : randInt(4, 5);
  const allowHalf = level >= 2 && scaleStep % 2 === 0;
  const resolution = allowHalf ? scaleStep / 2 : scaleStep;
  const maxUnits = Math.floor((scaleStep * Math.max(5, divisions - 1)) / resolution);
  const possibleValues = Array.from({ length: maxUnits }, (_, index) => (index + 1) * resolution);
  const categories = shuffle(context.categories).slice(0, categoryCount);
  const values = shuffle(possibleValues).slice(0, categoryCount);
  const targetIndices = [];
  let subType, answer, question, explanation, subSteps, caption, customOpts = null;

  if (level === 1) {
    const pickType = randInt(0, 2);
    if (pickType === 0 || pickType === 1) {
      subType = pickType === 0 ? 'm9_read' : 'bar_read';
      const targetIndex = randInt(0, categoryCount - 1);
      targetIndices.push(targetIndex);
      answer = values[targetIndex];
      const grids = answer / scaleStep;
      question = bi(
        `棒形圖中，「${categories[targetIndex].zh}」的數量是多少${context.unit.zh}？`,
        `How many ${context.unit.en} are shown for "${categories[targetIndex].en}" in the bar chart?`
      );
      explanation = bi(
        `每格代表 ${scaleStep} ${context.unit.zh}；「${categories[targetIndex].zh}」佔 ${grids} 格，即 ${grids} × ${scaleStep} = ${answer} ${context.unit.zh}。`,
        `Each interval represents ${scaleStep} ${context.unit.en}; "${categories[targetIndex].en}" covers ${grids} intervals: ${grids} × ${scaleStep} = ${answer} ${context.unit.en}.`
      );
      caption = bi('紅色指引線連到目標棒形的數值；數一數它佔幾格。', 'The red guide points to the target bar value. Count how many intervals it covers.');
      subSteps = [
        step(`每格代表多少${context.unit.zh}？`, `How many ${context.unit.en} does one interval represent?`, scaleStep),
        step(`「${categories[targetIndex].zh}」的棒形佔幾格？`, `How many intervals does "${categories[targetIndex].en}" cover?`, grids),
        step(`${grids} × ${scaleStep} = ?`, `${grids} × ${scaleStep} = ?`, answer)
      ];
    } else {
      subType = 'm9_ext';
      const askMax = Math.random() < 0.5;
      const targetV = askMax ? Math.max(...values) : Math.min(...values);
      const ansIdx = values.indexOf(targetV);
      targetIndices.push(ansIdx);
      const opts = categories.map(c => ({ zh: c.zh, en: c.en }));
      customOpts = { opts, ansIdx, answer: opts[ansIdx], numAns: null };
      question = askMax
        ? bi('棒形圖中，哪個項目的數量最多？', 'Which item has the HIGHEST value in the bar chart?')
        : bi('棒形圖中，哪個項目的數量最少？', 'Which item has the LOWEST value in the bar chart?');
      explanation = bi(
        `「${categories[ansIdx].zh}」的數值是 ${targetV} ${context.unit.zh}，為${askMax ? '最多' : '最少'}。`,
        `"${categories[ansIdx].en}" has ${targetV} ${context.unit.en}, which is the ${askMax ? 'highest' : 'lowest'}.`
      );
      caption = bi('用同一把刻度比較每條棒形的長度，最高／最低者就是目標。', 'Compare all bar lengths on the same scale to find the highest or lowest.');
      subSteps = [
        step(`每格代表多少${context.unit.zh}？`, `How many ${context.unit.en} does one interval represent?`, scaleStep),
        step(`${askMax ? '最高' : '最低'}棒形的數值是多少？`, `What is the value of the ${askMax ? 'highest' : 'lowest'} bar?`, targetV),
        {
          ...step(`哪個項目的數量${askMax ? '最多' : '最少'}？`, `Which item has the ${askMax ? 'highest' : 'lowest'} value?`, categories[ansIdx].zh),
          acceptedAnswers: [categories[ansIdx].en]
        }
      ];
    }
  } else if (level === 2) {
    const pickType = randInt(0, 2);
    if (pickType === 0) {
      subType = 'm9_diff';
      const mx = Math.max(...values), mn = Math.min(...values);
      const maxIndex = values.indexOf(mx), minIndex = values.indexOf(mn);
      targetIndices.push(maxIndex, minIndex);
      answer = mx - mn;
      question = bi(
        `數量最多和最少的項目相差多少${context.unit.zh}？`,
        `What is the difference between the highest and lowest bars (in ${context.unit.en})?`
      );
      explanation = bi(
        `最多是「${categories[maxIndex].zh}」(${mx})，最少是「${categories[minIndex].zh}」(${mn})；相差 ${mx} − ${mn} = ${answer} ${context.unit.zh}。`,
        `Highest is ${categories[maxIndex].en} (${mx}) and lowest is ${categories[minIndex].en} (${mn}); difference: ${mx} − ${mn} = ${answer} ${context.unit.en}.`
      );
      caption = bi('比較紅色指引線標出的最高和最低棒形，再求相差。', 'Compare the highest and lowest bars marked by the red guides, then subtract.');
      subSteps = [
        step(`最高棒形（${categories[maxIndex].zh}）是多少？`, `What is the highest bar (${categories[maxIndex].en})?`, mx),
        step(`最低棒形（${categories[minIndex].zh}）是多少？`, `What is the lowest bar (${categories[minIndex].en})?`, mn),
        step(`${mx} − ${mn} = ?`, `${mx} − ${mn} = ?`, answer)
      ];
    } else if (pickType === 1) {
      subType = 'bar_compare';
      const first = randInt(0, categoryCount - 1);
      let second = randInt(0, categoryCount - 2);
      if (second >= first) second++;
      const largerIndex = values[first] > values[second] ? first : second;
      const smallerIndex = largerIndex === first ? second : first;
      targetIndices.push(largerIndex, smallerIndex);
      answer = values[largerIndex] - values[smallerIndex];
      question = bi(
        `「${categories[largerIndex].zh}」的數量比「${categories[smallerIndex].zh}」多多少${context.unit.zh}？`,
        `How many more ${context.unit.en} are there for "${categories[largerIndex].en}" than "${categories[smallerIndex].en}"?`
      );
      explanation = bi(
        `「${categories[largerIndex].zh}」有 ${values[largerIndex]}，「${categories[smallerIndex].zh}」有 ${values[smallerIndex]}；相差 ${values[largerIndex]} − ${values[smallerIndex]} = ${answer} ${context.unit.zh}。`,
        `${categories[largerIndex].en}: ${values[largerIndex]}; ${categories[smallerIndex].en}: ${values[smallerIndex]}; difference: ${values[largerIndex]} − ${values[smallerIndex]} = ${answer} ${context.unit.en}.`
      );
      caption = bi('沿紅色指引線讀出兩項數值，再用大數減小數。', 'Read both highlighted bars along the red guides, then subtract.');
      subSteps = [
        step(`「${categories[largerIndex].zh}」的數量是多少？`, `What is the value for "${categories[largerIndex].en}"?`, values[largerIndex]),
        step(`「${categories[smallerIndex].zh}」的數量是多少？`, `What is the value for "${categories[smallerIndex].en}"?`, values[smallerIndex]),
        step(`${values[largerIndex]} − ${values[smallerIndex]} = ?`, `${values[largerIndex]} − ${values[smallerIndex]} = ?`, answer)
      ];
    } else {
      subType = 'm9_sum';
      const [firstIndex, secondIndex] = shuffle(categories.map((_, idx) => idx)).slice(0, 2);
      targetIndices.push(firstIndex, secondIndex);
      answer = values[firstIndex] + values[secondIndex];
      question = bi(
        `「${categories[firstIndex].zh}」和「${categories[secondIndex].zh}」合共有多少${context.unit.zh}？`,
        `What is the total of "${categories[firstIndex].en}" and "${categories[secondIndex].en}" (in ${context.unit.en})?`
      );
      explanation = bi(
        `「${categories[firstIndex].zh}」有 ${values[firstIndex]}，「${categories[secondIndex].zh}」有 ${values[secondIndex]}；合共 ${values[firstIndex]} + ${values[secondIndex]} = ${answer} ${context.unit.zh}。`,
        `${categories[firstIndex].en}: ${values[firstIndex]}; ${categories[secondIndex].en}: ${values[secondIndex]}; total: ${values[firstIndex]} + ${values[secondIndex]} = ${answer} ${context.unit.en}.`
      );
      caption = bi('紅色指引線標出要相加的兩個棒形（留意半格數值）。', 'The red guides mark the two bars to add (watch for half-grid values).');
      subSteps = [
        step(`「${categories[firstIndex].zh}」的數量是多少？`, `What is the value for "${categories[firstIndex].en}"?`, values[firstIndex]),
        step(`「${categories[secondIndex].zh}」的數量是多少？`, `What is the value for "${categories[secondIndex].en}"?`, values[secondIndex]),
        step(`${values[firstIndex]} + ${values[secondIndex]} = ?`, `${values[firstIndex]} + ${values[secondIndex]} = ?`, answer)
      ];
    }
  } else {
    const pickType = randInt(0, 1);
    if (pickType === 0) {
      subType = 'bar_total';
      const allIndices = categories.map((_, idx) => idx);
      if (Math.random() < 0.55) {
        targetIndices.push(...allIndices);
        answer = values.reduce((sum, v) => sum + v, 0);
        question = bi(
          `棒形圖中全部 ${categoryCount} 個項目的總數量是多少${context.unit.zh}？`,
          `What is the total of all ${categoryCount} items in the bar chart (in ${context.unit.en})?`
        );
        explanation = bi(
          `全部項目總和：${values.join(' + ')} = ${answer} ${context.unit.zh}。`,
          `Total of all items: ${values.join(' + ')} = ${answer} ${context.unit.en}.`
        );
        caption = bi('逐項讀出大刻度與半格棒形的數值，再把全部項目相加。', 'Read each bar on the large scale (including half-grids), then add them all.');
        subSteps = [
          step(`先算前兩項（${categories[0].zh} ＋ ${categories[1].zh}）= ?`, `Add the first two (${categories[0].en} + ${categories[1].en}) = ?`, values[0] + values[1]),
          step(`再算其餘項目總和 = ?`, `Add the remaining items = ?`, values.slice(2).reduce((sum, v) => sum + v, 0)),
          step(`全部 ${categoryCount} 項總數是多少${context.unit.zh}？`, `What is the grand total in ${context.unit.en}?`, answer)
        ];
      } else {
        const [i1, i2, i3] = shuffle(allIndices).slice(0, 3);
        targetIndices.push(i1, i2, i3);
        answer = values[i1] + values[i2] + values[i3];
        question = bi(
          `「${categories[i1].zh}」、「${categories[i2].zh}」和「${categories[i3].zh}」合共有多少${context.unit.zh}？`,
          `What is the combined total of "${categories[i1].en}", "${categories[i2].en}" and "${categories[i3].en}"?`
        );
        explanation = bi(
          `${values[i1]} + ${values[i2]} + ${values[i3]} = ${answer} ${context.unit.zh}。`,
          `${values[i1]} + ${values[i2]} + ${values[i3]} = ${answer} ${context.unit.en}.`
        );
        caption = bi('讀出紅色指引線標出的三個大刻度棒形，再把三數相加。', 'Read the three highlighted bars on the scale, then add them together.');
        subSteps = [
          step(`先算「${categories[i1].zh}」＋「${categories[i2].zh}」= ?`, `First add "${categories[i1].en}" + "${categories[i2].en}" = ?`, values[i1] + values[i2]),
          step(`再加上「${categories[i3].zh}」(${values[i3]}) = ?`, `Then add "${categories[i3].en}" (${values[i3]}) = ?`, answer)
        ];
      }
    } else {
      subType = 'm9_sum';
      const sortedIdx = categories.map((_, idx) => idx).sort((a, b) => values[b] - values[a]);
      const [top1, top2] = sortedIdx;
      const lowest = sortedIdx.at(-1);
      targetIndices.push(top1, top2, lowest);
      const topSum = values[top1] + values[top2];
      answer = topSum - values[lowest];
      question = bi(
        `數量最多的兩項合共比數量最少的一項多多少${context.unit.zh}？`,
        `How many more ${context.unit.en} do the top two items have altogether than the lowest item?`
      );
      explanation = bi(
        `最多兩項合共 ${values[top1]} + ${values[top2]} = ${topSum}，減去最少一項 ${values[lowest]}，多 ${answer} ${context.unit.zh}。`,
        `Top two total ${values[top1]} + ${values[top2]} = ${topSum}; minus lowest (${values[lowest]}) = ${answer} ${context.unit.en}.`
      );
      caption = bi('先找出最高兩條棒形相加，再減去最低棒形的數值。', 'Add the two tallest bars first, then subtract the shortest bar.');
      subSteps = [
        step(`最高兩項（${categories[top1].zh}、${categories[top2].zh}）合共是多少？`, `What is the sum of the top two (${categories[top1].en}, ${categories[top2].en})?`, topSum),
        step(`最低一項（${categories[lowest].zh}）是多少？`, `What is the value of the lowest item (${categories[lowest].en})?`, values[lowest]),
        step(`${topSum} − ${values[lowest]} = ?`, `${topSum} − ${values[lowest]} = ?`, answer)
      ];
    }
  }

  const diagram = {
    type: 'barChart',
    orientation,
    title: context.title,
    unit: context.unit,
    scaleStep,
    divisions,
    axisMax,
    categories,
    values,
    targetIndices
  };
  return {
    subType,
    tier: level,
    q: question,
    keywords: [context.title, context.unit, ...targetIndices.slice(0, 3).map(index => categories[index])],
    ...(customOpts || answerOptions(answer)),
    exp: explanation,
    diagram,
    scaffold: {
      step1Hint: bi(
        `先確認刻度每格代表 ${scaleStep} ${context.unit.zh}，再鎖定題目提到的棒形項目。`,
        `Check the axis scale: each interval represents ${scaleStep} ${context.unit.en}. Then locate the named categories.`
      ),
      visual: { type: 'bar-chart-overlay', chart: diagram, orientation, targetIndices, scaleStep, caption },
      subSteps
    }
  };
}

export const GEN_DATA = {
  m9(tier = 0) {
    return makeBarQuestion(tier);
  }
};

export default GEN_DATA;
