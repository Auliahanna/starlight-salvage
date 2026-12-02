// Enemies: rogue drone types, wave spawning and their behaviour.

import { ARENA, clamp, distance } from './world.js';

const TYPES = {
  chaser: { health: 2, speed: 105, radius: 14, score: 100, color: '#ff5d8f' },
  weaver: { health: 3, speed: 135, radius: 13, score: 150, color: '#b388ff' },
  gunner: { health: 4, speed: 78, radius: 16, score: 250, color: '#ff9f45' },
  splitter: { health: 5, speed: 88, radius: 20, score: 300, color: '#69f0ae' },
};

export function spawnWave(wave, rng) {
  const enemies = [];
  const count = 5 + wave * 3;
  for (let i = 0; i < count; i++) {
    let type = 'chaser';
    const roll = rng();
    if (wave >= 2 && roll > 0.72) type = 'weaver';
    if (wave >= 3 && roll > 0.86) type = 'gunner';
    if (wave >= 4 && roll > 0.94) type = 'splitter';
    const side = Math.floor(rng() * 4);
    const margin = 46;
    let x = ARENA.width / 2;
    let y = margin;
    if (side === 0) { x = margin + rng() * (ARENA.width - margin * 2); y = margin; }
    if (side === 1) { x = ARENA.width - margin; y = margin + rng() * (ARENA.height - margin * 2); }
    if (side === 2) { x = margin + rng() * (ARENA.width - margin * 2); y = ARENA.height - margin; }
    if (side === 3) { x = margin; y = margin + rng() * (ARENA.height - margin * 2); }
    enemies.push(makeEnemy(type, x, y, wave, rng));
  }
  return enemies;
}

export function makeEnemy(type, x, y, wave, rng) {
  const base = TYPES[type];
  return {
    type,
    x,
    y,
    vx: 0,
    vy: 0,
    radius: base.radius,
    health: base.health + Math.floor(wave / 3),
    maxHealth: base.health + Math.floor(wave / 3),
    speed: base.speed + wave * 4 + rng() * 18,
    score: base.score,
    color: base.color,
    phase: rng() * Math.PI * 2,
    fireCooldown: 1 + rng() * 1.6,
    flash: 0,
  };
}

export function updateEnemies(enemies, player, bullets, dt, time) {
  for (const enemy of enemies) {
    const toPlayer = Math.atan2(player.y - enemy.y, player.x - enemy.x);
    let heading = toPlayer;
    if (enemy.type === 'weaver') heading += Math.sin(time * 4 + enemy.phase) * 0.75;
    if (enemy.type === 'gunner' && distance(enemy, player) < 230) heading += Math.PI * 0.72;

    enemy.vx += Math.cos(heading) * enemy.speed * dt * 2.2;
    enemy.vy += Math.sin(heading) * enemy.speed * dt * 2.2;
    enemy.vx *= Math.pow(0.9, dt * 60);
    enemy.vy *= Math.pow(0.9, dt * 60);
    enemy.x = clamp(enemy.x + enemy.vx * dt, ARENA.wall + enemy.radius, ARENA.width - ARENA.wall - enemy.radius);
    enemy.y = clamp(enemy.y + enemy.vy * dt, ARENA.wall + enemy.radius, ARENA.height - ARENA.wall - enemy.radius);
    enemy.flash = Math.max(0, enemy.flash - dt);

    if (enemy.type === 'gunner') {
      enemy.fireCooldown -= dt;
      if (enemy.fireCooldown <= 0 && distance(enemy, player) < 420) {
        enemy.fireCooldown = 1.7;
        bullets.push({
          x: enemy.x,
          y: enemy.y,
          vx: Math.cos(toPlayer) * 270,
          vy: Math.sin(toPlayer) * 270,
          radius: 5,
          life: 2.2,
          from: 'enemy',
        });
      }
    }
  }
}

export function drawEnemies(ctx, enemies, time) {
  for (const enemy of enemies) {
    ctx.save();
    ctx.translate(enemy.x, enemy.y);
    ctx.rotate(time * (enemy.type === 'weaver' ? 2.4 : 1.2) + enemy.phase);
    ctx.fillStyle = enemy.flash > 0 ? '#ffffff' : enemy.color;
    ctx.strokeStyle = '#101c33';
    ctx.lineWidth = 2;
    ctx.beginPath();
    const points = enemy.type === 'splitter' ? 6 : 4;
    for (let i = 0; i < points; i++) {
      const angle = (i / points) * Math.PI * 2;
      const r = i % 2 === 0 ? enemy.radius : enemy.radius * 0.62;
      const px = Math.cos(angle) * r;
      const py = Math.sin(angle) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#0b1026';
    ctx.beginPath();
    ctx.arc(enemy.x, enemy.y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff1744';
    ctx.beginPath();
    ctx.arc(enemy.x, enemy.y, 2.4, 0, Math.PI * 2);
    ctx.fill();

    if (enemy.health < enemy.maxHealth) {
      const w = enemy.radius * 2;
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(enemy.x - w / 2, enemy.y - enemy.radius - 12, w, 5);
      ctx.fillStyle = '#69f0ae';
      ctx.fillRect(enemy.x - w / 2, enemy.y - enemy.radius - 12, w * (enemy.health / enemy.maxHealth), 5);
    }
  }
}
