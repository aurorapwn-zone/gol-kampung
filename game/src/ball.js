// Gol Kampung — the ball: dribbling, passes, shots, bounces and goals.
import { BALL_R, DRIBBLE_PUSH, GOAL_DEPTH, GOAL_MOUTH, PITCH, PLAYER_R } from './config.js';

export function makeBall() {
  return { x: 0, y: 0, vx: 0, vy: 0, z: 0, vz: 0, owner: null, lastTouch: null, kind: null };
}

export function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

// A pass picks the teammate furthest upfield who is open (not marked tight).
export function pickPassTarget(carrier, mates, foes) {
  let best = null;
  let bestScore = -Infinity;
  for (const m of mates) {
    if (m === carrier) continue;
    const forward = (m.x - carrier.x) * carrier.faceX + (m.y - carrier.y) * carrier.faceY;
    const d = dist(carrier.x, carrier.y, m.x, m.y);
    if (d < 40 || d > 620) continue;
    let nearestFoe = Infinity;
    for (const f of foes) nearestFoe = Math.min(nearestFoe, dist(m.x, m.y, f.x, f.y));
    const score = forward * 1.4 + Math.min(nearestFoe, 220) - d * 0.25;
    if (score > bestScore) {
      bestScore = score;
      best = m;
    }
  }
  return best;
}

export function passBall(ball, carrier, target, speed) {
  const lead = 26;
  const tx = target.x + target.vx * 0.12 + (target.x - carrier.x) * 0.08;
  const ty = target.y + target.vy * 0.12;
  const d = Math.max(1, dist(carrier.x, carrier.y, tx, ty));
  ball.vx = ((tx - carrier.x) / d) * speed;
  ball.vy = ((ty - carrier.y) / d) * speed;
  ball.z = 0;
  ball.vz = 0;
  ball.owner = null;
  ball.lastTouch = carrier;
  ball.kind = 'pass';
  carrier.kickCooldown = 0.35;
  // Nudge the ball out from under the carrier so it travels cleanly.
  ball.x = carrier.x + ((tx - carrier.x) / d) * (PLAYER_R + BALL_R + 2);
  ball.y = carrier.y + ((ty - carrier.y) / d) * (PLAYER_R + BALL_R + 2);
}

export function shootBall(ball, carrier, goalX, goalY, speed, spread) {
  const aimY = goalY + (Math.random() - 0.5) * spread;
  const d = Math.max(1, dist(carrier.x, carrier.y, goalX, aimY));
  ball.vx = ((goalX - carrier.x) / d) * speed;
  ball.vy = ((aimY - carrier.y) / d) * speed;
  ball.z = 2;
  ball.vz = 260; // the shot rises, then drops
  ball.owner = null;
  ball.lastTouch = carrier;
  ball.kind = 'shot'; // a live shot is too hot to trap until it slows down
  ball.firedAt = (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000;
  carrier.kickCooldown = 0.4;
  ball.x = carrier.x + ((goalX - carrier.x) / d) * (PLAYER_R + BALL_R + 2);
  ball.y = carrier.y + ((aimY - carrier.y) / d) * (PLAYER_R + BALL_R + 2);
}

// Returns 'elang' | 'komodo' | null when a goal is scored.
export function updateBall(ball, dt) {
  if (ball.owner) {
    const o = ball.owner;
    ball.x = o.x + o.faceX * DRIBBLE_PUSH;
    ball.y = o.y + o.faceY * DRIBBLE_PUSH;
    ball.vx = o.vx;
    ball.vy = o.vy;
    ball.z = 0;
    ball.vz = 0;
    return null;
  }
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  // Height arc for shots: gravity pulls the ball back down.
  if (ball.z > 0 || ball.vz !== 0) {
    ball.z += ball.vz * dt;
    ball.vz -= 900 * dt;
    if (ball.z <= 0) {
      ball.z = 0;
      ball.vz = 0;
    }
  }
  const friction = Math.pow(0.35, dt); // rolling resistance
  ball.vx *= friction;
  ball.vy *= friction;
  if (Math.hypot(ball.vx, ball.vy) < 12) {
    ball.vx = 0;
    ball.vy = 0;
  }
  if (ball.kind === 'shot' && Math.hypot(ball.vx, ball.vy) < 420) ball.kind = null;

  const cy = PITCH.y + PITCH.h / 2;
  const inMouth = Math.abs(ball.y - cy) < GOAL_MOUTH / 2 - 4;
  // Left goal line: Elang defends it, so a ball crossing here is Komodo's goal.
  if (ball.x - BALL_R < PITCH.x - GOAL_DEPTH) {
    if (inMouth && ball.z < 70) return 'komodo';
    ball.x = PITCH.x - GOAL_DEPTH + BALL_R;
    ball.vx = Math.abs(ball.vx) * 0.55;
  }
  // Right goal line: Komodo defends it, so a ball crossing here is Elang's goal.
  if (ball.x + BALL_R > PITCH.x + PITCH.w + GOAL_DEPTH) {
    if (inMouth && ball.z < 70) return 'elang';
    ball.x = PITCH.x + PITCH.w + GOAL_DEPTH - BALL_R;
    ball.vx = -Math.abs(ball.vx) * 0.55;
  }
  // Side walls and the goal frame's outer edges.
  if (ball.y - BALL_R < PITCH.y) {
    ball.y = PITCH.y + BALL_R;
    ball.vy = Math.abs(ball.vy) * 0.55;
  }
  if (ball.y + BALL_R > PITCH.y + PITCH.h) {
    ball.y = PITCH.y + PITCH.h - BALL_R;
    ball.vy = -Math.abs(ball.vy) * 0.55;
  }
  return null;
}

// A loose ball is claimed by the first player close enough to trap it.
export function tryTrap(ball, players) {
  if (ball.owner) return;
  // A live shot is too hot to trap — except for the keeper, who can smother
  // one he reaches while it is still travelling at him.
  const speed = Math.hypot(ball.vx, ball.vy);
  if (ball.kind === 'shot' && speed > 420) {
    for (const p of players) {
      if (p.role !== 'GK') continue;
      if (dist(ball.x, ball.y, p.x, p.y) < PLAYER_R + 2) {
        ball.owner = p;
        ball.lastTouch = p;
        ball.kind = null;
        ball.vx = 0;
        ball.vy = 0;
        ball.z = 0;
        ball.vz = 0;
        return;
      }
    }
    return;
  }
  for (const p of players) {
    if (dist(ball.x, ball.y, p.x, p.y) < PLAYER_R + BALL_R + 4) {
      ball.owner = p;
      ball.lastTouch = p;
      ball.vx = 0;
      ball.vy = 0;
      ball.z = 0;
      ball.vz = 0;
      return;
    }
  }
}

// An opponent shoulder-to-shoulder with the carrier can win the ball.
export function trySteal(ball, players) {
  if (!ball.owner) return null;
  const carrier = ball.owner;
  for (const p of players) {
    if (p.team === carrier.team || p.stealCooldown > 0) continue;
    if (dist(carrier.x, carrier.y, p.x, p.y) < PLAYER_R + 10) {
      p.stealCooldown = 0.9;
      ball.owner = p;
      ball.lastTouch = p;
      return p;
    }
  }
  return null;
}
