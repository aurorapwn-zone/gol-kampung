// Gol Kampung — staged scenes for screenshots (?shot=start|play|goal|end&seed=N).
// Each scene sets the match to a readable, deterministic moment; the game still
// runs live from there, so the screenshots are real renders of real play.
import { PITCH } from './config.js';
import { placeAtKickoff } from './players.js';

export function applyShot(state, shot, seed) {
  const { players, ball, score } = state;
  if (shot === 'start') {
    state.screen = 'start';
    state.timeLeft = 120;
    score.elang = 0;
    score.komodo = 0;
    placeAtKickoff(players, state.teams, ball);
    return;
  }
  if (shot === 'play') {
    state.screen = 'play';
    state.timeLeft = 67; // 01:07 left, mid-match
    score.elang = 1;
    score.komodo = 0;
    placeAtKickoff(players, state.teams, ball);
    // A move in progress: Elang forward dribbles up the right wing, Komodo
    // defender closing in, Komodo keeper set.
    const fwd = players.find((p) => p.team === 'elang' && p.index === 4);
    const def = players.find((p) => p.team === 'komodo' && p.index === 1);
    const mid = players.find((p) => p.team === 'elang' && p.index === 3);
    if (fwd) {
      fwd.x = PITCH.x + PITCH.w * 0.72;
      fwd.y = PITCH.y + PITCH.h * 0.30;
      fwd.faceX = 1;
      fwd.faceY = 0.2;
      ball.owner = fwd;
    }
    if (def) {
      def.x = PITCH.x + PITCH.w * 0.80;
      def.y = PITCH.y + PITCH.h * 0.38;
    }
    if (mid) {
      mid.x = PITCH.x + PITCH.w * 0.55;
      mid.y = PITCH.y + PITCH.h * 0.55;
    }
    state.controlled = fwd ?? state.controlled;
    return;
  }
  if (shot === 'goal') {
    state.screen = 'goal';
    state.timeLeft = 58;
    score.elang = 2;
    score.komodo = 1;
    state.goalScorer = 'ELANG';
    state.goalTimer = 2.2;
    state.confetti = state.makeConfetti();
    placeAtKickoff(players, state.teams, ball);
    // Ball in the back of the net, scorer wheeling away in celebration.
    ball.x = PITCH.x + PITCH.w + 14;
    ball.y = PITCH.y + PITCH.h / 2 - 10;
    ball.owner = null;
    const fwd = players.find((p) => p.team === 'elang' && p.index === 3);
    if (fwd) {
      fwd.x = PITCH.x + PITCH.w * 0.82;
      fwd.y = PITCH.y + PITCH.h * 0.30;
      fwd.faceX = -1;
    }
    state.cheer = true;
    return;
  }
  if (shot === 'end') {
    state.screen = 'end';
    state.timeLeft = 0;
    score.elang = 3;
    score.komodo = 2;
    placeAtKickoff(players, state.teams, ball);
  }
}
