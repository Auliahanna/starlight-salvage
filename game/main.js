// Main: game state, input, collisions, pickups, particles and screenshot staging.

import { ARENA, distance, drawWorld, makeWorld } from './world.js';
import { drawPlayer, hurtPlayer, makePlayer, playerShoot, updatePlayer } from './player.js';
import { drawEnemies, makeEnemy, spawnWave, updateEnemies } from './enemies.js';
import { drawHud } from './hud.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const seed = Number.parseInt(params.get('seed') || '7', 10) || 7;
const shot = params.get('shot');

const input = {
  left: false, right: false, up: false, down: false,
  dash: false, fire: false, mouseX: ARENA.width / 2, mouseY: 120,
};

const state = {
  mode: 'title',
  time: 0,
  score: 0,
  salvage: 0,
  wave: 1,
  bannerText: '',
  bannerTime: 0,
  world: makeWorld(seed),
  player: makePlayer(),
  enemies: [],
  bullets: [],
  pickups: [],
  particles: [],
  floaters: [],
};

function resetGame() {
  state.mode = 'playing';
  state.time = 0;
  state.score = 0;
  state.salvage = 0;
  state.wave = 1;
  state.world = makeWorld(seed);
  state.player = makePlayer();
  state.bullets = [];
  state.pickups = [];
  state.particles = [];
  state.floaters = [];
  startWave(1);
}

function startWave(wave) {
  state.wave = wave;
  state.enemies = spawnWave(wave, state.world.rng);
  state.bannerText = `WAVE ${wave}`;
  state.bannerTime = 1.8;
}

function addParticles(x, y, color, count = 12) {
  for (let i = 0; i < count; i++) {
    const angle = state.world.rng() * Math.PI * 2;
    const speed = 60 + state.world.rng() * 220;
    state.particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0.45 + state.world.rng() * 0.35,
      maxLife: 0.8,
      color,
      radius: 2 + state.world.rng() * 3,
    });
  }
}

function addFloater(x, y, text, color = '#ffe66d') {
  state.floaters.push({ x, y, text, color, life: 0.9 });
}

function dropPickup(x, y) {
  const roll = state.world.rng();
  let type = 'salvage';
  if (roll > 0.9) type = 'magnet';
  else if (roll > 0.8) type = 'repair';
  else if (roll > 0.68) type = 'rapid';
  else if (roll > 0.56) type = 'shield';
  state.pickups.push({ x, y, type, radius: 11, life: 9, phase: state.world.rng() * Math.PI * 2 });
}

function update(dt) {
  state.time += dt;
  state.world.time = state.time;
  state.bannerTime = Math.max(0, state.bannerTime - dt);
  if (state.mode !== 'playing') return;

  updatePlayer(state.player, input, dt);
  if (input.fire) playerShoot(state.player, state.bullets);
  updateEnemies(state.enemies, state.player, state.bullets, dt, state.time);
  updateBullets(dt);
  updatePickups(dt);
  updateParticles(dt);

  for (const enemy of state.enemies) {
    if (distance(enemy, state.player) < enemy.radius + state.player.radius) {
      const died = hurtPlayer(state.player, 18);
      addParticles(state.player.x, state.player.y, '#ff5d8f', 16);
      enemy.health = 0;
      if (died) addFloater(state.player.x, state.player.y - 30, 'SHIP LOST', '#ff5d8f');
    }
  }
  state.enemies = state.enemies.filter((enemy) => enemy.health > 0);

  if (state.player.lives <= 0) {
    state.mode = 'gameover';
    return;
  }
  if (state.enemies.length === 0) {
    state.score += 250 + state.wave * 50;
    startWave(state.wave + 1);
  }
}

function updateBullets(dt) {
  for (const bullet of state.bullets) {
    bullet.x += bullet.vx * dt;
    bullet.y += bullet.vy * dt;
    bullet.life -= dt;
    if (bullet.from === 'player') {
      for (const enemy of state.enemies) {
        if (enemy.health > 0 && distance(bullet, enemy) < bullet.radius + enemy.radius) {
          bullet.life = 0;
          enemy.health -= 1;
          enemy.flash = 0.08;
          addParticles(enemy.x, enemy.y, enemy.color, 5);
          if (enemy.health <= 0) {
            state.score += enemy.score;
            addFloater(enemy.x, enemy.y - 18, `+${enemy.score}`);
            addParticles(enemy.x, enemy.y, enemy.color, 18);
            if (enemy.type === 'splitter') {
              state.enemies.push(makeEnemy('chaser', enemy.x - 18, enemy.y, state.wave, state.world.rng));
              state.enemies.push(makeEnemy('chaser', enemy.x + 18, enemy.y, state.wave, state.world.rng));
            }
            if (state.world.rng() > 0.45) dropPickup(enemy.x, enemy.y);
          }
          break;
        }
      }
    } else if (distance(bullet, state.player) < bullet.radius + state.player.radius) {
      bullet.life = 0;
      hurtPlayer(state.player, 10);
      addParticles(state.player.x, state.player.y, '#ff9f45', 10);
    }
  }
  state.bullets = state.bullets.filter((bullet) => bullet.life > 0 && bullet.x > 0 && bullet.x < ARENA.width && bullet.y > 0 && bullet.y < ARENA.height);
}

function updatePickups(dt) {
  state.magnetTime = Math.max(0, (state.magnetTime || 0) - dt);
  for (const pickup of state.pickups) {
    pickup.life -= dt;
    if (state.magnetTime > 0 && pickup.type === 'salvage') {
      const pull = Math.atan2(state.player.y - pickup.y, state.player.x - pickup.x);
      pickup.x += Math.cos(pull) * 260 * dt;
      pickup.y += Math.sin(pull) * 260 * dt;
    }
    if (distance(pickup, state.player) < pickup.radius + state.player.radius + 4) {
      pickup.life = 0;
      if (pickup.type === 'salvage') {
        state.salvage += 1;
        state.score += 75;
        addFloater(pickup.x, pickup.y - 16, '+SALVAGE', '#69f0ae');
      }
      if (pickup.type === 'repair') {
        state.player.health = Math.min(state.player.maxHealth, state.player.health + 30);
        addFloater(pickup.x, pickup.y - 16, '+REPAIR', '#69f0ae');
      }
      if (pickup.type === 'rapid') {
        state.player.rapidTime = 8;
        addFloater(pickup.x, pickup.y - 16, 'RAPID FIRE', '#ffe66d');
      }
      if (pickup.type === 'shield') {
        state.player.shieldTime = 6;
        addFloater(pickup.x, pickup.y - 16, 'SHIELD', '#8be9ff');
      }
      if (pickup.type === 'magnet') {
        state.magnetTime = 7;
        addFloater(pickup.x, pickup.y - 16, 'SALVAGE MAGNET', '#f48fb1');
      }
      addParticles(pickup.x, pickup.y, '#ffe66d', 10);
    }
  }
  state.pickups = state.pickups.filter((pickup) => pickup.life > 0);
}

function updateParticles(dt) {
  for (const particle of state.particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vx *= 0.96;
    particle.vy *= 0.96;
    particle.life -= dt;
  }
  state.particles = state.particles.filter((particle) => particle.life > 0);
  for (const floater of state.floaters) {
    floater.y -= 34 * dt;
    floater.life -= dt;
  }
  state.floaters = state.floaters.filter((floater) => floater.life > 0);
}

function draw() {
  drawWorld(ctx, state.world);
  drawPickups();
  drawBullets();
  drawEnemies(ctx, state.enemies, state.time);
  if (state.mode !== 'gameover') drawPlayer(ctx, state.player, state.time);
  drawParticles();
  drawHud(ctx, state);
}

function drawBullets() {
  for (const bullet of state.bullets) {
    ctx.fillStyle = bullet.from === 'player' ? '#fff59d' : '#ff9f45';
    ctx.beginPath();
    ctx.arc(bullet.x, bullet.y, bullet.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = bullet.from === 'player' ? 'rgba(255,230,109,0.55)' : 'rgba(255,95,95,0.55)';
    ctx.beginPath();
    ctx.moveTo(bullet.x - bullet.vx * 0.025, bullet.y - bullet.vy * 0.025);
    ctx.lineTo(bullet.x, bullet.y);
    ctx.stroke();
  }
}

function drawPickups() {
  const labels = { salvage: 'S', repair: '+', rapid: 'R', shield: 'O', magnet: 'M' };
  const colors = { salvage: '#69f0ae', repair: '#ff8a80', rapid: '#ffe66d', shield: '#8be9ff', magnet: '#f48fb1' };
  for (const pickup of state.pickups) {
    const bob = Math.sin(state.time * 4 + pickup.phase) * 3;
    ctx.save();
    ctx.translate(pickup.x, pickup.y + bob);
    ctx.rotate(state.time * 1.5 + pickup.phase);
    ctx.fillStyle = colors[pickup.type];
    ctx.strokeStyle = '#071022';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -13); ctx.lineTo(11, 0); ctx.lineTo(0, 13); ctx.lineTo(-11, 0);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.rotate(-state.time * 1.5 - pickup.phase);
    ctx.fillStyle = '#071022';
    ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(labels[pickup.type], 0, 1);
    ctx.restore();
  }
}

function drawParticles() {
  for (const particle of state.particles) {
    ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
    ctx.fillStyle = particle.color;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.font = 'bold 17px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  for (const floater of state.floaters) {
    ctx.globalAlpha = Math.min(1, floater.life * 1.6);
    ctx.fillStyle = floater.color;
    ctx.fillText(floater.text, floater.x, floater.y);
  }
  ctx.globalAlpha = 1;
}

function stageShot() {
  resetGame();
  state.player.x = 470;
  state.player.y = 430;
  state.player.health = 72;
  state.player.lives = 3;
  state.player.rapidTime = 5;
  state.player.shieldTime = 4;
  input.mouseX = 690;
  input.mouseY = 210;
  state.player.angle = Math.atan2(input.mouseY - state.player.y, input.mouseX - state.player.x);
  state.score = 2450;
  state.salvage = 6;
  state.pickups = [
    { x: 360, y: 360, type: 'salvage', radius: 11, life: 9, phase: 0.4 },
    { x: 590, y: 470, type: 'repair', radius: 11, life: 9, phase: 1.7 },
    { x: 660, y: 330, type: 'rapid', radius: 11, life: 9, phase: 2.9 },
    { x: 300, y: 520, type: 'magnet', radius: 11, life: 9, phase: 4.1 },
  ];
  state.bullets = [
    { x: 520, y: 392, vx: 520, vy: -330, radius: 4, life: 0.7, from: 'player' },
    { x: 560, y: 365, vx: 520, vy: -330, radius: 4, life: 0.7, from: 'player' },
    { x: 640, y: 250, vx: -180, vy: 210, radius: 5, life: 1.4, from: 'enemy' },
  ];
  addParticles(620, 280, '#ff5d8f', 18);
  addFloater(620, 252, '+250');

  if (shot === 'wave') {
    state.wave = 4;
    state.enemies = spawnWave(4, state.world.rng);
    state.bannerText = 'WAVE 4';
    state.bannerTime = 1.8;
    state.score = 5200;
  } else if (shot === 'gameover') {
    state.mode = 'gameover';
    state.wave = 5;
    state.score = 7350;
    state.salvage = 11;
    state.enemies = spawnWave(3, state.world.rng);
  } else {
    state.wave = 2;
    state.enemies = spawnWave(2, state.world.rng);
    state.bannerText = '';
    state.bannerTime = 0;
  }
  state.time = 12.5;
  state.world.time = state.time;
}

function setKey(event, pressed) {
  const key = event.key.toLowerCase();
  if (key === 'arrowleft' || key === 'a') input.left = pressed;
  if (key === 'arrowright' || key === 'd') input.right = pressed;
  if (key === 'arrowup' || key === 'w') input.up = pressed;
  if (key === 'arrowdown' || key === 's') input.down = pressed;
  if (key === 'shift') input.dash = pressed;
  if (key === ' ') input.fire = pressed;
  if (pressed && key === 'p' && state.mode === 'playing') state.mode = 'paused';
  else if (pressed && key === 'p' && state.mode === 'paused') state.mode = 'playing';
  if (pressed && (key === 'r' || (key === 'enter' && state.mode !== 'playing'))) resetGame();
  if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', ' '].includes(key)) event.preventDefault();
}

window.addEventListener('keydown', (event) => setKey(event, true));
window.addEventListener('keyup', (event) => setKey(event, false));
canvas.addEventListener('mousemove', (event) => {
  const rect = canvas.getBoundingClientRect();
  input.mouseX = ((event.clientX - rect.left) / rect.width) * ARENA.width;
  input.mouseY = ((event.clientY - rect.top) / rect.height) * ARENA.height;
});
canvas.addEventListener('mousedown', () => {
  if (state.mode === 'title' || state.mode === 'gameover') resetGame();
  input.fire = true;
});
window.addEventListener('mouseup', () => { input.fire = false; });

if (shot) stageShot();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  if (!shot) update(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
