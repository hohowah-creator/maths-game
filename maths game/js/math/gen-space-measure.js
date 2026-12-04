import { pick, randInt, shuffle } from './random-tools.js';

const zhDirs = {
  N: '北', NE: '東北', E: '東', SE: '東南',
  S: '南', SW: '西南', W: '西', NW: '西北'
};
const enDirs = {
  N: 'North', NE: 'North-east', E: 'East', SE: 'South-east',
  S: 'South', SW: 'South-west', W: 'West', NW: 'North-west'
};
const directions = Object.keys(zhDirs);
const directionCode = (dx, dy) => `${dy < 0 ? 'N' : dy > 0 ? 'S' : ''}${dx > 0 ? 'E' : dx < 0 ? 'W' : ''}` || 'N';
const directionOption = code => ({ zh: zhDirs[code], en: enDirs[code], v: code });
const bi = (zh, en) => ({ zh, en });

const landmarks = [
  bi('公園', 'Park'), bi('圖書館', 'Library'), bi('學校', 'School'),
  bi('車站', 'Station'), bi('廣場', 'Square'), bi('醫院', 'Hospital'),
  bi('博物館', 'Museum'), bi('泳池', 'Swimming Pool'), bi('球場', 'Sports Ground')
];

function answerOptions(answer, distractors) {
  const candidates = [answer, ...distractors];
  const unique = candidates.filter((option, index) =>
    candidates.findIndex(item => item.v === option.v) === index
  ).slice(0, 4);
  for (const direction of directions) {
    if (unique.length >= 4) break;
    if (!unique.some(option => option.v === direction)) unique.push(directionOption(direction));
  }
  const opts = shuffle(unique);
  return {
    opts,
    ansIdx: opts.findIndex(option => option.v === answer.v),
    answer: opts.find(option => option.v === answer.v),
    numAns: null
  };
}

function numericOptions(answer, distractors) {
  const values = [answer, ...distractors].map(Number);
  const unique = [...new Set(values.filter(value => Number.isInteger(value) && value > 0))].slice(0, 4);
  for (let offset = 1; unique.length < 4; offset++) {
    const candidate = answer + offset;
    if (!unique.includes(candidate)) unique.push(candidate);
  }
  const opts = shuffle(unique).map(value => ({ zh: String(value), en: String(value), v: String(value) }));
  return {
    opts,
    ansIdx: opts.findIndex(option => Number(option.v) === answer),
    answer: String(answer),
    numAns: String(answer)
  };
}

function step(zh, en, answer) {
  return { prompt: bi(zh, en), answer: String(answer) };
}

function compassDiagram(originIndex, targetIndex, rotate = null) {
  const points = landmarks.map((name, index) => ({
    x: index % 3,
    y: Math.floor(index / 3),
    name
  }));
  const origin = points[originIndex], target = points[targetIndex];
  return {
    type: rotate ? 'compass-turn' : 'compass-grid',
    points,
    origin: { x: origin.x, y: origin.y, name: origin.name },
    target: { x: target.x, y: target.y, name: target.name },
    rotate
  };
}

function directionQuestion(subType, originIndex, targetIndex) {
  const origin = landmarks[originIndex], target = landmarks[targetIndex];
  const dx = targetIndex % 3 - originIndex % 3;
  const dy = Math.floor(targetIndex / 3) - Math.floor(originIndex / 3);
  const answer = directionCode(dx, dy);
  const distractors = shuffle(directions.filter(direction => direction !== answer)).slice(0, 3).map(directionOption);
  return {
    subType,
    q: bi(`從${origin.zh}到${target.zh}要向哪個方向走？`, `Which direction do you travel from the ${origin.en} to the ${target.en}?`),
    keywords: [origin, target, bi(zhDirs[answer], enDirs[answer])],
    ...answerOptions(directionOption(answer), distractors),
    exp: bi(`由${origin.zh}所在位置指向${target.zh}，方向是${zhDirs[answer]}。`, `From the ${origin.en}, the ${target.en} is to the ${enDirs[answer]}.`),
    diagram: compassDiagram(originIndex, targetIndex),
    scaffold: {
      step1Hint: bi(`先在地圖找出「${origin.zh}」，以它作基準點，再看${target.zh}的位置。`, `Find the ${origin.en} first and use it as the reference point. Then locate the ${target.en}.`),
      visual: { type: 'compass-overlay', origin: { x: origin.x, y: origin.y }, target: { x: target.x, y: target.y }, direction: answer },
      subSteps: [
        step(`從${origin.zh}到${target.zh}，水平方向是？`, `From the ${origin.en} to the ${target.en}, what is the horizontal direction?`, dx > 0 ? '東' : dx < 0 ? '西' : '同一列'),
        step(`垂直方向是？`, `What is the vertical direction?`, dy < 0 ? '北' : dy > 0 ? '南' : '同一行'),
        step(`合起來的八個主要方向是？`, `What is the combined compass direction?`, zhDirs[answer])
      ].map((item, index) => {
        if (index === 0) item.acceptedAnswers = [dx > 0 ? 'East' : dx < 0 ? 'West' : 'same row'];
        if (index === 0 && dx === 0) item.acceptedAnswers = ['same column'];
        if (index === 1) item.acceptedAnswers = [dy < 0 ? 'North' : dy > 0 ? 'South' : 'same row'];
        if (index === 1 && dy === 0) item.acceptedAnswers = ['same row'];
        if (index === 2) item.acceptedAnswers = [enDirs[answer], answer];
        return item;
      })
    }
  };
}

function twoStepDirectionQuestion() {
  if (Math.random() < 0.5) {
    const start = pick(directions);
    const step1 = pick([1, 2, 3]), cw1 = Math.random() < 0.5;
    let step2 = pick([1, 2]), cw2 = Math.random() < 0.5;
    let netSteps = (cw1 ? step1 : -step1) + (cw2 ? step2 : -step2);
    if (netSteps % 8 === 0) { step2 = step1 === 1 ? 2 : 1; netSteps = (cw1 ? step1 : -step1) + (cw2 ? step2 : -step2); }
    const offset = directions.indexOf(start);
    const midDirection = directions[(offset + (cw1 ? step1 : -step1) + 8) % 8];
    const finalDirection = directions[(offset + netSteps + 16) % 8];
    const deg1 = step1 * 45, deg2 = step2 * 45;
    const t1Zh = cw1 ? '順時針' : '逆時針', t1En = cw1 ? 'clockwise' : 'anticlockwise';
    const t2Zh = cw2 ? '順時針' : '逆時針', t2En = cw2 ? 'clockwise' : 'anticlockwise';
    const netDeg = Math.abs(netSteps) * 45, netCw = netSteps > 0;
    const answer = directionOption(finalDirection);
    return {
      subType: 'dir_twostep',
      q: bi(
        `面向${zhDirs[start]}，先${t1Zh}轉 ${deg1}°，再${t2Zh}轉 ${deg2}° 後，面向哪個方向？`,
        `Facing ${enDirs[start]}, turn ${deg1}° ${t1En}, then ${deg2}° ${t2En}. Which direction do you face?`
      ),
      keywords: [bi(zhDirs[start], enDirs[start]), bi(`${t1Zh} ${deg1}°`, `${deg1}° ${t1En}`), bi(`${t2Zh} ${deg2}°`, `${deg2}° ${t2En}`)],
      ...answerOptions(answer, shuffle(directions.filter(d => d !== finalDirection)).slice(0, 3).map(directionOption)),
      exp: bi(
        `${zhDirs[start]} ${t1Zh}轉 ${deg1}° 到${zhDirs[midDirection]}，再${t2Zh}轉 ${deg2}° 到${zhDirs[finalDirection]}。`,
        `${enDirs[start]} ${deg1}° ${t1En} leads to ${enDirs[midDirection]}, then ${deg2}° ${t2En} leads to ${enDirs[finalDirection]}.`
      ),
      diagram: { type: 'compass-turn', points: [], origin: null, target: null, rotate: { start, end: finalDirection, degrees: netDeg, clockwise: netCw } },
      scaffold: {
        step1Hint: bi(`先算出第一步轉向後面對的方向，再進行第二步轉向！`, `Find the direction after the first turn, then apply the second turn!`),
        visual: { type: 'compass-overlay', direction: start, targetDirection: finalDirection, degrees: netDeg, clockwise: netCw },
        subSteps: [
          { ...step(`第一步：${zhDirs[start]} ${t1Zh}轉 ${deg1}° 後面向哪個方向？`, `Step 1: After turning ${deg1}° ${t1En} from ${enDirs[start]}, which direction?`, zhDirs[midDirection]), acceptedAnswers: [enDirs[midDirection], midDirection] },
          { ...step(`第二步：再${t2Zh}轉 ${deg2}° 後面向哪個方向？`, `Step 2: After turning ${deg2}° ${t2En}, which direction?`, zhDirs[finalDirection]), acceptedAnswers: [enDirs[finalDirection], finalDirection] }
        ]
      }
    };
  }
  const originIndex = randInt(0, 8);
  let targetIndex = randInt(0, 8);
  while (targetIndex === originIndex) targetIndex = randInt(0, 8);
  const origin = landmarks[originIndex], target = landmarks[targetIndex];
  const dx = targetIndex % 3 - originIndex % 3;
  const dy = Math.floor(targetIndex / 3) - Math.floor(originIndex / 3);
  const dirAB = directionCode(dx, dy);
  const dirBA = directionCode(-dx, -dy);
  const answer = directionOption(dirBA);
  return {
    subType: 'dir_twostep',
    q: bi(
      `${target.zh}在${origin.zh}的${zhDirs[dirAB]}方，那麼${origin.zh}在${target.zh}的哪個方向？`,
      `The ${target.en} is ${enDirs[dirAB]} of the ${origin.en}. Which direction is the ${origin.en} from the ${target.en}?`
    ),
    keywords: [origin, target, bi(zhDirs[dirAB], enDirs[dirAB])],
    ...answerOptions(answer, shuffle(directions.filter(d => d !== dirBA)).slice(0, 3).map(directionOption)),
    exp: bi(
      `相對方向會相反（東↔西、南↔北）：與${zhDirs[dirAB]}相反的方向是${zhDirs[dirBA]}。`,
      `Reversing the reference flips the direction (E↔W, N↔S): opposite of ${enDirs[dirAB]} is ${enDirs[dirBA]}.`
    ),
    diagram: compassDiagram(targetIndex, originIndex),
    scaffold: {
      step1Hint: bi(`留意基準點改變了！現在要從「${target.zh}」望向「${origin.zh}」，方向剛好相反！`, `Notice the reference point switched! Look from ${target.en} to ${origin.en}—it is the opposite direction!`),
      visual: { type: 'compass-overlay', origin: { x: targetIndex % 3, y: Math.floor(targetIndex / 3) }, target: { x: originIndex % 3, y: Math.floor(originIndex / 3) }, direction: dirBA },
      subSteps: [
        { ...step(`與「${zhDirs[dirAB]}」相反的方向是哪個？`, `What is the opposite direction of ${enDirs[dirAB]}?`, zhDirs[dirBA]), acceptedAnswers: [enDirs[dirBA], dirBA] }
      ]
    }
  };
}

function turnQuestion() {
  const start = pick(directions);
  const turnSteps = pick([1, 2, 3, 4, 6]);
  const clockwise = Math.random() < 0.5;
  const offset = directions.indexOf(start);
  const finalDirection = directions[(offset + (clockwise ? turnSteps : -turnSteps) + 8) % 8];
  const degrees = turnSteps * 45;
  const turnZh = clockwise ? '順時針' : '逆時針';
  const turnEn = clockwise ? 'clockwise' : 'anticlockwise';
  const answer = directionOption(finalDirection);
  return {
    subType: 'dir_turn',
    q: bi(`面向${zhDirs[start]}，${turnZh}轉 ${degrees}° 後，面向哪個方向？`, `Facing ${enDirs[start]}, which direction are you facing after turning ${degrees}° ${turnEn}?`),
    keywords: [bi(zhDirs[start], enDirs[start]), bi(`${turnZh} ${degrees}°`, `${degrees}° ${turnEn}`)],
    ...answerOptions(answer, shuffle(directions.filter(direction => direction !== finalDirection)).slice(0, 3).map(directionOption)),
    exp: bi(`每轉 45° 移動一格：${zhDirs[start]} ${turnZh} ${turnSteps} 格，得到${zhDirs[finalDirection]}。`, `Each 45° turn moves one compass point: ${turnSteps} ${turnEn} steps from ${enDirs[start]} gives ${enDirs[finalDirection]}.`),
    diagram: { type: 'compass-turn', points: [], origin: null, target: null, rotate: { start, end: finalDirection, degrees, clockwise } },
    scaffold: {
      step1Hint: bi(`先確認起始方向「${zhDirs[start]}」，再把${turnZh} ${degrees}° 換成幾個 45° 小格。`, `Start at ${enDirs[start]}. Convert the ${degrees}° turn into 45° compass steps.`),
      visual: { type: 'compass-overlay', direction: start, targetDirection: finalDirection, degrees, clockwise },
      subSteps: [
        step(`${degrees}° 等於幾個 45°？`, `How many 45° steps are in ${degrees}°?`, turnSteps),
        step(`從${zhDirs[start]}${turnZh} ${turnSteps} 格後，面向哪個方向？`, `After ${turnSteps} ${turnEn} steps from ${enDirs[start]}, which direction?`, zhDirs[finalDirection])
      ].map(item => ({ ...item, acceptedAnswers: item.answer === zhDirs[finalDirection] ? [enDirs[finalDirection], finalDirection] : [String(turnSteps)] }))
    }
  };
}

function scaffoldStep(zh, en, answer, acceptedAnswers = []) {
  return { prompt: bi(zh, en), answer: String(answer), ...(acceptedAnswers.length ? { acceptedAnswers } : {}) };
}

function m3ShapeScaffold(shape) {
  const guides = {
    sq: ['2', '四邊等長及四個直角', ['four equal sides and four right angles']],
    sq_tilt: ['2', '四邊等長及四個直角', ['four equal sides and four right angles']],
    rc: ['2', '四個直角和兩組相等的對邊', ['four right angles and equal opposite sides']],
    rh: ['2', '四邊等長', ['four equal sides']],
    pa: ['2', '兩組對邊分別平行及相等', ['two pairs of parallel and equal opposite sides']],
    tr: ['1', '只有一組對邊平行', ['only one pair of parallel sides']]
  };
  const [parallelPairs, clue, accepted] = guides[shape.id];
  return {
    step1Hint: bi(
      '先看每一組記號：相同箭嘴表示平行，相同短線表示邊長相等，小方格表示直角。',
      'Read the marks first: matching arrows show parallel sides, matching ticks show equal lengths, and small squares show right angles.'
    ),
    visual: {
      type: 'quadrilateral-analysis',
      svg: { zh: shape.svg, en: shape.svg },
      caption: shape.d,
      parallelPairs
    },
    subSteps: [
      scaffoldStep('圖中有幾組對邊平行？', 'How many pairs of opposite sides are parallel?', parallelPairs),
      scaffoldStep('這個圖形還有哪些重要特徵？', 'What other important properties does this shape have?', clue, accepted),
      scaffoldStep('根據以上特徵，這是哪一種四邊形？', 'Which quadrilateral has these properties?', shape.n.zh, [shape.n.en])
    ]
  };
}

function m3RelationScaffold(guide, answer) {
  return {
    step1Hint: guide.hint,
    visual: { type: 'quadrilateral-facts', facts: guide.facts },
    subSteps: [
      ...guide.steps.map(([zh, en, value, accepted = []]) => scaffoldStep(zh, en, value, accepted)),
      scaffoldStep(guide.final.zh, guide.final.en, answer.zh, [answer.en])
    ]
  };
}

const fact = (labelZh, labelEn, detailZh, detailEn) => ({ label: bi(labelZh, labelEn), detail: bi(detailZh, detailEn) });
const bankItem = (hint, facts, steps, final, q, a, w, e) => ({ guide: { hint, facts, steps, final }, q, a, w, e });

const M3_DIAG_BANK = [
  bankItem(
    bi('對角線連接兩個不相鄰的頂點；先數頂點，再數可連的對角線。', 'A diagonal joins two non-adjacent vertices. Count the vertices, then the diagonals.'),
    [fact('頂點', 'Vertices', '四邊形有 4 個頂點', 'A quadrilateral has 4 vertices'), fact('對角線', 'Diagonals', '每個頂點連對面 1 點', 'Each vertex joins 1 opposite vertex')],
    [['四邊形有多少個頂點？', 'How many vertices does a quadrilateral have?', 4], ['四邊形可畫多少條對角線？', 'How many diagonals can be drawn in a quadrilateral?', 2]],
    bi('哪項描述正確？', 'Which description is correct?'),
    bi('任何四邊形有多少個頂點和多少條對角線？', 'How many vertices and diagonals does any quadrilateral have?'),
    bi('4 個頂點、2 條對角線', '4 vertices, 2 diagonals'),
    [bi('4 個頂點、4 條對角線', '4 vertices, 4 diagonals'), bi('4 個頂點、1 條對角線', '4 vertices, 1 diagonal'), bi('2 個頂點、2 條對角線', '2 vertices, 2 diagonals')],
    bi('四邊形有 4 個頂點；每條對角線連接兩個相對的頂點，所以只有 2 條對角線。', 'A quadrilateral has 4 vertices; each diagonal joins a pair of opposite vertices, so there are only 2 diagonals.')
  ),
  bankItem(
    bi('想一想長方形和菱形的對角線：哪一種一定互相垂直？', 'Compare the diagonals of a rectangle and a rhombus: which pair is always perpendicular?'),
    [fact('菱形', 'Rhombus', '對角線互相垂直', 'Diagonals are perpendicular'), fact('長方形', 'Rectangle', '對角線等長', 'Diagonals are equal')],
    [['菱形的四條邊有甚麼關係？', 'How are the four sides of a rhombus related?', '相等', ['equal']], ['菱形的對角線互相垂直嗎？', 'Are the diagonals of a rhombus perpendicular?', '是', ['yes', '垂直', 'perpendicular']]],
    bi('這是哪種四邊形？', 'Which quadrilateral is it?'),
    bi('哪種四邊形的兩條對角線一定互相垂直，但長度不一定相等？', 'Which quadrilateral always has perpendicular diagonals that need not be equal in length?'),
    bi('菱形', 'Rhombus'),
    [bi('長方形', 'Rectangle'), bi('梯形', 'Trapezium'), bi('平行四邊形', 'Parallelogram')],
    bi('菱形的對角線一定互相垂直並互相平分，但長度不一定相等；長方形的對角線等長但不一定垂直。', 'A rhombus always has perpendicular diagonals that bisect each other but need not be equal; a rectangle has equal diagonals that are not always perpendicular.')
  ),
  bankItem(
    bi('長方形有四個直角，它的兩條對角線長度有甚麼關係？', 'A rectangle has four right angles. How do its two diagonals compare in length?'),
    [fact('長方形', 'Rectangle', '對角線等長、互相平分', 'Equal diagonals that bisect'), fact('菱形', 'Rhombus', '對角線不一定等長', 'Diagonals may differ in length')],
    [['長方形有幾個直角？', 'How many right angles does a rectangle have?', 4], ['長方形的兩條對角線長度相等嗎？', 'Are the two diagonals of a rectangle equal in length?', '是', ['yes', '相等', 'equal']]],
    bi('這是哪種四邊形？', 'Which quadrilateral is it?'),
    bi('哪種四邊形的兩條對角線一定等長，但不一定互相垂直？', 'Which quadrilateral always has equal diagonals that are not always perpendicular?'),
    bi('長方形', 'Rectangle'),
    [bi('菱形', 'Rhombus'), bi('梯形', 'Trapezium'), bi('平行四邊形', 'Parallelogram')],
    bi('長方形的兩條對角線一定等長並互相平分；只有當它也是正方形時，對角線才會互相垂直。', 'A rectangle always has equal diagonals that bisect each other; they are perpendicular only when it is also a square.')
  ),
  bankItem(
    bi('正方形同時是長方形和菱形，所以它的對角線具備兩者的特徵。', 'A square is both a rectangle and a rhombus, so its diagonals have both sets of properties.'),
    [fact('長方形特徵', 'Rectangle property', '對角線等長', 'Diagonals are equal'), fact('菱形特徵', 'Rhombus property', '對角線互相垂直', 'Diagonals are perpendicular')],
    [['正方形的對角線長度相等嗎？', 'Are the diagonals of a square equal?', '是', ['yes', '相等', 'equal']], ['正方形的對角線互相垂直嗎？', 'Are the diagonals of a square perpendicular?', '是', ['yes', '垂直', 'perpendicular']]],
    bi('哪項描述正確？', 'Which description is correct?'),
    bi('正方形的兩條對角線有甚麼特徵？', 'What is true about the two diagonals of a square?'),
    bi('等長並且互相垂直', 'Equal and perpendicular'),
    [bi('只是等長，不會垂直', 'Equal but never perpendicular'), bi('只是垂直，長度不等', 'Perpendicular but not equal'), bi('既不等長，也不垂直', 'Neither equal nor perpendicular')],
    bi('正方形是特別的長方形（對角線等長），也是特別的菱形（對角線互相垂直），所以兩項特徵都有。', 'A square is a special rectangle (equal diagonals) and a special rhombus (perpendicular diagonals), so it has both properties.')
  ),
  bankItem(
    bi('平行四邊形的兩組對邊分別平行；兩條對角線的交點把每條對角線分成兩段。', 'A parallelogram has two pairs of parallel sides. The diagonals cross and split each other into two parts.'),
    [fact('平行四邊形', 'Parallelogram', '對角線互相平分', 'Diagonals bisect each other'), fact('不一定', 'Not always', '等長或垂直', 'Equal or perpendicular')],
    [['平行四邊形有幾組對邊平行？', 'How many pairs of parallel sides does a parallelogram have?', 2], ['交點把每條對角線分成相等的兩段嗎？', 'Does the crossing point split each diagonal into two equal parts?', '是', ['yes', '相等', 'equal']]],
    bi('哪項描述正確？', 'Which description is correct?'),
    bi('任何平行四邊形的兩條對角線一定有甚麼關係？', 'What is always true about the two diagonals of any parallelogram?'),
    bi('互相平分', 'They bisect each other'),
    [bi('一定等長', 'They are always equal'), bi('一定互相垂直', 'They are always perpendicular'), bi('一定不會相交', 'They never meet')],
    bi('平行四邊形的對角線一定互相平分（交點是每條對角線的中點），但不一定等長，也不一定互相垂直。', 'The diagonals of a parallelogram always bisect each other, but they are not always equal or perpendicular.')
  )
];

const M3_CLASS_BANK = [
  bankItem(
    bi('逐項檢查條件：先看有幾組平行對邊，再看邊長和直角。', 'Check each condition: parallel pairs first, then side lengths and right angles.'),
    [fact('只有 1 組平行', 'Only 1 parallel pair', '屬於梯形', 'It is a trapezium'), fact('有 2 個直角', '2 right angles', '直角梯形', 'Right trapezium')],
    [['只有一組對邊平行的四邊形叫甚麼？', 'What is a quadrilateral with only one pair of parallel sides called?', '梯形', ['trapezium']], ['再加上兩個直角，最多可以有幾個直角？', 'With right angles added, what is the most right angles it can have?', 2]],
    bi('這是哪種四邊形？', 'Which quadrilateral is it?'),
    bi('一個四邊形只有一組對邊平行，並且有兩個直角。它是甚麼四邊形？', 'A quadrilateral has only one pair of parallel sides and two right angles. What is it?'),
    bi('直角梯形', 'Right trapezium'),
    [bi('長方形', 'Rectangle'), bi('正方形', 'Square'), bi('菱形', 'Rhombus')],
    bi('只有一組對邊平行，所以是梯形；有兩個直角的梯形叫直角梯形。長方形、正方形和菱形都有兩組平行對邊。', 'Only one parallel pair makes it a trapezium; with two right angles it is a right trapezium. Rectangles, squares and rhombuses have two parallel pairs.')
  ),
  bankItem(
    bi('有四個直角的四邊形，邊長不一定全部相等。', 'A quadrilateral with four right angles need not have four equal sides.'),
    [fact('四個直角', '4 right angles', '長方形或正方形', 'Rectangle or square'), fact('正方形', 'Square', '還要四邊相等', 'Also needs 4 equal sides')],
    [['四個角都是直角的四邊形，一定是長方形嗎？', 'Must a quadrilateral with four right angles be a rectangle?', '是', ['yes']], ['長方形的四條邊一定相等嗎？', 'Must a rectangle have four equal sides?', '否', ['no', '不是', '不一定']]],
    bi('為甚麼這句話不對？', 'Why is the statement wrong?'),
    bi('小明說：「這個四邊形有四個直角，所以它一定是正方形。」他錯在哪裏？', 'Ming says: "This quadrilateral has four right angles, so it must be a square." Why is he wrong?'),
    bi('它也可能是長方形', 'It could also be a rectangle'),
    [bi('正方形沒有直角', 'Squares have no right angles'), bi('梯形也有四個直角', 'Trapeziums also have 4 right angles'), bi('四個直角不能組成四邊形', '4 right angles cannot form a quadrilateral')],
    bi('四個直角只說明它是長方形（正方形是特別的長方形）；要四邊相等才一定是正方形。', 'Four right angles only show it is a rectangle (a square is a special rectangle). It must also have four equal sides to be a square.')
  ),
  bankItem(
    bi('平行四邊形要有兩組對邊平行；逐一檢查每一組中的圖形。', 'A parallelogram needs two pairs of parallel sides. Check every shape in each group.'),
    [fact('兩組平行', '2 parallel pairs', '正方形、長方形、菱形', 'Square, rectangle, rhombus'), fact('一組平行', '1 parallel pair', '梯形（排除）', 'Trapezium (rule out)')],
    [['梯形有幾組對邊平行？', 'How many pairs of parallel sides does a trapezium have?', 1], ['梯形屬於平行四邊形嗎？', 'Is a trapezium a parallelogram?', '否', ['no', '不是', '不屬於']]],
    bi('哪一組正確？', 'Which group is correct?'),
    bi('以下哪一組四邊形「全部」都屬於平行四邊形？', 'In which group are ALL the quadrilaterals parallelograms?'),
    bi('正方形、長方形、菱形', 'Square, rectangle, rhombus'),
    [bi('正方形、梯形、菱形', 'Square, trapezium, rhombus'), bi('長方形、梯形、菱形', 'Rectangle, trapezium, rhombus'), bi('梯形、正方形、長方形', 'Trapezium, square, rectangle')],
    bi('正方形、長方形和菱形都有兩組對邊平行，所以都是平行四邊形；任何一組含有梯形都要排除。', 'Squares, rectangles and rhombuses all have two parallel pairs, so they are parallelograms. Any group containing a trapezium is ruled out.')
  ),
  bankItem(
    bi('長方形要有四個直角，菱形要四邊相等；找出同時符合兩個條件的圖形。', 'A rectangle needs four right angles and a rhombus needs four equal sides. Find the shape meeting both.'),
    [fact('長方形條件', 'Rectangle rule', '四個直角', '4 right angles'), fact('菱形條件', 'Rhombus rule', '四邊相等', '4 equal sides')],
    [['同時有四個直角和四邊相等，需要幾個直角？', 'How many right angles are needed for both conditions?', 4], ['四邊相等又有四個直角的是甚麼圖形？', 'Which shape has four equal sides and four right angles?', '正方形', ['square']]],
    bi('哪個圖形同時是長方形和菱形？', 'Which shape is both a rectangle and a rhombus?'),
    bi('以下哪個圖形同時是長方形，也是菱形？', 'Which shape is both a rectangle AND a rhombus?'),
    bi('正方形', 'Square'),
    [bi('平行四邊形', 'Parallelogram'), bi('梯形', 'Trapezium'), bi('沒有這種圖形', 'No such shape')],
    bi('正方形有四個直角（符合長方形），又四邊相等（符合菱形），所以同時屬於兩者。', 'A square has four right angles (a rectangle) and four equal sides (a rhombus), so it belongs to both.')
  ),
  bankItem(
    bi('找出「錯誤」的敘述：試找一個反例。', 'Find the FALSE statement by looking for a counter-example.'),
    [fact('平行四邊形', 'Parallelogram', '不一定有直角', 'Need not have right angles'), fact('長方形', 'Rectangle', '必有四個直角', 'Must have 4 right angles')],
    [['平行四邊形一定有直角嗎？', 'Must a parallelogram have right angles?', '否', ['no', '不是', '不一定']], ['長方形一定有四個直角嗎？', 'Must a rectangle have four right angles?', '是', ['yes']]],
    bi('哪項敘述錯誤？', 'Which statement is false?'),
    bi('以下哪項關於四邊形的敘述是「錯誤」的？', 'Which statement about quadrilaterals is FALSE?'),
    bi('所有平行四邊形都是長方形', 'All parallelograms are rectangles'),
    [bi('所有正方形都是平行四邊形', 'All squares are parallelograms'), bi('所有菱形都是平行四邊形', 'All rhombuses are parallelograms'), bi('所有長方形都是平行四邊形', 'All rectangles are parallelograms')],
    bi('斜放、沒有直角的平行四邊形就是反例，所以「所有平行四邊形都是長方形」是錯的；其餘三項都正確。', 'A slanted parallelogram with no right angles is a counter-example, so "all parallelograms are rectangles" is false; the other three statements are true.')
  )
];

function m3BankQuestion(subType, bank) {
  const item = pick(bank), opts = shuffle([item.a, ...item.w]);
  return {
    subType,
    q: item.q,
    opts,
    ansIdx: opts.indexOf(item.a),
    answer: item.a,
    exp: item.e,
    scaffold: m3RelationScaffold(item.guide, item.a)
  };
}

function perimeterMissingQuestion() {
  if (Math.random() < 0.35) {
    const side = randInt(3, 15), perimeter = side * 4;
    return {
      subType: 'peri_missing',
      q: bi(`正方形的周界是 ${perimeter} 厘米，它的邊長是多少厘米？`, `A square has a perimeter of ${perimeter} cm. What is its side length?`),
      keywords: [bi('正方形', 'square'), bi('周界', 'perimeter'), bi('邊長', 'side length')],
      ...numericOptions(side, [perimeter / 2, side + 2, Math.max(1, side - 2)]),
      exp: bi(`正方形四邊相等：邊長 = ${perimeter} ÷ 4 = ${side} 厘米。`, `A square has 4 equal sides: side = ${perimeter} ÷ 4 = ${side} cm.`),
      diagram: { type: 'perimeter-rectangle', width: side, height: side, widthLabel: '?', heightLabel: '?', edgeLengths: [side, side], unit: 'cm' },
      scaffold: {
        step1Hint: bi('正方形的四條邊一樣長，周界就是 4 條相同的邊。', 'All four sides of a square are equal, so the perimeter is 4 equal sides.'),
        visual: { type: 'perimeter-overlay', highlightUnknown: true, edgeLengths: [side, side] },
        subSteps: [
          step('正方形有幾條相等的邊？', 'How many equal sides does a square have?', 4),
          step(`邊長 = ${perimeter} ÷ 4 = ? 厘米`, `Side = ${perimeter} ÷ 4 = ? cm`, side)
        ]
      }
    };
  }
  const length = randInt(6, 18), width = randInt(2, length - 1);
  const half = length + width, perimeter = half * 2;
  return {
    subType: 'peri_missing',
    q: bi(`長方形的周界是 ${perimeter} 厘米，長是 ${length} 厘米，闊是多少厘米？`, `A rectangle has a perimeter of ${perimeter} cm and a length of ${length} cm. What is its width?`),
    keywords: [bi('周界', 'perimeter'), bi(`長是 ${length} 厘米`, `length of ${length} cm`), bi('闊', 'width')],
    ...numericOptions(width, [perimeter - length, half, width + 2]),
    exp: bi(`長 + 闊 = ${perimeter} ÷ 2 = ${half}；闊 = ${half} − ${length} = ${width} 厘米。`, `Length + width = ${perimeter} ÷ 2 = ${half}; width = ${half} − ${length} = ${width} cm.`),
    diagram: { type: 'perimeter-rectangle', width: length, height: width, heightLabel: '?', edgeLengths: [length, width], unit: 'cm' },
    scaffold: {
      step1Hint: bi('周界包括兩條長和兩條闊；先求「一條長 + 一條闊」。', 'The perimeter is two lengths and two widths. Find one length + one width first.'),
      visual: { type: 'perimeter-overlay', highlightUnknown: true, edgeLengths: [length, width] },
      subSteps: [
        step(`長 + 闊 = ${perimeter} ÷ 2 = ?`, `Length + width = ${perimeter} ÷ 2 = ?`, half),
        step(`闊 = ${half} − ${length} = ? 厘米`, `Width = ${half} − ${length} = ? cm`, width)
      ]
    }
  };
}

function perimeterJoinedQuestion() {
  const vertexList = widths => widths.map(([x, y]) => [30 + x * 10, 24 + y * 10]);
  if (Math.random() < 0.5) {
    const a = randInt(5, 12), b = randInt(2, a - 2);
    const lengths = [a + b, b, b, a - b, a, a];
    const answer = 4 * a + 2 * b;
    return {
      subType: 'peri_joined',
      q: bi(`邊長 ${a} 厘米和 ${b} 厘米的兩個正方形頂邊對齊，拼成一個圖形（如圖）。這個圖形的周界是多少厘米？`, `Two squares with sides ${a} cm and ${b} cm are joined with their tops lined up (see diagram). What is the perimeter of the new shape?`),
      keywords: [bi('兩個正方形', 'Two squares'), bi('拼成', 'joined'), bi('周界', 'perimeter')],
      ...numericOptions(answer, [4 * a + 4 * b, 4 * a + b, answer + 2]),
      exp: bi(`上邊 ${a}+${b}=${a + b}，內凹直邊 ${a}−${b}=${a - b}；周界 = ${lengths.join(' + ')} = ${answer} 厘米（拼合的邊不計算）。`, `Top ${a}+${b}=${a + b}, inner side ${a}−${b}=${a - b}; perimeter = ${lengths.join(' + ')} = ${answer} cm (the joined edge is not counted).`),
      diagram: { type: 'perimeter-polygon', vertices: vertexList([[0, 0], [a + b, 0], [a + b, b], [a, b], [a, a], [0, a]]), sideLabels: ['?', String(b), '?', '?', String(a), String(a)], edgeLengths: lengths, unit: 'cm' },
      scaffold: {
        step1Hint: bi('兩個正方形拼合後，重疊的那段邊在圖形內部，不屬於周界。先求未標示的邊。', 'When the squares are joined, the shared edge is inside the shape and is not part of the perimeter. Find the unlabelled sides first.'),
        visual: { type: 'perimeter-overlay', edgeLengths: lengths },
        subSteps: [
          step(`上邊 = ${a} + ${b} = ? 厘米`, `Top side = ${a} + ${b} = ? cm`, a + b),
          step(`內凹直邊 = ${a} − ${b} = ? 厘米`, `Inner vertical side = ${a} − ${b} = ? cm`, a - b),
          step('把六條外邊相加，周界是多少厘米？', 'Add the six outside sides. What is the perimeter in cm?', answer)
        ]
      }
    };
  }
  const W = randInt(8, 16), H = randInt(6, 12), s = randInt(2, Math.min(W, H) - 3);
  const lengths = [W - s, s, s, H - s, W, H];
  const answer = 2 * (W + H);
  return {
    subType: 'peri_joined',
    q: bi(`從長 ${W} 厘米、闊 ${H} 厘米的長方形一角剪去一個邊長 ${s} 厘米的正方形（如圖）。餘下圖形的周界是多少厘米？`, `A ${s} cm square is cut from one corner of a ${W} cm by ${H} cm rectangle (see diagram). What is the perimeter of the remaining shape?`),
    keywords: [bi('剪去', 'cut'), bi('正方形', 'square'), bi('周界', 'perimeter')],
    ...numericOptions(answer, [answer - 2 * s, answer + 2 * s, answer - s]),
    exp: bi(`上邊 ${W}−${s}=${W - s}，右邊 ${H}−${s}=${H - s}；周界 = ${lengths.join(' + ')} = ${answer} 厘米，與原長方形周界相同。`, `Top ${W}−${s}=${W - s}, right ${H}−${s}=${H - s}; perimeter = ${lengths.join(' + ')} = ${answer} cm, the same as the original rectangle.`),
    diagram: { type: 'perimeter-polygon', vertices: vertexList([[0, 0], [W - s, 0], [W - s, s], [W, s], [W, H], [0, H]]), sideLabels: ['?', String(s), String(s), '?', String(W), String(H)], edgeLengths: lengths, unit: 'cm' },
    scaffold: {
      step1Hint: bi('剪去一角後，兩條新邊正好補回被剪去的長度。先求兩條未標示的邊。', 'After cutting a corner, the two new edges replace the removed lengths. Find the two unlabelled sides first.'),
      visual: { type: 'perimeter-overlay', edgeLengths: lengths },
      subSteps: [
        step(`上邊 = ${W} − ${s} = ? 厘米`, `Top side = ${W} − ${s} = ? cm`, W - s),
        step(`右邊 = ${H} − ${s} = ? 厘米`, `Right side = ${H} − ${s} = ? cm`, H - s),
        step('把六條外邊相加，周界是多少厘米？', 'Add the six outside sides. What is the perimeter in cm?', answer)
      ]
    }
  };
}

export const GEN_SPACE = {
  m3(tier) {
    const level = [1, 2, 3].includes(tier) ? tier : randInt(1, 3);
    if (level === 3) return m3BankQuestion('m3_class', M3_CLASS_BANK);
    if (level === 2 && Math.random() < 0.5) return m3BankQuestion('m3_diag', M3_DIAG_BANK);
    if (level === 2) {
      const relBank = [
        { guide: {
            hint: bi('先比較長方形和正方形的條件，逐項檢查正方形是否符合長方形的定義。', 'Compare the properties of rectangles and squares. Check each rectangle condition against a square.'),
            facts: [
              { label: bi('長方形', 'Rectangle'), detail: bi('4 個直角、兩組對邊平行', '4 right angles, 2 parallel pairs') },
              { label: bi('正方形', 'Square'), detail: bi('符合長方形條件，另有四邊等長', 'Meets rectangle rules and has 4 equal sides') }
            ],
            steps: [
              ['長方形必須有幾個直角？', 'How many right angles must a rectangle have?', 4],
              ['正方形有四個直角，符合長方形的條件嗎？', 'A square has 4 right angles. Does it meet this rectangle condition?', '符合', ['是', 'yes']]
            ],
            final: bi('哪項敘述正確？', 'Which statement is true?')
          },
          q: { zh: '以下哪項關於四邊形的敘述是正確的？', en: 'Which statement about quadrilaterals is TRUE?' },
          a: { zh: '所有正方形都是長方形', en: 'All squares are rectangles' },
          w: [{ zh: '所有長方形都是正方形', en: 'All rectangles are squares' }, { zh: '所有平行四邊形都有直角', en: 'All parallelograms have right angles' }, { zh: '梯形有兩組對邊平行', en: 'Trapeziums have 2 pairs of parallel sides' }],
          e: { zh: '正方形具備長方形「兩組對邊平行且相等、四個直角」的全部條件，所以所有正方形都是長方形。', en: 'Squares satisfy every requirement of a rectangle (2 parallel pairs & 4 right angles).' } },
        { guide: {
            hint: bi('平行四邊形有兩組對邊平行；找出只有一組平行對邊的圖形。', 'A parallelogram has 2 pairs of parallel opposite sides. Find the shape with only 1 pair.'),
            facts: [
              { label: bi('梯形', 'Trapezium'), detail: bi('1 組對邊平行', '1 parallel pair') },
              { label: bi('平行四邊形', 'Parallelogram'), detail: bi('2 組對邊平行', '2 parallel pairs') }
            ],
            steps: [
              ['梯形有幾組對邊平行？', 'How many pairs of opposite sides are parallel in a trapezium?', 1],
              ['平行四邊形有幾組對邊平行？', 'How many pairs of opposite sides are parallel in a parallelogram?', 2]
            ],
            final: bi('哪種圖形不屬於平行四邊形？', 'Which shape is not a type of parallelogram?')
          },
          q: { zh: '以下哪種四邊形「不屬於」平行四邊形的一種？', en: 'Which quadrilateral is NOT a type of parallelogram?' },
          a: { zh: '梯形', en: 'Trapezium' },
          w: [{ zh: '正方形', en: 'Square' }, { zh: '長方形', en: 'Rectangle' }, { zh: '菱形', en: 'Rhombus' }],
          e: { zh: '梯形只有一組對邊平行，而正方形、長方形和菱形都有兩組對邊平行。', en: 'A trapezium only has ONE pair of parallel sides, whereas squares, rectangles, and rhombuses have two.' } },
        { guide: {
            hint: bi('四邊相等是重要線索；再留意題目說明角已不是直角。', 'Equal sides are the key clue. Also note that the angles are no longer right angles.'),
            facts: [
              { label: bi('四邊相等', '4 equal sides'), detail: bi('可能是正方形或菱形', 'Could be a square or rhombus') },
              { label: bi('沒有直角', 'No right angles'), detail: bi('排除正方形', 'Rules out a square') }
            ],
            steps: [
              ['四邊一樣長，代表四邊有甚麼關係？', 'If all four sides have the same length, what is their relationship?', '相等', ['equal']],
              ['四邊相等但沒有直角，符合哪種四邊形的特徵？', 'Which quadrilateral has 4 equal sides but no right angles?', '菱形', ['rhombus']]
            ],
            final: bi('這個圖形會變成甚麼？', 'What shape does it become?')
          },
          q: { zh: '把一個長方形的四條邊改成一樣長，但四個角不再是直角，它會變成甚麼？', en: 'If a rectangle’s 4 sides become equal, but its angles are no longer 90°, what shape is it?' },
          a: { zh: '菱形', en: 'Rhombus' },
          w: [{ zh: '梯形', en: 'Trapezium' }, { zh: '正方形', en: 'Square' }, { zh: '三角形', en: 'Triangle' }],
          e: { zh: '四邊相等且對邊平行但沒有直角，這正是菱形的特徵。', en: 'Four equal sides with parallel opposite sides and non-right angles defines a rhombus.' } },
        { guide: {
            hint: bi('梯形的上、下底平行；一條腰垂直於底邊時，會在兩端各形成一個直角。', 'The parallel bases of a trapezium can meet a perpendicular side at both ends, creating 2 right angles.'),
            facts: [
              { label: bi('直角梯形', 'Right trapezium'), detail: bi('最多 2 個直角', 'At most 2 right angles') },
              { label: bi('3 個直角', '3 right angles'), detail: bi('必有第 4 個，成為長方形', 'Forces 4: a rectangle') }
            ],
            steps: [
              ['一條腰垂直於平行底邊時，會形成幾個直角？', 'If a side is perpendicular to the parallel bases, how many right angles form?', 2],
              ['若有三個直角，圖形會變成甚麼？', 'If a quadrilateral has 3 right angles, what does it become?', '長方形', ['rectangle']]
            ],
            final: bi('梯形最多可以有多少個直角？', 'What is the maximum number of right angles in a trapezium?')
          },
          q: { zh: '按「只有一組對邊平行」的定義，一個梯形最多可以有多少個直角？', en: 'Using the definition that a trapezium has exactly one pair of parallel sides, what is the maximum number of right angles it can have?' },
          a: { zh: '2 個直角', en: '2 right angles' },
          w: [{ zh: '1 個直角', en: '1 right angle' }, { zh: '3 個直角', en: '3 right angles' }, { zh: '4 個直角', en: '4 right angles' }],
          e: { zh: '直角梯形有一條腰垂直於上下底，因此最多有 2 個直角。四邊形若有 3 個直角，第四個也必定是直角，會成為長方形，不符合只有一組對邊平行的定義。', en: 'A right trapezium can have at most 2 right angles. Three right angles force the fourth to be right, making a rectangle, which has 2 pairs of parallel sides.' } },
        { guide: {
            hint: bi('菱形的定義是四邊等長；檢查正方形是否也符合這項條件。', 'A rhombus has 4 equal sides. Check whether a square meets that condition.'),
            facts: [
              { label: bi('菱形', 'Rhombus'), detail: bi('四邊相等、對邊平行', '4 equal sides, opposite sides parallel') },
              { label: bi('正方形', 'Square'), detail: bi('四邊相等，並有四個直角', '4 equal sides and 4 right angles') }
            ],
            steps: [
              ['正方形的四條邊有甚麼關係？', 'What is the relationship between the four sides of a square?', '相等', ['equal']],
              ['正方形符合菱形「四邊相等」的條件嗎？', 'Does a square meet the rhombus condition of 4 equal sides?', '符合', ['是', 'yes']]
            ],
            final: bi('哪項敘述正確？', 'Which statement is true?')
          },
          q: { zh: '以下哪項關於「正方形」和「菱形」的敘述是正確的？', en: 'Which statement about squares and rhombuses is TRUE?' },
          a: { zh: '所有正方形都是菱形', en: 'All squares are rhombuses' },
          w: [{ zh: '所有菱形都是正方形', en: 'All rhombuses are squares' }, { zh: '菱形一定有四個直角', en: 'Rhombuses always have 4 right angles' }, { zh: '正方形只有一組對邊平行', en: 'Squares have only 1 pair of parallel sides' }],
          e: { zh: '菱形要求「四邊相等且對邊平行」，正方形完全符合這條件，所以所有正方形都是菱形。', en: 'A rhombus requires 4 equal sides and parallel opposite sides, which every square satisfies.' } }
      ];
      const it = pick(relBank), opts = shuffle([it.a, ...it.w]);
      return {
        subType: 'm3_rel',
        q: it.q,
        opts,
        ansIdx: opts.indexOf(it.a),
        answer: it.a,
        exp: it.e,
        scaffold: m3RelationScaffold(it.guide, it.a)
      };
    }

    const shapes = [
      { id: 'sq', n: { zh: '正方形', en: 'Square' }, d: { zh: '四邊等長、四個直角、對邊平行', en: '4 equal sides, 4 right angles, parallel opposite sides' },
        svg: `<svg viewBox="0 0 200 116" class="w-48 h-28 mx-auto"><rect x="60" y="18" width="80" height="80" fill="rgba(56,189,248,0.16)" stroke="#38bdf8" stroke-width="3"/><path d="M60,30 L72,30 L72,18 M128,18 L128,30 L140,30 M60,86 L72,86 L72,98 M128,98 L128,86 L140,86" fill="none" stroke="#fbbf24" stroke-width="2"/><path d="M100,12 v12 M100,92 v12 M54,58 h12 M134,58 h12" stroke="#f472b6" stroke-width="2.2"/></svg>` },
      { id: 'sq_tilt', n: { zh: '正方形', en: 'Square' }, d: { zh: '雖然斜擺著，但四邊等長且四角都是直角', en: 'Tilted 45°, yet has 4 equal sides & 4 right angles' },
        svg: `<svg viewBox="0 0 200 116" class="w-48 h-28 mx-auto"><polygon points="100,14 144,58 100,102 56,58" fill="rgba(56,189,248,0.16)" stroke="#38bdf8" stroke-width="3"/><polyline points="93,21 100,28 107,21" fill="none" stroke="#fbbf24" stroke-width="2"/><polyline points="137,51 130,58 137,65" fill="none" stroke="#fbbf24" stroke-width="2"/><polyline points="93,95 100,88 107,95" fill="none" stroke="#fbbf24" stroke-width="2"/><polyline points="63,51 70,58 63,65" fill="none" stroke="#fbbf24" stroke-width="2"/><line x1="74" y1="32" x2="82" y2="40" stroke="#f472b6" stroke-width="2.2"/><line x1="118" y1="40" x2="126" y2="32" stroke="#f472b6" stroke-width="2.2"/><line x1="118" y1="76" x2="126" y2="84" stroke="#f472b6" stroke-width="2.2"/><line x1="74" y1="84" x2="82" y2="76" stroke="#f472b6" stroke-width="2.2"/></svg>` },
      { id: 'rc', n: { zh: '長方形', en: 'Rectangle' }, d: { zh: '兩組對邊平行且相等，並有四個直角', en: 'Opposite sides parallel & equal, 4 right angles' },
        svg: `<svg viewBox="0 0 200 116" class="w-48 h-28 mx-auto"><rect x="30" y="24" width="140" height="68" fill="rgba(56,189,248,0.16)" stroke="#38bdf8" stroke-width="3"/><path d="M30,36 L42,36 L42,24 M158,24 L158,36 L170,36 M30,80 L42,80 L42,92 M158,92 L158,80 L170,80" fill="none" stroke="#fbbf24" stroke-width="2"/><path d="M100,18 v12 M100,86 v12" stroke="#f472b6" stroke-width="2.2"/><path d="M24,55 h12 M24,61 h12 M164,55 h12 M164,61 h12" stroke="#34d399" stroke-width="2"/></svg>` },
      { id: 'rh', n: { zh: '菱形', en: 'Rhombus' }, d: { zh: '四邊等長且對邊平行，不必有直角', en: '4 equal sides & 2 parallel pairs (no right angle needed)' },
        svg: `<svg viewBox="0 0 200 116" class="w-48 h-28 mx-auto"><polygon points="100,12 162,58 100,104 38,58" fill="rgba(192,132,252,0.18)" stroke="#c084fc" stroke-width="3"/><path d="M66,31 L73,39 M134,31 L127,39 M66,85 L73,77 M134,85 L127,77" stroke="#fbbf24" stroke-width="2.4"/></svg>` },
      { id: 'pa', n: { zh: '平行四邊形', en: 'Parallelogram' }, d: { zh: '兩組對邊分別平行且相等', en: '2 pairs of parallel & equal opposite sides' },
        svg: `<svg viewBox="0 0 200 116" class="w-48 h-28 mx-auto"><polygon points="56,24 168,24 144,92 32,92" fill="rgba(52,211,153,0.16)" stroke="#34d399" stroke-width="3"/><path d="M108,19 L116,24 L108,29 M86,87 L94,92 L86,97" fill="none" stroke="#fbbf24" stroke-width="2.3"/><path d="M40,61 L46,54 L50,63 M152,61 L158,54 L162,63" fill="none" stroke="#f472b6" stroke-width="2.2"/></svg>` },
      { id: 'tr', n: { zh: '梯形', en: 'Trapezium' }, d: { zh: '只有一組對邊平行', en: 'Has ONLY one pair of parallel opposite sides' },
        svg: `<svg viewBox="0 0 200 116" class="w-48 h-28 mx-auto"><polygon points="66,24 134,24 166,92 34,92" fill="rgba(251,191,36,0.16)" stroke="#fbbf24" stroke-width="3"/><path d="M96,19 L104,24 L96,29 M96,87 L104,92 L96,97" fill="none" stroke="#38bdf8" stroke-width="2.3"/></svg>` }
    ];
    const tgt = pick(shapes);
    const uniqueNames = [
      { zh: '正方形', en: 'Square' },
      { zh: '長方形', en: 'Rectangle' },
      { zh: '菱形', en: 'Rhombus' },
      { zh: '平行四邊形', en: 'Parallelogram' },
      { zh: '梯形', en: 'Trapezium' }
    ];
    const wrongOpts = shuffle(uniqueNames.filter(x => x.zh !== tgt.n.zh)).slice(0, 3);
    const opts = shuffle([tgt.n, ...wrongOpts]);
    const bySvg = tgt.id === 'sq_tilt' || Math.random() < 0.7;
    return {
      subType: 'm3_shape',
      q: bySvg ? { zh: '根據圖中的記號，這是哪一種四邊形？', en: 'Based on the markings, which quadrilateral is this?' }
        : { zh: `哪種四邊形符合：「${tgt.d.zh}」？`, en: `Which quadrilateral has: "${tgt.d.en}"?` },
      svgBi: bySvg ? { zh: tgt.svg, en: tgt.svg } : null,
      opts, ansIdx: opts.indexOf(tgt.n), answer: tgt.n,
      exp: { zh: `${tgt.n.zh}的特徵是：${tgt.d.zh}。`, en: `A ${tgt.n.en} has: ${tgt.d.en}.` },
      scaffold: m3ShapeScaffold(tgt)
    };
  },

  m5(tier = 0) {
    const mode = tier === 1 ? 0
      : tier === 2 ? 1
      : tier === 3 ? pick([2, 3])
      : randInt(0, 3);
    if (mode === 2) return turnQuestion();
    if (mode === 3) return twoStepDirectionQuestion();
    const originIndex = randInt(0, 8);
    let targetIndex = randInt(0, 8);
    while (targetIndex === originIndex) targetIndex = randInt(0, 8);
    return directionQuestion(mode === 0 ? 'dir_basic' : 'dir_relative', originIndex, targetIndex);
  },

  m12(tier) {
    const level = [1, 2, 3].includes(tier) ? tier : randInt(1, 3);
    const mode = level === 1 ? 0 : level === 2 ? (Math.random() < 0.5 ? 1 : 3) : (Math.random() < 0.5 ? 2 : 4);
    if (mode === 3) return perimeterMissingQuestion();
    if (mode === 4) return perimeterJoinedQuestion();
    if (mode === 0) {
      const bottom = randInt(3, 12), notchW = randInt(2, 7), top = bottom + notchW;
      const right = randInt(3, 10), notchH = randInt(2, 6), left = right + notchH;
      const lengths = [top, right, notchW, notchH, bottom, left];
      const answer = lengths.reduce((sum, length) => sum + length, 0);
      return {
        subType: 'peri_poly',
        q: bi('圖中六邊形的周界是多少厘米？', 'What is the perimeter of the hexagon shown?'),
        keywords: [bi('周界', 'perimeter'), bi('厘米', 'centimetres')],
        ...numericOptions(answer, [answer - 2, answer + 2, answer - 4]),
        exp: bi(`周界是各邊總和：${lengths.join(' + ')} = ${answer} 厘米。`, `Add all side lengths: ${lengths.join(' + ')} = ${answer} cm.`),
        diagram: { type: 'perimeter-polygon', vertices: [[30, 24], [30 + top * 10, 24], [30 + top * 10, 24 + right * 10], [30 + bottom * 10, 24 + right * 10], [30 + bottom * 10, 24 + left * 10], [30, 24 + left * 10]], sideLabels: lengths.map(value => String(value)), edgeLengths: lengths, unit: 'cm' },
        scaffold: {
          step1Hint: bi('沿圖形外圍逐邊找出所有邊長；周界不包括內部線段。', 'Trace each side around the outside. The perimeter does not include interior lines.'),
          visual: { type: 'perimeter-overlay', edgeLengths: lengths },
          subSteps: [
            step(`把六條外邊長相加：${lengths.slice(0, 3).join(' + ')} = ?`, `Add the first three outside lengths: ${lengths.slice(0, 3).join(' + ')} = ?`, lengths.slice(0, 3).reduce((a, b) => a + b, 0)),
            step(`其餘三邊的總長是：${lengths.slice(3).join(' + ')} = ?`, `Find the total of the remaining three sides: ${lengths.slice(3).join(' + ')} = ?`, lengths.slice(3).reduce((a, b) => a + b, 0)),
            step(`把兩部分相加，周界是多少厘米？`, `Add both partial totals. What is the perimeter in cm?`, answer)
          ]
        }
      };
    }
    if (mode === 1) {
      const width = randInt(4, 16), height = Math.random() < 0.5 ? width : randInt(3, 12);
      const square = width === height;
      const answer = 2 * (width + height);
      return {
        subType: 'peri_rect_sq',
        q: bi(`${square ? '正方形的邊長' : '長方形的長和闊'}${square ? '' : '分別'}是 ${width}${square ? '' : ` 厘米和 ${height}`} 厘米，周界是多少厘米？`, `A ${square ? 'square' : 'rectangle'} has ${square ? 'side length' : 'length and width'} ${width}${square ? '' : ` cm and ${height}`} cm. What is its perimeter?`),
        keywords: [bi('周界', 'perimeter'), bi(`${width} 厘米`, `${width} cm`)],
        ...numericOptions(answer, [width * height, answer + 2, answer - 2]),
        exp: bi(`周界 = 2 × (${width} + ${height}) = ${answer} 厘米。`, `Perimeter = 2 × (${width} + ${height}) = ${answer} cm.`),
        diagram: { type: 'perimeter-rectangle', width, height, edgeLengths: [width, height], unit: 'cm' },
        scaffold: {
          step1Hint: bi('周界是四條邊的總長；長方形的對邊相等。', 'Perimeter is the total length of all four sides; opposite sides are equal.'),
          visual: { type: 'perimeter-overlay', edgeLengths: [width, height] },
          subSteps: [
            step(`先把長和闊相加：${width} + ${height} = ?`, `Add length and width first: ${width} + ${height} = ?`, width + height),
            step(`把這個總和乘 2：${width + height} × 2 = ?`, `Double that sum: ${width + height} × 2 = ?`, answer)
          ]
        }
      };
    }
    const right = randInt(3, 8), innerH = randInt(2, 6), bottom = randInt(4, 12), notchW = randInt(2, 8);
    const top = bottom + notchW, left = right + innerH;
    const lengths = [top, right, notchW, innerH, bottom, left];
    const answer = lengths.reduce((sum, length) => sum + length, 0);
    return {
      subType: 'peri_reverse',
      q: bi(`L 形圖中，上邊 ${top} 厘米、右邊 ${right} 厘米、內凹橫邊 ${notchW} 厘米、內凹直邊 ${innerH} 厘米、下邊 ${bottom} 厘米，左邊未標示。求周界。`, `An L-shape has top ${top} cm, right ${right} cm, inner horizontal ${notchW} cm, inner vertical ${innerH} cm and bottom ${bottom} cm. Find its perimeter.`),
      keywords: [bi('L 形', 'L-shape'), bi('左邊未標示', 'left side'), bi('周界', 'perimeter')],
      ...numericOptions(answer, [answer - left, answer + left, answer + 2]),
      exp: bi(`左邊 = ${right} + ${innerH} = ${left} 厘米；周界 = ${lengths.join(' + ')} = ${answer} 厘米。`, `Left side = ${right} + ${innerH} = ${left} cm; perimeter = ${lengths.join(' + ')} = ${answer} cm.`),
      diagram: { type: 'perimeter-polygon', vertices: [[30, 24], [30 + top * 10, 24], [30 + top * 10, 24 + right * 10], [30 + bottom * 10, 24 + right * 10], [30 + bottom * 10, 24 + left * 10], [30, 24 + left * 10]], sideLabels: [String(top), String(right), String(notchW), String(innerH), String(bottom), '?'], edgeLengths: lengths, unit: 'cm' },
      scaffold: {
        step1Hint: bi(`先用右邊 ${right} 厘米加上內凹直邊 ${innerH} 厘米，求出未標示的左邊。`, `Find the unknown left side first using the right side (${right} cm) and inner vertical side (${innerH} cm).`),
        visual: { type: 'perimeter-overlay', highlightUnknown: true, edgeLengths: lengths },
        subSteps: [
          step(`左邊 = ${right} + ${innerH} = ? 厘米`, `Left side = ${right} + ${innerH} = ? cm`, left),
          step(`把六條外邊相加，周界是多少厘米？`, `Add all six outside sides. What is the perimeter in cm?`, answer)
        ]
      }
    };
  },

  m13(tier = 0) {
    const mode = tier === 1 ? 0
      : tier === 2 ? 1
      : tier === 3 ? pick([2, 3])
      : randInt(0, 3);
    if (mode === 3) {
      if (Math.random() < 0.5) {
        const holeWidth = randInt(4, 10), holeHeight = randInt(3, 8);
        const border = randInt(1, 2);
        const width = holeWidth + 2 * border, height = holeHeight + 2 * border;
        const outer = width * height, hole = holeWidth * holeHeight, answer = outer - hole;
        const edgeLengths = [width, height, holeWidth, holeHeight, width - holeWidth, height - holeHeight];
        return {
          subType: 'area_tiles',
          q: bi(
            `長 ${width} 米、闊 ${height} 米的長方形花園中央有一塊 ${holeWidth} × ${holeHeight} 米的草地，其餘是小徑。小徑的面積是多少平方米？`,
            `A ${width} m × ${height} m rectangular garden has a ${holeWidth} m × ${holeHeight} m lawn inside, surrounded by a path. What is the area of the path?`
          ),
          keywords: [bi('小徑面積', 'path area'), bi('外框減內框', 'outer minus inner')],
          ...numericOptions(answer, [outer, hole, outer + hole]),
          exp: bi(`大長方形 ${width}×${height}=${outer}；草地 ${holeWidth}×${holeHeight}=${hole}；小徑面積 ${outer}-${hole}=${answer} 平方米。`, `Outer ${width}×${height}=${outer}; lawn ${holeWidth}×${holeHeight}=${hole}; path ${outer}-${hole}=${answer} m².`),
          diagram: {
            type: 'area-cutout',
            width,
            height,
            holeWidth,
            holeHeight,
            dimensions: { W: width, H: height, cutW: holeWidth, cutH: holeHeight, remainingArea: answer },
            edgeLengths,
            cutout: {
              x: (width - holeWidth) / (2 * width),
              y: (height - holeHeight) / (2 * height),
              width: holeWidth / width,
              height: holeHeight / height
            },
            unit: 'm'
          },
          scaffold: {
            step1Hint: bi('小徑面積 ＝ 外圍大長方形面積 － 中央草地面積！', 'Path area = Outer rectangle area − Inner lawn area!'),
            visual: { type: 'area-overlay', cutout: true, label: 'subtract', edgeLengths },
            subSteps: [
              step(`外圍大長方形面積：${width} × ${height} = ?`, `Outer rectangle area: ${width} × ${height} = ?`, outer),
              step(`中央草地面積：${holeWidth} × ${holeHeight} = ?`, `Inner lawn area: ${holeWidth} × ${holeHeight} = ?`, hole),
              step(`小徑面積：${outer} - ${hole} = ?`, `Path area: ${outer} - ${hole} = ?`, answer)
            ]
          }
        };
      }
      const tileSide = pick([2, 3, 4]);
      const cols = randInt(3, 7), rows = randInt(2, 6);
      const width = cols * tileSide, height = rows * tileSide;
      const floorArea = width * height, tileArea = tileSide * tileSide, answer = cols * rows;
      const edgeLengths = [width, height, tileSide];
      return {
        subType: 'area_tiles',
        q: bi(
          `長 ${width} 米、闊 ${height} 米的長方形地板，要用邊長 ${tileSide} 米的正方形地磚鋪滿，共需要多少塊地磚？`,
          `A ${width} m × ${height} m rectangular floor is covered with ${tileSide} m × ${tileSide} m square tiles. How many tiles are needed?`
        ),
        keywords: [bi('鋪地磚', 'square tiles'), bi(`邊長 ${tileSide} 米`, `side ${tileSide} m`)],
        ...numericOptions(answer, [floorArea, answer + cols, Math.max(1, answer - 2)]),
        exp: bi(`地板面積 ${width}×${height}=${floorArea} 平方米；每塊磚 ${tileSide}×${tileSide}=${tileArea} 平方米；共需 ${floorArea}÷${tileArea}=${answer} 塊。`, `Floor area ${width}×${height}=${floorArea} m²; each tile ${tileSide}×${tileSide}=${tileArea} m²; tiles = ${floorArea}÷${tileArea}=${answer}.`),
        diagram: { type: 'area-rectangle', width, height, edgeLengths, unit: 'm' },
        scaffold: {
          step1Hint: bi('先分別求出「地板總面積」和「每塊正方形磚的面積」，再相除！', 'Find the total floor area and the area of one square tile, then divide!'),
          visual: { type: 'area-overlay', label: 'rectangle', edgeLengths },
          subSteps: [
            step(`地板總面積：${width} × ${height} = ? 平方米`, `Total floor area: ${width} × ${height} = ? m²`, floorArea),
            step(`每塊正方形地磚面積：${tileSide} × ${tileSide} = ? 平方米`, `Area of one tile: ${tileSide} × ${tileSide} = ? m²`, tileArea),
            step(`共需地磚：${floorArea} ÷ ${tileArea} = ? 塊`, `Tiles needed: ${floorArea} ÷ ${tileArea} = ?`, answer)
          ]
        }
      };
    }
    if (mode === 0) {
      const length = randInt(5, 16), width = Math.random() < 0.5 ? length : randInt(3, 12);
      const square = length === width, answer = length * width;
      return {
        subType: 'area_rect_sq',
        q: bi(`${square ? '正方形' : '長方形'}的${square ? '邊長' : '長和闊分別'}是 ${length}${square ? '' : ` 厘米和 ${width}`} 厘米，面積是多少平方厘米？`, `A ${square ? 'square' : 'rectangle'} has ${square ? 'side length' : 'length and width'} ${length}${square ? '' : ` cm and ${width}`} cm. What is its area?`),
        keywords: [bi('面積', 'area'), bi(`${length} 厘米`, `${length} cm`)],
        ...numericOptions(answer, [2 * (length + width), answer + length, Math.max(1, answer - width)]),
        exp: bi(`面積 = ${length} × ${width} = ${answer} 平方厘米。`, `Area = ${length} × ${width} = ${answer} cm².`),
        diagram: { type: 'area-rectangle', width: length, height: width, edgeLengths: [length, width], unit: 'cm' },
        scaffold: {
          step1Hint: bi('題目問面積，想一想要用長 × 闊，不是把邊長相加。', 'The question asks for area: multiply length by width, rather than adding side lengths.'),
          visual: { type: 'area-overlay', label: 'rectangle', edgeLengths: [length, width] },
          subSteps: [
            step(`長 × 闊 = ${length} × ${width} = ? 平方厘米`, `Length × width = ${length} × ${width} = ? cm²`, answer)
          ]
        }
      };
    }
    if (mode === 1) {
      const wA = randInt(2, 10), wB = randInt(2, 10);
      const hTop = randInt(2, 10), hBottom = randInt(2, 10);
      const width = wA + wB, height = hTop + hBottom;
      const cutWidth = wB, cutHeight = hTop;
      const partA = width * hTop, partB = wA * hBottom;
      const answer = partA + partB;
      return {
        subType: 'area_split',
        q: bi(`L 形由圖形 A（${width} × ${hTop} 厘米）和圖形 B（${wA} × ${hBottom} 厘米）組成，總面積是多少平方厘米？`, `The L-shape is split into A (${width} × ${hTop} cm) and B (${wA} × ${hBottom} cm). Find the total area.`),
        keywords: [bi('L 形', 'L-shape'), bi('圖形 A', 'shape A'), bi('圖形 B', 'shape B'), bi('總面積', 'total area')],
        ...numericOptions(answer, [width * height, partA, partB]),
        exp: bi(`圖形 A：${width}×${hTop}=${partA}；圖形 B：${wA}×${hBottom}=${partB}；總面積 ${partA}+${partB}=${answer} 平方厘米。`, `A: ${width}×${hTop}=${partA}; B: ${wA}×${hBottom}=${partB}; total area ${partA}+${partB}=${answer} cm².`),
        diagram: {
          type: 'area-split-l',
          width,
          height,
          cutWidth,
          cutHeight,
          splitLine: {
            x1: wA / width,
            y1: hTop / height,
            x2: 1,
            y2: hTop / height
          },
          dimensions: { totalW: width, totalH: height, wA, wB, hTop, hBottom },
          edgeLengths: [width, height, wA, wB, hTop, hBottom],
          unit: 'cm'
        },
        scaffold: {
          step1Hint: bi('沿圖中的分割位置，把 L 形分成兩個長方形，分別求面積。', 'Split the L-shape along the marked position into two rectangles and find each area.'),
          visual: { type: 'area-overlay', split: true, label: 'A/B', edgeLengths: [width, height, wA, wB, hTop, hBottom] },
          subSteps: [
            step(`先求圖形 A：${width} × ${hTop} = ?`, `Find shape A: ${width} × ${hTop} = ?`, partA),
            step(`再求圖形 B：${wA} × ${hBottom} = ?`, `Find shape B: ${wA} × ${hBottom} = ?`, partB),
            step(`把 A、B 面積相加：${partA} + ${partB} = ?`, `Add the areas of A and B: ${partA} + ${partB} = ?`, answer)
          ]
        }
      };
    }
    const holeWidth = randInt(2, 8), holeHeight = randInt(2, 8);
    const width = holeWidth + randInt(2, 8), height = holeHeight + randInt(2, 8);
    const outer = width * height, hole = holeWidth * holeHeight, answer = outer - hole;
    const edgeLengths = [width, height, holeWidth, holeHeight, width - holeWidth, height - holeHeight];
    return {
      subType: 'area_cutout',
      q: bi(`長 ${width} 厘米、闊 ${height} 厘米的長方形挖去一個 ${holeWidth} × ${holeHeight} 厘米的小長方形，餘下面積是多少平方厘米？`, `A ${width} × ${height} cm rectangle has a ${holeWidth} × ${holeHeight} cm rectangle cut out. What area remains?`),
      keywords: [bi('挖去', 'cut out'), bi('餘下面積', 'remaining area')],
      ...numericOptions(answer, [outer, hole, outer + hole]),
      exp: bi(`大長方形面積 ${width}×${height}=${outer}；挖去部分 ${holeWidth}×${holeHeight}=${hole}；餘下 ${outer}-${hole}=${answer} 平方厘米。`, `Outer area ${width}×${height}=${outer}; cut-out area ${holeWidth}×${holeHeight}=${hole}; remaining area ${outer}-${hole}=${answer} cm².`),
      diagram: {
        type: 'area-cutout',
        width,
        height,
        holeWidth,
        holeHeight,
        dimensions: { W: width, H: height, cutW: holeWidth, cutH: holeHeight, remainingArea: answer },
        edgeLengths,
        cutout: {
          x: (width - holeWidth) / (2 * width),
          y: (height - holeHeight) / (2 * height),
          width: holeWidth / width,
          height: holeHeight / height
        },
        unit: 'cm'
      },
      scaffold: {
        step1Hint: bi('先求整個長方形面積，再減去挖空部分的面積。', 'Find the area of the whole rectangle first, then subtract the cut-out area.'),
        visual: { type: 'area-overlay', cutout: true, label: 'subtract', edgeLengths },
        subSteps: [
          step(`大長方形面積：${width} × ${height} = ?`, `Outer rectangle area: ${width} × ${height} = ?`, outer),
          step(`挖去部分面積：${holeWidth} × ${holeHeight} = ?`, `Cut-out area: ${holeWidth} × ${holeHeight} = ?`, hole),
          step(`餘下面積：${outer} - ${hole} = ?`, `Remaining area: ${outer} - ${hole} = ?`, answer)
        ]
      }
    };
  }
};

export default GEN_SPACE;
