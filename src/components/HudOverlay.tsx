import React from 'react';
import { HudSnapshot } from '../game/types';

interface HudOverlayProps {
  hud: HudSnapshot;
  onToggleMute: () => void;
  onPause: () => void;
  onRestart: () => void;
  onTouchControl: (control: 'left' | 'right' | 'sprint' | 'jump', pressed: boolean) => void;
  onTouchFire: () => void;
}

const HeartSocketIcon: React.FC<{ filled: boolean }> = ({ filled }) => (
  <svg viewBox="0 0 24 24" className="w-5 h-5 sm:w-6 sm:h-6 shrink-0" aria-hidden="true">
    <path
      d="M12 21s-7.2-4.6-9.5-8.9C.7 8.8 2.4 4.5 6.4 4.5c2.2 0 4 1.2 5.6 3.1 1.6-1.9 3.4-3.1 5.6-3.1 4 0 5.7 4.3 3.9 7.6C19.2 16.4 12 21 12 21z"
      fill={filled ? '#EF4444' : 'rgba(15, 23, 42, 0.55)'}
      stroke="#0F172A"
      strokeWidth="2.2"
      strokeLinejoin="round"
    />
    {filled && (
      <path
        d="M6.3 7.6c-1.1.2-2 1.2-2 2.4"
        fill="none"
        stroke="#FCA5A5"
        strokeWidth="2"
        strokeLinecap="round"
      />
    )}
  </svg>
);

const CoinSvgIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" className="w-5 h-5 sm:w-6 sm:h-6 shrink-0" aria-hidden="true">
    <ellipse cx="12" cy="12" rx="8.5" ry="10" fill="#FACC15" stroke="#0F172A" strokeWidth="2.2" />
    <rect x="10.2" y="6.5" width="3.6" height="11" rx="1.2" fill="#FEF08A" />
  </svg>
);

export const HudOverlay: React.FC<HudOverlayProps> = ({
  hud,
  onToggleMute,
  onPause,
  onRestart,
  onTouchControl,
  onTouchFire,
}) => {
  const maxHearts = Math.max(3, hud.lives);
  const lowTime = hud.timeRemaining <= 30;

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-3 sm:p-4">
      {/* Top Perimeter Arcade HUD Strip (<= 3 compact clusters, >88% clear playfield) */}
      <div className="flex items-start justify-between gap-2 w-full">
        {/* Top-Left Cluster: Score + Lives + Power State */}
        <div className="flex flex-col gap-1 min-w-0">
          <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3">
            <div className="flex flex-col leading-none">
              <span className="font-arcade text-[10px] sm:text-[11px] font-extrabold tracking-widest text-[#FEF08A] hud-stroke-sm">
                SCORE
              </span>
              <span
                className="font-arcade text-lg sm:text-2xl font-extrabold text-white hud-stroke"
                data-testid="hud-score"
              >
                {String(hud.score).padStart(6, '0')}
              </span>
            </div>

            <div className="flex items-center gap-0.5 sm:gap-1" aria-label={`Lives: ${hud.lives}`}>
              {Array.from({ length: Math.min(5, maxHearts) }).map((_, idx) => (
                <HeartSocketIcon key={idx} filled={idx < hud.lives} />
              ))}
              {hud.lives > 5 && (
                <span className="font-arcade text-xs font-extrabold text-white hud-stroke-sm">
                  +{hud.lives - 5}
                </span>
              )}
            </div>
          </div>

          {(hud.power !== 'small' || hud.starActive) && (
            <div className="flex items-center gap-2 font-arcade text-[11px] font-extrabold tracking-wider">
              {hud.starActive && (
                <span className="text-[#FDE047] hud-stroke-sm">STAR INVINCIBLE</span>
              )}
              {hud.power === 'fire' && (
                <span className="text-[#FB923C] hud-stroke-sm">FIRE DODO [X]</span>
              )}
              {hud.power === 'super' && (
                <span className="text-[#4ADE80] hud-stroke-sm">SUPER DODO</span>
              )}
            </div>
          )}
        </div>

        {/* Top-Center Cluster: Coins, World, Time */}
        <div className="flex items-center gap-2.5 sm:gap-7 shrink-0">
          <div className="flex items-center gap-1 sm:gap-1.5">
            <CoinSvgIcon />
            <span
              className="font-arcade text-base sm:text-2xl font-extrabold text-white hud-stroke"
              data-testid="hud-coins"
            >
              ×{String(hud.coins).padStart(2, '0')}
            </span>
          </div>

          <div className="hidden sm:flex flex-col items-center leading-none">
            <span className="font-arcade text-[10px] font-extrabold tracking-widest text-[#FEF08A] hud-stroke-sm">
              WORLD
            </span>
            <span className="font-arcade text-xl font-extrabold text-white hud-stroke">
              {hud.levelCode}
            </span>
          </div>

          <div className="flex flex-col items-end leading-none">
            <span className="font-arcade text-[10px] sm:text-[11px] font-extrabold tracking-widest text-[#FEF08A] hud-stroke-sm">
              TIME
            </span>
            <span
              className={`font-arcade text-base sm:text-2xl font-extrabold hud-stroke ${
                lowTime ? 'text-[#F87171]' : 'text-white'
              }`}
              data-testid="hud-time"
            >
              {String(hud.timeRemaining).padStart(3, '0')}
            </span>
          </div>
        </div>

        {/* Top-Right Cluster: Compact Square Utility Controls (Mute [M], Pause [P], Restart [R]) */}
        <div className="flex items-center gap-1 sm:gap-1.5 pointer-events-auto shrink-0">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            aria-label={hud.muted ? 'Unmute audio (M)' : 'Mute audio (M)'}
            title="Mute (M)"
            className="w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center rounded-lg bg-[#0F172A]/85 hover:bg-[#1E293B] text-white border-2 border-[#334155] shadow-[0_3px_0_#0F172A] cursor-pointer"
          >
            {hud.muted ? (
              <svg viewBox="0 0 24 24" className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M11 5L6 9H2v6h4l5 4V5z" strokeLinejoin="round" />
                <path d="M22 9l-6 6M16 9l6 6" strokeLinecap="round" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M11 5L6 9H2v6h4l5 4V5z" strokeLinejoin="round" />
                <path d="M15.5 8.5a5 5 0 010 7M19 5a9 9 0 010 14" strokeLinecap="round" />
              </svg>
            )}
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            aria-label="Pause game (P)"
            title="Pause (P)"
            className="w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center rounded-lg bg-[#0F172A]/85 hover:bg-[#1E293B] text-white border-2 border-[#334155] shadow-[0_3px_0_#0F172A] cursor-pointer"
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4 sm:w-5 sm:h-5" fill="currentColor">
              <rect x="6" y="5" width="4" height="14" rx="1" />
              <rect x="14" y="5" width="4" height="14" rx="1" />
            </svg>
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onRestart();
            }}
            aria-label="Restart level (R)"
            title="Restart (R)"
            className="w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center rounded-lg bg-[#0F172A]/85 hover:bg-[#1E293B] text-white border-2 border-[#334155] shadow-[0_3px_0_#0F172A] cursor-pointer"
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M3 12a9 9 0 103-6.7L3 8" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M3 3v5h5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
      </div>

      {/* Mobile Touch Controls (shown strictly on small touch screens) */}
      <div className="flex md:hidden items-end justify-between w-full pb-2 pointer-events-none">
        <div className="flex items-center gap-2.5 pointer-events-auto">
          <button
            type="button"
            aria-label="Move Left"
            onPointerDown={(e) => {
              e.preventDefault();
              onTouchControl('left', true);
            }}
            onPointerUp={() => onTouchControl('left', false)}
            onPointerCancel={() => onTouchControl('left', false)}
            onPointerLeave={() => onTouchControl('left', false)}
            className="w-14 h-14 rounded-xl bg-[#0F172A]/80 active:bg-[#334155] text-white border-2 border-white/30 flex items-center justify-center font-arcade text-xl font-extrabold"
          >
            ◀
          </button>
          <button
            type="button"
            aria-label="Move Right"
            onPointerDown={(e) => {
              e.preventDefault();
              onTouchControl('right', true);
            }}
            onPointerUp={() => onTouchControl('right', false)}
            onPointerCancel={() => onTouchControl('right', false)}
            onPointerLeave={() => onTouchControl('right', false)}
            className="w-14 h-14 rounded-xl bg-[#0F172A]/80 active:bg-[#334155] text-white border-2 border-white/30 flex items-center justify-center font-arcade text-xl font-extrabold"
          >
            ▶
          </button>
        </div>

        <div className="flex items-center gap-2.5 pointer-events-auto">
          {hud.power === 'fire' && (
            <button
              type="button"
              aria-label="Throw Fireball"
              onPointerDown={(e) => {
                e.preventDefault();
                onTouchFire();
              }}
              className="w-13 h-13 rounded-full bg-[#EA580C]/90 active:bg-[#F97316] text-white border-2 border-[#FEF08A] flex items-center justify-center font-arcade text-xs font-extrabold"
            >
              FIRE
            </button>
          )}
          <button
            type="button"
            aria-label="Jump"
            onPointerDown={(e) => {
              e.preventDefault();
              onTouchControl('jump', true);
            }}
            onPointerUp={() => onTouchControl('jump', false)}
            onPointerCancel={() => onTouchControl('jump', false)}
            onPointerLeave={() => onTouchControl('jump', false)}
            className="w-16 h-16 rounded-full bg-[#DC2626]/90 active:bg-[#EF4444] text-white border-2 border-white/50 shadow-[0_4px_0_#0F172A] flex items-center justify-center font-display text-sm font-extrabold uppercase tracking-wider"
          >
            Jump
          </button>
        </div>
      </div>
    </div>
  );
};
