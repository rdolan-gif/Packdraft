// The Swap Shop: trade spare stickers ("got got") for a pack with a guaranteed rare. Panini-style.
import { useState } from 'react';
import type { PlayerCard } from '../types/game';
import { SWAP_OFFERS, spareCount, swapForPack, type SwapOffer } from '../engine/stickerBook';
import { CardBack, PlayerCardUI } from './PlayerCardUI';
import { sfx } from '../engine/soundEffects';

export function SwapShop({ onClose, onSwapped }: { onClose: () => void; onSwapped: () => void }) {
  const [spares, setSpares] = useState(spareCount);
  const [pack, setPack] = useState<{ cards: PlayerCard[]; fresh: Set<string>; offer: SwapOffer } | null>(null);
  const [flipped, setFlipped] = useState<Set<number>>(new Set());

  const swap = (offer: SwapOffer) => {
    const res = swapForPack(offer);
    if (!res) return;
    sfx.rip();
    setPack({ ...res, offer });
    setFlipped(new Set());
    setSpares(spareCount());
    onSwapped();
    res.cards.forEach((_, i) =>
      window.setTimeout(() => {
        sfx.flip();
        setFlipped((s) => new Set(s).add(i));
      }, 500 + i * 380),
    );
  };

  return (
    <div className="fixed inset-0 z-[97] flex items-start justify-center overflow-y-auto overflow-x-hidden bg-black/80 p-3 sm:items-center" onClick={onClose} role="dialog" aria-label="Swap shop">
      <div className="comic-paper w-full max-w-3xl rounded-2xl p-4 sm:p-6" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="comic-title font-display text-5xl leading-none">SWAP SHOP</div>
            <div className="mt-1 text-sm font-bold">Got got? Swap your spare stickers for fresh ones.</div>
          </div>
          <button onClick={onClose} className="btn-cut bg-flare-500 px-3 py-1 text-base text-ink" aria-label="Close swap shop">
            ✕
          </button>
        </div>

        <div className="mt-4 flex items-center gap-3 rounded-xl border-[3px] border-ink bg-white px-4 py-2">
          <span className="font-display text-4xl leading-none text-album-red">{spares}</span>
          <span className="font-chunky text-lg leading-tight">SPARE STICKER{spares === 1 ? '' : 'S'} IN YOUR SWAP PILE</span>
        </div>

        {!pack && (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {SWAP_OFFERS.map((o) => {
              const can = spares >= o.cost;
              return (
                <button
                  key={o.id}
                  disabled={!can}
                  onClick={() => swap(o)}
                  className={`relative overflow-hidden rounded-xl border-[3px] border-ink p-4 text-left shadow-[5px_5px_0_#14183a] transition ${can ? 'hover:-translate-y-0.5' : 'cursor-not-allowed opacity-50 grayscale'} ${o.id === 'prime' ? 'foil-holo' : 'foil-gold'}`}
                >
                  <div className="font-display text-3xl leading-none text-ink">{o.title}</div>
                  <div className="mt-1 text-sm font-bold text-ink">{o.blurb}</div>
                  <div className="mt-3 inline-block rounded-md border-2 border-ink bg-ink px-2 pt-0.5 font-chunky text-base text-flare-500">COSTS {o.cost} SPARES</div>
                  {!can && <div className="mt-2 text-xs font-bold text-ink">You need {o.cost - spares} more.</div>}
                </button>
              );
            })}
          </div>
        )}

        {pack && (
          <div className="mt-4">
            <div className="font-chunky text-lg">{pack.offer.title}: YOUR SWAP PACK</div>
            <div className="mt-2 flex flex-wrap justify-center gap-2 sm:gap-3">
              {pack.cards.map((c, i) => (
                <div key={c.id + i} className="relative" style={{ perspective: 900 }}>
                  <div className="relative transition-transform duration-500" style={{ transformStyle: 'preserve-3d', transform: flipped.has(i) ? 'rotateY(0deg)' : 'rotateY(180deg)' }}>
                    <div style={{ backfaceVisibility: 'hidden' }}>
                      <PlayerCardUI card={c} size="sm" tilt={false} />
                    </div>
                    <div className="absolute inset-0" style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}>
                      <CardBack size="sm" />
                    </div>
                  </div>
                  {flipped.has(i) && pack.fresh.has(c.id) && (
                    <span className="burst-clip absolute -right-3 -top-3 z-10 flex h-11 w-11 animate-pop items-center justify-center bg-album-red font-chunky text-[11px] text-white">NEW!</span>
                  )}
                  {flipped.has(i) && !pack.fresh.has(c.id) && (
                    <span className="absolute -right-2 -top-2 z-10 rotate-12 rounded border-2 border-ink bg-album-cream px-1 font-chunky text-[10px] text-ink">GOT GOT</span>
                  )}
                </div>
              ))}
            </div>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <button onClick={() => setPack(null)} className="btn-cut bg-flare-500 px-4 py-2 text-lg text-ink">
                SWAP AGAIN
              </button>
              <button onClick={onClose} className="btn-cut bg-album-cream px-4 py-2 text-lg text-ink">
                BACK TO ALBUM
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
