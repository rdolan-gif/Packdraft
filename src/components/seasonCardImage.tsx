import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { FORMATIONS } from '../data/formations';
import { getClub } from '../data/clubs';
import { collarForSeason, kitForCard } from '../data/kits';
import { devTheme } from '../data/devThemes';
import { MANAGERS_BY_ID } from '../data/managers';
import { gradeLabel, ordinal } from '../engine/seasonSimulator';
import type { FormationId, Grade, Lineup, ManagerId, PlayerCard, SeasonSummary, TeamRating } from '../types/game';
import { PlayerCaricature } from './PlayerCaricature';
import { portraitUrl } from '../data/portraits';
import { burstColour, clubCardColours, rayColour } from '../data/cardColours';

// The downloadable season card: a 1080 x 1350 PNG (Instagram portrait size) drawn on a canvas, in the
// retro sticker-album look. The XI are drawn as mini trading cards in the same colours as the game's
// cards, with their Flow portraits (or the drawn caricature for cards that don't have one).

export interface SeasonCardData {
  summary: SeasonSummary;
  teamName: string;
  formationId: FormationId;
  lineup: Lineup;
  managerId: ManagerId;
  rating: TeamRating;
  dailyNumber?: number;
}

const W = 1080;
const H = 1350;
export const DISPLAY = 'Bangers, Impact, sans-serif';
export const BODY = 'Archivo, Arial, sans-serif';
export const CHUNKY = "'Luckiest Guy', Bangers, Impact, sans-serif";
export const INK = '#14183a';
export const CREAM = '#fff6e0';
export const YELLOW = '#ffd400';
export const RED = '#e62e2d';
// The comic starburst used across the game (the crest, the grade stamp).
const BURST = [[50, 0], [61, 18], [82, 10], [80, 32], [100, 40], [85, 56], [96, 76], [74, 78], [68, 100], [50, 88], [32, 100], [26, 78], [4, 76], [15, 56], [0, 40], [20, 32], [18, 10], [39, 18]];

export const GRADE_HEX: Record<Grade, [string, string]> = {
  'S+': ['#fde68a', '#f472b6'],
  S: ['#fde047', '#d97706'],
  A: ['#34d399', '#047857'],
  B: ['#38bdf8', '#1d4ed8'],
  C: ['#e2e8f0', '#64748b'],
  D: ['#fbbf24', '#c2410c'],
  F: ['#fb7185', '#9f1239'],
};

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

/** The card's Flow portrait, or the drawn caricature when it has none. */
export async function faceImage(card: PlayerCard): Promise<{ img: HTMLImageElement; flow: boolean }> {
  const url = portraitUrl(card.id);
  if (url) {
    try {
      return { img: await loadImage(url), flow: true };
    } catch {
      /* fall back to the drawing */
    }
  }
  return { img: await portraitImage(card), flow: false };
}

/** Render one player's drawn caricature to an image the canvas can draw. */
function portraitImage(card: PlayerCard): Promise<HTMLImageElement> {
  const theme = card.tier === 'SECRET_DEV' ? devTheme(card.basePlayerId) : undefined;
  const kit = getClub(theme ? theme.fanClub : card.club);
  const host = document.createElement('div');
  const root = createRoot(host);
  flushSync(() =>
    root.render(
      <PlayerCaricature
        traits={card.traits}
        kitPrimaryColor={kit.primary}
        kitSecondaryColor={kit.secondary}
        kitSleeveColor={kit.sleeve}
        kitCollarColor={kit.collar}
        collarStyle={collarForSeason(card.season)}
        kit={kitForCard(card, theme?.fanClub)}
        seed={card.id}
        size={200}
      />,
    ),
  );
  let svg = host.innerHTML;
  root.unmount();
  if (!svg.includes('xmlns=')) svg = svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  });
}

export function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}


export function burstPath(ctx: CanvasRenderingContext2D, cx: number, cy: number, w: number, h: number) {
  ctx.beginPath();
  BURST.forEach(([px, py], i) => {
    const x = cx - w / 2 + (px / 100) * w;
    const y = cy - h / 2 + (py / 100) * h;
    if (i) ctx.lineTo(x, y);
    else ctx.moveTo(x, y);
  });
  ctx.closePath();
}

/** Comic text: navy outline under the fill, with an optional hard offset shadow. */
export function comicText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, fill: string, stroke: number, shadow = 0) {
  ctx.lineJoin = 'round';
  if (shadow) {
    ctx.lineWidth = stroke;
    ctx.strokeStyle = INK;
    ctx.fillStyle = INK;
    ctx.strokeText(text, x + shadow, y + shadow);
    ctx.fillText(text, x + shadow, y + shadow);
  }
  if (stroke) {
    ctx.lineWidth = stroke;
    ctx.strokeStyle = INK;
    ctx.strokeText(text, x, y);
  }
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}

/** A printed album panel: flat fill, navy outline and a hard navy shadow. */
export function panel(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill: string | CanvasGradient, shadow = 6, line = 4) {
  if (shadow) {
    ctx.fillStyle = INK;
    roundRect(ctx, x + shadow, y + shadow, w, h, r);
    ctx.fill();
  }
  ctx.fillStyle = fill;
  roundRect(ctx, x, y, w, h, r);
  ctx.fill();
  ctx.lineWidth = line;
  ctx.strokeStyle = INK;
  ctx.stroke();
}

function foilGradient(ctx: CanvasRenderingContext2D, stops: string[], w: number, h: number) {
  const g = ctx.createLinearGradient(0, 0, w, h);
  stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c));
  return g;
}
const GOLD = ['#8a6416', '#f3d47a', '#fff3c4', '#d9a93c', '#a97a1f', '#f6dc8c', '#9b7019'];
const PEARL = ['#ffb8d9', '#a9e4ff', '#fff0a8', '#cdbfff', '#a6f5df', '#ffc6a3', '#ffb8d9'];
const RAINBOW = ['#ff4d6d', '#ffb703', '#f7f052', '#3ddc97', '#3aa0ff', '#a46bff'];

/**
 * A mini trading card, drawn like the game's small cards: drawn at the card's 230 x 336 design size
 * and scaled, with the photo window, rating block, position tab and a name sash over the photo.
 */
export function miniCard(ctx: CanvasRenderingContext2D, card: PlayerCard, face: { img: HTMLImageElement; flow: boolean } | null, x: number, y: number, w: number) {
  const club = getClub(card.club);
  const c = clubCardColours(club);
  const tier = card.tier;
  const foil = tier === 'RISING_WORLD' || tier === 'PRIME_ICON' || tier === 'SECRET_DEV';
  const box =
    tier === 'RISING_WORLD' ? ['#fff3c4', '#5a3d0a', '#5a3d0a', '#ffe08a'] : tier === 'PRIME_ICON' ? ['#ffffff', INK, '#ff6a2b', '#ffffff'] : tier === 'SECRET_DEV' ? [INK, '#ffffff', YELLOW, INK] : [c.band, c.bandFg, c.trim, c.trimFg];
  const [boxBg, boxFg, tabBg, tabFg] = box;
  const plate = foil ? ['#f5f0e4', INK] : [c.band, c.bandFg];

  const s = w / 230;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);

  // soft shadow, then the card body
  ctx.save();
  ctx.shadowColor = 'rgba(20,24,58,.45)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 10;
  roundRect(ctx, 0, 0, 230, 336, 13);
  ctx.fillStyle =
    tier === 'RISING_WORLD' ? foilGradient(ctx, GOLD, 230, 336) : tier === 'PRIME_ICON' ? foilGradient(ctx, PEARL, 230, 336) : tier === 'SECRET_DEV' ? foilGradient(ctx, RAINBOW, 230, 0) : c.body;
  ctx.fill();
  ctx.restore();
  roundRect(ctx, 1.5, 1.5, 227, 333, 12);
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.stroke();
  if (tier === 'PRIME_ICON') {
    roundRect(ctx, 4.5, 4.5, 221, 327, 10);
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#ff6a2b';
    ctx.stroke();
  }

  // photo window
  const px = 13;
  const py = 13;
  const pw = 204;
  const ph = 268;
  if (!foil) {
    roundRect(ctx, px - 6, py - 6, pw + 12, ph + 12, 15);
    ctx.fillStyle = INK;
    ctx.fill();
    roundRect(ctx, px - 4, py - 4, pw + 8, ph + 8, 13);
    ctx.fillStyle = c.trim;
    ctx.fill();
  }
  ctx.save();
  roundRect(ctx, px, py, pw, ph, 10);
  ctx.clip();
  if (tier === 'RISING_WORLD') ctx.fillStyle = foilGradient(ctx, GOLD, pw, ph);
  else if (tier === 'PRIME_ICON') ctx.fillStyle = foilGradient(ctx, PEARL, pw, ph);
  else if (tier === 'SECRET_DEV') ctx.fillStyle = '#0b0e16';
  else ctx.fillStyle = burstColour(c);
  ctx.fillRect(px, py, pw, ph);
  if (!foil) {
    // sunburst rays and a light centre, like the card's photo window
    const cx = px + pw / 2;
    const cy = py + ph * 0.62;
    const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, ph * 0.75);
    glow.addColorStop(0, 'rgba(255,255,255,.5)');
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(px, py, pw, ph);
    ctx.fillStyle = rayColour(burstColour(c));
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, 400, a, a + Math.PI / 20);
      ctx.closePath();
      ctx.fill();
    }
  }
  if (face) {
    const fw = face.flow ? 196 : 200;
    const fh = (face.img.naturalHeight / face.img.naturalWidth) * fw || fw;
    ctx.drawImage(face.img, px + pw / 2 - fw / 2, py + ph - fh, fw, fh);
  }
  ctx.restore();
  if (foil) {
    roundRect(ctx, px, py, pw, ph, 10);
    ctx.lineWidth = 3;
    ctx.strokeStyle = INK;
    ctx.stroke();
  }

  // rating block with the position tab (drawn larger, as on the game's small cards)
  ctx.save();
  ctx.translate(px + 6, py + 6);
  ctx.scale(1.35, 1.35);
  const rw = 56;
  roundRect(ctx, 2, 3, rw, 62, 9);
  ctx.fillStyle = 'rgba(0,0,0,.35)';
  ctx.fill();
  ctx.save();
  roundRect(ctx, 0, 0, rw, 62, 9);
  ctx.clip();
  ctx.fillStyle = boxBg;
  ctx.fillRect(0, 0, rw, 62);
  ctx.fillStyle = tabBg;
  ctx.fillRect(0, 42, rw, 20);
  ctx.fillStyle = INK;
  ctx.fillRect(0, 41, rw, 2);
  ctx.restore();
  roundRect(ctx, 0, 0, rw, 62, 9);
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = boxFg;
  ctx.font = `400 36px ${DISPLAY}`;
  ctx.fillText(String(card.ovr), rw / 2, 37);
  ctx.fillStyle = tabFg;
  ctx.font = `400 17px ${DISPLAY}`;
  ctx.fillText(tier === 'SECRET_DEV' ? 'ANY' : card.positions[0], rw / 2, 59);
  ctx.restore();

  // name sash over the bottom of the photo
  ctx.save();
  ctx.translate(115, 292);
  ctx.rotate((-5 * Math.PI) / 180);
  ctx.fillStyle = INK;
  ctx.fillRect(-118, -22, 240, 46);
  ctx.fillStyle = plate[0];
  ctx.fillRect(-122, -26, 240, 46);
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.strokeRect(-122, -26, 240, 46);
  ctx.textAlign = 'center';
  ctx.fillStyle = plate[1];
  const name = card.shortName.toUpperCase();
  fitText(ctx, name, 216, 40, DISPLAY);
  ctx.fillText(name, -2, 11);
  ctx.restore();

  ctx.restore();
  ctx.textAlign = 'left';
}

/** Shrink the font until the text fits the width. */
export function fitText(ctx: CanvasRenderingContext2D, text: string, maxW: number, size: number, family: string, weight = '') {
  let s = size;
  do {
    ctx.font = `${weight || (family === DISPLAY ? '400' : '')} ${s}px ${family}`.trim();
    if (ctx.measureText(text).width <= maxW) break;
    s -= 2;
  } while (s > 12);
  return s;
}

/** Word-wrap into at most maxLines lines (the last one gets an ellipsis if cut). */
export function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number, maxLines: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = '';
  for (let i = 0; i < words.length; i++) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(test).width <= maxW) {
      line = test;
      continue;
    }
    lines.push(line);
    line = words[i];
    if (lines.length === maxLines) {
      let last = lines[maxLines - 1];
      while (ctx.measureText(`${last}…`).width > maxW && last.includes(' ')) last = last.slice(0, last.lastIndexOf(' '));
      lines[maxLines - 1] = `${last}…`;
      return lines;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export async function drawSeasonCard(d: SeasonCardData): Promise<HTMLCanvasElement> {
  const { summary: s, lineup, formationId, rating } = d;
  const r = s.record;
  const [g1] = GRADE_HEX[s.grade];
  const info = gradeLabel(s.grade, s.position);
  const manager = MANAGERS_BY_ID[d.managerId];

  // Load the fonts for the exact text on the card. Web fonts come in parts (basic Latin, then accented
  // letters like Ć, Č, Ł); a canvas never asks for the extra parts by itself, so without this an accented
  // name is drawn in a fallback font.
  const cardText = [
    d.teamName,
    s.verdict,
    s.scout?.name ?? '',
    s.eraName ?? '',
    s.mvp?.name ?? '',
    s.userTopScorer?.name ?? '',
    s.userTopCreator?.name ?? '',
    s.userKeeper?.name ?? '',
    manager.name,
    ...Object.values(lineup).map((c) => (c ? `${c.shortName} ${c.shortName.toUpperCase()}` : '')),
    'PACKDRAFT 38 SEASON CARD DAILY DRAFT #0123456789 ABCDEFGHIJKLMNOPQRSTUVWXYZ abcdefghijklmnopqrstuvwxyz ·→–+-',
  ].join(' ');
  await Promise.all(
    [`400 80px ${DISPLAY}`, `400 30px ${CHUNKY}`, `700 30px ${BODY}`, `800 30px ${BODY}`, `600 30px ${BODY}`, `400 30px ${BODY}`, `italic 500 30px ${BODY}`].map((f) =>
      document.fonts?.load(f, cardText),
    ),
  ).catch(() => undefined);

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  ctx.textBaseline = 'alphabetic';

  // ── album paper: cream with halftone dots
  ctx.fillStyle = CREAM;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(20,24,58,.13)';
  for (let yy = 8; yy < H; yy += 16)
    for (let xx = (yy / 16) % 2 ? 8 : 16; xx < W; xx += 16) {
      ctx.beginPath();
      ctx.arc(xx, yy, 2.1, 0, Math.PI * 2);
      ctx.fill();
    }

  // ── header: navy bar, the 38 crest and the wordmark
  ctx.fillStyle = INK;
  ctx.fillRect(0, 0, W, 124);
  ctx.fillStyle = YELLOW;
  ctx.fillRect(0, 124, W, 8);
  burstPath(ctx, 105, 64, 96, 96);
  ctx.fillStyle = RED;
  ctx.fill();
  ctx.font = `400 50px ${DISPLAY}`;
  ctx.textAlign = 'center';
  comicText(ctx, '38', 105, 83, YELLOW, 6);
  ctx.textAlign = 'left';
  ctx.font = `400 66px ${DISPLAY}`;
  ctx.fillStyle = YELLOW;
  ctx.fillText('PACKDRAFT', 168, 88);
  const chip = d.dailyNumber ? `DAILY DRAFT #${d.dailyNumber}` : 'SEASON CARD';
  ctx.font = `400 24px ${CHUNKY}`;
  const cw = ctx.measureText(chip).width + 40;
  roundRect(ctx, W - 60 - cw, 38, cw, 50, 12);
  ctx.fillStyle = d.dailyNumber ? '#1e4fd8' : CREAM;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = CREAM;
  ctx.stroke();
  ctx.fillStyle = d.dailyNumber ? '#fff' : INK;
  ctx.fillText(chip, W - 60 - cw + 20, 73);

  // ── grade stamp: a comic starburst in the grade's colour
  const gx = 175;
  const gy = 300;
  burstPath(ctx, gx + 8, gy + 8, 250, 250);
  ctx.fillStyle = INK;
  ctx.fill();
  burstPath(ctx, gx, gy, 250, 250);
  ctx.fillStyle = g1;
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.font = `400 ${s.grade.length > 1 ? 104 : 132}px ${DISPLAY}`;
  comicText(ctx, s.grade, gx, gy + (s.grade.length > 1 ? 36 : 46), '#fff', 12, 5);
  ctx.textAlign = 'left';

  // ── team name, the season's title tag and the finish
  const tx = 330;
  const team = d.teamName.toUpperCase();
  fitText(ctx, team, W - tx - 60, 100, DISPLAY);
  comicText(ctx, team, tx, 262, YELLOW, 10, 6);
  ctx.font = `400 34px ${CHUNKY}`;
  const title = info.title.toUpperCase();
  const tagW = Math.min(W - tx - 60, ctx.measureText(title).width + 36);
  ctx.save();
  ctx.translate(tx, 292);
  ctx.rotate((-2 * Math.PI) / 180);
  panel(ctx, 0, 0, tagW, 54, 6, RED, 5, 4);
  ctx.fillStyle = '#fff';
  fitText(ctx, title, tagW - 36, 34, CHUNKY);
  ctx.fillText(title, 18, 42);
  ctx.restore();
  ctx.font = `800 27px ${BODY}`;
  ctx.fillStyle = INK;
  ctx.fillText(`${ordinal(s.position)} · ${r.points} pts${s.eraName ? ` · ${s.eraName}` : ''}`, tx, 392);

  // ── stat boxes
  const stats: [string, string][] = [
    ['RECORD', `${r.won}-${r.drawn}-${r.lost}`],
    ['POINTS', `${r.points}`],
    ['SCORED', `${r.gf}`],
    ['CONCEDED', `${r.ga}`],
    ['GOAL DIFF', `${r.gf - r.ga >= 0 ? '+' : ''}${r.gf - r.ga}`],
  ];
  const bw = (W - 126 - 4 * 18) / 5;
  stats.forEach(([k, v], i) => {
    const bx = 60 + i * (bw + 18);
    panel(ctx, bx, 425, bw, 104, 14, '#fff');
    ctx.textAlign = 'center';
    ctx.font = `400 19px ${CHUNKY}`;
    ctx.fillStyle = RED;
    ctx.fillText(k, bx + bw / 2, 458);
    fitText(ctx, v, bw - 20, 60, DISPLAY);
    ctx.fillStyle = INK;
    ctx.fillText(v, bx + bw / 2, 514);
    ctx.textAlign = 'left';
  });

  // ── pitch with the XI as mini cards
  const px = 60;
  const py = 556;
  const pw = 560;
  const ph = 480;
  ctx.fillStyle = INK;
  roundRect(ctx, px + 7, py + 7, pw, ph, 20);
  ctx.fill();
  ctx.fillStyle = '#2f9e4f';
  roundRect(ctx, px, py, pw, ph, 20);
  ctx.fill();
  ctx.save();
  roundRect(ctx, px, py, pw, ph, 20);
  ctx.clip();
  for (let i = 0; i < 10; i += 2) {
    ctx.fillStyle = 'rgba(255,255,255,.06)';
    ctx.fillRect(px, py + (i * ph) / 10, pw, ph / 10);
  }
  ctx.strokeStyle = 'rgba(255,255,255,.55)';
  ctx.lineWidth = 3;
  ctx.strokeRect(px + 18, py + 18, pw - 36, ph - 36);
  ctx.beginPath();
  ctx.moveTo(px + 18, py + ph / 2);
  ctx.lineTo(px + pw - 18, py + ph / 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(px + pw / 2, py + ph / 2, 58, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeRect(px + pw / 2 - 110, py + ph - 18 - 78, 220, 78);
  ctx.strokeRect(px + pw / 2 - 110, py + 18, 220, 78);
  ctx.restore();
  ctx.lineWidth = 5;
  ctx.strokeStyle = INK;
  roundRect(ctx, px, py, pw, ph, 20);
  ctx.stroke();

  const slots = FORMATIONS[formationId].slots;
  const placed = slots.map((sl) => ({ sl, card: lineup[sl.id] })).filter((p): p is { sl: (typeof slots)[number]; card: PlayerCard } => !!p.card);
  const faces = await Promise.all(placed.map((p) => faceImage(p.card).catch(() => null)));
  // Lay the XI out in at most four rows of cards (attack, midfield, defence, keeper): the formation's
  // lines are grouped, then the closest neighbouring lines merge while a row holds five cards or fewer.
  const lines: { y: number; idx: number[] }[] = [];
  placed
    .map((p, i) => ({ y: p.sl.y, i }))
    .sort((a, b) => a.y - b.y)
    .forEach(({ y: yv, i }) => {
      const lastLine = lines[lines.length - 1];
      if (lastLine && yv - lastLine.y <= 8) lastLine.idx.push(i);
      else lines.push({ y: yv, idx: [i] });
    });
  const isKeeperLine = (l: { idx: number[] }) => l.idx.every((i) => placed[i].sl.label === 'GK');
  while (lines.length > 4) {
    let best = -1;
    for (let k = 0; k < lines.length - 1; k++) {
      if (isKeeperLine(lines[k]) || isKeeperLine(lines[k + 1])) continue;
      if (lines[k].idx.length + lines[k + 1].idx.length > 5) continue;
      if (best < 0 || lines[k + 1].y - lines[k].y < lines[best + 1].y - lines[best].y) best = k;
    }
    if (best < 0) break;
    lines[best].idx.push(...lines[best + 1].idx);
    lines.splice(best + 1, 1);
  }
  const cardW = lines.length > 4 ? 62 : 76;
  const cardH = (cardW / 230) * 336;
  const rowGap = (ph - 24 - cardH) / Math.max(1, lines.length - 1);
  lines.forEach((line, r) => {
    const ordered = [...line.idx].sort((a, b) => placed[a].sl.x - placed[b].sl.x);
    const n = ordered.length;
    const step = Math.min(cardW + 40, (pw - 40 - cardW) / Math.max(1, n - 1));
    ordered.forEach((i, k) => {
      const fx = px + pw / 2 + (k - (n - 1) / 2) * step;
      miniCard(ctx, placed[i].card, faces[i], fx - cardW / 2, py + 12 + r * rowGap, cardW);
    });
  });

  // ── right column: the season's honours
  const rx = 650;
  const rw = W - 66 - rx;
  const rows: [string, string, string][] = [];
  if (s.mvp) rows.push(['🏅', 'CLUB MVP', `${s.mvp.name} · ${(s.mvp.ratingSum / Math.max(1, s.mvp.apps)).toFixed(2)} avg`]);
  if (s.userTopScorer) rows.push(['⚽', s.userWonBoot ? 'GOLDEN BOOT' : 'TOP SCORER', `${s.userTopScorer.name} · ${s.userTopScorer.goals} goals`]);
  if (s.userTopCreator) rows.push(['🎯', s.userWonPlaymaker ? 'PLAYMAKER AWARD' : 'TOP CREATOR', `${s.userTopCreator.name} · ${s.userTopCreator.assists} assists`]);
  if (s.userKeeper) rows.push(['🧤', s.userWonGlove ? 'GOLDEN GLOVE' : 'CLEAN SHEETS', `${s.userKeeper.name} · ${s.userKeeper.cleanSheets}`]);
  rows.push(['📋', 'SQUAD', `${rating.overall.toFixed(1)} rated · ${rating.chemistry} chem · ${formationId}`]);
  rows.push([manager.emoji, 'MANAGER', manager.name]);
  const shown = rows.slice(0, 6);
  const rh = 72;
  const gap = Math.min(16, (ph - shown.length * rh) / Math.max(1, shown.length - 1));
  shown.forEach(([emoji, label, value], i) => {
    const ry = py + i * (rh + gap);
    panel(ctx, rx, ry, rw, rh, 14, '#fff', 5, 4);
    ctx.font = `32px ${BODY}`;
    ctx.fillStyle = INK;
    ctx.fillText(emoji, rx + 16, ry + 48);
    ctx.font = `400 18px ${CHUNKY}`;
    ctx.fillStyle = RED;
    ctx.fillText(label, rx + 70, ry + 30);
    ctx.fillStyle = INK;
    fitText(ctx, value, rw - 86, 24, BODY, '800');
    ctx.fillText(value, rx + 70, ry + 58);
  });

  // ── form guide: 38 squares
  const form = s.form ?? '';
  const fy = py + ph + 46;
  ctx.font = `400 20px ${CHUNKY}`;
  ctx.fillStyle = INK;
  ctx.fillText('FORM GUIDE · MATCHWEEK 1 → 38', 60, fy);
  const sq = (W - 126 - 37 * 4) / 38;
  [...form].forEach((ch, i) => {
    roundRect(ctx, 60 + i * (sq + 4), fy + 12, sq, sq * 1.35, 4);
    ctx.fillStyle = ch === 'W' ? '#2fd16a' : ch === 'D' ? YELLOW : RED;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = INK;
    ctx.stroke();
  });

  // ── the scout's verdict: a navy comic panel
  const vy = fy + 12 + sq * 1.35 + 26;
  const vh = H - 70 - vy;
  panel(ctx, 60, vy, W - 126, vh, 18, '#1c2150', 6, 4);
  ctx.font = `400 21px ${CHUNKY}`;
  ctx.fillStyle = YELLOW;
  ctx.fillText(`SCOUT'S VERDICT${s.scout ? ` · ${s.scout.name.toUpperCase()}` : ''}`, 86, vy + 38);
  ctx.font = `italic 500 23px ${BODY}`;
  ctx.fillStyle = CREAM;
  const maxLines = Math.max(1, Math.floor((vh - 52) / 31));
  wrap(ctx, `“${s.verdict}”`, W - 180, maxLines).forEach((line, i) => ctx.fillText(line, 86, vy + 72 + i * 31));

  // ── footer
  ctx.font = `700 20px ${BODY}`;
  ctx.fillStyle = INK;
  ctx.fillText('rdolan-gif.github.io/Packdraft', 60, H - 30);
  ctx.textAlign = 'right';
  ctx.fillText(new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' }), W - 66, H - 30);
  ctx.textAlign = 'left';

  return canvas;
}

export function seasonCardFileName(teamName: string) {
  const slug = teamName.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '') || 'PackDraft-XI';
  return `PackDraft38-${slug}-${new Date().toISOString().slice(0, 10)}.png`;
}
