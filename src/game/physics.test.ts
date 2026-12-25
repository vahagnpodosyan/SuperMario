import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS } from './levels';
import {
  calculateFlagpoleBonus,
  calculateStompPoints,
  createSimulationState,
  getTileAt,
  isSolidTile,
  setPlayerPower,
  stepSimulation,
} from './physics';
import { InputSnapshot, TILE_SIZE, TileType, WORLD_HEIGHT } from './types';

const IDLE_INPUT: InputSnapshot = {
  left: false,
  right: false,
  down: false,
  sprint: false,
  jumpHeld: false,
  jumpJustPressed: false,
  fireJustPressed: false,
};

function runFrames(
  state: ReturnType<typeof createSimulationState>,
  frames: number,
  input: InputSnapshot = IDLE_INPUT,
  dt = 1 / 60
): void {
  for (let i = 0; i < frames; i++) {
    const frameInput = i === 0 ? input : { ...input, jumpJustPressed: false, fireJustPressed: false };
    stepSimulation(state, frameInput, dt, 960);
  }
}

test('all 3 worlds have safe spawn ground, flagpole, and >=3 enemy archetypes', () => {
  assert.equal(LEVELS.length, 3);
  for (const level of LEVELS) {
    const state = createSimulationState({ levelIndex: level.index, mode: 'playing' });
    // Solid floor under spawn and adjacent tile
    assert.equal(isSolidTile(getTileAt(state, level.spawnCol, level.spawnRow + 1)), true);
    assert.equal(isSolidTile(getTileAt(state, level.spawnCol + 1, level.spawnRow + 1)), true);
    // Survives 4 seconds with zero input
    runFrames(state, 240, IDLE_INPUT);
    assert.equal(state.player.dead, false, `Level ${level.code} killed idle player`);
    assert.equal(state.mode, 'playing');

    const kinds = new Set(level.enemies.map((e) => e.kind));
    assert.ok(kinds.size >= 3, `Level ${level.code} needs >=3 enemy archetypes`);
    assert.ok(level.flagCol > level.checkpointCol && level.flagCol < level.cols - 3);
  }
});

test('variable jump height cuts apex when jump button released early', () => {
  const fullJumpState = createSimulationState({ levelIndex: 0, mode: 'playing' });
  const shortJumpState = createSimulationState({ levelIndex: 0, mode: 'playing' });
  // Settle on ground first
  runFrames(fullJumpState, 5, IDLE_INPUT);
  runFrames(shortJumpState, 5, IDLE_INPUT);

  const startY = fullJumpState.player.y;
  let minYFull = startY;
  let minYShort = startY;

  for (let i = 0; i < 50; i++) {
    stepSimulation(
      fullJumpState,
      { ...IDLE_INPUT, jumpHeld: true, jumpJustPressed: i === 0 },
      1 / 60,
      960
    );
    stepSimulation(
      shortJumpState,
      { ...IDLE_INPUT, jumpHeld: i < 4, jumpJustPressed: i === 0 },
      1 / 60,
      960
    );
    minYFull = Math.min(minYFull, fullJumpState.player.y);
    minYShort = Math.min(minYShort, shortJumpState.player.y);
  }

  const fullClimbPx = startY - minYFull;
  assert.ok(
    fullClimbPx >= 175,
    `Expected full standing jump climb (${fullClimbPx}px) to clear 4-tile platforms (>= 175px)`
  );

  // Lower Y means higher jump apex in screen coordinates
  assert.ok(
    minYFull < minYShort - 35,
    `Expected full jump (${minYFull}) to reach notably higher than short hop (${minYShort})`
  );
});

test('hitting QuestionCoin block awards coin, score, and converts tile to UsedBlock', () => {
  const state = createSimulationState({ levelIndex: 0, mode: 'playing' });
  // Position player directly beneath World 1-1's first QuestionCoin block at col 12, row 9
  state.player.x = 12 * TILE_SIZE + 6;
  state.player.y = 10 * TILE_SIZE + 4;
  state.player.vy = -420;
  state.player.onGround = false;

  assert.equal(getTileAt(state, 12, 9), TileType.QuestionCoin);
  stepSimulation(state, IDLE_INPUT, 1 / 60, 960);

  assert.equal(getTileAt(state, 12, 9), TileType.UsedBlock);
  assert.equal(state.coins, 1);
  assert.equal(state.score, 100);
});

test('Small Dodo bounces off Brick while Super Dodo shatters Brick into Empty', () => {
  const smallState = createSimulationState({ levelIndex: 0, mode: 'playing' });
  smallState.player.x = 16 * TILE_SIZE + 6;
  smallState.player.y = 10 * TILE_SIZE + 2;
  smallState.player.vy = -450;
  assert.equal(getTileAt(smallState, 16, 9), TileType.Brick);
  stepSimulation(smallState, IDLE_INPUT, 1 / 60, 960);
  assert.equal(getTileAt(smallState, 16, 9), TileType.Brick);

  const superState = createSimulationState({ levelIndex: 0, mode: 'playing' });
  setPlayerPower(superState.player, 'super');
  superState.player.x = 16 * TILE_SIZE + 6;
  superState.player.y = 10 * TILE_SIZE + 2;
  superState.player.vy = -450;
  stepSimulation(superState, IDLE_INPUT, 1 / 60, 960);
  assert.equal(getTileAt(superState, 16, 9), TileType.Empty);
  assert.ok(superState.hitstop > 0);
});

test('stomping Grumpa triggers squash KO and awards stomp combo score', () => {
  const state = createSimulationState({ levelIndex: 0, mode: 'playing' });
  const grumpa = state.enemies.find((e) => e.kind === 'grumpa')!;
  assert.ok(grumpa);

  // Align camera and drop player directly onto Grumpa from above
  state.cameraX = grumpa.x - 200;
  state.player.x = grumpa.x;
  state.player.y = grumpa.y - state.player.h - 2;
  state.player.vy = 260;
  state.player.onGround = false;

  stepSimulation(state, IDLE_INPUT, 1 / 60, 960);

  assert.equal(grumpa.alive, false);
  assert.equal(grumpa.koStyle, 'squash');
  assert.ok(grumpa.koTimer > 0);
  assert.equal(state.score, calculateStompPoints(1));
  assert.ok(state.player.vy < 0, 'Player should bounce upward after stomp');
});

test('Shellback retracts into idle shell on stomp and bowls enemies when kicked', () => {
  const state = createSimulationState({ levelIndex: 0, mode: 'playing' });
  const shell = state.enemies.find((e) => e.kind === 'shellback')!;
  assert.ok(shell);
  state.cameraX = shell.x - 200;

  // Stomp shellback
  state.player.x = shell.x;
  state.player.y = shell.y - state.player.h - 2;
  state.player.vy = 280;
  stepSimulation(state, IDLE_INPUT, 1 / 60, 960);

  assert.equal(shell.alive, true);
  assert.equal(shell.shellState, 'idle_shell');
  assert.equal(shell.vx, 0);

  // Wait out grace timer and kick shell from the left
  shell.shellGraceTimer = 0;
  state.hitstop = 0;
  state.player.x = shell.x - state.player.w + 8;
  state.player.y = shell.y;
  state.player.vy = 0;
  stepSimulation(state, IDLE_INPUT, 1 / 60, 960);

  assert.equal(shell.shellState, 'sliding_shell');
  assert.ok(shell.vx > 300);
});

test('Pipe Chomper respects player standing on pipe and telegraphs before rising', () => {
  const state = createSimulationState({ levelIndex: 0, mode: 'playing' });
  const chomper = state.enemies.find((e) => e.kind === 'chomper')!;
  assert.ok(chomper);
  state.cameraX = chomper.x - 200;

  // Stand directly on top of the chomper's pipe
  chomper.chomperTimer = 0.01;
  state.player.x = chomper.x;
  state.player.y = chomper.baseY - state.player.h;
  stepSimulation(state, IDLE_INPUT, 0.03, 960);
  assert.equal(chomper.chomperPhase, 'hidden');

  // Move player far away; chomper enters telegraph first
  state.player.x = chomper.x - 220;
  stepSimulation(state, IDLE_INPUT, 0.03, 960);
  assert.equal(chomper.chomperPhase, 'telegraph');
});

test('flagpole completion advances to victory and unlocks next world', () => {
  const state = createSimulationState({ levelIndex: 0, mode: 'playing' });
  assert.equal(calculateFlagpoleBonus(3 * TILE_SIZE), 5000);
  assert.equal(calculateFlagpoleBonus(12 * TILE_SIZE), 100);

  state.player.x = state.flagCol * TILE_SIZE + 8;
  state.player.y = 5 * TILE_SIZE;
  runFrames(state, 180, IDLE_INPUT, 1 / 60);

  assert.equal(state.mode, 'victory');
  assert.equal(state.highestUnlockedLevel, 1);
  assert.ok(state.score >= 2000);
});

test('falling into a pit on final life transitions cleanly to defeat', () => {
  const state = createSimulationState({ levelIndex: 0, mode: 'playing', carryLives: 1 });
  state.player.y = WORLD_HEIGHT + 50;
  runFrames(state, 90, IDLE_INPUT, 1 / 60);

  assert.equal(state.mode, 'defeat');
  assert.equal(state.lives, 0);
});
