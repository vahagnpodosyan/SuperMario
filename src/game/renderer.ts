import {
  EnemyEntity,
  FireballEntity,
  LEVEL_ROWS,
  Particle,
  PickupEntity,
  PlayerState,
  ScorePopup,
  SimulationState,
  TILE_SIZE,
  TileType,
  WORLD_HEIGHT,
} from './types';

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawBackdrop(
  ctx: CanvasRenderingContext2D,
  state: SimulationState,
  viewW: number
): void {
  const t = state.worldTime;
  const cam = state.cameraX;

  if (state.theme === 'meadow') {
    const skyGrad = ctx.createLinearGradient(0, 0, 0, WORLD_HEIGHT);
    skyGrad.addColorStop(0, '#3B95F6');
    skyGrad.addColorStop(0.62, '#7AC7FF');
    skyGrad.addColorStop(1, '#CCF0FF');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, viewW, WORLD_HEIGHT);

    // Distant soft mountain ridge (parallax 0.14)
    ctx.fillStyle = '#5CB2E8';
    const ridgeSpan = 340;
    const ridgeStart = -((cam * 0.14) % ridgeSpan) - ridgeSpan;
    for (let x = ridgeStart; x < viewW + ridgeSpan; x += ridgeSpan) {
      ctx.beginPath();
      ctx.moveTo(x, WORLD_HEIGHT);
      ctx.quadraticCurveTo(x + ridgeSpan * 0.5, WORLD_HEIGHT - 270, x + ridgeSpan, WORLD_HEIGHT);
      ctx.fill();
    }

    // Fluffy parallax clouds (2 layers)
    const cloudSpan = 290;
    const cloudOffset = -((cam * 0.22 + t * 8) % cloudSpan) - cloudSpan;
    for (let x = cloudOffset; x < viewW + cloudSpan; x += cloudSpan) {
      const idx = Math.round((x - cloudOffset) / cloudSpan);
      const cy = 78 + (idx % 3) * 44;
      drawCloud(ctx, x + 50, cy, 1.0 + (idx % 2) * 0.22, '#FFFFFF', '#DCEFFF');
    }

    // Iconic rolling green Mario hills (parallax 0.38)
    const hillSpan = 420;
    const hillStart = -((cam * 0.38) % hillSpan) - hillSpan;
    for (let x = hillStart; x < viewW + hillSpan; x += hillSpan) {
      drawHill(ctx, x + 20, WORLD_HEIGHT - 80, 195, 130, '#22A853', '#198741');
      drawHill(ctx, x + 230, WORLD_HEIGHT - 80, 135, 84, '#2EC466', '#219A4E');
    }

    // Lush foreground leafy bushes along ground line (parallax 0.65)
    const bushSpan = 360;
    const bushStart = -((cam * 0.65) % bushSpan) - bushSpan;
    for (let x = bushStart; x < viewW + bushSpan; x += bushSpan) {
      const by = WORLD_HEIGHT - 80;
      ctx.fillStyle = '#15803D';
      ctx.beginPath();
      ctx.arc(x + 88, by, 16, Math.PI, 0);
      ctx.arc(x + 110, by - 4, 21, Math.PI, 0);
      ctx.arc(x + 132, by, 16, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#4ADE80';
      ctx.beginPath();
      ctx.arc(x + 106, by - 12, 7, Math.PI, 0);
      ctx.fill();
    }
  } else if (state.theme === 'underground') {
    const caveGrad = ctx.createLinearGradient(0, 0, 0, WORLD_HEIGHT);
    caveGrad.addColorStop(0, '#0B1224');
    caveGrad.addColorStop(0.55, '#13203A');
    caveGrad.addColorStop(1, '#0D172B');
    ctx.fillStyle = caveGrad;
    ctx.fillRect(0, 0, viewW, WORLD_HEIGHT);

    // Subtle cavern pillars & glowing crystals (parallax 0.28)
    const span = 260;
    const start = -((cam * 0.28) % span) - span;
    for (let x = start; x < viewW + span; x += span) {
      ctx.fillStyle = 'rgba(30, 58, 95, 0.42)';
      ctx.fillRect(x + 40, 40, 54, WORLD_HEIGHT - 120);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
      ctx.fillRect(x + 80, 40, 14, WORLD_HEIGHT - 120);

      // Glowing amber crystal cluster
      const glow = 0.65 + 0.35 * Math.sin(t * 2.4 + x * 0.02);
      ctx.fillStyle = `rgba(251, 191, 36, ${0.22 * glow})`;
      ctx.beginPath();
      ctx.arc(x + 170, 220, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.moveTo(x + 170, 192);
      ctx.lineTo(x + 182, 222);
      ctx.lineTo(x + 170, 238);
      ctx.lineTo(x + 158, 222);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    // Sunset Sky Bridge Citadel
    const skyGrad = ctx.createLinearGradient(0, 0, 0, WORLD_HEIGHT);
    skyGrad.addColorStop(0, '#1E3A8A');
    skyGrad.addColorStop(0.35, '#9A3412');
    skyGrad.addColorStop(0.72, '#F97316');
    skyGrad.addColorStop(1, '#FDE68A');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, viewW, WORLD_HEIGHT);

    // Golden sun disc
    ctx.fillStyle = 'rgba(254, 240, 138, 0.24)';
    ctx.beginPath();
    ctx.arc(viewW * 0.78, 175, 86, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(viewW * 0.78, 175, 52, 0, Math.PI * 2);
    ctx.fill();

    // Warm sunset clouds
    const span = 310;
    const offset = -((cam * 0.2 + t * 10) % span) - span;
    for (let x = offset; x < viewW + span; x += span) {
      const idx = Math.round((x - offset) / span);
      drawCloud(ctx, x + 40, 105 + (idx % 3) * 48, 1.1, '#FFEDD5', '#FDBA74');
    }

    // Lower cloud sea
    const seaSpan = 220;
    const seaOff = -((cam * 0.45) % seaSpan) - seaSpan;
    for (let x = seaOff; x < viewW + seaSpan; x += seaSpan) {
      ctx.fillStyle = 'rgba(255, 247, 237, 0.32)';
      ctx.beginPath();
      ctx.arc(x + 70, WORLD_HEIGHT - 12, 68, Math.PI, 0);
      ctx.arc(x + 155, WORLD_HEIGHT - 6, 56, Math.PI, 0);
      ctx.fill();
    }
  }
}

function drawCloud(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  topColor: string,
  bottomColor: string
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Soft underside shadow
  ctx.fillStyle = bottomColor;
  drawRoundedRect(ctx, -38, 0, 76, 20, 10);
  ctx.fill();

  ctx.fillStyle = topColor;
  ctx.beginPath();
  ctx.arc(-18, 2, 16, 0, Math.PI * 2);
  ctx.arc(0, -6, 21, 0, Math.PI * 2);
  ctx.arc(20, 2, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-20, 2, 40, 14);
  ctx.restore();
}

function drawHill(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  w: number,
  h: number,
  fill: string,
  shade: string
): void {
  ctx.save();
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(x, baseY);
  ctx.quadraticCurveTo(x + w * 0.5, baseY - h * 1.85, x + w, baseY);
  ctx.closePath();
  ctx.fill();

  // Subtle decorative oval spots (classic Mario hill charm)
  ctx.fillStyle = shade;
  ctx.beginPath();
  ctx.ellipse(x + w * 0.44, baseY - h * 0.5, 7, 13, 0, 0, Math.PI * 2);
  ctx.ellipse(x + w * 0.58, baseY - h * 0.34, 6, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawTile(
  ctx: CanvasRenderingContext2D,
  state: SimulationState,
  col: number,
  row: number,
  tile: TileType,
  x: number,
  y: number
): void {
  const s = TILE_SIZE;
  const theme = state.theme;

  // Apply bump bounce offset if tile was recently struck from below
  let bumpOffset = 0;
  for (const b of state.bumps) {
    if (b.col === col && b.row === row) {
      bumpOffset = -Math.sin((b.timer / 0.16) * Math.PI) * 10;
      break;
    }
  }
  const dy = y + bumpOffset;

  if (tile === TileType.Ground) {
    const isTop = row === 0 || state.tiles[(row - 1) * state.cols + col] !== TileType.Ground;
    if (theme === 'underground') {
      ctx.fillStyle = '#334155';
      ctx.fillRect(x, y, s, s);
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 1, y + 1, s - 2, s - 2);
      if (isTop) {
        ctx.fillStyle = '#64748B';
        ctx.fillRect(x, y, s, 6);
      }
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(x + 4, y + 10, s - 8, 4);
    } else if (theme === 'sky') {
      ctx.fillStyle = '#B45309';
      ctx.fillRect(x, y, s, s);
      ctx.fillStyle = '#92400E';
      ctx.fillRect(x, y + s * 0.5, s, s * 0.5);
      ctx.strokeStyle = '#78350F';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x + 1, y + 1, s - 2, s - 2);
      if (isTop) {
        ctx.fillStyle = '#F59E0B';
        ctx.fillRect(x, y, s, 9);
        ctx.fillStyle = '#FDE68A';
        ctx.fillRect(x, y, s, 3);
      }
    } else {
      // Sunlit Meadows terracotta earth + lush emerald turf cap
      ctx.fillStyle = '#C86A36';
      ctx.fillRect(x, y, s, s);
      ctx.fillStyle = '#A85224';
      ctx.fillRect(x + 4, y + 20, 14, 14);
      ctx.fillRect(x + 22, y + 14, 14, 14);
      ctx.strokeStyle = '#7C3714';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x + 1, y + 1, s - 2, s - 2);
      if (isTop) {
        ctx.fillStyle = '#16A34A';
        ctx.fillRect(x, y, s, 11);
        ctx.fillStyle = '#4ADE80';
        ctx.fillRect(x, y, s, 4);
        ctx.fillStyle = '#15803D';
        ctx.fillRect(x, y + 10, s, 3);
      }
    }
    return;
  }

  if (tile === TileType.Brick) {
    const base = theme === 'underground' ? '#3B5998' : '#C9562B';
    const hi = theme === 'underground' ? '#60A5FA' : '#EA7E4D';
    const mortar = theme === 'underground' ? '#1E293B' : '#5E2411';
    ctx.fillStyle = base;
    drawRoundedRect(ctx, x + 1, dy + 1, s - 2, s - 2, 3);
    ctx.fill();

    // Top highlight
    ctx.fillStyle = hi;
    ctx.fillRect(x + 2, dy + 2, s - 4, 3);

    // Classic staggered brick mortar lines
    ctx.fillStyle = mortar;
    ctx.fillRect(x + 1, dy + s * 0.5 - 1, s - 2, 2.5);
    ctx.fillRect(x + s * 0.5 - 1, dy + 1, 2.5, s * 0.5);
    ctx.fillRect(x + s * 0.25 - 1, dy + s * 0.5, 2.5, s * 0.5 - 1);
    ctx.fillRect(x + s * 0.75 - 1, dy + s * 0.5, 2.5, s * 0.5 - 1);
    ctx.strokeStyle = mortar;
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, x + 1, dy + 1, s - 2, s - 2, 3);
    ctx.stroke();
    return;
  }

  if (
    tile === TileType.QuestionCoin ||
    tile === TileType.QuestionPower ||
    tile === TileType.QuestionStar ||
    tile === TileType.QuestionOneUp
  ) {
    const pulse = 0.5 + 0.5 * Math.sin(state.worldTime * 5.2 + col * 0.6);
    ctx.fillStyle = '#F59E0B';
    drawRoundedRect(ctx, x + 1, dy + 1, s - 2, s - 2, 5);
    ctx.fill();

    // Shimmer gradient face
    ctx.fillStyle = `rgba(254, 240, 138, ${0.32 + pulse * 0.3})`;
    drawRoundedRect(ctx, x + 3, dy + 3, s - 6, s * 0.45, 3);
    ctx.fill();

    // Border & corner rivets
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 2.5;
    drawRoundedRect(ctx, x + 1.5, dy + 1.5, s - 3, s - 3, 5);
    ctx.stroke();

    ctx.fillStyle = '#92400E';
    ctx.fillRect(x + 5, dy + 5, 3, 3);
    ctx.fillRect(x + s - 8, dy + 5, 3, 3);
    ctx.fillRect(x + 5, dy + s - 8, 3, 3);
    ctx.fillRect(x + s - 8, dy + s - 8, 3, 3);

    // Bold '?' symbol
    ctx.font = '800 23px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#78350F';
    ctx.fillText('?', x + s * 0.5 + 1.5, dy + s * 0.54 + 1.5);
    ctx.fillStyle = '#FFFBEB';
    ctx.fillText('?', x + s * 0.5, dy + s * 0.54);
    return;
  }

  if (tile === TileType.UsedBlock) {
    ctx.fillStyle = '#8B684C';
    drawRoundedRect(ctx, x + 1, dy + 1, s - 2, s - 2, 4);
    ctx.fill();
    ctx.strokeStyle = '#4A3423';
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, x + 1.5, dy + 1.5, s - 3, s - 3, 4);
    ctx.stroke();
    ctx.fillStyle = '#5C4330';
    ctx.fillRect(x + 5, dy + 5, 3, 3);
    ctx.fillRect(x + s - 8, dy + 5, 3, 3);
    ctx.fillRect(x + 5, dy + s - 8, 3, 3);
    ctx.fillRect(x + s - 8, dy + s - 8, 3, 3);
    return;
  }

  if (tile === TileType.HardBlock) {
    ctx.fillStyle = theme === 'underground' ? '#475569' : '#B87333';
    drawRoundedRect(ctx, x + 1, y + 1, s - 2, s - 2, 3);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(x + 3, y + 3, s - 6, 5);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(x + 3, y + s - 8, s - 6, 5);
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, x + 1, y + 1, s - 2, s - 2, 3);
    ctx.stroke();
    return;
  }

  if (tile === TileType.PipeTopLeft || tile === TileType.PipeTopRight) {
    const isLeft = tile === TileType.PipeTopLeft;
    const lipX = isLeft ? x - 3 : x;
    const lipW = s + 3;
    ctx.fillStyle = '#16A34A';
    ctx.fillRect(lipX, y, lipW, s);
    // Specular highlight band on left side of pipe
    if (isLeft) {
      ctx.fillStyle = '#4ADE80';
      ctx.fillRect(lipX + 8, y + 2, 10, s - 4);
      ctx.fillStyle = '#86EFAC';
      ctx.fillRect(lipX + 11, y + 2, 3, s - 4);
    } else {
      ctx.fillStyle = '#15803D';
      ctx.fillRect(x + s - 14, y + 2, 14, s - 4);
    }
    ctx.strokeStyle = '#052E16';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(lipX + 1, y + 1, lipW - 2, s - 2);
    return;
  }

  if (tile === TileType.PipeBodyLeft || tile === TileType.PipeBodyRight) {
    const isLeft = tile === TileType.PipeBodyLeft;
    const bx = isLeft ? x + 2 : x;
    const bw = isLeft ? s - 2 : s - 2;
    ctx.fillStyle = '#16A34A';
    ctx.fillRect(bx, y, bw, s);
    if (isLeft) {
      ctx.fillStyle = '#4ADE80';
      ctx.fillRect(bx + 7, y, 9, s);
      ctx.fillStyle = '#86EFAC';
      ctx.fillRect(bx + 10, y, 3, s);
      ctx.fillStyle = '#052E16';
      ctx.fillRect(bx, y, 2.5, s);
    } else {
      ctx.fillStyle = '#15803D';
      ctx.fillRect(x + bw - 12, y, 12, s);
      ctx.fillStyle = '#052E16';
      ctx.fillRect(x + bw - 2.5, y, 2.5, s);
    }
    return;
  }

  if (tile === TileType.Bridge) {
    ctx.fillStyle = '#D97706';
    drawRoundedRect(ctx, x, y, s, 14, 3);
    ctx.fill();
    ctx.fillStyle = '#FCD34D';
    ctx.fillRect(x + 2, y + 2, s - 4, 4);
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, x + 0.5, y + 0.5, s - 1, 13, 3);
    ctx.stroke();
    return;
  }

  if (tile === TileType.Spring) {
    // Coiled bounce spring
    ctx.fillStyle = '#DC2626';
    drawRoundedRect(ctx, x + 3, y + 6, s - 6, 10, 4);
    ctx.fill();
    ctx.strokeStyle = '#7F1D1D';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(x + 9, y + 17);
    ctx.lineTo(x + s - 9, y + 23);
    ctx.lineTo(x + 9, y + 29);
    ctx.lineTo(x + s - 9, y + 35);
    ctx.stroke();

    ctx.fillStyle = '#B91C1C';
    ctx.fillRect(x + 5, y + s - 6, s - 10, 6);
    return;
  }

  if (tile === TileType.Coin) {
    const spin = Math.max(0.22, Math.abs(Math.cos(state.worldTime * 4.8 + col * 0.5)));
    const bob = Math.sin(state.worldTime * 4 + col) * 2.5;
    const cx = x + s * 0.5;
    const cy = y + s * 0.5 + bob;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(spin, 1);

    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.ellipse(0, 0, 11, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#92400E';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Inner coin shine + 'D' bar
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(-2.5, -7, 5, 14);
    ctx.restore();
  }
}

function drawCheckpointAndFlagpole(ctx: CanvasRenderingContext2D, state: SimulationState): void {
  // Checkpoint banner
  const cpX = state.checkpointCol * TILE_SIZE + 20;
  const cpBaseY = 13 * TILE_SIZE;
  ctx.fillStyle = '#CBD5E1';
  ctx.fillRect(cpX - 2, cpBaseY - 96, 4, 96);
  ctx.fillStyle = '#334155';
  ctx.fillRect(cpX - 8, cpBaseY - 8, 16, 8);

  const wave = Math.sin(state.worldTime * 6) * 3;
  ctx.fillStyle = state.checkpointReached ? '#FACC15' : '#EF4444';
  ctx.beginPath();
  ctx.moveTo(cpX + 2, cpBaseY - 92);
  ctx.lineTo(cpX + 34, cpBaseY - 82 + wave);
  ctx.lineTo(cpX + 2, cpBaseY - 68);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Goal Flagpole
  const poleX = state.flagCol * TILE_SIZE + 20;
  const poleTop = 2.5 * TILE_SIZE;
  const poleBot = 12 * TILE_SIZE;

  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(poleX - 3, poleTop, 6, poleBot - poleTop);
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(poleX - 3, poleTop, 6, poleBot - poleTop);

  // Golden finial orb
  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.arc(poleX, poleTop - 4, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#854D0E';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Fluttering Dodo Banner Flag
  const fy = state.flagY;
  const flagWave = Math.sin(state.worldTime * 5.5) * 4;
  ctx.fillStyle = '#10B981';
  ctx.beginPath();
  ctx.moveTo(poleX - 3, fy);
  ctx.lineTo(poleX - 54, fy + 16 + flagWave);
  ctx.lineTo(poleX - 3, fy + 34);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#064E3B';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Mini Dodo Star emblem on flag
  ctx.fillStyle = '#FDE047';
  ctx.beginPath();
  ctx.arc(poleX - 20, fy + 17, 5, 0, Math.PI * 2);
  ctx.fill();

  // Handcrafted Dodo Castle right past the flagpole!
  const castleX = (state.flagCol + 3) * TILE_SIZE;
  const castleY = 13 * TILE_SIZE;
  const cw = 152;
  const ch = 136;

  // Main fortress walls
  ctx.fillStyle = '#B94A2A';
  ctx.fillRect(castleX, castleY - ch, cw, ch);
  ctx.strokeStyle = '#4A1D11';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(castleX, castleY - ch, cw, ch);

  // Upper keep tower
  ctx.fillStyle = '#C9562B';
  ctx.fillRect(castleX + 28, castleY - ch - 48, cw - 56, 48);
  ctx.strokeRect(castleX + 28, castleY - ch - 48, cw - 56, 48);

  // Crenellations
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = '#D96438';
    ctx.fillRect(castleX + i * 31, castleY - ch - 14, 22, 14);
    ctx.strokeRect(castleX + i * 31, castleY - ch - 14, 22, 14);
  }
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = '#D96438';
    ctx.fillRect(castleX + 30 + i * 34, castleY - ch - 60, 24, 12);
    ctx.strokeRect(castleX + 30 + i * 34, castleY - ch - 60, 24, 12);
  }

  // Arched castle doorway
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.arc(castleX + cw * 0.5, castleY - 40, 24, Math.PI, 0);
  ctx.lineTo(castleX + cw * 0.5 + 24, castleY);
  ctx.lineTo(castleX + cw * 0.5 - 24, castleY);
  ctx.closePath();
  ctx.fill();

  // Golden Dodo crest above door
  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.arc(castleX + cw * 0.5, castleY - ch + 28, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#78350F';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawPlayer(ctx: CanvasRenderingContext2D, p: PlayerState, worldTime: number): void {
  // Invulnerability blink after shrinking
  if (p.invulnTimer > 0 && Math.floor(worldTime * 18) % 2 === 0 && !p.dead) {
    return;
  }

  const cx = p.x + p.w * 0.5;
  const bottomY = p.y + p.h;
  const isSuper = p.power !== 'small';
  const isFire = p.power === 'fire';
  const isStar = p.starTimer > 0;

  ctx.save();
  ctx.translate(cx, bottomY);

  // Subtle title-screen idle breathing bob
  const idleBob = Math.abs(p.vx) < 8 && p.onGround ? Math.sin(worldTime * 3.8) * 1.4 : 0;
  ctx.scale(p.facing * p.scaleX, p.scaleY);
  ctx.translate(0, idleBob);

  // Rainbow Star aura
  if (isStar) {
    const hue = (worldTime * 420) % 360;
    ctx.fillStyle = `hsla(${hue}, 95%, 60%, 0.35)`;
    ctx.beginPath();
    ctx.ellipse(0, -p.h * 0.5, p.w * 0.82, p.h * 0.68, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const hitFlash = p.hitFlashTimer > 0;
  const bodyColor = hitFlash
    ? '#FFFFFF'
    : isStar
    ? `hsl(${(worldTime * 460) % 360}, 90%, 58%)`
    : isFire
    ? '#FFF7ED'
    : '#2563EB';
  const capColor = hitFlash ? '#FFFFFF' : isFire ? '#F59E0B' : '#DC2626';
  const bellyColor = hitFlash ? '#FFFFFF' : isFire ? '#FDE68A' : '#DBEAFE';

  // Animated feet synced to walkDist (never skates!)
  const stride = p.onGround && Math.abs(p.vx) > 12 ? Math.sin(p.walkDist * 0.14) * 6 : p.onGround ? 0 : 5;
  ctx.fillStyle = '#F59E0B';
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 2;

  // Back foot
  drawRoundedRect(ctx, -10 - stride * 0.7, -8, 12, 8, 3);
  ctx.fill();
  ctx.stroke();

  // Front foot
  drawRoundedRect(ctx, -1 + stride * 0.7, -8, 13, 8, 3);
  ctx.fill();
  ctx.stroke();

  // Plump Dodo torso
  const bodyH = isSuper ? 30 : 21;
  const bodyW = isSuper ? 26 : 22;
  ctx.fillStyle = bodyColor;
  ctx.beginPath();
  ctx.ellipse(0, -6 - bodyH * 0.5, bodyW * 0.52, bodyH * 0.56, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Overalls / chest belly patch with gold buttons
  ctx.fillStyle = bellyColor;
  ctx.beginPath();
  ctx.ellipse(3, -6 - bodyH * 0.45, bodyW * 0.32, bodyH * 0.38, 0, 0, Math.PI * 2);
  ctx.fill();
  if (isSuper) {
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(1, -18, 2.3, 0, Math.PI * 2);
    ctx.arc(8, -18, 2.3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Tail plume feathers
  ctx.fillStyle = '#60A5FA';
  ctx.beginPath();
  ctx.ellipse(-bodyW * 0.52, -13, 6, 4, -0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Flapping wing synced to jump/run
  const wingAngle = !p.onGround ? -0.55 : Math.sin(p.walkDist * 0.14) * 0.35;
  ctx.save();
  ctx.translate(-3, -6 - bodyH * 0.55);
  ctx.rotate(wingAngle);
  ctx.fillStyle = isFire ? '#FB923C' : '#1D4ED8';
  ctx.beginPath();
  ctx.ellipse(0, 3, 7, 5, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Head
  const headY = -p.h + (isSuper ? 14 : 11);
  const headR = isSuper ? 11.5 : 9.5;
  ctx.fillStyle = bodyColor;
  ctx.beginPath();
  ctx.arc(2, headY, headR, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Expressive Dodo Hooked Beak!
  ctx.fillStyle = '#FBBF24';
  ctx.beginPath();
  ctx.moveTo(headR - 1, headY - 3);
  ctx.quadraticCurveTo(headR + 12, headY - 2, headR + 10, headY + 5);
  ctx.quadraticCurveTo(headR + 4, headY + 6, headR - 2, headY + 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Beak tip accent
  ctx.fillStyle = '#EA580C';
  ctx.beginPath();
  ctx.arc(headR + 8, headY + 3, 2.4, 0, Math.PI * 2);
  ctx.fill();

  // Bright expressive eye
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.ellipse(6, headY - 2, 3.6, 4.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.arc(7.3, headY - 2, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(7.9, headY - 3.2, 0.8, 0, Math.PI * 2);
  ctx.fill();

  // Iconic Mario-style Red Cap with Visor & Gold 'D' Emblem!
  ctx.fillStyle = capColor;
  ctx.beginPath();
  ctx.arc(1, headY - 4, headR + 1, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cap visor
  ctx.fillStyle = capColor;
  drawRoundedRect(ctx, 2, headY - 8, headR + 6, 4.5, 2);
  ctx.fill();
  ctx.stroke();

  // Gold 'D' badge circle on cap
  ctx.fillStyle = '#FEF08A';
  ctx.beginPath();
  ctx.arc(4, headY - 10, 4, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawEnemy(ctx: CanvasRenderingContext2D, e: EnemyEntity, worldTime: number): void {
  const cx = e.x + e.w * 0.5;
  const bot = e.y + e.h;

  ctx.save();
  ctx.translate(cx, bot);
  if (!e.alive && e.koStyle === 'flip') {
    ctx.translate(0, -e.h * 0.5);
    ctx.rotate(Math.PI);
    ctx.translate(0, e.h * 0.5);
  }

  const flash = e.hitFlashTimer > 0;

  if (e.kind === 'grumpa') {
    if (!e.alive && e.koStyle === 'squash') {
      // Flat squashed pancake KO
      ctx.fillStyle = '#92400E';
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2;
      drawRoundedRect(ctx, -16, -9, 32, 9, 4);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      return;
    }

    const waddle = Math.sin(e.animTime * 11) * 3;
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2;

    // Tiny feet
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.ellipse(-7, -4 + Math.max(0, waddle * 0.5), 6, 4, 0, 0, Math.PI * 2);
    ctx.ellipse(7, -4 + Math.max(0, -waddle * 0.5), 6, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Stem torso
    ctx.fillStyle = flash ? '#FFFFFF' : '#FDE68A';
    drawRoundedRect(ctx, -9, -15, 18, 11, 4);
    ctx.fill();
    ctx.stroke();

    // Mushroom cap dome
    ctx.fillStyle = flash ? '#FFFFFF' : '#A14D22';
    ctx.beginPath();
    ctx.moveTo(-16, -12);
    ctx.quadraticCurveTo(-15, -31, 0, -31);
    ctx.quadraticCurveTo(15, -31, 16, -12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Grumpy eyebrows & eyes
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-7, -21, 5, 6);
    ctx.fillRect(2, -21, 5, 6);
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(-5, -19, 2.5, 4);
    ctx.fillRect(3.5, -19, 2.5, 4);
    ctx.beginPath();
    ctx.moveTo(-9, -23);
    ctx.lineTo(-2, -20);
    ctx.moveTo(9, -23);
    ctx.lineTo(2, -20);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (e.kind === 'shellback') {
    ctx.scale(e.facing, 1);
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2;

    if (e.shellState !== 'walking') {
      // Retracted armored shell (spins visually when sliding!)
      const spinShift = e.shellState === 'sliding_shell' ? Math.sin(worldTime * 36) * 4 : 0;
      ctx.fillStyle = flash ? '#FFFFFF' : '#16A34A';
      ctx.beginPath();
      ctx.ellipse(0, -13, 15, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FEF3C7';
      ctx.fillRect(-13, -7, 26, 4);

      ctx.fillStyle = '#4ADE80';
      ctx.beginPath();
      ctx.ellipse(spinShift, -15, 6, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    const walk = Math.sin(e.animTime * 10) * 3;
    // Feet
    ctx.fillStyle = '#F59E0B';
    drawRoundedRect(ctx, -10 + walk, -7, 9, 7, 3);
    ctx.fill();
    ctx.stroke();
    drawRoundedRect(ctx, 1 - walk, -7, 9, 7, 3);
    ctx.fill();
    ctx.stroke();

    // Emerald armored shell on back
    ctx.fillStyle = flash ? '#FFFFFF' : '#15803D';
    ctx.beginPath();
    ctx.ellipse(-3, -18, 12, 13, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#4ADE80';
    ctx.beginPath();
    ctx.ellipse(-5, -20, 5, 6, -0.2, 0, Math.PI * 2);
    ctx.fill();

    // Cream front chest & head
    ctx.fillStyle = '#FDE68A';
    ctx.beginPath();
    ctx.arc(8, -26, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Eye
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(11, -27, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (e.kind === 'hoppity') {
    const crouching = e.telegraphTimer > 0;
    const sx = crouching ? 1.24 : 1;
    const sy = crouching ? 0.72 : 1;
    ctx.scale(e.facing * sx, sy);
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2;

    // Visible telegraph warning ring right above Hoppity before leap!
    if (crouching) {
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(0, -40, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Wings
    const flap = Math.sin(worldTime * 20) * 6;
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.ellipse(-8, -20 + flap * 0.4, 9, 5, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Vivid purple-berry feathered body
    ctx.fillStyle = flash ? '#FFFFFF' : '#9333EA';
    ctx.beginPath();
    ctx.ellipse(0, -15, 13, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Crest + bright eyes
    ctx.fillStyle = '#F43F5E';
    ctx.beginPath();
    ctx.moveTo(-4, -28);
    ctx.lineTo(1, -35);
    ctx.lineTo(6, -28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(6, -18, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(7.5, -18, 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
    return;
  }

  if (e.kind === 'chomper') {
    if (e.chomperPhase === 'hidden') {
      ctx.restore();
      return;
    }

    // Telegraph warning indicator peeking from pipe mouth!
    if (e.chomperPhase === 'telegraph') {
      const pulse = 0.5 + 0.5 * Math.sin(worldTime * 28);
      ctx.fillStyle = `rgba(239, 68, 68, ${0.45 + pulse * 0.45})`;
      ctx.beginPath();
      ctx.arc(0, -e.h + 4, 9 + pulse * 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#22C55E';
      ctx.beginPath();
      ctx.ellipse(-8, -e.h + 10, 7, 4, -0.4, 0, Math.PI * 2);
      ctx.ellipse(8, -e.h + 10, 7, 4, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2;

    // Green stem
    ctx.fillStyle = '#16A34A';
    ctx.fillRect(-5, -20, 10, 22);
    ctx.strokeRect(-5, -20, 10, 22);

    // Chomp jaws opening/closing
    const bite = 0.25 + 0.25 * Math.abs(Math.sin(worldTime * 9));
    ctx.fillStyle = flash ? '#FFFFFF' : '#DC2626';
    ctx.beginPath();
    ctx.arc(0, -28, 14, -Math.PI * 0.5 + bite, Math.PI * 1.5 - bite);
    ctx.lineTo(0, -28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // White spots
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-6, -24, 2.5, 0, Math.PI * 2);
    ctx.arc(6, -24, 2.5, 0, Math.PI * 2);
    ctx.arc(0, -18, 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}

function drawPickup(ctx: CanvasRenderingContext2D, item: PickupEntity, worldTime: number): void {
  const cx = item.x + item.w * 0.5;
  const cy = item.y + item.h * 0.5;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 2;

  if (item.kind === 'mushroom' || item.kind === 'oneup') {
    const capColor = item.kind === 'oneup' ? '#22C55E' : '#EF4444';
    // Stem
    ctx.fillStyle = '#FEF3C7';
    drawRoundedRect(ctx, -8, 0, 16, 14, 4);
    ctx.fill();
    ctx.stroke();
    // Cap
    ctx.fillStyle = capColor;
    ctx.beginPath();
    ctx.arc(0, 0, 14, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // White spots
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-6, -6, 3.2, 0, Math.PI * 2);
    ctx.arc(6, -6, 3.2, 0, Math.PI * 2);
    ctx.arc(0, -10, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.kind === 'flower') {
    const pulse = 1 + Math.sin(worldTime * 10) * 0.08;
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#16A34A';
    ctx.fillRect(-3, 2, 6, 13);
    ctx.fillStyle = '#F97316';
    ctx.beginPath();
    ctx.ellipse(0, -4, 13, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.ellipse(0, -4, 7, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.kind === 'star') {
    ctx.rotate(Math.sin(worldTime * 8) * 0.2);
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 15 : 7;
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawFireball(ctx: CanvasRenderingContext2D, fb: FireballEntity, worldTime: number): void {
  ctx.save();
  ctx.translate(fb.x, fb.y);
  ctx.rotate(worldTime * 18);
  ctx.fillStyle = '#F97316';
  ctx.beginPath();
  ctx.arc(0, 0, fb.radius + 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FEF08A';
  ctx.beginPath();
  ctx.arc(0, 0, fb.radius - 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function renderFrame(
  ctx: CanvasRenderingContext2D,
  state: SimulationState,
  particles: Particle[],
  popups: ScorePopup[],
  canvasCssW: number,
  canvasCssH: number
): number {
  const scale = Math.min(canvasCssH / WORLD_HEIGHT, canvasCssW / (11 * TILE_SIZE));
  const viewW = canvasCssW / scale;
  const verticalOffset = Math.max(0, canvasCssH / scale - WORLD_HEIGHT);

  ctx.save();
  ctx.scale(scale, scale);

  // Fill extra upper sky cleanly on tall portrait screens
  if (verticalOffset > 0) {
    ctx.fillStyle =
      state.theme === 'underground'
        ? '#0B1224'
        : state.theme === 'sky'
        ? '#1E3A8A'
        : '#3B95F6';
    ctx.fillRect(0, 0, viewW, verticalOffset + 4);
  }
  ctx.translate(0, verticalOffset);

  // Camera trauma shake (trauma * trauma)
  const shake = state.trauma * state.trauma * 10;
  const shakeX = shake > 0.1 ? (Math.random() * 2 - 1) * shake : 0;
  const shakeY = shake > 0.1 ? (Math.random() * 2 - 1) * shake : 0;

  drawBackdrop(ctx, state, viewW);

  ctx.save();
  ctx.translate(Math.round(-state.cameraX + shakeX), Math.round(shakeY));

  // Draw Pipe Chompers BEHIND pipes so they cleanly emerge from inside the pipe!
  for (const e of state.enemies) {
    if (e.kind === 'chomper') {
      drawEnemy(ctx, e, state.worldTime);
    }
  }

  // Draw pickups emerging behind blocks
  for (const item of state.pickups) {
    if (item.emerging) drawPickup(ctx, item, state.worldTime);
  }

  // Draw visible tiles only (culled to viewport)
  const minCol = Math.max(0, Math.floor(state.cameraX / TILE_SIZE) - 1);
  const maxCol = Math.min(state.cols - 1, Math.ceil((state.cameraX + viewW) / TILE_SIZE) + 1);
  for (let r = 0; r < LEVEL_ROWS; r++) {
    for (let c = minCol; c <= maxCol; c++) {
      const tile = state.tiles[r * state.cols + c] as TileType;
      if (tile !== TileType.Empty) {
        drawTile(ctx, state, c, r, tile, c * TILE_SIZE, r * TILE_SIZE);
      }
    }
  }

  // Draw moving platforms
  for (const plat of state.platforms) {
    ctx.fillStyle = '#F59E0B';
    drawRoundedRect(ctx, plat.x, plat.y, plat.w, plat.h, 5);
    ctx.fill();
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(plat.x + 4, plat.y + 2, plat.w - 8, 4);
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, plat.x + 0.5, plat.y + 0.5, plat.w - 1, plat.h - 1, 5);
    ctx.stroke();
  }

  drawCheckpointAndFlagpole(ctx, state);

  // Active emerged pickups
  for (const item of state.pickups) {
    if (!item.emerging) drawPickup(ctx, item, state.worldTime);
  }

  // Ground & airborne enemies
  for (const e of state.enemies) {
    if (e.kind !== 'chomper') {
      drawEnemy(ctx, e, state.worldTime);
    }
  }

  // Fireballs
  for (const fb of state.fireballs) {
    drawFireball(ctx, fb, state.worldTime);
  }

  // Super Dodo Hero
  drawPlayer(ctx, state.player, state.worldTime);

  // Pooled particles
  for (let i = 0; i < particles.length; i++) {
    const pt = particles[i];
    if (!pt.active) continue;
    const t = Math.max(0, pt.life / pt.maxLife);
    ctx.save();
    ctx.globalAlpha = t * pt.alpha;
    ctx.translate(pt.x, pt.y);
    ctx.rotate(pt.rotation);
    ctx.fillStyle = pt.color;
    if (pt.shape === 'circle') {
      ctx.beginPath();
      ctx.arc(0, 0, pt.size * 0.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (pt.shape === 'ring') {
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, pt.size * (1.8 - t), 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.fillRect(-pt.size * 0.5, -pt.size * 0.5, pt.size, pt.size);
    }
    ctx.restore();
  }

  // Pooled score popups
  ctx.font = '800 16px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < popups.length; i++) {
    const pop = popups[i];
    if (!pop.active) continue;
    const alpha = Math.min(1, (pop.life / pop.maxLife) * 1.6);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#0F172A';
    ctx.strokeText(pop.text, pop.x, pop.y);
    ctx.fillStyle = pop.color;
    ctx.fillText(pop.text, pop.x, pop.y);
    ctx.restore();
  }

  ctx.restore();
  ctx.restore();

  return viewW;
}
