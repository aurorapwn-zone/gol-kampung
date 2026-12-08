// Gol Kampung — game loop and state machine. Start -> play -> goal -> play ...
// -> full-time. One human player (Elang, red); the rest is AI.
import {
  MATCH_SECONDS, PASS_SPEED, PITCH, SHOT_SPEED, TEAMS, VIEW_H, VIEW_W,
} from './config.js';
import { createInput } from './input.js';
import { mulberry32 } from './random.js';
import {
  clampToPitch, makePlayer, moveControlled, placeAtKickoff, tickCooldowns,
} from './players.js';
import { attackGoalLineX, goalCenterY, updateAI } from './ai.js';
import { passBall, pickPassTarget, shootBall, trySteal, tryTrap, updateBall, makeBall, dist } from './ball.js';
import { drawScene, makeCrowd } from './pitch.js';
import {
  drawBall, drawFullTime, drawGoalBanner, drawPlayers, drawScoreboard,
  drawStamina, drawStartScreen, makeConfetti, updateConfetti,
} from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const rng = mulberry32(seed);
const input = createInput();

const state = {
  teams: TEAMS,
  players: [],
  ball: makeBall(),
  score: { elang: 0, komodo: 0 },
  screen: 'start', // start | play | goal | end
  timeLeft: MATCH_SECONDS,
  time: 0,
  controlled: null,
  goalScorer: null,
  goalTimer: 0,
  confetti: [],
  crowd: makeCrowd(rng, 150),
  cheer: false,
  makeConfetti: () => makeConfetti(rng),
};

// Build both squads: keeper, two defenders, two forwards each.
for (const teamKey of ['elang', 'komodo']) {
  const team = TEAMS[teamKey];
  for (let i = 0; i < 5; i++) {
    state.players.push(makePlayer(team, i, team.skin[i % team.skin.length]));
  }
}
placeAtKickoff(state.players, state.teams, state.ball);
state.controlled = state.players.find((p) => p.team === 'elang' && p.index === 3);

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(innerWidth * dpr);
  canvas.height = Math.floor(innerHeight * dpr);
  ctx.setTransform(canvas.width / VIEW_W, 0, 0, canvas.height / VIEW_H, 0, 0);
}
window.addEventListener('resize', resize);
resize();

function nearestElangToBall(exclude) {
  let best = null;
  let bestD = Infinity;
  for (const p of state.players) {
    if (p.team !== 'elang' || p === exclude || p.role === 'GK') continue;
    const d = dist(p.x, p.y, state.ball.x, state.ball.y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

function switchControlled() {
  // Auto-switch: the outfield Elang player nearest the ball.
  const next = nearestElangToBall(state.controlled);
  if (next) state.controlled = next;
}

function autoSwitchIfNeeded() {
  const ball = state.ball;
  if (!ball.owner || ball.owner.team !== 'elang') {
    const near = nearestElangToBall(null);
    if (near && dist(near.x, near.y, ball.x, ball.y) < 260) state.controlled = near;
  } else if (ball.owner !== state.controlled && ball.owner.team === 'elang') {
    state.controlled = ball.owner;
  }
}

function kickoff() {
  placeAtKickoff(state.players, state.teams, state.ball);
  state.controlled = state.players.find((p) => p.team === 'elang' && p.index === 3);
  state.cheer = false;
  state.screen = 'play';
}

function onGoal(scoringTeam) {
  state.score[scoringTeam] += 1;
  state.goalScorer = TEAMS[scoringTeam].name;
  state.goalTimer = 2.6;
  state.confetti = makeConfetti(rng);
  state.cheer = true;
  state.screen = 'goal';
  statusEl.textContent = `Gol untuk ${state.goalScorer}! Skor Elang ${state.score.elang}, Komodo ${state.score.komodo}.`;
}

function update(dt) {
  state.time += dt;
  const click = input.takeClick();

  if (state.screen === 'start') {
    if (input.wasPressed('Enter') || click) kickoff();
    return;
  }
  if (state.screen === 'end') {
    if (input.wasPressed('r') || input.wasPressed('R') || input.wasPressed('Enter') || click) {
      state.score.elang = 0;
      state.score.komodo = 0;
      state.timeLeft = MATCH_SECONDS;
      kickoff();
    }
    return;
  }
  if (state.screen === 'goal') {
    updateConfetti(state.confetti, dt);
    state.goalTimer -= dt;
    if (state.goalTimer <= 0) {
      if (state.timeLeft <= 0) {
        state.screen = 'end';
      } else {
        kickoff();
      }
    }
    return;
  }

  // --- play ---
  state.timeLeft -= dt;
  if (state.timeLeft <= 0) {
    state.timeLeft = 0;
    state.screen = 'end';
    statusEl.textContent = `Full-time. Elang ${state.score.elang}, Komodo ${state.score.komodo}.`;
    return;
  }

  const ball = state.ball;
  const controlled = state.controlled;

  moveControlled(controlled, input.axis(), input.sprint(), dt);
  updateAI(state.players, ball, state.teams, controlled, dt);
  for (const p of state.players) {
    if (p !== controlled) clampToPitch(p);
  }
  tickCooldowns(state.players, dt);

  // Pass: Space sends the ball to the best open team-mate.
  if (input.wasPressed(' ') && ball.owner === controlled && controlled.kickCooldown <= 0) {
    const mates = state.players.filter((p) => p.team === 'elang');
    const foes = state.players.filter((p) => p.team === 'komodo');
    const target = pickPassTarget(controlled, mates, foes);
    if (target) passBall(ball, controlled, target, PASS_SPEED);
  }
  // Shoot: Enter (or X) aims at the goal Elang attacks.
  if ((input.wasPressed('Enter') || input.wasPressed('x') || input.wasPressed('X'))
    && ball.owner === controlled && controlled.kickCooldown <= 0) {
    // Aim for a corner: the keeper tracks the middle, corners beat him.
    const corner = goalCenterY() + (Math.random() < 0.5 ? -54 : 54);
    shootBall(ball, controlled, attackGoalLineX(TEAMS.elang), corner, SHOT_SPEED, 26);
  }
  // Switch player.
  if (input.wasPressed('q') || input.wasPressed('Q')) switchControlled();

  // AI carriers take their chances: shoot from close, pass when pressed.
  if (ball.owner && ball.owner !== controlled && ball.owner.kickCooldown <= 0) {
    const carrier = ball.owner;
    const team = state.teams[carrier.team];
    const gx = attackGoalLineX(team);
    const goalDist = dist(carrier.x, carrier.y, gx, goalCenterY());
    if (goalDist < 300 && Math.random() < dt * 1.5) {
      const corner = goalCenterY() + (Math.random() < 0.5 ? -54 : 54);
      shootBall(ball, carrier, gx, corner, SHOT_SPEED, 26);
    } else {
      const nearestFoe = Math.min(...state.players
        .filter((p) => p.team !== carrier.team)
        .map((p) => dist(carrier.x, carrier.y, p.x, p.y)));
      if (nearestFoe < 46 && Math.random() < dt * 2.0) {
        const mates = state.players.filter((p) => p.team === carrier.team);
        const foes = state.players.filter((p) => p.team !== carrier.team);
        const target = pickPassTarget(carrier, mates, foes);
        if (target) passBall(ball, carrier, target, PASS_SPEED);
      }
    }
  }

  tryTrap(ball, state.players);
  trySteal(ball, state.players);
  const scorer = updateBall(ball, dt);
  if (scorer) onGoal(scorer);
  autoSwitchIfNeeded();
}

function render() {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  const cheering = state.screen === 'goal';
  drawScene(ctx, state.crowd, cheering, state.time);
  drawPlayers(ctx, state.players, state.screen === 'play' ? state.controlled : null, state.teams);
  drawBall(ctx, state.ball);
  drawScoreboard(ctx, state.score, state.timeLeft, MATCH_SECONDS);
  if (state.screen === 'play') drawStamina(ctx, state.controlled);
  if (state.screen === 'start') drawStartScreen(ctx, state.time);
  if (state.screen === 'goal') drawGoalBanner(ctx, state.goalScorer, state.score, state.confetti);
  if (state.screen === 'end') drawFullTime(ctx, state.score);
  input.endFrame();
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  render();
  requestAnimationFrame(frame);
}

// Staged screenshot scenes (?shot=...) — the game still runs live from there.
const shot = params.get('shot');
if (shot) applyShot(state, shot, seed);

// Playtest hook: lets the automated playthrough read state and nudge the clock.
window.__game = {
  get screen() { return state.screen; },
  get score() { return { ...state.score }; },
  get timeLeft() { return state.timeLeft; },
  set timeLeft(v) { state.timeLeft = v; },
  get controlled() { return state.controlled ? { x: state.controlled.x, y: state.controlled.y, stamina: state.controlled.stamina } : null; },
  get ball() { return { x: state.ball.x, y: state.ball.y, owner: state.ball.owner ? state.ball.owner.team + '#' + state.ball.owner.index : null }; },
  state,
};

requestAnimationFrame(frame);
