/* =========================================================================
 * 7. HK P4 8-MODULE QUESTION GENERATORS + SUBTYPE MATCHING + HINTS
 * ========================================================================= */
import { GEN_EXTRA, standardizeScaffold } from './gen-number-extra.js';
import { GEN_SPACE } from './gen-space-measure.js';
import { GEN_DATA } from './gen-data.js';
import { pick, randInt, shuffle } from './random-tools.js';

export { pick, randInt, shuffle };
export const rnd = randInt;
export const shuf = shuffle;
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const lcm = (a, b) => (a * b) / gcd(a, b);
const bi = (zh, en) => ({ zh, en });

function scaffoldStep(zh, en, answer, acceptedAnswers = []) {
  return {
    prompt: bi(zh, en),
    answer: String(answer),
    ...(acceptedAnswers.length ? { acceptedAnswers } : {})
  };
}

function m4Scaffold(subType, answer) {
  const guides = {
    m4_sq_diag: {
      hint: bi('沿紅色對角線看兩邊；先數一數剪開後每一塊的邊數。', 'Follow the red diagonal and count the sides in each piece.'),
      caption: bi('A、B 是剪開後的兩塊；留意每塊的直角和兩條相等的邊。', 'A and B are the two pieces. Check each piece for a right angle and two equal sides.'),
      parts: [{ label: 'A', x: 86, y: 70 }, { label: 'B', x: 114, y: 42 }],
      steps: [
        ['每一塊有幾條邊？', 'How many sides does each piece have?', 3],
        ['三角形有一個直角，另外兩條邊相等；「相等」用英文怎樣說？', 'A triangle has a right angle and two equal sides. What is the key property?', '相等', ['equal']]
      ],
      final: bi('兩塊各是甚麼三角形？', 'What type of triangle is each piece?')
    },
    m4_para_vert: {
      hint: bi('由紅線分左右兩塊，先數左邊的邊，再檢查右邊四邊形的平行邊和直角。', 'The red line makes a left and a right piece. Count the left piece sides, then check the right quadrilateral for parallel sides and right angles.'),
      caption: bi('A 是左邊三角形；B 是右邊四邊形。', 'A is the left triangle; B is the right quadrilateral.'),
      parts: [{ label: 'A', x: 49, y: 60 }, { label: 'B', x: 112, y: 53 }],
      steps: [
        ['左邊 A 有幾條邊？', 'How many sides does piece A have?', 3],
        ['右邊 B 有一組平行對邊和直角，叫甚麼梯形？', 'Piece B has one pair of parallel sides and right angles. What type of trapezium is it?', '直角梯形', ['right trapezium']]
      ],
      final: bi('A 和 B 分別是甚麼圖形？', 'What shapes are A and B?'),
      finalAccepted: ['直角梯形和直角三角形', 'Right trapezium & right triangle']
    },
    m4_trap_para: {
      hint: bi('沿紅線把梯形分成左右兩塊；先看右邊四邊形有幾組平行邊。', 'The red line divides the trapezium into left and right pieces. First check how many pairs of parallel sides the right quadrilateral has.'),
      caption: bi('A 是左邊三角形；B 的切線與右腰平行。', 'A is the left triangle; the cut line is parallel to the right sloping side of B.'),
      parts: [{ label: 'A', x: 59, y: 57 }, { label: 'B', x: 130, y: 54 }],
      steps: [
        ['左邊 A 有幾條邊？', 'How many sides does piece A have?', 3],
        ['B 的上下底平行，切線又與右腰平行；B 有幾組平行對邊？', 'B has parallel top and bottom edges, and its cut is parallel to the other side. How many pairs of parallel sides?', 2]
      ],
      final: bi('A 和 B 分別是甚麼圖形？', 'What shapes are A and B?'),
      finalAccepted: ['平行四邊形和三角形', 'Parallelogram & triangle']
    },
    m4_eqtri_join: {
      hint: bi('兩個等邊三角形沿一條邊拼合；先只看拼合後的外框。', 'Join the equilateral triangles along one side. Focus on the outside boundary.'),
      caption: bi('A、B 是兩塊三角形；中間共用的邊不屬於外框。', 'A and B are the two triangles. Their shared side is inside, not part of the outside boundary.'),
      parts: [{ label: 'A', x: 78, y: 56 }, { label: 'B', x: 122, y: 56 }],
      steps: [
        ['拼合後的外框有幾條邊？', 'How many sides are on the outside boundary after joining?', 4],
        ['四條外邊都相等，但沒有直角；這種四邊形叫甚麼？', 'All four outside sides are equal, but there are no right angles. What is this quadrilateral called?', '菱形', ['rhombus']]
      ],
      final: bi('拼合後是甚麼圖形？', 'What shape is formed?')
    },
    m4_rect_corner: {
      hint: bi('只數剪去角後剩下的外框；新剪口會成為一條新邊。', 'Count the outside boundary after the corner is cut off. The cut creates a new side.'),
      caption: bi('A 標示剪角後剩下的圖形。', 'A marks the shape that remains after the corner is cut off.'),
      parts: [{ label: 'A', x: 89, y: 59 }],
      steps: [
        ['原本長方形有幾條邊？', 'How many sides did the rectangle have originally?', 4],
        ['剪去一個角後，外框比原來多幾條邊？', 'After one corner is cut off, how many extra sides are on the outline?', 1]
      ],
      final: bi('剩下的圖形共有幾條邊？', 'How many sides does the remaining shape have?')
    },
    m4_rtrap_join: {
      hint: bi('沿斜邊把兩個直角梯形拼合；先數拼合後外框的邊和角。', 'Join the two right trapeziums along their sloping sides. Count the outside edges and check the corners.'),
      caption: bi('A、B 是兩塊直角梯形；紅線是拼合後藏在內部的共用邊。', 'A and B are the two right trapeziums; the red shared side becomes an interior edge.'),
      parts: [{ label: 'A', x: 62, y: 51 }, { label: 'B', x: 140, y: 51 }],
      steps: [
        ['拼合後的外框有幾條邊？', 'How many sides are on the outside boundary after joining?', 4],
        ['外框四個角都是直角；這種四邊形叫甚麼？', 'All four outside corners are right angles. What is this quadrilateral called?', '長方形', ['rectangle']]
      ],
      final: bi('拼合後是甚麼圖形？', 'What shape is formed?')
    },
    m4_para_diag: {
      hint: bi('找出平行四邊形的對角線，再觀察它把圖形分成幾塊。', 'Find the parallelogram diagonal and observe how many pieces it makes.'),
      caption: bi('A、B 是對角線兩旁的三角形；比較它們的形狀和大小。', 'A and B are the triangles on either side of the diagonal. Compare their shape and size.'),
      parts: [{ label: 'A', x: 80, y: 42 }, { label: 'B', x: 120, y: 70 }],
      steps: [
        ['對角線把平行四邊形分成幾個三角形？', 'How many triangles does the diagonal make?', 2],
        ['這兩個三角形的形狀和大小是否完全相同？', 'Are the two triangles exactly the same shape and size?', '相同', ['全等', 'yes', 'congruent']]
      ],
      final: bi('兩個三角形是甚麼關係？', 'What is the relationship between the two triangles?'),
      finalAccepted: ['兩個全等三角形', '兩個相同的三角形', 'Congruent triangles']
    },
    m4_rect_mid: {
      hint: bi('連接兩條長邊的中點後，沿紅線觀察左右兩塊；每塊有四條邊。', 'Join the midpoints of the longer sides. Follow the red line and inspect the left and right pieces.'),
      caption: bi('A、B 是左右兩塊；檢查每塊是否有四個直角。', 'A and B are the left and right pieces. Check whether each has four right angles.'),
      parts: [{ label: 'A', x: 64, y: 56 }, { label: 'B', x: 136, y: 56 }],
      steps: [
        ['每一塊有幾條邊？', 'How many sides does each piece have?', 4],
        ['每一塊的四個角都是直角；這種圖形叫甚麼？', 'Each piece has four right angles. What is this shape called?', '長方形', ['rectangle']]
      ],
      final: bi('兩塊各是甚麼圖形？', 'What shape is each piece?')
    },
    m4_tangram_2: {
      hint: bi('兩塊等腰直角三角形沿最長邊拼合；留意拼合後的外框。', 'Join the two right isosceles triangles along their longest sides and inspect the outside boundary.'),
      caption: bi('A、B 是兩塊三角形；拼合的最長邊變成內部邊。', 'A and B are the two triangles; their joined longest sides become an interior edge.'),
      parts: [{ label: 'A', x: 80, y: 54 }, { label: 'B', x: 120, y: 54 }],
      steps: [
        ['拼合後的外框有幾條邊？', 'How many sides are on the outside boundary after joining?', 4],
        ['外框四邊相等，而且有四個直角；這是甚麼圖形？', 'The four outside sides are equal and there are four right angles. What shape is it?', '正方形', ['square']]
      ],
      final: bi('拼合後是甚麼圖形？', 'What shape is formed?')
    },
    m4_trap_mid: {
      hint: bi('紅色切線垂直連接上下底的中點；分別檢查左、右兩塊的邊和角。', 'The red cut joins the midpoints of the parallel bases at a right angle. Check the sides and angles of both pieces.'),
      caption: bi('A、B 是切線左右兩塊；各自有四條邊、兩個直角和一組平行邊。', 'A and B are the pieces on either side of the cut. Each has four sides, two right angles and one pair of parallel sides.'),
      parts: [{ label: 'A', x: 79, y: 57 }, { label: 'B', x: 121, y: 57 }],
      steps: [
        ['每一塊有幾條邊？', 'How many sides does each piece have?', 4],
        ['每一塊有兩個直角和一組平行邊，叫甚麼梯形？', 'Each piece has two right angles and one pair of parallel sides. What type of trapezium is it?', '直角梯形', ['right trapezium']]
      ],
      final: bi('A 和 B 分別是甚麼圖形？', 'What shapes are A and B?')
    },
    m4_cut_choice: {
      hint: bi('先數一數兩塊圖形各有幾條邊、有冇平行邊和直角。', 'Count the sides of both pieces and check for parallel sides and right angles.'),
      caption: bi('A、B 是切開或拼合的兩塊；比較它們的形狀與直角。', 'A and B are the two pieces; compare their shapes and right angles.'),
      parts: [{ label: 'A', x: 70, y: 56 }, { label: 'B', x: 130, y: 56 }],
      steps: [
        ['每一塊各有幾條邊？', 'How many sides does each piece have?', 4],
        ['這兩塊的形狀和大小是否完全相同？', 'Are the two pieces identical in shape and size?', '相同', ['是', 'yes', 'identical']]
      ],
      final: bi('剪開或拼合後會形成甚麼圖形？', 'What shape or pieces are formed?')
    }
  };
  const guide = guides[subType] || guides.m4_sq_diag;
  return {
    step1Hint: guide.hint,
    visual: { type: 'shape-split', caption: guide.caption, parts: guide.parts },
    subSteps: [
      ...guide.steps.map(([zh, en, value, accepted = []]) => scaffoldStep(zh, en, value, accepted)),
      scaffoldStep(guide.final.zh, guide.final.en, answer.zh, [answer.en, ...(guide.finalAccepted || [])])
    ]
  };
}
function numOpts(ans, traps = []) {
  const set = new Set([ans]);
  for (const v of traps) { if (Number.isInteger(v) && v > 0 && v !== ans) set.add(v); if (set.size === 4) break; }
  let g = 0;
  while (set.size < 4 && g++ < 50) {
    const v = ans + pick(ans > 80 ? [-20, -10, 10, 20, -12, 12] : [-5, -3, -2, -1, 1, 2, 3, 5]);
    if (v > 0) set.add(v);
  }
  const opts = shuf([...set]).map(v => ({ zh: String(v), en: String(v), v: String(v) }));
  return { opts, ansIdx: opts.findIndex(o => o.v === String(ans)), numAns: String(ans), answer: String(ans) };
}

export function inferSubType(q) {
  const s = q?.q?.zh || '', id = q?.modId || '';
  if (id === 'm1') {
    if (s.includes('分配律')) return 'm1_distrib';
    if (s.includes('□')) return 'm1_puzzle';
    if (s.includes('三位數')) return 'm1_3x2';
    if (s.includes('結合律')) return 'm1_assoc';
    if (s.includes('巧算')) return 'm1_smart';
    if (s.includes('估算')) return 'm1_est';
    if (s.includes('共有多少本')) return 'm1_word';
    return 'm1_2x2';
  }
  if (id === 'm2') {
    if (q?.subType === 'm2_midzero' || (s.startsWith('計算：') && /^[1-9]0[1-9]$/.test(String(q?.numAns || '')))) return 'm2_midzero';
    if (s.includes('最大')) return 'm2_maxrem';
    if (s.includes('□') && s.includes('整除')) return 'm2_divmulti';
    if (s.includes('餘數') && s.includes('除以')) return 'm2_inv';
    if (s.includes('餘數')) return 'm2_rem';
    if (s.includes('之間，哪個數')) return 'm2_divrange';
    if (s.includes('2、5 和 10')) return 'm2_div2510';
    if (s.includes('3 整除')) return 'm2_div3';
    if (s.includes('租多少輛')) return 'm2_bus';
    if (s.includes('最多可買')) return 'm2_crayon';
    return 'm2_exact';
  }
  if (id === 'm3') {
    if (s.includes('對角線') || s.includes('頂點')) return 'm3_diag';
    if (s.includes('直角梯形') || s.includes('錯在哪裏') || s.includes('「全部」') || s.includes('同時是長方形') || s.includes('「錯誤」')) return 'm3_class';
    return (s.includes('敘述') || s.includes('不屬於') || s.includes('變成甚麼') || s.includes('最多可以有多少個直角')) ? 'm3_rel' : 'm3_shape';
  }
  if (id === 'm4') {
    if (s.includes('剪開正方形')) return 'm4_sq_diag';
    if (s.includes('垂直虛線剪開平行四邊形')) return 'm4_para_vert';
    if (s.includes('與右邊腰平行')) return 'm4_trap_para';
    if (s.includes('等邊三角形拼合')) return 'm4_eqtri_join';
    if (s.includes('剪去長方形的一隻角')) return 'm4_rect_corner';
    if (s.includes('直角梯形')) return 'm4_rtrap_join';
    if (s.includes('對角線）剪開平行四邊形')) return 'm4_para_diag';
    if (s.includes('兩條長邊的中點')) return 'm4_rect_mid';
    if (s.includes('七巧板')) return 'm4_tangram_2';
    if (s.includes('上下底的中點')) return 'm4_trap_mid';
    if (s.includes('剪成兩個相同') || s.includes('拼出平行四邊形')) return 'm4_cut_choice';
    return 'm4_sq_diag';
  }
  if (id === 'm6') {
    if (s.includes('質數')) return 'm6_prime';
    if (s.includes('平均分成若干組')) return 'm6_grouping';
    if (s.includes('既是')) return 'm6_dual';
    if (s.includes('所有因數是')) return 'm6_revfac';
    if (s.includes('的因數？')) return 'm6_isfac';
    if (s.includes('倍數是多少')) return 'm6_nthmul';
    if (s.includes('多少個因數')) return 'm6_faccount';
    return 'm6_self';
  }
  if (id === 'm7') {
    if (s.includes('剛好餘下')) return 'm7_rem_lcm';
    if (s.includes('最大公因數')) return 'm7_hcf';
    if (s.includes('最小公倍數')) return 'm7_lcm';
    if (s.includes('之間')) return 'm7_range_cm';
    if (s.includes('公倍數是多少')) return 'm7_nthcm';
    if (s.includes('多少個公因數')) return 'm7_cfcount';
    return 'm7_word';
  }
  if (id === 'm9') {
    if (s.includes('比「')) return 'bar_compare';
    if (s.includes('相差')) return 'm9_diff';
    if (s.includes('總數量') || s.includes('全部')) return 'bar_total';
    if (s.includes('合共')) return 'm9_sum';
    if (s.includes('最多？') || s.includes('最少？')) return 'm9_ext';
    return 'm9_read';
  }
  if (id === 'm10') {
    if (s.includes('絲帶') || s.includes('果汁') || s.includes('薄餅')) return 'm10_frac_word';
    if (s.includes('計算：')) return 'm10_frac_addsub';
    if (s.includes('擴分') || s.includes('約成最簡')) return 'm10_frac_expand';
    if (s.includes('化成帶分數') || s.includes('化成假分數')) return 'm10_frac_convert';
    if (s.includes('著色部分')) return 'm10_frac_visual';
    return 'm10_frac_type';
  }
  if (id === 'm8') {
    if (s.includes('小括號') || s.includes('(')) return 'm8_mix_bracket';
    if (s.includes('每盒') || s.includes('平均分給') || s.includes('$') || s.includes('糖果')) return 'm8_mix_word';
    if (s.includes('×') && s.includes('÷')) return 'm8_muldiv';
    if ((s.match(/×/g) || []).length >= 2) return 'm8_twoprod';
    if (/^\D*\d+\s*[+\-]\s*\d+\s*[×÷]/.test(s)) return 'm8_order';
    if (s.includes('÷')) return 'm8_mix_div_sub';
    return 'm8_mix_mul_add';
  }
  if (id === 'm11') {
    if (s.includes('元') || s.includes('厘米') || s.includes('米')) return 'm11_dec_units';
    if (s.includes('數字卡') || s.includes('由小至大')) return 'm11_dec_cards';
    if (s.includes('分數')) return 'm11_dec_convert';
    if (s.includes('位上的數字')) return 'm11_dec_place';
    return 'm11_dec_compare';
  }
  if (id === 'm12') {
    if (s.includes('正方形') && s.includes('拼成') || s.includes('剪去')) return 'peri_joined';
    if (s.includes('L 形')) return 'peri_reverse';
    if (s.includes('周界是')) return 'peri_missing';
    if (s.includes('六邊形')) return 'peri_poly';
    return 'peri_rect_sq';
  }
  return '';
}

export function getFirstStepHint(q) {
  const s = q?.q?.zh || '', id = q?.modId || '';
  if (id === 'm1') {
    if (s.includes('分配律')) return { zh: '把接近 100 的數拆成「100 ＋ □」或「100 － □」，再分別相乘後加減！', en: 'Split the number near 100 into (100 + □) or (100 - □), multiply each part, then add or subtract!' };
    if (s.includes('□')) return { zh: '用「積 ÷ 已知乘數」找出原本的兩位數，就能立刻看清 □ 的數字！', en: 'Divide the product by the known factor to find the whole 2-digit number, then read □!' };
    if (s.includes('估算')) return { zh: '先把兩個乘數分別四捨五入取最接近的「整十數」（個位 1–4 捨去，5–9 進一），再相乘！', en: 'Round both 2-digit numbers to the nearest ten first, then multiply!' };
    if (s.includes('結合律')) return { zh: '先找能湊成 100 或 1000 的一對數（25×4=100、50×2=100、125×8=1000）先相乘，再乘第三個數！', en: 'Pair the two numbers that make 100 or 1000 first (25×4, 50×2, 125×8), then multiply the third!' };
    if (s.includes('巧算')) return { zh: '想想 25×4=100、50×2=100、125×8=1000，把另一個數拆成 4、2 或 8 的倍數再相乘！', en: 'Pair 25×4=100, 50×2=100, or 125×8=1000 by splitting the other factor first!' };
    if (s.includes('共有多少本')) return { zh: '找出「每箱數量 × 箱數」，用兩位數乘法列直式計算總數。', en: 'Multiply (books per box) × (number of boxes) using column multiplication.' };
    return { zh: '先把乘數拆成「十位」和「個位」分別相乘，再把兩個積加起來（注意十位要對齊）。', en: 'Split the multiplier into tens and ones, multiply each part, then add the two partial products.' };
  }
  if (id === 'm2') {
    if (q?.subType === 'm2_midzero' || (s.startsWith('計算：') && /^[1-9]0[1-9]$/.test(String(q?.numAns || '')))) return { zh: '列直式計算時，百位除完後十位不夠除，必須在商的十位寫「0」佔位，再把個位數字拉下來繼續除！', en: 'When the tens place is smaller than the divisor, remember to write "0" in the tens place of the quotient before bringing down the ones digit!' };
    if (s.includes('最大')) return { zh: '餘數必須小於除數，所以最大餘數 = 除數 − 1！', en: 'The remainder must be smaller than the divisor, so max remainder = divisor − 1!' };
    if (s.includes('□') && s.includes('整除')) return { zh: '先看個位是否滿足 5 的整除條件，再檢查各位數字之和是否為 3 的倍數！', en: 'Check the ones digit for divisibility by 5 first, then make the digit sum a multiple of 3!' };
    if (s.includes('某數除以')) return { zh: '逆向思考：「被除數 ＝ 除數 × 商 ＋ 餘數」，先用除數乘以商，再加上餘數！', en: 'Work backwards: Dividend = Divisor × Quotient + Remainder!' };
    if (s.includes('餘數')) return { zh: '先估商（試商），用「除數 × 商」盡量接近被除數，再用「被除數 − 積」求出餘數（餘數必須小於除數）。', en: 'Estimate the quotient so divisor × quotient is just below the dividend, then subtract to find the remainder (< divisor).' };
    if (s.includes('2、5 和 10')) return { zh: '同時被 2、5、10 整除的數，個位數字一定係「0」！', en: 'A number divisible by 2, 5, and 10 MUST end with the digit 0!' };
    if (s.includes('3 整除')) return { zh: '把每個數的「各位數字加起來」，看看總和是不是 3 的倍數！', en: 'Add all digits of the number together—if the digit sum is a multiple of 3, it is divisible by 3!' };
    if (s.includes('被 5 整除')) return { zh: '能被 5 整除的數，個位數字一定是「0」或「5」！', en: 'Numbers divisible by 5 always end in 0 or 5!' };
    if (s.includes('租多少輛')) return { zh: '先計算「總人數 ÷ 每輛載客量」，如果有餘數，餘下同學都要搭車，記得「商 + 1」（進一法）！', en: 'Divide total students by bus capacity. If there is any remainder, add 1 extra bus!' };
    if (s.includes('最多可買')) return { zh: '先計算「總金額 ÷ 每盒價錢」，餘下的錢不夠再買 1 盒，直接取「商」（去尾法）！', en: 'Divide total money by price per box. Leftover money cannot buy another box, so ignore the remainder!' };
    return { zh: '用兩位數除數試商：先看被除數前兩位夠不夠除，再逐位求商。', en: 'Check the first two digits of the dividend against the 2-digit divisor to estimate the quotient.' };
  }
  if (id === 'm3') return { zh: '觀察「有幾多組對邊平行」、「四邊是否等長」同「有冇直角記號」三大特徵（斜擺的正方形依然是正方形）！', en: 'Check 3 clues: pairs of parallel sides, equal side lengths, and right-angle marks (a tilted square is still a square)!' };
  if (id === 'm4') return { zh: '想像沿虛線剪開或拼合後，新圖形有幾條邊、有冇直角或平行邊！', en: 'Picture the pieces after cutting or joining: count the sides, right angles, and parallel edges!' };
  if (id === 'm6') {
    if (s.includes('質數')) return { zh: '質數只有「1」和「它自己」兩個因數；試用 3、5、7 測試哪個數不能被整除！', en: 'A prime number has only 2 factors (1 and itself); test with 3, 5, and 7!' };
    if (s.includes('平均分成若干組')) return { zh: '能「平均分組」代表每組人數必須是總人數的因數，找出不能整除的數！', en: 'Equal groups mean the group size must divide the total evenly; find the non-factor!' };
    if (s.includes('所有因數是')) return { zh: '任何正整數「最大的因數」就是它自己，直接看因數列表中最大的那個數！', en: 'The largest factor of any positive integer is the number itself—just look at the largest factor in the list!' };
    if (s.includes('既是')) return { zh: '先列出第一個數在範圍內的倍數，再逐一檢查邊個可以整除第二個數！', en: 'List multiples of the first number, then check which one divides evenly into the second number!' };
    if (s.includes('倍數')) return { zh: '第 N 個倍數就是把原數乘以 N（最小倍數等於它自己）。', en: 'The Nth multiple is the number multiplied by N (its smallest multiple is itself).' };
    return { zh: '由 1 開始一對一對找出能整除該數的整數（例如 1×N、2×...），注意不要遺漏！', en: 'Find factor pairs starting from 1 × N, 2 × ..., checking which integers divide evenly!' };
  }
  if (id === 'm7') {
    if (s.includes('剛好餘下')) return { zh: '先求兩個數的最小公倍數（L.C.M.），再加上餘下的數量！', en: 'Find the L.C.M. of both numbers first, then add the leftover amount!' };
    if (s.includes('公因數') || s.includes('禮袋')) return { zh: '先分別列出兩個數的所有因數，找出「共同出現的因數」，最大嗰個就係 H.C.F.！', en: 'List factors of both numbers and circle the common ones—the largest is the H.C.F.!' };
    return { zh: '先找出兩個數的最小公倍數（L.C.M.），再列出它的倍數找出符合題目要求的數！', en: 'Find the L.C.M. of both numbers first, then list its multiples to match the condition!' };
  }
  if (id === 'm9') return { zh: '第一步先看清楚「每格代表幾多」，留意半格刻度，再鎖定題目提到的棒形！', en: 'First check what each grid represents (including half-grids), then read the named bars!' };
  if (id === 'm10') {
    if (s.includes('擴分') || s.includes('約成最簡')) return { zh: '擴分要分子分母同乘一個數，約分要同除以最大公因數！', en: 'Multiply top and bottom by the same number to expand, or divide by their H.C.F. to simplify!' };
    if (s.includes('帶分數') || s.includes('假分數')) return { zh: '假分數化帶分數用「分子 ÷ 分母」；帶分數化假分數用「整數 × 分母 ＋ 分子」！', en: 'Improper to mixed: divide numerator by denominator; mixed to improper: whole × denominator + numerator!' };
    if (s.includes('計算：') || s.includes('絲帶') || s.includes('果汁') || s.includes('薄餅')) return { zh: '同分母分數加減時分母不變，只加減分子；最後記得進位或約成最簡分數！', en: 'Keep the same denominator and add/subtract the numerators; convert and simplify the result!' };
    return { zh: '先看分母（每 1 個整體平分成幾份），再比較分子與分母的大小！', en: 'Check the denominator (equal parts in 1 whole), then compare numerator and denominator!' };
  }
  if (id === 'm8') {
    if (s.includes('(') || s.includes('（')) return { zh: '有括號要先算「括號入面」的算式，然後再算括號外面的乘除或加減！', en: 'Always calculate inside the brackets first, then perform the operation outside!' };
    if (s.includes('×') && s.includes('÷')) return { zh: '只有乘和除的算式，要「由左至右」依序計算，千萬不要先乘後除！', en: 'When only × and ÷ appear, calculate strictly from LEFT to RIGHT!' };
    if (s.includes('$') || s.includes('糖果') || s.includes('每盒')) return { zh: '先找出第一步要用乘法還是除法，算出中間數量再做加減！', en: 'Find whether to multiply or divide first, then add or subtract!' };
    return { zh: '謹記「先乘除，後加減」：先算出乘法或除法部分，最後先做加法或減法！', en: 'Follow order of operations: multiply or divide first, then add or subtract!' };
  }
  if (id === 'm11') {
    if (s.includes('元') || s.includes('厘米') || s.includes('米')) return { zh: '謹記 1 元 = 100 分、1 米 = 100 厘米，不足 10 時十分位要寫 0 佔位！', en: 'Remember $1 = 100 cents and 1 m = 100 cm; write 0 in tenths when under 10!' };
    return { zh: '先看清小數點的位置，再按題目要求比較位值或分數。', en: 'Check the decimal point, then focus on the place value or fraction requested.' };
  }
  return { zh: '細心閱讀題目數字與單位，在草稿紙寫出算式逐步計算！', en: 'Read the numbers and units carefully, and write the equation step by step on the scratchpad!' };
}

const BASE_GEN = {
  m1(tier = 0) {
    const tp = tier === 1 ? pick([1, 5])
      : tier === 2 ? pick([2, 3])
      : tier === 3 ? pick([4, 6, 7, 8])
      : rnd(1, 8);
    if (tp === 7) {
      const k = pick([1, 2, 3, -1, -2]);
      const a = 100 + k, b = rnd(14, 38), ans = a * b;
      const absK = Math.abs(k), sign = k > 0 ? '+' : '-';
      return {
        subType: 'm1_distrib',
        q: { zh: `運用分配律巧算：${a} × ${b} = ?`, en: `Use the distributive law: ${a} × ${b} = ?` },
        keywords: [bi('分配律', 'distributive law'), bi(`${a} × ${b}`, `${a} × ${b}`)],
        ...numOpts(ans, [100 * b + absK, 100 * b + (k > 0 ? -absK * b : absK * b), ans + 10, ans - 10]),
        exp: {
          zh: `把 ${a} 寫成 (100 ${sign} ${absK})：100 × ${b} ${sign} ${absK} × ${b} = ${100 * b} ${sign} ${absK * b} = ${ans}。`,
          en: `Write ${a} as (100 ${sign} ${absK}): 100 × ${b} ${sign} ${absK} × ${b} = ${100 * b} ${sign} ${absK * b} = ${ans}.`
        },
        scaffold: {
          step1Hint: bi(`把 ${a} 拆成「100 ${sign} ${absK}」，再分別乘以 ${b}！`, `Split ${a} into (100 ${sign} ${absK}) and multiply each part by ${b}!`),
          subSteps: [
            scaffoldStep(`100 × ${b} = ?`, `100 × ${b} = ?`, 100 * b),
            scaffoldStep(`${absK} × ${b} = ?`, `${absK} × ${b} = ?`, absK * b),
            scaffoldStep(`${100 * b} ${sign} ${absK * b} = ?`, `${100 * b} ${sign} ${absK * b} = ?`, ans)
          ]
        }
      };
    }
    if (tp === 8) {
      const tens = rnd(2, 6), d = rnd(1, 9), b = rnd(12, 24);
      const first = tens * 10 + d, prod = first * b;
      const traps = shuf([1, 2, 3, 4, 5, 6, 7, 8, 9].filter(x => x !== d)).slice(0, 3);
      return {
        subType: 'm1_puzzle',
        q: { zh: `在算式 ${tens}□ × ${b} = ${prod} 中，□ 應填上哪個數字？`, en: `In ${tens}□ × ${b} = ${prod}, what digit is □?` },
        keywords: [bi('直式填數', 'missing digit'), bi(`${tens}□ × ${b}`, `${tens}□ × ${b}`)],
        ...numOpts(d, traps),
        exp: {
          zh: `用除法逆推：${prod} ÷ ${b} = ${first}，所以個位數字 □ 是 ${d}。`,
          en: `Work backwards: ${prod} ÷ ${b} = ${first}, so the missing digit □ is ${d}.`
        },
        scaffold: {
          step1Hint: bi(`用積除以已知乘數（${prod} ÷ ${b}），就能找出原本的兩位數！`, `Divide the product by ${b} (${prod} ÷ ${b}) to find the 2-digit factor!`),
          subSteps: [
            scaffoldStep(`先算出 ${prod} ÷ ${b} = ?`, `First calculate ${prod} ÷ ${b} = ?`, first),
            scaffoldStep(`${first} 的個位數字 □ 是多少？`, `What is the ones digit □ of ${first}?`, d)
          ]
        }
      };
    }
    if (tp === 1) {
      const a = rnd(14, 68), b = rnd(12, 38), ans = a * b;
      return {
        subType: 'm1_2x2',
        q: { zh: `計算：${a} × ${b} = ?`, en: `Calculate: ${a} × ${b} = ?` },
        ...numOpts(ans, [ans + 10, ans - 10, a * (b + 1), a * (b - 1)]),
        exp: { zh: `拆開 ${b} = ${Math.floor(b / 10) * 10} + ${b % 10}，${a}×${Math.floor(b / 10) * 10} + ${a}×${b % 10} = ${ans}。`, en: `Split ${b} = ${Math.floor(b / 10) * 10} + ${b % 10}: ${a}×${Math.floor(b / 10) * 10} + ${a}×${b % 10} = ${ans}.` }
      };

    }
    if (tp === 2) {
      const a = rnd(112, 245), b = rnd(12, 24), ans = a * b;
      return {
        subType: 'm1_3x2',
        q: { zh: `三位數乘兩位數：${a} × ${b} = ?`, en: `3-digit × 2-digit: ${a} × ${b} = ?` },
        ...numOpts(ans, [ans + 100, ans - 100, a * (b + 1), a * (b - 1)]),
        exp: { zh: `直式計算：${a} × ${b % 10} = ${a * (b % 10)}，加上 ${a} × ${Math.floor(b / 10) * 10} = ${a * Math.floor(b / 10) * 10}，總和為 ${ans}。`, en: `${a} × ${b % 10} = ${a * (b % 10)}, plus ${a} × ${Math.floor(b / 10) * 10} = ${a * Math.floor(b / 10) * 10}, giving ${ans}.` }
      };
    }
    if (tp === 3) {
      const [a, b, base, k] = pick([
        [25, 16, 4, 4], [25, 24, 4, 6], [25, 36, 4, 9],
        [50, 18, 2, 9], [50, 26, 2, 13], [125, 16, 8, 2], [125, 24, 8, 3]
      ]);
      const ans = a * b, prod = a * base;
      return {
        subType: 'm1_smart',
        q: { zh: `運用巧算：${a} × ${b} = ?`, en: `Smart calculation: ${a} × ${b} = ?` },
        ...numOpts(ans, [ans + 100, ans - 100, Math.round(ans / 2), ans + 50]),
        exp: {
          zh: `把 ${b} 拆成 ${base} × ${k}：${a} × ${b} = (${a} × ${base}) × ${k} = ${prod} × ${k} = ${ans}。`,
          en: `Split ${b} = ${base} × ${k}: ${a} × ${b} = (${a} × ${base}) × ${k} = ${prod} × ${k} = ${ans}.`
        }
      };
    }
    if (tp === 4) {
      const [a, c, m] = pick([[25, 4, 17], [25, 4, 23], [50, 2, 19], [50, 2, 34], [125, 8, 7], [125, 8, 9]]);
      const ans = a * m * c, prod = a * c;
      return {
        subType: 'm1_assoc',
        q: { zh: `運用乘法結合律巧算：${a} × ${m} × ${c} = ?`, en: `Smart associative calculation: ${a} × ${m} × ${c} = ?` },
        ...numOpts(ans, [ans + 100, ans - 100, prod * (m + 1), prod + m]),
        exp: {
          zh: `先算 ${a} × ${c} = ${prod}，再乘 ${m}：${prod} × ${m} = ${ans}。`,
          en: `Multiply ${a} × ${c} = ${prod} first, then × ${m}: ${prod} × ${m} = ${ans}.`
        }
      };
    }
    if (tp === 5) {
      const t1 = rnd(2, 8);
      let t2 = rnd(2, 7);
      if (t2 === t1) t2 = t1 < 7 ? t1 + 1 : t1 - 1;
      const o1 = pick([1, 2, 8, 9]), o2 = pick([1, 2, 8, 9]);
      const a = t1 * 10 + o1, b = t2 * 10 + o2;
      const ra = Math.round(a / 10) * 10, rb = Math.round(b / 10) * 10;
      const ans = ra * rb;
      return {
        subType: 'm1_est',
        q: { zh: `估算 ${a} × ${b} 的結果大約是多少？（取最接近的整十數估算）`, en: `Estimate ${a} × ${b} by rounding both numbers to the nearest ten:` },
        ...numOpts(ans, [ans + 100, Math.max(100, ans - 100), Math.max(100, (ra - 10) * rb)]),
        exp: { zh: `${a} ≈ ${ra}，${b} ≈ ${rb}，所以 ${a} × ${b} ≈ ${ra} × ${rb} = ${ans}。`, en: `${a} ≈ ${ra} and ${b} ≈ ${rb}, so ${a} × ${b} ≈ ${ra} × ${rb} = ${ans}.` }
      };
    }
    const per = rnd(14, 32), box = rnd(12, 24), ans = per * box;
    return {
      subType: 'm1_word',
      q: { zh: `每箱星願書有 ${per} 本，圖書館買了 ${box} 箱，共有多少本？`, en: `Each box holds ${per} books. A library bought ${box} boxes. How many books in total?` },
      ...numOpts(ans, [ans + per, ans - per, per + box, ans + 10]),
      exp: { zh: `${per} × ${box} = ${ans}（本）。`, en: `${per} × ${box} = ${ans} books.` }
    };
  },

  m2(tier = 0) {
    const tp = tier === 1 ? pick([1, 3, 4])
      : tier === 2 ? pick([2, 7, 8, 10])
      : tier === 3 ? pick([5, 6, 9, 11])
      : rnd(1, 11);
    if (tp === 10) {
      const d = rnd(12, 24), q = rnd(6, 15), maxR = d - 1, maxDiv = d * q + maxR;
      if (Math.random() < 0.5) {
        return {
          subType: 'm2_maxrem',
          q: { zh: `某數除以 ${d}，餘數最大可以是多少？`, en: `When a number is divided by ${d}, what is the largest possible remainder?` },
          keywords: [bi('最大餘數', 'largest remainder'), bi(`除數 ${d}`, `divisor ${d}`)],
          ...numOpts(maxR, [d, d + 1, Math.max(1, d - 2)]),
          exp: {
            zh: `餘數必須小於除數 ${d}，所以最大餘數是 ${d} − 1 = ${maxR}。`,
            en: `The remainder must be smaller than divisor ${d}, so the largest remainder is ${d} − 1 = ${maxR}.`
          },
          scaffold: {
            step1Hint: bi(`餘數一定比除數 ${d} 小，最大餘數 = 除數 − 1！`, `The remainder is always smaller than ${d}, so max remainder = divisor − 1!`),
            subSteps: [
              scaffoldStep(`最大餘數 = ${d} − 1 = ?`, `Largest remainder = ${d} − 1 = ?`, maxR)
            ]
          }
        };
      }
      return {
        subType: 'm2_maxrem',
        q: { zh: `在 □ ÷ ${d} = ${q} ... R 中，被除數 □ 最大是多少？`, en: `In □ ÷ ${d} = ${q} ... R, what is the largest possible dividend □?` },
        keywords: [bi('最大被除數', 'largest dividend'), bi(`除數 ${d}`, `divisor ${d}`)],
        ...numOpts(maxDiv, [d * q, d * q + d, d * q + maxR - 1]),
        exp: {
          zh: `餘數 R 最大是 ${d} − 1 = ${maxR}，所以最大被除數 = ${d} × ${q} + ${maxR} = ${maxDiv}。`,
          en: `Largest remainder R is ${d} − 1 = ${maxR}, so largest dividend = ${d} × ${q} + ${maxR} = ${maxDiv}.`
        },
        scaffold: {
          step1Hint: bi(`先找出最大餘數 R（除數 − 1），再用「除數 × 商 ＋ R」求被除數！`, `Find max remainder R (divisor − 1) first, then compute divisor × quotient + R!`),
          subSteps: [
            scaffoldStep(`餘數 R 最大可以是多少？`, `What is the largest possible remainder R?`, maxR),
            scaffoldStep(`被除數 □ = ${d} × ${q} + ${maxR} = ?`, `Dividend □ = ${d} × ${q} + ${maxR} = ?`, maxDiv)
          ]
        }
      };
    }
    if (tp === 11) {
      const H = pick([2, 3, 4, 5, 7, 8]), U = 5;
      const valid = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter(d => (H + d + U) % 3 === 0);
      const invalid = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter(d => (H + d + U) % 3 !== 0);
      const ans = pick(valid), traps = shuf(invalid).slice(0, 3);
      return {
        subType: 'm2_divmulti',
        q: { zh: `以下哪個數字填進 □ 後，能令三位數 ${H}□${U} 同時被 3 和 5 整除？`, en: `Which digit can replace □ so that ${H}□${U} is divisible by BOTH 3 and 5?` },
        keywords: [bi('同時被 3 和 5 整除', 'divisible by 3 and 5'), bi(`${H}□${U}`, `${H}□${U}`)],
        ...numOpts(ans, traps),
        numAns: null,
        answer: String(ans),
        exp: {
          zh: `${H}□${U} 個位是 5 已可被 5 整除；${H} + ${ans} + ${U} = ${H + ans + U} 是 3 的倍數，所以選 ${ans}。`,
          en: `${H}□${U} ends in 5 (divisible by 5); ${H} + ${ans} + ${U} = ${H + ans + U} is divisible by 3, so choose ${ans}.`
        },
        scaffold: {
          step1Hint: bi(`個位是 5 已滿足被 5 整除；只要各位數字之和能被 3 整除即可！`, `Ending in 5 already satisfies ÷ 5; make the sum of all digits a multiple of 3!`),
          subSteps: [
            scaffoldStep(`已知數字之和：${H} + ${U} = ?`, `Sum of known digits: ${H} + ${U} = ?`, H + U),
            scaffoldStep(`選項中哪個數字能令總和被 3 整除？`, `Which option digit makes the total digit sum divisible by 3?`, ans)
          ]
        }
      };
    }
    if (tp === 1) {
      const d = rnd(12, 26), q = rnd(11, 28), n = d * q;
      return {
        subType: 'm2_exact',
        q: { zh: `計算：${n} ÷ ${d} = ?`, en: `Calculate: ${n} ÷ ${d} = ?` },
        ...numOpts(q, [q + 1, q - 1, q + 2, q + 10]),
        exp: { zh: `因為 ${d} × ${q} = ${n}，所以商是 ${q}。`, en: `Since ${d} × ${q} = ${n}, the quotient is ${q}.` }
      };
    }
    if (tp === 2) {
      const d = rnd(11, 24), q = rnd(7, 22), r = rnd(1, d - 1), n = d * q + r;
      const ans = `${q} ... ${r}`;
      const set = new Set([ans]);
      [`${q + 1} ... ${r}`, `${Math.max(1, q - 1)} ... ${r}`, `${q} ... ${r === 1 ? 2 : r - 1}`, `${q} ... ${r + 1 < d ? r + 1 : 1}`].forEach(s => { if (set.size < 4) set.add(s); });
      const opts = shuf([...set]).map(s => ({ zh: s, en: s, v: s }));
      return {
        subType: 'm2_rem',
        q: { zh: `計算（以「商 ... 餘數」表示）：${n} ÷ ${d} = ?`, en: `Calculate (quotient ... remainder): ${n} ÷ ${d} = ?` },
        opts, ansIdx: opts.findIndex(o => o.v === ans), numAns: ans,
        exp: { zh: `${d} × ${q} = ${d * q}，餘下 ${n} - ${d * q} = ${r}，答案是 ${ans}。`, en: `${d} × ${q} = ${d * q}, remainder ${n} - ${d * q} = ${r}. Answer: ${ans}.` }
      };
    }
    if (tp === 3) {
      const ans = rnd(12, 88) * 10;
      return {
        subType: 'm2_div2510',
        q: { zh: '以下哪個數可以同時被 2、5 和 10 整除？', en: 'Which number is divisible by 2, 5, and 10?' },
        ...numOpts(ans, [ans + 5, ans + 2, ans + 4]),
        numAns: null,
        exp: { zh: `同時被 2、5、10 整除的數個位必須是 0，答案是 ${ans}。`, en: `Numbers divisible by 2, 5, and 10 must end in 0: ${ans}.` }
      };
    }
    if (tp === 4) {
      const ans = rnd(35, 290) * 3;
      const digSum = String(ans).split('').reduce((s, d) => s + Number(d), 0);
      return {
        subType: 'm2_div3',
        q: { zh: '以下哪個數可以被 3 整除？', en: 'Which number is divisible by 3?' },
        ...numOpts(ans, [ans + 1, ans + 2, ans + 4]),
        numAns: null,
        exp: { zh: `${ans} 的各位數字之和為 ${digSum}，是 3 的倍數，所以可被 3 整除。`, en: `Sum of digits of ${ans} is ${digSum}, which is divisible by 3.` }
      };
    }
    if (tp === 5) {
      const cap = pick([16, 20, 24]), full = rnd(5, 9), rem = rnd(3, cap - 2), tot = cap * full + rem, ans = full + 1;
      return {
        subType: 'm2_bus',
        q: { zh: `${tot} 位同學去旅行，每輛巴士最多載 ${cap} 人，最少要租多少輛巴士？`, en: `${tot} students go on a trip. Each bus fits at most ${cap}. At least how many buses are needed?` },
        ...numOpts(ans, [full, full + 2, Math.max(1, full - 1)]),
        exp: { zh: `${tot} ÷ ${cap} = ${full} ... ${rem}，餘下 ${rem} 人需多租 1 輛，共 ${ans} 輛。`, en: `${tot} ÷ ${cap} = ${full} ... ${rem}. Extra 1 bus needed for the ${rem} students: ${ans} buses.` }
      };
    }
    if (tp === 6) {
      const price = pick([14, 16, 18, 22, 24]), ans = rnd(5, 11), rem = rnd(3, price - 2), money = price * ans + rem;
      return {
        subType: 'm2_crayon',
        q: { zh: `每盒彩筆售 $${price}，志明有 $${money}，最多可買多少盒彩筆？`, en: `Each crayon box costs $${price}. Tom has $${money}. At most how many boxes can he buy?` },
        ...numOpts(ans, [ans + 1, ans + 2, Math.max(1, ans - 1)]),
        exp: { zh: `${money} ÷ ${price} = ${ans} ... ${rem}，餘下 $${rem} 不夠再買 1 盒，所以最多可買 ${ans} 盒。`, en: `${money} ÷ ${price} = ${ans} ... ${rem}. Remaining $${rem} is not enough for another box, so ${ans} boxes.` }
      };
    }
    if (tp === 7) {
      const mode = rnd(1, 3);
      if (mode === 1) {
        const ans = rnd(2, 9) * 10;
        return {
          subType: 'm2_divrange',
          q: { zh: `在 ${ans - 4} 至 ${ans + 4} 之間，哪個數可以同時被 2、5 和 10 整除？`, en: `Between ${ans - 4} and ${ans + 4}, which number is divisible by 2, 5, and 10?` },
          ...numOpts(ans, [ans - 2, ans + 2, ans + 4]),
          exp: { zh: `同時被 2、5、10 整除的數個位必須是 0，在 ${ans - 4} 至 ${ans + 4} 之間只有 ${ans}。`, en: `A number divisible by 2, 5, and 10 must end in 0; between ${ans - 4} and ${ans + 4}, it is ${ans}.` }
        };
      }
      if (mode === 2) {
        const ans = rnd(12, 32) * 3;
        const lo = ans - rnd(1, 2), hi = lo + 2;
        return {
          subType: 'm2_divrange',
          q: { zh: `在 ${lo} 至 ${hi} 之間，哪個數可以被 3 整除？`, en: `Between ${lo} and ${hi}, which number is divisible by 3?` },
          ...numOpts(ans, [ans - 1, ans + 1, ans + 2]),
          exp: { zh: `在 ${lo} 至 ${hi} 之間，只有 ${ans} 可以被 3 整除。`, en: `Between ${lo} and ${hi}, only ${ans} is divisible by 3.` }
        };
      }
      const ans = rnd(7, 19) * 5;
      return {
        subType: 'm2_divrange',
        q: { zh: `在 ${ans - 2} 至 ${ans + 2} 之間，哪個數可以被 5 整除？`, en: `Between ${ans - 2} and ${ans + 2}, which number is divisible by 5?` },
        ...numOpts(ans, [ans - 2, ans - 1, ans + 1]),
        exp: { zh: `被 5 整除的數個位是 0 或 5，在 ${ans - 2} 至 ${ans + 2} 之間只有 ${ans}。`, en: `Numbers divisible by 5 end in 0 or 5; between ${ans - 2} and ${ans + 2}, it is ${ans}.` }
      };
    }
    if (tp === 8) {
      const d = rnd(12, 24), h = rnd(1, 3), u = rnd(2, 8);
      const q = h * 100 + u, n = d * q, trap = h * 10 + u;
      return {
        subType: 'm2_midzero',
        q: { zh: `計算：${n} ÷ ${d} = ?`, en: `Calculate: ${n} ÷ ${d} = ?` },
        ...numOpts(q, [trap, q + 10, Math.max(101, q - 10), q + 1]),
        exp: {
          zh: `直式計算：百位 ${d * h} ÷ ${d} = ${h}，十位不夠除必須在商的十位補「0」佔位，再算 ${d * u} ÷ ${d} = ${u}，所以商是 ${q}（切勿漏寫中間的 0 變成 ${trap}）。`,
          en: `Hundreds: ${d * h} ÷ ${d} = ${h}; tens place is < ${d}, so write "0" as placeholder, then ${d * u} ÷ ${d} = ${u}. Quotient = ${q} (not ${trap}).`
        }
      };
    }
    const d = rnd(12, 22), q = rnd(6, 14), r = rnd(2, d - 2), ans = d * q + r;
    return {
      subType: 'm2_inv',
      q: { zh: `某數除以 ${d}，商是 ${q}，餘數是 ${r}，這個數是多少？`, en: `A number divided by ${d} gives quotient ${q} and remainder ${r}. What is this number?` },
      ...numOpts(ans, [d * q, d * q - r, (d + 1) * q + r]),
      exp: { zh: `被除數 ＝ 除數 × 商 ＋ 餘數 ＝ ${d} × ${q} + ${r} = ${d * q} + ${r} = ${ans}。`, en: `Dividend = ${d} × ${q} + ${r} = ${d * q} + ${r} = ${ans}.` }
    };
  },
  m4(tier = 0) {
    const bank = [
      { sub: 'm4_sq_diag',
        q: { zh: '沿紅色虛線（對角線）剪開正方形，會得到兩個甚麼圖形？', en: 'Cut the square along the red dashed diagonal. What 2 shapes are formed?' },
        svg: `<svg viewBox="0 0 200 112" class="w-48 h-28 mx-auto"><rect x="60" y="16" width="80" height="80" fill="rgba(244,114,182,0.16)" stroke="#f472b6" stroke-width="3"/><line x1="60" y1="16" x2="140" y2="96" stroke="#f87171" stroke-width="3" stroke-dasharray="6 4"/></svg>`,
        a: { zh: '兩個等腰直角三角形', en: '2 right-angled isosceles triangles' },
        w: [{ zh: '兩個長方形', en: '2 rectangles' }, { zh: '兩個梯形', en: '2 trapeziums' }, { zh: '兩個菱形', en: '2 rhombuses' }],
        e: { zh: '正方形沿對角線剪開得到兩個全等的等腰直角三角形。', en: 'Cutting a square diagonally yields 2 identical right-angled isosceles triangles.' } },
      { sub: 'm4_para_vert',
        q: { zh: '沿紅色垂直虛線剪開平行四邊形，會分割成哪兩個圖形？', en: 'Cut the parallelogram along the red vertical line. What 2 shapes do you get?' },
        svg: `<svg viewBox="0 0 200 112" class="w-48 h-28 mx-auto"><polygon points="62,20 168,20 142,92 36,92" fill="rgba(56,189,248,0.16)" stroke="#38bdf8" stroke-width="3"/><line x1="62" y1="20" x2="62" y2="92" stroke="#f87171" stroke-width="3" stroke-dasharray="6 4"/><path d="M62,81 L73,81 L73,92" fill="none" stroke="#fbbf24" stroke-width="2"/></svg>`,
        a: { zh: '直角三角形和直角梯形', en: 'Right triangle & right trapezium' },
        w: [{ zh: '兩個長方形', en: '2 rectangles' }, { zh: '兩個正方形', en: '2 squares' }, { zh: '兩個菱形', en: '2 rhombuses' }],
        e: { zh: '左邊是直角三角形，右邊留下一組平行邊與直角，是直角梯形。', en: 'Left piece is a right triangle; right piece is a right-angled trapezium.' } },
      { sub: 'm4_trap_para',
        q: { zh: '沿紅色虛線（與右邊腰平行）剪開梯形，會得到哪兩個圖形？', en: 'Cut the trapezium parallel to its right side. What 2 shapes are formed?' },
        svg: `<svg viewBox="0 0 200 112" class="w-48 h-28 mx-auto"><polygon points="68,22 136,22 164,92 40,92" fill="rgba(251,191,36,0.16)" stroke="#fbbf24" stroke-width="3"/><line x1="68" y1="22" x2="96" y2="92" stroke="#f87171" stroke-width="3" stroke-dasharray="6 4"/></svg>`,
        a: { zh: '三角形和平行四邊形', en: 'Triangle & parallelogram' },
        w: [{ zh: '兩個長方形', en: '2 rectangles' }, { zh: '兩個正方形', en: '2 squares' }, { zh: '兩個三角形', en: '2 triangles' }],
        e: { zh: '紅線與右斜邊平行且上下底平行，右邊是平行四邊形，左邊是三角形。', en: 'The cut creates a parallelogram on the right and a triangle on the left.' } },
      { sub: 'm4_eqtri_join',
        q: { zh: '把兩個完全相同的等邊三角形拼合其中一條邊，會拼成甚麼？', en: 'Join 2 identical equilateral triangles along one side. What shape forms?' },
        svg: `<svg viewBox="0 0 200 112" class="w-48 h-28 mx-auto"><polygon points="34.183,56 100,18 100,94" fill="rgba(163,230,53,0.18)" stroke="#a3e635" stroke-width="2.5"/><polygon points="165.817,56 100,18 100,94" fill="rgba(52,211,153,0.18)" stroke="#34d399" stroke-width="2.5"/><line x1="100" y1="18" x2="100" y2="94" stroke="#f87171" stroke-width="2.2" stroke-dasharray="5 4"/></svg>`,
        a: { zh: '菱形', en: 'Rhombus' },
        w: [{ zh: '長方形', en: 'Rectangle' }, { zh: '正方形', en: 'Square' }, { zh: '梯形', en: 'Trapezium' }],
        e: { zh: '外圍四條邊相等但沒有直角，所以拼成菱形。', en: 'All 4 outer sides are equal with 60°/120° angles, forming a rhombus.' } },
      { sub: 'm4_rect_corner',
        q: { zh: '沿紅色虛線剪去長方形的一隻角，剩下的圖形有多少條邊？', en: 'Cut off one corner of the rectangle along the red dashed line. How many sides remain?' },
        svg: `<svg viewBox="0 0 200 112" class="w-48 h-28 mx-auto"><rect x="36" y="20" width="128" height="72" fill="rgba(56,189,248,0.16)" stroke="#38bdf8" stroke-width="3"/><line x1="126" y1="20" x2="164" y2="54" stroke="#f87171" stroke-width="3" stroke-dasharray="6 4"/></svg>`,
        a: { zh: '5 條邊（五邊形）', en: '5 sides (Pentagon)' },
        w: [{ zh: '4 條邊（四邊形）', en: '4 sides (Quadrilateral)' }, { zh: '3 條邊（三角形）', en: '3 sides (Triangle)' }, { zh: '6 條邊（六邊形）', en: '6 sides (Hexagon)' }],
        e: { zh: '剪去一隻角後，原本的直角變成一條斜邊，圖形共有 5 條邊（五邊形）。', en: 'Cutting one corner replaces 1 vertex with a new edge, leaving 5 sides (a pentagon).' } },
      { sub: 'm4_rtrap_join',
        q: { zh: '把兩個完全相同的直角梯形（如圖）拼合斜邊，可以拼成甚麼圖形？', en: 'Join 2 identical right trapeziums along their slanted edge (as shown). What shape forms?' },
        svg: `<svg viewBox="0 0 200 112" class="w-48 h-28 mx-auto"><polygon points="36,24 88,24 116,88 36,88" fill="rgba(244,114,182,0.18)" stroke="#f472b6" stroke-width="2.5"/><polygon points="88,24 168,24 168,88 116,88" fill="rgba(56,189,248,0.18)" stroke="#38bdf8" stroke-width="2.5"/><line x1="88" y1="24" x2="116" y2="88" stroke="#f87171" stroke-width="2.5" stroke-dasharray="5 4"/></svg>`,
        a: { zh: '長方形', en: 'Rectangle' },
        w: [{ zh: '三角形', en: 'Triangle' }, { zh: '五邊形', en: 'Pentagon' }, { zh: '菱形', en: 'Rhombus' }],
        e: { zh: '兩個相同直角梯形顛倒拼合斜邊後，四角都是直角，拼成一個長方形。', en: 'Rotating and joining two identical right trapeziums along the slanted side forms a rectangle.' } },
      { sub: 'm4_para_diag',
        q: { zh: '沿紅色虛線（對角線）剪開平行四邊形，會得到兩個甚麼圖形？', en: 'Cut the parallelogram along the red dashed diagonal. What 2 shapes are formed?' },
        svg: `<svg viewBox="0 0 200 112" class="w-48 h-28 mx-auto"><polygon points="58,20 168,20 142,92 32,92" fill="rgba(192,132,252,0.16)" stroke="#c084fc" stroke-width="3"/><line x1="58" y1="20" x2="142" y2="92" stroke="#f87171" stroke-width="3" stroke-dasharray="6 4"/></svg>`,
        a: { zh: '兩個全等三角形', en: '2 identical triangles' },
        w: [{ zh: '兩個長方形', en: '2 rectangles' }, { zh: '兩個梯形', en: '2 trapeziums' }, { zh: '兩個正方形', en: '2 squares' }],
        e: { zh: '平行四邊形沿對角線剪開，會分成兩個大小和形狀完全相同的三角形。', en: 'Cutting any parallelogram along a diagonal splits it into 2 congruent triangles.' } },
      { sub: 'm4_rect_mid',
        q: { zh: '沿紅色虛線連接長方形兩條長邊的中點剪開，會得到兩個甚麼圖形？', en: 'Cut the rectangle between the midpoints of its two longer sides. What 2 shapes form?' },
        svg: `<svg viewBox="0 0 200 112" class="w-48 h-28 mx-auto"><rect x="30" y="26" width="140" height="60" fill="rgba(52,211,153,0.16)" stroke="#34d399" stroke-width="3"/><line x1="100" y1="26" x2="100" y2="86" stroke="#f87171" stroke-width="3" stroke-dasharray="6 4"/></svg>`,
        a: { zh: '兩個長方形', en: '2 rectangles' },
        w: [{ zh: '兩個三角形', en: '2 triangles' }, { zh: '兩個梯形', en: '2 trapeziums' }, { zh: '兩個菱形', en: '2 rhombuses' }],
        e: { zh: '剪開後兩邊仍有四個直角和兩組對邊平行，所以得到兩個較小的長方形。', en: 'Both halves still have 4 right angles and parallel opposite sides, forming 2 rectangles.' } },
      { sub: 'm4_tangram_2',
        q: { zh: '用七巧板中兩塊完全相同的等腰直角三角形，拼合最長邊，可以拼成甚麼圖形？', en: 'Join 2 identical tangram right isosceles triangles along their longest edge. What shape forms?' },
        svg: `<svg viewBox="0 0 200 112" class="w-48 h-28 mx-auto"><polygon points="62,18 138,18 62,94" fill="rgba(251,191,36,0.18)" stroke="#fbbf24" stroke-width="2.5"/><polygon points="138,18 138,94 62,94" fill="rgba(244,114,182,0.18)" stroke="#f472b6" stroke-width="2.5"/><line x1="62" y1="94" x2="138" y2="18" stroke="#f87171" stroke-width="2.5" stroke-dasharray="5 4"/></svg>`,
        a: { zh: '正方形', en: 'Square' },
        w: [{ zh: '梯形', en: 'Trapezium' }, { zh: '五邊形', en: 'Pentagon' }, { zh: '六邊形', en: 'Hexagon' }],
        e: { zh: '兩塊相同的等腰直角三角形拼合斜邊，四邊相等且四角為直角，拼成正方形。', en: 'Joining two identical right isosceles triangles along the hypotenuse forms a square.' } },
      { sub: 'm4_trap_mid',
        q: { zh: '沿紅色虛線（連接等腰梯形上下底的中點）剪開，會分割成兩個甚麼圖形？', en: 'Cut the isosceles trapezium along the line joining the midpoints of its parallel sides. What 2 shapes form?' },
        svg: `<svg viewBox="0 0 200 112" class="w-48 h-28 mx-auto"><polygon points="64,22 136,22 164,90 36,90" fill="rgba(251,191,36,0.16)" stroke="#fbbf24" stroke-width="3"/><line x1="100" y1="22" x2="100" y2="90" stroke="#f87171" stroke-width="3" stroke-dasharray="6 4"/><path d="M100,33 L111,33 L111,22 M100,79 L111,79 L111,90" fill="none" stroke="#38bdf8" stroke-width="2"/></svg>`,
        a: { zh: '兩個直角梯形', en: '2 right trapeziums' },
        w: [{ zh: '兩個三角形', en: '2 triangles' }, { zh: '兩個平行四邊形', en: '2 parallelograms' }, { zh: '兩個長方形', en: '2 rectangles' }],
        e: { zh: '中間垂直切線與上下底形成直角，左右兩邊各有一組平行邊和兩個直角，是兩個直角梯形。', en: 'The perpendicular cut creates 2 right angles on each half, forming 2 right trapeziums.' } },
      { sub: 'm4_cut_choice',
        q: { zh: '把長方形沿圖中紅色斜線剪開（經過中心），會剪成兩個相同的甚麼圖形？', en: 'Cut the rectangle along the slanted red line through its centre. What 2 identical shapes are formed?' },
        svg: `<svg viewBox="0 0 200 112" class="w-48 h-28 mx-auto"><rect x="36" y="20" width="128" height="72" fill="rgba(56,189,248,0.16)" stroke="#38bdf8" stroke-width="3"/><line x1="82" y1="20" x2="118" y2="92" stroke="#f87171" stroke-width="3" stroke-dasharray="6 4"/><path d="M36,31 L47,31 L47,20 M153,92 L153,81 L164,81" fill="none" stroke="#fbbf24" stroke-width="2"/></svg>`,
        a: { zh: '兩個直角梯形', en: '2 right trapeziums' },
        w: [{ zh: '兩個等腰三角形', en: '2 isosceles triangles' }, { zh: '兩個菱形', en: '2 rhombuses' }, { zh: '兩個正方形', en: '2 squares' }],
        e: { zh: '長方形上下對邊平行，兩端各有兩個直角，斜切後得到兩個全等的直角梯形。', en: 'Opposite sides are parallel with right angles at the ends, so the slanted cut yields 2 identical right trapeziums.' } },
      { sub: 'm4_cut_choice',
        q: { zh: '把兩個完全相同的直角三角形（非等腰）沿最長邊拼合，可以拼出甚麼圖形？', en: 'Join 2 identical scalene right-angled triangles along their longest side. Which shape can form?' },
        svg: `<svg viewBox="0 0 200 112" class="w-48 h-28 mx-auto"><polygon points="40,22 142,22 58,90" fill="rgba(52,211,153,0.18)" stroke="#34d399" stroke-width="2.5"/><polygon points="142,22 160,90 58,90" fill="rgba(56,189,248,0.18)" stroke="#38bdf8" stroke-width="2.5"/><line x1="142" y1="22" x2="58" y2="90" stroke="#f87171" stroke-width="2.5" stroke-dasharray="5 4"/></svg>`,
        a: { zh: '平行四邊形', en: 'Parallelogram' },
        w: [{ zh: '正方形', en: 'Square' }, { zh: '等邊三角形', en: 'Equilateral triangle' }, { zh: '正五邊形', en: 'Regular pentagon' }],
        e: { zh: '兩個全等三角形拼合對應邊，可拼成對邊平行且相等的平行四邊形（或長方形）。', en: 'Joining two congruent right triangles along their longest side forms a parallelogram (or rectangle).' } }
    ];
    const pool = tier === 1 ? bank.filter(x => ['m4_sq_diag', 'm4_eqtri_join', 'm4_rect_mid'].includes(x.sub))
      : tier === 2 ? bank.filter(x => ['m4_para_vert', 'm4_para_diag', 'm4_trap_para', 'm4_trap_mid'].includes(x.sub))
      : tier === 3 ? bank.filter(x => ['m4_rect_corner', 'm4_rtrap_join', 'm4_tangram_2', 'm4_cut_choice'].includes(x.sub))
      : bank;
    const it = pick(pool), opts = shuf([it.a, ...it.w]);
    return {
      subType: it.sub,
      q: it.q,
      svgBi: { zh: it.svg, en: it.svg },
      opts,
      ansIdx: opts.indexOf(it.a),
      answer: it.a,
      exp: it.e,
      scaffold: m4Scaffold(it.sub, it.a)
    };
  },

  m6(tier = 0) {
    const tp = tier === 1 ? pick([1, 2])
      : tier === 2 ? pick([3, 6, 7])
      : tier === 3 ? pick([4, 5, 8])
      : rnd(1, 8);
    if (tp === 7) {
      const primes = [11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47];
      const composites = [15, 21, 25, 27, 33, 35, 39, 45, 49];
      const ans = pick(primes);
      const traps = shuf(composites).slice(0, 3);
      return {
        subType: 'm6_prime',
        q: { zh: `以下哪個數是質數（只有 1 和它自己兩個因數）？`, en: `Which of the following is a PRIME number (only 2 factors: 1 and itself)?` },
        keywords: [bi('質數', 'prime number'), bi('2 個因數', '2 factors')],
        ...numOpts(ans, traps),
        numAns: null,
        answer: String(ans),
        exp: {
          zh: `${ans} 只能被 1 和 ${ans} 整除，共有 2 個因數，所以是質數。`,
          en: `${ans} is only divisible by 1 and ${ans} (2 factors), so it is a prime number.`
        },
        scaffold: {
          step1Hint: bi(`質數只有「1」和「它自己」兩個因數；檢查哪個選項不能被 3、5 或 7 整除！`, `A prime number has only 2 factors (1 and itself); check which option cannot be divided by 3, 5, or 7!`),
          subSteps: [
            scaffoldStep('質數共有多少個因數？', 'How many factors does a prime number have?', 2),
            scaffoldStep('以上選項中哪個數是質數？', 'Which option is the prime number?', ans)
          ]
        }
      };
    }
    if (tp === 8) {
      const N = pick([24, 28, 30, 32, 36, 40, 42, 48]);
      const properFactors = [];
      const nonFactors = [];
      for (let i = 2; i <= 12; i++) {
        if (N % i === 0) properFactors.push(i);
        else nonFactors.push(i);
      }
      const ans = pick(nonFactors);
      const traps = shuf(properFactors).slice(0, 3);
      return {
        subType: 'm6_grouping',
        q: { zh: `老師把 ${N} 位同學平均分成若干組（每組多於 1 人且少於 ${N} 人），以下哪個不可能是每組的人數？`, en: `A teacher divides ${N} students into equal groups (more than 1 and fewer than ${N} per group). Which CANNOT be the group size?` },
        keywords: [bi('平均分組', 'equal groups'), bi(`${N} 位同學`, `${N} students`)],
        ...numOpts(ans, traps),
        numAns: null,
        answer: String(ans),
        exp: {
          zh: `每組人數必須是 ${N} 的因數；${N} 不能被 ${ans} 整除，所以不可能是 ${ans} 人一組。`,
          en: `Group size must be a factor of ${N}; ${N} is not divisible by ${ans}, so ${ans} per group is impossible.`
        },
        scaffold: {
          step1Hint: bi(`能「平均分組」代表每組人數必須是 ${N} 的因數，找出不能整除 ${N} 的數！`, `Equal grouping means the group size must divide ${N} evenly; find the non-factor!`),
          subSteps: [
            scaffoldStep(`要平均分成每組人數相同，每組人數必須能整除哪個總數？`, `To divide equally, the group size must divide which total?`, N),
            scaffoldStep(`哪個選項不能整除 ${N}？`, `Which option does NOT divide ${N} evenly?`, ans)
          ]
        }
      };
    }
    if (tp === 1) {
      const N = pick([24, 28, 32, 36, 42, 48, 54]);
      const facs = []; for (let i = 2; i < N; i++) if (N % i === 0) facs.push(i);
      const ans = pick(facs), bad = []; for (let i = 3; i <= 18; i++) if (N % i !== 0) bad.push(i);
      return {
        subType: 'm6_isfac',
        q: { zh: `以下哪個數是 ${N} 的因數？`, en: `Which number is a FACTOR of ${N}?` },
        ...numOpts(ans, shuf(bad).slice(0, 3)),
        numAns: null,
        exp: { zh: `${N} ÷ ${ans} = ${N / ans} 剛好整除，所以 ${ans} 是因數。`, en: `${N} ÷ ${ans} = ${N / ans} exactly, so ${ans} is a factor.` }
      };
    }
    if (tp === 2) {
      const k = rnd(6, 13), nth = rnd(4, 9), ans = k * nth;
      return {
        subType: 'm6_nthmul',
        q: { zh: `${k} 的第 ${nth} 個倍數是多少？`, en: `What is the ${nth}th multiple of ${k}?` },
        ...numOpts(ans, [k * (nth - 1), k * (nth + 1), ans + 2]),
        exp: { zh: `${k} × ${nth} = ${ans}。`, en: `${k} × ${nth} = ${ans}.` }
      };
    }
    if (tp === 3) {
      const N = pick([12, 15, 16, 18, 20, 24, 27, 28, 30, 32, 36, 40]);
      const facs = []; for (let i = 1; i <= N; i++) if (N % i === 0) facs.push(i);
      return {
        subType: 'm6_faccount',
        q: { zh: `${N} 共有多少個因數？`, en: `How many factors does ${N} have?` },
        ...numOpts(facs.length, [facs.length - 1, facs.length + 1, facs.length + 2]),
        exp: { zh: `${N} 的因數有 ${facs.join(', ')}，共 ${facs.length} 個。`, en: `Factors of ${N}: ${facs.join(', ')} (${facs.length} total).` }
      };
    }
    if (tp === 4) {
      const [a, b, ans, traps] = pick([
        [4, 24, 12, [6, 16, 18]],
        [6, 36, 18, [8, 24, 9]],
        [5, 30, 15, [12, 20, 25]],
        [8, 32, 16, [12, 24, 4]],
        [3, 27, 9, [6, 12, 18]]
      ]);
      return {
        subType: 'm6_dual',
        q: { zh: `以下哪個數既是 ${a} 的倍數，又是 ${b} 的因數？`, en: `Which number is BOTH a multiple of ${a} AND a factor of ${b}?` },
        ...numOpts(ans, traps),
        numAns: null,
        exp: { zh: `${ans} ÷ ${a} = ${ans / a}（是 ${a} 的倍數），且 ${b} ÷ ${ans} = ${b / ans}（是 ${b} 的因數）。`, en: `${ans} is a multiple of ${a} (${a}×${ans / a}) and divides ${b} (${b}÷${ans}=${b / ans}).` }
      };
    }
    if (tp === 5) {
      const N = pick([12, 16, 18, 20, 24, 28, 30, 36]);
      const facs = []; for (let i = 1; i <= N; i++) if (N % i === 0) facs.push(i);
      return {
        subType: 'm6_revfac',
        q: { zh: `某數的所有因數是 ${facs.join(', ')}，這個數是多少？`, en: `All factors of a number are ${facs.join(', ')}. What is this number?` },
        ...numOpts(N, [N * 2, Math.floor(N / 2), N + 2]),
        exp: { zh: `一個數最大的因數就是它自己，列表中最大的因數是 ${N}，所以這個數是 ${N}。`, en: `The largest factor of a number is itself (${N}).` }
      };
    }
    const n = rnd(14, 38), askF = Math.random() < 0.5;
    return {
      subType: 'm6_self',
      q: askF ? { zh: `${n} 最大的因數是多少？`, en: `What is the LARGEST factor of ${n}?` }
        : { zh: `${n} 最小的倍數是多少？`, en: `What is the SMALLEST multiple of ${n}?` },
      ...numOpts(n, [1, n * 2, Math.floor(n / 2)]),
      exp: { zh: `任何正整數最大的因數和最小的倍數都是它自己（${n}）。`, en: `The largest factor and smallest multiple of ${n} is ${n} itself.` }
    };
  },

  m7(tier = 0) {
    const tp = tier === 1 ? pick([1, 2])
      : tier === 2 ? pick([3, 5, 7])
      : tier === 3 ? pick([4, 6, 8])
      : rnd(1, 8);
    if (tp === 7) {
      const isMultiplePair = Math.random() < 0.5;
      const askHcf = Math.random() < 0.5;
      if (isMultiplePair) {
        const [a, b] = pick([[6, 24], [7, 21], [8, 32], [9, 27], [5, 35], [12, 36]]);
        const ans = askHcf ? a : b;
        return {
          subType: 'm7_rel',
          q: askHcf
            ? { zh: `因為 ${b} 是 ${a} 的倍數，${a} 和 ${b} 的最大公因數（H.C.F.）是多少？`, en: `Since ${b} is a multiple of ${a}, what is the H.C.F. of ${a} and ${b}?` }
            : { zh: `因為 ${b} 是 ${a} 的倍數，${a} 和 ${b} 的最小公倍數（L.C.M.）是多少？`, en: `Since ${b} is a multiple of ${a}, what is the L.C.M. of ${a} and ${b}?` },
          keywords: [bi('倍數關係', 'multiple pair'), bi(askHcf ? 'H.C.F.' : 'L.C.M.', askHcf ? 'H.C.F.' : 'L.C.M.')],
          ...numOpts(ans, [askHcf ? b : a, 1, a + b, Math.max(2, Math.floor(ans / 2))]),
          exp: {
            zh: `當大數是小數的倍數時，H.C.F. 是較小的數（${a}），L.C.M. 是較大的數（${b}），所以答案是 ${ans}。`,
            en: `When one number is a multiple of the other, H.C.F. is the smaller (${a}) and L.C.M. is the larger (${b}), so the answer is ${ans}.`
          },
          scaffold: {
            step1Hint: bi(`當 ${b} 是 ${a} 的倍數時，不用短除法：H.C.F. = 較小數，L.C.M. = 較大數！`, `When ${b} is a multiple of ${a}: H.C.F. = smaller number, L.C.M. = larger number!`),
            subSteps: [
              scaffoldStep(`${b} ÷ ${a} 是否剛好整除？`, `Does ${a} divide ${b} evenly?`, '是', ['yes']),
              scaffoldStep(`所以 ${a} 和 ${b} 的 ${askHcf ? 'H.C.F.' : 'L.C.M.'} 是多少？`, `So what is the ${askHcf ? 'H.C.F.' : 'L.C.M.'} of ${a} and ${b}?`, ans)
            ]
          }
        };
      }
      const [a, b] = pick([[4, 9], [5, 7], [8, 9], [7, 10], [5, 12], [6, 11]]);
      const ans = askHcf ? 1 : a * b;
      return {
        subType: 'm7_rel',
        q: askHcf
          ? { zh: `${a} 和 ${b} 只有公因數 1（互質），它們的最大公因數（H.C.F.）是多少？`, en: `${a} and ${b} are coprime (only common factor 1). What is their H.C.F.?` }
          : { zh: `${a} 和 ${b} 只有公因數 1（互質），它們的最小公倍數（L.C.M.）是多少？`, en: `${a} and ${b} are coprime (only common factor 1). What is their L.C.M.?` },
        keywords: [bi('互質', 'coprime'), bi(askHcf ? 'H.C.F.' : 'L.C.M.', askHcf ? 'H.C.F.' : 'L.C.M.')],
        ...numOpts(ans, askHcf ? [a, b, a + b] : [1, a + b, a * b + a]),
        exp: {
          zh: `${a} 和 ${b} 互質，H.C.F. 是 1，L.C.M. 是兩數相乘 ${a} × ${b} = ${a * b}，所以答案是 ${ans}。`,
          en: `${a} and ${b} are coprime, so H.C.F. = 1 and L.C.M. = ${a} × ${b} = ${a * b}. Answer: ${ans}.`
        },
        scaffold: {
          step1Hint: bi(`互質的兩個數沒有大於 1 的公因數：H.C.F. = 1，L.C.M. = 兩數之積！`, `Coprime numbers share only 1: H.C.F. = 1, L.C.M. = product of the two numbers!`),
          subSteps: [
            scaffoldStep(`${a} 和 ${b} 除了 1 以外還有其他公因數嗎？`, `Do ${a} and ${b} have any common factor other than 1?`, '沒有', ['no', '否']),
            scaffoldStep(`所以 ${askHcf ? 'H.C.F.' : 'L.C.M.'} 是多少？`, `So what is the ${askHcf ? 'H.C.F.' : 'L.C.M.'}?`, ans)
          ]
        }
      };
    }
    if (tp === 8) {
      const [a, b] = pick([[4, 6], [6, 8], [6, 9], [8, 12], [5, 6]]);
      const rem = rnd(1, Math.min(a, b) - 1), base = lcm(a, b), ans = base + rem;
      return {
        subType: 'm7_rem_lcm',
        q: { zh: `把一盒糖果每 ${a} 粒一袋或每 ${b} 粒一袋，都剛好餘下 ${rem} 粒。這盒糖果最少有多少粒？`, en: `Packing sweets into bags of ${a} or ${b} always leaves ${rem} left over. What is the smallest possible number of sweets?` },
        keywords: [bi('最少', 'smallest'), bi(`餘下 ${rem} 粒`, `${rem} left over`)],
        ...numOpts(ans, [base, Math.max(1, base - rem), a * b + rem]),
        exp: {
          zh: `先求 ${a} 和 ${b} 的 L.C.M. = ${base}，再加上餘下的 ${rem} 粒：${base} + ${rem} = ${ans}（粒）。`,
          en: `Find L.C.M. of ${a} and ${b} = ${base}, then add the ${rem} leftover: ${base} + ${rem} = ${ans}.`
        },
        scaffold: {
          step1Hint: bi(`先求 ${a} 和 ${b} 的最小公倍數（L.C.M.），再加上餘下的 ${rem} 粒！`, `Find the L.C.M. of ${a} and ${b} first, then add ${rem}!`),
          subSteps: [
            scaffoldStep(`${a} 和 ${b} 的 L.C.M. 是多少？`, `What is the L.C.M. of ${a} and ${b}?`, base),
            scaffoldStep(`加上餘下的 ${rem} 粒：${base} + ${rem} = ?`, `Add the ${rem} leftover: ${base} + ${rem} = ?`, ans)
          ]
        }
      };
    }
    if (tp === 1) {
      const [a, b] = pick([[12, 18], [16, 24], [18, 27], [20, 30], [24, 36], [14, 21]]);
      const ans = gcd(a, b);
      return {
        subType: 'm7_hcf',
        q: { zh: `${a} 和 ${b} 的最大公因數（H.C.F.）是多少？`, en: `What is the H.C.F. of ${a} and ${b}?` },
        ...numOpts(ans, [ans * 2, Math.max(2, Math.floor(ans / 2)), ans + 2]),
        exp: { zh: `能同時整除 ${a} 和 ${b} 的最大數是 ${ans}。`, en: `The highest common factor dividing both ${a} and ${b} is ${ans}.` }
      };
    }
    if (tp === 2) {
      const [a, b] = pick([[4, 6], [6, 8], [6, 9], [8, 12], [9, 12], [10, 15]]);
      const ans = lcm(a, b);
      return {
        subType: 'm7_lcm',
        q: { zh: `${a} 和 ${b} 的最小公倍數（L.C.M.）是多少？`, en: `What is the L.C.M. of ${a} and ${b}?` },
        ...numOpts(ans, [ans * 2, gcd(a, b), ans + b, a * b]),
        exp: { zh: `${a} 和 ${b} 第一個相同的倍數是 ${ans}。`, en: `The least common multiple of ${a} and ${b} is ${ans}.` }
      };
    }
    if (tp === 3) {
      const [a, b] = pick([[4, 6], [6, 9], [6, 8], [4, 10]]), nth = pick([2, 3]), base = lcm(a, b), ans = base * nth;
      return {
        subType: 'm7_nthcm',
        q: { zh: `${a} 和 ${b} 的第 ${nth} 個公倍數是多少？`, en: `What is the ${nth === 2 ? '2nd' : '3rd'} common multiple of ${a} and ${b}?` },
        ...numOpts(ans, [base, base * (nth + 1), ans + a]),
        exp: { zh: `L.C.M. 是 ${base}，第 ${nth} 個公倍數是 ${base} × ${nth} = ${ans}。`, en: `L.C.M. is ${base}; ${nth === 2 ? '2nd' : '3rd'} common multiple = ${base} × ${nth} = ${ans}.` }
      };
    }
    if (tp === 4) {
      const [a, b, lo, hi, ans] = pick([
        [4, 6, 20, 30, 24],
        [4, 6, 30, 42, 36],
        [6, 8, 20, 30, 24],
        [6, 9, 30, 45, 36],
        [8, 12, 20, 35, 24]
      ]);
      return {
        subType: 'm7_range_cm',
        q: { zh: `在 ${lo} 至 ${hi} 之間，${a} 和 ${b} 的公倍數是多少？`, en: `Between ${lo} and ${hi}, what is the common multiple of ${a} and ${b}?` },
        ...numOpts(ans, [ans - a, ans + b, ans + 2]),
        exp: { zh: `${a} 和 ${b} 的 L.C.M. 是 ${lcm(a, b)}，在 ${lo} 至 ${hi} 之間的公倍數是 ${ans}。`, en: `L.C.M. of ${a} and ${b} is ${lcm(a, b)}; between ${lo} and ${hi}, it is ${ans}.` }
      };
    }
    if (tp === 5) {
      const [a, b] = pick([[12, 18], [16, 24], [18, 30]]);
      const h = gcd(a, b), cfs = []; for (let i = 1; i <= h; i++) if (h % i === 0) cfs.push(i);
      const ans = cfs.length;
      return {
        subType: 'm7_cfcount',
        q: { zh: `${a} 和 ${b} 共有多少個公因數？`, en: `How many common factors do ${a} and ${b} have?` },
        ...numOpts(ans, [ans + 1, Math.max(1, ans - 1), ans + 2]),
        exp: { zh: `公因數為 ${cfs.join(', ')}，共有 ${ans} 個。`, en: `Common factors: ${cfs.join(', ')} (${ans} total).` }
      };
    }
    if (Math.random() < 0.5) {
      const [a, b] = pick([[18, 24], [20, 30], [24, 36]]), ans = gcd(a, b);
      return {
        subType: 'm7_word',
        q: { zh: `把 ${a} 粒朱古力和 ${b} 粒糖果平均分進禮袋且沒有剩餘，最多可分成多少個禮袋？`, en: `${a} chocolates and ${b} candies are packed equally into gift bags with none left. At most how many bags can be made?` },
        ...numOpts(ans, [Math.max(2, Math.floor(ans / 2)), ans + 2, ans * 2]),
        exp: { zh: `求 ${a} 和 ${b} 的最大公因數（H.C.F.）= ${ans}（個禮袋）。`, en: `Find H.C.F. of ${a} and ${b} = ${ans} gift bags.` }
      };
    }
    const [m1, m2] = pick([[6, 8], [6, 9], [8, 12], [10, 15]]), ans = lcm(m1, m2);
    return {
      subType: 'm7_word',
      q: { zh: `紅色巴士每 ${m1} 分鐘開出一班，藍色巴士每 ${m2} 分鐘開出一班。兩輛巴士同時開出後，最少要過多少分鐘才會再次同時開出？`, en: `Red bus departs every ${m1} mins and Blue bus every ${m2} mins. After departing together, at least how many minutes until they depart together again?` },
      ...numOpts(ans, [ans * 2, m1 + m2, Math.max(2, gcd(m1, m2))]),
      exp: { zh: `求 ${m1} 和 ${m2} 的最小公倍數（L.C.M.）= ${ans}（分鐘）。`, en: `Find L.C.M. of ${m1} and ${m2} = ${ans} minutes.` }
    };
  },
};

const SUBTYPE_TIERS = {
  m1_2x2: 1, m1_est: 1, m1_3x2: 2, m1_smart: 2, m1_assoc: 3, m1_word: 3, m1_distrib: 3, m1_puzzle: 3,
  m2_exact: 1, m2_div2510: 1, m2_div3: 1, m2_rem: 2, m2_divrange: 2, m2_midzero: 2, m2_maxrem: 2, m2_bus: 3, m2_crayon: 3, m2_inv: 3, m2_divmulti: 3,
  m3_shape: 1, m3_rel: 2, m3_diag: 2, m3_class: 3,
  m4_sq_diag: 1, m4_eqtri_join: 1, m4_rect_mid: 1, m4_para_vert: 2, m4_para_diag: 2, m4_trap_para: 2, m4_trap_mid: 2, m4_rect_corner: 3, m4_rtrap_join: 3, m4_tangram_2: 3, m4_cut_choice: 3,
  dir_basic: 1, dir_relative: 2, dir_turn: 3, dir_twostep: 3,
  m6_isfac: 1, m6_nthmul: 1, m6_faccount: 2, m6_self: 2, m6_prime: 2, m6_dual: 3, m6_revfac: 3, m6_grouping: 3,
  m7_hcf: 1, m7_lcm: 1, m7_cfcount: 2, m7_nthcm: 2, m7_rel: 2, m7_range_cm: 3, m7_word: 3, m7_rem_lcm: 3,
  m8_mix_mul_add: 1, m8_mix_div_sub: 1, m8_muldiv: 1, m8_order: 2, m8_mix_bracket: 2, m8_twoprod: 3, m8_mix_word: 3,
  m9_read: 1, m9_ext: 1, bar_read: 1, m9_diff: 2, bar_compare: 2, m9_sum: 2, bar_total: 3,
  m10_frac_type: 1, m10_frac_visual: 1, m10_frac_convert: 2, m10_frac_expand: 2, m10_frac_addsub: 3, m10_frac_word: 3,
  m11_dec_place: 1, m11_dec_convert: 2, m11_dec_compare: 2, m11_dec_cards: 3, m11_dec_units: 3,
  peri_poly: 1, peri_rect_sq: 2, peri_missing: 2, peri_reverse: 3, peri_joined: 3,
  area_rect_sq: 1, area_split: 2, area_cutout: 3, area_tiles: 3
};

export const GEN = Object.fromEntries(
  Object.entries({ ...BASE_GEN, ...GEN_EXTRA, ...GEN_SPACE, ...GEN_DATA }).map(([modId, generate]) => [
    modId,
    (...args) => {
      const question = generate(...args);
      const standardized = standardizeScaffold(question, modId, question.scaffold?.step1Hint || getFirstStepHint({ ...question, modId }));
      const resolvedTier = [1, 2, 3].includes(standardized.tier)
        ? standardized.tier
        : (SUBTYPE_TIERS[standardized.subType] || 1);
      return { ...standardized, tier: resolvedTier };
    }
  ])
);

export function makeQ(modId, subType = '', tier = 0) {
  const genFn = GEN[modId] || GEN.m1;
  const reqTier = [1, 2, 3].includes(Number(tier)) ? Number(tier) : 0;
  if (subType) {
    const hintTier = reqTier || (subType === 'm9_sum' ? 0 : (SUBTYPE_TIERS[subType] || 0));
    for (let i = 0; i < 48; i++) {
      const cand = { ...genFn(hintTier), modId };
      if (cand.subType === subType && (!reqTier || cand.tier === reqTier)) return cand;
    }
  }
  if (reqTier) {
    for (let i = 0; i < 40; i++) {
      const cand = { ...genFn(reqTier), modId };
      if (cand.tier === reqTier) return cand;
    }
  }
  return { ...genFn(reqTier), modId };
}

export function makeUniqueQ(modId, seenSet, subType = '', tier = 0) {
  let q = makeQ(modId, subType, tier);
  for (let i = 0; i < 10; i++) {
    if (!seenSet || !seenSet.has(q.q.zh)) break;
    q = makeQ(modId, subType, tier);
  }
  if (seenSet) seenSet.add(q.q.zh);
  return q;
}
