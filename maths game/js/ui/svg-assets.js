/* =========================================================================
   * 5. 16-BIT PIXEL-ART RPG HERO ("WING SING ADVENTURER") & GEAR SPRITES
   * ========================================================================= */
const px = (x, y, w, h, fill) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`;

export function renderPrinceSVG(equip, size = 120, ultAura = false) {
    const w = Math.max(0, Math.min(9, equip?.weapon || 0));
    const c = Math.max(0, Math.min(9, equip?.cape || 0));
    const p = Math.max(0, Math.min(9, equip?.pet || 0));
    const O = '#0f172a';

    // [capeMain, capeTrim, tunicMain, capMain]
    const capePal = [
      ['#1e40af', '#facc15', '#0284c7', '#e11d48'],
      ['#2563eb', '#fef08a', '#0369a1', '#dc2626'],
      ['#1d4ed8', '#fde047', '#0ea5e9', '#be123c'],
      ['#475569', '#e0f2fe', '#334155', '#1d4ed8'],
      ['#0284c7', '#7dd3fc', '#0369a1', '#0284c7'],
      ['#7c3aed', '#f0abfc', '#5b21b6', '#6d28d9'],
      ['#b91c1c', '#fbbf24', '#991b1b', '#d97706'],
      ['#312e81', '#fde047', '#3730a3', '#4338ca'],
      ['#0f766e', '#a5f3fc', '#115e59', '#0d9488'],
      ['#581c87', '#fef08a', '#7e22ce', '#b91c1c']
    ][c];

    const wepCols = [
      ['#a16207', '#fde047'], ['#d97706', '#fef08a'], ['#94a3b8', '#e0f2fe'],
      ['#38bdf8', '#f0f9ff'], ['#0ea5e9', '#bae6fd'], ['#c084fc', '#fbcfe8'],
      ['#f59e0b', '#fef3c7'], ['#8b5cf6', '#fde047'], ['#22d3ee', '#ffffff'],
      ['#a855f7', '#fef08a']
    ][w];

    const petCols = [
      ['#facc15', '#fef9c3'], ['#f59e0b', '#fde68a'], ['#ea580c', '#fed7aa'],
      ['#a855f7', '#e9d5ff'], ['#f8fafc', '#7dd3fc'], ['#6366f1', '#fde047'],
      ['#d97706', '#fef08a'], ['#6d28d9', '#fde047'], ['#e11d48', '#fde047'],
      ['#312e81', '#38bdf8']
    ][p];

    const aura = (c >= 7 || ultAura)
      ? `<g opacity="0.9">${px(4, 10, 1, 1, '#fef08a')}${px(27, 8, 1, 1, '#fef08a')}${px(6, 22, 1, 1, '#7dd3fc')}${px(26, 21, 1, 1, '#fde047')}${px(15, 2, 2, 1, '#fef08a')}</g>`
      : '';

    const capeWings = c >= 6
      ? `${px(7, 15, 2, 5, capePal[1])}${px(6, 16, 1, 3, '#ffffff')}${px(23, 15, 2, 5, capePal[1])}${px(25, 16, 1, 3, '#ffffff')}`
      : '';

    const weaponBlade = w <= 1 || w === 5 || w === 7
      ? `${px(24, 15, 2, 8, O)}${px(24, 16, 1, 6, wepCols[0])}${px(23, 10, 4, 5, O)}${px(24, 11, 2, 3, wepCols[1])}${px(25, 11, 1, 1, '#ffffff')}`
      : `${px(24, 19, 2, 4, O)}${px(23, 18, 4, 2, '#facc15')}${px(24, 8, 3, 10, O)}${px(24, 9, 2, 9, wepCols[0])}${px(24, 9, 1, 7, wepCols[1])}${px(25, 7, 1, 2, '#ffffff')}`;

    const petSprite = `<g class="pet-bob">
      ${p >= 6 ? `${px(2, 11, 2, 3, petCols[1])}${px(9, 11, 2, 3, petCols[1])}` : ''}
      ${px(4, 10, 5, 5, O)}${px(5, 11, 3, 3, petCols[0])}
      ${px(5, 10, 1, 1, petCols[1])}${px(7, 10, 1, 1, petCols[1])}
      ${px(5, 12, 1, 1, O)}${px(7, 12, 1, 1, O)}
      ${px(6, 11, 1, 1, '#ffffff')}
    </g>`;

    const body = [
      `<ellipse cx="16" cy="29" rx="8" ry="2" fill="rgba(15,23,42,0.28)"/>`,
      aura,
      capeWings,
      px(9, 16, 14, 11, O),
      px(10, 17, 12, 9, capePal[0]),
      px(10, 24, 12, 2, capePal[1]),
      petSprite,
      px(11, 26, 4, 3, O), px(17, 26, 4, 3, O),
      px(12, 27, 2, 1, '#78350f'), px(18, 27, 2, 1, '#78350f'),
      px(11, 17, 10, 9, O),
      px(12, 18, 8, 7, capePal[2]),
      px(12, 22, 8, 2, '#facc15'),
      px(15, 22, 2, 2, '#ffffff'),
      px(10, 16, 12, 3, capePal[0]),
      px(15, 17, 2, 2, capePal[1]),
      px(10, 20, 2, 2, '#fde0c2'),
      px(20, 20, 2, 2, '#fde0c2'),
      weaponBlade,
      px(10, 7, 12, 10, O),
      px(11, 8, 10, 8, '#fde0c2'),
      px(10, 9, 2, 4, '#451a03'), px(20, 9, 2, 4, '#451a03'),
      px(9, 5, 14, 5, O),
      px(10, 6, 12, 3, capePal[3]),
      px(11, 5, 10, 1, capePal[3]),
      px(10, 8, 12, 1, '#ffffff'),
      px(15, 6, 2, 2, '#fef08a'),
      px(12, 11, 2, 3, O), px(18, 11, 2, 3, O),
      px(12, 11, 1, 1, '#ffffff'), px(18, 11, 1, 1, '#ffffff'),
      px(11, 14, 2, 1, '#fda4af'), px(19, 14, 2, 1, '#fda4af'),
      px(15, 14, 2, 1, '#9a3412')
    ].join('');

    return `<svg width="${size}" height="${size}" viewBox="0 0 32 32" shape-rendering="crispEdges" class="mx-auto block pixel-sprite" role="img" aria-label="Wing Sing Adventurer">${body}</svg>`;
  }

  /* =========================================================================
   * 6. ISLAND LANDMARKS & 10 SHADOW BOSSES SVGS
   * ========================================================================= */
export function islandSVG(id, c) {
    const art = {
      m1: `<polygon points="44,44 50,18 56,44" fill="#fef3c7" stroke="#f59e0b" stroke-width="1.6"/><path d="M36,12 L64,34 M62,10 L38,36" stroke="#fde047" stroke-width="3" stroke-linecap="round"/><circle cx="50" cy="23" r="3" fill="#f59e0b"/>`,
      m2: `<path d="M32,44 Q50,14 68,44 Z" fill="#065f46" stroke="#34d399" stroke-width="1.8"/><path d="M48,22 Q52,38 50,62" fill="none" stroke="#6ee7b7" stroke-width="7" stroke-linecap="round"/>`,
      m3: `<polygon points="36,44 44,18 52,44" fill="#0284c7" stroke="#bae6fd" stroke-width="1.5"/><polygon points="48,44 56,10 64,44" fill="#38bdf8" stroke="#e0f2fe" stroke-width="1.5"/>`,
      m4: `<polygon points="34,44 48,20 62,44" fill="#f472b6" stroke="#fbcfe8" stroke-width="1.5"/><rect x="54" y="26" width="14" height="14" fill="#fbbf24" transform="rotate(-14 61 33)"/>`,
      m5: `<path d="M50,8 L55,30 L72,16 L60,35 L84,34 L62,42 L78,60 L57,49 L50,72 L45,49 L24,60 L40,42 L16,34 L40,35 L28,16 L45,30 Z" fill="#facc15" stroke="#fff7ae" stroke-width="1.5"/><circle cx="50" cy="40" r="8" fill="#fff7ae" stroke="#b45309" stroke-width="2"/><path d="M50,19 L54,39 L50,35 L46,39 Z" fill="#ef4444"/><path d="M50,61 L46,41 L50,45 L54,41 Z" fill="#38bdf8"/>`,
      m6: `<rect x="46" y="28" width="8" height="16" rx="3" fill="#ecfccb"/><path d="M32,30 C32,14 68,14 68,30 Z" fill="#84cc16" stroke="#d9f99d" stroke-width="1.6"/><circle cx="44" cy="23" r="2.8" fill="#fef08a"/><circle cx="57" cy="22" r="3" fill="#fef08a"/>`,
      m7: `<rect x="28" y="22" width="8" height="22" rx="2" fill="#7c3aed" stroke="#e9d5ff" stroke-width="1.4"/><rect x="64" y="22" width="8" height="22" rx="2" fill="#7c3aed" stroke="#e9d5ff" stroke-width="1.4"/><path d="M32,26 Q50,10 68,26" fill="none" stroke="#fde047" stroke-width="2.5"/>`,
      m8: `<path d="M30,13 L39,22 L30,31 L21,22 Z M70,13 L79,22 L70,31 L61,22 Z M30,35 L39,44 L30,53 L21,44 Z M70,35 L79,44 L70,53 L61,44 Z" fill="#7c2d12" stroke="#fed7aa" stroke-width="1.5"/><path d="M27,22 H33 M70,19 V25 M27,44 H33 M67,44 H73" stroke="#fff7ed" stroke-width="2.5" stroke-linecap="round"/><path d="M43,26 Q50,18 57,26 L54,36 H46 Z" fill="#fb923c" stroke="#ffedd5" stroke-width="1.5"/><path d="M46,37 H54 L58,44 H42 Z" fill="#f97316"/>`,
      m9: `<rect x="32" y="28" width="9" height="16" rx="2" fill="#14b8a6"/><rect x="45" y="14" width="10" height="30" rx="2" fill="#2dd4bf"/><rect x="59" y="22" width="9" height="22" rx="2" fill="#38bdf8"/>`,
      m10: `<circle cx="50" cy="26" r="15" fill="#1e293b" stroke="#ffedd5" stroke-width="1.8"/><path d="M50,26 L50,11 A15,15 0 1,1 35,26 Z" fill="#fb923c"/><line x1="50" y1="11" x2="50" y2="41" stroke="#ffedd5" stroke-width="1.2"/><line x1="35" y1="26" x2="65" y2="26" stroke="#ffedd5" stroke-width="1.2"/><rect x="30" y="45" width="40" height="8" rx="2" fill="#1e293b" stroke="#fed7aa" stroke-width="1.2"/><rect x="30" y="45" width="30" height="8" rx="2" fill="#fbbf24"/><line x1="40" y1="45" x2="40" y2="53" stroke="#ffedd5" stroke-width="1"/><line x1="50" y1="45" x2="50" y2="53" stroke="#ffedd5" stroke-width="1"/><line x1="60" y1="45" x2="60" y2="53" stroke="#ffedd5" stroke-width="1"/>`,
      m11: `<path d="M50,8 L68,21 L63,42 L50,51 L37,42 L32,21 Z" fill="#2563eb" stroke="#bfdbfe" stroke-width="2"/><path d="M50,8 V51 M32,21 L63,42 M68,21 L37,42" stroke="#93c5fd" stroke-width="1.5"/><circle cx="50" cy="30" r="7" fill="#dbeafe" opacity=".9"/><text x="50" y="66" text-anchor="middle" fill="#fff" font-size="12" font-weight="900">0.25</text>`,
      m12: `<path d="M31,16 H69 V48 H31 Z" fill="#881337" stroke="#fecdd3" stroke-width="2"/><path d="M35,21 H65 V43 H35 Z" fill="none" stroke="#fb7185" stroke-width="1.8" stroke-dasharray="3 2"/><path d="M31,12 V8 M69,12 V8 M27,16 H23 M27,48 H23" stroke="#fde68a" stroke-width="2"/><path d="M31,10 H69 M25,16 V48" stroke="#fde68a" stroke-width="1.5"/><path d="M48,31 L56,31 M52,27 V35" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/>`,
      m13: `<path d="M29,14 H71 V52 H29 Z" fill="#4c1d95" stroke="#ddd6fe" stroke-width="2"/><path d="M43,14 V52 M57,14 V52 M29,27 H71 M29,40 H71" stroke="#c4b5fd" stroke-width="1.5"/><rect x="30" y="15" width="12" height="11" fill="#f0abfc"/><rect x="44" y="28" width="12" height="11" fill="#a78bfa"/><rect x="58" y="41" width="12" height="10" fill="#67e8f9"/><path d="M25,56 H75" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`
    }[id];
    return `<svg viewBox="0 0 100 72" class="w-20 h-16 mx-auto drop-shadow">
      <path d="M18,44 L82,44 L68,60 L50,68 L32,60 Z" fill="#1e294a" stroke="${c}" stroke-width="1.6"/>
      <ellipse cx="50" cy="44" rx="33" ry="6" fill="#1e3a5f" stroke="${c}" stroke-width="1.8"/>
      ${art}
    </svg>`;
  }

export function gearSVG(category, tier) {
    const O = '#0f172a';
    const index = Number.isInteger(tier) ? Math.max(0, Math.min(9, tier)) : 0;
    const pals = [
      ['#a16207', '#fde047', '#fef9c3'], ['#2563eb', '#fde047', '#eff6ff'],
      ['#64748b', '#38bdf8', '#f8fafc'], ['#0284c7', '#7dd3fc', '#ffffff'],
      ['#0d9488', '#5eead4', '#f0fdfa'], ['#9333ea', '#f472b6', '#fdf4ff'],
      ['#d97706', '#fde047', '#fffbeb'], ['#4f46e5', '#f472b6', '#fef08a'],
      ['#0891b2', '#67e8f9', '#ffffff'], ['#7e22ce', '#facc15', '#ffffff']
    ];
    const [p1, p2, hi] = pals[index];
    let detail = '';

    if (category === 'weapon') {
      const isStaff = [0, 1, 5, 7].includes(index);
      const isSpear = index === 4;
      if (isStaff) {
        detail = [
          px(2, 12, 3, 2, O), px(3, 12, 1, 1, p1),
          px(4, 10, 3, 3, O), px(5, 11, 1, 1, p1),
          px(6, 8, 3, 3, O), px(7, 9, 1, 1, p1),
          px(8, 2, 6, 6, O),
          px(9, 3, 4, 4, p1),
          px(10, 4, 2, 2, p2),
          px(10, 3, 1, 1, hi),
          index >= 5 ? `${px(7, 4, 2, 2, p2)}${px(13, 4, 2, 2, p2)}${px(10, 1, 2, 2, hi)}` : ''
        ].join('');
      } else if (isSpear) {
        detail = [
          px(2, 12, 3, 2, O), px(3, 12, 1, 1, '#92400e'),
          px(4, 10, 3, 3, O), px(5, 11, 1, 1, '#b45309'),
          px(6, 8, 3, 3, O), px(7, 9, 1, 1, p2),
          px(8, 3, 6, 6, O), px(9, 4, 4, 4, p1),
          px(10, 2, 4, 3, O), px(11, 3, 2, 2, p2),
          px(12, 3, 1, 1, hi)
        ].join('');
      } else {
        detail = [
          px(2, 11, 3, 3, O), px(3, 12, 1, 1, p2),
          px(4, 10, 2, 2, '#78350f'),
          px(4, 7, 2, 4, O), px(5, 10, 4, 2, O),
          px(5, 8, 1, 2, p2), px(6, 10, 2, 1, p2),
          px(6, 6, 3, 3, O), px(7, 7, 1, 1, p1),
          px(8, 4, 3, 3, O), px(9, 5, 1, 1, p1),
          px(10, 2, 4, 4, O), px(11, 3, 2, 2, p1),
          px(7, 6, 2, 1, hi), px(9, 4, 2, 1, hi), px(11, 3, 2, 1, hi),
          index >= 6 ? `${px(6, 3, 1, 1, '#fde047')}${px(13, 7, 1, 1, '#fde047')}` : '',
          index === 9 ? `${px(3, 4, 1, 1, '#ffffff')}${px(12, 9, 2, 1, '#fde047')}` : ''
        ].join('');
      }
    } else if (category === 'cape') {
      detail = [
        px(4, 2, 8, 3, O), px(5, 3, 6, 1, hi),
        px(3, 4, 10, 10, O),
        px(4, 5, 8, 8, p1),
        px(5, 6, 1, 6, O), px(10, 6, 1, 6, O),
        px(4, 12, 8, 1, p2),
        px(7, 4, 2, 2, p2),
        px(7, 7, 2, 3, p2), px(6, 8, 4, 1, hi),
        index >= 6 ? `${px(1, 5, 2, 5, p2)}${px(13, 5, 2, 5, p2)}${px(1, 6, 1, 2, hi)}${px(14, 6, 1, 2, hi)}` : ''
      ].join('');
    } else {
      const hasWings = index >= 6;
      const hasEars = [2, 3, 5, 7, 9].includes(index);
      const hasHorn = index === 4 || index === 8 || index === 9;
      detail = [
        hasWings ? `${px(1, 6, 3, 4, O)}${px(2, 7, 2, 2, p2)}${px(12, 6, 3, 4, O)}${px(12, 7, 2, 2, p2)}` : '',
        hasEars ? `${px(3, 2, 3, 3, O)}${px(4, 3, 1, 1, p2)}${px(10, 2, 3, 3, O)}${px(11, 3, 1, 1, p2)}` : '',
        hasHorn ? `${px(7, 1, 2, 3, O)}${px(7, 2, 2, 1, '#fde047')}` : '',
        px(3, 4, 10, 9, O),
        px(4, 5, 8, 7, p1),
        px(5, 9, 6, 2, p2),
        px(5, 5, 3, 1, hi),
        px(5, 7, 2, 2, O), px(9, 7, 2, 2, O),
        px(5, 7, 1, 1, '#ffffff'), px(9, 7, 1, 1, '#ffffff'),
        px(4, 9, 1, 1, '#fda4af'), px(11, 9, 1, 1, '#fda4af'),
        px(4, 13, 3, 2, O), px(9, 13, 3, 2, O),
        px(5, 13, 1, 1, p2), px(10, 13, 1, 1, p2)
      ].join('');
    }

    return `<svg viewBox="0 0 16 16" shape-rendering="crispEdges" class="pixel-sprite" aria-hidden="true" focusable="false">${detail}</svg>`;
}

export function bossSVG(id, c, size = 110) {
    const O = '#0f172a';
    const bId = Math.max(1, Math.min(10, Number(id) || 1));
    const G = '#fde047';
    const D = '#1e1b4b';
    const S = '#334155';
    const forms = [
      // #1 Twin-Wheel Wind Colossus
      `${px(2, 6, 3, 12, O)}${px(3, 7, 1, 10, c)}${px(19, 6, 3, 12, O)}${px(20, 7, 1, 10, c)}${px(6, 7, 12, 12, O)}${px(7, 8, 10, 10, S)}${px(8, 3, 8, 5, O)}${px(9, 4, 6, 3, c)}${px(9, 5, 2, 1, G)}${px(13, 5, 2, 1, G)}`,
      // #2 Emerald Waterwheel Lord
      `${px(4, 3, 16, 16, O)}${px(5, 4, 14, 14, D)}${px(11, 2, 2, 4, G)}${px(7, 3, 2, 3, G)}${px(15, 3, 2, 3, G)}${px(7, 8, 10, 10, c)}${px(9, 10, 2, 2, G)}${px(13, 10, 2, 2, G)}${px(8, 15, 8, 2, G)}`,
      // #3 Prism Cyclops Monolith
      `${px(9, 2, 6, 3, O)}${px(10, 3, 4, 2, G)}${px(7, 5, 10, 5, O)}${px(8, 6, 8, 3, D)}${px(5, 10, 14, 9, O)}${px(6, 11, 12, 7, c)}${px(9, 12, 6, 3, O)}${px(10, 13, 4, 1, G)}${px(2, 11, 2, 5, c)}${px(20, 11, 2, 5, c)}`,
      // #4 Tangram Matrix Mecha (Shoulder cannons + visor)
      `${px(2, 6, 5, 6, O)}${px(3, 7, 3, 4, c)}${px(17, 6, 5, 6, O)}${px(18, 7, 3, 4, c)}${px(6, 8, 12, 11, O)}${px(7, 9, 10, 9, S)}${px(9, 4, 6, 4, c)}${px(8, 11, 8, 2, '#fb7185')}${px(7, 19, 4, 3, O)}${px(13, 19, 4, 3, O)}`,
      // #5 Twin-Factor 3-Headed Hydra
      `${px(2, 6, 5, 5, O)}${px(3, 7, 3, 3, c)}${px(4, 8, 1, 1, G)}${px(17, 6, 5, 5, O)}${px(18, 7, 3, 3, c)}${px(19, 8, 1, 1, G)}${px(8, 3, 8, 6, O)}${px(9, 4, 6, 4, c)}${px(10, 5, 1, 1, G)}${px(13, 5, 1, 1, G)}${px(6, 11, 12, 9, O)}${px(7, 12, 10, 7, c)}`,
      // #6 Starbridge Astro-Mage (Pointed hat + orbital stars)
      `${px(10, 1, 4, 4, G)}${px(7, 4, 10, 4, O)}${px(8, 5, 8, 2, c)}${px(4, 7, 16, 3, O)}${px(5, 8, 14, 1, c)}${px(7, 10, 10, 10, O)}${px(8, 11, 8, 8, D)}${px(9, 12, 2, 2, G)}${px(13, 12, 2, 2, G)}${px(2, 12, 2, 2, G)}${px(20, 12, 2, 2, G)}`,
      // #7 Neon Chrono Sphinx (Nemes headdress + front paws)
      `${px(5, 5, 14, 8, O)}${px(6, 6, 12, 6, c)}${px(8, 7, 8, 5, D)}${px(9, 9, 2, 1, G)}${px(13, 9, 2, 1, G)}${px(6, 13, 12, 6, O)}${px(7, 14, 10, 4, c)}${px(5, 18, 4, 3, S)}${px(15, 18, 4, 3, S)}`,
      // #8 Temple Law Hierophant (Tall crown + 4 wings)
      `${px(8, 1, 8, 5, O)}${px(9, 2, 6, 3, G)}${px(1, 6, 5, 3, G)}${px(18, 6, 5, 3, G)}${px(2, 11, 4, 3, c)}${px(18, 11, 4, 3, c)}${px(7, 6, 10, 14, O)}${px(8, 7, 8, 12, c)}${px(9, 9, 2, 1, G)}${px(13, 9, 2, 1, G)}`,
      // #9 Chaos Astral Inquisitor (X-wings + central eye)
      `${px(2, 4, 4, 4, c)}${px(18, 4, 4, 4, c)}${px(2, 15, 4, 4, c)}${px(18, 15, 4, 4, c)}${px(7, 5, 10, 14, O)}${px(8, 6, 8, 12, D)}${px(10, 10, 4, 4, G)}${px(11, 11, 2, 2, O)}`,
      // #10 Eclipse Void Dragon King (Dragon wings + crown + snout)
      `${px(1, 6, 5, 9, O)}${px(2, 7, 3, 7, c)}${px(18, 6, 5, 9, O)}${px(19, 7, 3, 7, c)}${px(8, 2, 8, 3, G)}${px(6, 5, 12, 14, O)}${px(7, 6, 10, 12, D)}${px(7, 6, 10, 4, c)}${px(8, 8, 2, 2, G)}${px(14, 8, 2, 2, G)}${px(9, 11, 6, 3, S)}${px(10, 15, 4, 2, G)}`
    ][bId - 1];
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" shape-rendering="crispEdges" class="mx-auto block pixel-sprite" role="img" aria-label="Shadow Boss ${bId}">${forms}</svg>`;
}

const escapeSvgText = value => String(value ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function renderBarChart(spec, mode = 'base', lang = 'zh', scaffoldVisual = null) {
  if (!spec || spec.type !== 'barChart') return '';
  const isEn = lang === 'en';
  const scaffold = mode === 'scaffold';
  const scaleStep = Number.isInteger(Number(spec.scaleStep)) && Number(spec.scaleStep) > 0
    ? Number(spec.scaleStep)
    : 1;
  const categories = Array.isArray(spec.categories) ? spec.categories.slice(0, 5) : [];
  const values = Array.isArray(spec.values) ? spec.values.slice(0, categories.length).map(Number) : [];
  if (categories.length < 4 || values.length !== categories.length
    || values.some(value => !Number.isInteger(value) || value <= 0)) return '';
  const requestedDivisions = Number(spec.divisions);
  const divisions = Number.isInteger(requestedDivisions) && requestedDivisions >= 4 && requestedDivisions <= 10
    ? requestedDivisions
    : 10;
  const requestedMax = Number(spec.axisMax);
  const axisMax = Number.isInteger(requestedMax) && requestedMax >= Math.max(...values)
    ? requestedMax
    : Math.ceil(Math.max(...values) / scaleStep) * scaleStep + scaleStep;
  const orientation = spec.orientation === 'horizontal' ? 'horizontal' : 'vertical';
  const targetIndices = [...new Set(
    (scaffoldVisual?.targetIndices || spec.targetIndices || [])
      .map(Number)
      .filter(index => Number.isInteger(index) && index >= 0 && index < categories.length)
  )];
  const title = spec.title?.[lang] ?? spec.title?.zh ?? (isEn ? 'Bar chart' : '棒形圖');
  const unit = spec.unit?.[lang] ?? spec.unit?.zh ?? spec.unit ?? '';
  const text = (value, x, y, { anchor = 'middle', size = 11, fill = '#e2e8f0', weight = 600 } = {}) =>
    `<text x="${x}" y="${y}" fill="${fill}" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}" dominant-baseline="middle" stroke="#0b132b" stroke-width="3.5" stroke-linejoin="round" style="paint-order: stroke fill;">${escapeSvgText(value)}</text>`;
  const plot = orientation === 'vertical'
    ? { x: 88, y: 62, width: 424, height: 208 }
    : { x: 168, y: 58, width: 344, height: 220 };
  const interval = axisMax / divisions;
  const grids = [];
  const bars = [];
  const labels = [];
  const guides = [];
  const colors = ['#38bdf8', '#fbbf24', '#34d399', '#f472b6', '#a78bfa'];

  if (orientation === 'vertical') {
    for (let index = 0; index <= divisions; index++) {
      const y = plot.y + plot.height - plot.height * index / divisions;
      const tickValue = Math.round(interval * index);
      grids.push(`<line x1="${plot.x}" y1="${y}" x2="${plot.x + plot.width}" y2="${y}" stroke="${index === 0 ? '#cbd5e1' : '#475569'}" stroke-width="${index === 0 ? '2' : '1'}"/>`);
      labels.push(text(String(tickValue), plot.x - 12, y, { anchor: 'end', size: 10 }));
    }
    const slot = plot.width / categories.length;
    const barWidth = Math.min(48, slot * 0.58);
    categories.forEach((category, index) => {
      const value = values[index];
      const x = plot.x + slot * (index + 0.5);
      const height = plot.height * value / axisMax;
      const y = plot.y + plot.height - height;
      const active = scaffold && targetIndices.includes(index);
      bars.push(`<rect x="${x - barWidth / 2}" y="${y}" width="${barWidth}" height="${height}" rx="3" fill="${colors[index % colors.length]}" fill-opacity="0.88" stroke="${active ? '#fb7185' : '#e2e8f0'}" stroke-width="${active ? '3' : '1'}"/>`);
      if (active) {
        guides.push(`<line x1="${plot.x}" y1="${y}" x2="${x}" y2="${y}" stroke="#fb7185" stroke-width="2.5" stroke-dasharray="7 5"/><circle cx="${plot.x}" cy="${y}" r="4" fill="#fb7185" stroke="#fff" stroke-width="1"/>`);
      }
      const name = category?.[lang] ?? category?.zh ?? category;
      labels.push(text(name, x, plot.y + plot.height + 18, { size: 10, fill: '#f8fafc' }));
    });
  } else {
    for (let index = 0; index <= divisions; index++) {
      const x = plot.x + plot.width * index / divisions;
      const tickValue = Math.round(interval * index);
      grids.push(`<line x1="${x}" y1="${plot.y}" x2="${x}" y2="${plot.y + plot.height}" stroke="${index === 0 ? '#cbd5e1' : '#475569'}" stroke-width="${index === 0 ? '2' : '1'}"/>`);
      labels.push(text(String(tickValue), x, plot.y + plot.height + 17, { size: 10 }));
    }
    const slot = plot.height / categories.length;
    const barHeight = Math.min(28, slot * 0.62);
    categories.forEach((category, index) => {
      const value = values[index];
      const y = plot.y + slot * (index + 0.5);
      const width = plot.width * value / axisMax;
      const active = scaffold && targetIndices.includes(index);
      bars.push(`<rect x="${plot.x}" y="${y - barHeight / 2}" width="${width}" height="${barHeight}" rx="3" fill="${colors[index % colors.length]}" fill-opacity="0.88" stroke="${active ? '#fb7185' : '#e2e8f0'}" stroke-width="${active ? '3' : '1'}"/>`);
      if (active) {
        guides.push(`<line x1="${plot.x + width}" y1="${y}" x2="${plot.x + width}" y2="${plot.y + plot.height}" stroke="#fb7185" stroke-width="2.5" stroke-dasharray="7 5"/><circle cx="${plot.x + width}" cy="${plot.y + plot.height}" r="4" fill="#fb7185" stroke="#fff" stroke-width="1"/>`);
      }
      const name = category?.[lang] ?? category?.zh ?? category;
      labels.push(text(name, plot.x - 10, y, { anchor: 'end', size: 10, fill: '#f8fafc' }));
    });
  }

  const axisLabels = orientation === 'vertical'
    ? text(unit, plot.x + 3, plot.y - 10, { anchor: 'start', size: 10, fill: '#cbd5e1' })
    : text(unit, plot.x, plot.y + plot.height + 42, { anchor: 'start', size: 10, fill: '#cbd5e1' });
  const scaffoldNote = scaffold
    ? text(`${isEn ? '1 interval =' : '每 1 格 ='} ${scaleStep} ${unit}`, 280, 43, { size: 12, fill: '#fda4af', weight: 800 })
    : '';
  const allText = `${text(title, 280, 17, { size: 15, fill: '#fef3c7', weight: 800 })}${scaffoldNote}${labels.join('')}${axisLabels}`;
  return `<svg viewBox="0 0 560 340" class="w-full max-w-[560px] min-h-[260px] h-auto mx-auto" role="img" aria-label="${escapeSvgText(title)}">${grids.join('')}${bars.join('')}${guides.join('')}${allText}</svg>`;
}

export function renderGeometryDiagram(diagram, lang = 'zh', mode = 'base', scaffoldVisual = null) {
  if (!diagram || typeof diagram !== 'object') return '';
  if (diagram.type === 'barChart') return renderBarChart(diagram, mode, lang, scaffoldVisual);
  const isEn = lang === 'en';
  const scaffold = mode === 'scaffold';
  const title = isEn ? 'Geometry diagram' : '幾何圖解';
  const unit = escapeSvgText(diagram.unit || '');
  const isMeasure = diagram.type.startsWith('perimeter-') || diagram.type.startsWith('area-');
  const svg = (content, measure = isMeasure) => measure
    ? `<svg viewBox="0 0 560 360" class="w-full max-w-[560px] min-h-[260px] h-auto mx-auto" role="img" aria-label="${title}">${content}</svg>`
    : `<svg viewBox="-80 -80 440 360" class="w-full max-w-sm h-auto mx-auto" role="img" aria-label="${title}">${content}</svg>`;
  const label = (text, x, y, { anchor = 'middle', baseline = 'middle', fill = '#f8fafc', size = 11, weight = 700 } = {}) =>
    `<text x="${x}" y="${y}" fill="${fill}" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}" dominant-baseline="${baseline}" stroke="#0b132b" stroke-width="4" stroke-linejoin="round" style="paint-order: stroke fill;">${escapeSvgText(text)}</text>`;
  const compassText = (text, x, y, options = {}) => label(text, x, y, { size: 12, ...options });
  const resolveLabelOverlaps = labels => {
    const placed = [];
    return labels.map(item => {
      const width = Math.max(26, item.text.length * item.size * 0.62) + 6;
      const height = item.size + 10;
      const boxAt = position => ({
        left: position.x - (item.anchor === 'start' ? 0 : item.anchor === 'end' ? width : width / 2),
        right: position.x + (item.anchor === 'start' ? width : item.anchor === 'end' ? 0 : width / 2),
        top: item.baseline === 'hanging' ? position.y : position.y - height / 2,
        bottom: item.baseline === 'hanging' ? position.y + height : position.y + height / 2
      });
      let position = { x: item.x, y: item.y };
      let box = boxAt(position), attempts = 0;
      while (placed.some(other => box.left < other.right && box.right > other.left && box.top < other.bottom && box.bottom > other.top) && attempts < 12) {
        attempts++;
        position = { x: item.x + item.nx * attempts * 14, y: item.y + item.ny * attempts * 14 };
        box = boxAt(position);
      }
      const minX = item.anchor === 'start' ? 8 : item.anchor === 'end' ? 8 + width : 8 + width / 2;
      const maxX = item.anchor === 'start' ? 552 - width : item.anchor === 'end' ? 552 : 552 - width / 2;
      position.x = Math.min(maxX, Math.max(minX, position.x));
      position.y = Math.min(350, Math.max(10, position.y));
      box = boxAt(position);
      placed.push(box);
      return {
        ...item,
        position,
        leader: attempts ? `<line x1="${item.edgeX}" y1="${item.edgeY}" x2="${position.x}" y2="${position.y}" stroke="#94a3b8" stroke-width="1" opacity="0.7"/>` : ''
      };
    });
  };
  const renderMeasureLabels = labels => {
    const resolved = resolveLabelOverlaps(labels);
    return {
      leaders: resolved.map(item => item.leader).join(''),
      texts: resolved.map(item => label(item.text, item.position.x, item.position.y, {
        anchor: item.anchor,
        baseline: item.baseline || 'middle',
        fill: item.fill || '#f8fafc',
        size: item.size,
        weight: 800
      })).join('')
    };
  };
  const fitOrthogonalVertices = vertices => {
    const xs = [...new Set(vertices.map(point => Number(point[0])))].sort((a, b) => a - b);
    const ys = [...new Set(vertices.map(point => Number(point[1])))].sort((a, b) => a - b);
    const fitAxis = (values, start, available) => {
      const gaps = values.slice(1).map((value, index) => Math.max(60, value - values[index]));
      const scale = available / gaps.reduce((sum, gap) => sum + gap, 0);
      const mapped = [start];
      gaps.forEach(gap => mapped.push(mapped[mapped.length - 1] + gap * scale));
      return new Map(values.map((value, index) => [value, mapped[index]]));
    };
    const mapX = fitAxis(xs, 90, 380), mapY = fitAxis(ys, 80, 200);
    return vertices.map(([x, y]) => [mapX.get(Number(x)), mapY.get(Number(y))]);
  };
  const directionNames = isEn
    ? { N: 'N', NE: 'NE', E: 'E', SE: 'SE', S: 'S', SW: 'SW', W: 'W', NW: 'NW' }
    : { N: '北', NE: '東北', E: '東', SE: '東南', S: '南', SW: '西南', W: '西', NW: '西北' };

  if (diagram.type === 'compass-grid') {
    const points = Array.isArray(diagram.points) ? diagram.points : [];
    const origin = diagram.origin, target = diagram.target;
    const pointXY = point => ({ x: 54 + Number(point?.x || 0) * 84, y: 58 + Number(point?.y || 0) * 64 });
    const cells = points.map(point => {
      const { x, y } = pointXY(point);
      const isOrigin = point.x === origin?.x && point.y === origin?.y;
      const isTarget = point.x === target?.x && point.y === target?.y;
      const fill = scaffold && isOrigin ? '#fbbf24' : scaffold && isTarget ? '#fb7185' : '#172554';
      return `<rect x="${x - 30}" y="${y - 18}" width="60" height="36" rx="8" fill="${fill}" fill-opacity="${scaffold && (isOrigin || isTarget) ? '0.8' : '0.55'}" stroke="${isOrigin && scaffold ? '#fef08a' : isTarget && scaffold ? '#fecdd3' : '#64748b'}" stroke-width="1.5"/>`;
    }).join('');
    const names = points.map(point => {
      const { x, y } = pointXY(point);
      return label(point.name?.[lang] ?? point.name?.zh ?? '', x, y, { size: 10, weight: 500 });
    }).join('');
    let arrow = '';
    if (scaffold && origin && target) {
      const from = pointXY(origin), to = pointXY(target);
      arrow = `<defs><marker id="geo-arrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L0,6 L7,3 z" fill="#fb7185"/></marker></defs><line x1="${from.x}" y1="${from.y}" x2="${to.x}" y2="${to.y}" stroke="#fb7185" stroke-width="3" marker-end="url(#geo-arrow)"/>`;
    }
    return svg(`<path d="M54 38H222 M54 102H222 M54 166H222 M54 38V166 M138 38V166 M222 38V166" stroke="#64748b" stroke-width="1" stroke-dasharray="3 3" opacity="0.5"/>${arrow}${cells}${names}${compassText(isEn ? 'N ↑' : '北 ↑', 140, 18)}`);
  }

  if (diagram.type === 'compass-turn') {
    const compass = Object.entries(directionNames).map(([code, directionLabel], index) => {
      const angle = index * Math.PI / 4 - Math.PI / 2;
      const x = 140 + Math.cos(angle) * 72, y = 105 + Math.sin(angle) * 72;
      const active = scaffold && (diagram.rotate?.start === code || diagram.rotate?.end === code);
      return compassText(directionLabel, x, y, { fill: active ? '#fbbf24' : '#cbd5e1', size: directionLabel.length > 2 ? 10 : 12, weight: active ? 800 : 500 });
    }).join('');
    const start = diagram.rotate?.start, end = diagram.rotate?.end;
    const startIndex = Object.keys(directionNames).indexOf(start);
    const endIndex = Object.keys(directionNames).indexOf(end);
    let arrow = '';
    if (scaffold && startIndex >= 0 && endIndex >= 0) {
      const a = startIndex * Math.PI / 4 - Math.PI / 2, b = endIndex * Math.PI / 4 - Math.PI / 2;
      arrow = `<path d="M${140 + Math.cos(a) * 32} ${105 + Math.sin(a) * 32} A32 32 0 0 ${diagram.rotate?.clockwise ? 1 : 0} ${140 + Math.cos(b) * 32} ${105 + Math.sin(b) * 32}" fill="none" stroke="#fb7185" stroke-width="3" marker-end="url(#geo-arrow)"/>`;
    }
    const turnLabel = scaffold && diagram.rotate ? label(`${diagram.rotate.degrees}°`, 140, 105, { fill: '#fef3c7' }) : '';
    return svg(`<defs><marker id="geo-arrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L0,6 L7,3 z" fill="#fb7185"/></marker></defs><circle cx="140" cy="105" r="52" fill="#172554" fill-opacity="0.6" stroke="#64748b" stroke-width="1.5"/>${arrow}${compass}${turnLabel}`);
  }

  if (diagram.type === 'perimeter-polygon') {
    const vertices = Array.isArray(diagram.vertices) ? diagram.vertices : [];
    if (vertices.length < 3) return '';
    const fittedVertices = fitOrthogonalVertices(vertices);
    const points = fittedVertices.map(point => `${point[0]},${point[1]}`).join(' ');
    const signedArea = fittedVertices.reduce((area, point, index) => {
      const next = fittedVertices[(index + 1) % fittedVertices.length];
      return area + Number(point[0]) * Number(next[1]) - Number(next[0]) * Number(point[1]);
    }, 0);
    const labels = fittedVertices.map((point, index) => {
      const next = fittedVertices[(index + 1) % fittedVertices.length];
      const x1 = Number(point[0]), y1 = Number(point[1]);
      const x2 = Number(next[0]), y2 = Number(next[1]);
      const dx = x2 - x1, dy = y2 - y1;
      const length = Math.hypot(dx, dy) || 1;
      const orientation = signedArea >= 0 ? 1 : -1;
      const nx = orientation * dy / length, ny = orientation * -dx / length;
      const x = (x1 + x2) / 2 + nx * 16;
      const y = (y1 + y2) / 2 + ny * 16;
      const anchor = nx > 0.5 ? 'start' : nx < -0.5 ? 'end' : 'middle';
      const baseline = ny > 0.5 ? 'hanging' : 'middle';
      const text = `${diagram.sideLabels?.[index] ?? ''}${unit ? ` ${unit}` : ''}`;
      return {
        text, x, y, nx, ny,
        edgeX: (x1 + x2) / 2,
        edgeY: (y1 + y2) / 2,
        anchor, baseline, size: 17,
        fill: scaffold ? '#fecaca' : '#f8fafc'
      };
    });
    const resolvedLabels = renderMeasureLabels(labels);
    const unknownEdge = scaffold && scaffoldVisual?.highlightUnknown && fittedVertices.length > 5
      ? `<line x1="${fittedVertices[5][0]}" y1="${fittedVertices[5][1]}" x2="${fittedVertices[0][0]}" y2="${fittedVertices[0][1]}" stroke="#fbbf24" stroke-width="5"/>`
      : '';
    return svg(`<polygon points="${points}" fill="${scaffold ? '#1e3a5f' : 'none'}" fill-opacity="${scaffold ? '0.5' : '1'}" stroke="${scaffold ? '#ef4444' : '#93c5fd'}" stroke-width="${scaffold ? '5' : '2.5'}" stroke-linejoin="round"/>${unknownEdge}${resolvedLabels.leaders}${resolvedLabels.texts}`);
  }

  if (diagram.type === 'perimeter-rectangle' || diagram.type === 'area-rectangle') {
    const width = Number(diagram.width), height = Number(diagram.height);
    const x = 90, y = 80, w = 380, h = 200;
    const rect = `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${scaffold ? '#2563eb' : 'none'}" fill-opacity="${scaffold ? '0.28' : '1'}" stroke="${scaffold ? '#ef4444' : '#93c5fd'}" stroke-width="${scaffold ? '5' : '2.5'}"/>`;
    const widthText = diagram.widthLabel ? (diagram.widthLabel === '?' ? '?' : `${diagram.widthLabel} ${unit}`) : `${width} ${unit}`;
    const heightText = diagram.heightLabel ? (diagram.heightLabel === '?' ? '?' : `${diagram.heightLabel} ${unit}`) : `${height} ${unit}`;
    const labels = renderMeasureLabels([
      { text: widthText, x: x + w / 2, y: y - 18, nx: 0, ny: -1, edgeX: x + w / 2, edgeY: y, anchor: 'middle', size: 17 },
      { text: heightText, x: x + w + 16, y: y + h / 2, nx: 1, ny: 0, edgeX: x + w, edgeY: y + h / 2, anchor: 'start', size: 17 }
    ]);
    const areaLabel = diagram.type === 'area-rectangle'
      ? label(isEn ? 'Area' : '面積', x + w / 2, y + h / 2, { fill: '#bfdbfe', size: 18, weight: 800 })
      : '';
    return svg(`${rect}${labels.leaders}${labels.texts}${areaLabel}`);
  }

  if (diagram.type === 'area-split-l') {
    const width = Number(diagram.width), height = Number(diagram.height);
    const cutWidth = Number(diagram.cutWidth), cutHeight = Number(diagram.cutHeight);
    const x = 90, y = 80, w = 380, h = 200;
    const minRegion = 60;
    const splitLine = diagram.splitLine || {
      x1: 0,
      y1: cutHeight / height,
      x2: (width - cutWidth) / width,
      y2: cutHeight / height
    };
    const horizontalRatio = Math.min(1 - minRegion / w, Math.max(minRegion / w, splitLine.x1));
    const verticalRatio = Math.min(1 - minRegion / h, Math.max(minRegion / h, splitLine.y1));
    const splitX = x + w * horizontalRatio;
    const splitY = y + h * verticalRatio;
    const shape = `M${x},${y} H${x + w} V${splitY} H${splitX} V${y + h} H${x} Z`;
    const regions = scaffold
      ? `<rect x="${x}" y="${y}" width="${w}" height="${splitY - y}" fill="#fbbf24" fill-opacity="0.32"/><rect x="${x}" y="${splitY}" width="${splitX - x}" height="${y + h - splitY}" fill="#38bdf8" fill-opacity="0.28"/>`
      : '';
    const splitPath = `M${x} ${splitY} L${splitX} ${splitY}`;
    const splitDivider = `<path d="${splitPath}" fill="none" stroke="${scaffold ? '#ef4444' : '#e2e8f0'}" stroke-width="${scaffold ? '3' : '2'}"/>`;
    const areaLabels = scaffold
      ? `${label(isEn ? 'Shape A' : '圖形 A', x + w / 2, (y + splitY) / 2, { fill: '#fef3c7', size: 16, weight: 800 })}${label(isEn ? 'Shape B' : '圖形 B', (x + splitX) / 2, (splitY + y + h) / 2, { fill: '#e0f2fe', size: 16, weight: 800 })}`
      : `${label('A', x + w / 2, (y + splitY) / 2, { fill: '#f8fafc', size: 18, weight: 800 })}${label('B', (x + splitX) / 2, (splitY + y + h) / 2, { fill: '#f8fafc', size: 18, weight: 800 })}`;
    const outerShape = `<path d="${shape}" fill="${scaffold ? '#2563eb' : 'none'}" fill-opacity="${scaffold ? '0.12' : '1'}" stroke="#93c5fd" stroke-width="2.5" stroke-linejoin="round"/>`;
    const perimeterLabels = renderMeasureLabels([
      { text: `${width} ${unit}`, x: x + w / 2, y: y - 18, nx: 0, ny: -1, edgeX: x + w / 2, edgeY: y, anchor: 'middle', size: 17 },
      { text: `${height} ${unit}`, x: x - 16, y: y + h / 2, nx: -1, ny: 0, edgeX: x, edgeY: y + h / 2, anchor: 'end', size: 17 }
    ]);
    const scaffoldEquation = scaffold
      ? label(
        isEn
          ? `Shape A (${width}×${cutHeight}) + Shape B (${width - cutWidth}×${height - cutHeight})`
          : `圖形 A (${width}×${cutHeight}) + 圖形 B (${width - cutWidth}×${height - cutHeight})`,
        x + w / 2,
        312,
        { fill: '#f8fafc', size: 13, weight: 700 }
      )
      : '';
    return svg(`${regions}${outerShape}${splitDivider}${areaLabels}${perimeterLabels.leaders}${perimeterLabels.texts}${scaffoldEquation}`);
  }

  if (diagram.type === 'area-cutout') {
    const width = Number(diagram.width), height = Number(diagram.height);
    const holeWidth = Number(diagram.holeWidth), holeHeight = Number(diagram.holeHeight);
    const x = 90, y = 80, w = 380, h = 200;
    const cutout = diagram.cutout || {
      x: (width - holeWidth) / (2 * width),
      y: (height - holeHeight) / (2 * height),
      width: holeWidth / width,
      height: holeHeight / height
    };
    const minCutout = 72;
    const cutoutWidthRatio = Math.min(1 - 2 * minCutout / w, Math.max(minCutout / w, cutout.width));
    const cutoutHeightRatio = Math.min(1 - 2 * minCutout / h, Math.max(minCutout / h, cutout.height));
    const hw = w * cutoutWidthRatio, hh = h * cutoutHeightRatio;
    const hx = x + (w - hw) / 2, hy = y + (h - hh) / 2;
    const shape = `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${scaffold ? '#38bdf8' : 'none'}" fill-opacity="${scaffold ? '0.25' : '1'}" stroke="${scaffold ? '#ef4444' : '#93c5fd'}" stroke-width="${scaffold ? '4' : '2.5'}"/><rect x="${hx}" y="${hy}" width="${hw}" height="${hh}" fill="${scaffold ? '#0f172a' : 'none'}" stroke="${scaffold ? '#fb7185' : '#e2e8f0'}" stroke-width="2" stroke-dasharray="6 4"/>`;
    const labels = renderMeasureLabels([
      { text: `${width} ${unit}`, x: x + w / 2, y: y - 18, nx: 0, ny: -1, edgeX: x + w / 2, edgeY: y, anchor: 'middle', size: 17 },
      { text: `${height} ${unit}`, x: x - 16, y: y + h / 2, nx: -1, ny: 0, edgeX: x, edgeY: y + h / 2, anchor: 'end', size: 17 },
      { text: `${holeWidth} ${unit}`, x: hx + hw / 2, y: hy - 16, nx: 0, ny: -1, edgeX: hx + hw / 2, edgeY: hy, anchor: 'middle', size: 16 },
      { text: `${holeHeight} ${unit}`, x: hx - 14, y: hy + hh / 2, nx: -1, ny: 0, edgeX: hx, edgeY: hy + hh / 2, anchor: 'end', size: 16 }
    ]);
    const prompt = scaffold
      ? label(isEn ? 'Subtract the cut-out area' : '減去挖空部分面積', x + w / 2, 312, { fill: '#fda4af', size: 13, weight: 700 })
      : '';
    return svg(`${shape}${labels.leaders}${labels.texts}${prompt}`);
  }
  return '';
}

export function renderScaffoldSVG(visual, lang = 'zh') {
  if (!visual || typeof visual !== 'object') return '';
  const isEn = lang === 'en';
  if (visual.type === 'factor-lists') {
    const commonFactors = new Set((visual.commonFactors || []).map(Number));
    const rows = (visual.numbers || []).slice(0, 2).map((item, rowIndex) => {
      const y = 20 + rowIndex * 42;
      const factors = (item.factors || []).slice(0, 9);
      const shapes = factors.map((factor, index) => {
        const x = 64 + index * 32;
        const common = commonFactors.has(Number(factor));
        return `<rect x="${x}" y="${y}" width="28" height="27" rx="6" fill="${common ? '#fbbf24' : '#1e3a5f'}" stroke="${common ? '#fde68a' : '#64748b'}" stroke-width="1.2"/>`;
      }).join('');
      const texts = factors.map((factor, index) => {
        const x = 78 + index * 32;
        const common = commonFactors.has(Number(factor));
        return `<text x="${x}" y="${y + 14}" fill="${common ? '#172554' : '#f8fafc'}" font-size="12" font-weight="800" text-anchor="middle" dominant-baseline="middle" stroke="#0b132b" stroke-width="3" stroke-linejoin="round" style="paint-order:stroke fill;">${escapeSvgText(factor)}</text>`;
      }).join('');
      const number = `<text x="12" y="${y + 14}" fill="#bfdbfe" font-size="13" font-weight="800" dominant-baseline="middle" stroke="#0b132b" stroke-width="3" stroke-linejoin="round" style="paint-order:stroke fill;">${escapeSvgText(item.value)}:</text>`;
      return { shapes, texts: `${number}${texts}` };
    });
    const shapes = rows.map(row => row.shapes).join('');
    const texts = rows.map(row => row.texts).join('');
    const note = isEn ? 'Highlighted values are common factors' : '金色數字是共同因數';
    const ariaLabel = isEn ? 'Factor lists with common factors highlighted' : '已標示共同因數的因數列表';
    return `<svg viewBox="0 0 360 116" class="w-full max-w-sm h-auto mx-auto" role="img" aria-label="${ariaLabel}">${shapes}${texts}<text x="180" y="106" fill="#fde68a" font-size="11" font-weight="700" text-anchor="middle" dominant-baseline="middle" stroke="#0b132b" stroke-width="3" stroke-linejoin="round" style="paint-order:stroke fill;">${note}</text></svg>`;
  }
  if (visual.type === 'fraction-bar') {
    const parts = Math.max(2, Math.min(100, Number(visual.parts) || 10));
    const filled = Math.max(0, Math.min(parts, Number(visual.filled) || 0));
    const columns = parts > 12 ? 10 : parts;
    const rows = Math.ceil(parts / columns);
    const cellWidth = 240 / columns, cellHeight = Math.min(28, 54 / rows);
    const cells = Array.from({ length: parts }, (_, index) => {
      const x = 10 + (index % columns) * cellWidth;
      const y = 8 + Math.floor(index / columns) * cellHeight;
      return `<rect x="${x}" y="${y}" width="${cellWidth}" height="${cellHeight}" fill="${index < filled ? '#fbbf24' : '#1e293b'}" stroke="#fde68a" stroke-width="0.7"/>`;
    }).join('');
    return `<svg viewBox="0 0 260 82" class="w-full max-w-sm h-20 mx-auto" role="img" aria-label="${isEn ? 'Fraction bar' : '分數條'}">${cells}<text x="130" y="76" fill="#e2e8f0" font-size="12" text-anchor="middle" dominant-baseline="middle" stroke="#0b132b" stroke-width="4" stroke-linejoin="round" style="paint-order: stroke fill;">${filled}/${parts}</text></svg>`;
  }
  if (visual.type === 'place-value-chart') {
    const labels = isEn ? ['Ones', 'Tenths', 'Hundredths'] : ['個位', '十分位', '百分位'];
    const cells = labels.map((label, index) => {
      const x = 10 + index * 80;
      const val = escapeSvgText(visual.values?.[index] ?? (index === 0 ? '0' : '□'));
      return {
        shape: `<rect x="${x}" y="16" width="76" height="48" rx="6" fill="#172554" stroke="#93c5fd" stroke-width="1.5"/>`,
        text: `<text x="${x + 38}" y="35" fill="#bfdbfe" font-size="10" text-anchor="middle" dominant-baseline="middle" stroke="#0b132b" stroke-width="4" stroke-linejoin="round" style="paint-order: stroke fill;">${label}</text><text x="${x + 38}" y="55" fill="#f8fafc" font-size="16" font-weight="700" text-anchor="middle" dominant-baseline="middle" stroke="#0b132b" stroke-width="4" stroke-linejoin="round" style="paint-order: stroke fill;">${val}</text>`
      };
    });
    const shapes = cells.map(cell => cell.shape).join('');
    const texts = cells.map(cell => cell.text).join('');
    return `<svg viewBox="0 0 260 76" class="w-full max-w-sm h-20 mx-auto" role="img" aria-label="${isEn ? 'Decimal place value chart' : '小數位值表'}">${shapes}${texts}</svg>`;
  }
  if (visual.type === 'bar-model' && visual.model) {
    const caption = escapeSvgText(visual.caption?.[lang] || visual.caption?.zh || '');
    const commonTextStyle = 'stroke="#0b132b" stroke-width="3" stroke-linejoin="round" style="paint-order:stroke fill;"';
    const labelTexts = [];
    const shapes = [];
    let viewHeight = 154;

    if (visual.model === 'groups') {
      const bars = (visual.bars || []).slice(0, 2);
      viewHeight = Math.max(100, 18 + bars.length * 50 + 32);
      bars.forEach((bar, rowIndex) => {
        const y = 18 + rowIndex * 50;
        const groupCount = Math.max(0, Math.floor(Number(bar.groupCount) || 0));
        const groupSize = Number(bar.groupSize) || 0;
        const remainder = Math.max(0, Number(bar.remainder) || 0);
        const shownCount = Math.min(groupCount, 6);
        const hasEllipsis = groupCount > shownCount;
        const hasRemainder = remainder > 0;
        const slots = shownCount + (hasEllipsis ? 1 : 0) + (hasRemainder ? 1 : 0);
        const cellWidth = Math.min(64, 360 / Math.max(1, slots));
        const width = hasEllipsis || hasRemainder ? cellWidth : Math.min(360, Math.max(62, cellWidth * shownCount));
        let x = 132;
        const label = escapeSvgText(bar.label || '');
        labelTexts.push(`<text x="10" y="${y + 17}" fill="#f8fafc" font-size="13" font-weight="800" dominant-baseline="middle" ${commonTextStyle}>${label}</text>`);
        for (let index = 0; index < shownCount; index += 1) {
          shapes.push(`<rect x="${x}" y="${y}" width="${cellWidth - 2}" height="31" rx="4" fill="#1e3a5f" stroke="#93c5fd" stroke-width="1.2"/>`);
          labelTexts.push(`<text x="${x + (cellWidth - 2) / 2}" y="${y + 16}" fill="#fef3c7" font-size="11" font-weight="800" text-anchor="middle" dominant-baseline="middle" ${commonTextStyle}>${escapeSvgText(groupSize)}</text>`);
          x += cellWidth;
        }
        if (hasEllipsis) {
          labelTexts.push(`<text x="${x + cellWidth / 2}" y="${y + 16}" fill="#fbbf24" font-size="16" font-weight="900" text-anchor="middle" dominant-baseline="middle" ${commonTextStyle}>…</text>`);
          x += cellWidth;
        }
        if (hasRemainder) {
          const remainderWidth = Math.max(32, Math.min(cellWidth, cellWidth * remainder / Math.max(1, groupSize)));
          shapes.push(`<rect x="${x}" y="${y}" width="${remainderWidth}" height="31" rx="4" fill="#78350f" stroke="#fbbf24" stroke-width="1.2"/>`);
          labelTexts.push(`<text x="${x + remainderWidth / 2}" y="${y + 16}" fill="#fef3c7" font-size="10" font-weight="800" text-anchor="middle" dominant-baseline="middle" ${commonTextStyle}>${escapeSvgText(remainder)}</text>`);
        }
        const groupNote = `${groupCount} ${isEn ? 'groups' : '組'}`;
        labelTexts.push(`<text x="548" y="${y + 17}" fill="#bfdbfe" font-size="10" text-anchor="end" dominant-baseline="middle" ${commonTextStyle}>${escapeSvgText(groupNote)}</text>`);
        if (!groupCount && Number.isFinite(Number(bar.total))) {
          labelTexts.push(`<text x="${132 + width / 2}" y="${y + 16}" fill="#fef3c7" font-size="12" font-weight="800" text-anchor="middle" dominant-baseline="middle" ${commonTextStyle}>${escapeSvgText(bar.total)}</text>`);
        }
      });
    } else if (visual.model === 'part-whole') {
      viewHeight = 118;
      const bar = visual.bars?.[0] || {};
      const segments = (bar.segments || []).slice(0, 4);
      const totalSize = segments.reduce((sum, segment) => sum + (Number(segment.value) || 0), 0) || 1;
      const segmentWidths = segments.map(segment => 430 * (Number(segment.value) || 0) / totalSize);
      const narrowIndexes = segmentWidths.map((width, index) => width < 46 ? index : -1).filter(index => index >= 0);
      if (narrowIndexes.length && narrowIndexes.length < segments.length) {
        const remainingWidth = 430 - narrowIndexes.length * 46;
        const flexibleTotal = segmentWidths.reduce((sum, width, index) => sum + (narrowIndexes.includes(index) ? 0 : width), 0);
        segmentWidths.forEach((width, index) => {
          segmentWidths[index] = narrowIndexes.includes(index)
            ? 46
            : remainingWidth * width / flexibleTotal;
        });
      } else if (segments.length > 1 && narrowIndexes.length === segments.length) {
        segmentWidths.fill(430 / segments.length);
      }
      let x = 70;
      labelTexts.push(`<text x="10" y="42" fill="#f8fafc" font-size="13" font-weight="800" dominant-baseline="middle" ${commonTextStyle}>${escapeSvgText(bar.label || (isEn ? 'Parts' : '部分'))}</text>`);
      segments.forEach((segment, index) => {
        const segmentWidth = segmentWidths[index];
        const fill = index % 2 ? '#0e7490' : '#1d4ed8';
        shapes.push(`<rect x="${x}" y="25" width="${segmentWidth}" height="38" fill="${fill}" stroke="#bfdbfe" stroke-width="1.2"/>`);
        labelTexts.push(`<text x="${x + segmentWidth / 2}" y="45" fill="#f8fafc" font-size="12" font-weight="800" text-anchor="middle" dominant-baseline="middle" ${commonTextStyle}>${escapeSvgText(segment.label)}</text>`);
        x += segmentWidth;
      });
      labelTexts.push(`<text x="500" y="78" fill="#fef3c7" font-size="13" font-weight="800" text-anchor="end" dominant-baseline="middle" ${commonTextStyle}>${isEn ? 'Whole:' : '整體：'} ${escapeSvgText(bar.total)}</text>`);
    } else if (visual.model === 'compare') {
      const bars = (visual.bars || []).slice(0, 4);
      viewHeight = Math.max(110, 30 + bars.length * 29);
      const maxValue = Math.max(1, ...bars.map(bar => Math.abs(Number(bar.value) || 0)));
      bars.forEach((bar, index) => {
        const y = 10 + index * 29;
        const barWidth = Math.max(4, 360 * Math.abs(Number(bar.value) || 0) / maxValue);
        shapes.push(`<rect x="68" y="${y}" width="${barWidth}" height="20" rx="4" fill="${index % 2 ? '#0e7490' : '#1d4ed8'}" stroke="#93c5fd" stroke-width="1"/>`);
        labelTexts.push(`<text x="12" y="${y + 11}" fill="#f8fafc" font-size="12" font-weight="800" dominant-baseline="middle" ${commonTextStyle}>${escapeSvgText(bar.label || '')}</text>`);
        labelTexts.push(`<text x="${Math.min(530, 76 + barWidth)}" y="${y + 11}" fill="#fef3c7" font-size="11" font-weight="800" dominant-baseline="middle" ${commonTextStyle}>${escapeSvgText(bar.value)}</text>`);
      });
    } else if (visual.model === 'factor-list') {
      const rows = (visual.bars || []).slice(0, 2);
      viewHeight = Math.max(110, 54 + rows.length * 38);
      rows.forEach((bar, rowIndex) => {
        const y = 12 + rowIndex * 38;
        const values = (bar.values || []).slice(0, 10);
        const commonValues = new Set((bar.commonValues || []).map(Number));
        labelTexts.push(`<text x="8" y="${y + 14}" fill="#f8fafc" font-size="12" font-weight="800" dominant-baseline="middle" ${commonTextStyle}>${escapeSvgText(bar.label)}:</text>`);
        values.forEach((value, index) => {
          const x = 66 + index * 42;
          const common = commonValues.has(Number(value));
          shapes.push(`<rect x="${x}" y="${y}" width="38" height="27" rx="4" fill="${common ? '#fbbf24' : '#1e3a5f'}" stroke="${common ? '#fde68a' : '#64748b'}" stroke-width="1.2"/>`);
          labelTexts.push(`<text x="${x + 19}" y="${y + 14}" fill="${common ? '#172554' : '#f8fafc'}" font-size="11" font-weight="800" text-anchor="middle" dominant-baseline="middle" ${commonTextStyle}>${escapeSvgText(value)}</text>`);
        });
      });
    } else if (visual.model === 'place-value') {
      viewHeight = 130;
      const bars = (visual.bars || []).slice(0, 3);
      bars.forEach((bar, index) => {
        const x = 8 + index * 180;
        shapes.push(`<rect x="${x}" y="20" width="170" height="54" rx="7" fill="#1e3a5f" stroke="#93c5fd" stroke-width="1.2"/>`);
        labelTexts.push(`<text x="${x + 85}" y="38" fill="#bfdbfe" font-size="11" text-anchor="middle" dominant-baseline="middle" ${commonTextStyle}>${escapeSvgText(bar.place?.[lang] || bar.place?.zh || '')}</text>`);
        labelTexts.push(`<text x="${x + 85}" y="60" fill="#fef3c7" font-size="18" font-weight="800" text-anchor="middle" dominant-baseline="middle" ${commonTextStyle}>${escapeSvgText(bar.label)}</text>`);
      });
    } else if (visual.model === 'fraction') {
      viewHeight = 116;
      const denominator = Math.max(1, Math.min(100, Math.floor(Number(visual.denominator) || 1)));
      const rawNumerator = Math.max(0, Math.floor(Number(visual.numerator) || 0));
      const wholes = Math.max(1, Math.min(4, Math.ceil(Math.max(1, rawNumerator) / denominator)));
      const totalWidth = 430, startX = 55, y = 24, gap = wholes > 1 ? 14 : 0;
      const barWidth = (totalWidth - gap * (wholes - 1)) / wholes;
      let rem = Math.min(rawNumerator, wholes * denominator);
      for (let wIdx = 0; wIdx < wholes; wIdx += 1) {
        const bx = startX + wIdx * (barWidth + gap);
        const filled = Math.min(denominator, rem);
        rem -= filled;
        shapes.push(`<rect x="${bx}" y="${y}" width="${barWidth}" height="38" rx="5" fill="#1e293b" stroke="#fde68a" stroke-width="1.5"/>`);
        if (filled > 0) {
          shapes.push(`<rect x="${bx}" y="${y}" width="${barWidth * filled / denominator}" height="38" rx="5" fill="#fbbf24"/>`);
        }
        const ticks = Math.min(denominator, 10);
        for (let index = 1; index < ticks; index += 1) {
          const lineX = bx + barWidth * index / ticks;
          shapes.push(`<line x1="${lineX}" y1="${y}" x2="${lineX}" y2="${y + 38}" stroke="#f8fafc" stroke-opacity=".7" stroke-width="1"/>`);
        }
      }
      const labelTxt = visual.label || `${rawNumerator}/${denominator}`;
      labelTexts.push(`<text x="270" y="84" fill="#fef3c7" font-size="14" font-weight="800" text-anchor="middle" dominant-baseline="middle" ${commonTextStyle}>${escapeSvgText(labelTxt)}</text>`);
    }

    const ariaLabel = isEn ? 'Number bar model' : '數範疇棒形圖';
    const captionText = caption
      ? `<text x="280" y="${viewHeight - 8}" fill="#fde68a" font-size="11" font-weight="700" text-anchor="middle" dominant-baseline="middle" ${commonTextStyle}>${caption}</text>`
      : '';
    return `<svg viewBox="0 0 560 ${viewHeight}" class="w-full max-w-xl h-auto mx-auto" role="img" aria-label="${ariaLabel}">${shapes.join('')}${labelTexts.join('')}${captionText}</svg>`;
  }
  if (visual.type === 'bar-model') {
    const labels = (visual.labels || []).slice(0, 3);
    const bars = labels.map((label, index) => {
      const y = 12 + index * 29;
      const text = escapeSvgText(typeof label === 'string' ? label : label?.[lang] ?? label?.zh);
      return {
        shape: `<rect x="92" y="${y}" width="${index === 0 ? 150 : 112}" height="20" rx="5" fill="${index === 0 ? '#f59e0b' : '#38bdf8'}" opacity="0.8"/>`,
        text: `<text x="8" y="${y + 15}" fill="#e2e8f0" font-size="11" dominant-baseline="middle" stroke="#0b132b" stroke-width="4" stroke-linejoin="round" style="paint-order: stroke fill;">${text}</text>`
      };
    });
    const shapes = bars.map(bar => bar.shape).join('');
    const texts = bars.map(bar => bar.text).join('');
    return `<svg viewBox="0 0 260 ${Math.max(48, labels.length * 29 + 4)}" class="w-full max-w-sm mx-auto" role="img" aria-label="${isEn ? 'Bar model' : '棒形圖'}">${shapes}${texts}</svg>`;
  }
  const expression = escapeSvgText(visual.expression || '□');
  const label = escapeSvgText(visual.label || (isEn ? 'Equation structure' : '算式結構'));
  return `<svg viewBox="0 0 320 76" class="w-full max-w-md h-20 mx-auto" role="img" aria-label="${label}"><rect x="4" y="8" width="312" height="60" rx="12" fill="#172554" stroke="#fbbf24" stroke-width="1.5"/><text x="160" y="48" fill="#fef3c7" font-size="20" font-weight="700" text-anchor="middle" dominant-baseline="middle" stroke="#0b132b" stroke-width="4" stroke-linejoin="round" style="paint-order: stroke fill;">${expression}</text></svg>`;
}

export function renderFractionVisualSVG({ kind = 'bar', denominator = 4, numerator = 3 } = {}) {
  const denom = Math.max(2, Math.min(12, Math.floor(Number(denominator) || 4)));
  const num = Math.max(1, Math.floor(Number(numerator) || 1));
  const wholes = Math.max(1, Math.min(3, Math.ceil(num / denom)));
  if (kind === 'pie') {
    const r = wholes === 1 ? 42 : wholes === 2 ? 36 : 30;
    const width = wholes === 1 ? 140 : wholes === 2 ? 220 : 280;
    const height = 104;
    const cy = 52;
    let rem = Math.min(num, wholes * denom);
    const items = [];
    for (let w = 0; w < wholes; w += 1) {
      const cx = (width / (wholes + 1)) * (w + 1);
      const filled = Math.min(denom, rem);
      rem -= filled;
      items.push(`<circle cx="${cx}" cy="${cy}" r="${r}" fill="#e2e8f0" stroke="#1e3a5f" stroke-width="2.4"/>`);
      for (let s = 0; s < denom; s += 1) {
        const a1 = -Math.PI / 2 + (2 * Math.PI * s) / denom;
        const a2 = -Math.PI / 2 + (2 * Math.PI * (s + 1)) / denom;
        const x1 = (cx + r * Math.cos(a1)).toFixed(2), y1 = (cy + r * Math.sin(a1)).toFixed(2);
        const x2 = (cx + r * Math.cos(a2)).toFixed(2), y2 = (cy + r * Math.sin(a2)).toFixed(2);
        if (s < filled) {
          const largeArc = (a2 - a1) > Math.PI ? 1 : 0;
          items.push(`<path d="M${cx},${cy} L${x1},${y1} A${r},${r} 0 ${largeArc},1 ${x2},${y2} Z" fill="#f59e0b" stroke="#1e3a5f" stroke-width="1.5"/>`);
        } else {
          items.push(`<line x1="${cx}" y1="${cy}" x2="${x1}" y2="${y1}" stroke="#1e3a5f" stroke-width="1.5"/>`);
        }
      }
      items.push(`<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#1e3a5f" stroke-width="2.4"/>`);
    }
    return `<svg viewBox="0 0 ${width} ${height}" class="w-full max-w-[280px] h-24 mx-auto" role="img" aria-label="Fraction pie model">${items.join('')}</svg>`;
  }
  const barW = wholes === 1 ? 220 : wholes === 2 ? 124 : 84;
  const gap = 14;
  const totalW = wholes * barW + (wholes - 1) * gap + 24;
  const height = 72;
  let rem = Math.min(num, wholes * denom);
  const parts = [];
  for (let w = 0; w < wholes; w += 1) {
    const bx = 12 + w * (barW + gap);
    const filled = Math.min(denom, rem);
    rem -= filled;
    const cellW = barW / denom;
    for (let s = 0; s < denom; s += 1) {
      parts.push(`<rect x="${(bx + s * cellW).toFixed(2)}" y="16" width="${cellW.toFixed(2)}" height="40" fill="${s < filled ? '#f59e0b' : '#e2e8f0'}" stroke="#1e3a5f" stroke-width="1.8"/>`);
    }
    parts.push(`<rect x="${bx}" y="16" width="${barW}" height="40" fill="none" stroke="#1e3a5f" stroke-width="2.4"/>`);
  }
  return `<svg viewBox="0 0 ${totalW} ${height}" class="w-full max-w-[300px] h-20 mx-auto" role="img" aria-label="Fraction bar model">${parts.join('')}</svg>`;
}

export function renderShapeSplitScaffold(question, visual, lang = 'zh') {
  const source = question?.svgBi?.[lang] || question?.svgBi?.zh || visual?.svg?.[lang] || visual?.svg?.zh;
  if (typeof source !== 'string' || !source.includes('</svg>')) return '';
  const caption = visual?.caption?.[lang] || visual?.caption?.zh || (lang === 'en'
    ? 'Pieces created by the cut'
    : '剪開後的圖形');
  const markers = (Array.isArray(visual?.parts) ? visual.parts : []).map((part, index) => {
    const x = Number(part?.x), y = Number(part?.y);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return '';
    const color = index % 2 ? '#0e7490' : '#7c3aed';
    const label = escapeSvgText(part?.label || String.fromCharCode(65 + index));
    return `<g aria-hidden="true"><circle cx="${x}" cy="${y}" r="9" fill="${color}" fill-opacity=".92" stroke="#fff" stroke-width="1.5"/><text x="${x}" y="${y + 0.5}" fill="#fff" font-size="10" font-weight="900" text-anchor="middle" dominant-baseline="middle" stroke="#0b132b" stroke-width="3" stroke-linejoin="round" style="paint-order:stroke fill;">${label}</text></g>`;
  }).join('');
  const accessibleSvg = source.replace('<svg ', `<svg role="img" aria-label="${escapeSvgText(caption)}" `);
  return accessibleSvg.replace('</svg>', `${markers}</svg>`);
}

export function renderQuadrilateralFacts(visual, lang = 'zh') {
  const facts = Array.isArray(visual?.facts) ? visual.facts.slice(0, 3) : [];
  if (!facts.length) return '';
  const rows = facts.map((fact, index) => {
    const y = 8 + index * 48;
    const label = escapeSvgText(fact.label?.[lang] || fact.label?.zh || '');
    const detail = escapeSvgText(fact.detail?.[lang] || fact.detail?.zh || '');
    const fill = index % 2 ? '#243b53' : '#1e3150';
    return `<rect x="4" y="${y}" width="312" height="45" rx="7" fill="${fill}" stroke="#64748b"/><text x="16" y="${y + 13}" text-anchor="start" fill="#fde68a" font-size="11" font-weight="800" dominant-baseline="middle" stroke="#0b132b" stroke-width="3" stroke-linejoin="round" style="paint-order:stroke fill;">${label}</text><text x="16" y="${y + 35}" text-anchor="start" fill="#f8fafc" font-size="10" dominant-baseline="middle" stroke="#0b132b" stroke-width="3" stroke-linejoin="round" style="paint-order:stroke fill;">${detail}</text>`;
  }).join('');
  const title = lang === 'en' ? 'Quadrilateral properties' : '四邊形特徵比較';
  return `<svg viewBox="0 0 320 ${16 + facts.length * 48}" class="w-full max-w-md h-auto mx-auto" role="img" aria-label="${title}">${rows}</svg>`;
}
