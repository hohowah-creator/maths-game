/* =========================================================================
   * 5. LAYERED SVG DRESS-UP "STAR WISH PRINCE"
   * ========================================================================= */
export function renderPrinceSVG(equip, size = 120, ultAura = false) {
    const w = Math.max(0, Math.min(9, equip?.weapon || 0));
    const c = Math.max(0, Math.min(9, equip?.cape || 0));
    const p = Math.max(0, Math.min(9, equip?.pet || 0));
    const capes = [
      ['#1e3a6e', '#f59e0b', '#1e2952'],
      ['#1e40af', '#fde68a', '#1d4ed8'],
      ['#1d4ed8', '#fde047', '#1e40af'],
      ['#64748b', '#e0f2fe', '#334155'],
      ['#0369a1', '#7dd3fc', '#0c4a6e'],
      ['#7c3aed', '#f0abfc', '#4c1d95'],
      ['#b91c1c', '#fbbf24', '#7f1d1d'],
      ['#312e81', '#fde047', '#3730a3'],
      ['#0f766e', '#a5f3fc', '#134e4a'],
      ['#581c87', '#fef08a', '#be123c']
    ][c];
    const weapons = [
      `<g transform="translate(86,74) rotate(16)"><line x1="0" y1="14" x2="0" y2="-22" stroke="#92400e" stroke-width="3.5" stroke-linecap="round"/><circle cx="0" cy="-24" r="4.5" fill="#fde047"/></g>`,
      `<g transform="translate(86,74) rotate(16)"><line x1="0" y1="14" x2="0" y2="-24" stroke="#d97706" stroke-width="3.5"/><polygon points="0,-33 3,-25 10,-25 4.5,-20 6.5,-13 0,-17 -6.5,-13 -4.5,-20 -10,-25 -3,-25" fill="#fef08a" stroke="#b45309" stroke-width="1"/></g>`,
      `<g transform="translate(86,73) rotate(18)"><rect x="-6" y="2" width="12" height="3.5" rx="1.8" fill="#94a3b8"/><polygon points="0,-30 5,-2 0,3 -5,-2" fill="#e2e8f0" stroke="#38bdf8" stroke-width="1.2"/></g>`,
      `<g transform="translate(86,72) rotate(18)"><rect x="-7" y="1" width="14" height="4" rx="2" fill="#cbd5e1"/><polygon points="0,-35 6,-2 0,3 -6,-2" fill="#38bdf8" stroke="#e0f2fe" stroke-width="1.3"/></g>`,
      `<g transform="translate(87,72) rotate(15)"><line x1="0" y1="16" x2="0" y2="-30" stroke="#0284c7" stroke-width="3.2"/><polygon points="0,-40 5.5,-26 0,-22 -5.5,-26" fill="#7dd3fc" stroke="#f0f9ff" stroke-width="1.2"/><circle cx="0" cy="-23" r="3" fill="#fde047"/></g>`,
      `<g transform="translate(87,72) rotate(16)"><line x1="0" y1="16" x2="0" y2="-28" stroke="#c084fc" stroke-width="3.2"/><path d="M-2,-28 C-14,-31 -14,-13 -2,-15 M2,-28 C14,-31 14,-13 2,-15" fill="none" stroke="#f472b6" stroke-width="3.2"/><circle cx="0" cy="-22" r="5" fill="#fde047"/></g>`,
      `<g transform="translate(87,71) rotate(17)"><rect x="-9" y="0" width="18" height="4.5" rx="2" fill="#f59e0b"/><polygon points="0,-37 7.5,-4 0,2 -7.5,-4" fill="#fbbf24" stroke="#fef3c7" stroke-width="1.4"/><circle cx="0" cy="-9" r="3.2" fill="#ef4444"/></g>`,
      `<g transform="translate(87,71) rotate(16)"><line x1="0" y1="16" x2="0" y2="-26" stroke="#8b5cf6" stroke-width="3.6"/><circle cx="0" cy="-31" r="8" fill="none" stroke="#f472b6" stroke-width="2.2"/><polygon points="0,-38 3,-32 9,-31 3,-29 0,-23 -3,-29 -9,-31 -3,-32" fill="#fde047"/></g>`,
      `<g transform="translate(87,71) rotate(17)"><rect x="-10" y="0" width="20" height="4.5" rx="2" fill="#38bdf8"/><polygon points="0,-40 7,-4 0,2 -7,-4" fill="#a5f3fc" stroke="#ffffff" stroke-width="1.5"/><line x1="0" y1="-36" x2="0" y2="0" stroke="#fde047" stroke-width="2"/></g>`,
      `<g transform="translate(87,70) rotate(17)"><path d="M-12,1 Q-6,-7 0,0 Q6,-7 12,1" fill="none" stroke="#fde047" stroke-width="3"/><polygon points="0,-42 8,-4 0,3 -8,-4" fill="#c084fc" stroke="#fef08a" stroke-width="1.8"/><line x1="0" y1="-38" x2="0" y2="1" stroke="#fff" stroke-width="2"/><circle cx="0" cy="-16" r="3.5" fill="#fde047"/></g>`
    ][w];
    const pets = [
      `<g class="pet-bob" transform="translate(20,42)"><circle cx="0" cy="0" r="4" fill="#fef08a" opacity="0.4"/><polygon points="0,-5 1.5,-1.5 5,0 1.5,1.5 0,5 -1.5,1.5 -5,0 -1.5,-1.5" fill="#fef08a"/></g>`,
      `<g class="pet-bob" transform="translate(20,42)"><path d="M-9,6 C-9,-5 9,-5 9,6 Z" fill="#fbbf24" stroke="#fef9c3" stroke-width="1.2"/><circle cx="-3" cy="1" r="1.4" fill="#1e1b4b"/><circle cx="3" cy="1" r="1.4" fill="#1e1b4b"/></g>`,
      `<g class="pet-bob" transform="translate(20,42)"><path d="M-4,5 C-15,3 -14,-8 -5,-4" fill="none" stroke="#fb923c" stroke-width="4" stroke-linecap="round"/><circle cx="1" cy="1" r="7" fill="#ea580c" stroke="#fed7aa" stroke-width="1.2"/><circle cx="-2" cy="-5" r="2.5" fill="#ea580c"/><circle cx="4" cy="-5" r="2.5" fill="#ea580c"/><circle cx="-1" cy="1" r="1.3" fill="#0f172a"/><circle cx="4" cy="1" r="1.3" fill="#0f172a"/></g>`,
      `<g class="pet-bob" transform="translate(20,40)"><ellipse cx="0" cy="2" rx="9" ry="10" fill="#e9d5ff" stroke="#a855f7" stroke-width="1.3"/><polygon points="-7,-5 -9,-11 -3,-7" fill="#c084fc"/><polygon points="7,-5 9,-11 3,-7" fill="#c084fc"/><circle cx="-3" cy="1" r="1.8" fill="#1e1b4b"/><circle cx="3" cy="1" r="1.8" fill="#1e1b4b"/><polygon points="0,3 -2,6 2,6" fill="#f59e0b"/></g>`,
      `<g class="pet-bob" transform="translate(20,41)"><ellipse cx="0" cy="2" rx="8" ry="7" fill="#f8fafc" stroke="#7dd3fc" stroke-width="1.3"/><polygon points="0,-4 -2,-13 3,-4" fill="#fde047" stroke="#f59e0b" stroke-width="0.9"/><path d="M-7,-3 Q-11,-7 -5,-6" fill="none" stroke="#f472b6" stroke-width="2.2"/><circle cx="-2.5" cy="1" r="1.4" fill="#0f172a"/><circle cx="3" cy="1" r="1.4" fill="#0f172a"/></g>`,
      `<g class="pet-bob" transform="translate(20,42)"><path d="M-5,6 C-16,8 -16,-5 -6,-5" fill="none" stroke="#38bdf8" stroke-width="4" stroke-linecap="round"/><ellipse cx="1" cy="1" rx="8" ry="7" fill="#818cf8" stroke="#e0e7ff" stroke-width="1.2"/><polygon points="-4,-5 -7,-13 0,-7" fill="#a855f7"/><polygon points="6,-5 9,-13 2,-7" fill="#a855f7"/><circle cx="-1.5" cy="1" r="1.4" fill="#0f172a"/><circle cx="4" cy="1" r="1.4" fill="#0f172a"/></g>`,
      `<g class="pet-bob" transform="translate(20,40)"><path d="M-14,-3 L-4,2 L-12,7 Z M14,-3 L4,2 L12,7 Z" fill="#f59e0b" stroke="#fef08a" stroke-width="1"/><circle cx="0" cy="1" r="7.5" fill="#d97706" stroke="#fde047" stroke-width="1.3"/><polygon points="0,2 -2.5,5.5 2.5,5.5" fill="#fef08a"/><circle cx="-2.5" cy="0" r="1.4" fill="#0f172a"/><circle cx="2.5" cy="0" r="1.4" fill="#0f172a"/></g>`,
      `<g class="pet-bob" transform="translate(20,39)"><path d="M-15,-2 L-3,2 L-11,8 Z M15,-2 L3,2 L11,8 Z" fill="#7c3aed" stroke="#fde047" stroke-width="1"/><circle cx="0" cy="1" r="8" fill="#5b21b6" stroke="#fbbf24" stroke-width="1.3"/><polygon points="-4,-6 -7,-13 -1,-7" fill="#fde047"/><polygon points="4,-6 7,-13 1,-7" fill="#fde047"/><circle cx="-2.5" cy="0" r="1.6" fill="#fef08a"/><circle cx="2.5" cy="0" r="1.6" fill="#fef08a"/></g>`,
      `<g class="pet-bob" transform="translate(20,39)"><path d="M-15,-4 Q-6,1 -13,8 M15,-4 Q6,1 13,8" fill="none" stroke="#fb7185" stroke-width="3" stroke-linecap="round"/><circle cx="0" cy="1" r="7.5" fill="#e11d48" stroke="#fde047" stroke-width="1.4"/><polygon points="0,-10 -2.5,-5 2.5,-5" fill="#fde047"/><circle cx="-2.5" cy="0" r="1.5" fill="#fef08a"/><circle cx="2.5" cy="0" r="1.5" fill="#fef08a"/></g>`,
      `<g class="pet-bob" transform="translate(20,38)"><path d="M-16,-4 L-3,2 L-13,9 Z M16,-4 L3,2 L13,9 Z" fill="#4f46e5" stroke="#fef08a" stroke-width="1.2"/><circle cx="0" cy="1" r="8.5" fill="#312e81" stroke="#fde047" stroke-width="1.6"/><polygon points="-5,-6 -8,-14 -1,-7" fill="#fde047"/><polygon points="5,-6 8,-14 1,-7" fill="#fde047"/><polygon points="0,-11 -2,-7 2,-7" fill="#38bdf8"/><circle cx="-2.8" cy="0" r="1.7" fill="#fef08a"/><circle cx="2.8" cy="0" r="1.7" fill="#fef08a"/></g>`
    ][p];
    const aura = (c >= 7 || ultAura)
      ? `<circle cx="58" cy="58" r="44" fill="none" stroke="${ultAura ? '#fde047' : '#a78bfa'}" stroke-width="2.5" stroke-dasharray="6 4" opacity="0.85"/>` : '';
    const cloakMarks = c >= 1
      ? `<circle cx="36" cy="88" r="1.8" fill="#fef08a"/><circle cx="79" cy="88" r="1.8" fill="#fef08a"/>` : '';

    return `<svg width="${size}" height="${size}" viewBox="0 0 116 116" class="mx-auto block" role="img" aria-label="Star Wish Prince">
      ${aura}
      <path d="M36,60 L26,102 Q58,108 90,102 L80,60 Z" fill="${capes[0]}" stroke="${capes[1]}" stroke-width="2"/>
      ${cloakMarks}
      ${pets}
      <path d="M43,64 L73,64 L76,99 Q58,103 40,99 Z" fill="${capes[2]}" stroke="${capes[1]}" stroke-width="1.6"/>
      <rect x="42" y="80" width="32" height="5" rx="2.5" fill="#fbbf24"/>
      <path d="M39,61 Q58,72 77,61 L80,69 Q58,79 36,69 Z" fill="${capes[0]}" stroke="${capes[1]}" stroke-width="1.5"/>
      <circle cx="58" cy="68" r="3" fill="#fef08a"/>
      ${weapons}
      <circle cx="58" cy="43" r="18" fill="#fde6cd" stroke="#e2b58e" stroke-width="1.2"/>
      <path d="M39,42 C38,24 50,19 58,19 C69,19 78,26 77,42 C72,33 65,31 58,34 C51,31 44,33 39,42 Z" fill="#fbbf24" stroke="#d97706" stroke-width="1.2"/>
      <polygon points="58,10 60.5,16 67,16 62,20 64,26 58,22.5 52,26 54,20 49,16 55.5,16" fill="#fef08a" stroke="#f59e0b" stroke-width="1"/>
      <circle cx="51" cy="43" r="3.2" fill="#1e1b4b"/><circle cx="65" cy="43" r="3.2" fill="#1e1b4b"/>
      <circle cx="50" cy="41.8" r="1.2" fill="#fff"/><circle cx="64" cy="41.8" r="1.2" fill="#fff"/>
      <path d="M54,51 Q58,54.5 62,51" fill="none" stroke="#9a3412" stroke-width="1.6" stroke-linecap="round"/>
    </svg>`;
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
      m6: `<rect x="46" y="28" width="8" height="16" rx="3" fill="#ecfccb"/><path d="M32,30 C32,14 68,14 68,30 Z" fill="#84cc16" stroke="#d9f99d" stroke-width="1.6"/><circle cx="44" cy="23" r="2.8" fill="#fef08a"/><circle cx="57" cy="22" r="3" fill="#fef08a"/>`,
      m7: `<rect x="28" y="22" width="8" height="22" rx="2" fill="#7c3aed" stroke="#e9d5ff" stroke-width="1.4"/><rect x="64" y="22" width="8" height="22" rx="2" fill="#7c3aed" stroke="#e9d5ff" stroke-width="1.4"/><path d="M32,26 Q50,10 68,26" fill="none" stroke="#fde047" stroke-width="2.5"/>`,
      m9: `<rect x="32" y="28" width="9" height="16" rx="2" fill="#14b8a6"/><rect x="45" y="14" width="10" height="30" rx="2" fill="#2dd4bf"/><rect x="59" y="22" width="9" height="22" rx="2" fill="#38bdf8"/>`,
      m10: `<polygon points="32,26 50,10 68,26" fill="#fb923c" stroke="#ffedd5" stroke-width="1.6"/><rect x="38" y="26" width="5" height="18" fill="#fed7aa"/><rect x="47.5" y="26" width="5" height="18" fill="#fed7aa"/><rect x="57" y="26" width="5" height="18" fill="#fed7aa"/>`
    }[id];
    return `<svg viewBox="0 0 100 72" class="w-20 h-16 mx-auto drop-shadow">
      <path d="M18,44 L82,44 L68,60 L50,68 L32,60 Z" fill="#1e294a" stroke="${c}" stroke-width="1.6"/>
      <ellipse cx="50" cy="44" rx="33" ry="6" fill="#1e3a5f" stroke="${c}" stroke-width="1.8"/>
      ${art}
    </svg>`;
  }

export function bossSVG(id, c, size = 110) {
    const forms = [
      `<circle cx="60" cy="60" r="34" fill="#1e293b" stroke="${c}" stroke-width="3.5"/><path d="M32,54 Q60,34 88,54 Q60,76 32,54 Z" fill="#334155"/><polygon points="46,48 56,54 46,58" fill="#fef08a"/><polygon points="74,48 64,54 74,58" fill="#fef08a"/>`,
      `<circle cx="60" cy="58" r="32" fill="#064e3b" stroke="${c}" stroke-width="3.5"/><path d="M60,18 V98 M20,58 H100 M32,30 L88,86 M88,30 L32,86" stroke="${c}" stroke-width="2.2" opacity="0.65"/><circle cx="60" cy="58" r="18" fill="#022c22" stroke="#a7f3d0" stroke-width="2"/><circle cx="53" cy="55" r="3.2" fill="#fde047"/><circle cx="67" cy="55" r="3.2" fill="#fde047"/>`,
      `<polygon points="60,16 96,50 82,98 38,98 24,50" fill="#0f172a" stroke="${c}" stroke-width="3.5"/><polygon points="48,50 56,50 52,60" fill="#fde047"/><polygon points="72,50 64,50 68,60" fill="#fde047"/><rect x="46" y="72" width="28" height="6" rx="3" fill="${c}"/>`,
      `<polygon points="60,14 98,58 60,102 22,58" fill="#31102f" stroke="${c}" stroke-width="3.5"/><polygon points="60,28 82,58 60,88 38,58" fill="#500724" stroke="#fbcfe8" stroke-width="1.8"/><rect x="45" y="51" width="11" height="6" rx="2" fill="#fef08a"/><rect x="64" y="51" width="11" height="6" rx="2" fill="#fef08a"/>`,
      `<circle cx="42" cy="44" r="15" fill="#1a2e05" stroke="${c}" stroke-width="3"/><circle cx="78" cy="44" r="15" fill="#1a2e05" stroke="${c}" stroke-width="3"/><ellipse cx="60" cy="84" rx="30" ry="18" fill="#365314" stroke="${c}" stroke-width="3"/><circle cx="40" cy="42" r="3" fill="#fde047"/><circle cx="80" cy="42" r="3" fill="#fde047"/>`,
      `<circle cx="60" cy="58" r="38" fill="none" stroke="${c}" stroke-width="2.2" stroke-dasharray="7 5"/><circle cx="60" cy="58" r="26" fill="#2e1065" stroke="${c}" stroke-width="3.5"/><path d="M36,34 Q28,18 46,28 M84,34 Q92,18 74,28" fill="none" stroke="#fde047" stroke-width="3" stroke-linecap="round"/><circle cx="52" cy="55" r="3.4" fill="#fef08a"/><circle cx="68" cy="55" r="3.4" fill="#fef08a"/>`,
      `<polygon points="28,96 42,32 78,32 92,96" fill="#0f172a" stroke="${c}" stroke-width="3"/><circle cx="60" cy="54" r="19" fill="#134e4a" stroke="#5eead4" stroke-width="2.5"/><circle cx="53" cy="52" r="3.5" fill="#fef08a"/><circle cx="67" cy="52" r="3.5" fill="#fef08a"/>`,
      `<circle cx="60" cy="36" r="22" fill="none" stroke="#fde047" stroke-width="2.5"/><polygon points="60,16 86,52 76,96 44,96 34,52" fill="#431407" stroke="${c}" stroke-width="3.5"/><polygon points="48,48 56,52 48,56" fill="#fef08a"/><polygon points="72,48 64,52 72,56" fill="#fef08a"/><rect x="48" y="68" width="24" height="5" rx="2.5" fill="#fde047"/>`,
      `<path d="M60,54 L14,22 L26,64 Z M60,54 L106,22 L94,64 Z M60,64 L18,86 L34,96 Z M60,64 L102,86 L86,96 Z" fill="#1e1b4b" stroke="${c}" stroke-width="2.4"/><polygon points="60,20 84,58 60,96 36,58" fill="#312e81" stroke="#e0e7ff" stroke-width="3"/><circle cx="60" cy="56" r="9" fill="#0f172a" stroke="#fde047" stroke-width="2"/><circle cx="60" cy="56" r="3.5" fill="#fde047"/>`,
      `<path d="M60,56 L12,24 L22,74 Z M60,56 L108,24 L98,74 Z" fill="#4c0519" stroke="${c}" stroke-width="2.5"/><circle cx="60" cy="60" r="28" fill="#1f0924" stroke="${c}" stroke-width="3.5"/><polygon points="44,36 34,14 52,32" fill="#fbbf24"/><polygon points="76,36 86,14 68,32" fill="#fbbf24"/><polygon points="46,54 57,60 48,64" fill="#fde047"/><polygon points="74,54 63,60 72,64" fill="#fde047"/>`
    ][id - 1] || '';
    return `<svg width="${size}" height="${size}" viewBox="0 0 120 112" class="mx-auto block"><circle cx="60" cy="58" r="48" fill="${c}" opacity="0.13"/>${forms}</svg>`;
  }
