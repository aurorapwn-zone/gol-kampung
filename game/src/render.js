// Gol Kampung — everything drawn on top of the pitch: players, ball, scoreboard,
// screens (start / goal / full-time), stamina bar, confetti and crowd banners.
import { BALL_R, PITCH, PLAYER_R, TEAMS, VIEW_W } from './config.js';

export function makeConfetti(rng) {
  const colors = ['#ffd166', '#ef476f', '#06d6a0', '#4cc9f0', '#f8f9fa'];
  const pieces = [];
  for (let i = 0; i < 130; i++) {
    pieces.push({
      x: 240 + rng() * (VIEW_W - 480),
      y: -20 - rng() * 260,
      vy: 140 + rng() * 160,
      vx: (rng() - 0.5) * 90,
      size: 4 + rng() * 6,
      color: colors[Math.floor(rng() * colors.length)],
      rot: rng() * Math.PI,
      vr: (rng() - 0.5) * 9,
    });
  }
  return pieces;
}

export function updateConfetti(pieces, dt) {
  for (const p of pieces) {
    p.y += p.vy * dt;
    p.x += p.vx * dt;
    p.rot += p.vr * dt;
  }
}

function drawConfetti(ctx, pieces) {
  for (const p of pieces) {
    if (p.y < -10 || p.y > 730) continue;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.fillStyle = p.color;
    ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.66);
    ctx.restore();
  }
}

export function drawPlayers(ctx, players, controlled, teams) {
  // Ball carrier's team-mates draw first; the controlled player gets a ring.
  const sorted = [...players].sort((a, b) => a.y - b.y);
  for (const p of sorted) {
    const team = teams[p.team];
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + PLAYER_R * 0.85, PLAYER_R * 0.95, PLAYER_R * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();
    // Kit: circle body + head.
    ctx.fillStyle = team.shirt;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER_R, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = p.skin;
    ctx.beginPath();
    ctx.arc(p.x + p.faceX * 3, p.y - 4 + p.faceY * 3, 6.5, 0, Math.PI * 2);
    ctx.fill();
    // Shirt number.
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(p.index + 1), p.x, p.y + 4);
    if (p === controlled) {
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, PLAYER_R + 6, 0, Math.PI * 2);
      ctx.stroke();
      // Direction tick.
      ctx.beginPath();
      ctx.moveTo(p.x + p.faceX * (PLAYER_R + 6), p.y + p.faceY * (PLAYER_R + 6));
      ctx.lineTo(p.x + p.faceX * (PLAYER_R + 13), p.y + p.faceY * (PLAYER_R + 13));
      ctx.stroke();
    }
  }
}

export function drawBall(ctx, ball) {
  // Shadow stays on the grass; the ball lifts when a shot rises.
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + BALL_R * 0.9, BALL_R, BALL_R * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
  const lift = ball.z || 0;
  const r = BALL_R + lift * 0.06;
  ctx.fillStyle = '#f8f9fa';
  ctx.beginPath();
  ctx.arc(ball.x, ball.y - lift, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#222';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#222';
  ctx.beginPath();
  ctx.arc(ball.x - 1.5, ball.y - lift - 1, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#222';
  ctx.font = 'bold 8px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
}

export function drawScoreboard(ctx, score, timeLeft, matchLength) {
  const w = 560;
  const h = 52;
  const x = (VIEW_W - w) / 2;
  const y = 16;
  ctx.fillStyle = 'rgba(10, 16, 12, 0.88)';
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, w, h, 10);
  ctx.stroke();

  const mm = String(Math.floor(Math.max(0, timeLeft) / 60)).padStart(2, '0');
  const ss = String(Math.floor(Math.max(0, timeLeft) % 60)).padStart(2, '0');
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#e5484d';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('ELANG', x + 150, y + h / 2);
  ctx.fillStyle = '#f8f9fa';
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${score.elang}  -  ${score.komodo}`, x + w / 2, y + h / 2 + 1);
  ctx.fillStyle = '#3a7bd5';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('KOMODO', x + w - 200, y + h / 2);
  // Clock chip on the right end.
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`${mm}:${ss}`, x + w - 14, y + h / 2);
  // Match progress bar under the board.
  const frac = 1 - Math.max(0, timeLeft) / matchLength;
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(x + 8, y + h - 5, w - 16, 3);
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(x + 8, y + h - 5, (w - 16) * frac, 3);
}

export function drawStamina(ctx, player) {
  const w = 220;
  const h = 12;
  const x = 24;
  const y = 700 - 34;
  ctx.fillStyle = 'rgba(10,16,12,0.75)';
  roundRect(ctx, x - 8, y - 20, w + 16, 40, 8);
  ctx.fill();
  ctx.fillStyle = '#f8f9fa';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('STAMINA', x, y - 10);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, x, y + 2, w, h, 6);
  ctx.fill();
  const frac = player.stamina / 100;
  ctx.fillStyle = player.tired ? '#e5484d' : frac > 0.4 ? '#06d6a0' : '#ffd166';
  if (frac > 0) {
    roundRect(ctx, x, y + 2, Math.max(8, w * frac), h, 6);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('WASD gerak · Spasi umpan · Enter tembak · Shift sprint · Q ganti pemain', x + w + 18, y + 8);
}

export function drawStartScreen(ctx, time) {
  dim(ctx, 0.45);
  panel(ctx, 290, 150, 700, 400);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('GOL KAMPUNG', 640, 225);
  ctx.fillStyle = '#f8f9fa';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('Sepak bola 5 lawan 5 di lapangan kampung, sore hari.', 640, 285);
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillStyle = '#e5484d';
  ctx.fillText('ELANG', 560, 330);
  ctx.fillStyle = '#f8f9fa';
  ctx.fillText('vs', 640, 330);
  ctx.fillStyle = '#3a7bd5';
  ctx.fillText('KOMODO', 720, 330);
  ctx.fillStyle = 'rgba(248,249,250,0.9)';
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText('WASD / panah gerak · Spasi umpan · Enter tembak', 640, 385);
  ctx.fillText('Shift sprint (stamina) · Q ganti pemain · 2 menit, gol terbanyak menang', 640, 415);
  const blink = Math.sin(time * 4) > 0;
  if (blink) {
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText('Tekan ENTER atau klik untuk kickoff', 640, 480);
  }
}

export function drawGoalBanner(ctx, scorerName, score, confetti) {
  dim(ctx, 0.25);
  drawConfetti(ctx, confetti);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('GOOOL!', 640, 260);
  ctx.fillStyle = '#f8f9fa';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(`${scorerName} mencetak gol!`, 640, 340);
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.fillText(`ELANG ${score.elang}  -  ${score.komodo} KOMODO`, 640, 400);
  ctx.fillStyle = '#ffd166';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('Penonton bersorak — tendangan ulang segera dimulai', 640, 460);
}

export function drawFullTime(ctx, score) {
  dim(ctx, 0.55);
  panel(ctx, 290, 150, 700, 400);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 56px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('FULL-TIME', 640, 225);
  ctx.fillStyle = '#f8f9fa';
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillText(`ELANG ${score.elang}  -  ${score.komodo} KOMODO`, 640, 305);
  const winner = score.elang > score.komodo
    ? 'Elang menang! Kampung bersorak.'
    : score.komodo > score.elang
      ? 'Komodo menang! Elang harus latihan lagi.'
      : 'Seri! Pertandingan ulang wajib hukumnya.';
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(248,249,250,0.92)';
  ctx.fillText(winner, 640, 365);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('Tekan R atau klik untuk main lagi', 640, 440);
}

function dim(ctx, alpha) {
  ctx.fillStyle = `rgba(8, 12, 10, ${alpha})`;
  ctx.fillRect(0, 0, VIEW_W, 720);
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(10, 16, 12, 0.88)';
  roundRect(ctx, x, y, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.7)';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 18);
  ctx.stroke();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
