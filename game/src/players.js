// Players and ball: entities, movement, stamina, drawing with kits and shadows.
import { PITCH, TEAMS, FORMATION, clamp } from './config.js';

export function makePlayers() {
  const players = [];
  for (let team = 0; team < 2; team++)
    FORMATION.forEach((f, i) => players.push({
      team, role: f.role, num: f.num, home: f, x: 0, y: 0, vx: 0, vy: 0,
      face: team ? Math.PI : 0, stamina: 1, kickCd: 0, stun: 0, skin: TEAMS[team].skin[i % 4],
      runPhase: i * 1.3, dive: 0,
    }));
  return players;
}

export function resetPositions(players, kickoffTeam) {
  for (const p of players) {
    const fx = p.team === 0 ? p.home.x : 1 - p.home.x;
    p.x = PITCH.x + fx * PITCH.w;
    p.y = PITCH.y + p.home.y * PITCH.h;
    p.vx = p.vy = 0; p.stun = 0; p.dive = 0;
    if (p.role === 'FW' && p.team === kickoffTeam) { p.x = PITCH.x + PITCH.w / 2 + (p.team ? 26 : -26); p.y = PITCH.y + PITCH.h / 2; }
  }
}

export function moveToward(p, tx, ty, speed, dt, sprint) {
  const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy);
  if (d < 4) { p.vx *= 0.8; p.vy *= 0.8; return; }
  const sp = speed * (sprint && p.stamina > 0.05 ? 1.45 : 1) * (0.72 + 0.28 * p.stamina);
  p.vx = dx / d * Math.min(sp, d / Math.max(dt, 0.001));
  p.vy = dy / d * Math.min(sp, d / Math.max(dt, 0.001));
  if (sprint) p.stamina = clamp(p.stamina - dt * 0.16, 0, 1);
}

export function integrate(p, dt) {
  if (p.stun > 0) { p.stun -= dt; p.vx *= 0.85; p.vy *= 0.85; }
  p.x += p.vx * dt; p.y += p.vy * dt;
  p.x = clamp(p.x, PITCH.x - 26, PITCH.x + PITCH.w + 26);
  p.y = clamp(p.y, PITCH.y - 8, PITCH.y + PITCH.h + 8);
  const sp = Math.hypot(p.vx, p.vy);
  if (sp > 12) { p.face = Math.atan2(p.vy, p.vx); p.runPhase += dt * sp * 0.055; }
  p.stamina = clamp(p.stamina + dt * 0.045, 0, 1);
  p.kickCd = Math.max(0, p.kickCd - dt);
  p.dive = Math.max(0, p.dive - dt * 2.2);
}

export function drawPlayer(ctx, p, isActive, hasBall, t) {
  const kit = TEAMS[p.team];
  const bob = Math.abs(Math.sin(p.runPhase)) * 2.2;
  // shadow
  ctx.fillStyle = 'rgba(0,30,8,.35)';
  ctx.beginPath(); ctx.ellipse(p.x + 3, p.y + 13, 13, 5, 0, 0, Math.PI * 2); ctx.fill();
  if (isActive) {
    ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(p.x, p.y + 12, 17 + Math.sin(t * 6) * 2, 7, 0, 0, Math.PI * 2); ctx.stroke();
  }
  const lean = clamp(Math.hypot(p.vx, p.vy) / 900, 0, 0.22);
  ctx.save(); ctx.translate(p.x, p.y - bob); ctx.rotate(Math.cos(p.face) * lean * 0.4);
  // legs
  const swing = Math.sin(p.runPhase) * 7;
  ctx.strokeStyle = kit.socks; ctx.lineWidth = 5; ctx.lineCap = 'round';
  line(ctx, -3, 6, -3 + swing * 0.6, 14); line(ctx, 3, 6, 3 - swing * 0.6, 14);
  // shorts + shirt (striped)
  ctx.fillStyle = kit.shorts; ctx.beginPath(); ctx.roundRect(-8, 0, 16, 9, 3); ctx.fill();
  ctx.fillStyle = kit.shirt; ctx.beginPath(); ctx.roundRect(-10, -14, 20, 16, 6); ctx.fill();
  ctx.fillStyle = kit.shirt2; ctx.fillRect(-10, -8, 20, 4);
  // arms
  ctx.strokeStyle = p.skin; ctx.lineWidth = 4.5;
  const reach = p.dive > 0 ? 16 : 8;
  line(ctx, -9, -10, -13, -2 + swing * 0.4); line(ctx, 9, -10, 9 + reach * 0.7, -4 - p.dive * 8);
  // head + hair
  ctx.fillStyle = p.skin; ctx.beginPath(); ctx.arc(0, -20, 6.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = p.num % 3 ? '#241a12' : '#5a3a1a';
  ctx.beginPath(); ctx.arc(0, -22, 6.5, Math.PI, Math.PI * 2); ctx.fill();
  // number
  ctx.fillStyle = '#fff'; ctx.font = '800 10px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(String(p.num), 0, -3);
  ctx.restore();
  if (hasBall) { ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(p.x, p.y - 34 - bob, 3, 0, Math.PI * 2); ctx.fill(); }
}
function line(ctx, x1, y1, x2, y2) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }

export function drawBall(ctx, ball, t) {
  ctx.fillStyle = 'rgba(0,30,8,.4)';
  ctx.beginPath(); ctx.ellipse(ball.x + 3, ball.y + 8 + ball.z * 0.3, 9 - ball.z * 0.05, 3.6, 0, 0, Math.PI * 2); ctx.fill();
  const y = ball.y - ball.z;
  const g = ctx.createRadialGradient(ball.x - 3, y - 3, 1, ball.x, y, 10);
  g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#c9d2dc');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(ball.x, y, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1c2733';
  for (let i = 0; i < 5; i++) {
    const a = ball.spin + i * Math.PI * 2 / 5;
    ctx.beginPath(); ctx.arc(ball.x + Math.cos(a) * 5.4, y + Math.sin(a) * 5.4, 2.4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.beginPath(); ctx.arc(ball.x, y, 2.8, 0, Math.PI * 2); ctx.fill();
}
