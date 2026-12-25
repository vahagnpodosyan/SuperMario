import { getLevelBlueprint, LEVELS } from './levels';
import {
  EnemyEntity,
  FireballEntity,
  InputSnapshot,
  LEVEL_ROWS,
  MovingPlatform,
  PickupEntity,
  PickupKind,
  PlayerState,
  PowerState,
  SimulationState,
  TILE_SIZE,
  TileType,
  WORLD_HEIGHT,
} from './types';

// Physics constants tuned for crisp classic Mario feel (easily clears 4-tile platforms)
export const GRAVITY = 1780;
export const MAX_FALL_SPEED = 880;
export const WALK_ACCEL = 1850;
export const AIR_ACCEL = 1320;
export const GROUND_FRICTION = 2100;
export const SKID_DECEL = 3200;
export const WALK_MAX_SPEED = 275;
export const SPRINT_MAX_SPEED = 410;
export const JUMP_VY = -830;
export const SPRINT_JUMP_VY = -880;
export const SPRING_VY = -1080;
export const STOMP_BOUNCE_VY = -490;
export const STOMP_HIGH_BOUNCE_VY = -760;
export const JUMP_CUT_FACTOR = 0.5;
export const COYOTE_TIME = 0.11;
export const JUMP_BUFFER_TIME = 0.12;

export const SMALL_W = 28;
export const SMALL_H = 34;
export const SUPER_W = 30;
export const SUPER_H = 52;

export function isSolidTile(tile: TileType): boolean {
  return (
    tile === TileType.Ground ||
    tile === TileType.Brick ||
    tile === TileType.QuestionCoin ||
    tile === TileType.QuestionPower ||
    tile === TileType.QuestionStar ||
    tile === TileType.QuestionOneUp ||
    tile === TileType.UsedBlock ||
    tile === TileType.HardBlock ||
    tile === TileType.PipeTopLeft ||
    tile === TileType.PipeTopRight ||
    tile === TileType.PipeBodyLeft ||
    tile === TileType.PipeBodyRight ||
    tile === TileType.Spring
  );
}

export function isOneWayTile(tile: TileType): boolean {
  return tile === TileType.Bridge;
}

export function getTileAt(state: SimulationState, col: number, row: number): TileType {
  if (col < 0 || col >= state.cols) return TileType.HardBlock;
  if (row < 0) return TileType.Empty;
  if (row >= LEVEL_ROWS) return TileType.Empty;
  return state.tiles[row * state.cols + col] as TileType;
}

export function setTileAt(
  state: SimulationState,
  col: number,
  row: number,
  tile: TileType
): void {
  if (col < 0 || col >= state.cols || row < 0 || row >= LEVEL_ROWS) return;
  state.tiles[row * state.cols + col] = tile;
}

export function createPlayer(spawnCol: number, spawnRow: number, power: PowerState): PlayerState {
  const w = power === 'small' ? SMALL_W : SUPER_W;
  const h = power === 'small' ? SMALL_H : SUPER_H;
  const bottomY = (spawnRow + 1) * TILE_SIZE;
  return {
    x: spawnCol * TILE_SIZE + (TILE_SIZE - w) * 0.5,
    y: bottomY - h,
    vx: 0,
    vy: 0,
    w,
    h,
    facing: 1,
    onGround: false,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    power,
    invulnTimer: 0,
    starTimer: 0,
    fireCooldown: 0,
    walkDist: 0,
    scaleX: 1,
    scaleY: 1,
    skidding: false,
    dead: false,
    deathTimer: 0,
    onFlagpole: false,
    flagSlideY: 0,
    flagScoreAwarded: false,
    victoryWalkTimer: 0,
    comboCount: 0,
    hitFlashTimer: 0,
  };
}

export function createSimulationState(options: {
  levelIndex?: number;
  mode?: SimulationState['mode'];
  bestScore?: number;
  highestUnlockedLevel?: number;
  carryScore?: number;
  carryCoins?: number;
  carryLives?: number;
  carryPower?: PowerState;
  useCheckpoint?: boolean;
}): SimulationState {
  const levelIndex = options.levelIndex ?? 0;
  const bp = getLevelBlueprint(levelIndex);
  const useCheckpoint = options.useCheckpoint ?? false;
  const spawnCol = useCheckpoint ? bp.checkpointCol : bp.spawnCol;
  const spawnRow = useCheckpoint ? 11 : bp.spawnRow;
  const power = options.carryPower ?? 'small';
  let nextId = 1;

  const enemies: EnemyEntity[] = bp.enemies.map((e) => {
    if (e.kind === 'chomper') {
      const baseY = e.row * TILE_SIZE;
      return {
        id: nextId++,
        kind: 'chomper',
        x: e.col * TILE_SIZE + TILE_SIZE - 16, // centered on 2-tile pipe
        y: baseY + 12,
        vx: 0,
        vy: 0,
        w: 32,
        h: 40,
        facing: -1,
        alive: true,
        koTimer: 0,
        koStyle: 'none',
        hitFlashTimer: 0,
        shellState: 'walking',
        shellGraceTimer: 0,
        hopTimer: 0,
        telegraphTimer: 0,
        baseY,
        chomperPhase: 'hidden',
        chomperTimer: 1.2 + (nextId % 3) * 0.45,
        animTime: 0,
      };
    }

    const w = e.kind === 'shellback' ? 32 : 30;
    const h = e.kind === 'shellback' ? 36 : 30;
    const bottomY = (e.row + 1) * TILE_SIZE;
    return {
      id: nextId++,
      kind: e.kind,
      x: e.col * TILE_SIZE + (TILE_SIZE - w) * 0.5,
      y: bottomY - h,
      vx: e.kind === 'hoppity' ? -55 : -78,
      vy: 0,
      w,
      h,
      facing: -1,
      alive: true,
      koTimer: 0,
      koStyle: 'none',
      hitFlashTimer: 0,
      shellState: 'walking',
      shellGraceTimer: 0,
      hopTimer: 1.3 + (nextId % 4) * 0.3,
      telegraphTimer: 0,
      baseY: bottomY - h,
      chomperPhase: 'hidden',
      chomperTimer: 0,
      animTime: 0,
    };
  });

  const platforms: MovingPlatform[] = bp.platforms.map((p) => ({
    id: nextId++,
    x: p.col * TILE_SIZE,
    y: p.row * TILE_SIZE,
    w: p.widthTiles * TILE_SIZE,
    h: 16,
    startX: p.col * TILE_SIZE,
    startY: p.row * TILE_SIZE,
    endX: p.endCol * TILE_SIZE,
    endY: p.endRow * TILE_SIZE,
    speed: p.speed,
    phase: 0,
    dx: 0,
    dy: 0,
  }));

  const player = createPlayer(spawnCol, spawnRow, power);

  return {
    mode: options.mode ?? 'title',
    levelIndex: bp.index,
    levelCode: bp.code,
    levelName: bp.name,
    theme: bp.theme,
    cols: bp.cols,
    tiles: new Uint8Array(bp.tiles),
    player,
    enemies,
    pickups: [],
    fireballs: [],
    platforms,
    bumps: [],
    nextEntityId: nextId,
    score: options.carryScore ?? 0,
    bestScore: options.bestScore ?? 0,
    coins: options.carryCoins ?? 0,
    lives: options.carryLives ?? 3,
    timeRemaining: bp.timeLimit,
    elapsedRunTime: 0,
    damageTaken: 0,
    enemiesDefeated: 0,
    checkpointCol: bp.checkpointCol,
    checkpointReached: useCheckpoint,
    flagCol: bp.flagCol,
    flagY: 3 * TILE_SIZE,
    cameraX: Math.max(0, player.x - TILE_SIZE * 5),
    trauma: 0,
    hitstop: 0,
    worldTime: 0,
    highestUnlockedLevel: options.highestUnlockedLevel ?? 0,
    events: [],
  };
}

export function aabbOverlap(
  ax: number,
  ay: number,
  aw: number,
  ah: number,
  bx: number,
  by: number,
  bw: number,
  bh: number
): boolean {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

export function calculateStompPoints(combo: number): number {
  const table = [200, 400, 800, 1000, 2000, 4000];
  return table[Math.min(Math.max(0, combo - 1), table.length - 1)];
}

export function calculateFlagpoleBonus(playerBottomY: number): number {
  const topY = 3 * TILE_SIZE;
  const bottomY = 12 * TILE_SIZE;
  const ratio = Math.max(0, Math.min(1, 1 - (playerBottomY - topY) / (bottomY - topY)));
  if (ratio > 0.85) return 5000;
  if (ratio > 0.65) return 2000;
  if (ratio > 0.4) return 800;
  if (ratio > 0.2) return 400;
  return 100;
}

export function addScore(state: SimulationState, points: number): void {
  state.score += points;
  if (state.score > state.bestScore) {
    state.bestScore = state.score;
  }
}

export function addCoins(state: SimulationState, count: number): void {
  state.coins += count;
  while (state.coins >= 100) {
    state.coins -= 100;
    state.lives = Math.min(9, state.lives + 1);
    state.events.push({
      type: 'powerup_collect',
      kind: 'oneup',
      x: state.player.x + state.player.w * 0.5,
      y: state.player.y,
    });
  }
}

export function setPlayerPower(player: PlayerState, nextPower: PowerState): void {
  const bottom = player.y + player.h;
  const centerX = player.x + player.w * 0.5;
  player.power = nextPower;
  player.w = nextPower === 'small' ? SMALL_W : SUPER_W;
  player.h = nextPower === 'small' ? SMALL_H : SUPER_H;
  player.x = centerX - player.w * 0.5;
  player.y = bottom - player.h;
}

function spawnPickupFromBlock(state: SimulationState, col: number, row: number, kind: PickupKind): void {
  const x = col * TILE_SIZE + 5;
  const startY = row * TILE_SIZE;
  const targetY = (row - 1) * TILE_SIZE + 8;
  state.pickups.push({
    id: state.nextEntityId++,
    kind,
    x,
    y: startY,
    vx: kind === 'flower' ? 0 : 105,
    vy: 0,
    w: 30,
    h: 32,
    emergeY: targetY,
    emerging: true,
    collected: false,
    animTime: 0,
  });
  state.events.push({
    type: 'powerup_spawn',
    x: col * TILE_SIZE + TILE_SIZE * 0.5,
    y: row * TILE_SIZE,
  });
}

function bumpTileFromBelow(state: SimulationState, col: number, row: number): void {
  const tile = getTileAt(state, col, row);
  const cx = col * TILE_SIZE + TILE_SIZE * 0.5;
  const cy = row * TILE_SIZE + TILE_SIZE * 0.5;

  // Knock any enemy standing right above the bumped tile!
  for (const enemy of state.enemies) {
    if (!enemy.alive || enemy.kind === 'chomper') continue;
    if (
      aabbOverlap(
        enemy.x,
        enemy.y,
        enemy.w,
        enemy.h,
        col * TILE_SIZE - 4,
        (row - 1) * TILE_SIZE - 4,
        TILE_SIZE + 8,
        TILE_SIZE + 8
      )
    ) {
      enemy.alive = false;
      enemy.koStyle = 'flip';
      enemy.koTimer = 0.55;
      enemy.vy = -340;
      enemy.vx = enemy.facing * -80;
      state.enemiesDefeated += 1;
      addScore(state, 200);
      state.events.push({ type: 'enemy_ko', x: enemy.x + enemy.w * 0.5, y: enemy.y, points: 200 });
    }
  }

  if (tile === TileType.QuestionCoin) {
    setTileAt(state, col, row, TileType.UsedBlock);
    state.bumps.push({ col, row, timer: 0.16 });
    addCoins(state, 1);
    addScore(state, 100);
    state.events.push({ type: 'coin', x: cx, y: (row - 1) * TILE_SIZE + 16 });
    return;
  }

  if (tile === TileType.QuestionPower) {
    setTileAt(state, col, row, TileType.UsedBlock);
    state.bumps.push({ col, row, timer: 0.16 });
    const kind: PickupKind = state.player.power === 'small' ? 'mushroom' : 'flower';
    spawnPickupFromBlock(state, col, row, kind);
    return;
  }

  if (tile === TileType.QuestionStar) {
    setTileAt(state, col, row, TileType.UsedBlock);
    state.bumps.push({ col, row, timer: 0.16 });
    spawnPickupFromBlock(state, col, row, 'star');
    return;
  }

  if (tile === TileType.QuestionOneUp) {
    setTileAt(state, col, row, TileType.UsedBlock);
    state.bumps.push({ col, row, timer: 0.16 });
    spawnPickupFromBlock(state, col, row, 'oneup');
    return;
  }

  if (tile === TileType.Brick) {
    if (state.player.power !== 'small') {
      setTileAt(state, col, row, TileType.Empty);
      addScore(state, 50);
      state.hitstop = Math.max(state.hitstop, 0.032);
      state.trauma = Math.min(1, state.trauma + 0.25);
      state.events.push({ type: 'brick_break', x: cx, y: cy });
    } else {
      state.bumps.push({ col, row, timer: 0.15 });
      state.events.push({ type: 'bump', x: cx, y: cy });
    }
    return;
  }

  state.events.push({ type: 'bump', x: cx, y: cy });
}

function resolveEntityTileX(
  state: SimulationState,
  ent: { x: number; y: number; w: number; h: number; vx: number }
): boolean {
  let hitWall = false;
  const topRow = Math.floor((ent.y + 3) / TILE_SIZE);
  const bottomRow = Math.floor((ent.y + ent.h - 3) / TILE_SIZE);

  if (ent.vx > 0) {
    const rightCol = Math.floor((ent.x + ent.w) / TILE_SIZE);
    for (let r = topRow; r <= bottomRow; r++) {
      if (isSolidTile(getTileAt(state, rightCol, r))) {
        ent.x = rightCol * TILE_SIZE - ent.w;
        ent.vx = 0;
        hitWall = true;
        break;
      }
    }
  } else if (ent.vx < 0) {
    const leftCol = Math.floor(ent.x / TILE_SIZE);
    for (let r = topRow; r <= bottomRow; r++) {
      if (isSolidTile(getTileAt(state, leftCol, r))) {
        ent.x = (leftCol + 1) * TILE_SIZE;
        ent.vx = 0;
        hitWall = true;
        break;
      }
    }
  }
  return hitWall;
}

function updatePlatforms(state: SimulationState, dt: number): void {
  for (const p of state.platforms) {
    const dist = Math.hypot(p.endX - p.startX, p.endY - p.startY);
    if (dist < 1) {
      p.dx = 0;
      p.dy = 0;
      continue;
    }
    const prevX = p.x;
    const prevY = p.y;
    const angularSpeed = (p.speed / dist) * Math.PI;
    p.phase += angularSpeed * dt;
    const t = 0.5 - 0.5 * Math.cos(p.phase);
    p.x = p.startX + (p.endX - p.startX) * t;
    p.y = p.startY + (p.endY - p.startY) * t;
    p.dx = p.x - prevX;
    p.dy = p.y - prevY;
  }
}

export function damagePlayer(state: SimulationState): void {
  const player = state.player;
  if (player.dead || player.invulnTimer > 0 || player.starTimer > 0 || player.onFlagpole) return;

  state.damageTaken += 1;

  if (player.power !== 'small') {
    setPlayerPower(player, 'small');
    player.invulnTimer = 2.0;
    player.hitFlashTimer = 0.08;
    state.hitstop = Math.max(state.hitstop, 0.055);
    state.trauma = Math.min(1, state.trauma + 0.45);
    state.events.push({ type: 'hurt' });
    return;
  }

  killPlayer(state);
}

export function killPlayer(state: SimulationState): void {
  const player = state.player;
  if (player.dead) return;
  player.dead = true;
  player.deathTimer = 0.95;
  player.vx = 0;
  player.vy = -520;
  player.onGround = false;
  player.hitFlashTimer = 0.1;
  state.hitstop = Math.max(state.hitstop, 0.06);
  state.trauma = Math.min(1, state.trauma + 0.55);
  state.events.push({ type: 'death' });
}

function updatePlayer(state: SimulationState, input: InputSnapshot, dt: number): void {
  const p = state.player;

  // Recover squash/stretch smoothly
  p.scaleX += (1 - p.scaleX) * Math.min(1, dt * 16);
  p.scaleY += (1 - p.scaleY) * Math.min(1, dt * 16);
  if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
  if (p.starTimer > 0) p.starTimer = Math.max(0, p.starTimer - dt);
  if (p.fireCooldown > 0) p.fireCooldown = Math.max(0, p.fireCooldown - dt);
  if (p.hitFlashTimer > 0) p.hitFlashTimer = Math.max(0, p.hitFlashTimer - dt);

  // Death arc transition before respawning or triggering Game Over
  if (p.dead) {
    p.vy = Math.min(MAX_FALL_SPEED, p.vy + GRAVITY * dt);
    p.y += p.vy * dt;
    p.deathTimer -= dt;
    if (p.deathTimer <= 0) {
      state.lives -= 1;
      if (state.lives <= 0) {
        state.mode = 'defeat';
      } else {
        // Respawn cleanly at checkpoint or start
        const respawn = createSimulationState({
          levelIndex: state.levelIndex,
          mode: 'playing',
          bestScore: state.bestScore,
          highestUnlockedLevel: state.highestUnlockedLevel,
          carryScore: state.score,
          carryCoins: state.coins,
          carryLives: state.lives,
          carryPower: 'small',
          useCheckpoint: state.checkpointReached,
        });
        Object.assign(state, respawn);
      }
    }
    return;
  }

  // Flagpole victory sequence
  if (p.onFlagpole) {
    const baseFlagY = 12 * TILE_SIZE - p.h;
    if (p.y < baseFlagY) {
      p.y = Math.min(baseFlagY, p.y + 260 * dt);
      state.flagY = Math.min(11 * TILE_SIZE, state.flagY + 260 * dt);
      p.vx = 0;
      p.vy = 0;
    } else {
      p.victoryWalkTimer += dt;
      p.vx = 135;
      p.x += p.vx * dt;
      p.walkDist += Math.abs(p.vx * dt);
      p.facing = 1;
      if (p.victoryWalkTimer >= 0.85) {
        // Time bonus + advance highest unlocked world
        const timeBonus = Math.floor(state.timeRemaining) * 10;
        addScore(state, timeBonus);
        if (state.levelIndex + 1 < LEVELS.length) {
          state.highestUnlockedLevel = Math.max(state.highestUnlockedLevel, state.levelIndex + 1);
        }
        state.mode = 'victory';
        state.events.push({ type: 'stage_clear' });
      }
    }
    return;
  }

  // Horizontal movement with inertia & skid
  const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const maxSpeed = input.sprint ? SPRINT_MAX_SPEED : WALK_MAX_SPEED;
  const accel = p.onGround ? WALK_ACCEL : AIR_ACCEL;

  p.skidding = false;
  if (moveDir !== 0) {
    p.facing = moveDir > 0 ? 1 : -1;
    if (p.onGround && p.vx !== 0 && Math.sign(p.vx) !== moveDir) {
      p.skidding = Math.abs(p.vx) > 90;
      p.vx += moveDir * SKID_DECEL * dt;
    } else {
      p.vx += moveDir * accel * dt;
    }
    if (Math.abs(p.vx) > maxSpeed) {
      // Smoothly damp excess speed if sprint released
      p.vx += (Math.sign(p.vx) * maxSpeed - p.vx) * Math.min(1, dt * 10);
    }
  } else if (p.onGround) {
    const decel = GROUND_FRICTION * dt;
    if (Math.abs(p.vx) <= decel) {
      p.vx = 0;
    } else {
      p.vx -= Math.sign(p.vx) * decel;
    }
  } else {
    // Gentle air drag
    p.vx *= Math.pow(0.88, dt * 10);
  }

  // Jump buffer & coyote timers
  if (input.jumpJustPressed) {
    p.jumpBufferTimer = JUMP_BUFFER_TIME;
  } else if (p.jumpBufferTimer > 0) {
    p.jumpBufferTimer = Math.max(0, p.jumpBufferTimer - dt);
  }

  if (p.onGround) {
    p.coyoteTimer = COYOTE_TIME;
    p.comboCount = 0;
  } else if (p.coyoteTimer > 0) {
    p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
  }

  // Execute buffered jump if grounded or within coyote time
  if (p.jumpBufferTimer > 0 && p.coyoteTimer > 0) {
    const sprinting = Math.abs(p.vx) > WALK_MAX_SPEED + 20;
    p.vy = sprinting ? SPRINT_JUMP_VY : JUMP_VY;
    p.onGround = false;
    p.coyoteTimer = 0;
    p.jumpBufferTimer = 0;
    p.scaleX = 0.84;
    p.scaleY = 1.18;
    state.events.push({ type: 'jump', big: p.power !== 'small' });
  }

  // Variable jump height cut when jump is released early while ascending
  if (!input.jumpHeld && p.vy < -220) {
    p.vy *= Math.pow(JUMP_CUT_FACTOR, dt * 24);
  }

  // Fireball attack (Fire Dodo)
  if (input.fireJustPressed && p.power === 'fire' && p.fireCooldown <= 0 && state.fireballs.length < 3) {
    p.fireCooldown = 0.24;
    const fx = p.facing > 0 ? p.x + p.w + 2 : p.x - 10;
    const fy = p.y + p.h * 0.42;
    state.fireballs.push({
      id: state.nextEntityId++,
      x: fx,
      y: fy,
      vx: p.facing * 470,
      vy: 90,
      radius: 7,
      alive: true,
      bounces: 0,
      life: 2.2,
    });
    state.events.push({ type: 'fireball', x: fx, y: fy });
  }

  // Gravity
  p.vy = Math.min(MAX_FALL_SPEED, p.vy + GRAVITY * dt);

  // Move X & resolve tile collisions
  p.x += p.vx * dt;
  if (p.x < 0) {
    p.x = 0;
    p.vx = 0;
  }
  const maxWorldX = state.cols * TILE_SIZE - p.w;
  if (p.x > maxWorldX) {
    p.x = maxWorldX;
    p.vx = 0;
  }
  resolveEntityTileX(state, p);

  // Move Y & resolve solid + one-way + moving platforms
  const wasOnGround = p.onGround;
  const prevBottom = p.y + p.h;
  p.y += p.vy * dt;
  p.onGround = false;

  const leftCol = Math.floor((p.x + 3) / TILE_SIZE);
  const rightCol = Math.floor((p.x + p.w - 3) / TILE_SIZE);

  if (p.vy >= 0) {
    const bottomRow = Math.floor((p.y + p.h) / TILE_SIZE);
    for (let c = leftCol; c <= rightCol; c++) {
      const tile = getTileAt(state, c, bottomRow);
      if (isSolidTile(tile)) {
        p.y = bottomRow * TILE_SIZE - p.h;
        if (tile === TileType.Spring) {
          p.vy = SPRING_VY;
          p.onGround = false;
          p.scaleX = 0.78;
          p.scaleY = 1.28;
          state.events.push({ type: 'spring', x: p.x + p.w * 0.5, y: p.y + p.h });
        } else {
          p.vy = 0;
          p.onGround = true;
        }
        break;
      }
      if (isOneWayTile(tile)) {
        const tileTop = bottomRow * TILE_SIZE;
        if (prevBottom <= tileTop + 6) {
          p.y = tileTop - p.h;
          p.vy = 0;
          p.onGround = true;
          break;
        }
      }
    }

    // Moving platforms (one-way landing + carry horizontal/vertical delta)
    if (!p.onGround && p.vy >= 0) {
      for (const plat of state.platforms) {
        if (
          p.x + p.w - 4 > plat.x &&
          p.x + 4 < plat.x + plat.w &&
          prevBottom <= plat.y + 8 &&
          p.y + p.h >= plat.y
        ) {
          p.y = plat.y - p.h;
          p.vy = 0;
          p.onGround = true;
          p.x += plat.dx;
          p.y += plat.dy;
          break;
        }
      }
    }
  } else if (p.vy < 0) {
    const topRow = Math.floor(p.y / TILE_SIZE);
    let bumpedCol = -1;
    let bestDist = Infinity;
    const playerCenterX = p.x + p.w * 0.5;
    for (let c = leftCol; c <= rightCol; c++) {
      const tile = getTileAt(state, c, topRow);
      if (isSolidTile(tile)) {
        const tileCenterX = c * TILE_SIZE + TILE_SIZE * 0.5;
        const d = Math.abs(playerCenterX - tileCenterX);
        if (d < bestDist) {
          bestDist = d;
          bumpedCol = c;
        }
      }
    }
    if (bumpedCol !== -1) {
      p.y = (topRow + 1) * TILE_SIZE;
      p.vy = 40;
      bumpTileFromBelow(state, bumpedCol, topRow);
    }
  }

  if (p.onGround && !wasOnGround) {
    p.scaleX = 1.22;
    p.scaleY = 0.78;
    state.events.push({ type: 'land' });
  }

  if (p.onGround) {
    p.walkDist += Math.abs(p.vx * dt);
  }

  // Collect floating coins overlapped by player
  const cLeft = Math.floor(p.x / TILE_SIZE);
  const cRight = Math.floor((p.x + p.w) / TILE_SIZE);
  const rTop = Math.floor(p.y / TILE_SIZE);
  const rBot = Math.floor((p.y + p.h) / TILE_SIZE);
  for (let r = rTop; r <= rBot; r++) {
    for (let c = cLeft; c <= cRight; c++) {
      if (getTileAt(state, c, r) === TileType.Coin) {
        setTileAt(state, c, r, TileType.Empty);
        addCoins(state, 1);
        addScore(state, 100);
        state.events.push({
          type: 'coin',
          x: c * TILE_SIZE + TILE_SIZE * 0.5,
          y: r * TILE_SIZE + TILE_SIZE * 0.5,
        });
      }
    }
  }

  // Checkpoint activation
  if (!state.checkpointReached && p.x + p.w >= state.checkpointCol * TILE_SIZE) {
    state.checkpointReached = true;
    addScore(state, 500);
    state.events.push({
      type: 'checkpoint',
      x: state.checkpointCol * TILE_SIZE + 20,
      y: 10 * TILE_SIZE,
    });
  }

  // Flagpole trigger
  const flagX = state.flagCol * TILE_SIZE + 16;
  if (p.x + p.w >= flagX && p.x <= flagX + 18 && p.y + p.h >= 2 * TILE_SIZE) {
    p.onFlagpole = true;
    p.x = flagX - p.w * 0.5;
    p.vx = 0;
    p.vy = 0;
    const bonus = calculateFlagpoleBonus(p.y + p.h);
    addScore(state, bonus);
    state.events.push({ type: 'flagpole', bonus });
    return;
  }

  // Pit death
  if (p.y > WORLD_HEIGHT + 40) {
    killPlayer(state);
  }
}

function updatePickups(state: SimulationState, dt: number): void {
  const p = state.player;
  for (const item of state.pickups) {
    if (item.collected) continue;
    item.animTime += dt;

    if (item.emerging) {
      item.y -= 75 * dt;
      if (item.y <= item.emergeY) {
        item.y = item.emergeY;
        item.emerging = false;
        if (item.kind === 'star') item.vy = -380;
      }
      continue;
    }

    if (item.kind !== 'flower') {
      item.vy = Math.min(MAX_FALL_SPEED, item.vy + GRAVITY * 0.85 * dt);
      item.x += item.vx * dt;
      const hitWall = resolveEntityTileX(state, item);
      if (hitWall) {
        item.vx = item.vx === 0 ? -105 : -item.vx;
      }

      item.y += item.vy * dt;
      const lCol = Math.floor((item.x + 2) / TILE_SIZE);
      const rCol = Math.floor((item.x + item.w - 2) / TILE_SIZE);
      const bRow = Math.floor((item.y + item.h) / TILE_SIZE);
      for (let c = lCol; c <= rCol; c++) {
        const t = getTileAt(state, c, bRow);
        if (isSolidTile(t) || isOneWayTile(t)) {
          item.y = bRow * TILE_SIZE - item.h;
          item.vy = item.kind === 'star' ? -430 : 0;
          break;
        }
      }
      if (item.y > WORLD_HEIGHT + 60) {
        item.collected = true;
        continue;
      }
    }

    // Collect check
    if (!p.dead && aabbOverlap(p.x, p.y, p.w, p.h, item.x, item.y, item.w, item.h)) {
      item.collected = true;
      if (item.kind === 'mushroom') {
        if (p.power === 'small') setPlayerPower(p, 'super');
        addScore(state, 1000);
      } else if (item.kind === 'flower') {
        setPlayerPower(p, 'fire');
        addScore(state, 1000);
      } else if (item.kind === 'star') {
        p.starTimer = 8.5;
        addScore(state, 1000);
      } else if (item.kind === 'oneup') {
        state.lives = Math.min(9, state.lives + 1);
        addScore(state, 1000);
      }
      state.events.push({
        type: 'powerup_collect',
        kind: item.kind,
        x: item.x + item.w * 0.5,
        y: item.y,
      });
    }
  }
  state.pickups = state.pickups.filter((i) => !i.collected);
}

function updateFireballs(state: SimulationState, dt: number): void {
  for (const fb of state.fireballs) {
    if (!fb.alive) continue;
    fb.life -= dt;
    if (fb.life <= 0) {
      fb.alive = false;
      continue;
    }

    fb.vy = Math.min(620, fb.vy + GRAVITY * 0.72 * dt);
    fb.x += fb.vx * dt;
    const hitCol = Math.floor((fb.x + (fb.vx > 0 ? fb.radius : -fb.radius)) / TILE_SIZE);
    const midRow = Math.floor(fb.y / TILE_SIZE);
    if (isSolidTile(getTileAt(state, hitCol, midRow))) {
      fb.alive = false;
      continue;
    }

    fb.y += fb.vy * dt;
    const botRow = Math.floor((fb.y + fb.radius) / TILE_SIZE);
    const curCol = Math.floor(fb.x / TILE_SIZE);
    const tile = getTileAt(state, curCol, botRow);
    if (fb.vy > 0 && (isSolidTile(tile) || isOneWayTile(tile))) {
      fb.y = botRow * TILE_SIZE - fb.radius;
      fb.vy = -340;
      fb.bounces += 1;
      if (fb.bounces > 5) fb.alive = false;
    }

    // Check enemy hit
    for (const enemy of state.enemies) {
      if (!enemy.alive) continue;
      if (enemy.kind === 'chomper' && enemy.chomperPhase === 'hidden') continue;
      if (
        aabbOverlap(
          fb.x - fb.radius,
          fb.y - fb.radius,
          fb.radius * 2,
          fb.radius * 2,
          enemy.x,
          enemy.y,
          enemy.w,
          enemy.h
        )
      ) {
        fb.alive = false;
        enemy.alive = false;
        enemy.koStyle = 'flip';
        enemy.koTimer = 0.45;
        enemy.vy = -300;
        enemy.vx = Math.sign(fb.vx) * 110;
        enemy.hitFlashTimer = 0.06;
        state.enemiesDefeated += 1;
        addScore(state, 200);
        state.hitstop = Math.max(state.hitstop, 0.03);
        state.events.push({
          type: 'enemy_ko',
          x: enemy.x + enemy.w * 0.5,
          y: enemy.y + enemy.h * 0.5,
          points: 200,
        });
        break;
      }
    }
  }
  state.fireballs = state.fireballs.filter((f) => f.alive);
}

function updateEnemies(state: SimulationState, input: InputSnapshot, dt: number): void {
  const p = state.player;
  const activeMinX = state.cameraX - TILE_SIZE * 6;
  const activeMaxX = state.cameraX + TILE_SIZE * 34;

  for (const e of state.enemies) {
    e.animTime += dt;
    if (e.hitFlashTimer > 0) e.hitFlashTimer = Math.max(0, e.hitFlashTimer - dt);
    if (e.shellGraceTimer > 0) e.shellGraceTimer = Math.max(0, e.shellGraceTimer - dt);

    // KO transition animations (squash dissolve or knockback flip arc)
    if (!e.alive) {
      e.koTimer -= dt;
      if (e.koStyle === 'flip') {
        e.vy = Math.min(MAX_FALL_SPEED, e.vy + GRAVITY * dt);
        e.x += e.vx * dt;
        e.y += e.vy * dt;
      }
      continue;
    }

    // Wake enemies when near camera viewport
    if (e.x < activeMinX || e.x > activeMaxX) continue;

    // Archetype 4: Pipe Chomper (Area-Denial Ambush with explicit telegraph!)
    if (e.kind === 'chomper') {
      const playerCloseToPipe =
        Math.abs(p.x + p.w * 0.5 - (e.x + e.w * 0.5)) < TILE_SIZE * 1.45 &&
        p.y + p.h <= e.baseY + 8;

      e.chomperTimer -= dt;
      if (e.chomperPhase === 'hidden') {
        e.y = e.baseY + 14;
        if (e.chomperTimer <= 0 && !playerCloseToPipe) {
          e.chomperPhase = 'telegraph';
          e.chomperTimer = 0.45;
          state.events.push({ type: 'telegraph', x: e.x + e.w * 0.5, y: e.baseY });
        }
      } else if (e.chomperPhase === 'telegraph') {
        e.y = e.baseY + 4;
        if (e.chomperTimer <= 0) {
          e.chomperPhase = 'rising';
          e.chomperTimer = 0.45;
        }
      } else if (e.chomperPhase === 'rising') {
        e.y = Math.max(e.baseY - e.h + 4, e.y - 95 * dt);
        if (e.y <= e.baseY - e.h + 4) {
          e.chomperPhase = 'exposed';
          e.chomperTimer = 1.4;
        }
      } else if (e.chomperPhase === 'exposed') {
        if (e.chomperTimer <= 0) {
          e.chomperPhase = 'lowering';
          e.chomperTimer = 0.5;
        }
      } else if (e.chomperPhase === 'lowering') {
        e.y = Math.min(e.baseY + 14, e.y + 95 * dt);
        if (e.y >= e.baseY + 14) {
          e.chomperPhase = 'hidden';
          e.chomperTimer = 1.6;
        }
      }
    } else {
      // Grounded / Hopping enemy archetypes
      if (e.kind === 'hoppity') {
        // Archetype 3: Hoppity (Telegraphed rhythmic jumper!)
        if (e.telegraphTimer > 0) {
          e.vx = 0;
          e.telegraphTimer -= dt;
          if (e.telegraphTimer <= 0) {
            e.facing = p.x < e.x ? -1 : 1;
            e.vx = e.facing * 135;
            e.vy = -510;
            e.hopTimer = 1.65;
          }
        } else {
          e.hopTimer -= dt;
          if (e.hopTimer <= 0 && e.vy === 0) {
            e.telegraphTimer = 0.36;
            e.vx = 0;
            state.events.push({ type: 'telegraph', x: e.x + e.w * 0.5, y: e.y });
          }
        }
      }

      e.vy = Math.min(MAX_FALL_SPEED, e.vy + GRAVITY * dt);
      const prevVx = e.vx;
      e.x += e.vx * dt;

      const hitWall = resolveEntityTileX(state, e);
      if (hitWall) {
        const bounceSpeed =
          e.kind === 'shellback' && e.shellState === 'sliding_shell'
            ? 380
            : Math.abs(prevVx) || 78;
        e.facing = prevVx > 0 ? -1 : 1;
        e.vx = e.facing * bounceSpeed;
      }

      e.y += e.vy * dt;
      let onFloor = false;
      const lCol = Math.floor((e.x + 2) / TILE_SIZE);
      const rCol = Math.floor((e.x + e.w - 2) / TILE_SIZE);
      const bRow = Math.floor((e.y + e.h) / TILE_SIZE);
      for (let c = lCol; c <= rCol; c++) {
        const t = getTileAt(state, c, bRow);
        if (isSolidTile(t) || isOneWayTile(t)) {
          e.y = bRow * TILE_SIZE - e.h;
          e.vy = 0;
          onFloor = true;
          break;
        }
      }

      // Archetype 2 (Shellback walking) smartly turns around at ledges so it patrols safely!
      if (onFloor && e.kind === 'shellback' && e.shellState === 'walking') {
        const probeX = e.facing > 0 ? e.x + e.w + 4 : e.x - 4;
        const probeCol = Math.floor(probeX / TILE_SIZE);
        const underTile = getTileAt(state, probeCol, bRow);
        if (!isSolidTile(underTile) && !isOneWayTile(underTile)) {
          e.facing = e.facing > 0 ? -1 : 1;
          e.vx = e.facing * 78;
        }
      }

      // Hoppity lands back to steady pace
      if (onFloor && e.kind === 'hoppity' && e.telegraphTimer <= 0 && Math.abs(e.vx) > 70) {
        e.vx = e.facing * 55;
      }

      // Pit cleanup
      if (e.y > WORLD_HEIGHT + 80) {
        e.alive = false;
        e.koTimer = 0;
        continue;
      }

      // Sliding Shellback bowls through other enemies!
      if (e.kind === 'shellback' && e.shellState === 'sliding_shell') {
        for (const other of state.enemies) {
          if (other.id === e.id || !other.alive) continue;
          if (other.kind === 'chomper' && other.chomperPhase === 'hidden') continue;
          if (aabbOverlap(e.x, e.y, e.w, e.h, other.x, other.y, other.w, other.h)) {
            other.alive = false;
            other.koStyle = 'flip';
            other.koTimer = 0.5;
            other.vy = -340;
            other.vx = Math.sign(e.vx) * 140;
            other.hitFlashTimer = 0.06;
            state.enemiesDefeated += 1;
            addScore(state, 400);
            state.hitstop = Math.max(state.hitstop, 0.032);
            state.trauma = Math.min(1, state.trauma + 0.18);
            state.events.push({
              type: 'enemy_ko',
              x: other.x + other.w * 0.5,
              y: other.y,
              points: 400,
            });
          }
        }
      }
    }

    // Player vs Enemy interaction
    if (p.dead || p.onFlagpole) continue;
    if (e.kind === 'chomper' && (e.chomperPhase === 'hidden' || e.chomperPhase === 'telegraph')) {
      continue;
    }

    const padX = 3;
    const padY = 0;
    if (
      !aabbOverlap(
        p.x + padX,
        p.y + padY,
        p.w - padX * 2,
        p.h - padY * 2,
        e.x + padX,
        e.y + padY,
        e.w - padX * 2,
        e.h - padY * 2
      )
    ) {
      continue;
    }

    // Starman plows straight through any enemy!
    if (p.starTimer > 0) {
      e.alive = false;
      e.koStyle = 'flip';
      e.koTimer = 0.5;
      e.vy = -360;
      e.vx = p.facing * 160;
      e.hitFlashTimer = 0.06;
      state.enemiesDefeated += 1;
      addScore(state, 400);
      state.hitstop = Math.max(state.hitstop, 0.03);
      state.trauma = Math.min(1, state.trauma + 0.2);
      state.events.push({ type: 'enemy_ko', x: e.x + e.w * 0.5, y: e.y, points: 400 });
      continue;
    }

    // Idle shell kick (safe to touch from sides!)
    if (e.kind === 'shellback' && e.shellState === 'idle_shell') {
      if (e.shellGraceTimer > 0) continue;
      e.shellState = 'sliding_shell';
      e.facing = p.x + p.w * 0.5 < e.x + e.w * 0.5 ? 1 : -1;
      e.vx = e.facing * 380;
      e.shellGraceTimer = 0.16;
      addScore(state, 200);
      state.hitstop = Math.max(state.hitstop, 0.035);
      state.events.push({ type: 'shell_kick', x: e.x + e.w * 0.5, y: e.y + e.h * 0.5 });
      continue;
    }

    // Check stomp from above (except spiky Pipe Chomper)
    const playerBottom = p.y + p.h;
    const isStomp = e.kind !== 'chomper' && p.vy > 0 && playerBottom - p.vy * dt <= e.y + e.h * 0.58;

    if (isStomp) {
      p.comboCount += 1;
      const pts = calculateStompPoints(p.comboCount);
      addScore(state, pts);
      p.vy = input.jumpHeld ? STOMP_HIGH_BOUNCE_VY : STOMP_BOUNCE_VY;
      p.scaleX = 1.24;
      p.scaleY = 0.78;
      state.hitstop = Math.max(state.hitstop, 0.045);
      state.trauma = Math.min(1, state.trauma + 0.22);

      if (e.kind === 'shellback' && e.shellState === 'walking') {
        e.shellState = 'idle_shell';
        e.vx = 0;
        e.h = 26;
        e.y += 10;
        e.shellGraceTimer = 0.2;
        e.hitFlashTimer = 0.06;
      } else if (e.kind === 'shellback' && e.shellState === 'sliding_shell') {
        e.shellState = 'idle_shell';
        e.vx = 0;
        e.shellGraceTimer = 0.2;
      } else {
        e.alive = false;
        e.koStyle = 'squash';
        e.koTimer = 0.38;
        e.vx = 0;
        e.hitFlashTimer = 0.06;
        state.enemiesDefeated += 1;
      }

      state.events.push({
        type: 'stomp',
        x: e.x + e.w * 0.5,
        y: e.y,
        points: pts,
        combo: p.comboCount,
      });
    } else if (e.shellGraceTimer <= 0) {
      damagePlayer(state);
    }
  }

  state.enemies = state.enemies.filter((e) => e.alive || e.koTimer > 0);
}

export function stepSimulation(
  state: SimulationState,
  input: InputSnapshot,
  rawDt: number,
  viewportWorldWidth: number
): void {
  const dt = Math.min(Math.max(rawDt, 0), 0.05);
  state.events.length = 0;
  state.worldTime += dt;

  // Decay trauma in real time even during hitstop
  state.trauma = Math.max(0, state.trauma - dt * 1.9);

  if (state.mode !== 'playing') {
    return;
  }

  // Hitstop freezes simulation physics while camera shake & flashes remain crisp
  if (state.hitstop > 0) {
    state.hitstop = Math.max(0, state.hitstop - dt);
    return;
  }

  // Advance run timer
  if (!state.player.dead && !state.player.onFlagpole) {
    state.elapsedRunTime += dt;
    state.timeRemaining = Math.max(0, state.timeRemaining - dt);
    if (state.timeRemaining <= 0) {
      killPlayer(state);
    }
  }

  // Update block bump animations
  for (const b of state.bumps) {
    b.timer -= dt;
  }
  state.bumps = state.bumps.filter((b) => b.timer > 0);

  updatePlatforms(state, dt);
  updatePlayer(state, input, dt);
  updatePickups(state, dt);
  updateFireballs(state, dt);
  updateEnemies(state, input, dt);

  // Smooth camera lead tracking
  const targetCam = state.player.x - viewportWorldWidth * 0.36;
  const maxCam = Math.max(0, state.cols * TILE_SIZE - viewportWorldWidth);
  const clampedTarget = Math.max(0, Math.min(maxCam, targetCam));
  state.cameraX += (clampedTarget - state.cameraX) * Math.min(1, dt * 8.5);
}
