import { FORMATIONS, positionGroup } from '../data/formations';
import { ALL_RIVALS, type RivalPlayer } from '../data/rivalTeams';
import { planMoments } from './memeMoments';
import type {
  StoryBeat,
  ChanceEvent,
  FormationId,
  GoalEvent,
  Grade,
  LeaguePlayer,
  Lineup,
  ManagerId,
  MatchResult,
  PlayerCard,
  PlayerSeasonStats,
  Position,
  SeasonSummary,
  SimTeam,
  TableRow,
  TacticalShout,
  TeamRating,
} from '../types/game';
import { getClub } from '../data/clubs';
import { PLAYERS } from '../data/players';
import { scoutVerdict } from './scoutVerdict';

export const USER_TEAM_ID = 'USER';
/** Rival clubs in a season's league (plus you makes 20). */
export const LEAGUE_RIVALS = 19;
export const TOTAL_MATCHWEEKS = 38;
export const BIG_MATCH_WEEKS = [19, 38];
/** The January transfer window opens after this many matchweeks. */
export const TRANSFER_WINDOW_AFTER = 20;
/** Team of the Week: in-form boost, its cap when earned again, and how long it lasts. */
export const INFORM_BOOST = 2;
export const INFORM_MAX = 3;
export const INFORM_WEEKS = 3;
/** At most this many of your players can be in form at once (oldest drop off). */
export const INFORM_SLOTS = 3;
/** No club can have more than this many players in a Team of the Week. */
export const TOTW_PER_CLUB = 2;

// ───────────────────────────── league eras ─────────────────────────────
// Every draft is played in a randomly chosen era of the league. Each era has its own scoring rate,
// home advantage and gap between the big clubs and the rest, based on real Premier League trends.

export type LeagueEraId = 'nineties' | 'noughties' | 'tens' | 'twenties';

export interface LeagueEra {
  id: LeagueEraId;
  name: string;
  years: string;
  tagline: string;
  /** Expected goals per team per game between equal sides. */
  goalRate: number;
  /** Multipliers on expected goals for the home and away side. */
  home: number;
  away: number;
  /** How far apart the rival clubs are (1 = as listed). */
  spread: number;
  /** How strongly a rating gap turns into goals. */
  slope: number;
  /** Late on, a team that's ahead protects its lead (multiplier on both sides' scoring). */
  protect: number;
  /** Extra strength for the four biggest rival clubs (the era's elite). */
  eliteBoost: number;
}

export const LEAGUE_ERAS: Record<LeagueEraId, LeagueEra> = {
  nineties: {
    id: 'nineties', name: 'Route One Era', years: '1995–2002',
    tagline: 'Muddy pitches, big centre-halves and fortress home grounds. Goals are hard to come by.',
    goalRate: 1.24, home: 1.17, away: 0.86, spread: 0.62, slope: 0.058, protect: 0.72, eliteBoost: 0,
  },
  noughties: {
    id: 'noughties', name: 'Big Four Era', years: '2003–2010',
    tagline: 'Four giants, tight defences and 1-0 wins. Top four is a closed shop.',
    goalRate: 1.2, home: 1.15, away: 0.88, spread: 0.72, slope: 0.06, protect: 0.7, eliteBoost: 2,
  },
  tens: {
    id: 'tens', name: 'Super-Team Era', years: '2011–2020',
    tagline: 'Pressing, possession and 100-point champions. The elite pull away from the pack.',
    goalRate: 1.28, home: 1.13, away: 0.88, spread: 0.78, slope: 0.062, protect: 0.76, eliteBoost: 2.2,
  },
  twenties: {
    id: 'twenties', name: 'Goal Rush Era', years: '2021–now',
    tagline: 'Ten minutes of stoppage time, high lines and goals everywhere. Nobody is safe.',
    goalRate: 1.36, home: 1.11, away: 0.9, spread: 0.74, slope: 0.06, protect: 0.8, eliteBoost: 1,
  },
};

export const LEAGUE_ERA_IDS = Object.keys(LEAGUE_ERAS) as LeagueEraId[];

export function pickEra(rng: () => number = Math.random): LeagueEraId {
  return LEAGUE_ERA_IDS[Math.floor(rng() * LEAGUE_ERA_IDS.length)];
}

export interface TotwPick {
  id: string;
  name: string;
  teamId: string;
  pos: Position;
  rating: number;
  isUser: boolean;
}

// ───────────────────────────── helpers ─────────────────────────────

function weighted<T>(items: T[], weight: (t: T) => number, rng: () => number): T | null {
  const total = items.reduce((s, i) => s + Math.max(0, weight(i)), 0);
  if (total <= 0) return null;
  let r = rng() * total;
  for (const i of items) {
    r -= Math.max(0, weight(i));
    if (r <= 0) return i;
  }
  return items[items.length - 1];
}

export function formatMinute(m: number) {
  return m > 90 ? `90+${m - 90}'` : `${m}'`;
}

function shuffle<T>(arr: T[], rng: () => number) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// ───────────────────────────── league construction ─────────────────────────────

function userPlayers(formationId: FormationId, lineup: Lineup): LeaguePlayer[] {
  const formation = FORMATIONS[formationId];
  return formation.slots
    .filter((s) => lineup[s.id])
    .map((s) => {
      const c = lineup[s.id]!;
      const g = positionGroup(s.label);
      const baseScore =
        s.label === 'ST' ? 4.6 : s.label === 'RW' || s.label === 'LW' ? 4.2 : s.label === 'CAM' ? 3.2 : s.label === 'RM' || s.label === 'LM' ? 2.6 : s.label === 'CM' ? 1.8 : s.label === 'CDM' ? 0.8 : g === 'DEF' ? (s.label === 'CB' ? 0.55 : 0.6) : 0;
      const baseAssist =
        s.label === 'CAM' ? 4 : s.label === 'RW' || s.label === 'LW' ? 3.2 : s.label === 'RM' || s.label === 'LM' ? 3 : s.label === 'CM' ? 2.6 : s.label === 'ST' ? 1.7 : s.label === 'CDM' ? 1 : s.label === 'RB' || s.label === 'LB' ? 1.7 : s.label === 'CB' ? 0.3 : 0.1;
      const shoMul = Math.pow(c.stats.sho / 78, 1.6);
      const pasMul = Math.pow(c.stats.pas / 78, 2.2);
      const archScore = ['Poacher', 'Complete Forward', 'Target Man', 'Inside Forward'].includes(c.archetype) ? 1.2 : 1;
      const archAssist = ['Advanced Playmaker', 'Winger', 'Regista', 'Wing-Back'].includes(c.archetype) ? 1.25 : 1;
      return {
        id: c.id,
        name: c.shortName,
        teamId: USER_TEAM_ID,
        pos: s.label,
        isUser: true,
        card: c,
        scoreWeight: s.label === 'GK' ? 0 : Math.pow(baseScore * shoMul * archScore, 0.75),
        assistWeight: baseAssist * pasMul * archAssist,
      };
    });
}

function rivalPlayers(code: string, roster: RivalPlayer[], reserves: RivalPlayer[], drafted: Set<string>): LeaguePlayer[] {
  const spare = reserves.filter((r) => !drafted.has(r.id));
  const out: RivalPlayer[] = [];
  let academy = 0;
  roster.forEach((p) => {
    if (!drafted.has(p.id)) return out.push(p);
    const idx = spare.findIndex((r) => (p.pos === 'GK') === (r.pos === 'GK'));
    if (idx >= 0) out.push(spare.splice(idx, 1)[0]);
    else {
      academy++; // unique per slot: two drafted strikers from one club used to share one stats row
      out.push({ ...p, id: `${code}_academy_${academy}`, name: `${code} Academy ${p.pos}${academy > 1 ? ` ${academy}` : ''}` });
    }
  });
  // Rival rosters only list their key men: fill the rest of a 4-3-3 from the club's cards in the pool,
  // so every club fields a full XI (fair Team of the Week odds; your XI no longer outnumbers theirs).
  const need: Record<string, number> = { GK: 1, DEF: 4, MID: 3, FWD: 3 };
  out.forEach((p) => (need[positionGroup(p.pos)] = (need[positionGroup(p.pos)] ?? 0) - 1));
  const taken = new Set(out.map((p) => p.id));
  const names = new Set(out.map((p) => p.name));
  const FILL_WEIGHTS: Record<string, [number, number]> = { GK: [0, 0], DEF: [0.08, 0.2], MID: [0.2, 0.5], FWD: [0.35, 0.4] };
  PLAYERS.filter((c) => c.club === code && c.tier !== 'SECRET_DEV')
    .sort((a, b) => b.ovr - a.ovr)
    .forEach((c) => {
      const g = positionGroup(c.positions[0]);
      if ((need[g] ?? 0) <= 0 || drafted.has(c.basePlayerId) || taken.has(c.basePlayerId) || names.has(c.name)) return;
      need[g]--;
      taken.add(c.basePlayerId);
      names.add(c.name);
      const [sw, aw] = FILL_WEIGHTS[g];
      out.push({ id: c.basePlayerId, name: c.name, pos: c.positions[0], sw, aw });
    });
  return out.map((p) => ({
    id: `${code}:${p.id}`,
    name: p.name,
    teamId: code,
    pos: p.pos,
    isUser: false,
    scoreWeight: Math.pow(p.sw, 0.6),
    assistWeight: Math.pow(p.aw, 0.7),
  }));
}

export function buildLeague(opts: {
  teamName: string;
  formationId: FormationId;
  lineup: Lineup;
  rating: TeamRating;
  managerId: ManagerId;
  era?: LeagueEraId;
  rng?: () => number;
}): SimTeam[] {
  const rng = opts.rng ?? Math.random;
  const era = LEAGUE_ERAS[opts.era ?? 'tens'];
  // A fresh league every season: 19 rivals drawn at random from every club in the game.
  const league = shuffle([...ALL_RIVALS], rng).slice(0, LEAGUE_RIVALS);
  const mean = league.reduce((a, t) => a + t.strength, 0) / league.length;
  const elite = new Set([...league].sort((a, b) => b.strength - a.strength).slice(0, 4).map((t) => t.code));
  const drafted = new Set(Object.values(opts.lineup).filter(Boolean).map((c) => c!.basePlayerId));
  const user: SimTeam = {
    id: USER_TEAM_ID,
    name: opts.teamName,
    short: opts.teamName.slice(0, 3).toUpperCase(),
    primary: '#10b981',
    secondary: '#facc15',
    attack: opts.rating.attack,
    defence: opts.rating.defence,
    isUser: true,
    players: userPlayers(opts.formationId, opts.lineup),
  };
  const rivals: SimTeam[] = league.map((t) => {
    const s = mean + (t.strength - mean) * era.spread + (elite.has(t.code) ? era.eliteBoost : 0) + (rng() * 3 - 1.5);
    const tilt = t.style === 'attack' ? 1.2 : t.style === 'defensive' ? -1.2 : 0;
    const club = getClub(t.code);
    return {
      id: t.code,
      name: t.name,
      short: t.short,
      primary: club.primary,
      secondary: club.secondary,
      attack: s + tilt,
      defence: s - tilt,
      isUser: false,
      players: rivalPlayers(t.code, t.players, t.reserves, drafted),
    };
  });
  return [user, ...rivals];
}

// ───────────────────────────── fixtures ─────────────────────────────

/** Double round robin via the circle method. Returns 38 rounds of 10 [home, away] pairs. */
export function buildFixtures(teamIds: string[], rng: () => number): [string, string][][] {
  const ids = shuffle([...teamIds], rng);
  const n = ids.length;
  const rounds: [string, string][][] = [];
  const arr = [...ids];
  for (let r = 0; r < n - 1; r++) {
    const round: [string, string][] = [];
    for (let i = 0; i < n / 2; i++) {
      const a = arr[i];
      const b = arr[n - 1 - i];
      round.push(r % 2 === 0 ? [a, b] : [b, a]);
    }
    rounds.push(round);
    arr.splice(1, 0, arr.pop()!);
  }
  const second = rounds.map((round) => round.map(([h, a]) => [a, h] as [string, string]));
  // Shuffle the return legs, avoiding any team meeting the same opponent in consecutive rounds.
  let best = shuffle([...second], rng);
  for (let tries = 0; tries < 200 && backToBackCount([...rounds, ...best]) > 0; tries++) best = shuffle([...second], rng);
  return [...rounds, ...best];
}

const pairKey = (h: string, a: string) => (h < a ? `${h}|${a}` : `${a}|${h}`);

/** Number of fixtures that repeat a pairing from the previous round. */
export function backToBackCount(rounds: [string, string][][]): number {
  let n = 0;
  for (let r = 1; r < rounds.length; r++) {
    const prev = new Set(rounds[r - 1].map(([h, a]) => pairKey(h, a)));
    n += rounds[r].filter(([h, a]) => prev.has(pairKey(h, a))).length;
  }
  return n;
}

// ───────────────────────────── season ─────────────────────────────

export interface DecisionContext {
  matchweek: number;
  opponentId: string;
  home: boolean;
  title: string;
  stakes: string[];
}

export class SeasonSim {
  teams: SimTeam[];
  teamById: Record<string, SimTeam>;
  fixtures: [string, string][][];
  table: Record<string, TableRow>;
  stats: Record<string, PlayerSeasonStats>;
  results: MatchResult[][] = [];
  matchweek = 0; // number of matchweeks played
  shouts: { mw: number; shout: TacticalShout; result: 'W' | 'D' | 'L' }[] = [];
  transferDone = false;
  transfers: { mw: number; inName: string; outName: string; slot: string }[] = [];
  // ── Team of the Week
  /** Match ratings from the matchweek being played (player id -> rating). */
  private weekRatings: Record<string, number> = {};
  totwHistory: { mw: number; players: TotwPick[] }[] = [];
  /** Your in-form players: card id -> boost and the last matchweek it applies to. */
  informs: Record<string, { boost: number; until: number; name: string }> = {};
  /** Your players picked in the latest TOTW (for the reveal and the sticker book). */
  newTotwIds: string[] = [];
  totwCounts: Record<string, number> = {};
  private userBase = { attack: 0, defence: 0 };
  managerId: ManagerId;
  rating: TeamRating;
  rng: () => number;
  era: LeagueEra;

  constructor(teams: SimTeam[], managerId: ManagerId, rating: TeamRating, rng: () => number = Math.random, era: LeagueEraId = 'tens') {
    this.era = LEAGUE_ERAS[era];
    this.teams = teams;
    this.managerId = managerId;
    this.rating = rating;
    this.rng = rng;
    const u = teams.find((t) => t.isUser);
    if (u) this.userBase = { attack: u.attack, defence: u.defence };
    this.teamById = Object.fromEntries(teams.map((t) => [t.id, t]));
    this.fixtures = buildFixtures(teams.map((t) => t.id), rng);
    this.table = Object.fromEntries(
      teams.map((t) => [t.id, { teamId: t.id, played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, points: 0, form: [] }]),
    );
    this.stats = {};
    teams.forEach((t) =>
      t.players.forEach((p) => {
        this.stats[p.id] = { id: p.id, name: p.name, teamId: t.id, isUser: p.isUser, goals: 0, assists: 0, cleanSheets: 0, apps: 0, ratingSum: 0 };
      }),
    );
  }

  /** True when the season should pause for the January transfer window. */
  needsTransferWindow() {
    return !this.transferDone && !this.done && this.matchweek === TRANSFER_WINDOW_AFTER;
  }

  skipTransferWindow() {
    this.transferDone = true;
  }

  /**
   * January signing: rebuild the user's XI and strength from the new lineup.
   * The departing player keeps the stats he earned before January.
   */
  signPlayer(signed: PlayerCard, out: PlayerCard, formationId: FormationId, lineup: Lineup, rating: TeamRating, slotLabel: string) {
    const user = this.teamById[USER_TEAM_ID];
    user.players = userPlayers(formationId, lineup);
    this.userBase = { attack: rating.attack, defence: rating.defence };
    user.attack = rating.attack;
    user.defence = rating.defence;
    this.applyInforms();
    this.rating = rating;
    for (const p of user.players) {
      if (!this.stats[p.id]) this.stats[p.id] = { id: p.id, name: p.name, teamId: USER_TEAM_ID, isUser: true, goals: 0, assists: 0, cleanSheets: 0, apps: 0, ratingSum: 0 };
    }
    // A player can't play for a rival as well: replace him there with an academy player.
    for (const t of this.teams) {
      if (t.isUser) continue;
      const i = t.players.findIndex((p) => p.id === `${t.id}:${signed.basePlayerId}`);
      if (i < 0) continue;
      const gone = t.players[i];
      const id = `${t.id}:${t.id}_academy_jan`;
      t.players[i] = { ...gone, id, name: `${t.short} Academy ${gone.pos}` };
      this.stats[id] = { id, name: t.players[i].name, teamId: t.id, isUser: false, goals: 0, assists: 0, cleanSheets: 0, apps: 0, ratingSum: 0 };
    }
    this.transfers.push({ mw: this.matchweek, inName: signed.name, outName: out.name, slot: slotLabel });
    this.transferDone = true;
  }

  get done() {
    return this.matchweek >= TOTAL_MATCHWEEKS;
  }

  sortedTable(): TableRow[] {
    return Object.values(this.table).sort(
      (a, b) =>
        b.points - a.points ||
        b.gf - b.ga - (a.gf - a.ga) ||
        b.gf - a.gf ||
        this.teamById[a.teamId].name.localeCompare(this.teamById[b.teamId].name),
    );
  }

  userPosition(): number {
    return this.sortedTable().findIndex((r) => r.teamId === USER_TEAM_ID) + 1;
  }

  userFixture(roundIdx: number): { opponentId: string; home: boolean } {
    const f = this.fixtures[roundIdx].find(([h, a]) => h === USER_TEAM_ID || a === USER_TEAM_ID)!;
    return f[0] === USER_TEAM_ID ? { opponentId: f[1], home: true } : { opponentId: f[0], home: false };
  }

  /** MW19: reorder the remaining rounds so the user faces their closest table rival. */
  private arrangeDerby() {
    const table = this.sortedTable();
    const pos = table.findIndex((r) => r.teamId === USER_TEAM_ID);
    const me = table[pos];
    const candidates = table
      .filter((r) => r.teamId !== USER_TEAM_ID)
      .sort((a, b) => Math.abs(a.points - me.points) - Math.abs(b.points - me.points) || (pos === 0 ? 0 : a.points > me.points ? -1 : 1));
    const start = this.matchweek; // index of round about to be played
    const lastOpp = start > 0 ? this.userFixture(start - 1).opponentId : null;
    const before = backToBackCount(this.fixtures);
    for (const strict of [true, false]) {
      for (const c of candidates) {
        if (c.teamId === lastOpp) continue; // never a rematch of last week
        for (let r = start; r < this.fixtures.length; r++) {
          if (this.userFixture(r).opponentId !== c.teamId) continue;
          [this.fixtures[start], this.fixtures[r]] = [this.fixtures[r], this.fixtures[start]];
          if (!strict || backToBackCount(this.fixtures) <= before) return;
          [this.fixtures[start], this.fixtures[r]] = [this.fixtures[r], this.fixtures[start]]; // undo, try next
        }
      }
    }
  }

  /** Called before playing the next matchweek. Returns a decision context if the sim should pause. */
  checkDecision(): DecisionContext | null {
    const mw = this.matchweek + 1;
    if (mw === 19) {
      this.arrangeDerby();
      const { opponentId, home } = this.userFixture(this.matchweek);
      const table = this.sortedTable();
      const me = table.find((r) => r.teamId === USER_TEAM_ID)!;
      const opp = table.find((r) => r.teamId === opponentId)!;
      const myPos = this.userPosition();
      const oppPos = table.indexOf(opp) + 1;
      const gap = me.points - opp.points;
      const stakes = [
        `You: ${ordinal(myPos)} · ${me.points} pts   |   ${this.teamById[opponentId].name}: ${ordinal(oppPos)} · ${opp.points} pts`,
        gap === 0
          ? 'Level on points. Winner takes the high ground.'
          : gap > 0
            ? `You lead them by ${gap}. Win and you open a ${gap + 3}-point gap.`
            : -gap < 3
              ? `They lead you by ${-gap}. Win and you go ${3 + gap} clear.`
              : -gap === 3
                ? 'They lead you by 3. Win and you draw level.'
                : `They lead you by ${-gap}. Win and the gap closes to ${-gap - 3}.`,
      ];
      if (me.lost === 0) stakes.push(`Unbeaten in ${me.played}. The Invincibles dream is alive.`);
      return { matchweek: mw, opponentId, home, title: 'Derby Day · Mid-Season Six-Pointer', stakes };
    }
    if (mw === 38) {
      const table = this.sortedTable();
      const pos = this.userPosition();
      const me = table[pos - 1];
      const stakes: string[] = [];
      const first = table[0];
      const second = table[1];
      if (pos === 1 && me.points - second.points <= 3) stakes.push(`Title race: you lead ${this.teamById[second.teamId].name} by ${me.points - second.points}.`);
      if (pos > 1 && first.points - me.points <= 3) stakes.push(`Title race: ${this.teamById[first.teamId].name} lead you by ${first.points - me.points}.`);
      const fourth = table[3];
      const fifth = table[4];
      if (pos <= 4 && pos > 1 && me.points - fifth.points <= 3) stakes.push(`Top 4 on the line: ${me.points - fifth.points} pts clear of 5th.`);
      if (pos >= 5 && fourth.points - me.points <= 3) stakes.push(`Champions League chase: ${fourth.points - me.points} pts behind 4th.`);
      const inTitleRace = pos === 1 || first.points - me.points <= 3;
      if (me.lost === 0 && inTitleRace) stakes.push(me.drawn === 0 ? `37-0-0. One more win for a PERFECT 38-0 season.` : `Unbeaten in 37. Ninety minutes from Invincibility.`);
      else if (me.lost === 0) stakes.push(`Unbeaten in 37. Finish the job: no defeats all season.`);
      const safe = table[16]; // 17th
      const drop = table[17]; // 18th
      if (pos === 17 && me.points - drop.points <= 3) stakes.push(`Relegation dogfight: just ${me.points - drop.points} pts above the drop.`);
      else if (pos >= 18 && safe.points - me.points <= 3) stakes.push(`Need a result to survive: ${safe.points - me.points} pts from safety.`);
      else if (pos >= 18) stakes.push(`Relegated already. Play for pride.`);
      if (!stakes.length) return null;
      const { opponentId, home } = this.userFixture(this.matchweek);
      return { matchweek: mw, opponentId, home, title: 'Championship Sunday · Final Day', stakes };
    }
    return null;
  }

  private lambda(att: SimTeam, def: SimTeam, home: boolean) {
    const diff = att.attack - def.defence;
    const e = this.era;
    return e.goalRate * Math.exp(diff * e.slope) * (home ? e.home : e.away);
  }

  private playMatch(mw: number, homeId: string, awayId: string, shout?: TacticalShout): MatchResult {
    const home = this.teamById[homeId];
    const away = this.teamById[awayId];
    let lh = this.lambda(home, away, true);
    let la = this.lambda(away, home, false);
    const userIsHome = home.isUser;
    const involvesUser = home.isUser || away.isUser;
    if (involvesUser && shout) {
      const [forMul, againstMul] = shout === 'attack' ? [1.35, 1.3] : shout === 'bus' ? [0.75, 0.65] : [1, 1];
      if (userIsHome) {
        lh *= forMul;
        la *= againstMul;
      } else {
        la *= forMul;
        lh *= againstMul;
      }
    }
    const goals: GoalEvent[] = [];
    let hg = 0;
    let ag = 0;
    const stoppage = 2 + Math.floor(this.rng() * 4);
    // Cult-player moments in your match: planned up front so the simulation can honour them.
    const userTeam = userIsHome ? home : away;
    const oppTeam = userIsHome ? away : home;
    const moments = involvesUser ? planMoments({ users: userTeam.players, oppName: oppTeam.name, oppId: oppTeam.id, away: !userIsHome, matchweek: mw, rng: this.rng }) : [];
    let userMul = 1;
    let oppMul = 1;
    const fergie = this.managerId === 'fergie_time' && involvesUser;
    for (let m = 1; m <= 90 + stoppage; m++) {
      // slightly more goals late on
      const tMul = m > 75 ? 1.18 : m < 10 ? 0.8 : 1;
      let ph = (lh / 90) * tMul;
      let pa = (la / 90) * tMul;
      // Game state: from the 70th minute a side that's ahead sits deeper and the game slows down.
      // A level game in the last half hour gets cagey too: nobody wants to lose it.
      if (m > 70 && hg !== ag) {
        ph *= this.era.protect;
        pa *= this.era.protect;
      } else if (m > 60 && hg === ag) {
        ph *= 0.8;
        pa *= 0.8;
      }
      if (fergie && m > 75) {
        const userGoals = userIsHome ? hg : ag;
        const oppGoals = userIsHome ? ag : hg;
        const d = userGoals - oppGoals;
        if (d === 0 || d === -1) {
          if (userIsHome) ph *= 2;
          else pa *= 2;
        }
      }
      for (const mo of moments) {
        if (mo.minute !== m) continue;
        if (mo.effect === 'red') userMul *= 0.7;
        else if (mo.effect === 'inspired') oppMul *= 0.8;
        else if (mo.effect === 'storm') userMul *= 0.85;
        else if (mo.effect === 'gift') {
          if (userIsHome) ag++;
          else hg++;
          goals.push(this.makeGoal(oppTeam, m));
        } else if (mo.effect === 'screamer' && mo.player) {
          if (userIsHome) hg++;
          else ag++;
          goals.push({ minute: m, scorerId: mo.player.id, scorerName: mo.player.name, assistId: null, assistName: null, teamId: userTeam.id });
        }
      }
      if (involvesUser) {
        if (userIsHome) {
          ph *= userMul;
          pa *= oppMul;
        } else {
          pa *= userMul;
          ph *= oppMul;
        }
      }
      if (this.rng() < ph) {
        hg++;
        goals.push(this.makeGoal(home, m));
      }
      if (this.rng() < pa) {
        ag++;
        goals.push(this.makeGoal(away, m));
      }
    }
    const result: MatchResult = { matchweek: mw, homeId, awayId, homeGoals: hg, awayGoals: ag, goals, headline: null, involvesUser, shout, xg: [lh, la] };
    if (moments.length) result.moments = moments.map(({ minute, text, shout: sh, playerName }) => ({ minute, text, shout: sh, playerName }));
    if (involvesUser) result.chances = this.makeChances(home, away, lh, la, goals, 90 + stoppage);
    result.headline = this.headline(result);
    return result;
  }

  /** Near misses for the live broadcast: roughly 1.5 per expected goal, never on a goal minute. */
  private makeChances(home: SimTeam, away: SimTeam, lh: number, la: number, goals: GoalEvent[], end: number): ChanceEvent[] {
    const out: ChanceEvent[] = [];
    const taken = new Set(goals.map((g) => g.minute));
    const kinds: ChanceEvent['kind'][] = ['save', 'save', 'save', 'wide', 'wide', 'block', 'post'];
    for (const [team, opp, l] of [
      [home, away, lh],
      [away, home, la],
    ] as [SimTeam, SimTeam, number][]) {
      const n = Math.min(6, Math.round(l * 1.5 + this.rng() * 1.6));
      for (let i = 0; i < n; i++) {
        let minute = 2 + Math.floor(this.rng() * (end - 3));
        while (taken.has(minute) && minute < end) minute++;
        taken.add(minute);
        const shooter = weighted(team.players, (p) => p.scoreWeight + 0.15, this.rng);
        if (!shooter) continue;
        const kind = kinds[Math.floor(this.rng() * kinds.length)];
        const keeper = opp.players.find((p) => p.pos === 'GK')?.name;
        out.push({ minute, teamId: team.id, playerName: shooter.name, kind, keeper });
      }
    }
    return out.sort((a, b) => a.minute - b.minute);
  }

  private makeGoal(team: SimTeam, minute: number): GoalEvent {
    const scorer = weighted(team.players, (p) => p.scoreWeight, this.rng)!;
    const assist = this.rng() < 0.74 ? weighted(team.players.filter((p) => p.id !== scorer.id), (p) => p.assistWeight, this.rng) : null;
    return { minute, scorerId: scorer.id, scorerName: scorer.name, assistId: assist?.id ?? null, assistName: assist?.name ?? null, teamId: team.id };
  }

  private headline(r: MatchResult): string | null {
    const h = this.teamById[r.homeId];
    const a = this.teamById[r.awayId];
    const winner = r.homeGoals > r.awayGoals ? h : r.awayGoals > r.homeGoals ? a : null;
    const loser = winner === h ? a : winner === a ? h : null;
    const margin = Math.abs(r.homeGoals - r.awayGoals);
    const byScorer = new Map<string, number>();
    r.goals.forEach((g) => byScorer.set(g.scorerName + '|' + g.teamId, (byScorer.get(g.scorerName + '|' + g.teamId) ?? 0) + 1));
    const hatTrick = [...byScorer.entries()].find(([, n]) => n >= 3);
    const last = r.goals[r.goals.length - 1];
    const lateWinner = winner && last && last.minute >= 86 && last.teamId === winner.id && margin === 1;
    if (!r.involvesUser && this.rng() > 0.25 && !hatTrick) return null;
    if (hatTrick) {
      const [key, n] = hatTrick;
      const nm = key.split('|')[0];
      return n >= 4 ? `${nm} scores ${n}! Unplayable.` : `${nm} hat-trick! Match ball secured.`;
    }
    if (lateWinner) {
      return this.managerId === 'fergie_time' && winner!.isUser
        ? `FERGIE TIME! ${last.scorerName} ${formatMinute(last.minute)} snatches it`
        : `Late drama: ${last.scorerName} ${formatMinute(last.minute)} wins it for ${winner!.short}`;
    }
    if (winner && margin >= 4) return `${winner.name} demolish ${loser!.name} ${Math.max(r.homeGoals, r.awayGoals)}-${Math.min(r.homeGoals, r.awayGoals)}`;
    if (winner && loser && !winner.isUser && loser.isUser) return `Shock! ${winner.name} stun ${loser.name}`;
    if (winner && loser && winner.attack + 4 < loser.attack) return `Upset: ${winner.name} topple ${loser.name}`;
    if (!winner && r.homeGoals >= 3) return `${r.homeGoals}-${r.awayGoals} thriller ends all square`;
    if (!winner && r.homeGoals === 0) return 'Stalemate: a goalless grind';
    if (winner && margin === 1) return `${winner.name} edge it`;
    if (winner) return `${winner.name} cruise past ${loser!.name}`;
    return 'Honours even';
  }

  private apply(r: MatchResult) {
    const h = this.table[r.homeId];
    const a = this.table[r.awayId];
    h.played++;
    a.played++;
    h.gf += r.homeGoals;
    h.ga += r.awayGoals;
    a.gf += r.awayGoals;
    a.ga += r.homeGoals;
    const push = (row: TableRow, res: 'W' | 'D' | 'L') => {
      row.form = [...row.form, res].slice(-5);
      if (res === 'W') {
        row.won++;
        row.points += 3;
      } else if (res === 'D') {
        row.drawn++;
        row.points += 1;
      } else row.lost++;
    };
    if (r.homeGoals > r.awayGoals) {
      push(h, 'W');
      push(a, 'L');
    } else if (r.homeGoals < r.awayGoals) {
      push(h, 'L');
      push(a, 'W');
    } else {
      push(h, 'D');
      push(a, 'D');
    }
    // player stats
    const perPlayer = new Map<string, { g: number; a: number }>();
    r.goals.forEach((g) => {
      this.stats[g.scorerId].goals++;
      const pg = perPlayer.get(g.scorerId) ?? { g: 0, a: 0 };
      pg.g++;
      perPlayer.set(g.scorerId, pg);
      if (g.assistId) {
        this.stats[g.assistId].assists++;
        const pa = perPlayer.get(g.assistId) ?? { g: 0, a: 0 };
        pa.a++;
        perPlayer.set(g.assistId, pa);
      }
    });
    for (const [teamId, conceded, scored] of [
      [r.homeId, r.awayGoals, r.homeGoals],
      [r.awayId, r.homeGoals, r.awayGoals],
    ] as [string, number, number][]) {
      const team = this.teamById[teamId];
      const res = scored > conceded ? 0.6 : scored < conceded ? -0.5 : 0;
      team.players.forEach((p) => {
        const st = this.stats[p.id];
        st.apps++;
        const pp = perPlayer.get(p.id);
        const defensive = p.pos === 'GK' || positionGroup(p.pos) === 'DEF';
        // Individual form swings a lot more than the result, so TOTW spreads across the league.
        const form = (this.rng() + this.rng() + this.rng() - 1.5) * 1.6;
        let rating = 6.5 + res * 0.6 + form;
        if (pp) rating += pp.g * 1.0 + pp.a * 0.6;
        if (conceded === 0 && defensive) rating += 0.4;
        if (defensive) rating -= conceded * 0.15;
        const r = Math.max(4, Math.min(10, rating));
        st.ratingSum += r;
        this.weekRatings[p.id] = r;
      });
      if (conceded === 0) {
        const gk = team.players.find((p) => p.pos === 'GK');
        if (gk) this.stats[gk.id].cleanSheets++;
      }
    }
  }

  /** Pick the Team of the Week (1 GK, 4 DEF, 3 MID, 3 FWD) and boost your players in it. */
  private pickTotw(mw: number) {
    const all: TotwPick[] = [];
    for (const t of this.teams) for (const p of t.players) {
      const r = this.weekRatings[p.id];
      if (r !== undefined) all.push({ id: p.id, name: p.name, teamId: t.id, pos: p.pos, rating: Math.round(r * 10) / 10, isUser: t.isUser });
    }
    // Best performers first; each position group has a quota and no club gets more than TOTW_PER_CLUB.
    const quota: Record<string, number> = { GK: 1, DEF: 4, MID: 3, FWD: 3 };
    const perClub: Record<string, number> = {};
    const chosen: TotwPick[] = [];
    all.sort((a, b) => b.rating - a.rating || Number(a.isUser) - Number(b.isUser));
    for (const p of all) {
      const g = positionGroup(p.pos);
      if (!quota[g] || (perClub[p.teamId] ?? 0) >= TOTW_PER_CLUB) continue;
      quota[g]--;
      perClub[p.teamId] = (perClub[p.teamId] ?? 0) + 1;
      chosen.push(p);
    }
    const order = ['GK', 'DEF', 'MID', 'FWD'];
    const xi = chosen.sort((a, b) => order.indexOf(positionGroup(a.pos)) - order.indexOf(positionGroup(b.pos)) || b.rating - a.rating);
    this.totwHistory.push({ mw, players: xi });
    this.newTotwIds = xi.filter((p) => p.isUser).map((p) => p.id);
    for (const p of xi.filter((x) => x.isUser)) {
      const cur = this.informs[p.id];
      const active = cur && cur.until >= mw;
      this.informs[p.id] = { boost: active ? Math.min(INFORM_MAX, cur.boost + 1) : INFORM_BOOST, until: mw + INFORM_WEEKS, name: p.name };
      this.totwCounts[p.id] = (this.totwCounts[p.id] ?? 0) + 1;
    }
    // Keep only the most recent INFORM_SLOTS in-form players.
    const live = Object.entries(this.informs).filter(([, f]) => f.until > mw).sort((a, b) => b[1].until - a[1].until);
    live.slice(INFORM_SLOTS).forEach(([id]) => delete this.informs[id]);
  }

  /** Active in-form boosts raise your attack and defence (total boost spread over the XI). */
  private applyInforms() {
    const user = this.teamById[USER_TEAM_ID];
    const onPitch = new Set(user.players.map((p) => p.id));
    const total = Object.entries(this.informs)
      .filter(([id, f]) => f.until > this.matchweek && onPitch.has(id))
      .reduce((s, [, f]) => s + f.boost, 0);
    user.attack = this.userBase.attack + total / 11;
    user.defence = this.userBase.defence + total / 11;
  }

  /** Your players currently in form, with matchweeks left. */
  activeInforms() {
    const onPitch = new Set(this.teamById[USER_TEAM_ID].players.map((p) => p.id));
    return Object.entries(this.informs)
      .filter(([id, f]) => f.until > this.matchweek && onPitch.has(id))
      .map(([id, f]) => ({ id, name: f.name, boost: f.boost, weeksLeft: f.until - this.matchweek }));
  }

  get latestTotw() {
    return this.totwHistory[this.totwHistory.length - 1] ?? null;
  }

  playMatchweek(shout?: TacticalShout): MatchResult[] {
    this.weekRatings = {};
    if (this.done) return [];
    const mw = this.matchweek + 1;
    const round = this.fixtures[this.matchweek];
    const results = round.map(([h, a]) => this.playMatch(mw, h, a, h === USER_TEAM_ID || a === USER_TEAM_ID ? shout : undefined));
    results.forEach((r) => this.apply(r));
    // user's match first
    results.sort((x, y) => Number(y.involvesUser) - Number(x.involvesUser));
    this.results.push(results);
    this.pickTotw(mw);
    this.matchweek = mw;
    this.applyInforms();
    if (shout) {
      const ur = results[0];
      const userHome = ur.homeId === USER_TEAM_ID;
      const us = userHome ? ur.homeGoals : ur.awayGoals;
      const them = userHome ? ur.awayGoals : ur.homeGoals;
      this.shouts.push({ mw, shout, result: us > them ? 'W' : us < them ? 'L' : 'D' });
    }
    return results;
  }

  leaders(kind: 'goals' | 'assists' | 'cleanSheets', n = 10): PlayerSeasonStats[] {
    return Object.values(this.stats)
      .filter((s) => s[kind] > 0)
      .sort((a, b) => b[kind] - a[kind] || (kind === 'goals' ? b.assists - a.assists : b.goals - a.goals) || Number(b.isUser) - Number(a.isUser))
      .slice(0, n);
  }

  userResult(mwIdx: number): MatchResult | undefined {
    return this.results[mwIdx]?.find((r) => r.involvesUser);
  }
}

export function ordinal(n: number) {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

// ───────────────────────────── grading & review ─────────────────────────────

export function gradeFor(position: number, row: TableRow): Grade {
  if (position === 1 && row.lost === 0) return 'S+';
  if (position === 1 && row.points >= 90) return 'S';
  if (position <= 3) return 'A';
  if (position <= 5) return 'B';
  if (position <= 10) return 'C';
  if (position <= 17) return 'D';
  return 'F';
}

/** Title and subtitle for the review card. A league title under 90 pts is grade A, but it's still a title. */
export function gradeLabel(grade: Grade, position: number) {
  if (grade === 'A' && position === 1) return { title: 'CHAMPIONS', subtitle: 'Premier League Champions' };
  return GRADE_INFO[grade];
}

export const GRADE_INFO: Record<Grade, { title: string; subtitle: string }> = {
  'S+': { title: 'INVINCIBLE', subtitle: 'Unbeaten Champions' },
  S: { title: 'CHAMPIONS', subtitle: 'Premier League Champions · 90+ pts' },
  A: { title: 'TITLE CONTENDERS', subtitle: 'Champions League Qualification' },
  B: { title: 'EUROPEAN PUSH', subtitle: 'Top 4 / Top 5 Finish' },
  C: { title: 'MID-TABLE', subtitle: 'Solid Respectability' },
  D: { title: 'UNDERACHIEVERS', subtitle: 'Bottom-Half Finish' },
  F: { title: 'RELEGATED', subtitle: 'Sacked in the Morning' },
};

export function buildSummary(sim: SeasonSim, formationId: FormationId, lineup: Lineup, rating: TeamRating): SeasonSummary {
  const table = sim.sortedTable();
  const position = sim.userPosition();
  const record = table[position - 1];
  const grade = gradeFor(position, record);
  const formation = FORMATIONS[formationId];
  const userStats = Object.values(sim.stats).filter((s) => s.isUser);
  const cardById: Record<string, PlayerCard> = {};
  Object.values(lineup).forEach((c) => c && (cardById[c.id] = c));

  const mvp =
    [...userStats].sort(
      (a, b) =>
        b.ratingSum / Math.max(1, b.apps) + b.goals * 0.06 + b.assists * 0.04 + b.cleanSheets * 0.03 -
        (a.ratingSum / Math.max(1, a.apps) + a.goals * 0.06 + a.assists * 0.04 + a.cleanSheets * 0.03),
    )[0] ?? null;
  const goldenBoot = sim.leaders('goals', 1)[0] ?? null;
  const goldenGlove = sim.leaders('cleanSheets', 1)[0] ?? null;
  const playmaker = sim.leaders('assists', 1)[0] ?? null;

  // biggest win / worst loss
  let biggestWin: MatchResult | null = null;
  let worstLoss: MatchResult | null = null;
  let bestMargin = 0;
  let worstMargin = 0;
  let streak = 0;
  let bestStreak = 0;
  let unbeatenRun = 0;
  let bestUnbeaten = 0;
  sim.results.forEach((_, i) => {
    const r = sim.userResult(i)!;
    const home = r.homeId === USER_TEAM_ID;
    const diff = home ? r.homeGoals - r.awayGoals : r.awayGoals - r.homeGoals;
    if (diff > bestMargin) {
      bestMargin = diff;
      biggestWin = r;
    }
    if (diff < worstMargin) {
      worstMargin = diff;
      worstLoss = r;
    }
    streak = diff > 0 ? streak + 1 : 0;
    bestStreak = Math.max(bestStreak, streak);
    unbeatenRun = diff >= 0 ? unbeatenRun + 1 : 0;
    bestUnbeaten = Math.max(bestUnbeaten, unbeatenRun);
  });

  const topUser = [...userStats].sort((a, b) => b.goals - a.goals)[0];
  const topCreator = [...userStats].sort((a, b) => b.assists - a.assists)[0];
  const gkSlot = formation.slots.find((sl) => sl.label === 'GK');
  const gkCard = gkSlot ? lineup[gkSlot.id] : null;
  const userGk = (gkCard && userStats.find((s) => s.id === gkCard.id)) ?? userStats.find((s) => s.cleanSheets > 0);

  const highlights: string[] = [];
  highlights.push(`${record.won}W ${record.drawn}D ${record.lost}L · ${record.gf} scored, ${record.ga} conceded`);
  highlights.push(`League era: ${sim.era.name} (${sim.era.years})`);
  if (record.lost === 0 && record.drawn === 0) highlights.push('PERFECT SEASON: 38 wins from 38. Statistically absurd.');
  else if (record.lost === 0) highlights.push('Went the entire season unbeaten.');
  if (bestStreak >= 5) highlights.push(`${bestStreak}-match winning streak`);
  if (bestUnbeaten >= 10 && record.lost > 0) highlights.push(`${bestUnbeaten}-game unbeaten run`);
  if (topUser && topUser.goals > 0) highlights.push(`${topUser.name} bagged ${topUser.goals} league goals`);
  if (topCreator && topCreator.assists > 0) highlights.push(`${topCreator.name} laid on ${topCreator.assists} assists`);
  if (userGk && userGk.cleanSheets > 0) highlights.push(`${userGk.name} kept ${userGk.cleanSheets} clean sheets`);
  if (biggestWin) {
    const b = biggestWin as MatchResult;
    const opp = sim.teamById[b.homeId === USER_TEAM_ID ? b.awayId : b.homeId];
    highlights.push(`Biggest win: ${Math.max(b.homeGoals, b.awayGoals)}-${Math.min(b.homeGoals, b.awayGoals)} vs ${opp.name}`);
  }
  const totwTotal = Object.values(sim.totwCounts).reduce((a, b) => a + b, 0);
  if (totwTotal) {
    const [topId, topN] = Object.entries(sim.totwCounts).sort((a, b) => b[1] - a[1])[0];
    highlights.push(`${totwTotal} Team of the Week selection${totwTotal === 1 ? '' : 's'} (most: ${sim.stats[topId]?.name ?? 'your star'} ×${topN})`);
  }
  sim.transfers.forEach((t) => highlights.push(`January signing: ${t.inName} replaced ${t.outName} at ${t.slot}`));
  sim.shouts.forEach((s) => {
    const label = s.shout === 'attack' ? 'All-Out Attack' : s.shout === 'bus' ? 'Park the Bus' : 'Stick to Gameplan';
    highlights.push(`MW${s.mw} touchline call (${label}): ${s.result === 'W' ? 'won it' : s.result === 'D' ? 'drew' : 'lost'}`);
  });

  // Tactical rating 1–10
  const shoutScore = sim.shouts.reduce((s, x) => s + (x.result === 'W' ? 1 : x.result === 'D' ? 0.3 : -0.8), 0);
  const tacticalRating = Math.max(
    1,
    Math.min(10, Math.round((4 + (rating.chemistry - 15) / 25 + (rating.managerActive ? 1.2 : 0) - rating.oopPenalty * 0.6 - rating.balancePenalty + shoutScore) * 10) / 10),
  );

  // Scout's verdict: one of four scouts, leading with the season's most remarkable story.
  const { verdict, scout } = scoutVerdict({ sim, userTeamId: USER_TEAM_ID, formationId, lineup, rating, grade, position, record, table, userStats, bestStreak });

  const story = buildStory(sim, position, grade, mvp ? cardById[mvp.id] ?? null : null, biggestWin, worstLoss);

  return {
    story,
    grade,
    position,
    record,
    mvp,
    mvpCard: mvp ? cardById[mvp.id] ?? null : null,
    goldenBoot,
    goldenGlove,
    playmaker,
    userWonBoot: !!goldenBoot?.isUser,
    userWonGlove: !!goldenGlove?.isUser,
    userWonPlaymaker: !!playmaker?.isUser,
    highlights: highlights.slice(0, 8),
    verdict,
    scout: { name: scout.name, emoji: scout.emoji },
    form: sim.results
      .map((_, i) => sim.userResult(i))
      .filter(Boolean)
      .map((m) => {
        const diff = m!.homeId === USER_TEAM_ID ? m!.homeGoals - m!.awayGoals : m!.awayGoals - m!.homeGoals;
        return diff > 0 ? 'W' : diff < 0 ? 'L' : 'D';
      })
      .join(''),
    eraName: sim.era.name,
    userTopScorer: topUser && topUser.goals > 0 ? { name: topUser.name, goals: topUser.goals } : null,
    userTopCreator: topCreator && topCreator.assists > 0 ? { name: topCreator.name, assists: topCreator.assists } : null,
    userKeeper: userGk ? { name: userGk.name, cleanSheets: userGk.cleanSheets } : null,
    tacticalRating,
    biggestWin,
    worstLoss,
  };
}

/** The season comic strip: opener, the big moment, the low point and the finale. */
function buildStory(sim: SeasonSim, position: number, grade: Grade, mvpCard: PlayerCard | null, biggestWin: MatchResult | null, worstLoss: MatchResult | null): StoryBeat[] {
  const opp = (r: MatchResult) => sim.teamById[r.homeId === USER_TEAM_ID ? r.awayId : r.homeId];
  const score = (r: MatchResult) => (r.homeId === USER_TEAM_ID ? `${r.homeGoals}-${r.awayGoals}` : `${r.awayGoals}-${r.homeGoals}`);
  const venue = (r: MatchResult) => (r.homeId === USER_TEAM_ID ? 'at home to' : 'away at');
  const ours = (r: MatchResult) => r.goals.filter((g) => g.teamId === USER_TEAM_ID);
  const beats: StoryBeat[] = [];

  const first = sim.userResult(0);
  if (first) {
    const d = (first.homeId === USER_TEAM_ID ? 1 : -1) * (first.homeGoals - first.awayGoals);
    const scorer = ours(first)[0];
    beats.push({
      kind: 'opener',
      matchweek: 1,
      caption: 'MATCHWEEK 1',
      word: d > 0 ? 'KICK-OFF!' : d === 0 ? 'HONOURS EVEN' : 'UH-OH...',
      text: `${d > 0 ? 'Won' : d === 0 ? 'Drew' : 'Lost'} ${score(first)} ${venue(first)} ${opp(first).name}${scorer ? `. ${scorer.scorerName} with the first goal.` : '.'}`,
      // no scorer? the side's best player stars in the opener
      cardId: scorer?.scorerId ?? [...sim.teamById[USER_TEAM_ID].players].filter((p) => p.card).sort((a, b) => b.card!.ovr - a.card!.ovr)[0]?.id,
    });
  }

  // The big moment: a cult player's moment if there was one, otherwise the biggest win.
  let moment: StoryBeat | null = null;
  sim.results.forEach((_, i) => {
    const r = sim.userResult(i);
    const mo = r?.moments?.[0];
    if (r && mo && !moment) {
      const player = sim.teamById[USER_TEAM_ID].players.find((p) => p.name === mo.playerName);
      moment = { kind: 'moment', matchweek: r.matchweek, caption: `MATCHWEEK ${r.matchweek}`, word: mo.shout || 'WHAT?!', text: mo.text, cardId: player?.id };
    }
  });
  if (moment) beats.push(moment);
  else if (biggestWin) {
    const b = biggestWin as MatchResult;
    const top = ours(b)[0];
    beats.push({ kind: 'win', matchweek: b.matchweek, caption: `MATCHWEEK ${b.matchweek}`, word: 'WHAM!', text: `${score(b)} ${venue(b)} ${opp(b).name}. A thrashing.`, cardId: top?.scorerId });
  }

  if (worstLoss) {
    const w = worstLoss as MatchResult;
    beats.push({ kind: 'loss', matchweek: w.matchweek, caption: `MATCHWEEK ${w.matchweek}`, word: 'OUCH!', text: `Beaten ${score(w)} ${venue(w)} ${opp(w).name}. We don't talk about it.` });
  } else if (biggestWin && moment) {
    const b = biggestWin as MatchResult;
    beats.push({ kind: 'win', matchweek: b.matchweek, caption: `MATCHWEEK ${b.matchweek}`, word: 'WHAM!', text: `${score(b)} ${venue(b)} ${opp(b).name}. A thrashing.`, cardId: ours(b)[0]?.scorerId });
  }

  const word = position === 1 ? 'CHAMPIONS!' : position <= 4 ? 'TOP FOUR!' : position >= 18 ? 'RELEGATED!' : position <= 7 ? 'EUROPE!' : 'MID-TABLE';
  beats.push({ kind: 'finale', matchweek: 38, caption: 'FULL-TIME', word, text: `Finished ${ordinal(position)}. Grade ${grade}.${mvpCard ? ` Player of the season: ${mvpCard.shortName}.` : ''}`, cardId: mvpCard?.id });
  return beats.slice(0, 4);
}
