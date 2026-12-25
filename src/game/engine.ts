import { RetroAudio } from './audio';
import { LEVELS } from './levels';
import { createSimulationState, stepSimulation } from './physics';
import { renderFrame } from './renderer';
import {
  GameEvent,
  GameMode,
  HudSnapshot,
  InputSnapshot,
  Particle,
  ScorePopup,
  SimulationState,
  TILE_SIZE,
} from './types';

const STORAGE_BEST_KEY = 'super_dodo_best_score_v1';
const STORAGE_UNLOCK_KEY = 'super_dodo_unlocked_world_v1';

const PARTICLE_POOL_SIZE = 160;
const POPUP_POOL_SIZE = 24;

export interface EngineCallbacks {
  onHudChange: (hud: HudSnapshot) => void;
}

export class SuperDodoEngine {
  private host: HTMLElement;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private callbacks: EngineCallbacks;
  private audio = new RetroAudio();

  private state: SimulationState;
  private particles: Particle[];
  private popups: ScorePopup[];
  private particleCursor = 0;
  private popupCursor = 0;

  private keysHeld = new Set<string>();
  private touchHeld = {
    left: false,
    right: false,
    sprint: false,
    jump: false,
  };
  private jumpQueued = false;
  private fireQueued = false;

  private rafId: number | null = null;
  private lastTs = 0;
  private cssW = 1280;
  private cssH = 720;
  private viewportWorldWidth = 960;
  private resizeObserver: ResizeObserver | null = null;
  private lastHudKey = '';
  private destroyed = false;

  constructor(host: HTMLElement, callbacks: EngineCallbacks, autostart: boolean) {
    this.host = host;
    this.callbacks = callbacks;

    this.canvas = document.createElement('canvas');
    this.canvas.className = 'block w-full h-full';
    this.canvas.setAttribute('data-testid', 'game-canvas');
    this.canvas.tabIndex = 0;
    this.host.appendChild(this.canvas);

    const ctx = this.canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas2D context unavailable');
    this.ctx = ctx;

    // Pre-allocate zero-GC pooled particle & popup ring buffers
    this.particles = Array.from({ length: PARTICLE_POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 6,
      color: '#FFFFFF',
      alpha: 1,
      life: 0,
      maxLife: 0.4,
      gravity: 0,
      shape: 'square',
      rotation: 0,
      vRot: 0,
    }));

    this.popups = Array.from({ length: POPUP_POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: 0,
      vy: -55,
      text: '',
      color: '#FFFFFF',
      life: 0,
      maxLife: 0.85,
    }));

    const savedBest = this.readNumberStorage(STORAGE_BEST_KEY, 0);
    const savedUnlock = Math.min(LEVELS.length - 1, this.readNumberStorage(STORAGE_UNLOCK_KEY, 0));

    this.state = createSimulationState({
      levelIndex: 0,
      mode: autostart ? 'playing' : 'title',
      bestScore: savedBest,
      highestUnlockedLevel: savedUnlock,
    });

    this.syncBodyState();
    this.setupResizeObserver();
    this.bindEvents();
    this.emitHud(true);

    if (autostart) {
      this.audio.startMusic();
    }

    this.lastTs = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  private readNumberStorage(key: string, fallback: number): number {
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = Number.parseInt(raw, 10);
      return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
    } catch {
      return fallback;
    }
  }

  private persistProgress(): void {
    try {
      window.localStorage.setItem(STORAGE_BEST_KEY, String(this.state.bestScore));
      window.localStorage.setItem(STORAGE_UNLOCK_KEY, String(this.state.highestUnlockedLevel));
    } catch {
      // ignore storage errors in private sandboxes
    }
  }

  private setupResizeObserver(): void {
    const updateSize = () => {
      const rect = this.host.getBoundingClientRect();
      this.cssW = Math.max(320, Math.round(rect.width || window.innerWidth));
      this.cssH = Math.max(240, Math.round(rect.height || window.innerHeight));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.round(this.cssW * dpr);
      this.canvas.height = Math.round(this.cssH * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    updateSize();
    this.resizeObserver = new ResizeObserver(updateSize);
    this.resizeObserver.observe(this.host);
  }

  private bindEvents(): void {
    window.addEventListener('keydown', this.onKeyDown, { passive: false });
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
  }

  public destroy(): void {
    this.destroyed = true;
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    this.audio.stopMusic();
    this.resizeObserver?.disconnect();
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    if (this.canvas.parentElement === this.host) {
      this.host.removeChild(this.canvas);
    }
  }

  private clearInputs(): void {
    this.keysHeld.clear();
    this.touchHeld.left = false;
    this.touchHeld.right = false;
    this.touchHeld.sprint = false;
    this.touchHeld.jump = false;
    this.jumpQueued = false;
    this.fireQueued = false;
  }

  private onBlur = (): void => {
    this.clearInputs();
  };

  private onVisibilityChange = (): void => {
    if (document.hidden) {
      this.clearInputs();
    }
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    const code = e.code;

    // Prevent page scroll on gameplay keys
    if (
      code === 'Space' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight'
    ) {
      e.preventDefault();
    }

    // Mute shortcut works everywhere
    if (code === 'KeyM' && !e.repeat) {
      this.toggleMute();
      return;
    }

    // Title start via Enter or Space
    if (this.state.mode === 'title') {
      if ((code === 'Enter' || code === 'Space') && !e.repeat) {
        this.startGame(this.state.levelIndex);
      }
      return;
    }

    // Pause / Resume via Escape or P
    if ((code === 'Escape' || code === 'KeyP') && !e.repeat) {
      if (this.state.mode === 'playing') {
        this.pauseGame();
      } else if (this.state.mode === 'paused') {
        this.resumeGame();
      }
      return;
    }

    // Quick Restart via R while playing or paused
    if (code === 'KeyR' && !e.repeat && (this.state.mode === 'playing' || this.state.mode === 'paused')) {
      this.restartLevel();
      return;
    }

    // Victory / Defeat quick action via Enter / Space
    if ((this.state.mode === 'victory' || this.state.mode === 'defeat') && !e.repeat) {
      if (code === 'Enter' || code === 'Space') {
        if (this.state.mode === 'victory' && this.state.levelIndex + 1 < LEVELS.length) {
          this.nextLevel();
        } else {
          this.startGame(this.state.mode === 'victory' ? 0 : this.state.levelIndex);
        }
      }
      return;
    }

    if (this.state.mode !== 'playing') return;

    const alreadyHeld = this.keysHeld.has(code);
    this.keysHeld.add(code);

    if (!alreadyHeld) {
      if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW' || code === 'KeyZ') {
        this.jumpQueued = true;
      }
      if (code === 'KeyX' || code === 'KeyF' || code === 'KeyK') {
        this.fireQueued = true;
      }
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keysHeld.delete(e.code);
  };

  // Touch input bridge for mobile play
  public setTouchControl(control: 'left' | 'right' | 'sprint' | 'jump', pressed: boolean): void {
    if (control === 'jump' && pressed && !this.touchHeld.jump) {
      this.jumpQueued = true;
    }
    this.touchHeld[control] = pressed;
  }

  public triggerTouchFire(): void {
    this.fireQueued = true;
  }

  public selectTitleLevel(levelIndex: number): void {
    if (levelIndex > this.state.highestUnlockedLevel) return;
    this.state = createSimulationState({
      levelIndex,
      mode: 'title',
      bestScore: this.state.bestScore,
      highestUnlockedLevel: this.state.highestUnlockedLevel,
    });
    this.emitHud(true);
  }

  public startGame(levelIndex = this.state.levelIndex): void {
    const safeIndex = Math.max(0, Math.min(this.state.highestUnlockedLevel, levelIndex));
    this.clearParticles();
    this.clearInputs();
    this.state = createSimulationState({
      levelIndex: safeIndex,
      mode: 'playing',
      bestScore: this.state.bestScore,
      highestUnlockedLevel: this.state.highestUnlockedLevel,
    });
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    this.canvas.focus({ preventScroll: true });
    this.syncBodyState();
    this.audio.unlock();
    this.audio.startMusic();
    this.emitHud(true);
  }

  public nextLevel(): void {
    const nextIdx = Math.min(LEVELS.length - 1, this.state.levelIndex + 1);
    this.clearParticles();
    this.clearInputs();
    this.state = createSimulationState({
      levelIndex: nextIdx,
      mode: 'playing',
      bestScore: this.state.bestScore,
      highestUnlockedLevel: Math.max(this.state.highestUnlockedLevel, nextIdx),
      carryScore: this.state.score,
      carryCoins: this.state.coins,
      carryLives: this.state.lives,
      carryPower: this.state.player.power,
    });
    this.persistProgress();
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    this.canvas.focus({ preventScroll: true });
    this.syncBodyState();
    this.audio.startMusic();
    this.emitHud(true);
  }

  public restartLevel(): void {
    this.startGame(this.state.levelIndex);
  }

  public pauseGame(): void {
    if (this.state.mode !== 'playing') return;
    this.state.mode = 'paused';
    this.clearInputs();
    this.audio.stopMusic();
    this.syncBodyState();
    this.emitHud(true);
  }

  public resumeGame(): void {
    if (this.state.mode !== 'paused') return;
    this.state.mode = 'playing';
    this.clearInputs();
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    this.canvas.focus({ preventScroll: true });
    this.syncBodyState();
    this.audio.startMusic();
    this.emitHud(true);
  }

  public returnToTitle(): void {
    this.clearParticles();
    this.clearInputs();
    this.audio.stopMusic();
    this.state = createSimulationState({
      levelIndex: this.state.levelIndex,
      mode: 'title',
      bestScore: this.state.bestScore,
      highestUnlockedLevel: this.state.highestUnlockedLevel,
    });
    this.syncBodyState();
    this.emitHud(true);
  }

  public toggleMute(): void {
    const nowMuted = this.audio.toggleMute();
    if (!nowMuted && this.state.mode === 'playing') {
      this.audio.startMusic();
    }
    this.emitHud(true);
  }

  private syncBodyState(): void {
    const mapped =
      this.state.mode === 'victory' || this.state.mode === 'defeat'
        ? 'gameover'
        : this.state.mode;
    document.body.dataset.state = mapped;
  }

  private buildInputSnapshot(): InputSnapshot {
    const left =
      this.keysHeld.has('ArrowLeft') || this.keysHeld.has('KeyA') || this.touchHeld.left;
    const right =
      this.keysHeld.has('ArrowRight') || this.keysHeld.has('KeyD') || this.touchHeld.right;
    const down = this.keysHeld.has('ArrowDown') || this.keysHeld.has('KeyS');
    const sprint =
      this.keysHeld.has('ShiftLeft') ||
      this.keysHeld.has('ShiftRight') ||
      this.keysHeld.has('KeyJ') ||
      this.touchHeld.sprint;
    const jumpHeld =
      this.keysHeld.has('Space') ||
      this.keysHeld.has('ArrowUp') ||
      this.keysHeld.has('KeyW') ||
      this.keysHeld.has('KeyZ') ||
      this.touchHeld.jump;

    const snap: InputSnapshot = {
      left,
      right,
      down,
      sprint,
      jumpHeld,
      jumpJustPressed: this.jumpQueued,
      fireJustPressed: this.fireQueued,
    };
    this.jumpQueued = false;
    this.fireQueued = false;
    return snap;
  }

  private clearParticles(): void {
    for (const pt of this.particles) pt.active = false;
    for (const pop of this.popups) pop.active = false;
  }

  private spawnParticle(cfg: Omit<Particle, 'active'>): void {
    const p = this.particles[this.particleCursor];
    this.particleCursor = (this.particleCursor + 1) % PARTICLE_POOL_SIZE;
    p.active = true;
    p.x = cfg.x;
    p.y = cfg.y;
    p.vx = cfg.vx;
    p.vy = cfg.vy;
    p.size = cfg.size;
    p.color = cfg.color;
    p.alpha = cfg.alpha;
    p.life = cfg.life;
    p.maxLife = cfg.maxLife;
    p.gravity = cfg.gravity;
    p.shape = cfg.shape;
    p.rotation = cfg.rotation;
    p.vRot = cfg.vRot;
  }

  private spawnPopup(x: number, y: number, text: string, color: string): void {
    const pop = this.popups[this.popupCursor];
    this.popupCursor = (this.popupCursor + 1) % POPUP_POOL_SIZE;
    pop.active = true;
    pop.x = x;
    pop.y = y;
    pop.vy = -54;
    pop.text = text;
    pop.color = color;
    pop.life = 0.85;
    pop.maxLife = 0.85;
  }

  private spawnEventJuice(ev: GameEvent): void {
    const p = this.state.player;
    if (ev.type === 'jump') {
      for (let i = 0; i < 5; i++) {
        this.spawnParticle({
          x: p.x + p.w * 0.5 + (Math.random() - 0.5) * 14,
          y: p.y + p.h,
          vx: (Math.random() - 0.5) * 90,
          vy: -20 - Math.random() * 50,
          size: 5 + Math.random() * 4,
          color: '#F8FAFC',
          alpha: 0.85,
          life: 0.25,
          maxLife: 0.25,
          gravity: 160,
          shape: 'circle',
          rotation: 0,
          vRot: 0,
        });
      }
    } else if (ev.type === 'land') {
      for (let i = 0; i < 4; i++) {
        this.spawnParticle({
          x: p.x + p.w * 0.5,
          y: p.y + p.h - 2,
          vx: (i < 2 ? -1 : 1) * (40 + Math.random() * 50),
          vy: -25 - Math.random() * 35,
          size: 5,
          color: '#E2E8F0',
          alpha: 0.75,
          life: 0.2,
          maxLife: 0.2,
          gravity: 140,
          shape: 'circle',
          rotation: 0,
          vRot: 0,
        });
      }
    } else if (ev.type === 'coin') {
      this.spawnPopup(ev.x, ev.y - 8, '+100', '#FDE047');
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        this.spawnParticle({
          x: ev.x,
          y: ev.y,
          vx: Math.cos(a) * 95,
          vy: Math.sin(a) * 95 - 40,
          size: 5,
          color: '#FEF08A',
          alpha: 1,
          life: 0.34,
          maxLife: 0.34,
          gravity: 180,
          shape: 'square',
          rotation: a,
          vRot: 8,
        });
      }
    } else if (ev.type === 'brick_break') {
      const dirs = [
        [-110, -340],
        [110, -340],
        [-75, -240],
        [75, -240],
      ];
      for (const [vx, vy] of dirs) {
        this.spawnParticle({
          x: ev.x,
          y: ev.y,
          vx,
          vy,
          size: 13,
          color: this.state.theme === 'underground' ? '#60A5FA' : '#C9562B',
          alpha: 1,
          life: 0.72,
          maxLife: 0.72,
          gravity: 1150,
          shape: 'brick',
          rotation: 0,
          vRot: vx > 0 ? 11 : -11,
        });
      }
    } else if (ev.type === 'stomp' || ev.type === 'enemy_ko') {
      const label = ev.type === 'stomp' && ev.combo > 1 ? `+${ev.points} x${ev.combo}` : `+${ev.points}`;
      this.spawnPopup(ev.x, ev.y - 10, label, '#FFFFFF');
      this.spawnParticle({
        x: ev.x,
        y: ev.y + 8,
        vx: 0,
        vy: 0,
        size: 18,
        color: '#FEF08A',
        alpha: 0.9,
        life: 0.24,
        maxLife: 0.24,
        gravity: 0,
        shape: 'ring',
        rotation: 0,
        vRot: 0,
      });
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const spd = 75 + Math.random() * 110;
        this.spawnParticle({
          x: ev.x,
          y: ev.y + 8,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 60,
          size: 6,
          color: i % 2 === 0 ? '#FDE047' : '#FFFFFF',
          alpha: 1,
          life: 0.36,
          maxLife: 0.36,
          gravity: 340,
          shape: 'square',
          rotation: a,
          vRot: 9,
        });
      }
    } else if (ev.type === 'powerup_collect') {
      const text =
        ev.kind === 'oneup'
          ? '1-UP!'
          : ev.kind === 'star'
          ? 'STAR POWER!'
          : ev.kind === 'flower'
          ? 'FIRE DODO!'
          : 'SUPER DODO!';
      this.spawnPopup(ev.x, ev.y - 14, text, '#4ADE80');
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        this.spawnParticle({
          x: ev.x,
          y: ev.y,
          vx: Math.cos(a) * 140,
          vy: Math.sin(a) * 140,
          size: 6,
          color: i % 2 === 0 ? '#4ADE80' : '#FDE047',
          alpha: 1,
          life: 0.45,
          maxLife: 0.45,
          gravity: 160,
          shape: 'circle',
          rotation: 0,
          vRot: 0,
        });
      }
    } else if (ev.type === 'checkpoint') {
      this.spawnPopup(ev.x, ev.y - 12, 'CHECKPOINT!', '#FDE047');
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        this.spawnParticle({
          x: ev.x,
          y: ev.y,
          vx: Math.cos(a) * 150,
          vy: Math.sin(a) * 150 - 50,
          size: 6,
          color: '#FACC15',
          alpha: 1,
          life: 0.55,
          maxLife: 0.55,
          gravity: 220,
          shape: 'square',
          rotation: a,
          vRot: 8,
        });
      }
    } else if (ev.type === 'flagpole') {
      this.spawnPopup(p.x + p.w * 0.5, p.y - 14, `+${ev.bonus}`, '#FDE047');
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        this.spawnParticle({
          x: this.state.flagCol * TILE_SIZE + 20,
          y: p.y,
          vx: Math.cos(a) * (100 + Math.random() * 140),
          vy: Math.sin(a) * (100 + Math.random() * 140) - 90,
          size: 7,
          color: ['#FACC15', '#4ADE80', '#F43F5E', '#38BDF8'][i % 4],
          alpha: 1,
          life: 0.85,
          maxLife: 0.85,
          gravity: 260,
          shape: 'square',
          rotation: a,
          vRot: 9,
        });
      }
    }
  }

  private updateParticles(dt: number): void {
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      const pt = this.particles[i];
      if (!pt.active) continue;
      pt.life -= dt;
      if (pt.life <= 0) {
        pt.active = false;
        continue;
      }
      pt.vy += pt.gravity * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.rotation += pt.vRot * dt;
    }

    for (let i = 0; i < POPUP_POOL_SIZE; i++) {
      const pop = this.popups[i];
      if (!pop.active) continue;
      pop.life -= dt;
      if (pop.life <= 0) {
        pop.active = false;
        continue;
      }
      pop.y += pop.vy * dt;
    }
  }

  private emitHud(force = false): void {
    const s = this.state;
    const progressPct = Math.max(
      0,
      Math.min(100, Math.round((s.player.x / (s.flagCol * TILE_SIZE)) * 100))
    );
    const roundedTime = Math.ceil(s.timeRemaining);
    const key = [
      s.mode,
      s.score,
      s.bestScore,
      s.coins,
      s.lives,
      s.player.power,
      s.player.starTimer > 0 ? 1 : 0,
      s.levelIndex,
      roundedTime,
      progressPct,
      s.highestUnlockedLevel,
      this.audio.isMuted() ? 1 : 0,
    ].join('|');

    if (!force && key === this.lastHudKey) return;
    this.lastHudKey = key;

    this.callbacks.onHudChange({
      mode: s.mode,
      score: s.score,
      bestScore: s.bestScore,
      coins: s.coins,
      lives: s.lives,
      power: s.player.power,
      starActive: s.player.starTimer > 0,
      levelIndex: s.levelIndex,
      levelCode: s.levelCode,
      levelName: s.levelName,
      timeRemaining: roundedTime,
      progressPct,
      clearTime: Math.round(s.elapsedRunTime),
      damageTaken: s.damageTaken,
      enemiesDefeated: s.enemiesDefeated,
      highestUnlockedLevel: s.highestUnlockedLevel,
      hasNextLevel: s.levelIndex + 1 < LEVELS.length,
      muted: this.audio.isMuted(),
    });
  }

  private loop = (ts: number): void => {
    if (this.destroyed) return;
    const rawDt = Math.max(0, (ts - this.lastTs) / 1000);
    this.lastTs = ts;
    const clampedDt = Math.min(rawDt, 0.05);

    const prevMode: GameMode = this.state.mode;
    const input = this.buildInputSnapshot();

    stepSimulation(this.state, input, clampedDt, this.viewportWorldWidth);

    // Process emitted audio + visual events
    if (this.state.events.length > 0) {
      for (const ev of this.state.events) {
        this.audio.handleEvent(ev);
        this.spawnEventJuice(ev);
      }
    }

    // Skid dust when reversing rapidly
    if (
      this.state.mode === 'playing' &&
      this.state.player.skidding &&
      Math.random() < 0.45
    ) {
      this.spawnParticle({
        x: this.state.player.x + this.state.player.w * 0.5,
        y: this.state.player.y + this.state.player.h - 3,
        vx: -this.state.player.vx * 0.25,
        vy: -30 - Math.random() * 25,
        size: 5,
        color: '#F1F5F9',
        alpha: 0.75,
        life: 0.2,
        maxLife: 0.2,
        gravity: 90,
        shape: 'circle',
        rotation: 0,
        vRot: 0,
      });
    }

    this.updateParticles(clampedDt);

    if (prevMode !== this.state.mode) {
      if (this.state.mode === 'victory' || this.state.mode === 'defeat') {
        this.persistProgress();
        this.audio.stopMusic();
      }
      this.syncBodyState();
    }

    this.viewportWorldWidth = renderFrame(
      this.ctx,
      this.state,
      this.particles,
      this.popups,
      this.cssW,
      this.cssH
    );

    this.emitHud(false);
    this.rafId = requestAnimationFrame(this.loop);
  };
}
