import { memo } from 'react';
import type { BrowStyle, CaricatureProps, CheekStyle, CollarStyle, EyeColor, EyeStyle, Expression, HairColor, HeadShape, JawStyle, KitDesign, MouthStyle, NoseStyle, SkinTone } from '../types/game';
import { hairLayers, type HairTone } from './portrait/hair';
import { facialHair } from './portrait/facialHair';
import { rng } from './portrait/organic';

/** Blend two hex colours (t = share of b). */
function mix(a: string, b: string, t: number) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `#${pa.map((v, i) => Math.round(v + (pb[i] - v) * t).toString(16).padStart(2, '0')).join('')}`;
}

/** Brand ink: one outline colour and weight for every portrait. */
const INK = '#1e1530';

const SKIN: Record<SkinTone, { base: string; shade: string; blush: string; line: string }> = {
  pale: { base: '#f4cdb8', shade: '#dfa68e', blush: '#ee9a8e', line: '#b27b66' },
  freckled: { base: '#f4cdb8', shade: '#dfa68e', blush: '#ee9a8e', line: '#b27b66' },
  light: { base: '#efbe9f', shade: '#d69a7b', blush: '#e5887a', line: '#a8704f' },
  tan: { base: '#d9a27a', shade: '#bf8159', blush: '#cf7a62', line: '#94603d' },
  olive: { base: '#c99468', shade: '#a87549', blush: '#b8705a', line: '#835632' },
  brown: { base: '#a86f45', shade: '#8a5530', blush: '#9a5a40', line: '#653c1f' },
  dark: { base: '#7c4a2a', shade: '#62361b', blush: '#7a3e2a', line: '#45240f' },
  deep: { base: '#5a3420', shade: '#432414', blush: '#5e2f20', line: '#2d170b' },
};

const HAIR: Record<HairColor, { base: string; hi: string; line: string }> = {
  black: { base: '#141414', hi: '#4a4a4a', line: '#000000' },
  darkbrown: { base: '#2e1d12', hi: '#664430', line: '#140c06' },
  brown: { base: '#5b3a1e', hi: '#93643a', line: '#2e1c0d' },
  blonde: { base: '#d9b25c', hi: '#f6e1a3', line: '#9a7630' },
  ginger: { base: '#c2582a', hi: '#ee9258', line: '#7d3313' },
  grey: { base: '#8f8f8f', hi: '#d4d4d4', line: '#5c5c5c' },
  bleached: { base: '#e8dcae', hi: '#fffbe6', line: '#b3a46e' },
  darkblonde: { base: '#a8834a', hi: '#d6b57a', line: '#6b4f22' },
};
const FROST = '#f4e6b0';

interface HeadGeo {
  k?: number; // chin width factor (per player)
  t: number; // top of skull
  w: number; // cheek half-width
  j: number; // jaw half-width
  c: number; // chin y
  m: number; // widest point y
}

const HEAD: Record<HeadShape, HeadGeo> = {
  round: { t: 22, w: 24, j: 16, c: 76, m: 46 },
  oval: { t: 20, w: 21.5, j: 13, c: 77, m: 46 },
  square: { t: 22, w: 23, j: 20, c: 75, m: 48 },
  long: { t: 15, w: 19, j: 12, c: 81, m: 46 },
  heart: { t: 22, w: 25, j: 10, c: 76, m: 43 },
  flattop: { t: 21, w: 24, j: 18, c: 75, m: 46 },
  pear: { t: 24, w: 22, j: 21, c: 77, m: 50 },
  rugby: { t: 17, w: 21, j: 11, c: 79, m: 46 },
};

// ───────── Face-part library. Each part can be set per player in the data; any left out are picked per player.
export const EYE_STYLES: Record<EyeStyle, { w: number; top: number; bot: number; tilt: number; lid: number; scale?: number; fold?: boolean; shadow?: boolean }> = {
  standard: { w: 1, top: 1, bot: 1, tilt: 0, lid: 1.5 },
  almond: { w: 1.12, top: 0.85, bot: 0.85, tilt: 4, lid: 1.5 },
  round: { w: 0.95, top: 1.25, bot: 1.3, tilt: 0, lid: 1.4 },
  hooded: { w: 1.05, top: 0.72, bot: 1, tilt: 0, lid: 1.6, fold: true },
  deepset: { w: 1, top: 0.9, bot: 0.95, tilt: 0, lid: 1.5, shadow: true },
  narrow: { w: 1.06, top: 0.62, bot: 0.75, tilt: 0, lid: 1.6 },
  wide: { w: 1.18, top: 1.05, bot: 1.1, tilt: 0, lid: 1.5 },
  heavy: { w: 1.05, top: 0.8, bot: 1, tilt: 0, lid: 2.3 },
  droopy: { w: 1.05, top: 0.95, bot: 1, tilt: -7, lid: 1.5 },
  dot: { w: 0.78, top: 1, bot: 1, tilt: 0, lid: 1.2, scale: 0.85 },
};
export const EYE_COLORS: Record<EyeColor, string> = { brown: '#5a3418', darkbrown: '#341c0c', hazel: '#7a5a2a', green: '#4f7a4a', blue: '#4b7bb0', grey: '#7d8b96' };
export const BROW_STYLES: Record<BrowStyle, { thick: number; arch: number; slant: number; len: number; hairs?: boolean }> = {
  straight: { thick: 3, arch: 0.3, slant: 0.2, len: 6.4 },
  arched: { thick: 2.8, arch: 3, slant: 0, len: 6.6 },
  angled: { thick: 3.2, arch: 1.4, slant: 2.2, len: 6.8 },
  bushy: { thick: 4.8, arch: 1.2, slant: 0.8, len: 7.4, hairs: true },
  thin: { thick: 1.6, arch: 1.6, slant: 0.3, len: 6 },
  soft: { thick: 2.6, arch: 1.8, slant: -0.8, len: 6.2 },
};
export const NOSE_STYLES: Record<NoseStyle, { len: number; w: number; kind?: 'bulb' | 'hook' | 'flare' | 'point' | 'crook' }> = {
  standard: { len: 8.5, w: 1 },
  button: { len: 6.2, w: 0.85 },
  long: { len: 11.5, w: 0.95 },
  bulbous: { len: 8.5, w: 1.3, kind: 'bulb' },
  hooked: { len: 10, w: 1, kind: 'hook' },
  broad: { len: 8.5, w: 1.5 },
  flat: { len: 7, w: 1.4, kind: 'flare' },
  pointed: { len: 9.5, w: 0.8, kind: 'point' },
  crooked: { len: 9, w: 1, kind: 'crook' },
};
export const MOUTH_STYLES: Record<MouthStyle, { w: number; full: number; corner: number }> = {
  standard: { w: 1, full: 1, corner: 0 },
  thin: { w: 1, full: 0.55, corner: 0 },
  full: { w: 1, full: 1.6, corner: 0 },
  wide: { w: 1.28, full: 1, corner: 0 },
  small: { w: 0.8, full: 1, corner: 0 },
  downturned: { w: 1, full: 1, corner: 1.4 },
  upturned: { w: 1, full: 1, corner: -1.2 },
};
export const JAW_STYLES: Record<JawStyle, { jaw: number; chin: number; line?: boolean }> = {
  tapered: { jaw: 0.85, chin: 0.8 },
  square: { jaw: 1.14, chin: 1.25 },
  round: { jaw: 1.04, chin: 1.2 },
  strong: { jaw: 1.12, chin: 1.12, line: true },
  narrow: { jaw: 0.72, chin: 0.7 },
  pointed: { jaw: 0.8, chin: 0.55 },
};
export const CHEEK_STYLES: CheekStyle[] = ['flat', 'high', 'hollow', 'full'];

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function headPath({ t, w, j, c, m, k = 1 }: HeadGeo) {
  // a rounded cranium, cheekbones at the widest point, then a taper to a defined jaw corner and chin
  const jy = c - 8;
  const jx = j * 0.82 + 1.5;
  const cw = Math.max(3, j * 0.4 * k);
  return `M50 ${t} C ${50 + w * 0.78} ${t} ${50 + w} ${t + 8} ${50 + w} ${m - 2} C ${50 + w} ${m + 6} ${50 + w * 0.92} ${jy - 9} ${50 + jx} ${jy} C ${50 + jx - 1.2} ${jy + 4} ${50 + cw + 2} ${c} 50 ${c} C ${50 - cw - 2} ${c} ${50 - jx + 1.2} ${jy + 4} ${50 - jx} ${jy} C ${50 - w * 0.92} ${jy - 9} ${50 - w} ${m + 6} ${50 - w} ${m - 2} C ${50 - w} ${t + 8} ${50 - w * 0.78} ${t} 50 ${t} Z`;
}

/** Skull cap shape (used by the scrum cap accessory). */
function capPath({ t, w }: HeadGeo, to: number, lift = 2, sideDrop = 0) {
  return `M ${50 - w - 0.8} ${to + sideDrop} C ${50 - w - 1.5} ${t + 6} ${50 - w * 0.7} ${t - lift} 50 ${t - lift} C ${50 + w * 0.7} ${t - lift} ${50 + w + 1.5} ${t + 6} ${50 + w + 0.8} ${to + sideDrop} C ${50 + w * 0.6} ${to - 6} ${50 - w * 0.6} ${to - 6} ${50 - w - 0.8} ${to + sideDrop} Z`;
}

/** The neckline of the shirt from the left shoulder point to the right one. */
function neckline(style: CollarStyle) {
  switch (style) {
    case 'v':
      return 'L 50 96.5 L 62 84';
    case 'polo':
      return 'L 50 92 L 61 84';
    default:
      return 'Q 50 94 62 84';
  }
}

function Mouth({ expression, skinShade, skinLine, cx = 50, y, full = 1, corner = 0 }: { expression: Expression; skinShade: string; skinLine: string; cx?: number; y: number; full?: number; corner?: number }) {
  const lip = '#3a1418';
  // Closed mouths get Flow-style lips: a dark parting line, a shaded upper lip and a lit lower lip.
  // full: lip thickness; corner: mouth corners down (+) or up (-)
  const lips = (curve: number, wide = 6.4) => (
    <g>
      <path d={`M ${cx - wide} ${y + corner} Q ${cx - 2} ${y - 2.2 * full} ${cx} ${y - 1.2 * full} Q ${cx + 2} ${y - 2.2 * full} ${cx + wide} ${y + corner} Q ${cx} ${y + 0.6 + curve} ${cx - wide} ${y + corner} Z`} fill={skinLine} opacity="0.55" />
      <path d={`M ${cx - wide + 0.8} ${y + 0.4 + corner * 0.6} Q ${cx} ${y + (4.2 * full) + curve} ${cx + wide - 0.8} ${y + 0.4 + corner * 0.6} Z`} fill={skinShade} />
      <path d={`M ${cx - wide} ${y + corner} Q ${cx} ${y + 1.2 + curve - corner * 0.4} ${cx + wide} ${y + corner}`} stroke={INK} strokeWidth="1.2" fill="none" strokeLinecap="round" />
      <path d={`M ${cx - 2.6} ${y + 6.2} Q ${cx} ${y + 7} ${cx + 2.6} ${y + 6.2}`} stroke={skinLine} strokeWidth="0.8" fill="none" strokeLinecap="round" opacity="0.7" />
    </g>
  );
  switch (expression) {
    case 'grin':
      return (
        <g>
          <path d={`M ${cx - 9} ${y - 1} Q ${cx} ${y + 9} ${cx + 9} ${y - 1} Q ${cx} ${y + 1.4} ${cx - 9} ${y - 1} Z`} fill="#3b0d0d" stroke={lip} strokeWidth="1" strokeLinejoin="round" />
          <path d={`M ${cx - 8} ${y - 0.3} Q ${cx} ${y + 2.6} ${cx + 8} ${y - 0.3} L ${cx + 7} ${y + 1.6} Q ${cx} ${y + 4} ${cx - 7} ${y + 1.6} Z`} fill="#fff" />
          <path d={`M ${cx - 4} ${y + 5.2} Q ${cx} ${y + 6.6} ${cx + 4} ${y + 5.2}`} stroke="#c0474a" strokeWidth="1.4" fill="none" strokeLinecap="round" />
        </g>
      );
    case 'smirk':
      return (
        <g>
          {lips(0.8)}
          <path d={`M ${cx + 4.6} ${y - 0.2} q 1.6 -0.6 2.4 -2`} stroke={INK} strokeWidth="1" fill="none" strokeLinecap="round" />
        </g>
      );
    case 'determined':
      return lips(-0.6, 6);
    case 'roar':
      return (
        <g>
          <path d={`M ${cx - 8} ${y - 1} Q ${cx} ${y - 4} ${cx + 8} ${y - 1} Q ${cx + 7} ${y + 11} ${cx} ${y + 11} Q ${cx - 7} ${y + 11} ${cx - 8} ${y - 1} Z`} fill="#3b0d0d" stroke={lip} strokeWidth="1" strokeLinejoin="round" />
          <path d={`M ${cx - 6.5} ${y - 1.4} Q ${cx} ${y - 3.4} ${cx + 6.5} ${y - 1.4} L ${cx + 6} ${y + 1} Q ${cx} ${y - 0.6} ${cx - 6} ${y + 1} Z`} fill="#fff" />
          <ellipse cx={cx} cy={y + 7.5} rx="4.2" ry="2.3" fill="#c0474a" />
        </g>
      );
    case 'cool':
      return lips(1.6);
    case 'focused':
      return lips(-0.2, 5.8);
    case 'tongue':
      return (
        <g>
          <path d={`M ${cx - 8} ${y - 1} Q ${cx} ${y + 8} ${cx + 8} ${y - 1} Q ${cx} ${y + 1} ${cx - 8} ${y - 1} Z`} fill="#3b0d0d" stroke={lip} strokeWidth="1" />
          <path d={`M ${cx - 3} ${y + 2} Q ${cx + 1} ${y + 11} ${cx + 5} ${y + 2} Z`} fill="#e0566a" />
          <path d={`M ${cx - 7} ${y - 0.5} Q ${cx} ${y + 2} ${cx + 7} ${y - 0.5}`} fill="#fff" stroke="none" />
        </g>
      );
    default:
      return lips(0.6);
  }
}

/** Shirt pattern, drawn inside the shirt's clip and under the sleeves. */
function KitPattern({ kit }: { kit: KitDesign }) {
  const c = kit.patternColor;
  switch (kit.pattern) {
    case 'stripes': {
      const w = 100 / (kit.bands * 2 + 1);
      return (
        <g fill={c}>
          {Array.from({ length: kit.bands }).map((_, i) => (
            <rect key={i} x={w * (2 * i + 1)} y="80" width={w} height="32" />
          ))}
        </g>
      );
    }
    case 'hoops':
      return (
        <g fill={c}>
          {[0, 1, 2].map((i) => (
            <rect key={i} x="0" y={88 + i * 8} width="100" height="4" />
          ))}
        </g>
      );
    case 'halves':
      return <rect x="50" y="80" width="50" height="32" fill={c} />;
    case 'sash':
      return <path d="M 18 82 L 28 82 L 88 112 L 78 112 Z" fill={c} />;
    case 'pinstripes':
      return (
        <g stroke={c} strokeWidth="0.45" opacity="0.75">
          {Array.from({ length: 30 }).map((_, i) => (
            <path key={i} d={`M ${2 + i * 3.4} 80 L ${2 + i * 3.4} 112`} />
          ))}
        </g>
      );
    case 'shadow':
      return (
        <g fill={c} opacity="0.12">
          {Array.from({ length: 16 }).map((_, i) => (
            <path key={i} d={`M ${-20 + i * 8} 112 L ${-12 + i * 8} 112 L ${18 + i * 8} 80 L ${10 + i * 8} 80 Z`} />
          ))}
        </g>
      );
    case 'chestband':
      return <rect x="0" y="93" width="100" height="5" fill={c} />;
    case 'yoke':
      return <path d="M 0 80 L 100 80 L 100 92 Q 50 88 0 92 Z" fill={c} />;
    default:
      return null;
  }
}

/** Our own club badge (never a real crest) and a generic maker's mark, on the chest. */
function KitBadges({ kit }: { kit: KitDesign }) {
  const bx = 60.8;
  const by = 94.2;
  const shape =
    kit.badge.shape === 'round'
      ? <circle cx={bx} cy={by + 2.4} r="2.6" />
      : kit.badge.shape === 'crest'
        ? <path d={`M ${bx - 2.6} ${by} L ${bx + 2.6} ${by} L ${bx + 2.6} ${by + 3} Q ${bx + 2.6} ${by + 5.2} ${bx} ${by + 6} Q ${bx - 2.6} ${by + 5.2} ${bx - 2.6} ${by + 3} Z`} />
        : <path d={`M ${bx - 2.5} ${by + 0.4} Q ${bx} ${by - 0.6} ${bx + 2.5} ${by + 0.4} L ${bx + 2.3} ${by + 3.4} Q ${bx + 1.6} ${by + 5.4} ${bx} ${by + 6} Q ${bx - 1.6} ${by + 5.4} ${bx - 2.3} ${by + 3.4} Z`} />;
  const mx = 39.2;
  const my = 95.6;
  const m = kit.maker;
  const mark =
    m.mark === 'chevron' ? <path d={`M ${mx - 1.6} ${my - 0.6} L ${mx} ${my + 0.8} L ${mx + 1.6} ${my - 0.6}`} fill="none" stroke={m.color} strokeWidth="0.75" strokeLinecap="round" strokeLinejoin="round" />
    : m.mark === 'bars' ? <path d={`M ${mx - 1.4} ${my + 0.9} L ${mx - 0.4} ${my - 0.9} M ${mx + 0.4} ${my + 0.9} L ${mx + 1.4} ${my - 0.9}`} stroke={m.color} strokeWidth="0.7" strokeLinecap="round" />
    : m.mark === 'diamond' ? <path d={`M ${mx} ${my - 1.2} L ${mx + 1.2} ${my} L ${mx} ${my + 1.2} L ${mx - 1.2} ${my} Z`} fill={m.color} />
    : <circle cx={mx} cy={my} r="0.9" fill={m.color} />;
  return (
    <g>
      <g fill={kit.badge.fill} stroke={INK} strokeWidth="0.45">{shape}</g>
      <rect x={bx - 2.4} y={by + 2.1} width="4.8" height="1.1" fill={kit.badge.band} />
      {mark}
    </g>
  );
}

function PlayerCaricatureImpl({ traits, kitPrimaryColor: plainBody, kitSecondaryColor, kitSleeveColor, kitCollarColor, collarStyle: plainCollar, kit, seed, size = 120, className }: CaricatureProps) {
  const kitPrimaryColor = kit?.body ?? plainBody;
  const sleeve = kit?.sleeve ?? kitSleeveColor ?? kitSecondaryColor;
  const collar = kit?.collar ?? kitCollarColor ?? kitSecondaryColor;
  const collarStyle = kit?.collarStyle ?? plainCollar;
  const h = hash(seed);
  const uid = `pc${h.toString(36)}`;
  const skin0 = SKIN[traits.skinTone];
  const hair0 = HAIR[traits.hairColor];
  // Every player gets his own fixed face structure, seeded by the player (not the card), so two players
  // with the same description still look like different people, and one player looks the same every season.
  const faceSeed = hash(seed.replace(/_\d{4}$/, ''));
  const fr = rng(faceSeed ^ 0x2f6b);
  const vv = (a: number, b: number) => a + (b - a) * fr();
  const pick = <T,>(list: readonly T[]) => list[Math.floor(fr() * list.length) % list.length];
  const fair0 = traits.skinTone === 'pale' || traits.skinTone === 'light' || traits.skinTone === 'freckled';
  const jawStyle = traits.jaw ?? pick(Object.keys(JAW_STYLES) as JawStyle[]);
  const eyeStyle = traits.eyes ?? pick(['standard', 'standard', 'almond', 'round', 'hooded', 'deepset', 'narrow', 'wide', 'heavy', 'droopy'] as EyeStyle[]);
  const browStyle = traits.brows ?? pick(Object.keys(BROW_STYLES) as BrowStyle[]);
  const noseStyle = traits.nose ?? pick(['standard', 'standard', 'button', 'long', 'bulbous', 'hooked', 'broad', 'flat', 'pointed', 'crooked'] as NoseStyle[]);
  const mouthStyle = traits.mouth ?? pick(Object.keys(MOUTH_STYLES) as MouthStyle[]);
  const cheekStyle = traits.cheeks ?? pick(CHEEK_STYLES);
  const eyeColor: EyeColor =
    traits.eyeColor ??
    (fair0 && (traits.hairColor === 'blonde' || traits.hairColor === 'ginger' || traits.hairColor === 'bleached' || fr() < 0.35)
      ? pick(['blue', 'blue', 'grey', 'green', 'hazel'] as EyeColor[])
      : pick(['brown', 'darkbrown', 'darkbrown', 'hazel'] as EyeColor[]));
  const JAW = JAW_STYLES[jawStyle];
  const EYE = EYE_STYLES[eyeStyle];
  const BROW = BROW_STYLES[browStyle];
  const NOSE = NOSE_STYLES[noseStyle];
  const MOUTH = MOUTH_STYLES[mouthStyle];
  // each part also gets a little per-player jitter on top of its style
  const wS = vv(0.86, 1.1) * (cheekStyle === 'full' ? 1.05 : 1);
  const lenD = vv(-4, 5);
  const jawS = JAW.jaw * vv(0.93, 1.07);
  const chinS = JAW.chin * vv(0.9, 1.1);
  const topD = vv(-1.5, 1.5);
  const eyeLift = vv(-1.2, 1.2);
  const eyeDx = vv(8.3, 11.6);
  const eyeS = vv(0.9, 1.16) * (EYE.scale ?? 1);
  const eyeTilt = EYE.tilt + vv(-3, 3);
  const browGap = vv(7.4, 9.8);
  const browThick = BROW.thick * vv(0.88, 1.12);
  const browArch = BROW.arch * vv(0.8, 1.2);
  const browSlant = BROW.slant + vv(-0.4, 0.4);
  const browLen = BROW.len * vv(0.94, 1.06);
  const noseLen = NOSE.len + vv(-0.8, 0.8);
  const noseW = NOSE.w * vv(0.94, 1.06);
  const mouthW = MOUTH.w * vv(0.94, 1.08);
  const mouthDrop = vv(-1, 1.5);
  const earS = vv(0.8, 1.35);
  const earY = vv(-1, 2);
  const lineO = vv(0.3, 0.8);
  // small per-player shifts in skin warmth/depth and hair shade, as real people vary within a tone
  const warm = vv(-1, 1);
  const deep = vv(-1, 1);
  const tint = (c: string) => mix(mix(c, warm > 0 ? '#e8875f' : '#f2d6b8', Math.abs(warm) * 0.1), deep > 0 ? '#3a2016' : '#ffffff', Math.abs(deep) * 0.07);
  const skin = { base: tint(skin0.base), shade: tint(skin0.shade), blush: skin0.blush, line: skin0.line };
  const hairShift = vv(-1, 1);
  const hshift = (c: string) => mix(c, hairShift > 0 ? '#000000' : '#ffffff', Math.abs(hairShift) * 0.12);
  const hair = { base: hshift(hair0.base), hi: hshift(hair0.hi), line: hair0.line };
  // a warm highlight tone (a white overlay turns grey on darker skin)
  const deepSkin = traits.skinTone === 'brown' || traits.skinTone === 'dark' || traits.skinTone === 'deep';
  const glow = mix(skin.base, '#ffe6cc', deepSkin ? 0.16 : 0.45);
  // Flow-like proportions: a slightly narrower, longer face than the base head shapes.
  const g0 = HEAD[traits.headShape];
  const g: HeadGeo = { ...g0, w: g0.w * 0.94 * wS, t: g0.t - 1 + topD, c: g0.c + 3.5 + lenD, m: g0.m + 1 + lenD * 0.25, j: g0.j * jawS, k: chinS };
  const eyeY = g.m + 2 + eyeLift;
  const browY = eyeY - browGap;
  const mouthY = Math.min(g.c - 8.5, eyeY + noseLen + 9.5 + mouthDrop);
  // Calmer faces, as in the Flow portraits: no open roars or tongues.
  const ex: Expression = traits.expression === 'roar' ? 'determined' : traits.expression === 'tongue' ? 'smirk' : traits.expression;
  const angry = ex === 'determined' || ex === 'focused';
  const lidded = ex === 'cool' || ex === 'smirk';
  const HAIR_FALLBACK: Partial<Record<string, typeof traits.hairStyle>> = { braids: 'cornrows', flattop: 'buzz', shavedline: 'buzz', hightop: 'short', bowl: 'fringe' };
  const FACIAL_FALLBACK: Partial<Record<string, typeof traits.facialHair>> = { chinstrap: 'beard', soulpatch: 'goatee' };
  const hs = HAIR_FALLBACK[traits.hairStyle] ?? traits.hairStyle;
  const fh = FACIAL_FALLBACK[traits.facialHair] ?? traits.facialHair;
  const iris = EYE_COLORS[eyeColor];
  const neck = collarStyle ?? (['crew', 'v', 'polo'] as const)[(h >> 9) % 3];
  // Organic hair and facial hair (see ./portrait): shapes vary per player, shaded in the brand style.
  const dark = traits.hairColor === 'black' || traits.hairColor === 'darkbrown';
  const tone: HairTone = { base: hair.base, hi: hair.hi, sh: mix(hair.base, '#000000', dark ? 0.35 : 0.24), flow: dark ? hair.hi : mix(hair.base, '#000000', 0.42) };
  const { back: hairBack, front: hairFront } = hairLayers({ g, tone, style: hs, seed: faceSeed, uid, ink: INK, frost: FROST, skinShade: skin.shade });
  const facial = facialHair({ g, mouthY, tone, ink: INK, seed: faceSeed, uid, style: fh });

  const acc = traits.accessory;
  const browColor = traits.hairColor === 'bleached' || traits.hairColor === 'blonde' || traits.hairColor === 'darkblonde' ? '#8a6a30' : traits.hairColor === 'grey' ? '#6b6b6b' : hair.base;
  const shirt = `M 6 110 C 8 94 20 87 38 84 ${neckline(neck)} C 80 87 92 94 94 110 Z`;
  const neckEdge = `M 38 84 ${neckline(neck)}`;

  return (
    <svg viewBox="0 0 100 110" width={size} height={size * 1.1} className={className} aria-hidden="true">
      <defs>
        <pattern id={`${uid}-stubble`} width="2.2" height="2.2" patternUnits="userSpaceOnUse">
          <circle cx="1" cy="1" r="0.45" fill={hair.base} opacity="0.7" />
        </pattern>
        <radialGradient id={`${uid}-face`} cx="38%" cy="34%" r="72%">
          <stop offset="0%" stopColor={skin.base} />
          <stop offset="70%" stopColor={skin.base} />
          <stop offset="70%" stopColor={skin.shade} />
          <stop offset="100%" stopColor={skin.shade} />
        </radialGradient>
        <linearGradient id={`${uid}-hair`} x1="0" x2="0.3" y1="0" y2="1">
          <stop offset="0%" stopColor={hair.hi} />
          <stop offset="20%" stopColor={hair.hi} />
          <stop offset="20%" stopColor={hair.base} />
          <stop offset="100%" stopColor={hair.base} />
        </linearGradient>
        <linearGradient id={`${uid}-kitshade`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#000" stopOpacity="0" />
          <stop offset="58%" stopColor="#000" stopOpacity="0" />
          <stop offset="58%" stopColor="#000" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#000" stopOpacity="0.16" />
        </linearGradient>
        <clipPath id={`${uid}-shirt`}>
          <path d={shirt} />
        </clipPath>
      </defs>

      {/* hair that falls behind the head goes underneath everything, so the neck and shoulders sit in front of it */}
      <g transform={`translate(50 87) scale(1.14) translate(-50 -84)`}>{hairBack}</g>

      <g transform="translate(0 4)">
      {/* neck first, so the shirt's neckline frames it */}
      <path d="M 39.5 70 L 39.5 79 Q 39 83 33 85 L 33 102 L 67 102 L 67 85 Q 61 83 60.5 79 L 60.5 70 Z" fill={skin.base} stroke={INK} strokeWidth="1.3" />
      {/* the jaw's shadow falling on the neck */}
      <path d="M 39.5 72 Q 50 86 60.5 72 L 60.5 81 Q 50 89 39.5 81 Z" fill={skin.shade} />
      {/* neck muscles */}
      <path d="M 43 79 Q 45 84 47.5 88 M 57 79 Q 55 84 52.5 88" stroke={skin.line} strokeWidth="0.8" fill="none" strokeLinecap="round" opacity="0.7" />

      {/* shirt, with the neck opening cut into it */}
      <path d={shirt} fill={kitPrimaryColor} />
      <g clipPath={`url(#${uid}-shirt)`}>
        {kit && <KitPattern kit={kit} />}
        {/* raglan sleeves in the sleeve colour */}
        <path d="M 4 110 C 6 96 15 89 31 85.4 C 27 93 23 101 22 112 Z" fill={sleeve} />
        <path d="M 96 110 C 94 96 85 89 69 85.4 C 73 93 77 101 78 112 Z" fill={sleeve} />
        <path d="M 31 85.4 C 27 93 23 101 22 112 M 69 85.4 C 73 93 77 101 78 112" stroke="rgba(0,0,0,.22)" strokeWidth="0.7" fill="none" />
        {kit?.piping && <path d="M 31.6 85.4 C 27.6 93 23.6 101 22.6 112 M 68.4 85.4 C 72.4 93 76.4 101 77.4 112" stroke={kit.trim} strokeWidth="1.1" fill="none" />}
        {/* soft folds */}
        <path d="M 38 100 Q 42 104 40 110 M 62 100 Q 58 104 60 110" stroke="rgba(0,0,0,.12)" strokeWidth="1.2" fill="none" />
        {/* shadow cast by the head */}
        <ellipse cx="50" cy="86" rx="15" ry="4" fill="rgba(0,0,0,.18)" />
        <rect x="0" y="80" width="100" height="30" fill={`url(#${uid}-kitshade)`} />
      </g>
      {/* collar: trim that follows the neckline, part of the shirt */}
      {neck === 'polo' ? (
        <g>
          <path d="M 50 92 L 50 104" stroke="rgba(0,0,0,.25)" strokeWidth="0.8" />
          <circle cx="50" cy="96" r="0.9" fill={collar} stroke="rgba(0,0,0,.35)" strokeWidth="0.3" />
          <circle cx="50" cy="100.5" r="0.9" fill={collar} stroke="rgba(0,0,0,.35)" strokeWidth="0.3" />
          {/* folded collar points lying on the shirt */}
          <path d="M 36.5 83.2 Q 40 82.5 41.5 84.2 L 50 92.2 L 45.5 95.5 Q 40 91 36.5 83.2 Z" fill={collar} stroke="rgba(0,0,0,.3)" strokeWidth="0.5" strokeLinejoin="round" />
          <path d="M 63.5 83.2 Q 60 82.5 58.5 84.2 L 50 92.2 L 54.5 95.5 Q 60 91 63.5 83.2 Z" fill={collar} stroke="rgba(0,0,0,.3)" strokeWidth="0.5" strokeLinejoin="round" />
        </g>
      ) : (
        <g>
          <path d={neckEdge} fill="none" stroke="rgba(0,0,0,.35)" strokeWidth="3.9" strokeLinejoin="round" strokeLinecap="round" />
          <path d={neckEdge} fill="none" stroke={collar} strokeWidth="2.9" strokeLinejoin="round" strokeLinecap="round" />
        </g>
      )}
      {kit && <KitBadges kit={kit} />}
      <path d={shirt} fill="none" stroke={INK} strokeWidth="1.1" strokeLinejoin="round" />
      {acc === 'captainband' && <rect x="12" y="98" width="11" height="5" rx="1" fill="#facc15" stroke="#000" strokeWidth="0.5" transform="rotate(-14 17 100)" />}
      {acc === 'snood' && <path d="M 39 74 L 39 88 Q 50 93 61 88 L 61 74 Q 50 78 39 74 Z" fill="#111" />}
      </g>

      <g transform={`translate(50 87) scale(1.14) translate(-50 -84)`}>
      {/* ears, with an inner fold */}
      {[-1, 1].map((sd) => (
        <g key={sd}>
          <ellipse cx={50 + sd * (g.w + 0.5)} cy={eyeY + 2.5 + earY} rx={4.2 * earS} ry={6.4 * earS} fill={sd > 0 ? skin.shade : skin.base} stroke={INK} strokeWidth="1.2" />
          <path d={`M ${50 + sd * (g.w + 2.2 * earS)} ${eyeY - 1.5 + earY} q ${sd * 1.8} 3.5 ${-sd * 0.2} ${7.5 * earS} M ${50 + sd * (g.w + 0.6)} ${eyeY + 1 + earY} q ${sd * 1.2} 1.5 0 3`} stroke={skin.line} strokeWidth="0.8" fill="none" strokeLinecap="round" />
        </g>
      ))}
      {acc === 'earring' && <circle cx={50 + g.w + 1} cy={eyeY + 8.5} r="1.6" fill="#f8fafc" stroke="#facc15" strokeWidth="0.6" />}

      {/* head: flat skin, then cel shading clipped to it (a shadow side, a lit forehead and cheek) */}
      <clipPath id={`${uid}-head`}>
        <path d={headPath(g)} />
      </clipPath>
      <path d={headPath(g)} fill={skin.base} />
      <g clipPath={`url(#${uid}-head)`}>
        <path d={`M ${50 + g.w * 0.42} ${g.t - 2} C ${50 + g.w * 0.62} ${g.m - 6} ${50 + g.w * 0.5} ${g.c - 14} ${50 + g.j * 0.35} ${g.c + 2} L ${50 + g.w + 4} ${g.c + 4} L ${50 + g.w + 4} ${g.t - 2} Z`} fill={skin.shade} />
        <path d={`M ${50 - g.j - 3} ${g.c - 7} Q 50 ${g.c - 1} ${50 + g.j + 3} ${g.c - 7} L ${50 + g.j + 3} ${g.c + 4} L ${50 - g.j - 3} ${g.c + 4} Z`} fill={skin.shade} opacity="0.55" />
        <ellipse cx={50 - g.w * 0.38} cy={g.t + 9} rx={g.w * 0.42} ry="5" fill={glow} opacity="0.55" />
        <ellipse cx={50 - g.w * 0.5} cy={eyeY + 7} rx="4.5" ry="3" fill={glow} opacity="0.45" />
        <ellipse cx={49} cy={g.c - 3.2} rx="3" ry="1.5" fill={glow} opacity="0.5" />
      </g>
      <path d={headPath(g)} fill="none" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
      {/* faint blush */}
      <ellipse cx={50 - g.w * 0.58} cy={mouthY - 5} rx="3.6" ry="2" fill={skin.blush} opacity="0.2" />
      <ellipse cx={50 + g.w * 0.58} cy={mouthY - 5} rx="3.6" ry="2" fill={skin.blush} opacity="0.2" />
      {/* cheekbone and smile lines */}
      {cheekStyle === 'high' &&
        [-1, 1].map((sd) => (
          <g key={`ck${sd}`}>
            <ellipse cx={50 + sd * g.w * 0.6} cy={eyeY + 4.5} rx="3.6" ry="1.6" fill={glow} opacity="0.5" />
            <path d={`M ${50 + sd * g.w * 0.76} ${eyeY + 3} q ${-sd * 2.8} 3 ${-sd * 3.4} 6.5`} stroke={skin.line} strokeWidth="0.85" fill="none" strokeLinecap="round" opacity="0.85" />
          </g>
        ))}
      {cheekStyle === 'hollow' &&
        [-1, 1].map((sd) => (
          <ellipse key={`ck${sd}`} cx={50 + sd * g.w * 0.62} cy={eyeY + 10} rx="2.8" ry="5" fill={skin.shade} opacity="0.6" transform={`rotate(${sd * -12} ${50 + sd * g.w * 0.62} ${eyeY + 10})`} />
        ))}
      {cheekStyle !== 'flat' && cheekStyle !== 'full' && (
        <path d={`M ${50 + g.w * 0.72} ${eyeY + 5} q -2.5 4 -3 8`} stroke={skin.line} strokeWidth="0.8" fill="none" strokeLinecap="round" opacity="0.7" />
      )}
      {cheekStyle === 'full' && [-1, 1].map((sd) => <ellipse key={`ck${sd}`} cx={50 + sd * g.w * 0.55} cy={mouthY - 4} rx="4.6" ry="3" fill={skin.blush} opacity="0.22" />)}
      {JAW.line && (
        <path d={`M ${50 + g.j * 0.82 + 1.5} ${g.c - 8} Q ${50 + g.j * 0.5} ${g.c - 1.5} ${50 + 3} ${g.c - 0.6}`} stroke={skin.line} strokeWidth="0.9" fill="none" strokeLinecap="round" opacity="0.75" />
      )}
      {[-1, 1].map((sd) => (
        <path key={sd} d={`M ${50 + sd * 5.2} ${eyeY + noseLen + 3} q ${sd * 2.4} 3 ${sd * 2.2} ${mouthY - eyeY - noseLen - 1}`} stroke={skin.line} strokeWidth="0.75" fill="none" strokeLinecap="round" opacity={lineO} />
      ))}

      {facial}

      {/* eyes: a crease, a heavy upper lid with a flick, a soft lower lid */}
      {[-1, 1].map((sd) => {
        const cx = 50 + sd * eyeDx;
        const top = (lidded ? 2.3 : angry ? 3.1 : 3.8) * EYE.top;
        const bot = 3.4 * EYE.bot;
        const look = ex === 'smirk' ? 1 : ex === 'cool' ? -0.6 : 0;
        return (
          <g key={sd} transform={`translate(${cx} ${eyeY}) rotate(${sd * eyeTilt}) scale(${eyeS * EYE.w} ${eyeS}) translate(${-cx} ${-eyeY})`}>
            {EYE.shadow && <ellipse cx={cx + sd * 0.5} cy={eyeY - 3.2} rx="6.4" ry="2.6" fill={skin.shade} opacity="0.8" />}
            {/* crease over the outer half only, so it never closes into a ring (which reads as glasses at card size) */}
            <path d={`M ${cx - sd * 0.5} ${eyeY - top * 1.3 - 2.4} Q ${cx + sd * 3.4} ${eyeY - top * 1.3 - 2.6} ${cx + sd * 5.4} ${eyeY - 2.2}`} stroke={skin.line} strokeWidth="0.6" fill="none" opacity="0.55" />
            <clipPath id={`${uid}-eye${sd}`}>
              <path d={`M ${cx - 5.6} ${eyeY} Q ${cx} ${eyeY - top * 1.3} ${cx + 5.6} ${eyeY} Q ${cx} ${eyeY + bot} ${cx - 5.6} ${eyeY} Z`} />
            </clipPath>
            <path d={`M ${cx - 5.6} ${eyeY} Q ${cx} ${eyeY - top * 1.3} ${cx + 5.6} ${eyeY} Q ${cx} ${eyeY + bot} ${cx - 5.6} ${eyeY} Z`} fill="#fbf7f0" />
            {/* the iris sits up under the lid, as in the Flow portraits */}
            <g clipPath={`url(#${uid}-eye${sd})`}>
              <circle cx={cx + look} cy={eyeY - 0.1} r="2.7" fill={iris} stroke="#0d0705" strokeWidth="0.45" />
              <circle cx={cx + look} cy={eyeY - 0.1} r="1.35" fill="#0d0705" />
              <circle cx={cx + look + 0.9} cy={eyeY - 0.9} r="0.6" fill="#fff" />
              <path d={`M ${cx - 6} ${eyeY - 3} Q ${cx} ${eyeY - top * 1.3 + 1.2} ${cx + 6} ${eyeY - 3} L ${cx + 6} ${eyeY - 6} L ${cx - 6} ${eyeY - 6} Z`} fill="#000" opacity="0.14" />
            </g>
            {lidded && <path d={`M ${cx - 5.8} ${eyeY - 0.3} Q ${cx} ${eyeY - 3.8} ${cx + 5.8} ${eyeY - 0.3} Q ${cx} ${eyeY - 1.3} ${cx - 5.8} ${eyeY - 0.3} Z`} fill={sd > 0 ? skin.shade : skin.base} />}
            {/* upper lid: starts short of the inner corner (so the two lids never meet over the nose) and thickens outwards */}
            <path d={`M ${cx - sd * 3.6} ${eyeY - top * 0.95} Q ${cx + sd * 1} ${eyeY - top * 1.42} ${cx + sd * 5.9} ${eyeY + 0.2} l ${sd * 1.2} -0.9`} stroke={INK} strokeWidth={EYE.lid} fill="none" strokeLinecap="round" strokeLinejoin="round" />
            {EYE.fold && <path d={`M ${cx - 6.2} ${eyeY - top * 0.6} Q ${cx} ${eyeY - top * 1.9 - 1} ${cx + 6.4} ${eyeY - top * 0.4} Q ${cx} ${eyeY - top * 1.25} ${cx - 6.2} ${eyeY - top * 0.6} Z`} fill={sd > 0 ? skin.shade : skin.base} stroke={skin.line} strokeWidth="0.5" />}
            <path d={`M ${cx - sd * 5.7} ${eyeY + 0.2} Q ${cx - sd * 4.9} ${eyeY - top * 0.8} ${cx - sd * 3.6} ${eyeY - top * 0.95}`} stroke={INK} strokeWidth="0.8" fill="none" strokeLinecap="round" />
            <path d={`M ${cx - sd * 0.5} ${eyeY + 3.3} Q ${cx + sd * 2.6} ${eyeY + 3.2} ${cx + sd * 4.4} ${eyeY + 1.6}`} stroke={skin.line} strokeWidth="0.6" fill="none" strokeLinecap="round" opacity="0.6" />
          </g>
        );
      })}

      {/* brows: solid, tapered, sitting close over the eyes */}
      {[-1, 1].map((sd) => {
        const inner = 50 + sd * (eyeDx - 4.8);
        const outer = 50 + sd * (eyeDx + browLen);
        const innerY = browY + 1.6 + browSlant + (angry ? 2 : ex === 'smirk' && sd === 1 ? -1.6 : 0);
        const outerY = browY - (angry ? 0.6 : 0.2);
        const midX = (inner + outer) / 2;
        const midY = Math.min(innerY, outerY) - browArch;
        const t = browThick + 0.6;
        return (
          <g key={sd}>
            <path
              d={`M ${inner} ${innerY + t * 0.5} Q ${midX} ${midY + t * 0.5} ${outer} ${outerY + 0.4} Q ${midX} ${midY - t * 0.55} ${inner} ${innerY - t * 0.5} Z`}
              fill={browColor}
              stroke={INK}
              strokeWidth="0.5"
              strokeLinejoin="round"
            />
            {BROW.hairs &&
              [0.15, 0.35, 0.55, 0.75].map((f) => {
                const x = inner + (outer - inner) * f;
                const y = innerY + (outerY - innerY) * f - browArch * Math.sin(Math.PI * f) * 0.8;
                return <path key={f} d={`M ${x} ${y + t * 0.4} l ${sd * 1.4} ${-t * 0.9}`} stroke={INK} strokeWidth="0.45" strokeLinecap="round" opacity="0.7" />;
              })}
          </g>
        );
      })}

      {/* nose: a shaded bridge, nostril wings and an underside */}
      {(() => {
        const ny = eyeY + noseLen + 3;
        const kind = NOSE.kind;
        return (
          <g transform={kind === 'crook' ? `translate(${eyeY * 0.1} 0) skewX(-5)` : undefined}>
            <path d={`M 52 ${eyeY + 1} Q ${50 + 4.2 * noseW} ${ny - 6} ${50 + 5.4 * noseW} ${ny - 1.2} L 51 ${ny - 1} Z`} fill={skin.shade} />
            <path d={`M 51.4 ${eyeY + 1.5} Q ${50 + 3.4 * noseW} ${ny - 6} ${50 + 4.4 * noseW} ${ny - 2.4}`} stroke={skin.line} strokeWidth="0.85" fill="none" strokeLinecap="round" />
            <path d={`M ${50 - 4.4 * noseW} ${ny - 3} q -2.2 3.2 1.4 4 M ${50 + 4.4 * noseW} ${ny - 3} q 2.2 3.2 -1.4 4`} stroke={INK} strokeWidth="1.1" fill="none" strokeLinecap="round" />
            {kind === 'point' ? (
              <path d={`M ${50 - 2 * noseW} ${ny + 0.4} L 50 ${ny + 2.4} L ${50 + 2 * noseW} ${ny + 0.4}`} stroke={INK} strokeWidth="1" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            ) : (
              <path d={`M ${50 - 2.2 * noseW} ${ny + 1.2} q ${2.2 * noseW} 1.2 ${4.4 * noseW} 0`} stroke={INK} strokeWidth="1" fill="none" strokeLinecap="round" />
            )}
            {kind === 'bulb' && <path d={`M ${50 - 3 * noseW} ${ny - 0.6} a ${3 * noseW} ${2.8} 0 1 1 ${6 * noseW} 0`} stroke={skin.line} strokeWidth="0.9" fill="none" strokeLinecap="round" />}
            {kind === 'hook' && <path d={`M 51.4 ${eyeY + 3} q 2.6 ${noseLen * 0.3} 1.4 ${noseLen * 0.6}`} stroke={INK} strokeWidth="0.9" fill="none" strokeLinecap="round" />}
            {kind === 'flare' && <path d={`M ${50 - 5.2 * noseW} ${ny - 1.8} q -1.4 2 0.6 2.8 M ${50 + 5.2 * noseW} ${ny - 1.8} q 1.4 2 -0.6 2.8`} stroke={INK} strokeWidth="1" fill="none" strokeLinecap="round" />}
            <path d={`M ${50 - 2.8 * noseW} ${ny - 0.2} q 0.8 0.6 1.6 0.4 M ${50 + 2.8 * noseW} ${ny - 0.2} q -0.8 0.6 -1.6 0.4`} stroke={skin.line} strokeWidth="0.9" fill="none" strokeLinecap="round" />
            <ellipse cx="49.6" cy={ny - 3} rx="1.5" ry="1" fill={glow} opacity="0.8" />
          </g>
        );
      })()}

      <g transform={`translate(50 ${mouthY}) scale(${mouthW} 1) translate(-50 ${-mouthY})`}>
        <Mouth expression={ex} skinShade={skin.shade} skinLine={skin.line} y={mouthY} cx={50} full={MOUTH.full} corner={MOUTH.corner} />
      </g>

      {hairFront}

      {/* accessories over head */}
      {acc === 'headband' && <path d={`M ${50 - g.w - 1} ${g.t + 12} Q 50 ${g.t + 5} ${50 + g.w + 1} ${g.t + 12} L ${50 + g.w + 1} ${g.t + 17} Q 50 ${g.t + 10} ${50 - g.w - 1} ${g.t + 17} Z`} fill={kitSecondaryColor === '#ffffff' ? '#f8fafc' : kitSecondaryColor} stroke="rgba(0,0,0,.3)" strokeWidth="0.5" />}
      {acc === 'alice' && <path d={`M ${50 - g.w} ${g.t + 12} Q 50 ${g.t + 2} ${50 + g.w} ${g.t + 12}`} stroke="#111" strokeWidth="1.6" fill="none" strokeLinecap="round" />}
      {acc === 'scrumcap' && (
        <g>
          <path d={capPath(g, g.t + 20, 4, 10)} fill="#1f2937" stroke="#000" strokeWidth="0.8" />
          {[-0.5, 0, 0.5].map((k) => (
            <path key={k} d={`M ${50 + k * g.w * 1.4} ${g.t - 3} Q ${50 + k * g.w * 1.8} ${g.t + 10} ${50 + k * g.w * 2} ${g.t + 22}`} stroke="#4b5563" strokeWidth="1" fill="none" />
          ))}
          <path d={`M ${50 - g.w} ${g.t + 28} Q ${50 - g.j} ${g.c + 2} 50 ${g.c + 2} Q ${50 + g.j} ${g.c + 2} ${50 + g.w} ${g.t + 28}`} stroke="#1f2937" strokeWidth="1.6" fill="none" />
        </g>
      )}
      {acc === 'goggles' && (
        <g>
          <path d={`M ${50 - g.w - 1} ${eyeY - 1} L ${50 + g.w + 1} ${eyeY - 1}`} stroke="#111" strokeWidth="2.4" />
          {[-1, 1].map((s) => (
            <ellipse key={s} cx={50 + s * eyeDx} cy={eyeY} rx="6.4" ry="5" fill="#f59e0b" fillOpacity="0.45" stroke="#111" strokeWidth="2" />
          ))}
          <path d={`M 47 ${eyeY} L 53 ${eyeY}`} stroke="#111" strokeWidth="2" />
        </g>
      )}
      </g>
    </svg>
  );
}

export const PlayerCaricature = memo(PlayerCaricatureImpl);
export default PlayerCaricature;
