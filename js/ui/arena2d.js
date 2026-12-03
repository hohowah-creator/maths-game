const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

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
    const cy = height * 0.52;
    const rx = width * 0.48;
    const ry = height * 0.46;
    const ground = ctx.createLinearGradient(0, 0, 0, height);
    ground.addColorStop(0, '#243862');
    ground.addColorStop(1, '#09152d');
    ctx.fillStyle = ground;
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.62)';
    ctx.shadowBlur = 20;
    ctx.shadowOffsetY = 10;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    const stone = ctx.createLinearGradient(0, cy - ry, 0, cy + ry);
    stone.addColorStop(0, '#73829b');
    stone.addColorStop(.48, '#485974');
    stone.addColorStop(1, '#263752');
    ctx.fillStyle = stone;
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.strokeStyle = 'rgba(14, 25, 45, .34)';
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

  function drawHero(x, y, state, bob, flash) {
    drawShadow(x, y, 1);
    ctx.save();
    ctx.translate(x, y - bob);
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.ellipse(0, 3, 15, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = flash ? '#fff' : heroColor;
    ctx.beginPath();
    ctx.moveTo(-14, -2);
    ctx.quadraticCurveTo(-17, 18, 0, 19);
    ctx.quadraticCurveTo(17, 18, 14, -2);
    ctx.quadraticCurveTo(0, -12, -14, -2);
    ctx.fill();
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(-10, 13, 8, 5);
    ctx.fillRect(3, 13, 8, 5);
    ctx.fillStyle = '#f1c7a6';
    ctx.beginPath();
    ctx.arc(0, -13, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(0, -16, 10, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#172554';
    ctx.fillRect(-5, -13, 2, 2);
    ctx.fillRect(3, -13, 2, 2);
    ctx.restore();
    if (state.pMax) drawMiniHealth(x, y - 45, state.pHp, state.pMax, '#34d399');
    ctx.font = '900 10px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(2,6,23,.9)';
    ctx.strokeText('P1', x, y - 51);
    ctx.fillStyle = '#e0f2fe';
    ctx.fillText('P1', x, y - 51);
    ctx.font = '700 9px Inter, "Noto Sans TC", sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,.9)';
    ctx.fillText(state.playerName || 'Player', x, y + 31);
  }

  function drawBoss(x, y, state, bob, flash) {
    drawShadow(x, y, 1.2);
    ctx.save();
    ctx.translate(x, y - bob);
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.ellipse(0, 2, 24, 21, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = flash ? '#fff' : bossColor;
    ctx.beginPath();
    ctx.ellipse(0, 2, 21, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-14, -10);
    ctx.lineTo(-24, -25);
    ctx.lineTo(-5, -18);
    ctx.moveTo(14, -10);
    ctx.lineTo(24, -25);
    ctx.lineTo(5, -18);
    ctx.fill();
    ctx.fillStyle = flash ? '#fff' : '#f8fafc';
    ctx.beginPath();
    ctx.arc(-7, 0, 3.2, 0, Math.PI * 2);
    ctx.arc(7, 0, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#172554';
    ctx.beginPath();
    ctx.arc(-7, 0, 1.4, 0, Math.PI * 2);
    ctx.arc(7, 0, 1.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    if (!practice) drawMiniHealth(x, y - 48, state.bHp, state.bMax, '#fb7185');
    ctx.font = '800 10px Inter, "Noto Sans TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(2,6,23,.9)';
    ctx.strokeText(practice ? state.guardianName : state.bossName, x, y - (practice ? 35 : 55));
    ctx.fillStyle = '#fff';
    ctx.fillText(practice ? state.guardianName : state.bossName, x, y - (practice ? 35 : 55));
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
      ctx.globalAlpha = clamp(1 - star.age / star.duration, 0, 1);
      ctx.font = '18px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('⭐', star.x, star.y);
    });
    ctx.globalAlpha = 1;
  }

  function draw(state, time) {
    if (!width || !height) return;
    ctx.clearRect(0, 0, width, height);
    drawFloor();
    const points = {
      player: { x: width * .27, y: height * .74 },
      boss: { x: width * .73, y: height * .45 }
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
