// Stadium and pitch rendering: mown stripes, markings, goals, crowd, floodlights.
import { W, H, PITCH, GOAL_H, GOAL_D, clamp } from './config.js';

export function drawStadium(ctx, t, excitement) {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#0a1a33'); sky.addColorStop(0.55, '#0d2a1c'); sky.addColorStop(1, '#08170f');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  drawCrowd(ctx, t, excitement);
  drawFloodlight(ctx, 70, 26); drawFloodlight(ctx, W - 70, 26);
  // apron around the pitch
  ctx.fillStyle = '#1d6b38';
  ctx.beginPath(); ctx.roundRect(PITCH.x - 46, PITCH.y - 40, PITCH.w + 92, PITCH.h + 80, 18); ctx.fill();
}

function drawCrowd(ctx, t, excitement) {
  // three stands of bobbing dots; excitement makes them jump higher
  const jump = 1 + excitement * 5;
  for (let row = 0; row < 4; row++) {
    for (let i = 0; i < 160; i++) {
      const x = 8 + i * 8 + ((row * 37) % 5);
      const y = 6 + row * 11 + Math.abs(Math.sin(t * 3 + i * 1.7 + row)) * jump;
      ctx.fillStyle = ['#d8b26a', '#9fb7d8', '#c96a5a', '#7fae8a', '#e8e2d4'][(i * 7 + row * 3) % 5];
      ctx.fillRect(x, y, 4, 5);
    }
  }
  ctx.fillStyle = 'rgba(6,14,24,.55)'; ctx.fillRect(0, 50, W, 4);
  // ad boards
  const boards = ['FLOODLIGHT STRIKERS', 'EMBER v TIDE', 'SEVEN-A-SIDE', 'NO REF, NO MERCY'];
  ctx.font = '700 15px system-ui, sans-serif'; ctx.textAlign = 'center';
  boards.forEach((b, i) => {
    const x = 70 + i * 300;
    ctx.fillStyle = i % 2 ? '#123a6e' : '#7e1d12';
    ctx.beginPath(); ctx.roundRect(x, 56, 270, 24, 4); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillText(b, x + 135, 73);
  });
}

function drawFloodlight(ctx, x, y) {
  const g = ctx.createRadialGradient(x, y, 4, x, y, 330);
  g.addColorStop(0, 'rgba(255,250,210,.5)'); g.addColorStop(1, 'rgba(255,250,210,0)');
  ctx.fillStyle = g; ctx.fillRect(x - 330, y - 40, 660, 420);
  ctx.fillStyle = '#2b3542'; ctx.fillRect(x - 3, y, 6, 46);
  ctx.fillStyle = '#f7f3d8';
  for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) ctx.fillRect(x - 22 + c * 12, y - 8 + r * 10, 9, 7);
}

export function drawPitch(ctx) {
  const { x, y, w, h } = PITCH;
  const stripes = 14;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 ? '#2e9e4f' : '#35b35a';
    ctx.fillRect(x + (w / stripes) * i, y, w / stripes + 1, h);
  }
  // worn centre and subtle vignette
  const vg = ctx.createRadialGradient(W / 2, H / 2, 220, W / 2, H / 2, 780);
  vg.addColorStop(0, 'rgba(255,255,220,.07)'); vg.addColorStop(1, 'rgba(0,40,10,.28)');
  ctx.fillStyle = vg; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(255,255,255,.92)'; ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
  line(ctx, x + w / 2, y, x + w / 2, y + h);
  circle(ctx, x + w / 2, y + h / 2, 78);
  dot(ctx, x + w / 2, y + h / 2, 4);
  for (const s of [0, 1]) {
    const gx = s ? x + w : x, dir = s ? -1 : 1;
    ctx.strokeRect(s ? gx - 150 : gx, y + h / 2 - 150, 150, 300);          // penalty box
    ctx.strokeRect(s ? gx - 58 : gx, y + h / 2 - 74, 58, 148);            // six-yard box
    dot(ctx, gx + dir * 104, y + h / 2, 3.5);                              // penalty spot
    ctx.beginPath();                                                       // penalty arc
    ctx.arc(gx + dir * 104, y + h / 2, 62, s ? Math.PI * 0.62 : -Math.PI * 0.38, s ? Math.PI * 1.38 : Math.PI * 0.38);
    ctx.stroke();
    cornerArc(ctx, gx, y, dir, 1); cornerArc(ctx, gx, y + h, dir, -1);
    drawGoal(ctx, gx, y + h / 2, dir);
  }
}
function line(ctx, x1, y1, x2, y2) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
function circle(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke(); }
function dot(ctx, x, y, r) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
function cornerArc(ctx, x, y, dir, dy) {
  ctx.beginPath(); ctx.arc(x, y, 14, dir > 0 ? (dy > 0 ? 0 : -Math.PI / 2) : (dy > 0 ? Math.PI / 2 : Math.PI),
    dir > 0 ? (dy > 0 ? Math.PI / 2 : 0) : (dy > 0 ? Math.PI : Math.PI * 1.5), dir * dy < 0); ctx.stroke();
}
function drawGoal(ctx, gx, cy, dir) {
  const top = cy - GOAL_H / 2;
  ctx.fillStyle = 'rgba(240,248,255,.20)';
  ctx.fillRect(dir > 0 ? gx - GOAL_D : gx, top, GOAL_D, GOAL_H);
  ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 1;
  for (let i = 1; i < 4; i++) line(ctx, gx - dir * GOAL_D * i / 4, top, gx - dir * GOAL_D * i / 4, top + GOAL_H);
  for (let i = 1; i < 7; i++) line(ctx, gx - dir * GOAL_D, top + GOAL_H * i / 7, gx, top + GOAL_H * i / 7);
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(gx - dir * GOAL_D, top + GOAL_H); ctx.lineTo(gx - dir * GOAL_D, top);
  ctx.lineTo(gx, top); ctx.lineTo(gx, top + GOAL_H); ctx.stroke();
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath(); ctx.arc(gx, top, 5, 0, Math.PI * 2); ctx.arc(gx, top + GOAL_H, 5, 0, Math.PI * 2); ctx.fill();
}
export const pitchClamp = (p, m = 14) => {
  p.x = clamp(p.x, PITCH.x + m, PITCH.x + PITCH.w - m);
  p.y = clamp(p.y, PITCH.y + m, PITCH.y + PITCH.h - m);
};
