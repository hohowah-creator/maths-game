// Interactive 2D Pixel-Art Walk-Around Overworld RPG Canvas for Wing Sing Islands
export function mountOverworld2d(canvas, { islands = [], initialIslandId = null, lang = 'zh', onEnterIsland, onNearbyChange } = {}) {
  if (!canvas) return { stop() {}, setMove() {}, triggerEnter() {}, walkToIsland() {} };
  const ctx = canvas.getContext('2d');
  if (!ctx) return { stop() {}, setMove() {}, triggerEnter() {}, walkToIsland() {} };

  const W = 960;
  const H = 500;
  canvas.width = W;
  canvas.height = H;

  const nodes = islands.map((isl, idx) => ({
    ...isl,
    idx,
    x: Math.round((isl.xPct / 100) * W),
    y: Math.round((isl.yPct / 100) * H)
  }));

  const startNode = nodes.find(n => n.id === initialIslandId)
    || nodes.find(n => !n.done)
    || nodes[0]
    || { x: W / 2, y: H / 2 };

  const hero = {
    x: startNode.x,
    y: Math.min(H - 28, startNode.y + 26),
    dir: 'down',
    frame: 0,
    moving: false,
    target: null,
    pendingIslandId: null
  };

  const keys = { up: false, down: false, left: false, right: false };
  const padDir = { dx: 0, dy: 0 };
  let ripple = null;
  let nearbyId = null;
  let rafId = 0;
  let lastTs = 0;
  let elapsed = 0;
  let stopped = false;
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  // Deterministic decorative props around each island
  const trees = [];
  const flowers = [];
  nodes.forEach((n, i) => {
    const offsets = [[-46, -12], [46, -10], [-36, 22], [38, 20]];
    offsets.forEach(([ox, oy], j) => {
      if ((i + j) % 2 === 0) {
        trees.push({ x: n.x + ox, y: n.y + oy });
      } else {
        flowers.push({ x: n.x + ox, y: n.y + oy, c: (i + j) % 3 === 0 ? '#fde047' : '#fb7185' });
      }
    });
  });

  function drawPixelRect(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function drawOcean(t) {
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#2a85c8');
    grad.addColorStop(0.55, '#1f6fb2');
    grad.addColorStop(1, '#19578f');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Pixel wave crests
    const shift = reducedMotion ? 0 : Math.floor((t * 14) % 32);
    ctx.fillStyle = 'rgba(186, 230, 253, 0.34)';
    for (let y = 18; y < H; y += 34) {
      const rowOffset = (Math.floor(y / 34) % 2) * 28;
      for (let x = -32; x < W + 32; x += 64) {
        const wx = x + rowOffset + (Math.floor(y / 34) % 2 === 0 ? shift : -shift);
        ctx.fillRect(Math.round(wx), y, 16, 3);
        ctx.fillRect(Math.round(wx) + 4, y - 2, 8, 2);
      }
    }
  }

  function drawBridges() {
    for (let i = 0; i < nodes.length - 1; i++) {
      const a = nodes[i];
      const b = nodes[i + 1];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      const steps = Math.max(4, Math.floor(dist / 10));
      const angle = Math.atan2(dy, dx);

      ctx.save();
      ctx.translate(a.x, a.y + 10);
      ctx.rotate(angle);
      // Bridge water shadow
      ctx.fillStyle = 'rgba(12, 42, 74, 0.45)';
      ctx.fillRect(0, -6, dist, 18);
      // Bridge timber deck
      ctx.fillStyle = '#b4743c';
      ctx.fillRect(0, -8, dist, 14);
      // Rails
      ctx.fillStyle = '#784421';
      ctx.fillRect(0, -10, dist, 3);
      ctx.fillRect(0, 5, dist, 3);
      // Planks
      ctx.fillStyle = '#d99b5b';
      for (let s = 0; s < steps; s++) {
        ctx.fillRect(s * 10 + 2, -6, 6, 10);
      }
      ctx.restore();
    }
  }

  function drawIslandLand(n) {
    const rx = 58;
    const ry = 35;
    // Deep water shadow
    ctx.fillStyle = 'rgba(11, 38, 68, 0.45)';
    ctx.beginPath();
    ctx.ellipse(n.x, n.y + 11, rx + 5, ry + 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Seafoam ring
    ctx.fillStyle = 'rgba(224, 242, 254, 0.55)';
    ctx.beginPath();
    ctx.ellipse(n.x, n.y + 6, rx + 3, ry + 2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Warm sandy beach
    ctx.fillStyle = '#f3d184';
    ctx.beginPath();
    ctx.ellipse(n.x, n.y + 4, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();

    // Lush emerald turf
    ctx.fillStyle = n.done ? '#45b858' : '#52c45e';
    ctx.beginPath();
    ctx.ellipse(n.x, n.y + 1, rx - 7, ry - 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Inner bright grass patch
    ctx.fillStyle = '#74db72';
    ctx.beginPath();
    ctx.ellipse(n.x - 4, n.y - 3, rx - 20, ry - 14, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cobblestone entrance pad
    drawPixelRect(n.x - 10, n.y + 10, 20, 14, '#e2d7c5');
    drawPixelRect(n.x - 8, n.y + 12, 7, 4, '#c7b8a1');
    drawPixelRect(n.x + 1, n.y + 18, 7, 4, '#c7b8a1');
  }

  function drawTree(tx, ty) {
    drawPixelRect(tx - 3, ty + 2, 6, 8, '#7c4a21');
    drawPixelRect(tx - 10, ty - 6, 20, 10, '#1e6b3a');
    drawPixelRect(tx - 8, ty - 14, 16, 10, '#2e8b47');
    drawPixelRect(tx - 4, ty - 19, 8, 6, '#48b059');
  }

  function drawFlower(fx, fy, color, t) {
    const bob = !reducedMotion && Math.sin(t * 4 + fx) > 0.3 ? -1 : 0;
    drawPixelRect(fx, fy + 2, 2, 3, '#1f7a38');
    drawPixelRect(fx - 2, fy + bob, 6, 3, color);
    drawPixelRect(fx, fy - 1 + bob, 2, 5, color);
    drawPixelRect(fx, fy + bob, 2, 2, '#ffffff');
  }

  function drawGymBuilding(n, isNear, t) {
    const bx = n.x;
    const by = n.y - 4;
    const roofColor = n.done ? '#f59e0b' : n.practiced ? '#0284c7' : (n.color || '#dc2626');
    const roofDark = n.done ? '#b45309' : n.practiced ? '#0369a1' : '#991b1b';

    // Building shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
    ctx.fillRect(bx - 21, by + 10, 44, 6);

    // Cream pixel walls
    drawPixelRect(bx - 19, by - 4, 38, 17, '#fff9eb');
    drawPixelRect(bx - 19, by + 10, 38, 3, '#d6c7a9');
    drawPixelRect(bx - 19, by - 4, 2, 17, '#cbb997');
    drawPixelRect(bx + 17, by - 4, 2, 17, '#cbb997');

    // Pitched pixel roof
    drawPixelRect(bx - 23, by - 12, 46, 9, roofColor);
    drawPixelRect(bx - 19, by - 18, 38, 7, roofColor);
    drawPixelRect(bx - 13, by - 22, 26, 5, roofColor);
    drawPixelRect(bx - 23, by - 5, 46, 3, roofDark);
    // Roof highlight
    drawPixelRect(bx - 16, by - 16, 32, 2, 'rgba(255,255,255,0.35)');

    // Door & glowing windows
    drawPixelRect(bx - 5, by + 2, 10, 11, '#5c3419');
    drawPixelRect(bx - 3, by + 4, 6, 9, isNear ? '#fde047' : '#854d27');
    drawPixelRect(bx - 15, by + 1, 6, 6, '#38bdf8');
    drawPixelRect(bx + 9, by + 1, 6, 6, '#38bdf8');
    drawPixelRect(bx - 14, by + 2, 2, 2, '#e0f2fe');
    drawPixelRect(bx + 10, by + 2, 2, 2, '#e0f2fe');

    // Roof badge / flag for mastered or active island
    if (n.done) {
      const wave = reducedMotion ? 0 : Math.round(Math.sin(t * 6 + n.idx) * 1.5);
      drawPixelRect(bx - 1, by - 33, 2, 11, '#fef08a');
      drawPixelRect(bx + 1, by - 33 + wave, 10, 6, '#facc15');
      drawPixelRect(bx + 3, by - 31 + wave, 4, 2, '#ffffff');
    }

    // Highlight ring when hero is nearby
    if (isNear) {
      const pulse = reducedMotion ? 0 : Math.sin(t * 7) * 2;
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(n.x, n.y + 12, 26 + pulse, 12 + pulse * 0.4, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Floating RPG prompt pill
      const promptTxt = lang === 'zh' ? `進入 ${n.code}` : `Enter ${n.code}`;
      ctx.font = 'bold 12px "Nunito", "Noto Sans TC", sans-serif';
      const tw = ctx.measureText(promptTxt).width + 18;
      const py = by - 44 + (reducedMotion ? 0 : Math.sin(t * 6) * 2.5);
      drawPixelRect(bx - tw / 2, py, tw, 20, '#ffffff');
      ctx.strokeStyle = '#1d556e';
      ctx.lineWidth = 2;
      ctx.strokeRect(Math.round(bx - tw / 2), Math.round(py), Math.round(tw), 20);
      ctx.fillStyle = '#0f172a';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(promptTxt, bx, py + 10.5);
    }
  }

  function drawHero(t) {
    const hx = Math.round(hero.x);
    const hy = Math.round(hero.y);
    const stride = hero.moving && !reducedMotion ? Math.sin(hero.frame * 0.32) : 0;
    const bob = hero.moving && !reducedMotion ? Math.abs(Math.sin(hero.frame * 0.32)) * -2 : 0;

    // Ground shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
    ctx.beginPath();
    ctx.ellipse(hx, hy + 10, 10, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Boots
    const leftBootY = hy + 5 + (stride > 0.25 ? -2 : 0);
    const rightBootY = hy + 5 + (stride < -0.25 ? -2 : 0);
    drawPixelRect(hx - 6, leftBootY, 5, 5, '#3b2416');
    drawPixelRect(hx + 1, rightBootY, 5, 5, '#3b2416');

    // Wing Sing adventure tunic & golden-trimmed blue cape
    drawPixelRect(hx - 8, hy - 5 + bob, 16, 11, '#0284c7');
    drawPixelRect(hx - 9, hy - 3 + bob, 3, 9, '#1d4ed8');
    drawPixelRect(hx + 6, hy - 3 + bob, 3, 9, '#1d4ed8');
    drawPixelRect(hx - 6, hy + 3 + bob, 12, 2, '#facc15');

    // Head & adventure cap
    drawPixelRect(hx - 7, hy - 16 + bob, 14, 11, '#fde0c2');
    drawPixelRect(hx - 8, hy - 20 + bob, 16, 6, '#e11d48');
    drawPixelRect(hx - 6, hy - 22 + bob, 12, 3, '#f43f5e');
    // Cap emblem (golden star)
    drawPixelRect(hx - 2, hy - 19 + bob, 4, 3, '#fef08a');

    // Eyes based on facing direction
    if (hero.dir !== 'up') {
      const eyeOffsetX = hero.dir === 'left' ? -2 : hero.dir === 'right' ? 2 : 0;
      drawPixelRect(hx - 4 + eyeOffsetX, hy - 11 + bob, 2, 3, '#0f172a');
      drawPixelRect(hx + 2 + eyeOffsetX, hy - 11 + bob, 2, 3, '#0f172a');
    }

    // Subtle hero marker dot above cap so kids always spot their character instantly
    const triY = hy - 29 + (reducedMotion ? 0 : Math.sin(t * 5) * 2);
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(hx, triY + 5);
    ctx.lineTo(hx - 4, triY);
    ctx.lineTo(hx + 4, triY);
    ctx.closePath();
    ctx.fill();
  }

  function findNearestNode(maxDist = 48) {
    let best = null;
    let bestDist = maxDist;
    for (const n of nodes) {
      const d = Math.hypot(hero.x - n.x, hero.y - (n.y + 8));
      if (d < bestDist) {
        bestDist = d;
        best = n;
      }
    }
    return best;
  }

  function update(dt) {
    elapsed += dt;
    let vx = (keys.right ? 1 : 0) - (keys.left ? 1 : 0) + padDir.dx;
    let vy = (keys.down ? 1 : 0) - (keys.up ? 1 : 0) + padDir.dy;

    if (vx !== 0 || vy !== 0) {
      hero.target = null;
      hero.pendingIslandId = null;
      const len = Math.hypot(vx, vy);
      vx /= len;
      vy /= len;
      const speed = 195;
      hero.x = Math.max(24, Math.min(W - 24, hero.x + vx * speed * dt));
      hero.y = Math.max(28, Math.min(H - 22, hero.y + vy * speed * dt));
      hero.dir = Math.abs(vx) > Math.abs(vy) ? (vx > 0 ? 'right' : 'left') : (vy > 0 ? 'down' : 'up');
      hero.moving = true;
      hero.frame += dt * 60;
    } else if (hero.target) {
      const dx = hero.target.x - hero.x;
      const dy = hero.target.y - hero.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= 6) {
        hero.x = hero.target.x;
        hero.y = hero.target.y;
        const enterId = hero.pendingIslandId;
        hero.target = null;
        hero.pendingIslandId = null;
        hero.moving = false;
        if (enterId && onEnterIsland) onEnterIsland(enterId);
      } else {
        const speed = 240;
        const step = Math.min(dist, speed * dt);
        hero.x += (dx / dist) * step;
        hero.y += (dy / dist) * step;
        hero.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
        hero.moving = true;
        hero.frame += dt * 60;
      }
    } else {
      hero.moving = false;
    }

    if (ripple) {
      ripple.life -= dt;
      if (ripple.life <= 0) ripple = null;
    }

    const near = findNearestNode(48);
    const nextId = near ? near.id : null;
    if (nextId !== nearbyId) {
      nearbyId = nextId;
      if (onNearbyChange) onNearbyChange(near);
    }
  }

  function render() {
    ctx.imageSmoothingEnabled = false;
    drawOcean(elapsed);
    drawBridges();
    nodes.forEach(drawIslandLand);
    flowers.forEach(f => drawFlower(f.x, f.y, f.c, elapsed));
    trees.forEach(tr => drawTree(tr.x, tr.y));

    if (ripple) {
      ctx.strokeStyle = `rgba(254, 240, 138, ${Math.max(0, ripple.life * 1.6)})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(ripple.x, ripple.y, (0.6 - ripple.life) * 34 + 6, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Depth-sort buildings and hero by Y so hero walks naturally behind/in front of gyms
    const drawList = [
      ...nodes.map(n => ({ y: n.y + 8, fn: () => drawGymBuilding(n, n.id === nearbyId, elapsed) })),
      { y: hero.y + 10, fn: () => drawHero(elapsed) }
    ];
    drawList.sort((a, b) => a.y - b.y);
    drawList.forEach(item => item.fn());
  }

  function tick(ts) {
    if (stopped) return;
    const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
    lastTs = ts;
    update(dt);
    render();
    rafId = requestAnimationFrame(tick);
  }

  function onKeyDown(e) {
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { keys.up = true; e.preventDefault(); }
    else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') { keys.down = true; e.preventDefault(); }
    else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { keys.left = true; e.preventDefault(); }
    else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { keys.right = true; e.preventDefault(); }
    else if ((e.key === 'Enter' || e.key === ' ') && nearbyId && onEnterIsland) {
      e.preventDefault();
      onEnterIsland(nearbyId);
    }
  }

  function onKeyUp(e) {
    if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keys.up = false;
    else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') keys.down = false;
    else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = false;
    else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = false;
  }

  function onPointerDown(e) {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = ((e.clientX - rect.left) / rect.width) * W;
    const y = ((e.clientY - rect.top) / rect.height) * H;
    ripple = { x, y, life: 0.6 };

    const hit = nodes.find(n => Math.hypot(x - n.x, y - n.y) < 42);
    if (hit) {
      hero.target = { x: hit.x, y: Math.min(H - 22, hit.y + 18) };
      hero.pendingIslandId = hit.id;
    } else {
      hero.target = { x: Math.max(24, Math.min(W - 24, x)), y: Math.max(28, Math.min(H - 22, y)) };
      hero.pendingIslandId = null;
    }
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);
  rafId = requestAnimationFrame(tick);

  return {
    stop() {
      stopped = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvas.removeEventListener('pointerdown', onPointerDown);
    },
    setMove(dx, dy) {
      padDir.dx = dx;
      padDir.dy = dy;
    },
    triggerEnter() {
      if (nearbyId && onEnterIsland) onEnterIsland(nearbyId);
    },
    walkToIsland(id) {
      const target = nodes.find(n => n.id === id);
      if (!target) return;
      hero.target = { x: target.x, y: Math.min(H - 22, target.y + 18) };
      hero.pendingIslandId = target.id;
    }
  };
}
