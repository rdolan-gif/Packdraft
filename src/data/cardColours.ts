// Card-body colours for every club: [body, band, trim]. The body fills the card, the band is a
// diagonal stripe across the lower half and the trim pinstripes its edges, so each card carries the
// club's full set of colours (Leeds white/blue/yellow, Man United red/white/black...).
// Kept apart from the kit colours in clubs.ts, which the portraits and league tables use.
const W = '#ffffff';
const K = '#151515';
export const CARD_COLOURS: Record<string, [string, string, string]> = {
  ARS: ['#db0007', W, '#063672'],
  MUN: ['#da291c', W, K],
  CHE: ['#034694', W, '#dba111'],
  LIV: ['#c8102e', W, '#f6eb61'],
  MCI: ['#6cabdd', W, '#1c2c5b'],
  TOT: [W, '#132257', '#8aa6d6'],
  EVE: ['#003399', W, '#0b1f5c'],
  NEW: [K, W, '#41b6e6'],
  AVL: ['#670e36', '#95bfe5', '#fee505'],
  WHU: ['#7a263a', '#1bb1e7', '#f3d459'],
  LEI: ['#003090', W, '#fdbe11'],
  SOU: ['#d71920', W, K],
  BLB: ['#009ee0', W, '#d71920'],
  BOL: [W, '#263c7e', '#c8102e'],
  STK: ['#e03a3e', W, '#1b449c'],
  SWA: [W, K, '#9a9a9a'],
  QPR: ['#1d5ba4', W, '#e4002b'],
  CRY: ['#1b458f', '#c4122e', W],
  LEE: [W, '#1d428a', '#ffcd00'],
  POR: ['#001489', W, '#c8102e'],
  FUL: [W, K, '#cc0000'],
  SUN: ['#eb172b', W, K],
  MID: ['#e11b22', W, K],
  WIG: ['#1d59af', W, '#0b2a5c'],
  WBA: ['#122f67', W, '#5b8fd6'],
  BRI: ['#0057b8', W, '#ffcd00'],
  DEV: ['#0b0b0f', '#f5f5f5', '#a855f7'],
  WOL: ['#fdb913', K, W],
  NFO: ['#dd0000', W, K],
  BRE: ['#e30613', W, K],
  BOU: ['#da291c', K, W],
  NOR: ['#fff200', '#00a650', W],
  WAT: ['#fbee23', '#ed2127', K],
  BIR: ['#0000ff', W, '#0b1a5c'],
  CHA: ['#d4021d', W, K],
  HUL: ['#f5a12d', K, W],
  WIM: ['#1d2c63', '#fcd116', W],
};

const lum = (c: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
};
/** Navy or white, whichever reads on this background. */
export const textOn = (bg: string) => (lum(bg) > 0.6 ? '#14183a' : '#ffffff');

export interface ClubCardColours {
  body: string;
  band: string;
  trim: string;
  bandFg: string;
  trimFg: string;
}
/** A club card's three colours, plus readable text colours for the band and trim blocks. */
export function clubCardColours(club: { code: string; primary: string; secondary: string; accent: string }): ClubCardColours {
  const [body, band, trim] = CARD_COLOURS[club.code] ?? [club.primary, club.secondary, club.accent];
  return { body, band, trim, bandFg: textOn(band), trimFg: textOn(trim) };
}

/** The sunburst behind the portrait: the club's third colour (trim), white included. */
export const burstColour = (c: ClubCardColours) => c.trim;
/** Ray stripes: faint white on a coloured burst, faint navy on a light one (white rays vanish on white). */
export const rayColour = (bg: string) => (lum(bg) > 0.8 ? 'rgba(20, 24, 58, 0.09)' : 'rgba(255, 255, 255, 0.2)');
