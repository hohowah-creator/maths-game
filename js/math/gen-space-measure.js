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

export const GEN_SPACE = {
  m5() {
    const mode = randInt(0, 2);
    if (mode === 2) return turnQuestion();
    const originIndex = randInt(0, 8);
    let targetIndex = randInt(0, 8);
    while (targetIndex === originIndex) targetIndex = randInt(0, 8);
    return directionQuestion(mode === 0 ? 'dir_basic' : 'dir_relative', originIndex, targetIndex);
  },

  m12() {
    const mode = randInt(0, 2);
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

  m13() {
    const mode = randInt(0, 2);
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
