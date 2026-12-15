import type { ReactNode } from 'react';
import type { FacialHair } from '../../types/game';
import type { Geo, HairTone } from './hair';
import { between, lockSegs, pt, rng, smoothSegs, type P } from './organic';

// Organic facial hair: stubble as a shadow plus short strokes, moustaches as two tapered wings,
// beards with tufted edges that follow the jaw. Same flat shading and ink outline as the hair.

interface Ctx {
  g: Geo;
  mouthY: number;
  tone: HairTone;
  ink: string;
  seed: number;
  uid: string;
  style: FacialHair;
}

function shaded(id: string, d: string, tone: HairTone, ink: string, extra?: ReactNode) {
  return (
    <g key={id}>
      <clipPath id={id}>
        <path d={d} />
      </clipPath>
      <path d={d} fill={tone.sh} />
      <g clipPath={`url(#${id})`}>
        <path d={d} fill={tone.base} transform="translate(-0.8 -1.2)" />
        {extra}
      </g>
      <path d={d} fill="none" stroke={ink} strokeWidth="1.1" strokeLinejoin="round" />
    </g>
  );
}

export function facialHair(ctx: Ctx): ReactNode {
  const { g, mouthY: y, tone, ink, uid, style } = ctx;
  if (style === 'none') return null;
  const r = rng(ctx.seed ^ 0x9e3779b9);
  const id = (k: string) => `${uid}-fh${k}`;

  // Moustache: two tapered wings meeting under the nose, lower edge made of small locks.
  const tache = (droop: number) => {
    const wing = (s: number) => {
      const top: P = [50 + s * 0.8, y - 5.6];
      const tip: P = [50 + s * between(r, 9, 10.2), y - 0.2 + droop];
      const bottom: P[] = [tip, [50 + s * 6.4, y - 1.8], [50 + s * 3.2, y - 2.6], [50 + s * 0.4, y - 2.4]];
      const lower = lockSegs(bottom, r, { len: [0.5, 1.1], lean: 0.2, from: [50, y - 10], sharp: 0.6 });
      return `M ${pt(top)} Q ${pt([50 + s * 6, y - 7.2])} ${pt(tip)}${lower.d} Z`;
    };
    return [wing(-1), wing(1)];
  };

  switch (style) {
    case 'stubble': {
      const sj = g.j * 0.82 + 1.5;
      const region = `M ${pt([50 - g.w + 1.2, g.m + 2])} C ${pt([50 - g.w + 1, g.m + 14])} ${pt([50 - sj, g.c - 3])} ${pt([50, g.c + 0.6])} C ${pt([50 + sj, g.c - 3])} ${pt([50 + g.w - 1, g.m + 14])} ${pt([50 + g.w - 1.2, g.m + 2])} C ${pt([50 + g.w - 5, y - 3])} ${pt([50 + 5, y - 7])} ${pt([50, y - 6.2])} C ${pt([50 - 5, y - 7])} ${pt([50 - g.w + 5, y - 3])} ${pt([50 - g.w + 1.2, g.m + 2])} Z`;
      const strokes: ReactNode[] = [];
      // Flow-style stubble: a tinted shadow, then dense stipple that thickens round the mouth and chin.
      for (let i = 0; i < 170; i++) {
        const x = between(r, 50 - g.w, 50 + g.w);
        const yy = between(r, g.m + 1, g.c + 1);
        const nearMouth = Math.abs(x - 50) < 9 && yy > y - 7;
        if (!nearMouth && r() < 0.35) continue;
        strokes.push(<circle key={i} cx={x.toFixed(2)} cy={yy.toFixed(2)} r={nearMouth ? 0.3 : 0.24} fill={tone.sh} opacity="0.55" />);
      }
      return (
        <g>
          <clipPath id={id('s')}>
            <path d={region} />
          </clipPath>
          <path d={region} fill={tone.base} opacity="0.3" />
          <path d={`M ${pt([50 - 8.5, y - 3])} Q 50 ${y - 7.5} ${pt([50 + 8.5, y - 3])} L ${pt([50 + 7, y + 8])} Q 50 ${g.c + 1} ${pt([50 - 7, y + 8])} Z`} fill={tone.base} opacity="0.2" clipPath={`url(#${id('s')})`} />
          <g clipPath={`url(#${id('s')})`}>{strokes}</g>
        </g>
      );
    }
    case 'moustache':
      return <g>{tache(between(r, 0.5, 2)).map((d, i) => shaded(id(`m${i}`), d, tone, ink))}</g>;
    case 'goatee': {
      const bv: P[] = [];
      for (let i = 0; i <= 5; i++) bv.push([50 - 5.6 + (11.2 * i) / 5, g.c - 1 + Math.sin((Math.PI * i) / 5) * 2.4]);
      const bl = lockSegs(bv, r, { len: [1, 2], lean: 0, from: [50, y], dir: [0, 1], sharp: 0.6 });
      const chin = `M ${pt([50 - 6.4, y + 2])}${smoothSegs([[50 - 6.4, y + 2], [50 - 6.2, g.c - 4], bv[0]])}${bl.d}${smoothSegs([bv[bv.length - 1], [50 + 6.2, g.c - 4], [50 + 6.4, y + 2]])} Q 50 ${y + 4.6} ${pt([50 - 6.4, y + 2])} Z`;
      return (
        <g>
          {shaded(id('g'), chin, tone, ink, <path d={`M 50 ${y + 5} L 50 ${g.c}`} stroke={tone.flow} strokeWidth="0.55" opacity="0.7" />)}
          {tache(0.6).map((d, i) => shaded(id(`gm${i}`), d, tone, ink))}
        </g>
      );
    }
    case 'beard':
    case 'fullbeard': {
      // Follows the jaw the head is drawn with (see headPath): down the cheeks, round the jaw
      // corner and under the chin in a soft U, a little lower for a full beard. Tufted lower edge.
      const full = style === 'fullbeard';
      const jx = g.j * 0.82 + 1.5;
      const jy = g.c - 8;
      const rx = jx + (full ? 2.4 : 1.4);
      const ry = g.c - jy + (full ? 4.5 : 2.2);
      const L: P = [50 - g.w + 1.2, g.m + 7];
      const R: P = [50 + g.w - 1.2, g.m + 7];
      const bv: P[] = [];
      const n = full ? 10 : 8;
      for (let i = 0; i <= n; i++) {
        const th = Math.PI - (Math.PI * i) / n;
        bv.push([50 + rx * Math.cos(th), jy - 2 + ry * Math.sin(th)]);
      }
      const bl = lockSegs(bv, r, { len: full ? [1, 2] : [0.6, 1.3], lean: 0, from: [50, g.m - 4], sharp: 0.6 });
      const d =
        `M ${pt(L)}` +
        smoothSegs([L, [50 - g.w * 0.94, g.m + 11], bv[0]]) +
        bl.d +
        smoothSegs([bv[bv.length - 1], [50 + g.w * 0.94, g.m + 11], R]) +
        // inner edge: a cheek line down to the mouth, round under the lip, back up the other cheek
        smoothSegs([R, [50 + g.w - 3, g.m + 8.5], [50 + g.w * 0.62, g.m + 11], [50 + 8.6, y - 1.4], [50 + 6, y + 3.2], [50, y + 4.2], [50 - 6, y + 3.2], [50 - 8.6, y - 1.4], [50 - g.w * 0.62, g.m + 11], [50 - g.w + 3, g.m + 8.5], L]) +
        ' Z';
      // short tufts through the beard, pointing down and out, for the Flow portraits' texture
      const tufts: ReactNode[] = [];
      for (let i = 0; i < (full ? 26 : 18); i++) {
        const tt = between(r, 0.08, 0.92);
        const th = Math.PI - Math.PI * tt;
        const depth = between(r, 0.35, 0.92);
        const x = 50 + rx * depth * Math.cos(th);
        const yy = jy - 2 + ry * depth * Math.sin(th) - between(r, 0, 3);
        if (Math.abs(x - 50) < 7 && yy < y + 5) continue;
        tufts.push(<path key={i} d={`M ${pt([x, yy])} q ${((x - 50) * 0.05).toFixed(2)} 1 ${((x - 50) * 0.08).toFixed(2)} 2.2`} stroke={i % 3 ? tone.flow : tone.hi} strokeWidth="0.55" fill="none" strokeLinecap="round" opacity="0.8" />);
      }
      return (
        <g>
          {shaded(id('b'), d, tone, ink, tufts)}
          {tache(0.4).map((dd, i) => shaded(id(`bm${i}`), dd, tone, ink))}
        </g>
      );
    }
    default:
      return null;
  }
}
