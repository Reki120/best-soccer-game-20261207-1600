// Floodlight Strikers — match engine: input, ball physics, goals, states, render loop.
import { W, H, PITCH, GOAL_H, MATCH_SECONDS, clamp, dist, makeRng } from './config.js';
import { drawStadium, drawPitch } from './pitch.js';
import { makePlayers, resetPositions, integrate, drawPlayer, drawBall } from './players.js';
import { aiControl, goalMouth } from './ai.js';
import { drawScoreboard, drawStamina, drawBanner, drawMenu, drawFullTime } from './hud.js';
import { initAudio, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const scene = params.get('scene');               // menu | match | goal | fulltime (screenshot states)
const rng = makeRng(scene ? 20261208 : (Date.now() % 100000) + 7);

const S = {
  mode: 'menu', level: 2, players: makePlayers(),
  ball: { x: W / 2, y: H / 2, vx: 0, vy: 0, z: 0, vz: 0, spin: 0 },
  owner: null, active: null, score: [0, 0], shots: [0, 0], poss: [50, 50], possTime: [0, 0],
  elapsed: 0, total: MATCH_SECONDS, half: 1, stateT: 0, banner: null, excitement: 0,
  charge: 0, charging: false, kickoffTeam: 0, lastTouch: null, confetti: [], demo: !!scene,
};
const keys = new Set();
const mouse = { x: W * 0.75, y: H / 2, down: false };

resetPositions(S.players, 0);
S.active = S.players.find(p => p.team === 0 && p.role === 'FW');
placeBallAtKickoff(0);

function placeBallAtKickoff(team) {
  S.ball.x = PITCH.x + PITCH.w / 2; S.ball.y = PITCH.y + PITCH.h / 2;
  S.ball.vx = S.ball.vy = S.ball.z = S.ball.vz = 0;
  S.owner = S.players.find(p => p.team === team && p.role === 'FW');
  if (S.owner) { S.owner.x = S.ball.x + (team ? 24 : -24); S.owner.y = S.ball.y; }
  S.lastTouch = team;
}
function startMatch() {
  S.score = [0, 0]; S.shots = [0, 0]; S.possTime = [0, 0]; S.elapsed = 0; S.half = 1;
  S.kickoffTeam = 0; resetPositions(S.players, 0); placeBallAtKickoff(0);
  S.mode = 'play'; S.banner = { text: 'KICK OFF', sub: 'Ember v Tide', t: 1.6 };
  sfx.whistle(1);
}

// ---- kicking ---------------------------------------------------------------
function kick(p, tx, ty, power, lift) {
  const dx = tx - S.ball.x, dy = ty - S.ball.y, d = Math.max(1, Math.hypot(dx, dy));
  S.ball.vx = dx / d * power; S.ball.vy = dy / d * power;
  S.ball.vz = lift; S.ball.z = Math.max(S.ball.z, lift ? 2 : 0);
  S.owner = null; S.lastTouch = p.team; p.kickCd = 0.45;
  p.face = Math.atan2(dy, dx);
  if (power > 560) S.shots[p.team]++;
  sfx.kick(power);
}
function tackle(p, victim) {
  if (dist(p, victim) > 34) return;
  S.owner = p; S.lastTouch = p.team; p.kickCd = 0.5;
  victim.stun = 0.55; sfx.tackle();
  if (p.team === 0) setActive(p);
}
function saveBall(gk) {
  S.ball.vx = (gk.team === 0 ? 1 : -1) * (300 + rng() * 200);
  S.ball.vy = (S.ball.y < PITCH.y + PITCH.h / 2 ? -1 : 1) * (180 + rng() * 160);
  S.ball.vz = 70; S.lastTouch = gk.team; sfx.save();
}
const aiCtx = { get ball() { return S.ball; }, get owner() { return S.owner; },
  players: S.players, rng, get level() { return S.level; }, kick, tackle, saveBall };

// ---- human control ----------------------------------------------------------
function setActive(p) { if (p && p.team === 0 && p.role !== 'GK') S.active = p; }
function nearestMateToBall() {
  return S.players.filter(p => p.team === 0 && p.role !== 'GK')
    .sort((a, b) => dist(a, S.ball) - dist(b, S.ball))[0];
}
function humanControl(dt) {
  const p = S.active;
  if (!p || S.demo) return;
  let dx = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
  let dy = (keys.has('s') || keys.has('arrowdown') ? 1 : 0) - (keys.has('w') || keys.has('arrowup') ? 1 : 0);
  const d = Math.hypot(dx, dy) || 1;
  const sprint = keys.has('shift');
  const speed = 268 * (sprint && p.stamina > 0.05 ? 1.48 : 1) * (0.74 + 0.26 * p.stamina);
  p.vx = dx / d * speed * (dx || dy ? 1 : 0);
  p.vy = dy / d * speed * (dx || dy ? 1 : 0);
  if (sprint && (dx || dy)) p.stamina = clamp(p.stamina - dt * 0.17, 0, 1);
  if (dx || dy) p.face = Math.atan2(dy, dx);
}
function humanPass(through) {
  const p = S.active;
  if (!p || S.owner !== p || p.kickCd > 0) return;
  const mates = S.players.filter(q => q.team === 0 && q !== p && q.role !== 'GK');
  const aim = Math.atan2(mouse.y - p.y, mouse.x - p.x);
  const best = mates.map(m => ({ m, score: Math.abs(angDiff(Math.atan2(m.y - p.y, m.x - p.x), aim)) * 2 - (m.x - p.x) / 900 }))
    .sort((a, b) => a.score - b.score)[0].m;
  const lead = through ? 0.85 : 0.3;
  kick(p, best.x + best.vx * lead + (through ? 90 : 0), best.y + best.vy * lead, through ? 540 : 450, 0);
  setActive(best);
}
function humanShoot() {
  const p = S.active;
  if (!p || S.owner !== p || p.kickCd > 0) return;
  const power = 560 + S.charge * 520;
  kick(p, mouse.x, mouse.y, power, 40 + S.charge * 190);
}
const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

// ---- simulation -------------------------------------------------------------
function step(dt) {
  S.excitement = Math.max(0, S.excitement - dt * 0.25);
  if (S.banner) { S.banner.t -= dt; if (S.banner.t <= 0) S.banner = null; }
  for (const c of S.confetti) { c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 260 * dt; c.rot += dt * 6; }
  S.confetti = S.confetti.filter(c => c.y < H + 20);
  if (S.mode !== 'play' && S.mode !== 'goal') return;

  if (S.mode === 'play') {
    S.elapsed += dt;
    if (S.half === 1 && S.elapsed >= S.total / 2) {
      S.half = 2; S.kickoffTeam = 1 - S.kickoffTeam;
      resetPositions(S.players, S.kickoffTeam); placeBallAtKickoff(S.kickoffTeam);
      S.banner = { text: 'SECOND HALF', sub: 'Teams switch ends in spirit', t: 1.8 }; sfx.whistle(1);
    }
    if (S.elapsed >= S.total) { S.mode = 'fulltime'; sfx.whistle(3); return; }
    if (S.owner) S.possTime[S.owner.team] += dt;
    const pt = S.possTime[0] + S.possTime[1] || 1;
    S.poss = [S.possTime[0] / pt * 100, S.possTime[1] / pt * 100];
  }

  // who is human, who is AI
  if (!S.demo && S.owner && S.owner.team === 0) setActive(S.owner);
  if (!S.demo && (!S.active || S.active.stun > 0)) setActive(nearestMateToBall());
  humanControl(dt);
  for (const p of S.players) {
    if (!S.demo && p === S.active) continue;
    if (S.mode === 'goal') { // celebration: scorers jump, others trudge back
      const celebrating = p.team === S.lastScorer;
      p.vx = Math.cos(p.runPhase) * (celebrating ? 60 : 14);
      p.vy = celebrating ? -Math.abs(Math.sin(performance.now() / 160 + p.num)) * 90 : 10;
      continue;
    }
    aiControl(p, aiCtx, dt);
  }
  for (const p of S.players) integrate(p, dt);
  separatePlayers();
  updateBall(dt);
}

function separatePlayers() {
  for (let i = 0; i < S.players.length; i++) for (let j = i + 1; j < S.players.length; j++) {
    const a = S.players[i], b = S.players[j];
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
    if (d > 0 && d < 24) { const push = (24 - d) / 2; a.x -= dx / d * push; a.y -= dy / d * push; b.x += dx / d * push; b.y += dy / d * push; }
  }
}

function updateBall(dt) {
  const b = S.ball;
  if (S.owner) {
    const o = S.owner;
    const tx = o.x + Math.cos(o.face) * 17, ty = o.y + Math.sin(o.face) * 17;
    b.x += (tx - b.x) * Math.min(1, dt * 14); b.y += (ty - b.y) * Math.min(1, dt * 14);
    b.z = 0; b.spin += dt * Math.hypot(o.vx, o.vy) * 0.04;
    return;
  }
  b.x += b.vx * dt; b.y += b.vy * dt;
  b.z += b.vz * dt; b.vz -= 620 * dt;
  if (b.z <= 0) { b.z = 0; b.vz = Math.abs(b.vz) > 90 ? -b.vz * 0.42 : 0; }
  const drag = Math.exp(-dt * (b.z > 2 ? 0.22 : 0.85));
  b.vx *= drag; b.vy *= drag; b.spin += dt * Math.hypot(b.vx, b.vy) * 0.03;

  const cy = PITCH.y + PITCH.h / 2, inMouth = Math.abs(b.y - cy) < GOAL_H / 2 && b.z < 46;
  if (b.x < PITCH.x - 6 && inMouth) return goal(1);
  if (b.x > PITCH.x + PITCH.w + 6 && inMouth) return goal(0);
  // posts and bounds: bounce, or reset as a throw-in / goal kick to keep play flowing
  if (Math.abs(b.x - PITCH.x) < 8 && Math.abs(Math.abs(b.y - cy) - GOAL_H / 2) < 9 && b.z < 50) { b.vx = Math.abs(b.vx) * 0.72; sfx.post(); }
  if (Math.abs(b.x - (PITCH.x + PITCH.w)) < 8 && Math.abs(Math.abs(b.y - cy) - GOAL_H / 2) < 9 && b.z < 50) { b.vx = -Math.abs(b.vx) * 0.72; sfx.post(); }
  if (b.y < PITCH.y + 6) { b.y = PITCH.y + 6; b.vy = Math.abs(b.vy) * 0.62; }
  if (b.y > PITCH.y + PITCH.h - 6) { b.y = PITCH.y + PITCH.h - 6; b.vy = -Math.abs(b.vy) * 0.62; }
  if (b.x < PITCH.x - 30 || b.x > PITCH.x + PITCH.w + 30) {  // behind: keeper restarts
    const gk = S.players.find(p => p.role === 'GK' && p.team === (b.x < PITCH.x ? 0 : 1));
    S.owner = gk; gk.think = 0.7; b.vx = b.vy = 0; b.z = 0;
    return;
  }
  // pickups and interceptions
  if (b.z < 30) for (const p of S.players) {
    if (p.kickCd > 0 || p.stun > 0) continue;
    const speed = Math.hypot(b.vx, b.vy);
    if (dist(p, b) < (p.role === 'GK' ? 30 : 21)) {
      if (speed > 620 && p.role !== 'GK') { b.vx *= -0.25; b.vy += (rng() - 0.5) * 260; p.stun = 0.4; return; }
      S.owner = p; S.lastTouch = p.team; b.vx = b.vy = 0;
      if (p.team === 0) setActive(p);
      if (p.role === 'GK') { p.think = 0.8; sfx.save(); }
      return;
    }
  }
}

function goal(team) {
  S.score[team]++; S.lastScorer = team; S.mode = 'goal'; S.stateT = 3.4;
  S.excitement = 1; sfx.goal(); sfx.whistle(1);
  S.banner = { text: 'GOAL!', sub: team === 0 ? 'EMBER SCORE' : 'TIDE SCORE', t: 3.2, color: team === 0 ? '#ff7a5c' : '#6db3ff' };
  for (let i = 0; i < 130; i++) S.confetti.push({
    x: W / 2 + (rng() - 0.5) * 700, y: 120 + rng() * 80,
    vx: (rng() - 0.5) * 220, vy: -40 - rng() * 160, rot: rng() * 6,
    color: ['#ffd23f', '#e63b2e', '#2470e0', '#5ee06e', '#ffffff'][i % 5],
  });
}

// ---- render -----------------------------------------------------------------
function render(t) {
  drawStadium(ctx, t, S.excitement);
  drawPitch(ctx);
  const sorted = [...S.players].sort((a, b) => a.y - b.y);
  for (const p of sorted) drawPlayer(ctx, p, !S.demo && p === S.active && S.mode === 'play', S.owner === p, t);
  drawBall(ctx, S.ball, t);
  for (const c of S.confetti) {
    ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.rot);
    ctx.fillStyle = c.color; ctx.fillRect(-5, -2.5, 10, 5); ctx.restore();
  }
  if (S.charging && S.owner === S.active) {  // shot power arc around the carrier
    ctx.strokeStyle = S.charge > 0.8 ? '#ff5340' : '#ffd23f'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(S.active.x, S.active.y - 6, 30, -Math.PI / 2, -Math.PI / 2 + S.charge * Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,210,63,.65)'; ctx.lineWidth = 2; ctx.setLineDash([6, 7]);
    ctx.beginPath(); ctx.moveTo(S.ball.x, S.ball.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke(); ctx.setLineDash([]);
  }
  if (S.mode !== 'menu') drawScoreboard(ctx, S);
  if (!S.demo && S.mode === 'play' && S.active) drawStamina(ctx, S.active);
  if (S.banner && S.mode !== 'menu') drawBanner(ctx, S.banner.text, S.banner.sub, S.banner.color);
  if (S.mode === 'menu') drawMenu(ctx, S.level, t);
  if (S.mode === 'fulltime') drawFullTime(ctx, S);
  if (S.mode === 'pause') drawBanner(ctx, 'PAUSED', 'Press P to resume', '#ffffff');
}

// ---- input ------------------------------------------------------------------
addEventListener('keydown', e => {
  initAudio();
  const k = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  keys.add(k === ' ' ? 'space' : k);
  if (k === '1' || k === '2' || k === '3') S.level = Number(k);
  if (k === 'enter' && (S.mode === 'menu' || S.mode === 'fulltime')) startMatch();
  if (k === 'r' && S.mode !== 'menu') startMatch();
  if (k === 'p' && (S.mode === 'play' || S.mode === 'pause')) S.mode = S.mode === 'play' ? 'pause' : 'play';
  if (S.mode !== 'play' || S.demo) return;
  if (k === 'j') { if (S.owner === S.active) humanPass(false); else if (S.active) tackle(S.active, S.owner); }
  if (k === 'l') humanPass(true);
  if (k === 'k' && !S.charging) { S.charging = true; S.charge = 0; }
  if (k === ' ') setActive(nearestMateToBall());
});
addEventListener('keyup', e => {
  const k = e.key.toLowerCase();
  keys.delete(k === ' ' ? 'space' : k);
  if (k === 'k' && S.charging) { humanShoot(); S.charging = false; S.charge = 0; }
});
canvas.addEventListener('mousemove', e => {
  const r = canvas.getBoundingClientRect();
  mouse.x = (e.clientX - r.left) / r.width * W;
  mouse.y = (e.clientY - r.top) / r.height * H;
});
canvas.addEventListener('mousedown', e => {
  initAudio();
  if (S.mode === 'menu' || S.mode === 'fulltime') { startMatch(); return; }
  if (e.button === 0 && S.mode === 'play') { S.charging = true; S.charge = 0; }
  if (e.button === 2 && S.mode === 'play') humanPass(false);
});
addEventListener('mouseup', e => {
  if (e.button === 0 && S.charging) { humanShoot(); S.charging = false; S.charge = 0; }
});
canvas.addEventListener('contextmenu', e => e.preventDefault());

// ---- screenshot scenes: deterministic staged states of the real game --------
function stageScene() {
  if (!scene) return;
  S.level = 2;
  if (scene === 'menu') { S.mode = 'menu'; resetPositions(S.players, 0); placeBallAtKickoff(0); return; }
  startMatch(); S.banner = null;
  if (scene === 'match') {
    S.score = [1, 1]; S.elapsed = S.total * 0.68; S.half = 2; S.shots = [6, 5];
    // Ember breaking forward: carrier wide right, support flooding the box
    const spot = [[0.06, .5], [.34, .2], [.3, .52], [.34, .82], [.58, .3], [.66, .62], [.8, .44],
                  [.94, .5], [.72, .22], [.68, .5], [.72, .8], [.52, .38], [.55, .66], [.42, .5]];
    S.players.forEach((p, i) => { p.x = PITCH.x + spot[i][0] * PITCH.w; p.y = PITCH.y + spot[i][1] * PITCH.h; p.face = p.team ? Math.PI : 0; });
    S.owner = S.players[6]; S.active = S.players[6];
    S.ball.x = S.owner.x + 20; S.ball.y = S.owner.y + 4;
    S.excitement = 0.35;
  }
  if (scene === 'goal') {
    S.score = [2, 1]; S.elapsed = S.total * 0.81; S.half = 2; S.shots = [8, 6];
    resetPositions(S.players, 1);
    S.players.filter(p => p.team === 0).forEach((p, i) => { p.x += 130 + i * 26; p.y += (i % 3 - 1) * 46; });
    S.ball.x = PITCH.x + PITCH.w + 16; S.ball.y = PITCH.y + PITCH.h / 2 - 18; S.ball.z = 12;
    goal(0); S.score = [2, 1];   // banner + confetti, score already staged
  }
  if (scene === 'fulltime') {
    S.score = [3, 2]; S.shots = [11, 9]; S.poss = [56, 44]; S.elapsed = S.total; S.half = 2; S.mode = 'fulltime';
    resetPositions(S.players, 0); placeBallAtKickoff(0);
  }
}
stageScene();

// ---- loop -------------------------------------------------------------------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000); last = now;
  if (S.charging) S.charge = clamp(S.charge + dt * 1.5, 0, 1);
  if (S.mode === 'goal') {
    S.stateT -= dt;
    if (S.stateT <= 0 && !scene) {
      S.kickoffTeam = 1 - S.lastScorer;
      resetPositions(S.players, S.kickoffTeam); placeBallAtKickoff(S.kickoffTeam);
      S.mode = 'play'; sfx.whistle(1);
    }
  }
  if (S.mode === 'play' || S.mode === 'goal') step(dt);
  else { S.excitement = Math.max(0, S.excitement - dt * 0.25); }
  render(now / 1000);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
