// Gol Kampung — all tunable numbers in one place.
export const VIEW_W = 1280;
export const VIEW_H = 720;

// Pitch rectangle (the grass). Scoreboard sits above it, crowd around it.
export const PITCH = { x: 70, y: 96, w: 1140, h: 560 };
export const GOAL_MOUTH = 150; // goal height on the pitch
export const GOAL_DEPTH = 26;

export const MATCH_SECONDS = 120; // 2-minute match
export const TEAM_SIZE = 5;

export const TEAMS = {
  elang: {
    key: 'elang',
    name: 'ELANG',
    short: 'ELA',
    shirt: '#e5484d',
    shorts: '#ffffff',
    skin: ['#f2c89b', '#c98d5f', '#8d5a3b'],
    attackDir: 1, // attacks the right-hand goal
  },
  komodo: {
    key: 'komodo',
    name: 'KOMODO',
    short: 'KOM',
    shirt: '#3a7bd5',
    shorts: '#101820',
    skin: ['#f2c89b', '#c98d5f', '#8d5a3b'],
    attackDir: -1, // attacks the left-hand goal
  },
};

// Formation spots, as fractions of the pitch (x along attack direction, y across).
// Index 0 = goalkeeper, 1-2 = defenders, 3-4 = forwards.
export const FORMATION = [
  { x: 0.06, y: 0.50 },
  { x: 0.30, y: 0.28 },
  { x: 0.30, y: 0.72 },
  { x: 0.58, y: 0.32 },
  { x: 0.58, y: 0.68 },
];

export const PLAYER_R = 13;
export const BALL_R = 7;
export const WALK_SPEED = 235;
export const SPRINT_SPEED = 335;
export const TIRED_SPEED = 155;
export const STAMINA_MAX = 100;
export const STAMINA_DRAIN = 20; // per second of sprinting
export const STAMINA_REGEN = 22; // per second while not sprinting
export const STAMINA_FLOOR = 25; // must recover past this to sprint again

export const PASS_SPEED = 560;
export const SHOT_SPEED = 860;
export const DRIBBLE_PUSH = 24; // ball sits this far ahead of its carrier
