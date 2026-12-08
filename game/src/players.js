// Gol Kampung — players: creation, formation spots, movement and stamina.
import {
  FORMATION, PITCH, PLAYER_R, SPRINT_SPEED, STAMINA_DRAIN, STAMINA_FLOOR,
  STAMINA_MAX, STAMINA_REGEN, TIRED_SPEED, WALK_SPEED,
} from './config.js';

let nextId = 1;

export function makePlayer(team, index, skin) {
  return {
    id: nextId++,
    team: team.key,
    index,
    role: index === 0 ? 'GK' : index <= 2 ? 'DEF' : 'FWD',
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    faceX: team.attackDir,
    faceY: 0,
    stamina: STAMINA_MAX,
    tired: false,
    skin,
    kickCooldown: 0,
    stealCooldown: 0,
  };
}

// Where a player stands at kickoff / when reshaping: formation spot flipped
// for the team that attacks left, shifted a little toward the ball.
export function formationSpot(player, team, ballX, ballY) {
  const f = FORMATION[player.index];
  const fx = team.attackDir === 1 ? f.x : 1 - f.x;
  const shift = 0.10; // shape leans toward the ball
  const sx = PITCH.x + (fx + (ballX - (PITCH.x + PITCH.w / 2)) / PITCH.w * shift) * PITCH.w;
  const sy = PITCH.y + f.y * PITCH.h + (ballY - (PITCH.y + PITCH.h / 2)) * 0.12;
  return { x: sx, y: sy };
}

export function placeAtKickoff(players, teams, ball) {
  for (const p of players) {
    const team = teams[p.team];
    const spot = formationSpot(p, team, PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2);
    p.x = spot.x;
    p.y = spot.y;
    p.vx = 0;
    p.vy = 0;
    p.faceX = team.attackDir;
    p.faceY = 0;
    p.stamina = STAMINA_MAX;
    p.tired = false;
  }
  // Forwards start either side of the centre spot for the kickoff.
  const elangFwd = players.filter((p) => p.team === 'elang' && p.role === 'FWD');
  const komodoFwd = players.filter((p) => p.team === 'komodo' && p.role === 'FWD');
  if (elangFwd[0]) { elangFwd[0].x = PITCH.x + PITCH.w / 2 - 26; elangFwd[0].y = PITCH.y + PITCH.h / 2 - 16; }
  if (komodoFwd[0]) { komodoFwd[0].x = PITCH.x + PITCH.w / 2 + 26; komodoFwd[0].y = PITCH.y + PITCH.h / 2 + 16; }
  ball.x = PITCH.x + PITCH.w / 2;
  ball.y = PITCH.y + PITCH.h / 2;
  ball.vx = 0;
  ball.vy = 0;
  ball.z = 0;
  ball.vz = 0;
  ball.owner = null;
}

// Steer a player toward a target point at a given speed.
export function moveToward(p, tx, ty, speed, dt) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 4) {
    p.vx *= 0.8;
    p.vy *= 0.8;
    return;
  }
  p.vx = (dx / d) * speed;
  p.vy = (dy / d) * speed;
  p.faceX = dx / d;
  p.faceY = dy / d;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
}

// The human-controlled player: WASD/arrows + sprint with a stamina bar.
export function moveControlled(p, dir, wantSprint, dt) {
  if (p.tired && p.stamina > STAMINA_FLOOR) p.tired = false;
  const sprinting = wantSprint && !p.tired && p.stamina > 0 && dir.active;
  if (sprinting) {
    p.stamina = Math.max(0, p.stamina - STAMINA_DRAIN * dt);
    if (p.stamina <= 0) p.tired = true;
  } else {
    p.stamina = Math.min(STAMINA_MAX, p.stamina + STAMINA_REGEN * dt);
  }
  const speed = p.tired ? TIRED_SPEED : sprinting ? SPRINT_SPEED : WALK_SPEED;
  if (dir.active) {
    p.vx = dir.x * speed;
    p.vy = dir.y * speed;
    p.faceX = dir.x;
    p.faceY = dir.y;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  } else {
    p.vx *= 0.82;
    p.vy *= 0.82;
  }
  clampToPitch(p);
}

export function clampToPitch(p) {
  p.x = Math.max(PITCH.x + PLAYER_R, Math.min(PITCH.x + PITCH.w - PLAYER_R, p.x));
  p.y = Math.max(PITCH.y + PLAYER_R, Math.min(PITCH.y + PITCH.h - PLAYER_R, p.y));
}

export function tickCooldowns(players, dt) {
  for (const p of players) {
    if (p.kickCooldown > 0) p.kickCooldown -= dt;
    if (p.stealCooldown > 0) p.stealCooldown -= dt;
  }
}
