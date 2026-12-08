// Team AI: shape-shifting home positions, pressing, carrier decisions, goalkeepers.
import { PITCH, clamp, dist } from './config.js';
import { moveToward } from './players.js';

export function homeSpot(p, ball, attacking) {
  const shift = (ball.x - (PITCH.x + PITCH.w / 2)) / PITCH.w;      // -0.5..0.5
  const fx = p.team === 0 ? p.home.x : 1 - p.home.x;
  const push = attacking ? 0.10 : -0.05;
  const x = PITCH.x + clamp(fx + shift * 0.34 + (p.team === 0 ? push : -push), 0.02, 0.98) * PITCH.w;
  const y = PITCH.y + clamp(p.home.y + (ball.y - (PITCH.y + PITCH.h / 2)) / PITCH.h * 0.22, 0.06, 0.94) * PITCH.h;
  return { x, y };
}

export function goalMouth(team) {  // goal this team attacks
  return { x: team === 0 ? PITCH.x + PITCH.w : PITCH.x, y: PITCH.y + PITCH.h / 2 };
}
export function ownGoal(team) { return goalMouth(1 - team); }

// Decide what an AI-controlled player does this tick. ctx: {ball, owner, players, rng, level, kick}
export function aiControl(p, ctx, dt) {
  const { ball, owner, players, rng, level } = ctx;
  const speed = (p.role === 'GK' ? 235 : 252) * (0.9 + level * 0.09);
  if (p.role === 'GK') return goalkeeper(p, ctx, dt, speed);
  const mates = players.filter(q => q.team === p.team && q !== p);
  if (owner === p) return carrier(p, ctx, dt, speed, mates);
  const mine = owner && owner.team === p.team;
  const loose = !owner;
  // nearest two outfielders chase a loose ball or press the carrier
  const chasers = players.filter(q => q.team === p.team && q.role !== 'GK')
    .sort((a, b) => dist(a, ball) - dist(b, ball)).slice(0, loose ? 2 : 1);
  if ((loose || (owner && owner.team !== p.team)) && chasers.includes(p) && p.stun <= 0) {
    const lead = loose ? 0.12 : 0.05;
    moveToward(p, ball.x + ball.vx * lead, ball.y + ball.vy * lead, speed, dt, dist(p, ball) < 190);
    if (owner && owner.team !== p.team && dist(p, owner) < 30 && p.kickCd <= 0 && rng() < 0.5 + level * 0.14)
      ctx.tackle(p, owner);
    return;
  }
  // support run: open up ahead of the ball when attacking, goal-side when defending
  const spot = homeSpot(p, ball, mine);
  if (mine && p.role !== 'DF') spot.x += p.team === 0 ? 46 : -46;
  moveToward(p, spot.x, spot.y, speed * 0.82, dt, false);
  void rng;
}

function carrier(p, ctx, dt, speed, mates) {
  const { ball, players, rng, level } = ctx;
  const goal = goalMouth(p.team);
  const dGoal = dist(p, goal);
  const pressure = Math.min(...players.filter(q => q.team !== p.team).map(q => dist(q, p)));
  p.think = (p.think || 0) - dt;
  if (dGoal < 300 && p.kickCd <= 0) {
    const aimY = goal.y + (rng() - 0.5) * 86;
    ctx.kick(p, goal.x, aimY, 640 + rng() * 260, 90 + rng() * 130);   // shot, rises
    return;
  }
  if (p.think <= 0) {
    p.think = 0.5 + rng() * 0.7;
    const open = mates.filter(m => m.role !== 'GK')
      .map(m => ({ m, space: Math.min(...players.filter(q => q.team !== p.team).map(q => dist(q, m))) }))
      .sort((a, b) => b.space - a.space)[0];
    const wantPass = pressure < 92 || rng() < 0.34 + level * 0.05;
    if (wantPass && open && open.space > 46 && p.kickCd <= 0) {
      const lead = 0.32;
      ctx.kick(p, open.m.x + open.m.vx * lead, open.m.y + open.m.vy * lead, 430, 0);  // pass travels
      return;
    }
  }
  // dribble toward goal, veering away from the nearest defender
  const near = players.filter(q => q.team !== p.team).sort((a, b) => dist(a, p) - dist(b, p))[0];
  let ty = goal.y + Math.sin(p.runPhase * 0.7) * 60;
  if (near && dist(near, p) < 110) ty += (p.y < near.y ? -120 : 120);
  moveToward(p, goal.x, clamp(ty, PITCH.y + 40, PITCH.y + PITCH.h - 40), speed * 0.94, dt, pressure < 130);
  void ball;
}

function goalkeeper(p, ctx, dt, speed) {
  const { ball, owner, rng, level } = ctx;
  const goal = ownGoal(p.team);
  const dir = p.team === 0 ? 1 : -1;
  if (owner === p) {  // distribute to a wide teammate
    p.think = (p.think || 0) - dt;
    if (p.think <= 0) {
      const wide = ctx.players.filter(q => q.team === p.team && q.role === 'MF')
        .sort((a, b) => Math.abs(b.y - ball.y) - Math.abs(a.y - ball.y))[0];
      if (wide) ctx.kick(p, wide.x, wide.y, 520, 60);
    }
    moveToward(p, goal.x + dir * 30, goal.y, speed * 0.6, dt, false);
    return;
  }
  const ballThreat = Math.abs(ball.x - goal.x) < 330;
  const tx = goal.x + dir * (ballThreat ? 52 : 26);
  const ty = clamp(goal.y + (ball.y - goal.y) * (ballThreat ? 0.62 : 0.34), goal.y - 74, goal.y + 74);
  moveToward(p, tx, ty, speed * (0.92 + level * 0.08), dt, ballThreat);
  // dive at a fast ball crossing close by
  const bSpeed = Math.hypot(ball.vx, ball.vy);
  if (!owner && bSpeed > 330 && dist(p, ball) < 64 && rng() < 0.86) {
    p.dive = 1; ctx.saveBall(p);
  }
}
