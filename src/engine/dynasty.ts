// Dynasty mode: keep three players from last season, draft the rest. Kept players age:
// each moves on to his next real season card if there's one within four years, otherwise he
// grows a year older by his birthday (youngsters improve, thirty-somethings fade, 35+ retire).
import type { FormationId, Lineup, ManagerId, PlayerCard } from '../types/game';
import { PLAYERS } from '../data/players';
import { BORN, ageInSeason } from '../data/births';
import { decadeFromSeason, tierFromOvr } from '../data/playerFactory';

export const DYNASTY_KEEPS = 3;

export interface Dynasty {
  /** Season number in this dynasty (2 = the first season after the founding draft). */
  season: number;
  titles: number;
  teamName: string;
  managerId: ManagerId;
  formationId: FormationId;
  /** Slot id → aged card carried into the new season. */
  keepers: Record<string, PlayerCard>;
}

const startYear = (season: string) => {
  const yy = parseInt(season.slice(0, 2), 10);
  return yy >= 90 ? 1900 + yy : 2000 + yy;
};

const BY_BASE: Record<string, PlayerCard[]> = {};
PLAYERS.forEach((p) => (BY_BASE[p.basePlayerId] ??= []).push(p));
Object.values(BY_BASE).forEach((l) => l.sort((a, b) => startYear(a.season) - startYear(b.season)));

const nextSeason = (season: string) => {
  const y = startYear(season) + 1;
  const two = (n: number) => String(n % 100).padStart(2, '0');
  return `${two(y)}-${two(y + 1)}`;
};

/** How much a player's rating moves over one summer at this age. */
const growth = (age: number) => (age <= 21 ? 3 : age <= 23 ? 2 : age <= 26 ? 1 : age <= 29 ? 0 : age <= 31 ? -1 : age <= 33 ? -2 : -3);

/** A year older when we have no later real card: rating moves by age, eras shift, 35+ retire. */
function grownCard(card: PlayerCard): PlayerCard | null {
  if (card.tier === 'SECRET_DEV') return null;
  // Unknown birthday: guess from the card's era rather than retiring him.
  const known = ageInSeason(BORN[card.basePlayerId], card.season);
  const age = known ?? (card.era === 'RISING STAR' ? 20 : card.era === 'VETERAN' || card.era === 'LEGEND' ? 32 : 27);
  if (age + 1 >= 35) return null;
  const d = growth(age + 1);
  const ovr = Math.max(70, Math.min(96, card.ovr + d));
  const stat = (v: number) => Math.max(20, Math.min(99, v + d));
  const st = card.stats;
  let era = card.era;
  if (era === 'RISING STAR' && (age + 1 >= 24 || ovr >= 88)) era = ovr >= 90 ? 'WORLD CLASS' : 'PRIME';
  else if ((era === 'PRIME' || era === 'WORLD CLASS' || era === 'SQUAD') && age + 1 >= 32) era = 'VETERAN';
  const season = nextSeason(card.season);
  return {
    ...card,
    season,
    decade: decadeFromSeason(season),
    ovr,
    tier: tierFromOvr(ovr),
    era,
    // Physical stats fade first with age; youngsters fill out.
    stats: { pac: stat(st.pac + (d < 0 ? d : 0)), sho: stat(st.sho), pas: stat(st.pas), dri: stat(st.dri), def: stat(st.def), phy: stat(st.phy) },
  };
}

/** The same player a season on: his next real card if he has one, otherwise aged by his birthday. Null means he retires. */
export function agedCard(card: PlayerCard): PlayerCard | null {
  const y = startYear(card.season);
  const real = (BY_BASE[card.basePlayerId] ?? []).find((c) => startYear(c.season) > y && c.tier !== 'SECRET_DEV');
  if (real && startYear(real.season) - y <= 4) return real;
  return grownCard(card) ?? real ?? null;
}

/** A lineup holding only the keepers, everything else empty. */
export function keeperLineup(empty: Lineup, keepers: Record<string, PlayerCard>): Lineup {
  const lu = { ...empty };
  Object.entries(keepers).forEach(([slot, c]) => slot in lu && (lu[slot] = c));
  return lu;
}

const KEY = 'pd38.dynasty.best';
export function bestDynasty(): { seasons: number; titles: number } {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? 'null') ?? { seasons: 0, titles: 0 };
  } catch {
    return { seasons: 0, titles: 0 };
  }
}
export function recordDynasty(seasons: number, titles: number) {
  const b = bestDynasty();
  const next = { seasons: Math.max(b.seasons, seasons), titles: Math.max(b.titles, titles) };
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* storage unavailable */
  }
  return next;
}
