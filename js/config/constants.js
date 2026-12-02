  /* =========================================================================
   * 3. CORE DATA: MODULES, SHOP GEAR, QUESTS, BOSSES (TWSPS Theme)
   * ========================================================================= */
  export const MODS = [
    { id: 'm1', code: 'M1', c: '#fbbf24', island: { zh: '水泉風車島', en: 'Shui Chuen Windmill Isle' }, topic: { zh: '兩位數乘法', en: 'Multiplication' } },
    { id: 'm2', code: 'M2', c: '#34d399', island: { zh: '博泉翡翠瀑', en: 'Pok Chuen Emerald Falls' }, topic: { zh: '兩位數除法', en: 'Division' } },
    { id: 'm3', code: 'M3', c: '#38bdf8', island: { zh: '榮星水晶堡', en: 'Wing Sing Crystal Bastion' }, topic: { zh: '四邊形', en: 'Quadrilaterals' } },
    { id: 'm4', code: 'M4', c: '#f472b6', island: { zh: '創科七巧島', en: 'STEM Tangram Isle' }, topic: { zh: '分割與拼砌', en: 'Dissecting & Forming' } },
    { id: 'm6', code: 'M6', c: '#a3e635', island: { zh: '城門螢光林', en: 'Shing Mun Glow Woods' }, topic: { zh: '倍數和因數', en: 'Multiples & Factors' } },
    { id: 'm7', code: 'M7', c: '#c084fc', island: { zh: '雙子星願橋', en: 'Twin Star Wish Bridge' }, topic: { zh: '公因數與公倍數', en: 'Common Factors & Multiples' } },
    { id: 'm9', code: 'M9', c: '#2dd4bf', island: { zh: '領袖霓虹塔', en: 'Leader Neon Bar Tower' }, topic: { zh: '棒形圖', en: 'Bar Charts' } },
    { id: 'm10', code: '4B M1', c: '#fb923c', island: { zh: '蔡榮星聖殿', en: 'Tsoi Wing Sing Temple' }, topic: { zh: '四則混合運算', en: 'Four Operations' } }
  ];

  export const GEAR = {
    weapon: [
      { t: 0, p: 0, atk: 0, hp: 0, def: 0, n: { zh: '星芽木杖', en: 'Star Bud Wand' } },
      { t: 1, p: 60, atk: 10, hp: 0, def: 2, n: { zh: '晨星銅杖', en: 'Morning Star Staff' } },
      { t: 2, p: 130, atk: 22, hp: 10, def: 4, n: { zh: '微光銀匕', en: 'Glimmer Silver Dagger' } },
      { t: 3, p: 220, atk: 36, hp: 20, def: 6, n: { zh: '結晶星刃', en: 'Crystal Star Blade' } },
      { t: 4, p: 330, atk: 52, hp: 30, def: 9, n: { zh: '天青長槍', en: 'Azure Sky Lance' } },
      { t: 5, p: 460, atk: 70, hp: 45, def: 12, n: { zh: '彗星雙月戟', en: 'Comet Crescent Halberd' } },
      { t: 6, p: 620, atk: 92, hp: 60, def: 16, n: { zh: '烈陽金獅劍', en: 'Solar Lion Greatsword' } },
      { t: 7, p: 800, atk: 116, hp: 80, def: 20, n: { zh: '星雲裁決權杖', en: 'Nebula Judgment Scepter' } },
      { t: 8, p: 1020, atk: 144, hp: 105, def: 25, n: { zh: '極光破曉神劍', en: 'Aurora Dawn Excalibur' } },
      { t: 9, p: 1280, atk: 176, hp: 135, def: 32, n: { zh: '蔡榮星輝創世聖劍', en: 'TWSPS Genesis Starblade' } }
    ],
    cape: [
      { t: 0, p: 0, atk: 0, hp: 0, def: 0, n: { zh: '深藍學徒披風', en: 'Navy Apprentice Cloak' } },
      { t: 1, p: 65, atk: 2, hp: 25, def: 6, n: { zh: '晨曦微光披風', en: 'Dawn Glimmer Cloak' } },
      { t: 2, p: 140, atk: 4, hp: 55, def: 13, n: { zh: '皇家金星披風', en: 'Royal Gold Cloak' } },
      { t: 3, p: 230, atk: 7, hp: 90, def: 21, n: { zh: '銀月光華斗篷', en: 'Silver Moon Cloak' } },
      { t: 4, p: 340, atk: 11, hp: 130, def: 30, n: { zh: '碧海潮汐羽衣', en: 'Azure Tide Mantle' } },
      { t: 5, p: 470, atk: 16, hp: 175, def: 40, n: { zh: '星雲紫羅長袍', en: 'Nebula Purple Cloak' } },
      { t: 6, p: 630, atk: 22, hp: 225, def: 52, n: { zh: '鳳凰烈焰戰袍', en: 'Phoenix Flame Cloak' } },
      { t: 7, p: 810, atk: 29, hp: 280, def: 65, n: { zh: '銀河極光聖袍', en: 'Galaxy Aurora Cloak' } },
      { t: 8, p: 1030, atk: 37, hp: 345, def: 80, n: { zh: '天穹星辰神羽衣', en: 'Celestial Starfeather Robe' } },
      { t: 9, p: 1290, atk: 46, hp: 420, def: 98, n: { zh: '榮星領袖永恆聖衣', en: 'TWSPS Eternal Leader Cloak' } }
    ],
    pet: [
      { t: 0, p: 0, atk: 0, hp: 0, def: 0, n: { zh: '微光星塵', en: 'Star Dust' } },
      { t: 1, p: 70, atk: 7, hp: 18, def: 4, n: { zh: '星光史萊姆', en: 'Star Slime' } },
      { t: 2, p: 150, atk: 15, hp: 40, def: 9, n: { zh: '螢火松鼠精靈', en: 'Firefly Squirrel' } },
      { t: 3, p: 245, atk: 25, hp: 65, def: 15, n: { zh: '新月星鴞', en: 'Crescent Owl' } },
      { t: 4, p: 360, atk: 37, hp: 95, def: 22, n: { zh: '水晶獨角獸', en: 'Crystal Unicorn' } },
      { t: 5, p: 495, atk: 51, hp: 130, def: 30, n: { zh: '星雲靈狐', en: 'Nebula Fox' } },
      { t: 6, p: 655, atk: 67, hp: 170, def: 39, n: { zh: '雷霆獅鷲獸', en: 'Thunder Griffin' } },
      { t: 7, p: 840, atk: 85, hp: 215, def: 49, n: { zh: '星界幼龍', en: 'Astral Dragon' } },
      { t: 8, p: 1060, atk: 106, hp: 265, def: 61, n: { zh: '九天星辰鳳凰', en: 'Celestial Phoenix' } },
      { t: 9, p: 1320, atk: 130, hp: 325, def: 75, n: { zh: '蔡榮星輝守護神龍', en: 'TWSPS Guardian Star Dragon' } }
    ]
  };

  export const QUESTS = [
    { id: 'q1', rw: 70, tgt: 6, n: { zh: '勤學乘除啟航', en: 'Diligent Multiply & Divide' }, d: { zh: 'M1 或 M2 共答對 6 題', en: '6 correct in M1 or M2' }, fn: s => s.st.m1.c + s.st.m2.c },
    { id: 'q2', rw: 90, tgt: 6, n: { zh: '匠心幾何建築師', en: 'Geometry Architect' }, d: { zh: 'M3 或 M4 共答對 6 題', en: '6 correct in M3 or M4' }, fn: s => s.st.m3.c + s.st.m4.c },
    { id: 'q3', rw: 100, tgt: 6, n: { zh: '忠信因倍探險家', en: 'Factor & Multiple Explorer' }, d: { zh: 'M6 或 M7 共答對 6 題', en: '6 correct in M6 or M7' }, fn: s => s.st.m6.c + s.st.m7.c },
    { id: 'q4', rw: 110, tgt: 6, n: { zh: '數據與四則領袖', en: 'Charts & Ops Leader' }, d: { zh: 'M9 或 4B M1 共答對 6 題', en: '6 correct in M9 or 4B M1' }, fn: s => s.st.m9.c + s.st.m10.c },
    { id: 'q5', rw: 120, tgt: 3, n: { zh: '榮星裝備收藏家', en: 'Wing Sing Collector' }, d: { zh: '在榮星裝備坊購買 3 件裝備', en: 'Buy 3 items in Armory' }, fn: s => (s.own.weapon.length - 1) + (s.own.cape.length - 1) + (s.own.pet.length - 1) },
    { id: 'q6', rw: 180, tgt: 2, n: { zh: '明日領袖守護者', en: 'Tomorrow\'s Leader Guardian' }, d: { zh: '在暗影試煉擊敗至少 2 位魔王', en: 'Defeat 2 Shadow Bosses' }, fn: s => s.bosses.length },
    { id: 'q7', rw: 260, tgt: 100, n: { zh: '百題勤學榮星榜', en: '100-Question Scholar' }, d: { zh: '全學期累計答對 100 題', en: 'Reach 100 total correct answers' }, fn: s => s.totC },
    { id: 'q8', rw: 500, tgt: 10, n: { zh: '蔡榮星終極傳奇', en: 'TWSPS Ultimate Legend' }, d: { zh: '淨化全部 10 位暗影魔王', en: 'Purify all 10 Shadow Bosses' }, fn: s => s.bosses.length }
  ];

  export const BOSSES = [
    { id: 1, mods: ['m1', 'm2'], reqC: 3, hp: 210, atk: 34, rec: 130, rw: 140, chgSec: 18, c: '#fbbf24', n: { zh: '風潮雙輪巨像', en: 'Wind & Tide Colossus' }, sub: { zh: 'M1 乘法 ＋ M2 除法（初階）', en: 'M1 & M2 (Novice)' } },
    { id: 2, mods: ['m1', 'm2'], reqC: 5, hp: 360, atk: 54, rec: 220, rw: 200, chgSec: 18, c: '#34d399', n: { zh: '碧波水車領主', en: 'Emerald Waterwheel Lord' }, sub: { zh: 'M1 乘法 ＋ M2 除法（進階）', en: 'M1 & M2 (Advanced)' } },
    { id: 3, mods: ['m3', 'm4'], reqC: 4, hp: 540, atk: 76, rec: 330, rw: 270, chgSec: 17, c: '#38bdf8', n: { zh: '稜鏡幻形魔像', en: 'Prism Morph Golem' }, sub: { zh: 'M3 四邊形 ＋ M4 拼砌（初階）', en: 'M3 & M4 (Novice)' } },
    { id: 4, mods: ['m3', 'm4'], reqC: 6, hp: 760, atk: 102, rec: 460, rw: 350, chgSec: 17, c: '#f472b6', n: { zh: '七巧星陣機甲', en: 'Tangram Matrix Mecha' }, sub: { zh: 'M3 四邊形 ＋ M4 拼砌（進階）', en: 'M3 & M4 (Advanced)' } },
    { id: 5, mods: ['m6', 'm7'], reqC: 5, hp: 1020, atk: 132, rec: 610, rw: 440, chgSec: 16, c: '#a3e635', n: { zh: '雙生因倍九頭蛇', en: 'Twin-Factor Hydra' }, sub: { zh: 'M6 因倍數 ＋ M7 公因倍數（初階）', en: 'M6 & M7 (Novice)' } },
    { id: 6, mods: ['m6', 'm7'], reqC: 7, hp: 1350, atk: 166, rec: 780, rw: 550, chgSec: 16, c: '#c084fc', n: { zh: '星橋數論織夢者', en: 'Starbridge Number Weaver' }, sub: { zh: 'M6 因倍數 ＋ M7 公因倍數（進階）', en: 'M6 & M7 (Advanced)' } },
    { id: 7, mods: ['m9', 'm10'], reqC: 6, hp: 1750, atk: 205, rec: 980, rw: 680, chgSec: 15, c: '#2dd4bf', n: { zh: '霓虹時算斯芬克斯', en: 'Neon Chrono Sphinx' }, sub: { zh: 'M9 棒形圖 ＋ 4B M1 四則（初階）', en: 'M9 & 4B M1 (Novice)' } },
    { id: 8, mods: ['m9', 'm10'], reqC: 8, hp: 2250, atk: 250, rec: 1200, rw: 840, chgSec: 15, c: '#fb923c', n: { zh: '聖殿律令大祭司', en: 'Temple Law Hierophant' }, sub: { zh: 'M9 棒形圖 ＋ 4B M1 四則（進階）', en: 'M9 & 4B M1 (Advanced)' } },
    { id: 9, mods: ['m1', 'm2', 'm3', 'm4', 'm6', 'm7', 'm9', 'm10'], reqC: 6, hp: 2850, atk: 300, rec: 1420, rw: 1050, chgSec: 14, c: '#818cf8', n: { zh: '混沌星域審判官', en: 'Chaos Astral Inquisitor' }, sub: { zh: '全 8 大單元綜合試煉', en: 'All 8 Modules Trial' } },
    { id: 10, mods: ['m1', 'm2', 'm3', 'm4', 'm6', 'm7', 'm9', 'm10'], reqC: 8, hp: 3650, atk: 355, rec: 1600, rw: 1500, chgSec: 14, c: '#f43f5e', n: { zh: '星蝕虛空巨龍王', en: 'Eclipse Void Dragon King' }, sub: { zh: '終極領袖考驗：全 8 大單元', en: 'Ultimate Trial: All 8 Modules' } }
  ];

export const SUB_NAMES = {
    m1_2x2: { zh: 'M1 兩位數乘兩位數', en: 'M1 2-Digit × 2-Digit' },
    m1_3x2: { zh: 'M1 三位數乘兩位數', en: 'M1 3-Digit × 2-Digit' },
    m1_smart: { zh: 'M1 乘法巧算湊整', en: 'M1 Smart Multiplication' },
    m1_assoc: { zh: 'M1 結合律三數巧算', en: 'M1 3-Factor Associative' },
    m1_est: { zh: 'M1 兩位數乘法估算', en: 'M1 Multiplication Estimation' },
    m1_word: { zh: 'M1 乘法應用題', en: 'M1 Multiplication Word Qs' },
    m2_exact: { zh: 'M2 兩位數整除直式', en: 'M2 Exact 2-Digit Division' },
    m2_rem: { zh: 'M2 有餘數除法', en: 'M2 Division w/ Remainder' },
    m2_div2510: { zh: 'M2 2、5、10 整除判別', en: 'M2 Divisibility by 2,5,10' },
    m2_div3: { zh: 'M2 3 的整除判別', en: 'M2 Divisibility by 3' },
    m2_divrange: { zh: 'M2 區間整除數搜尋', en: 'M2 Range Divisibility' },
    m2_bus: { zh: 'M2 除法進一法（租車）', en: 'M2 Round-Up Division' },
    m2_crayon: { zh: 'M2 除法去尾法（購物）', en: 'M2 Round-Down Division' },
    m2_inv: { zh: 'M2 逆向求被除數', en: 'M2 Reverse Dividend' },
    m2_midzero: { zh: 'M2 商中間有 0 的除法', en: 'M2 Quotient w/ Middle 0' },
    m3_shape: { zh: 'M3 四邊形圖形特徵', en: 'M3 Quadrilateral Properties' },
    m3_rel: { zh: 'M3 四邊形包含與角度關係', en: 'M3 Quadrilateral Hierarchy' },
    m4_sq_diag: { zh: 'M4 正方形對角線分割', en: 'M4 Square Diagonal Cut' },
    m4_para_vert: { zh: 'M4 平行四邊形垂直分割', en: 'M4 Parallelogram Vertical Cut' },
    m4_trap_para: { zh: 'M4 梯形平行腰分割', en: 'M4 Trapezium Parallel Cut' },
    m4_eqtri_join: { zh: 'M4 等邊三角形拼砌', en: 'M4 Equilateral Triangle Join' },
    m4_rect_corner: { zh: 'M4 長方形剪角邊數', en: 'M4 Rectangle Corner Cut' },
    m4_rtrap_join: { zh: 'M4 直角梯形拼長方形', en: 'M4 Right Trapeziums Join' },
    m4_para_diag: { zh: 'M4 平行四邊形對角線分割', en: 'M4 Parallelogram Diagonal Cut' },
    m4_rect_mid: { zh: 'M4 長方形中點分割', en: 'M4 Rectangle Midpoint Cut' },
    m4_tangram_2: { zh: 'M4 七巧板拼正方形', en: 'M4 Tangram Square Join' },
    m4_trap_mid: { zh: 'M4 等腰梯形對稱分割', en: 'M4 Isosceles Trapezium Cut' },
    m6_isfac: { zh: 'M6 判別因數', en: 'M6 Identifying Factors' },
    m6_nthmul: { zh: 'M6 求第 N 個倍數', en: 'M6 Nth Multiple' },
    m6_faccount: { zh: 'M6 數算因數個數', en: 'M6 Counting Factors' },
    m6_dual: { zh: 'M6 倍數兼因數雙條件', en: 'M6 Multiple & Factor Dual' },
    m6_revfac: { zh: 'M6 由因數列反推原數', en: 'M6 Reverse Factor List' },
    m6_self: { zh: 'M6 最大因數與最小倍數', en: 'M6 Max Factor / Min Multiple' },
    m7_hcf: { zh: 'M7 最大公因數 (H.C.F.)', en: 'M7 Highest Common Factor' },
    m7_lcm: { zh: 'M7 最小公倍數 (L.C.M.)', en: 'M7 Least Common Multiple' },
    m7_nthcm: { zh: 'M7 第 N 個公倍數', en: 'M7 Nth Common Multiple' },
    m7_range_cm: { zh: 'M7 指定範圍內公倍數', en: 'M7 Range Common Multiple' },
    m7_cfcount: { zh: 'M7 公因數個數', en: 'M7 Counting Common Factors' },
    m7_word: { zh: 'M7 公因倍數應用題', en: 'M7 H.C.F. & L.C.M. Word Qs' },
    m9_read: { zh: 'M9 棒形圖讀數與刻度', en: 'M9 Bar Chart Scale Reading' },
    m9_diff: { zh: 'M9 棒形圖最大最小相差', en: 'M9 Bar Chart Difference' },
    m9_sum: { zh: 'M9 棒形圖項目總和', en: 'M9 Bar Chart Sum' },
    m9_ext: { zh: 'M9 棒形圖極值比較', en: 'M9 Bar Chart Max/Min' },
    m10_order: { zh: '4B M1 先乘除後加減', en: '4B M1 Order of Operations' },
    m10_muldiv: { zh: '4B M1 乘除混合由左至右', en: '4B M1 Left-to-Right × & ÷' },
    m10_twoprod: { zh: '4B M1 兩組乘積加減', en: '4B M1 Two Products +/-' },
    m10_paren: { zh: '4B M1 括號優先運算', en: '4B M1 Brackets Priority' },
    m10_change: { zh: '4B M1 兩步混合應用題', en: '4B M1 Two-Step Word Qs' }
  };

export const BADGES = [
    { id: 'b_first', ic: '🌟', n: { zh: '榮星初綻', en: 'First Starlight' }, d: { zh: '首次答對題目', en: '1st correct answer' }, fn: s => s.totC >= 1 },
    { id: 'b_combo10', ic: '🔥', n: { zh: '十連擊神算手', en: '10-Combo Ace' }, d: { zh: '達成 10 連擊', en: 'Reach 10-answer streak' }, fn: s => Math.max(s.streak || 0, s.bestStreak || 0) >= 10 },
    { id: 'b_perfect5', ic: '💎', n: { zh: '零錯題完美一輪', en: 'Flawless 5/5' }, d: { zh: '單輪 5 題全對', en: 'Score 5/5 in a round' }, fn: s => (s.perfectRounds || 0) >= 1 },
    { id: 'b_revenge', ic: '📦', n: { zh: '錯題清空大師', en: 'Mistake Conqueror' }, d: { zh: '復仇消除 5 題錯題', en: 'Clear 5 mistakes' }, fn: s => (s.revCleared || 0) >= 5 },
    { id: 'b_all8', ic: '🗺️', n: { zh: '全八島三星制霸', en: '8-Isles Master' }, d: { zh: '8 單元全達三星', en: '3 stars on all 8 islands' }, fn: s => MODS.every(m => { const st = s.st[m.id]; return st && st.c >= 8 && (st.c / Math.max(1, st.t)) >= 0.8; }) },
    { id: 'b_gear15', ic: '🛡️', n: { zh: '神裝收藏家', en: 'Armory Collector' }, d: { zh: '解鎖 15 件裝備', en: 'Unlock 15 gear pieces' }, fn: s => ((s.own.weapon.length - 1) + (s.own.cape.length - 1) + (s.own.pet.length - 1)) >= 15 },
    { id: 'b_boss5', ic: '⚔️', n: { zh: '暗影破陣先鋒', en: 'Shadow Vanguard' }, d: { zh: '擊敗 5 位暗影魔王', en: 'Defeat 5 Shadow Bosses' }, fn: s => s.bosses.length >= 5 },
    { id: 'b_legend', ic: '👑', n: { zh: '蔡榮星傳奇宗師', en: 'TWSPS Grandmaster' }, d: { zh: '全破 10 王＋150 題', en: '10 Bosses + 150 correct' }, fn: s => s.bosses.length >= 10 && s.totC >= 150 }
  ];
