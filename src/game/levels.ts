import { EnemyKind, LEVEL_ROWS, LevelBlueprint, TileType } from './types';

function createGrid(cols: number): Uint8Array {
  return new Uint8Array(cols * LEVEL_ROWS);
}

function setTile(grid: Uint8Array, cols: number, col: number, row: number, tile: TileType): void {
  if (col < 0 || col >= cols || row < 0 || row >= LEVEL_ROWS) return;
  grid[row * cols + col] = tile;
}

function fillRect(
  grid: Uint8Array,
  cols: number,
  c1: number,
  r1: number,
  c2: number,
  r2: number,
  tile: TileType
): void {
  for (let r = r1; r <= r2; r++) {
    for (let c = c1; c <= c2; c++) {
      setTile(grid, cols, c, r, tile);
    }
  }
}

function placePipe(
  grid: Uint8Array,
  cols: number,
  leftCol: number,
  topRow: number,
  bottomRow = 12
): void {
  setTile(grid, cols, leftCol, topRow, TileType.PipeTopLeft);
  setTile(grid, cols, leftCol + 1, topRow, TileType.PipeTopRight);
  for (let r = topRow + 1; r <= bottomRow; r++) {
    setTile(grid, cols, leftCol, r, TileType.PipeBodyLeft);
    setTile(grid, cols, leftCol + 1, r, TileType.PipeBodyRight);
  }
}

function placeStairs(
  grid: Uint8Array,
  cols: number,
  startCol: number,
  height: number,
  ascending: boolean,
  baseRow = 12
): void {
  for (let i = 0; i < height; i++) {
    const col = startCol + i;
    const h = ascending ? i + 1 : height - i;
    for (let r = baseRow - h + 1; r <= baseRow; r++) {
      setTile(grid, cols, col, r, TileType.HardBlock);
    }
  }
}

function placeCoinArc(
  grid: Uint8Array,
  cols: number,
  startCol: number,
  baseRow: number,
  count: number
): void {
  const mid = (count - 1) / 2;
  for (let i = 0; i < count; i++) {
    const dist = Math.abs(i - mid);
    const lift = dist < 0.8 ? 1 : 0;
    setTile(grid, cols, startCol + i, baseRow - lift, TileType.Coin);
  }
}

function buildWorld1(): LevelBlueprint {
  const cols = 158;
  const grid = createGrid(cols);
  const enemies: Array<{ kind: EnemyKind; col: number; row: number }> = [];
  const platforms: LevelBlueprint['platforms'] = [];

  // Solid base ground across rows 13..14 with carefully spaced gaps
  fillRect(grid, cols, 0, 13, cols - 1, 14, TileType.Ground);
  // Gaps (max 3 tiles wide for joyful classic jumps)
  fillRect(grid, cols, 52, 13, 54, 14, TileType.Empty);
  fillRect(grid, cols, 86, 13, 88, 14, TileType.Empty);
  fillRect(grid, cols, 121, 13, 123, 14, TileType.Empty);

  // Opening iconic Mario-style `?` and brick cluster (safe spawn on cols 2..8)
  setTile(grid, cols, 12, 9, TileType.QuestionCoin);
  setTile(grid, cols, 16, 9, TileType.Brick);
  setTile(grid, cols, 17, 9, TileType.QuestionPower); // First Super Mushroom!
  setTile(grid, cols, 18, 9, TileType.Brick);
  setTile(grid, cols, 19, 9, TileType.QuestionCoin);
  setTile(grid, cols, 20, 9, TileType.Brick);
  setTile(grid, cols, 18, 5, TileType.QuestionCoin);
  placeCoinArc(grid, cols, 16, 7, 5);

  // First enemy well past spawn (>18 tiles away so zero-input survives >12s)
  enemies.push({ kind: 'grumpa', col: 23, row: 12 });

  // Trio of classic emerald warp pipes (escalating height + Pipe Chomper on 3rd!)
  placePipe(grid, cols, 27, 11);
  placePipe(grid, cols, 34, 10);
  enemies.push({ kind: 'grumpa', col: 38, row: 12 });
  placePipe(grid, cols, 42, 9);
  enemies.push({ kind: 'chomper', col: 42, row: 9 });

  // Bonus coins over first pit
  placeCoinArc(grid, cols, 51, 9, 5);

  // Mid-section brick runway + Shellback + Hoppity
  fillRect(grid, cols, 58, 9, 64, 9, TileType.Brick);
  setTile(grid, cols, 61, 9, TileType.QuestionPower); // Fire Flower if already Super!
  setTile(grid, cols, 61, 5, TileType.QuestionOneUp); // Secret 1-UP!
  enemies.push({ kind: 'grumpa', col: 60, row: 12 });
  enemies.push({ kind: 'shellback', col: 66, row: 12 });

  // Raised brick plaza with coin row
  fillRect(grid, cols, 70, 6, 77, 6, TileType.Brick);
  placeCoinArc(grid, cols, 71, 4, 5);
  enemies.push({ kind: 'hoppity', col: 74, row: 12 });

  // Checkpoint area around col 80
  setTile(grid, cols, 82, 9, TileType.QuestionStar); // Starman power-up!
  placeCoinArc(grid, cols, 85, 8, 5);

  // Post-checkpoint action stretch: twin pipes + Shellback bowling lane!
  placePipe(grid, cols, 92, 10);
  enemies.push({ kind: 'chomper', col: 92, row: 10 });
  enemies.push({ kind: 'shellback', col: 97, row: 12 });
  enemies.push({ kind: 'grumpa', col: 101, row: 12 });
  enemies.push({ kind: 'grumpa', col: 104, row: 12 });
  placePipe(grid, cols, 107, 10);

  // Spring boost up to high coin skybridge
  setTile(grid, cols, 112, 12, TileType.Spring);
  fillRect(grid, cols, 114, 6, 124, 6, TileType.Bridge);
  placeCoinArc(grid, cols, 115, 4, 8);
  enemies.push({ kind: 'hoppity', col: 117, row: 12 });

  // Brick staircase & twin question blocks before final climb
  setTile(grid, cols, 127, 9, TileType.Brick);
  setTile(grid, cols, 128, 9, TileType.QuestionCoin);
  setTile(grid, cols, 129, 9, TileType.Brick);
  enemies.push({ kind: 'shellback', col: 130, row: 12 });

  // Classic iconic Mario staircase leading to Flagpole!
  placeStairs(grid, cols, 134, 6, true);
  // Flat platform at top of staircase
  fillRect(grid, cols, 140, 7, 140, 12, TileType.HardBlock);

  // Flagpole base block at col 147
  setTile(grid, cols, 147, 12, TileType.HardBlock);

  return {
    index: 0,
    code: '1-1',
    name: 'Sunlit Dodo Meadows',
    theme: 'meadow',
    cols,
    timeLimit: 240,
    spawnCol: 3,
    spawnRow: 12,
    checkpointCol: 80,
    flagCol: 147,
    tiles: grid,
    enemies,
    platforms,
  };
}

function buildWorld2(): LevelBlueprint {
  const cols = 162;
  const grid = createGrid(cols);
  const enemies: Array<{ kind: EnemyKind; col: number; row: number }> = [];
  const platforms: LevelBlueprint['platforms'] = [];

  // Cavern floor + ceiling framing
  fillRect(grid, cols, 0, 13, cols - 1, 14, TileType.Ground);
  fillRect(grid, cols, 8, 1, 140, 1, TileType.Brick);

  // Underground gaps
  fillRect(grid, cols, 36, 13, 39, 14, TileType.Empty);
  fillRect(grid, cols, 68, 13, 73, 14, TileType.Empty);
  fillRect(grid, cols, 108, 13, 113, 14, TileType.Empty);

  // Opening power-up & coin gallery
  setTile(grid, cols, 11, 9, TileType.QuestionPower);
  setTile(grid, cols, 12, 9, TileType.QuestionCoin);
  setTile(grid, cols, 13, 9, TileType.QuestionCoin);
  setTile(grid, cols, 14, 9, TileType.Brick);
  placeCoinArc(grid, cols, 11, 7, 4);

  // Safe gap before first cavern enemy
  enemies.push({ kind: 'grumpa', col: 21, row: 12 });
  enemies.push({ kind: 'shellback', col: 25, row: 12 });

  // Stepped crystal pillars
  placeStairs(grid, cols, 29, 3, true);
  placeStairs(grid, cols, 32, 3, false);

  // Moving horizontal lift over first cavern pit
  platforms.push({
    col: 36,
    row: 11,
    widthTiles: 3,
    endCol: 38,
    endRow: 8,
    speed: 65,
  });
  placeCoinArc(grid, cols, 36, 6, 4);

  // Pipe corridor with ambushing Chompers
  placePipe(grid, cols, 44, 10);
  enemies.push({ kind: 'chomper', col: 44, row: 10 });
  fillRect(grid, cols, 48, 8, 55, 8, TileType.Brick);
  setTile(grid, cols, 51, 8, TileType.QuestionPower);
  enemies.push({ kind: 'hoppity', col: 51, row: 12 });
  placePipe(grid, cols, 58, 9);
  enemies.push({ kind: 'chomper', col: 58, row: 9 });
  enemies.push({ kind: 'grumpa', col: 63, row: 12 });

  // Vertical elevator over wide chasm
  platforms.push({
    col: 69,
    row: 12,
    widthTiles: 3,
    endCol: 71,
    endRow: 7,
    speed: 80,
  });
  placeCoinArc(grid, cols, 69, 5, 5);

  // Mid-level vault & checkpoint at col 80
  fillRect(grid, cols, 76, 9, 84, 9, TileType.Brick);
  setTile(grid, cols, 79, 9, TileType.QuestionCoin);
  setTile(grid, cols, 80, 9, TileType.QuestionStar);
  setTile(grid, cols, 81, 9, TileType.QuestionCoin);
  enemies.push({ kind: 'shellback', col: 88, row: 12 });
  enemies.push({ kind: 'grumpa', col: 92, row: 12 });
  enemies.push({ kind: 'hoppity', col: 96, row: 12 });

  // Spring launch to upper coin vault
  setTile(grid, cols, 100, 12, TileType.Spring);
  fillRect(grid, cols, 98, 5, 106, 5, TileType.Bridge);
  placeCoinArc(grid, cols, 99, 3, 7);
  setTile(grid, cols, 104, 9, TileType.QuestionOneUp);

  // Moving horizontal platform over second chasm
  platforms.push({
    col: 108,
    row: 10,
    widthTiles: 3,
    endCol: 112,
    endRow: 10,
    speed: 90,
  });

  // Final cavern gauntlet
  placePipe(grid, cols, 118, 10);
  enemies.push({ kind: 'chomper', col: 118, row: 10 });
  enemies.push({ kind: 'shellback', col: 123, row: 12 });
  enemies.push({ kind: 'hoppity', col: 128, row: 12 });
  placeStairs(grid, cols, 136, 6, true);
  fillRect(grid, cols, 142, 7, 142, 12, TileType.HardBlock);
  setTile(grid, cols, 150, 12, TileType.HardBlock);

  return {
    index: 1,
    code: '1-2',
    name: 'Vault Underground',
    theme: 'underground',
    cols,
    timeLimit: 240,
    spawnCol: 3,
    spawnRow: 12,
    checkpointCol: 80,
    flagCol: 150,
    tiles: grid,
    enemies,
    platforms,
  };
}

function buildWorld3(): LevelBlueprint {
  const cols = 166;
  const grid = createGrid(cols);
  const enemies: Array<{ kind: EnemyKind; col: number; row: number }> = [];
  const platforms: LevelBlueprint['platforms'] = [];

  // Starting sky island
  fillRect(grid, cols, 0, 13, 18, 14, TileType.Ground);
  setTile(grid, cols, 10, 9, TileType.QuestionPower);
  setTile(grid, cols, 11, 9, TileType.QuestionCoin);
  placeCoinArc(grid, cols, 14, 9, 4);

  // Elevated sky bridge islands
  fillRect(grid, cols, 21, 11, 31, 11, TileType.Bridge);
  enemies.push({ kind: 'shellback', col: 25, row: 10 });
  placeCoinArc(grid, cols, 23, 8, 5);

  fillRect(grid, cols, 34, 9, 45, 9, TileType.Bridge);
  setTile(grid, cols, 39, 5, TileType.QuestionPower);
  enemies.push({ kind: 'hoppity', col: 40, row: 8 });

  // Moving sky raft
  platforms.push({
    col: 48,
    row: 10,
    widthTiles: 3,
    endCol: 54,
    endRow: 8,
    speed: 95,
  });
  placeCoinArc(grid, cols, 49, 6, 5);

  // Mid-citadel stone terrace
  fillRect(grid, cols, 58, 12, 74, 14, TileType.Ground);
  placePipe(grid, cols, 62, 9, 11);
  enemies.push({ kind: 'chomper', col: 62, row: 9 });
  enemies.push({ kind: 'grumpa', col: 67, row: 11 });
  enemies.push({ kind: 'shellback', col: 70, row: 11 });
  setTile(grid, cols, 73, 11, TileType.Spring);

  // High cloud highway + checkpoint terrace at col 82
  fillRect(grid, cols, 77, 8, 88, 8, TileType.Bridge);
  fillRect(grid, cols, 79, 13, 91, 14, TileType.Ground);
  setTile(grid, cols, 82, 4, TileType.QuestionStar);
  placeCoinArc(grid, cols, 79, 6, 6);
  enemies.push({ kind: 'hoppity', col: 87, row: 12 });

  // Twin moving sky platforms across canyon
  platforms.push({
    col: 94,
    row: 12,
    widthTiles: 3,
    endCol: 94,
    endRow: 7,
    speed: 85,
  });
  platforms.push({
    col: 101,
    row: 8,
    widthTiles: 3,
    endCol: 107,
    endRow: 10,
    speed: 105,
  });
  placeCoinArc(grid, cols, 97, 6, 5);

  // Citadel ramparts
  fillRect(grid, cols, 111, 12, 132, 14, TileType.Ground);
  fillRect(grid, cols, 115, 8, 121, 8, TileType.Brick);
  setTile(grid, cols, 118, 8, TileType.QuestionPower);
  setTile(grid, cols, 118, 4, TileType.QuestionOneUp);
  enemies.push({ kind: 'shellback', col: 116, row: 11 });
  enemies.push({ kind: 'grumpa', col: 121, row: 11 });
  enemies.push({ kind: 'hoppity', col: 125, row: 11 });
  placePipe(grid, cols, 128, 9, 11);
  enemies.push({ kind: 'chomper', col: 128, row: 9 });

  // Final ascent to Golden Dodo Citadel!
  fillRect(grid, cols, 135, 13, cols - 1, 14, TileType.Ground);
  placeStairs(grid, cols, 138, 7, true);
  fillRect(grid, cols, 145, 6, 145, 12, TileType.HardBlock);
  setTile(grid, cols, 154, 12, TileType.HardBlock);

  return {
    index: 2,
    code: '1-3',
    name: 'Sky Bridge Citadel',
    theme: 'sky',
    cols,
    timeLimit: 260,
    spawnCol: 3,
    spawnRow: 12,
    checkpointCol: 82,
    flagCol: 154,
    tiles: grid,
    enemies,
    platforms,
  };
}

export const LEVELS: LevelBlueprint[] = [buildWorld1(), buildWorld2(), buildWorld3()];

export function getLevelBlueprint(index: number): LevelBlueprint {
  const clamped = Math.max(0, Math.min(LEVELS.length - 1, index));
  return LEVELS[clamped];
}
