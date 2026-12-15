// The season comic strip: a 1080 x 1350 PNG with four panels telling your season (the opener, the big
// moment, the low point and the finale), drawn in the same retro comic style as the season card.
import type { PlayerCard, StoryBeat } from '../types/game';
import { PLAYERS_BY_ID } from '../data/players';
import { BODY, CHUNKY, CREAM, DISPLAY, INK, RED, YELLOW, burstPath, comicText, faceImage, fitText, miniCard, panel, wrap, type SeasonCardData } from './seasonCardImage';

const W = 1080;
const H = 1350;

const LOOK: Record<StoryBeat['kind'], { bg: string; ray: string; word: string }> = {
  opener: { bg: '#1e4fd8', ray: 'rgba(255,255,255,.12)', word: YELLOW },
  moment: { bg: YELLOW, ray: 'rgba(20,24,58,.1)', word: RED },
  win: { bg: '#2fd16a', ray: 'rgba(255,255,255,.18)', word: YELLOW },
  loss: { bg: '#2a3170', ray: 'rgba(255,255,255,.06)', word: '#9fb4ff' },
  finale: { bg: RED, ray: 'rgba(255,212,0,.2)', word: YELLOW },
};

function rays(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, colour: string, cx: number, cy: number) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.fillStyle = colour;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, Math.hypot(w, h), a, a + Math.PI / 24);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/** Diagonal rain streaks for the low point. */
function rain(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.strokeStyle = 'rgba(200,215,255,.35)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 70; i++) {
    const rx = x + ((i * 97) % w);
    const ry = y + ((i * 53) % h);
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - 14, ry + 34);
    ctx.stroke();
  }
  ctx.restore();
}

async function drawPanel(ctx: CanvasRenderingContext2D, beat: StoryBeat, card: PlayerCard | undefined, x: number, y: number, w: number, h: number, n: number) {
  const look = LOOK[beat.kind];
  panel(ctx, x, y, w, h, 14, look.bg, 8, 6);
  rays(ctx, x + 3, y + 3, w - 6, h - 6, look.ray, x + w * 0.62, y + h * 0.55);
  if (beat.kind === 'loss') rain(ctx, x + 3, y + 3, w - 6, h - 6);

  // caption box, top left
  ctx.font = `400 24px ${CHUNKY}`;
  const cap = `${n}. ${beat.caption}`;
  const cw = ctx.measureText(cap).width + 28;
  panel(ctx, x + 14, y + 14, cw, 44, 6, CREAM, 0, 4);
  ctx.fillStyle = INK;
  ctx.fillText(cap, x + 28, y + 46);

  // the player, bottom right
  const cardW = 150;
  if (card) {
    const face = await faceImage(card).catch(() => null);
    miniCard(ctx, card, face, x + w - cardW - 22, y + h - (cardW / 230) * 336 - 96, cardW);
  }

  // the big word, tilted
  ctx.save();
  ctx.translate(x + 26, y + 150);
  ctx.rotate((-6 * Math.PI) / 180);
  const maxW = card ? w - cardW - 70 : w - 60;
  const size = fitText(ctx, beat.word, maxW, 92, DISPLAY);
  ctx.font = `400 ${size}px ${DISPLAY}`;
  comicText(ctx, beat.word, 0, 0, look.word, Math.max(6, size / 10), 5);
  ctx.restore();

  // caption strip along the bottom
  const by = y + h - 86;
  panel(ctx, x + 14, by, w - 28, 72, 8, '#ffffff', 0, 4);
  ctx.font = `700 19px ${BODY}`;
  ctx.fillStyle = INK;
  wrap(ctx, beat.text, w - 60, 2).forEach((line, i) => ctx.fillText(line, x + 28, by + 30 + i * 24));
}

export async function drawSeasonComic(d: SeasonCardData): Promise<HTMLCanvasElement> {
  const beats = d.summary.story ?? [];
  await Promise.all([`400 80px ${DISPLAY}`, `400 30px ${CHUNKY}`, `700 20px ${BODY}`].map((f) => document.fonts?.load(f, beats.map((b) => b.word + b.text + b.caption).join(' ') + d.teamName))).catch(() => undefined);
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  ctx.textBaseline = 'alphabetic';

  // cream album paper with halftone dots
  ctx.fillStyle = CREAM;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(20,24,58,.13)';
  for (let yy = 8; yy < H; yy += 16)
    for (let xx = (yy / 16) % 2 ? 8 : 16; xx < W; xx += 16) {
      ctx.beginPath();
      ctx.arc(xx, yy, 2.1, 0, Math.PI * 2);
      ctx.fill();
    }

  // header
  ctx.fillStyle = INK;
  ctx.fillRect(0, 0, W, 132);
  ctx.fillStyle = YELLOW;
  ctx.fillRect(0, 132, W, 8);
  burstPath(ctx, 92, 68, 100, 100);
  ctx.fillStyle = RED;
  ctx.fill();
  ctx.font = `400 50px ${DISPLAY}`;
  ctx.textAlign = 'center';
  comicText(ctx, '38', 92, 86, YELLOW, 6);
  ctx.textAlign = 'left';
  ctx.font = `400 56px ${DISPLAY}`;
  ctx.fillStyle = YELLOW;
  ctx.fillText('THE SEASON IN FOUR PANELS', 160, 74);
  ctx.font = `400 26px ${CHUNKY}`;
  ctx.fillStyle = CREAM;
  fitText(ctx, d.teamName.toUpperCase(), W - 200, 26, CHUNKY);
  ctx.fillText(d.teamName.toUpperCase(), 162, 112);

  // four panels, 2 x 2
  const pad = 40;
  const gap = 28;
  const pw = (W - pad * 2 - gap) / 2;
  const top = 172;
  const ph = (H - top - 70 - gap) / 2;
  const cardOf = (id?: string) => (id ? Object.values(d.lineup).find((c) => c?.id === id) ?? PLAYERS_BY_ID[id] : undefined) ?? undefined;
  for (let i = 0; i < 4; i++) {
    const beat = beats[i];
    const px = pad + (i % 2) * (pw + gap);
    const py = top + Math.floor(i / 2) * (ph + gap);
    if (beat) await drawPanel(ctx, beat, cardOf(beat.cardId) ?? undefined, px, py, pw, ph, i + 1);
    else panel(ctx, px, py, pw, ph, 14, '#e8dcbf', 8, 6);
  }

  // footer
  ctx.font = `700 20px ${BODY}`;
  ctx.fillStyle = INK;
  ctx.fillText('rdolan-gif.github.io/Packdraft', pad, H - 28);
  ctx.textAlign = 'right';
  ctx.fillText(`${d.summary.eraName ?? ''} · ${new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })}`, W - pad, H - 28);
  ctx.textAlign = 'left';
  return canvas;
}

export function seasonComicFileName(teamName: string) {
  const slug = teamName.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '') || 'PackDraft-XI';
  return `PackDraft38-${slug}-comic-${new Date().toISOString().slice(0, 10)}.png`;
}
