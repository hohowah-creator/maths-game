const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

let battleBgImg = null;
let battleBgReady = false;
if (typeof Image !== 'undefined') {
  battleBgImg = new Image();
  battleBgImg.onload = () => { battleBgReady = true; };
  battleBgImg.src = 'assets/art/battle-bg.jpg';
}

function safeColor(value, fallback) {
  return /^#[\da-f]{3}(?:[\da-f]{3})?$/i.test(value || '') ? value : fallback;
}

function roundedRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  const r = Math.min(radius, width / 2, height / 2);
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function mountArena(canvas, { boss, guardianColor, practice = false, getState, playerColor = '#38bdf8', isPaused }) {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context is unavailable for the arena.');

  const bossColor = safeColor(practice ? guardianColor : boss.c, practice ? '#38bdf8' : '#fb7185');
  const heroColor = safeColor(playerColor, '#38bdf8');
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const projectiles = [];
  const impacts = [];
  const sparks = [];
  const starFalls = [];
  let width = 0, height = 0, pixelRatio = 1, frameId = 0, previousTime = 0, elapsed = 0, stopped = false;
  let observer;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    width = rect.width;
    height = rect.height;
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    draw(getState(), elapsed);
  }

  function addAttack(target, damage, color, label = '', effect = 'damage', reward = 0) {
    if (stopped) return;
    projectiles.push({
      target,
      damage: Math.max(0, Math.round(damage)),
      color: safeColor(color, target === 'boss' ? '#fde047' : '#fb7185'),
      label,
      effect,
      reward: Math.max(0, Math.round(reward)),
      age: 0,
      duration: reducedMotion ? 300 : 500
    });
  }

  function drawFloor() {
    const cx = width * 0.5;
    const cy = height * 0.62;
    const rx = width * 0.44;
    const ry = height * 0.31;

    if (battleBgReady && battleBgImg && battleBgImg.naturalWidth > 0) {
      const imgRatio = battleBgImg.naturalWidth / battleBgImg.naturalHeight;
      const stageRatio = width / Math.max(1, height);
      let drawW = width, drawH = height, drawX = 0, drawY = 0;
      if (stageRatio > imgRatio) {
        drawH = width / imgRatio;
        drawY = (height - drawH) * 0.58;
      } else {
        drawW = height * imgRatio;
        drawX = (width - drawW) * 0.5;
      }
      ctx.drawImage(battleBgImg, drawX, drawY, drawW, drawH);
      if (!practice) {
        // Dramatic dusk tint for Shadow Boss Trials so Boss aura pops cleanly
        const bossTint = ctx.createLinearGradient(0, 0, 0, height);
        bossTint.addColorStop(0, 'rgba(20, 32, 66, 0.52)');
        bossTint.addColorStop(0.55, 'rgba(30, 27, 75, 0.36)');
        bossTint.addColorStop(1, 'rgba(15, 23, 42, 0.50)');
        ctx.fillStyle = bossTint;
        ctx.fillRect(0, 0, width, height);
      } else {
        // Subtle sunlit horizon sheen
        const sunWash = ctx.createLinearGradient(0, 0, 0, height);
        sunWash.addColorStop(0, 'rgba(255, 255, 255, 0.04)');
        sunWash.addColorStop(1, 'rgba(15, 45, 72, 0.16)');
        ctx.fillStyle = sunWash;
        ctx.fillRect(0, 0, width, height);
      }
    } else {
      const sky = ctx.createLinearGradient(0, 0, 0, height);
      sky.addColorStop(0, practice ? '#38bdf8' : '#1e3a5f');
      sky.addColorStop(0.55, practice ? '#7dd3fc' : '#264770');
      sky.addColorStop(1, practice ? '#4ade80' : '#132a42');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, width, height);
    }

    // Crisp sunlit RPG arena clearing pad beneath hero and guardian/boss
    ctx.save();
    ctx.shadowColor = 'rgba(12, 34, 58, 0.38)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 6;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    const stone = ctx.createLinearGradient(0, cy - ry, 0, cy + ry);
    if (practice) {
      stone.addColorStop(0, 'rgba(254, 243, 199, 0.72)');
      stone.addColorStop(0.55, 'rgba(232, 206, 152, 0.68)');
      stone.addColorStop(1, 'rgba(180, 145, 92, 0.76)');
    } else {
      stone.addColorStop(0, 'rgba(98, 115, 143, 0.80)');
      stone.addColorStop(0.55, 'rgba(63, 80, 107, 0.84)');
      stone.addColorStop(1, 'rgba(35, 50, 75, 0.88)');
    }
    ctx.fillStyle = stone;
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.strokeStyle = practice ? 'rgba(120, 78, 36, 0.22)' : 'rgba(14, 25, 45, 0.34)';
    ctx.lineWidth = 1;
    for (let row = -4; row <= 4; row++) {
      const y = cy + row * (ry / 4.5);
      ctx.beginPath();
      ctx.moveTo(cx - rx, y);
      ctx.lineTo(cx + rx, y);
      ctx.stroke();
    }
    for (let col = -5; col <= 5; col++) {
      const x = cx + col * (rx / 5.5);
      ctx.beginPath();
      ctx.moveTo(x, cy - ry);
      ctx.lineTo(x, cy + ry);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(226, 232, 240, .54)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx * .69, ry * .68, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx * .34, ry * .34, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - rx * .76, cy);
    ctx.lineTo(cx + rx * .76, cy);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(8, width * .022);
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx * .985, ry * .985, 0, Math.PI * .08, Math.PI * 1.03);
    ctx.strokeStyle = '#38bdf8';
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx * .985, ry * .985, 0, Math.PI * 1.08, Math.PI * 1.98);
    ctx.strokeStyle = '#fb7185';
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 8]);
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx * 1.035, ry * 1.035, 0, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(226,232,240,.42)';
    ctx.stroke();
    ctx.restore();

    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * Math.PI * 2;
      const x = cx + Math.cos(angle) * rx * .99;
      const y = cy + Math.sin(angle) * ry * .99;
      ctx.fillStyle = i % 2 ? '#f87171' : '#60a5fa';
      ctx.beginPath();
      ctx.arc(x, y, Math.max(2, width * .006), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawShadow(x, y, scale = 1) {
    ctx.fillStyle = 'rgba(3, 10, 24, .42)';
    ctx.beginPath();
    ctx.ellipse(x, y + 8 * scale, 25 * scale, 8 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function pRect(px, py, pw, ph, fill) {
    ctx.fillStyle = fill;
    ctx.fillRect(Math.round(px), Math.round(py), Math.round(pw), Math.round(ph));
  }

  function drawHero(x, y, state, bob, flash) {
    const s = clamp(height / 138, 0.78, 1.12);
    const eq = state.equip || {};
    const capeCols = ['#1e40af', '#2563eb', '#1d4ed8', '#475569', '#0284c7', '#7c3aed', '#b91c1c', '#312e81', '#0f766e', '#581c87'];
    const wepCols = ['#fde047', '#fef08a', '#e0f2fe', '#7dd3fc', '#bae6fd', '#f472b6', '#fbbf24', '#a78bfa', '#67e8f9', '#fef08a'];
    const petCols = ['#facc15', '#f59e0b', '#ea580c', '#a855f7', '#f8fafc', '#6366f1', '#d97706', '#6d28d9', '#e11d48', '#312e81'];
    const capeCol = flash ? '#ffffff' : (capeCols[Math.max(0, Math.min(9, eq.cape || 0))] || heroColor);
    const wepCol = flash ? '#ffffff' : (wepCols[Math.max(0, Math.min(9, eq.weapon || 0))] || '#fde047');
    const petCol = flash ? '#ffffff' : (petCols[Math.max(0, Math.min(9, eq.pet || 0))] || '#facc15');
    const O = flash ? '#ffffff' : '#0f172a';
    const flutter = reducedMotion ? 0 : Math.round(Math.sin(elapsed * 0.006) * 1.5);
    const petBob = reducedMotion ? 0 : Math.round(Math.sin(elapsed * 0.005) * 2.5);

    drawShadow(x, y, s);
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y - bob));
    ctx.scale(s * 1.85, s * 1.85);

    // Floating pixel Star Pet behind left shoulder
    pRect(-16, -9 + petBob, 5, 5, O);
    pRect(-15, -8 + petBob, 3, 3, petCol);
    pRect(-15, -9 + petBob, 1, 1, '#fef9c3');
    pRect(-13, -9 + petBob, 1, 1, '#fef9c3');
    pRect(-14, -7 + petBob, 1, 1, '#ffffff');

    // Flowing Hero Cape (trailing left)
    pRect(-10, -2, 10, 11, O);
    pRect(-9 - flutter, 1, 8, 8, capeCol);
    pRect(-9 - flutter, 7, 8, 2, '#facc15');

    // Boots
    pRect(-5, 9, 4, 3, O); pRect(1, 9, 4, 3, O);
    pRect(-4, 10, 2, 1, '#92400e'); pRect(2, 10, 2, 1, '#92400e');

    // Tunic & Golden Belt
    pRect(-5, -1, 10, 10, O);
    pRect(-4, 0, 8, 8, flash ? '#ffffff' : '#0284c7');
    pRect(-4, 5, 8, 2, '#facc15');
    pRect(0, 5, 2, 2, '#ffffff');

    // Forward sword / magic blade pointing right toward enemy
    pRect(5, 2, 3, 2, O);
    pRect(6, -1, 2, 6, '#facc15');
    pRect(7, -8, 3, 9, O);
    pRect(8, -7, 1, 7, wepCol);
    pRect(8, -8, 1, 2, '#ffffff');

    // Head, side hair & expressive pixel eyes (facing right)
    pRect(-6, -11, 12, 10, O);
    pRect(-5, -10, 10, 8, flash ? '#ffffff' : '#fde0c2');
    pRect(-5, -9, 2, 4, '#451a03');
    // Adventurer Cap + gold star crest
    pRect(-7, -14, 14, 5, O);
    pRect(-6, -13, 12, 3, flash ? '#ffffff' : '#e11d48');
    pRect(-5, -14, 10, 1, flash ? '#ffffff' : '#f43f5e');
    pRect(-5, -10, 11, 1, '#ffffff');
    pRect(1, -13, 2, 2, '#fef08a');
    // Eyes
    pRect(-1, -7, 2, 3, O); pRect(3, -7, 2, 3, O);
    pRect(-1, -7, 1, 1, '#ffffff'); pRect(3, -7, 1, 1, '#ffffff');
    pRect(-2, -4, 1, 1, '#fda4af');

    ctx.restore();
    const hpY = Math.max(14, y - 42 * s);
    const p1Y = Math.max(11, hpY - 6);
    const nameY = Math.min(height - 5, y + 26 * s);
    if (state.pMax) drawMiniHealth(x, hpY, state.pHp, state.pMax, '#34d399');
    ctx.font = '900 10px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(2,6,23,.9)';
    ctx.strokeText('P1', x, p1Y);
    ctx.fillStyle = '#e0f2fe';
    ctx.fillText('P1', x, p1Y);
    ctx.font = '700 9px Inter, "Noto Sans TC", sans-serif';
    ctx.strokeText(state.playerName || 'Player', x, nameY);
    ctx.fillStyle = 'rgba(255,255,255,.95)';
    ctx.fillText(state.playerName || 'Player', x, nameY);
  }

  function drawBoss(x, y, state, bob, flash) {
    const s = clamp(height / 138, 0.78, 1.12);
    const O = flash ? '#ffffff' : '#0f172a';
    const bodyCol = flash ? '#ffffff' : bossColor;
    const wingBob = reducedMotion ? 0 : Math.round(Math.sin(elapsed * 0.005) * 1.5);
    const bossId = boss?.id || 1;

    drawShadow(x, y, 1.2 * s);
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y - bob));
    ctx.scale(s * 1.85, s * 1.85);

    if (practice) {
      // Sunlit Tower Guardian / Mistake Phantom Pixel RPG Creature
      const isPhantom = bossColor.toLowerCase() === '#f97316';
      // Floating crystal / horn crest
      pRect(-7, -14, 4, 5, O); pRect(3, -14, 4, 5, O);
      pRect(-6, -13, 2, 3, isPhantom ? '#fde047' : '#fef08a');
      pRect(4, -13, 2, 3, isPhantom ? '#fde047' : '#fef08a');
      if (!isPhantom) {
        pRect(-2, -16 + wingBob, 4, 4, O);
        pRect(-1, -15 + wingBob, 2, 2, '#fef08a');
      }
      // Chubby armored pixel body
      pRect(-11, -9, 22, 18, O);
      pRect(-10, -8, 20, 16, bodyCol);
      // Belly highlight & darker rim
      pRect(-8, 2, 16, 5, flash ? '#ffffff' : 'rgba(255,255,255,0.28)');
      pRect(-8, -8, 12, 2, flash ? '#ffffff' : 'rgba(255,255,255,0.35)');
      // Fierce cute pixel eyes (facing left)
      pRect(-7, -3, 4, 4, '#ffffff'); pRect(1, -3, 4, 4, '#ffffff');
      pRect(-7, -2, 2, 3, O); pRect(1, -2, 2, 3, O);
      pRect(-4, 3, 6, 2, O);
      // Tiny pixel feet
      pRect(-8, 9, 5, 3, O); pRect(3, 9, 5, 3, O);
    } else {
      // 10 Distinct Shadow Boss 2D Pixel Silhouettes matching 3D & SVG forms
      const darkCore = flash ? '#ffffff' : '#1e1b4b';
      const slate = flash ? '#ffffff' : '#334155';
      const glow = flash ? '#ffffff' : (bossId >= 8 ? '#fef08a' : '#fde047');

      if (bossId === 1) {
        // Twin-Wheel Wind Colossus
        pRect(-14, -9, 4, 16, O); pRect(-13, -8, 2, 14, bodyCol);
        pRect(10, -9, 4, 16, O); pRect(11, -8, 2, 14, bodyCol);
        pRect(-9, -8, 18, 17, O); pRect(-8, -7, 16, 15, slate);
        pRect(-6, -15, 12, 7, O); pRect(-5, -14, 10, 5, bodyCol);
        pRect(-4, -12, 3, 2, glow); pRect(1, -12, 3, 2, glow);
      } else if (bossId === 2) {
        // Emerald Waterwheel Lord
        pRect(-15, -12 + wingBob, 30, 18, O); pRect(-14, -11 + wingBob, 28, 16, bodyCol);
        pRect(-10, -10, 20, 18, O); pRect(-9, -9, 18, 16, darkCore);
        pRect(-7, -8, 14, 12, bodyCol);
        pRect(-2, -16, 4, 6, glow); pRect(-7, -15, 3, 5, glow); pRect(4, -15, 3, 5, glow);
        pRect(-5, -4, 3, 2, glow); pRect(2, -4, 3, 2, glow);
      } else if (bossId === 3) {
        // Prism Cyclops Monolith
        pRect(-2, -17, 4, 4, glow);
        pRect(-7, -13, 14, 6, O); pRect(-6, -12, 12, 4, darkCore);
        pRect(-11, -7, 22, 15, O); pRect(-10, -6, 20, 13, bodyCol);
        pRect(-6, -3, 10, 5, O); pRect(-5, -2, 8, 3, glow);
        pRect(-16, -5 + wingBob, 3, 7, bodyCol); pRect(13, -5 - wingBob, 3, 7, bodyCol);
      } else if (bossId === 4) {
        // Tangram Matrix Mecha
        pRect(-16, -10, 6, 8, O); pRect(-15, -9, 4, 6, bodyCol);
        pRect(10, -10, 6, 8, O); pRect(11, -9, 4, 6, bodyCol);
        pRect(-11, -8, 22, 17, O); pRect(-10, -7, 20, 15, slate);
        pRect(-6, -14, 12, 6, bodyCol);
        pRect(-8, -4, 14, 3, flash ? '#ffffff' : '#fb7185');
        pRect(-9, 9, 6, 4, O); pRect(3, 9, 6, 4, O);
      } else if (bossId === 5) {
        // Twin-Factor 3-Headed Hydra
        pRect(-15, -9, 6, 6, O); pRect(-14, -8, 4, 4, bodyCol); pRect(-14, -7, 2, 2, glow);
        pRect(9, -9, 6, 6, O); pRect(10, -8, 4, 4, bodyCol); pRect(11, -7, 2, 2, glow);
        pRect(-6, -15, 12, 7, O); pRect(-5, -14, 10, 5, bodyCol);
        pRect(-4, -12, 2, 2, glow); pRect(1, -12, 2, 2, glow);
        pRect(-10, -7, 20, 16, O); pRect(-9, -6, 18, 14, bodyCol);
      } else if (bossId === 6) {
        // Starbridge Astro-Mage
        pRect(-3, -18, 6, 4, glow);
        pRect(-7, -15, 14, 5, O); pRect(-6, -14, 12, 3, bodyCol);
        pRect(-12, -10, 24, 3, O); pRect(-11, -9, 22, 1, bodyCol);
        pRect(-9, -7, 18, 16, O); pRect(-8, -6, 16, 14, darkCore);
        pRect(-6, -3, 3, 3, glow); pRect(2, -3, 3, 3, glow);
        pRect(-15, -2 + wingBob, 3, 3, glow); pRect(12, -2 - wingBob, 3, 3, glow);
      } else if (bossId === 7) {
        // Neon Chrono Sphinx
        pRect(-12, -12, 24, 11, O); pRect(-11, -11, 22, 9, bodyCol);
        pRect(-7, -10, 14, 8, darkCore);
        pRect(-5, -7, 3, 2, glow); pRect(1, -7, 3, 2, glow);
        pRect(-10, -1, 20, 10, O); pRect(-9, 0, 18, 8, bodyCol);
        pRect(-12, 6, 6, 4, slate); pRect(6, 6, 6, 4, slate);
      } else if (bossId === 8) {
        // Temple Law Hierophant
        pRect(-6, -18, 12, 6, O); pRect(-5, -17, 10, 4, glow);
        pRect(-18, -11 + wingBob, 7, 4, glow); pRect(11, -11 + wingBob, 7, 4, glow);
        pRect(-16, -4 - wingBob, 6, 4, bodyCol); pRect(10, -4 - wingBob, 6, 4, bodyCol);
        pRect(-10, -12, 20, 21, O); pRect(-9, -11, 18, 19, bodyCol);
        pRect(-6, -7, 3, 2, glow); pRect(2, -7, 3, 2, glow);
      } else if (bossId === 9) {
        // Chaos Astral Inquisitor
        pRect(-17, -13 + wingBob, 6, 6, bodyCol); pRect(11, -13 + wingBob, 6, 6, bodyCol);
        pRect(-17, 3 - wingBob, 6, 6, bodyCol); pRect(11, 3 - wingBob, 6, 6, bodyCol);
        pRect(-9, -12, 18, 22, O); pRect(-8, -11, 16, 20, darkCore);
        pRect(-4, -4, 8, 6, glow); pRect(-2, -3, 4, 4, O);
      } else {
        // #10 Eclipse Void Dragon King
        pRect(-19, -12 + wingBob, 8, 12, O); pRect(-18, -11 + wingBob, 6, 10, bodyCol);
        pRect(11, -12 + wingBob, 8, 12, O); pRect(12, -11 + wingBob, 6, 10, bodyCol);
        pRect(-7, -17, 14, 4, glow);
        pRect(-11, -13, 22, 22, O); pRect(-10, -12, 20, 20, darkCore);
        pRect(-10, -12, 20, 6, bodyCol);
        pRect(-7, -8, 4, 3, glow); pRect(2, -8, 4, 3, glow);
        pRect(-10, -3, 9, 4, slate); // dragon snout
        pRect(-3, 3, 6, 4, glow);
      }
    }

    ctx.restore();
    const hpY = Math.max(16, y - 42 * s);
    const labelY = Math.max(11, practice ? y - 31 * s : hpY - 6);
    if (!practice) drawMiniHealth(x, hpY, state.bHp, state.bMax, '#fb7185');
    ctx.font = '800 10px Inter, "Noto Sans TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(2,6,23,.9)';
    ctx.strokeText(practice ? state.guardianName : state.bossName, x, labelY);
    ctx.fillStyle = '#fff';
    ctx.fillText(practice ? state.guardianName : state.bossName, x, labelY);
  }

  function drawMiniHealth(x, y, hp, maxHp, color) {
    const amount = maxHp > 0 ? clamp(hp / maxHp, 0, 1) : 0;
    roundedRect(ctx, x - 29, y, 58, 6, 3);
    ctx.fillStyle = 'rgba(2,6,23,.9)';
    ctx.fill();
    if (amount > 0) {
      roundedRect(ctx, x - 28, y + 1, 56 * amount, 4, 2);
      ctx.fillStyle = color;
      ctx.fill();
    }
  }

  function drawWarning(x, y, strength, time) {
    if (strength < .7) return;
    const pulse = reducedMotion ? 1 : .86 + Math.sin(time / 95) * .14;
    ctx.save();
    ctx.translate(x, Math.max(15, y - 60));
    ctx.scale(pulse, pulse);
    ctx.fillStyle = 'rgba(124, 45, 18, .94)';
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -13);
    ctx.lineTo(13, 11);
    ctx.lineTo(-13, 11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fff7ed';
    ctx.font = '900 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', 0, 7);
    ctx.restore();
  }

  function drawProjectile(projectile, progress, points) {
    const from = projectile.target === 'boss' ? points.player : points.boss;
    const to = projectile.target === 'boss' ? points.boss : points.player;
    const t = 1 - Math.pow(1 - progress, 2);
    const x = from.x + (to.x - from.x) * t;
    const y = from.y + (to.y - from.y) * t;
    ctx.save();
    if (projectile.effect === 'shield') {
      const pulse = reducedMotion ? 1 : .86 + Math.sin(projectile.age / 35) * .14;
      ctx.globalAlpha = .55 * (1 - progress * .45);
      ctx.strokeStyle = '#7dd3fc';
      ctx.lineWidth = 3;
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.ellipse(x, y - 7, 17 * pulse, 11 * pulse, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(x, y - 7, 10 * pulse, 6 * pulse, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      return;
    }
    ctx.globalAlpha = .8;
    ctx.strokeStyle = projectile.color;
    ctx.lineWidth = 5;
    ctx.shadowColor = projectile.color;
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.moveTo(from.x, from.y - 7);
    ctx.lineTo(x, y - 7);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(x, y - 7, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = projectile.color;
    ctx.beginPath();
    ctx.arc(x, y - 7, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawImpacts(points) {
    impacts.forEach(impact => {
      const point = impact.target === 'boss' ? points.boss : points.player;
      const progress = clamp(impact.age / impact.duration, 0, 1);
      ctx.save();
      ctx.globalAlpha = 1 - progress;
      if (impact.effect === 'shield') {
        ctx.strokeStyle = '#7dd3fc';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(point.x, point.y - 7, 14 + progress * 24, 9 + progress * 14, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        return;
      }
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = 2;
      for (let i = 0; i < 7; i++) {
        const angle = i * Math.PI * 2 / 7 + progress;
        const start = 7 + progress * 5;
        const end = 15 + progress * 20;
        ctx.beginPath();
        ctx.moveTo(point.x + Math.cos(angle) * start, point.y - 7 + Math.sin(angle) * start);
        ctx.lineTo(point.x + Math.cos(angle) * end, point.y - 7 + Math.sin(angle) * end);
        ctx.stroke();
      }
      if (impact.effect === 'reward') {
        ctx.font = '1000 15px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 4;
        ctx.strokeStyle = 'rgba(2,6,23,.9)';
        ctx.strokeText(`+${impact.reward}⭐`, point.x, point.y - 54 - progress * 28);
        ctx.fillStyle = '#fde68a';
        ctx.fillText(`+${impact.reward}⭐`, point.x, point.y - 54 - progress * 28);
      } else {
      ctx.font = '1000 17px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(2,6,23,.9)';
      ctx.strokeText(`-${impact.damage}`, point.x, point.y - 53 - progress * 24);
      ctx.fillStyle = '#fff7ae';
      ctx.fillText(`-${impact.damage}`, point.x, point.y - 53 - progress * 24);
      if (impact.label) {
        ctx.font = '800 10px Inter, "Noto Sans TC", sans-serif';
        ctx.fillStyle = '#fff';
        ctx.fillText(impact.label, point.x, point.y - 37 - progress * 24);
      }
      }
      ctx.restore();
    });
  }

  function drawSparks() {
    sparks.forEach(spark => {
      const progress = clamp(spark.age / spark.duration, 0, 1);
      ctx.globalAlpha = 1 - progress;
      ctx.fillStyle = spark.color;
      ctx.beginPath();
      ctx.arc(spark.x + spark.dx * progress, spark.y + spark.dy * progress, Math.max(1, 3 * (1 - progress)), 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  function drawStarFalls() {
    starFalls.forEach(star => {
      ctx.save();
      ctx.globalAlpha = clamp(1 - star.age / star.duration, 0, 1);
      ctx.translate(star.x, star.y);
      ctx.fillStyle = '#fde047';
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? 7.5 : 3.4;
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });
    ctx.globalAlpha = 1;
  }

  function draw(state, time) {
    if (!width || !height) return;
    ctx.clearRect(0, 0, width, height);
    drawFloor();
    const points = {
      player: { x: width * .26, y: clamp(height * .68, 52, height - 24) },
      boss: { x: width * .74, y: clamp(height * .52, 46, height - 28) }
    };
    let playerImpact = null, bossImpact = null;
    impacts.forEach(impact => {
      if (impact.target === 'player') playerImpact = impact;
      else bossImpact = impact;
    });
    const playerFlash = playerImpact ? playerImpact.age < 170 : false;
    const bossFlash = bossImpact ? bossImpact.age < 170 : false;
    const playerRetreat = playerImpact ? Math.max(0, 1 - playerImpact.age / 320) * 9 : 0;
    const bossRetreat = bossImpact ? Math.max(0, 1 - bossImpact.age / 320) * 9 : 0;
    const idle = reducedMotion ? 0 : Math.sin(time / 270) * 2.4;

    drawHero(points.player.x - playerRetreat, points.player.y, state, idle, playerFlash);
    drawBoss(points.boss.x + bossRetreat, points.boss.y, state, idle * .8, bossFlash);
    if (!practice) drawWarning(points.boss.x + 26, points.boss.y, state.charge / 100, time);

    projectiles.forEach(projectile => drawProjectile(projectile, clamp(projectile.age / projectile.duration, 0, 1), points));
    drawImpacts(points);
    drawSparks();
    drawStarFalls();
  }

  function frame(timestamp) {
    if (stopped) return;
    const paused = document.hidden || Boolean(isPaused?.());
    const delta = previousTime ? Math.min(timestamp - previousTime, 50) : 0;
    previousTime = timestamp;
    if (!paused) {
      elapsed += delta;
      for (let i = projectiles.length - 1; i >= 0; i--) {
        const projectile = projectiles[i];
        projectile.age += delta;
        if (projectile.age >= projectile.duration) {
          const point = projectile.target === 'boss' ? { x: width * .73, y: height * .45 } : { x: width * .27, y: height * .74 };
          if (projectile.effect === 'shield') {
            impacts.push({ target: projectile.target, effect: 'shield', age: 0, duration: 520 });
          } else {
            impacts.push({ target: projectile.target, damage: projectile.damage, label: projectile.label, effect: projectile.effect, reward: projectile.reward, age: 0, duration: 760 });
            const count = reducedMotion ? 4 : 12;
            for (let j = 0; j < count; j++) {
              const angle = j * Math.PI * 2 / count;
              const speed = 16 + Math.random() * 22;
              sparks.push({
                x: point.x, y: point.y - 7,
                dx: Math.cos(angle) * speed, dy: Math.sin(angle) * speed,
                color: j % 2 ? projectile.color : '#fde68a', age: 0, duration: reducedMotion ? 320 : 650
              });
            }
            if (practice && projectile.effect === 'reward') {
              const starCount = reducedMotion ? 3 : 7;
              for (let j = 0; j < starCount; j++) {
                starFalls.push({
                  x: point.x, y: point.y - 10,
                  vx: (Math.random() - .5) * 90,
                  vy: -95 - Math.random() * 90,
                  age: 0, duration: reducedMotion ? 900 : 1500
                });
              }
            }
          }
          projectiles.splice(i, 1);
        }
      }
      for (let i = impacts.length - 1; i >= 0; i--) {
        impacts[i].age += delta;
        if (impacts[i].age >= impacts[i].duration) impacts.splice(i, 1);
      }
      for (let i = sparks.length - 1; i >= 0; i--) {
        sparks[i].age += delta;
        if (sparks[i].age >= sparks[i].duration) sparks.splice(i, 1);
      }
      for (let i = starFalls.length - 1; i >= 0; i--) {
        const star = starFalls[i];
        const seconds = delta / 1000;
        star.age += delta;
        star.x += star.vx * seconds;
        star.y += star.vy * seconds;
        star.vy += 420 * seconds;
        const ground = height * .78 + (star.x - width * .73) * .12;
        if (star.y >= ground) {
          star.y = ground;
          star.vy = Math.abs(star.vy) > 30 ? -Math.abs(star.vy) * .32 : 0;
          star.vx *= .72;
        }
        if (star.age >= star.duration) starFalls.splice(i, 1);
      }
      draw(getState(), elapsed);
    }
    frameId = window.requestAnimationFrame(frame);
  }

  if (typeof ResizeObserver === 'function') {
    observer = new ResizeObserver(resize);
    observer.observe(canvas);
  } else {
    window.addEventListener('resize', resize);
  }
  resize();
  frameId = window.requestAnimationFrame(frame);

  return {
    attackBoss: (damage, color, label) => addAttack('boss', damage, color, label),
    attackPlayer: (damage, label) => addAttack('player', damage, '#fb7185', label),
    rewardStars: stars => addAttack('boss', 0, '#fde047', '', 'reward', stars),
    guardianShield: () => addAttack('player', 0, '#7dd3fc', '', 'shield'),
    stop() {
      if (stopped) return;
      stopped = true;
      window.cancelAnimationFrame(frameId);
      observer?.disconnect();
      if (!observer) window.removeEventListener('resize', resize);
    }
  };
}

export function mountArena2d(canvas, options) {
  return mountArena(canvas, options);
}

export function mountPracticeArena(canvas, { guardianColor, getState, isPaused }) {
  return mountArena(canvas, { guardianColor, practice: true, getState, isPaused });
}
