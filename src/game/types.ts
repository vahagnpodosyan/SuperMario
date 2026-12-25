export const TILE_SIZE = 40;
export const LEVEL_ROWS = 15;
export const WORLD_HEIGHT = LEVEL_ROWS * TILE_SIZE; // 600px logical vertical frame

export type GameMode = 'title' | 'playing' | 'paused' | 'victory' | 'defeat';

export type PowerState = 'small' | 'super' | 'fire';

export type WorldTheme = 'meadow' | 'underground' | 'sky';

export enum TileType {
  Empty = 0,
  Ground = 1,
  Brick = 2,
  QuestionCoin = 3,
  QuestionPower = 4,
  QuestionStar = 5,
  QuestionOneUp = 6,
  UsedBlock = 7,
  HardBlock = 8,
  PipeTopLeft = 9,
  PipeTopRight = 10,
  PipeBodyLeft = 11,
  PipeBodyRight = 12,
  Spring = 13,
  Bridge = 14,
  Coin = 15, // non-solid collectible floating coin
}

export type EnemyKind = 'grumpa' | 'shellback' | 'hoppity' | 'chomper';

export interface PlayerState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  facing: 1 | -1;
  onGround: boolean;
  coyoteTimer: number;
  jumpBufferTimer: number;
  power: PowerState;
  invulnTimer: number;
  starTimer: number;
  fireCooldown: number;
  walkDist: number;
  scaleX: number;
  scaleY: number;
  skidding: boolean;
  dead: boolean;
  deathTimer: number;
  onFlagpole: boolean;
  flagSlideY: number;
  flagScoreAwarded: boolean;
  victoryWalkTimer: number;
  comboCount: number;
  hitFlashTimer: number;
}

export interface EnemyEntity {
  id: number;
  kind: EnemyKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  facing: 1 | -1;
  alive: boolean;
  koTimer: number; // > 0 while playing squash / knockback KO animation
  koStyle: 'squash' | 'flip' | 'none';
  hitFlashTimer: number;
  // Shellback states
  shellState: 'walking' | 'idle_shell' | 'sliding_shell';
  shellGraceTimer: number;
  // Hoppity telegraph & jump cycle
  hopTimer: number;
  telegraphTimer: number; // > 0 while crouching / telegraphing jump
  // Chomper (pipe ambush plant) cycle
  baseY: number;
  chomperPhase: 'hidden' | 'telegraph' | 'rising' | 'exposed' | 'lowering';
  chomperTimer: number;
  animTime: number;
}

export type PickupKind = 'mushroom' | 'flower' | 'star' | 'oneup';

export interface PickupEntity {
  id: number;
  kind: PickupKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  emergeY: number; // smoothly rises out of block before moving
  emerging: boolean;
  collected: boolean;
  animTime: number;
}

export interface FireballEntity {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alive: boolean;
  bounces: number;
  life: number;
}

export interface MovingPlatform {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  speed: number;
  phase: number;
  dx: number;
  dy: number;
}

export interface TileBump {
  col: number;
  row: number;
  timer: number; // 0..0.16s
}

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  gravity: number;
  shape: 'square' | 'circle' | 'star' | 'brick' | 'ring';
  rotation: number;
  vRot: number;
}

export interface ScorePopup {
  active: boolean;
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface LevelBlueprint {
  index: number;
  code: string; // e.g., "1-1"
  name: string;
  theme: WorldTheme;
  cols: number;
  timeLimit: number;
  spawnCol: number;
  spawnRow: number;
  checkpointCol: number;
  flagCol: number;
  tiles: Uint8Array;
  enemies: Array<{
    kind: EnemyKind;
    col: number;
    row: number;
  }>;
  platforms: Array<{
    col: number;
    row: number;
    widthTiles: number;
    endCol: number;
    endRow: number;
    speed: number;
  }>;
}

export interface InputSnapshot {
  left: boolean;
  right: boolean;
  down: boolean;
  sprint: boolean;
  jumpHeld: boolean;
  jumpJustPressed: boolean;
  fireJustPressed: boolean;
}

export type GameEvent =
  | { type: 'jump'; big: boolean }
  | { type: 'land' }
  | { type: 'coin'; x: number; y: number }
  | { type: 'bump'; x: number; y: number }
  | { type: 'brick_break'; x: number; y: number }
  | { type: 'powerup_spawn'; x: number; y: number }
  | { type: 'powerup_collect'; kind: PickupKind; x: number; y: number }
  | { type: 'stomp'; x: number; y: number; points: number; combo: number }
  | { type: 'shell_kick'; x: number; y: number }
  | { type: 'enemy_ko'; x: number; y: number; points: number }
  | { type: 'fireball'; x: number; y: number }
  | { type: 'spring'; x: number; y: number }
  | { type: 'telegraph'; x: number; y: number }
  | { type: 'checkpoint'; x: number; y: number }
  | { type: 'hurt' }
  | { type: 'death' }
  | { type: 'flagpole'; bonus: number }
  | { type: 'stage_clear' };

export interface SimulationState {
  mode: GameMode;
  levelIndex: number;
  levelCode: string;
  levelName: string;
  theme: WorldTheme;
  cols: number;
  tiles: Uint8Array;
  player: PlayerState;
  enemies: EnemyEntity[];
  pickups: PickupEntity[];
  fireballs: FireballEntity[];
  platforms: MovingPlatform[];
  bumps: TileBump[];
  nextEntityId: number;
  score: number;
  bestScore: number;
  coins: number;
  lives: number;
  timeRemaining: number;
  elapsedRunTime: number;
  damageTaken: number;
  enemiesDefeated: number;
  checkpointCol: number;
  checkpointReached: boolean;
  flagCol: number;
  flagY: number;
  cameraX: number;
  trauma: number;
  hitstop: number;
  worldTime: number;
  highestUnlockedLevel: number;
  events: GameEvent[];
}

export interface HudSnapshot {
  mode: GameMode;
  score: number;
  bestScore: number;
  coins: number;
  lives: number;
  power: PowerState;
  starActive: boolean;
  levelIndex: number;
  levelCode: string;
  levelName: string;
  timeRemaining: number;
  progressPct: number;
  clearTime: number;
  damageTaken: number;
  enemiesDefeated: number;
  highestUnlockedLevel: number;
  hasNextLevel: boolean;
  muted: boolean;
}
