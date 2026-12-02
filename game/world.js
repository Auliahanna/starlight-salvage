// World: arena geometry, seeded randomness, starfield and wreck obstacles.

export const ARENA = { width: 960, height: 640, wall: 18 };

export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function makeWorld(seed) {
  const rng = makeRng(seed);
  const stars = [];
  for (let i = 0; i < 150; i++) {
    stars.push({
      x: rng() * ARENA.width,
      y: rng() * ARENA.height,
      r: 0.7 + rng() * 1.8,
      twinkle: rng() * Math.PI * 2,
    });
  }
  const wrecks = [
    { x: 210, y: 150, w: 110, h: 34, angle: 0.35 },
    { x: 690, y: 120, w: 130, h: 36, angle: -0.3 },
    { x: 450, y: 300, w: 150, h: 38, angle: 0.08 },
    { x: 180, y: 470, w: 120, h: 34, angle: -0.42 },
    { x: 720, y: 480, w: 140, h: 36, angle: 0.28 },
  ];
  return { rng, stars, wrecks, time: 0 };
}

export function drawWorld(ctx, world) {
  const { width, height, wall } = ARENA;
  const gradient = ctx.createRadialGradient(width / 2, height / 2, 80, width / 2, height / 2, 620);
  gradient.addColorStop(0, '#10244d');
  gradient.addColorStop(0.55, '#0a1736');
  gradient.addColorStop(1, '#050b1e');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = 'rgba(80, 160, 255, 0.10)';
  ctx.lineWidth = 1;
  for (let x = wall; x < width - wall; x += 48) {
    ctx.beginPath(); ctx.moveTo(x, wall); ctx.lineTo(x, height - wall); ctx.stroke();
  }
  for (let y = wall; y < height - wall; y += 48) {
    ctx.beginPath(); ctx.moveTo(wall, y); ctx.lineTo(width - wall, y); ctx.stroke();
  }

  for (const star of world.stars) {
    const glow = 0.55 + 0.45 * Math.sin(world.time * 2 + star.twinkle);
    ctx.globalAlpha = 0.35 + glow * 0.6;
    ctx.fillStyle = '#d9f3ff';
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  for (const wreck of world.wrecks) {
    ctx.save();
    ctx.translate(wreck.x, wreck.y);
    ctx.rotate(wreck.angle);
    ctx.fillStyle = '#31435f';
    ctx.strokeStyle = '#7fa6c9';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-wreck.w / 2, -wreck.h / 2, wreck.w, wreck.h, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#16263f';
    ctx.fillRect(-wreck.w / 2 + 12, -6, wreck.w - 24, 12);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(-wreck.w / 2 + 18, -3, 10, 6);
    ctx.fillRect(wreck.w / 2 - 28, -3, 10, 6);
    ctx.restore();
  }

  ctx.strokeStyle = '#3fd2ff';
  ctx.lineWidth = 4;
  ctx.strokeRect(wall, wall, width - wall * 2, height - wall * 2);
  ctx.strokeStyle = 'rgba(255, 230, 109, 0.5)';
  ctx.lineWidth = 1;
  ctx.strokeRect(wall + 6, wall + 6, width - (wall + 6) * 2, height - (wall + 6) * 2);
}
