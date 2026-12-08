// HUD and screens: scoreboard, clock, stamina, banners, menu, full-time.
import { W, H, TEAMS, clamp } from './config.js';

export function matchClock(elapsed, total) {
  const mins = Math.min(90, Math.floor(elapsed / total * 90));
  const secs = Math.floor((elapsed / total * 90 - mins) * 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function drawScoreboard(ctx, s) {
  ctx.save();
  ctx.fillStyle = 'rgba(5,16,28,.88)';
  ctx.beginPath(); ctx.roundRect(18, 16, 348, 52, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 1.5; ctx.stroke();
  teamChip(ctx, 30, 26, TEAMS[0], s.score[0]);
  teamChip(ctx, 168, 26, TEAMS[1], s.score[1]);
  ctx.fillStyle = '#ffd23f'; ctx.font = '800 26px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(matchClock(s.elapsed, s.total), 322, 52);
  ctx.fillStyle = 'rgba(255,255,255,.65)'; ctx.font = '700 10px system-ui, sans-serif';
  ctx.fillText(s.half === 1 ? '1ST HALF' : '2ND HALF', 322, 30);
  ctx.restore();
}
function teamChip(ctx, x, y, team, score) {
  ctx.fillStyle = team.shirt; ctx.beginPath(); ctx.roundRect(x, y, 34, 32, 6); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = '800 17px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(team.short, x + 42, y + 22);
  ctx.font = '900 27px system-ui, sans-serif'; ctx.fillText(String(score), x + 96, y + 25);
}

export function drawStamina(ctx, p) {
  ctx.fillStyle = 'rgba(5,16,28,.8)';
  ctx.beginPath(); ctx.roundRect(18, H - 44, 190, 28, 8); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.font = '700 11px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(`STAMINA  #${p.num}`, 28, H - 26);
  ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.fillRect(108, H - 36, 88, 10);
  ctx.fillStyle = p.stamina > 0.3 ? '#5ee06e' : '#ffb02e';
  ctx.fillRect(108, H - 36, 88 * clamp(p.stamina, 0, 1), 10);
}

export function drawBanner(ctx, text, sub, color = '#ffd23f') {
  ctx.save();
  ctx.fillStyle = 'rgba(4,12,20,.45)'; ctx.fillRect(0, H / 2 - 92, W, 184);
  ctx.textAlign = 'center';
  ctx.font = '900 92px system-ui, sans-serif';
  ctx.lineWidth = 10; ctx.strokeStyle = 'rgba(0,0,0,.55)';
  ctx.strokeText(text, W / 2, H / 2 + 18);
  ctx.fillStyle = color; ctx.fillText(text, W / 2, H / 2 + 18);
  if (sub) { ctx.font = '700 26px system-ui, sans-serif'; ctx.fillStyle = '#fff'; ctx.fillText(sub, W / 2, H / 2 + 62); }
  ctx.restore();
}

export function drawMenu(ctx, level, t) {
  ctx.fillStyle = 'rgba(4,14,24,.62)'; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.font = '900 86px system-ui, sans-serif';
  ctx.lineWidth = 12; ctx.strokeStyle = 'rgba(0,0,0,.6)';
  ctx.strokeText('FLOODLIGHT', W / 2, 196);
  ctx.fillStyle = '#ffd23f'; ctx.fillText('FLOODLIGHT', W / 2, 196);
  ctx.strokeText('STRIKERS', W / 2, 282);
  ctx.fillStyle = '#ffffff'; ctx.fillText('STRIKERS', W / 2, 282);
  ctx.font = '700 24px system-ui, sans-serif'; ctx.fillStyle = '#cfe8d4';
  ctx.fillText('Seven-a-side soccer under the lights — Ember v Tide', W / 2, 330);
  const lines = [
    'Move  WASD / Arrows        Sprint  Shift (watch stamina)',
    'Pass  J or Right-click     Shoot  hold K / Left-click, aim with mouse',
    'Through ball  L            Tackle  J when defending     Switch  Space',
    'Pause  P        Restart  R        Sound starts on first key or click',
  ];
  ctx.font = '600 21px system-ui, sans-serif'; ctx.fillStyle = '#eef6ee';
  lines.forEach((l, i) => ctx.fillText(l, W / 2, 392 + i * 34));
  ctx.font = '800 24px system-ui, sans-serif';
  ['1  AMATEUR', '2  PRO', '3  LEGEND'].forEach((l, i) => {
    const x = W / 2 - 300 + i * 210;
    ctx.fillStyle = level === i + 1 ? '#ffd23f' : 'rgba(255,255,255,.16)';
    ctx.beginPath(); ctx.roundRect(x - 92, 548, 184, 46, 10); ctx.fill();
    ctx.fillStyle = level === i + 1 ? '#20160a' : '#fff';
    ctx.fillText(l, x, 579);
  });
  if (Math.sin(t * 3.4) > -0.25) {
    ctx.font = '900 30px system-ui, sans-serif'; ctx.fillStyle = '#5ee06e';
    ctx.fillText('PRESS ENTER TO KICK OFF', W / 2, 662);
  }
}

export function drawFullTime(ctx, s) {
  ctx.fillStyle = 'rgba(4,14,24,.66)'; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.font = '900 84px system-ui, sans-serif'; ctx.fillStyle = '#ffd23f';
  ctx.fillText('FULL TIME', W / 2, 210);
  ctx.font = '900 120px system-ui, sans-serif'; ctx.fillStyle = '#fff';
  ctx.fillText(`${s.score[0]}  –  ${s.score[1]}`, W / 2, 356);
  ctx.font = '800 34px system-ui, sans-serif';
  ctx.fillStyle = TEAMS[0].shirt; ctx.fillText('EMBER', W / 2 - 240, 356);
  ctx.fillStyle = TEAMS[1].shirt; ctx.fillText('TIDE', W / 2 + 240, 356);
  const verdict = s.score[0] > s.score[1] ? 'Ember take the night!' :
    s.score[0] < s.score[1] ? 'Tide take the night.' : 'Honours even under the floodlights.';
  ctx.font = '700 30px system-ui, sans-serif'; ctx.fillStyle = '#cfe8d4';
  ctx.fillText(verdict, W / 2, 440);
  ctx.font = '600 23px system-ui, sans-serif'; ctx.fillStyle = '#eef6ee';
  ctx.fillText(`Shots ${s.shots[0]}–${s.shots[1]}    Possession ${Math.round(s.poss[0])}%–${Math.round(s.poss[1])}%`, W / 2, 496);
  ctx.font = '900 28px system-ui, sans-serif'; ctx.fillStyle = '#5ee06e';
  ctx.fillText('PRESS ENTER FOR A REMATCH', W / 2, 590);
}
