// Dynasty mode: pick up to three players to carry into next season. Each shows the card he becomes.
import { useState } from 'react';
import type { FormationId, Lineup, PlayerCard } from '../types/game';
import { FORMATIONS } from '../data/formations';
import { DYNASTY_KEEPS, agedCard } from '../engine/dynasty';
import { PlayerCardUI } from './PlayerCardUI';
import { sfx } from '../engine/soundEffects';

interface Props {
  lineup: Lineup;
  formationId: FormationId;
  season: number;
  onClose: () => void;
  onStart: (keepers: Record<string, PlayerCard>) => void;
}

export function DynastyPicker({ lineup, formationId, season, onClose, onStart }: Props) {
  const [picked, setPicked] = useState<string[]>([]);
  const slots = FORMATIONS[formationId].slots.filter((s) => lineup[s.id]);

  const toggle = (slot: string) => {
    sfx.click();
    setPicked((p) => (p.includes(slot) ? p.filter((x) => x !== slot) : p.length >= DYNASTY_KEEPS ? p : [...p, slot]));
  };

  const start = () => {
    const keepers: Record<string, PlayerCard> = {};
    picked.forEach((slot) => {
      const next = agedCard(lineup[slot]!);
      if (next) keepers[slot] = next;
    });
    sfx.whistle();
    onStart(keepers);
  };

  return (
    <div className="fixed inset-0 z-[97] flex items-start justify-center overflow-y-auto overflow-x-hidden bg-black/80 p-3 sm:items-center" onClick={onClose} role="dialog" aria-label="Dynasty mode">
      <div className="comic-paper w-full max-w-4xl rounded-2xl p-4 sm:p-6" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="comic-title font-display text-5xl leading-none">DYNASTY</div>
            <div className="mt-1 text-sm font-bold">
              Keep up to {DYNASTY_KEEPS} players for season {season}. Each moves on to his next real season card, or a year older if there isn't one: youngsters improve, thirty-somethings fade and 35-year-olds retire.
            </div>
          </div>
          <button onClick={onClose} className="btn-cut bg-flare-500 px-3 py-1 text-base text-ink" aria-label="Close dynasty">
            ✕
          </button>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
          {slots.map((s) => {
            const card = lineup[s.id]!;
            const next = agedCard(card);
            const on = picked.includes(s.id);
            const delta = next ? next.ovr - card.ovr : 0;
            return (
              <button
                key={s.id}
                disabled={!next}
                onClick={() => toggle(s.id)}
                className={`relative flex flex-col items-center rounded-xl border-[3px] p-1.5 transition ${on ? 'border-album-red bg-yellow-200 shadow-[4px_4px_0_#14183a]' : 'border-ink bg-white'} ${next ? 'hover:-translate-y-0.5' : 'cursor-not-allowed opacity-50 grayscale'}`}
                aria-pressed={on}
                aria-label={`${card.name}${next ? '' : ' (retires)'}`}
              >
                <div className="text-[10px] font-black uppercase tracking-wider text-ink/60">{s.label}</div>
                <PlayerCardUI card={next ?? card} size="xs" tilt={false} />
                {next ? (
                  <div className="mt-1 text-center font-chunky text-[11px] leading-tight text-ink">
                    {card.season} → {next.season}
                    <div className={delta > 0 ? 'text-green-700' : delta < 0 ? 'text-album-red' : 'text-ink/60'}>
                      {card.ovr} → {next.ovr} {delta > 0 ? '▲' : delta < 0 ? '▼' : '='}
                    </div>
                    {next.era !== card.era && <div className="text-[10px] text-album-blue">{next.era}</div>}
                  </div>
                ) : (
                  <div className="mt-1 font-chunky text-[11px] text-ink/70">RETIRES</div>
                )}
                {on && <div className="absolute -right-1 -top-1 rounded-full border-2 border-ink bg-album-red px-1.5 font-chunky text-xs text-white">KEEP</div>}
              </button>
            );
          })}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <div className="font-chunky text-lg text-ink">
            {picked.length}/{DYNASTY_KEEPS} KEPT · {11 - picked.length} PACKS TO DRAFT
          </div>
          <button onClick={start} className="btn-cut ml-auto bg-flare-500 px-5 py-2 font-display text-2xl tracking-wider text-ink hover:bg-flare-400">
            START SEASON {season} ▸
          </button>
        </div>
      </div>
    </div>
  );
}
