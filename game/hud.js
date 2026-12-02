// HUD: score, health, lives, wave banner and end screens.

import { ARENA } from './world.js';

export function drawHud(ctx, state) {
  const { player } = state;
  ctx.save();
  ctx.font = 'bold 20px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';

  ctx.fillStyle = 'rgba(5, 10, 26, 0.72)';
  ctx.fillRect(24, 24, 300, 74);
  ctx.strokeStyle = 'rgba(63, 210, 255, 0.65)';
  ctx.strokeRect(24, 24, 300, 74);

  ctx.fillStyle = '#ffe66d';
  ctx.fillText(`SCORE ${state.score.toString().padStart(6, '0')}`, 36, 32);
  ctx.fillStyle = '#9fd8ff';
  ctx.font = 'bold 16px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(`WAVE ${state.wave}   SALVAGE ${state.salvage}`, 36, 58);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('HULL', 36, 78);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(84, 79, 150, 12);
  ctx.fillStyle = player.health > 35 ? '#69f0ae' : '#ff5d8f';
  ctx.fillRect(84, 79, 150 * Math.max(0, player.health / player.maxHealth), 12);

  ctx.fillStyle = '#ffe66d';
  for (let i = 0; i < player.lives; i++) {
    drawMiniShip(ctx, 252 + i * 24, 84);
  }

  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(5, 10, 26, 0.72)';
  ctx.fillRect(ARENA.width - 268, 24, 244, 52);
  ctx.strokeStyle = 'rgba(63, 210, 255, 0.65)';
  ctx.strokeRect(ARENA.width - 268, 24, 244, 52);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 16px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(`DRONES ${state.enemies.length}`, ARENA.width - 38, 32);
  ctx.fillStyle = '#9fd8ff';
  ctx.font = '14px "Trebuchet MS", Verdana, sans-serif';
  const effects = [];
  if (player.rapidTime > 0) effects.push(`RAPID ${Math.ceil(player.rapidTime)}s`);
  if (player.shieldTime > 0) effects.push(`SHIELD ${Math.ceil(player.shieldTime)}s`);
  if (player.dashCooldown <= 0) effects.push('DASH READY');
  ctx.fillText(effects.join('  ') || 'NO BOOST', ARENA.width - 38, 54);
  ctx.restore();

  if (state.bannerTime > 0) drawBanner(ctx, state.bannerText, state.bannerTime);
  if (state.mode === 'title') drawTitle(ctx, state);
  if (state.mode === 'paused') drawCenterPanel(ctx, 'PAUSED', 'Press P to resume');
  if (state.mode === 'gameover') drawGameOver(ctx, state);
}

function drawMiniShip(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.moveTo(9, 0);
  ctx.lineTo(-6, 6);
  ctx.lineTo(-9, 0);
  ctx.lineTo(-6, -6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawBanner(ctx, text, timeLeft) {
  ctx.save();
  ctx.globalAlpha = Math.min(1, timeLeft);
  ctx.textAlign = 'center';
  ctx.font = 'bold 54px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#ffe66d';
  ctx.strokeStyle = '#7a2d12';
  ctx.lineWidth = 6;
  ctx.strokeText(text, ARENA.width / 2, ARENA.height / 2 - 90);
  ctx.fillText(text, ARENA.width / 2, ARENA.height / 2 - 90);
  ctx.restore();
}

function panel(ctx, w, h) {
  const x = (ARENA.width - w) / 2;
  const y = (ARENA.height - h) / 2;
  ctx.fillStyle = 'rgba(5, 10, 26, 0.88)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#3fd2ff';
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
  return { x, y };
}

function drawTitle(ctx, state) {
  const { y } = panel(ctx, 560, 300);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe66d';
  ctx.font = 'bold 52px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('STARLIGHT', ARENA.width / 2, y + 58);
  ctx.fillText('SALVAGE', ARENA.width / 2, y + 112);
  ctx.fillStyle = '#e8f4ff';
  ctx.font = '20px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('Waves of rogue drones guard the wreck field.', ARENA.width / 2, y + 162);
  ctx.fillText('Collect salvage, grab boosts, keep your hull intact.', ARENA.width / 2, y + 190);
  ctx.fillStyle = '#69f0ae';
  ctx.font = 'bold 24px "Trebuchet MS", Verdana, sans-serif';
  if (Math.floor(state.time * 2) % 2 === 0) ctx.fillText('CLICK OR PRESS ENTER', ARENA.width / 2, y + 246);
  ctx.restore();
}

function drawCenterPanel(ctx, title, subtitle) {
  const { y } = panel(ctx, 420, 170);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe66d';
  ctx.font = 'bold 42px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(title, ARENA.width / 2, y + 62);
  ctx.fillStyle = '#e8f4ff';
  ctx.font = '19px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(subtitle, ARENA.width / 2, y + 112);
  ctx.restore();
}

function drawGameOver(ctx, state) {
  const { y } = panel(ctx, 540, 280);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff5d8f';
  ctx.font = 'bold 54px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('GAME OVER', ARENA.width / 2, y + 62);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(`FINAL SCORE ${state.score}`, ARENA.width / 2, y + 122);
  ctx.font = '20px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(`Reached wave ${state.wave} · salvage ${state.salvage}`, ARENA.width / 2, y + 158);
  ctx.fillStyle = '#69f0ae';
  ctx.font = 'bold 23px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('PRESS R OR CLICK TO RETRY', ARENA.width / 2, y + 216);
  ctx.restore();
}
