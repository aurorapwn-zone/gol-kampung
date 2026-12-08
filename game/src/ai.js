// Gol Kampung — AI: teammates hold shape and offer for passes, opponents press,
// goalkeepers guard their line and dive at shots.
import { GOAL_MOUTH, PITCH, WALK_SPEED } from './config.js';
import { formationSpot, moveToward } from './players.js';
import { dist } from './ball.js';

const PRESS_SPEED = 272;
const CHASE_SPEED = 292;
const KEEPER_SPEED = 250;

export function goalLineX(team) {
  // The line this team defends (where its keeper stands).
  return team.attackDir === 1 ? PITCH.x : PITCH.x + PITCH.w;
}

export function attackGoalLineX(team) {
  // The line this team shoots at.
  return team.attackDir === 1 ? PITCH.x + PITCH.w : PITCH.x;
}

export function goalCenterY() {
  return PITCH.y + PITCH.h / 2;
}

function nearestTo(players, x, y, teamKey) {
  let best = null;
  let bestD = Infinity;
  for (const p of players) {
    if (teamKey && p.team !== teamKey) continue;
    const d = dist(p.x, p.y, x, y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

export function updateAI(players, ball, teams, controlled, dt) {
  const elang = players.filter((p) => p.team === 'elang');
  const komodo = players.filter((p) => p.team === 'komodo');
  const byTeam = { elang, komodo };
  const carrier = ball.owner;
  const loose = !carrier;

  for (const p of players) {
    if (p === controlled) continue;
    const team = teams[p.team];
    const mates = byTeam[p.team];
    const foes = byTeam[p.team === 'elang' ? 'komodo' : 'elang'];
    const gx = goalLineX(team);
    const gy = goalCenterY();

    if (p.role === 'GK') {
      // Keeper shuffles along his line toward the ball. A live shot at his
      // goal: read where it will cross the line and dive for that spot —
      // a corner placed wide still beats him.
      const tx = gx + (team.attackDir === 1 ? 26 : -26);
      let ty = gy + (ball.y - gy) * 0.5;
      ty = Math.max(gy - GOAL_MOUTH / 2 + 8, Math.min(gy + GOAL_MOUTH / 2 - 8, ty));
      const now = (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000;
      const reacted = ball.firedAt === undefined || now - ball.firedAt > 0.08;
      const shotAtMe = reacted && ball.kind === 'shot' && ball.vx !== 0
        && Math.sign(ball.vx) === -team.attackDir;
      if (shotAtMe) {
        const t = (gx - ball.x) / ball.vx;
        if (t > 0 && t < 0.55) {
          const predY = ball.y + ball.vy * t;
          const cy2 = Math.max(gy - GOAL_MOUTH / 2 + 6, Math.min(gy + GOAL_MOUTH / 2 - 6, predY));
          moveToward(p, tx, cy2, 240, dt);
          continue;
        }
      }
      const ballComing = !loose && carrier && carrier.team !== p.team
        && Math.abs(ball.vx) > 200 && Math.sign(ball.vx) === -team.attackDir;
      if (ballComing && dist(ball.x, ball.y, gx, gy) < 260) {
        moveToward(p, ball.x, ball.y, KEEPER_SPEED + 60, dt);
      } else {
        moveToward(p, tx, ty, KEEPER_SPEED, dt);
      }
      continue;
    }

    if (loose) {
      // Loose ball: the closest outfield player of each team chases it.
      const chaser = nearestTo(mates.filter((m) => m.role !== 'GK'), ball.x, ball.y);
      if (p === chaser) {
        moveToward(p, ball.x, ball.y, CHASE_SPEED, dt);
        continue;
      }
    } else if (carrier.team === p.team) {
      // Our team has it: spread out, offer a passing lane upfield.
      const spot = formationSpot(p, team, ball.x, ball.y);
      const upfield = team.attackDir === 1
        ? Math.max(spot.x, ball.x + 60)
        : Math.min(spot.x, ball.x - 60);
      moveToward(p, upfield, spot.y, WALK_SPEED * 0.9, dt);
      continue;
    } else {
      // They have it: the two nearest press, the rest drop into shape.
      const pressers = [...mates]
        .filter((m) => m.role !== 'GK')
        .sort((a, b) => dist(a.x, a.y, carrier.x, carrier.y) - dist(b.x, b.y, carrier.x, carrier.y))
        .slice(0, 2);
      if (pressers.includes(p)) {
        // Press from the goal side so the carrier is forced wide.
        const gx2 = p.team === 'elang' ? PITCH.x : PITCH.x + PITCH.w;
        const px = carrier.x + (gx2 - carrier.x) * 0.08;
        moveToward(p, px, carrier.y, PRESS_SPEED, dt);
        continue;
      }
    }

    // Default: hold the formation shape, leaning toward the ball.
    const spot = formationSpot(p, team, ball.x, ball.y);
    moveToward(p, spot.x, spot.y, WALK_SPEED * 0.85, dt);
  }
}
