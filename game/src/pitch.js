// Gol Kampung — the pitch itself: dusk sky, crowd, grass stripes, lines, goals.
import { GOAL_DEPTH, GOAL_MOUTH, PITCH, VIEW_H, VIEW_W } from './config.js';

export function makeCrowd(rng, count) {
  // Dots of people standing around the pitch, each with a home colour.
  const palette = ['#ffd166', '#ef476f', '#06d6a0', '#f8f9fa', '#ff9f1c', '#c77dff', '#4cc9f0'];
  const crowd = [];
  for (let i = 0; i < count; i++) {
    const side = Math.floor(rng() * 4); // 0 top, 1 bottom, 2 left, 3 right
    let x;
    let y;
    if (side === 0) {
      x = PITCH.x - 40 + rng() * (PITCH.w + 80);
      y = PITCH.y - 34 + rng() * 18;
    } else if (side === 1) {
      x = PITCH.x - 40 + rng() * (PITCH.w + 80);
      y = PITCH.y + PITCH.h + 16 + rng() * 18;
    } else if (side === 2) {
      x = PITCH.x - 52 + rng() * 18;
      y = PITCH.y - 10 + rng() * (PITCH.h + 20);
    } else {
      x = PITCH.x + PITCH.w + 34 + rng() * 18;
      y = PITCH.y - 10 + rng() * (PITCH.h + 20);
    }
    crowd.push({ x, y, r: 3 + rng() * 2.5, color: palette[Math.floor(rng() * palette.length)], phase: rng() * Math.PI * 2 });
  }
  return crowd;
}

export function drawScene(ctx, crowd, cheer, time) {
  // Dusk sky.
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  sky.addColorStop(0, '#2b1d4e');
  sky.addColorStop(0.45, '#7a3b5e');
  sky.addColorStop(1, '#e07a4e');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Low sun.
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(1080, 66, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 209, 102, 0.25)';
  ctx.beginPath();
  ctx.arc(1080, 66, 44, 0, Math.PI * 2);
  ctx.fill();

  drawCrowd(ctx, crowd, cheer, time);
  drawPitch(ctx);
}

function drawCrowd(ctx, crowd, cheer, time) {
  for (const c of crowd) {
    const jump = cheer ? Math.abs(Math.sin(time * 9 + c.phase)) * 7 : Math.sin(time * 2 + c.phase) * 1.2;
    ctx.fillStyle = c.color;
    ctx.beginPath();
    ctx.arc(c.x, c.y - jump, c.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPitch(ctx) {
  const { x, y, w, h } = PITCH;
  // Grass stripes.
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#3f9e4d' : '#379144';
    ctx.fillRect(x + (w / 10) * i, y, w / 10, h);
  }
  // Pitch border.
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
  // Halfway line + centre circle + spot.
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y);
  ctx.lineTo(x + w / 2, y + h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h / 2, 78, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h / 2, 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes and six-yard boxes, both ends.
  for (const dir of [1, -1]) {
    const bx = dir === 1 ? x : x + w;
    const s = dir;
    ctx.strokeRect(Math.min(bx, bx + s * 150), y + h / 2 - 130, 150, 260);
    ctx.strokeRect(Math.min(bx, bx + s * 62), y + h / 2 - 72, 62, 144);
    ctx.beginPath();
    ctx.arc(bx + s * 108, y + h / 2, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Corner arcs.
  for (const [cx, cy] of [[x, y], [x + w, y], [x, y + h], [x + w, y + h]]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 14, 0, Math.PI * 2);
    ctx.stroke();
  }
  drawGoal(ctx, x, y + h / 2, -1);
  drawGoal(ctx, x + w, y + h / 2, 1);
}

function drawGoal(ctx, lineX, cy, dir) {
  // Net box behind the line + posts.
  const top = cy - GOAL_MOUTH / 2;
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(dir === 1 ? lineX : lineX - GOAL_DEPTH, top, GOAL_DEPTH, GOAL_MOUTH);
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 1.5;
  for (let i = 1; i < 4; i++) {
    const ny = top + (GOAL_MOUTH / 4) * i;
    ctx.beginPath();
    ctx.moveTo(lineX, ny);
    ctx.lineTo(lineX + dir * GOAL_DEPTH, ny);
    ctx.stroke();
  }
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(lineX, top);
  ctx.lineTo(lineX, top + GOAL_MOUTH);
  ctx.stroke();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(lineX, top, 5, 0, Math.PI * 2);
  ctx.arc(lineX, top + GOAL_MOUTH, 5, 0, Math.PI * 2);
  ctx.fill();
}
