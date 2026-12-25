import React from 'react';
import { LEVELS } from '../game/levels';
import { HudSnapshot } from '../game/types';

interface TitleOverlayProps {
  hud: HudSnapshot;
  onStart: () => void;
  onSelectLevel: (index: number) => void;
}

const LockSvgIcon: React.FC = () => (
  <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
    <rect x="3.5" y="7" width="9" height="6.5" rx="1.5" fill="currentColor" fillOpacity="0.2" />
    <path d="M5.5 7V5a2.5 2.5 0 015 0v2" strokeLinecap="round" />
  </svg>
);

export const TitleOverlay: React.FC<TitleOverlayProps> = ({
  hud,
  onStart,
  onSelectLevel,
}) => {
  return (
    <div className="fixed inset-0 z-20 flex flex-col items-center justify-between pointer-events-none px-4 pt-6 pb-4 sm:pt-9 sm:pb-6">
      {/* Upper calm-sky focal region: bespoke SVG Title Emblem + Start CTA */}
      <div className="flex flex-col items-center pointer-events-auto max-w-xl w-full">
        {/* Bespoke Retro Arcade Title Plaque SVG */}
        <svg
          viewBox="0 0 560 172"
          className="w-full max-w-[430px] sm:max-w-[500px] h-auto"
          role="img"
          aria-label="Super Dodo"
        >
          {/* Crisp baked hard arcade shadow (avoids blurry double-filter shadows) */}
          <rect x="18" y="24" width="528" height="144" rx="18" fill="#0F172A" fillOpacity="0.45" />

          {/* Classic brick-gold arcade sign plaque */}
          <rect
            x="16"
            y="14"
            width="528"
            height="144"
            rx="16"
            fill="#C9562B"
            stroke="#1E293B"
            strokeWidth="7"
          />
          {/* Inner warm highlight bevel */}
          <rect
            x="24"
            y="22"
            width="512"
            height="128"
            rx="10"
            fill="none"
            stroke="#FDBA74"
            strokeWidth="4"
          />
          {/* Four corner arcade rivets */}
          <circle cx="38" cy="36" r="5.5" fill="#FDE047" stroke="#1E293B" strokeWidth="3" />
          <circle cx="522" cy="36" r="5.5" fill="#FDE047" stroke="#1E293B" strokeWidth="3" />
          <circle cx="38" cy="136" r="5.5" fill="#FDE047" stroke="#1E293B" strokeWidth="3" />
          <circle cx="522" cy="136" r="5.5" fill="#FDE047" stroke="#1E293B" strokeWidth="3" />

          {/* Dodo Red Cap Crest integrated at top center */}
          <path
            d="M254 20 C254 2, 294 2, 298 20 Z"
            fill="#DC2626"
            stroke="#1E293B"
            strokeWidth="4"
          />
          <rect
            x="278"
            y="14"
            width="28"
            height="8"
            rx="4"
            fill="#DC2626"
            stroke="#1E293B"
            strokeWidth="3.5"
          />
          <circle cx="274" cy="12" r="5" fill="#FEF08A" />

          {/* Extruded shadow for SUPER */}
          <text
            x="284"
            y="78"
            textAnchor="middle"
            fontFamily="'Bricolage Grotesque', sans-serif"
            fontWeight="800"
            fontSize="44"
            letterSpacing="7"
            fill="#451A03"
          >
            SUPER
          </text>
          <text
            x="280"
            y="74"
            textAnchor="middle"
            fontFamily="'Bricolage Grotesque', sans-serif"
            fontWeight="800"
            fontSize="44"
            letterSpacing="7"
            fill="#FEF08A"
            stroke="#1E293B"
            strokeWidth="5"
            paintOrder="stroke fill"
          >
            SUPER
          </text>

          {/* Extruded shadow for DODO */}
          <text
            x="284"
            y="138"
            textAnchor="middle"
            fontFamily="'Bricolage Grotesque', sans-serif"
            fontWeight="800"
            fontSize="68"
            letterSpacing="9"
            fill="#451A03"
          >
            DODO
          </text>
          <text
            x="280"
            y="134"
            textAnchor="middle"
            fontFamily="'Bricolage Grotesque', sans-serif"
            fontWeight="800"
            fontSize="68"
            letterSpacing="9"
            fill="#FFFFFF"
            stroke="#1E293B"
            strokeWidth="7"
            paintOrder="stroke fill"
          >
            DODO
          </text>
        </svg>

        <span className="mt-1 font-arcade text-xs font-extrabold tracking-[0.22em] text-[#FFFBEB] hud-stroke-sm">
          DODO GAMES EDITION
        </span>

        {/* Primary Play CTA */}
        <button
          type="button"
          data-start="true"
          onClick={onStart}
          className="mt-4 px-10 py-3.5 bg-[#DC2626] hover:bg-[#EF4444] active:translate-y-0.5 text-white font-display font-extrabold text-xl tracking-wider uppercase rounded-xl border-[3px] border-[#0F172A] shadow-[0_5px_0_#0F172A] active:shadow-[0_2px_0_#0F172A] transition-transform cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FDE047] whitespace-nowrap"
        >
          Play World {hud.levelCode}
        </button>

        {/* World selector (unreached stages locked cleanly with SVG icon) */}
        <div
          className="mt-3.5 flex items-center gap-2"
          role="group"
          aria-label="Select world"
        >
          {LEVELS.map((lvl) => {
            const unlocked = lvl.index <= hud.highestUnlockedLevel;
            const active = lvl.index === hud.levelIndex;
            return (
              <button
                key={lvl.code}
                type="button"
                disabled={!unlocked}
                onClick={() => onSelectLevel(lvl.index)}
                aria-label={`World ${lvl.code} ${lvl.name}${unlocked ? '' : ' (Locked)'}`}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border-2 font-arcade font-bold text-xs tracking-wide transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#FACC15] text-[#0F172A] border-[#0F172A] shadow-[0_3px_0_#0F172A]'
                    : unlocked
                    ? 'bg-[#1E293B] text-white border-[#0F172A] hover:bg-[#334155] shadow-[0_3px_0_#0F172A] cursor-pointer'
                    : 'bg-[#1E293B]/85 text-slate-300 border-[#0F172A]/80 cursor-not-allowed'
                }`}
              >
                <span>{lvl.code}</span>
                {!unlocked && <LockSvgIcon />}
              </button>
            );
          })}
        </div>

        {/* High score readout when player has set a record */}
        {hud.bestScore > 0 && (
          <p className="mt-2.5 font-arcade text-xs font-bold text-[#FEF08A] hud-stroke-sm">
            BEST SCORE {String(hud.bestScore).padStart(6, '0')}
          </p>
        )}
      </div>

      {/* Bottom safe-margin flat borderless control hint with high-contrast legibility */}
      <div className="w-full flex justify-center">
        <p className="px-3 py-1 rounded-md bg-[#0F172A]/65 text-center font-arcade text-[11px] sm:text-[13px] font-bold text-[#FFFBEB] tracking-wide">
          A/D or Arrows Move · Space Jump · Shift Sprint · X Fire · P Pause
        </p>
      </div>
    </div>
  );
};
