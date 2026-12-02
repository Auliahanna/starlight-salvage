// Player: the salvage ship, its movement, dash, weapons and drawing.

import { ARENA, clamp } from './world.js';

export function makePlayer() {
  return {
    x: ARENA.width / 2,
    y: ARENA.height / 2 + 120,
    vx: 0,
    vy: 0,
    radius: 16,
    angle: -Math.PI / 2,
    health: 100,
    maxHealth: 100,
    lives: 3,
    fireCooldown: 0,
    dashCooldown: 0,
    dashTime: 0,
    invulnerable: 0,
    rapidTime: 0,
    shieldTime: 0,
    thrust: 0,
  };
}

export function updatePlayer(player, input, dt) {
  const accel = 1500;
  const maxSpeed = player.dashTime > 0 ? 620 : 330;
  let ax = 0;
  let ay = 0;
  if (input.left) ax -= accel;
  if (input.right) ax += accel;
  if (input.up) ay -= accel;
  if (input.down) ay += accel;

  player.thrust = ax !== 0 || ay !== 0 ? 1 : Math.max(0, player.thrust - dt * 4);

  if (input.dash && player.dashCooldown <= 0 && (ax !== 0 || ay !== 0)) {
    player.dashTime = 0.16;
    player.dashCooldown = 1.1;
    player.invulnerable = Math.max(player.invulnerable, 0.2);
  }

  player.vx += ax * dt;
  player.vy += ay * dt;
  const drag = player.dashTime > 0 ? 0.92 : 0.86;
  player.vx *= Math.pow(drag, dt * 60);
  player.vy *= Math.pow(drag, dt * 60);

  const speed = Math.hypot(player.vx, player.vy);
  if (speed > maxSpeed) {
    player.vx = (player.vx / speed) * maxSpeed;
    player.vy = (player.vy / speed) * maxSpeed;
  }

  player.x = clamp(player.x + player.vx * dt, ARENA.wall + player.radius, ARENA.width - ARENA.wall - player.radius);
  player.y = clamp(player.y + player.vy * dt, ARENA.wall + player.radius, ARENA.height - ARENA.wall - player.radius);
  player.angle = Math.atan2(input.mouseY - player.y, input.mouseX - player.x);

  player.fireCooldown = Math.max(0, player.fireCooldown - dt);
  player.dashCooldown = Math.max(0, player.dashCooldown - dt);
  player.dashTime = Math.max(0, player.dashTime - dt);
  player.invulnerable = Math.max(0, player.invulnerable - dt);
  player.rapidTime = Math.max(0, player.rapidTime - dt);
  player.shieldTime = Math.max(0, player.shieldTime - dt);
}

export function playerShoot(player, bullets) {
  const interval = player.rapidTime > 0 ? 0.09 : 0.19;
  if (player.fireCooldown > 0) return;
  player.fireCooldown = interval;
  const spread = player.rapidTime > 0 ? [-0.06, 0.06] : [0];
  for (const offset of spread) {
    const angle = player.angle + offset;
    bullets.push({
      x: player.x + Math.cos(angle) * 20,
      y: player.y + Math.sin(angle) * 20,
      vx: Math.cos(angle) * 640 + player.vx * 0.25,
      vy: Math.sin(angle) * 640 + player.vy * 0.25,
      radius: 4,
      life: 0.9,
      from: 'player',
    });
  }
}

export function hurtPlayer(player, amount) {
  if (player.invulnerable > 0 || player.shieldTime > 0) return false;
  player.health -= amount;
  player.invulnerable = 0.7;
  if (player.health <= 0) {
    player.lives -= 1;
    player.health = player.maxHealth;
    player.x = ARENA.width / 2;
    player.y = ARENA.height / 2 + 120;
    player.vx = 0;
    player.vy = 0;
    player.invulnerable = 2;
    return true;
  }
  return false;
}

export function drawPlayer(ctx, player, time) {
  ctx.save();
  ctx.translate(player.x, player.y);

  if (player.thrust > 0) {
    const flame = 16 + Math.sin(time * 32) * 5;
    ctx.fillStyle = 'rgba(255, 150, 60, 0.85)';
    ctx.beginPath();
    ctx.moveTo(-14, 7);
    ctx.lineTo(-14 - flame, 0);
    ctx.lineTo(-14, -7);
    ctx.closePath();
    ctx.fill();
  }

  ctx.rotate(player.angle);
  if (player.invulnerable > 0 && Math.floor(time * 14) % 2 === 0) ctx.globalAlpha = 0.45;

  ctx.fillStyle = '#ffe66d';
  ctx.strokeStyle = '#fff7c2';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(22, 0);
  ctx.lineTo(-12, 13);
  ctx.lineTo(-18, 5);
  ctx.lineTo(-18, -5);
  ctx.lineTo(-12, -13);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#3fd2ff';
  ctx.beginPath();
  ctx.arc(5, 0, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0b2a4a';
  ctx.beginPath();
  ctx.arc(7, 0, 3, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ff5d8f';
  ctx.fillRect(-16, 10, 12, 5);
  ctx.fillRect(-16, -15, 12, 5);
  ctx.restore();

  if (player.shieldTime > 0) {
    ctx.strokeStyle = 'rgba(120, 240, 255, 0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(player.x, player.y, 30 + Math.sin(time * 6) * 2, 0, Math.PI * 2);
    ctx.stroke();
  }
}
