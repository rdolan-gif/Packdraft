// ───────────────────────────── Core enums ─────────────────────────────

export type Position = 'GK' | 'RB' | 'CB' | 'LB' | 'CDM' | 'CM' | 'CAM' | 'RM' | 'LM' | 'RW' | 'LW' | 'ST';
export type PositionGroup = 'GK' | 'DEF' | 'MID' | 'FWD';

/**
 * Rarity by OVR: 74–80 Standard · 81–85 Elite (coloured by era label) · 86–90 gold · 91–96 Prime Icon.
 * SECRET_DEV is the hidden easter-egg tier: any card with the DEV era label, whatever its OVR.
 */
export type Tier = 'STANDARD' | 'ELITE' | 'RISING_WORLD' | 'PRIME_ICON' | 'SECRET_DEV';

export type EraLabel =
  | 'SQUAD'
  | 'CULT HERO'
  | 'VETERAN'
  | 'RISING STAR'
  | 'WORLD CLASS'
  | 'PRIME'
  | 'LEGEND'
  | 'DEV';

export type Decade = '1990s' | '2000s' | '2010s' | '2020s';

export type Archetype =
  | 'Shot Stopper'
  | 'Sweeper Keeper'
  | 'Stopper'
  | 'Ball-Playing CB'
  | 'Full-Back'
  | 'Wing-Back'
  | 'Destroyer'
  | 'Regista'
  | 'Deep-Lying Playmaker'
  | 'Box-to-Box'
  | 'Advanced Playmaker'
  | 'Shadow Striker'
  | 'Winger'
  | 'Inside Forward'
  | 'Speedster'
  | 'Poacher'
  | 'Target Man'
  | 'Complete Forward'
  | 'False Nine';

// ───────────────────────────── Caricature traits ─────────────────────────────

export type SkinTone = 'pale' | 'freckled' | 'light' | 'tan' | 'olive' | 'brown' | 'dark' | 'deep';
export type HairStyle =
  | 'buzz'
  | 'short'
  | 'quiff'
  | 'curly'
  | 'afro'
  | 'bald'
  | 'ponytail'
  | 'long'
  | 'mohawk'
  | 'slick'
  | 'dreads'
  | 'spiky'
  | 'manbun'
  | 'fringe'
  | 'cornrows'
  | 'receding'
  | 'mullet'
  | 'curtains'
  | 'sidepart'
  | 'frosted'
  | 'gelled'
  | 'braids'
  | 'fade'
  | 'twists'
  | 'flattop'
  | 'shavedline'
  | 'hightop'
  | 'bowl'
  | 'longwavy'
  | 'crop'
  | 'crewcut'
  | 'textured'
  | 'sweptfringe';
export type HairColor = 'black' | 'darkbrown' | 'brown' | 'darkblonde' | 'blonde' | 'ginger' | 'grey' | 'bleached';
export type FacialHair = 'none' | 'stubble' | 'goatee' | 'beard' | 'fullbeard' | 'moustache' | 'chinstrap' | 'soulpatch';
export type HeadShape = 'round' | 'oval' | 'square' | 'long' | 'heart' | 'flattop' | 'pear' | 'rugby';
export type Expression = 'grin' | 'smirk' | 'determined' | 'roar' | 'cool' | 'focused' | 'tongue' | 'calm';
export type Accessory = 'none' | 'headband' | 'sweatband' | 'scrumcap' | 'goggles' | 'alice' | 'earring' | 'captainband' | 'snood' | 'facemask' | 'bandage';
export type EyeStyle = 'standard' | 'dot' | 'heavy' | 'wide' | 'narrow' | 'almond' | 'round' | 'hooded' | 'deepset' | 'droopy';
export type EyeColor = 'brown' | 'darkbrown' | 'hazel' | 'green' | 'blue' | 'grey';
export type BrowStyle = 'straight' | 'arched' | 'angled' | 'bushy' | 'thin' | 'soft';
export type MouthStyle = 'standard' | 'thin' | 'full' | 'wide' | 'small' | 'downturned' | 'upturned';
export type JawStyle = 'tapered' | 'square' | 'round' | 'strong' | 'narrow' | 'pointed';
export type CheekStyle = 'flat' | 'high' | 'hollow' | 'full';
export type NoseStyle = 'standard' | 'button' | 'long' | 'bulbous' | 'hooked' | 'broad' | 'flat' | 'pointed' | 'crooked';
export type FaceDetail = 'none' | 'plaster' | 'nosestrip' | 'scar' | 'blackeye' | 'gaptooth';

export interface CaricatureTraits {
  skinTone: SkinTone;
  hairStyle: HairStyle;
  hairColor: HairColor;
  facialHair: FacialHair;
  headShape: HeadShape;
  expression: Expression;
  accessory: Accessory;
  /** Optional face parts. Any left out are picked per player (the same on all his cards). */
  eyes?: EyeStyle;
  eyeColor?: EyeColor;
  brows?: BrowStyle;
  nose?: NoseStyle;
  mouth?: MouthStyle;
  jaw?: JawStyle;
  cheeks?: CheekStyle;
  detail?: FaceDetail;
}

export type CollarStyle = 'crew' | 'v' | 'polo';

export type KitPattern = 'plain' | 'stripes' | 'hoops' | 'halves' | 'sash' | 'pinstripes' | 'shadow' | 'chestband' | 'yoke';

/** A shirt design for one club and season (or a goalkeeper kit), drawn in vector on the portrait. */
export interface KitDesign {
  body: string;
  sleeve: string;
  collar: string;
  /** Piping, cuffs and other small details. */
  trim: string;
  collarStyle: CollarStyle;
  pattern: KitPattern;
  patternColor: string;
  /** Stripes or hoops across the shirt. */
  bands: number;
  /** Raglan-seam piping in the trim colour. */
  piping: boolean;
  /** Our own badge (never a real crest): a shape in the club's colours. */
  badge: { shape: 'shield' | 'round' | 'crest'; fill: string; band: string };
  /** A small generic maker's mark (never a real brand). */
  maker: { mark: 'chevron' | 'bars' | 'diamond' | 'dot'; color: string };
  gk: boolean;
}

export interface CaricatureProps {
  traits: CaricatureTraits;
  kitPrimaryColor: string;
  kitSecondaryColor: string;
  kitSleeveColor?: string; // defaults to kitSecondaryColor
  kitCollarColor?: string; // defaults to kitSecondaryColor
  /** Neckline: polo collar (90s), V-neck (2000s) or crew neck (modern). Defaults from the seed. */
  collarStyle?: CollarStyle;
  /** A full kit design; when set it replaces the plain kit colours. */
  kit?: KitDesign;
  seed: string;
  size?: number;
  className?: string;
}

// ───────────────────────────── Cards ─────────────────────────────

export interface PlayerStats {
  pac: number;
  sho: number;
  pas: number;
  dri: number;
  def: number;
  phy: number;
}

export interface PlayerCard {
  id: string; // unique per era variant, e.g. rooney_wayne_0809
  basePlayerId: string; // shared by all era variants, e.g. rooney_wayne
  name: string; // "Wayne Rooney"
  shortName: string; // "Rooney"
  season: string; // "08-09"
  era: EraLabel;
  decade: Decade;
  ovr: number;
  tier: Tier;
  positions: Position[]; // primary first
  club: string; // club code, see data/clubs.ts
  nation: string;
  archetype: Archetype;
  stats: PlayerStats;
  traits: CaricatureTraits;
}

export interface Club {
  code: string;
  name: string;
  short: string;
  primary: string;
  secondary: string; // card stripe, badge text, league-table chip
  sleeve: string; // shirt sleeves on the portrait
  collar: string; // shirt collar on the portrait
  accent: string;
}

// ───────────────────────────── Managers & formations ─────────────────────────────

export type ManagerId =
  | 'heavy_metal'
  | 'tiki_taka'
  | 'low_block'
  | 'invincible_counter'
  | 'fergie_time'
  | 'galactico'
  | 'long_ball'
  | 'academy'
  | 'old_guard'
  | 'club_dna'
  | 'global_scout'
  | 'wing_play';

export interface ManagerCard {
  id: ManagerId;
  name: string;
  inspiredBy: string;
  tagline: string;
  description: string;
  bonusText: string;
  emoji: string;
  gradient: string; // tailwind gradient classes
  preferredFormations: FormationId[];
  /** Relative chance of appearing in the 3-card manager deal (default 1). */
  dealWeight?: number;
}

export type FormationId = '4-3-3' | '4-4-2' | '4-2-3-1' | '3-5-2' | '4-1-2-1-2';

export interface FormationSlot {
  id: string;
  label: Position;
  x: number; // 0..100 (left → right)
  y: number; // 0..100 (attack top → goal bottom)
}

export interface Formation {
  id: FormationId;
  name: string;
  description: string;
  slots: FormationSlot[];
}

export type Lineup = Record<string, PlayerCard | null>; // slotId → card

// ───────────────────────────── Chemistry ─────────────────────────────

export type LinkKind = 'club' | 'nation' | 'decade' | 'duo';

export interface ChemLink {
  a: string; // slot id
  b: string;
  kind: LinkKind;
  strength: number;
  /** Famous duo id and name (kind 'duo'). */
  duo?: { id: string; name: string };
}

export interface SlotFit {
  slotId: string;
  fit: 'natural' | 'secondary' | 'adjacent' | 'oop';
  penalty: number;
  effectiveOvr: number;
}

export interface ManagerCheck {
  label: string;
  done: boolean;
  progress: string;
  who?: string;
}

export interface TeamRating {
  baseAvg: number;
  chemistry: number; // 0..100
  chemBonus: number;
  managerBonus: number;
  managerActive: boolean;
  managerNote: string;
  managerChecks: ManagerCheck[];
  oopPenalty: number;
  balancePenalty: number;
  balanceNote: string | null;
  attack: number;
  midfield: number;
  defence: number;
  overall: number;
  links: ChemLink[];
  fits: SlotFit[];
}

// ───────────────────────────── Season ─────────────────────────────

export type TacticalShout = 'attack' | 'balanced' | 'bus';

export interface GoalEvent {
  minute: number;
  scorerId: string;
  scorerName: string;
  assistId: string | null;
  assistName: string | null;
  teamId: string;
}

/** A near miss in your match (for the live broadcast only; doesn't affect the result). */
export interface ChanceEvent {
  minute: number;
  teamId: string;
  playerName: string;
  kind: 'save' | 'post' | 'wide' | 'block';
  keeper?: string;
}

/** A cult player's moment in your match (or a grim night away at Stoke): shown in the live feed. */
export interface MomentEvent {
  minute: number;
  text: string;
  shout: string;
  playerName: string;
}

export interface MatchResult {
  matchweek: number;
  homeId: string;
  awayId: string;
  homeGoals: number;
  awayGoals: number;
  goals: GoalEvent[];
  headline: string | null;
  involvesUser: boolean;
  shout?: TacticalShout;
  /** Expected goals for each side (home, away). */
  xg?: [number, number];
  /** Near misses, generated for your match only. */
  chances?: ChanceEvent[];
  /** Cult-player moments in your match. */
  moments?: MomentEvent[];
}

export interface TableRow {
  teamId: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  gf: number;
  ga: number;
  points: number;
  form: ('W' | 'D' | 'L')[];
}

export interface LeaguePlayer {
  id: string;
  name: string;
  teamId: string;
  pos: Position;
  isUser: boolean;
  card?: PlayerCard;
  // simulation weights
  scoreWeight: number;
  assistWeight: number;
}

export interface PlayerSeasonStats {
  id: string;
  name: string;
  teamId: string;
  isUser: boolean;
  goals: number;
  assists: number;
  cleanSheets: number;
  apps: number;
  ratingSum: number;
}

export interface SimTeam {
  id: string;
  name: string;
  short: string;
  primary: string;
  secondary: string;
  attack: number;
  defence: number;
  isUser: boolean;
  players: LeaguePlayer[];
}

export type Grade = 'S+' | 'S' | 'A' | 'B' | 'C' | 'D' | 'F';

/** One panel of the season comic strip. */
export interface StoryBeat {
  kind: 'opener' | 'moment' | 'win' | 'loss' | 'finale';
  matchweek: number;
  /** Caption box text, e.g. "MATCHWEEK 1". */
  caption: string;
  /** The big comic word. */
  word: string;
  /** One line under the art. */
  text: string;
  /** Card id of the player the panel features (one of yours), if any. */
  cardId?: string;
}

export interface SeasonSummary {
  grade: Grade;
  position: number;
  record: TableRow;
  mvp: PlayerSeasonStats | null;
  mvpCard: PlayerCard | null;
  goldenBoot: PlayerSeasonStats | null;
  goldenGlove: PlayerSeasonStats | null;
  playmaker: PlayerSeasonStats | null;
  userWonBoot: boolean;
  userWonGlove: boolean;
  userWonPlaymaker: boolean;
  highlights: string[];
  verdict: string;
  /** W/D/L for each of the 38 games, in order. */
  form?: string;
  eraName?: string;
  /** Your side's leading scorer, creator and keeper. */
  userTopScorer?: { name: string; goals: number } | null;
  userTopCreator?: { name: string; assists: number } | null;
  userKeeper?: { name: string; cleanSheets: number } | null;
  /** Who wrote the verdict (older saved summaries don't have one). */
  scout?: { name: string; emoji: string };
  tacticalRating: number;
  biggestWin: MatchResult | null;
  worstLoss: MatchResult | null;
  /** Four beats for the season comic strip. */
  story?: StoryBeat[];
}

// ───────────────────────────── Vault ─────────────────────────────

export interface VaultEntry {
  id: string;
  savedAt: string;
  grade: Grade;
  managerId: ManagerId;
  formationId: FormationId;
  teamName: string;
  lineup: { slotId: string; cardId: string }[];
  record: { w: number; d: number; l: number; gf: number; ga: number; pts: number; pos: number };
  teamRating: number;
  mvpName: string | null;
  topScorer: { name: string; goals: number } | null;
  invincible: boolean;
  /** Replays of this team in other league eras (era id -> result). */
  replays?: Record<string, { position: number; points: number; w: number; d: number; l: number; gf: number; ga: number }>;
}

export interface CareerStats {
  runs: number;
  titles: number;
  invincibles: number;
  perfect38: number;
  bestPoints: number;
  bestGrade: Grade | null;
  gradeCounts: Partial<Record<Grade, number>>;
  totalGoals: number;
}
