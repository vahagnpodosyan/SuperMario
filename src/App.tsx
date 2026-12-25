/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import { HudOverlay } from './components/HudOverlay';
import { StatusModals } from './components/StatusModals';
import { TitleOverlay } from './components/TitleOverlay';
import { SuperDodoEngine } from './game/engine';
import { HudSnapshot } from './game/types';

const INITIAL_HUD: HudSnapshot = {
  mode: 'title',
  score: 0,
  bestScore: 0,
  coins: 0,
  lives: 3,
  power: 'small',
  starActive: false,
  levelIndex: 0,
  levelCode: '1-1',
  levelName: 'Sunlit Dodo Meadows',
  timeRemaining: 240,
  progressPct: 0,
  clearTime: 0,
  damageTaken: 0,
  enemiesDefeated: 0,
  highestUnlockedLevel: 0,
  hasNextLevel: true,
  muted: false,
};

export default function App() {
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<SuperDodoEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);

  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;

    const params = new URLSearchParams(window.location.search);
    const autostart = params.get('autostart') === '1';

    const engine = new SuperDodoEngine(
      host,
      {
        onHudChange: (snapshot) => {
          setHud(snapshot);
        },
      },
      autostart
    );
    engineRef.current = engine;

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#111827]">
      {/* Isolated Canvas mount sibling: React HUD updates never tear down or reset simulation */}
      <div ref={canvasHostRef} className="fixed inset-0 w-full h-full" />

      {hud.mode === 'title' && (
        <TitleOverlay
          hud={hud}
          onStart={() => engineRef.current?.startGame()}
          onSelectLevel={(idx) => engineRef.current?.selectTitleLevel(idx)}
        />
      )}

      {hud.mode !== 'title' && (
        <HudOverlay
          hud={hud}
          onToggleMute={() => engineRef.current?.toggleMute()}
          onPause={() => engineRef.current?.pauseGame()}
          onRestart={() => engineRef.current?.restartLevel()}
          onTouchControl={(ctrl, pressed) => engineRef.current?.setTouchControl(ctrl, pressed)}
          onTouchFire={() => engineRef.current?.triggerTouchFire()}
        />
      )}

      <StatusModals
        hud={hud}
        onResume={() => engineRef.current?.resumeGame()}
        onRestart={() => engineRef.current?.restartLevel()}
        onNextLevel={() => engineRef.current?.nextLevel()}
        onPlayFromStart={() => engineRef.current?.startGame(0)}
        onReturnToTitle={() => engineRef.current?.returnToTitle()}
      />
    </main>
  );
}
