import React from 'react';
import { HudSnapshot } from '../game/types';

interface StatusModalsProps {
  hud: HudSnapshot;
  onResume: () => void;
  onRestart: () => void;
  onNextLevel: () => void;
  onPlayFromStart: () => void;
  onReturnToTitle: () => void;
}

export const StatusModals: React.FC<StatusModalsProps> = ({
  hud,
  onResume,
  onRestart,
  onNextLevel,
  onPlayFromStart,
  onReturnToTitle,
}) => {
  if (hud.mode !== 'paused' && hud.mode !== 'victory' && hud.mode !== 'defeat') {
    return null;
  }

  const isPaused = hud.mode === 'paused';
  const isVictory = hud.mode === 'victory';

  const heading = isPaused
    ? 'Game Paused'
    : isVictory
    ? hud.hasNextLevel
      ? `World ${hud.levelCode} Clear!`
      : 'All Worlds Cleared!'
    : 'Game Over';

  const subtitle = isPaused
    ? `World ${hud.levelCode} · ${hud.levelName}`
    : isVictory
    ? hud.hasNextLevel
      ? 'Flagpole captured! Ready for the next world.'
      : 'Super Dodo conquered every world in the kingdom!'
    : `Reached ${hud.progressPct}% of World ${hud.levelCode}`;

  const accentBorder = isVictory
    ? 'border-[#FACC15]'
    : isPaused
    ? 'border-[#60A5FA]'
    : 'border-[#EF4444]';

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#0F172A]/75"
      role="dialog"
      aria-modal="true"
      aria-labelledby="status-modal-title"
    >
      <div
        className={`w-full max-w-md rounded-2xl bg-[#1E293B] border-[3px] ${accentBorder} shadow-[0_10px_0_rgba(15,23,42,0.85)] p-6 text-center text-white`}
      >
        <h2
          id="status-modal-title"
          className="font-display text-3xl font-extrabold tracking-tight text-white"
        >
          {heading}
        </h2>
        <p className="mt-1.5 text-sm font-medium text-slate-300">{subtitle}</p>

        {/* 3 crisp tabular-nums metric tiles */}
        <div className="mt-5 grid grid-cols-3 gap-2.5">
          <div className="rounded-xl bg-[#0F172A] border border-slate-700 py-3 px-2">
            <div className="font-arcade text-[10px] font-bold tracking-wider text-slate-400">
              SCORE
            </div>
            <div className="mt-1 font-arcade text-base font-extrabold text-[#FEF08A]">
              {hud.score}
            </div>
          </div>

          <div className="rounded-xl bg-[#0F172A] border border-slate-700 py-3 px-2">
            <div className="font-arcade text-[10px] font-bold tracking-wider text-slate-400">
              {isVictory ? 'CLEAR TIME' : 'BEST'}
            </div>
            <div className="mt-1 font-arcade text-base font-extrabold text-white">
              {isVictory ? `${hud.clearTime}s` : hud.bestScore}
            </div>
          </div>

          <div className="rounded-xl bg-[#0F172A] border border-slate-700 py-3 px-2">
            <div className="font-arcade text-[10px] font-bold tracking-wider text-slate-400">
              {isVictory ? 'FOES KO' : 'COINS'}
            </div>
            <div className="mt-1 font-arcade text-base font-extrabold text-[#4ADE80]">
              {isVictory ? hud.enemiesDefeated : hud.coins}
            </div>
          </div>
        </div>

        {/* Focused action controls */}
        <div className="mt-6 flex flex-col gap-2.5">
          {isPaused && (
            <>
              <button
                type="button"
                onClick={onResume}
                className="w-full py-3 rounded-xl bg-[#16A34A] hover:bg-[#22C55E] text-white font-display font-extrabold text-base tracking-wide border-2 border-[#0F172A] shadow-[0_4px_0_#0F172A] cursor-pointer whitespace-nowrap"
              >
                Resume
              </button>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={onRestart}
                  className="py-2.5 rounded-xl bg-[#334155] hover:bg-[#475569] text-white font-display font-bold text-sm border-2 border-[#0F172A] cursor-pointer whitespace-nowrap"
                >
                  Restart
                </button>
                <button
                  type="button"
                  onClick={onReturnToTitle}
                  className="py-2.5 rounded-xl bg-[#334155] hover:bg-[#475569] text-white font-display font-bold text-sm border-2 border-[#0F172A] cursor-pointer whitespace-nowrap"
                >
                  Title Screen
                </button>
              </div>
            </>
          )}

          {isVictory && (
            <>
              {hud.hasNextLevel ? (
                <button
                  type="button"
                  data-start="true"
                  onClick={onNextLevel}
                  className="w-full py-3 rounded-xl bg-[#FACC15] hover:bg-[#FDE047] text-[#0F172A] font-display font-extrabold text-base tracking-wide border-2 border-[#0F172A] shadow-[0_4px_0_#0F172A] cursor-pointer whitespace-nowrap"
                >
                  Next World
                </button>
              ) : (
                <button
                  type="button"
                  data-start="true"
                  onClick={onPlayFromStart}
                  className="w-full py-3 rounded-xl bg-[#FACC15] hover:bg-[#FDE047] text-[#0F172A] font-display font-extrabold text-base tracking-wide border-2 border-[#0F172A] shadow-[0_4px_0_#0F172A] cursor-pointer whitespace-nowrap"
                >
                  Play Again
                </button>
              )}
              <button
                type="button"
                onClick={onReturnToTitle}
                className="w-full py-2.5 rounded-xl bg-[#334155] hover:bg-[#475569] text-white font-display font-bold text-sm border-2 border-[#0F172A] cursor-pointer whitespace-nowrap"
              >
                Title Screen
              </button>
            </>
          )}

          {hud.mode === 'defeat' && (
            <>
              <button
                type="button"
                data-start="true"
                onClick={onRestart}
                className="w-full py-3 rounded-xl bg-[#DC2626] hover:bg-[#EF4444] text-white font-display font-extrabold text-base tracking-wide border-2 border-[#0F172A] shadow-[0_4px_0_#0F172A] cursor-pointer whitespace-nowrap"
              >
                Try Again
              </button>
              <button
                type="button"
                onClick={onReturnToTitle}
                className="w-full py-2.5 rounded-xl bg-[#334155] hover:bg-[#475569] text-white font-display font-bold text-sm border-2 border-[#0F172A] cursor-pointer whitespace-nowrap"
              >
                Title Screen
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
