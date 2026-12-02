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

function makeBarQuestion() {
  const context = pick(contexts);
  const orientation = Math.random() < 0.5 ? 'vertical' : 'horizontal';
  const scaleStep = pick([1, 2, 5, 10, 50, 100]);
  const categoryCount = randInt(4, 5);
  const resolution = scaleStep % 2 === 0 ? scaleStep / 2 : scaleStep;
  const possibleValues = Array.from(
    { length: Math.floor((scaleStep * 8) / resolution) },
    (_, index) => (index + 1) * resolution
  );
  const categories = shuffle(context.categories).slice(0, categoryCount);
  const values = shuffle(possibleValues).slice(0, categoryCount);
  const targetIndices = [];
  let subType, answer, question, explanation, subSteps;

  const questionType = randInt(0, 2);
  if (questionType === 0) {
    subType = 'bar_read';
    const targetIndex = randInt(0, categoryCount - 1);
    targetIndices.push(targetIndex);
    answer = values[targetIndex];
    question = bi(
      `棒形圖中，${categories[targetIndex].zh}的數量是多少${context.unit.zh}？`,
      `How many ${context.unit.en} are shown for ${categories[targetIndex].en} in the bar chart?`
    );
    explanation = bi(
      `每格代表 ${scaleStep} ${context.unit.zh}；${categories[targetIndex].zh}的棒形表示 ${answer} ${context.unit.zh}。`,
      `Each interval represents ${scaleStep} ${context.unit.en}; the ${categories[targetIndex].en} bar shows ${answer} ${context.unit.en}.`
    );
    subSteps = [
      step(`每 1 格代表多少${context.unit.zh}？`, `How many ${context.unit.en} does one interval represent?`, scaleStep),
      step(`讀出${categories[targetIndex].zh}的數量：多少${context.unit.zh}？`, `Read the ${categories[targetIndex].en} bar. How many ${context.unit.en}?`, answer)
    ];
  } else {
    const first = randInt(0, categoryCount - 1);
    let second = randInt(0, categoryCount - 2);
    if (second >= first) second++;
    targetIndices.push(first, second);
    if (questionType === 1) {
      subType = 'bar_compare';
      if (values[first] < values[second]) [targetIndices[0], targetIndices[1]] = [targetIndices[1], targetIndices[0]];
      const [largerIndex, smallerIndex] = targetIndices;
      const difference = values[largerIndex] - values[smallerIndex];
      answer = difference;
      question = bi(
        `${categories[largerIndex].zh}的數量比${categories[smallerIndex].zh}多多少${context.unit.zh}？`,
        `How many more ${context.unit.en} are there for ${categories[largerIndex].en} than ${categories[smallerIndex].en}?`
      );
      explanation = bi(
        `${categories[largerIndex].zh}有 ${values[largerIndex]}，${categories[smallerIndex].zh}有 ${values[smallerIndex]}；相差 ${values[largerIndex]} − ${values[smallerIndex]} = ${answer} ${context.unit.zh}。`,
        `${categories[largerIndex].en}: ${values[largerIndex]}; ${categories[smallerIndex].en}: ${values[smallerIndex]}; difference: ${values[largerIndex]} − ${values[smallerIndex]} = ${answer} ${context.unit.en}.`
      );
      subSteps = [
        step(`${categories[largerIndex].zh}的數量是多少？`, `What is the value for ${categories[largerIndex].en}?`, values[largerIndex]),
        step(`${categories[smallerIndex].zh}的數量是多少？`, `What is the value for ${categories[smallerIndex].en}?`, values[smallerIndex]),
        step(`用較大的數減較小的數：${values[largerIndex]} − ${values[smallerIndex]} = ?`, `Subtract the smaller value: ${values[largerIndex]} − ${values[smallerIndex]} = ?`, answer)
      ];
    } else {
      subType = 'bar_total';
      const [firstIndex, secondIndex] = targetIndices;
      answer = values[firstIndex] + values[secondIndex];
      question = bi(
        `${categories[firstIndex].zh}和${categories[secondIndex].zh}合共有多少${context.unit.zh}？`,
        `How many ${context.unit.en} are there for ${categories[firstIndex].en} and ${categories[secondIndex].en} altogether?`
      );
      explanation = bi(
        `${categories[firstIndex].zh}有 ${values[firstIndex]}，${categories[secondIndex].zh}有 ${values[secondIndex]}；合共 ${values[firstIndex]} + ${values[secondIndex]} = ${answer} ${context.unit.zh}。`,
        `${categories[firstIndex].en}: ${values[firstIndex]}; ${categories[secondIndex].en}: ${values[secondIndex]}; total: ${values[firstIndex]} + ${values[secondIndex]} = ${answer} ${context.unit.en}.`
      );
      subSteps = [
        step(`${categories[firstIndex].zh}的數量是多少？`, `What is the value for ${categories[firstIndex].en}?`, values[firstIndex]),
        step(`${categories[secondIndex].zh}的數量是多少？`, `What is the value for ${categories[secondIndex].en}?`, values[secondIndex]),
        step(`把兩項數量相加：${values[firstIndex]} + ${values[secondIndex]} = ?`, `Add both values: ${values[firstIndex]} + ${values[secondIndex]} = ?`, answer)
      ];
    }
  }

  const diagram = {
    type: 'barChart',
    orientation,
    title: context.title,
    unit: context.unit,
    scaleStep,
    axisMax: scaleStep * 10,
    categories,
    values,
    targetIndices
  };
  return {
    subType,
    q: question,
    keywords: [context.title, context.unit, ...targetIndices.map(index => categories[index])],
    ...answerOptions(answer),
    exp: explanation,
    diagram,
    scaffold: {
      step1Hint: bi(
        `先找縱軸／橫軸的刻度，確認每 1 格代表 ${scaleStep} ${context.unit.zh}，再找題目提到的項目。`,
        `Check the axis scale: one interval represents ${scaleStep} ${context.unit.en}. Then locate the named categories.`
      ),
      visual: { type: 'bar-chart-overlay', orientation, targetIndices, scaleStep },
      subSteps
    }
  };
}

export const GEN_DATA = {
  m14() {
    return makeBarQuestion();
  }
};

export default GEN_DATA;
