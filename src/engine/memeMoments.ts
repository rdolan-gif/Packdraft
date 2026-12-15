// Meme moments: cult players in your XI sometimes have "their" moment in a match, with a small real effect.
// Planned before kick-off (so the simulation can honour them) and shown in the live feed.
import type { LeaguePlayer, MomentEvent } from '../types/game';
import { CATCHPHRASES } from '../data/catchphrases';

/** What a moment does to the match. */
export type MomentEffect =
  | 'gift' // the opposition score at this minute (a howler)
  | 'screamer' // this player scores at this minute
  | 'red' // you're down to ten: your scoring rate drops for the rest of the match
  | 'inspired' // their scoring rate drops for the rest of the match
  | 'storm' // a grim night: your scoring rate drops all match
  | 'none';

interface MomentDef {
  chance: number;
  effect: MomentEffect;
  minute: [number, number];
  text: (name: string, opp: string) => string;
}

const M = (chance: number, effect: MomentEffect, minute: [number, number], text: MomentDef['text']): MomentDef => ({ chance, effect, minute, text });

const DEFS: Record<string, MomentDef[]> = {
  karius_loris: [M(0.07, 'gift', [20, 85], (n, o) => `${n} spills a tame shot straight to a ${o} boot. Oh no. Oh no no no.`)],
  traore_djimi: [M(0.06, 'gift', [15, 85], (n) => `${n} tries a Cruyff turn on his own six-yard line… and backheels it into his own net.`)],
  arrizabalaga_kepa: [M(0.09, 'inspired', [60, 80], (n) => `The board goes up for ${n}. He waves it away. HE IS NOT COMING OFF. Fired up, he's unbeatable now.`)],
  balotelli_mario: [
    M(0.06, 'screamer', [10, 88], (n) => `${n} picks it up 30 yards out, doesn't celebrate, just lifts the shirt: WHY ALWAYS ME?`),
    M(0.05, 'red', [30, 80], (n) => `${n} sees red for a wild lunge. Ten men. Why always him?`),
  ],
  shelvey_jonjo: [M(0.05, 'screamer', [5, 85], (n) => `${n} spots the keeper off his line… FROM THE HALFWAY LINE! IT'S IN!`), M(0.08, 'none', [5, 85], (n) => `${n} has a go from halfway. Row Z. Of the next stadium.`)],
  townsend_andros: [M(0.06, 'screamer', [10, 88], (n) => `${n} cuts inside, thirty yards… TOP BINS! As only he can.`)],
  dejong_nigel: [M(0.05, 'red', [20, 75], (n) => `${n} plants his studs in a chest. Straight red. Kung fu football.`)],
  crouch_peter: [M(0.05, 'screamer', [10, 88], (n) => `${n} scores with a scissor kick and does THE ROBOT. The fans are in pieces.`)],
  dia_ali: [M(0.25, 'none', [53, 53], (n) => `${n} is substituted after 53 minutes. Nobody is quite sure who he is.`)],
  bendtner_nicklas: [M(0.06, 'none', [10, 85], (n) => `${n} misses an open goal and points at the turf. Lord Bendtner blames the pitch.`)],
  carroll_andy: [M(0.06, 'screamer', [10, 88], (n) => `${n} rises above everyone and powers home a header. £35m well spent?`)],
  adebayor_emmanuel: [M(0.05, 'none', [20, 88], (n, o) => `${n} sprints the length of the pitch to celebrate in front of the ${o} fans. Chaos.`)],
  jones_phil: [M(0.08, 'none', [10, 85], (n) => `${n} throws himself in front of a shot. The face he pulls is already a meme.`)],
  eboue_emmanuel: [M(0.06, 'none', [30, 75], (n) => `${n} is subbed off to boos… then the whole squad hugs him at full-time.`)],
  traore_adama: [M(0.08, 'none', [10, 85], (n) => `A defender grabs ${n}'s arm and simply slides off. Baby oil works.`)],
  sakho_mamadou: [M(0.07, 'inspired', [15, 70], (n) => `${n} wins a header and roars at the crowd. The back line is on fire now.`)],
  lingard_jesse: [M(0.06, 'screamer', [10, 88], (n) => `${n} curls one in and does the J-Lingz celebration. Unstoppable.`)],
  taarabt_adel: [M(0.07, 'none', [10, 85], (n) => `${n} nutmegs three players… and then shoots wide. Showboat complete.`)],
};

/** Away at Stoke in the winter months (in seasons Stoke are in the league): the famous cold rainy night. */
const STOKE: MomentDef = M(0.7, 'storm', [1, 1], () => `A cold, rainy Tuesday night at Stoke. Can your flair players do it here?`);

/** Chance of a cult-player moment in any one match when your XI has at least one: about three a season. */
export const MOMENT_CHANCE = 3 / 38;

export interface PlannedMoment extends MomentEvent {
  effect: MomentEffect;
  player?: LeaguePlayer;
}

export function planMoments(opts: { users: LeaguePlayer[]; oppName: string; oppId: string; away: boolean; matchweek: number; rng: () => number }): PlannedMoment[] {
  const { users, oppName, oppId, away, matchweek, rng } = opts;
  if (away && oppId === 'STK' && matchweek >= 10 && matchweek <= 30 && rng() < STOKE.chance) {
    return [{ minute: 1, text: STOKE.text('', oppName), shout: 'RAINY STOKE!', effect: 'storm', playerName: '' }];
  }
  const eligible = users.filter((p) => p.card && DEFS[p.card.basePlayerId]);
  if (!eligible.length || rng() >= MOMENT_CHANCE) return [];
  // One moment: pick the player, then one of his moments weighted by how likely each is.
  const p = eligible[Math.floor(rng() * eligible.length)];
  const base = p.card!.basePlayerId;
  const defs = DEFS[base];
  let roll = rng() * defs.reduce((a, d) => a + d.chance, 0);
  const d = defs.find((x) => (roll -= x.chance) <= 0) ?? defs[0];
  const minute = d.minute[0] + Math.floor(rng() * (d.minute[1] - d.minute[0] + 1));
  return [{ minute, text: d.text(p.name, oppName), shout: CATCHPHRASES[base]?.shout ?? '', effect: d.effect, playerName: p.name, player: p }];
}

/** When a cult player scores, the feed shouts his line. */
export function goalShout(p: LeaguePlayer | undefined): string | null {
  const base = p?.card?.basePlayerId;
  return base && CATCHPHRASES[base] ? CATCHPHRASES[base].shout : null;
}
