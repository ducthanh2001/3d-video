// TIMEMONEY world (the 2.5D set). OWNED BY THE WORLD agent.
// Every level in tl.LEVELS is a solid wooden block: a lit TOP FACE (back edge .. front edge = feet line +FACE_FRONT) with
// boards receding to a vanishing point under the camera centre (so perspective swings during the pan), a dark FRONT FACE
// (wood grain, bevel highlight), and the RISER (the block's right-facing side) at each step drop when it is left of the VP.
// Backdrop + haze move at 0.4 of the camera (parallax). Top light cone + dust on the work area;
// a colder cone on Death after the pan. Colour: gold rim on the pile during GOLD_RIM only. Pure function of t.
import React from "react";
import { clamp, ease, hash } from "../../kit/core";
import {
  BG, B, DEATH, FACE_BACK, FACE_FRONT, FILM, GOLD, GOLD_RIM, LEVELS, MONTAGE, PICKS, PILE, PILE_SLOTS, PILE_START, SUPPLY,
  THROW_LAND, cam,
} from "./tl";
import { BAG_S, MoneyBag } from "./props";

const TAU = Math.PI * 2;
const f1 = (n: number) => n.toFixed(1);
const pts = (p: [number, number][]) => p.map(([x, y]) => `${f1(x)},${f1(y)}`).join(" ");

// ---------------------------------------------------------------- perspective
/** x convergence of a face's back edge toward the VP (0.8 = the back edge is 20% closer to the VP than the front edge) */
const Q = 0.8;
const DMIN = (FACE_BACK + FACE_FRONT) / (1 - Q); // 400: keeps every top face >= 80 px deep (feet lines always on the face)
type VP = { x: number; y: number };
/** the vanishing point: the world point under the screen centre (eye a little above it so top faces always show) */
const vpAt = (t: number): VP => { const c = cam(t); return { x: c.cx, y: c.cy - 175 }; };
const bx = (x: number, vp: VP) => vp.x + (x - vp.x) * Q;
type Face = { x0: number; x1: number; yf: number; yb: number; vy: number };
const faceOf = (i: number, vp: VP): Face => {
  const L = LEVELS[i], yf = L.y + FACE_FRONT, D = Math.max(yf - vp.y, DMIN);
  return { x0: L.x0, x1: L.x1, yf, yb: yf - D * (1 - Q), vy: yf - D };
};
/** a point on a top face at front x and depth d (0 = front edge .. 1 = back edge) */
const onFace = (F: Face, vp: VP, x: number, d: number): [number, number] => {
  const q = 1 / (1 + d * (1 / Q - 1));
  return [vp.x + (x - vp.x) * q, F.vy + (F.yf - F.vy) * q];
};

// ---------------------------------------------------------------- static wood grain on the front faces
const GRAIN: string[][] = LEVELS.map((L, i) => {
  const out: string[] = [], yf = L.y + FACE_FRONT;
  for (let j = 0; j < 11; j++) {
    const y0 = yf + 16 + j * (20 + j * 3) + hash(i * 31 + j) * 6;
    let d = "";
    for (let x = L.x0, k = 0; x <= L.x1 + 1; x += 70, k++) {
      const y = y0 + Math.sin(x * 0.006 + j * 1.7 + i) * 2.2 + (hash(i * 97 + j * 13 + k) - 0.5) * 1.6;
      d += `${k ? "L" : "M"}${f1(Math.min(x, L.x1))} ${f1(y)} `;
    }
    out.push(d);
  }
  return out;
});
const KNOTS: [number, number, number][] = LEVELS.flatMap((L, i) => {
  const n = Math.max(1, Math.round((L.x1 - L.x0) / 420));
  return Array.from({ length: n }, (_, k): [number, number, number] => [
    L.x0 + (L.x1 - L.x0) * ((k + 0.3 + hash(i * 7 + k) * 0.4) / n), L.y + FACE_FRONT + 40 + hash(i * 11 + k * 3) * 140, 5 + hash(k + i) * 5,
  ]);
});

// ---------------------------------------------------------------- light
/** main spotlight strength + sway (the montage: days passing = the light breathes 5 times) */
const lightAt = (t: number) => {
  let k = 1, sway = 0;
  const m = (t - MONTAGE[0]) / (MONTAGE[1] - MONTAGE[0]);
  if (m > 0 && m < 1) {
    const env = Math.sin(Math.PI * m);
    k = 1 - env * 0.32 * (0.5 - 0.5 * Math.cos(m * TAU * 5));
    sway = env * 26 * Math.sin(m * TAU * 2.5);
  }
  if (t >= B.SLIP && t < B.LOOPIN[0]) k *= 1 - 0.25 * clamp((t - B.SLIP) / 46);
  return { k, sway };
};
const deathLightAt = (t: number) => (t >= B.LOOPIN[0] ? 0 : clamp((t - 356) / 40));
const MAIN = { x: 430, apexY: -900, x0: -70, x1: 930, baseY: PILE.baseY };
const DCONE = { x: DEATH.x, apexY: -500, x0: DEATH.x - 150, x1: DEATH.x + 150, baseY: DEATH.y };

// ---------------------------------------------------------------- defs (static)
export const WorldDefs: React.FC = () => (
  <defs>
    {/* the money bag */}
    <radialGradient id="tm-bag-body" cx="0.36" cy="0.3" r="0.78">
      <stop offset="0" stopColor="#ebe7de" />
      <stop offset="0.45" stopColor="#c9c4b9" />
      <stop offset="0.85" stopColor="#8f8a81" />
      <stop offset="1" stopColor="#6b675f" />
    </radialGradient>
    <linearGradient id="tm-bag-under" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0.55" stopColor="#000" stopOpacity="0" />
      <stop offset="1" stopColor="#000" stopOpacity="0.42" />
    </linearGradient>
    <linearGradient id="tm-bag-top" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#dcd8cf" />
      <stop offset="1" stopColor="#97928a" />
    </linearGradient>
    {/* soft shadows / pools */}
    <radialGradient id="tm-shadow"><stop offset="0" stopColor="#000" stopOpacity="0.75" /><stop offset="0.6" stopColor="#000" stopOpacity="0.35" /><stop offset="1" stopColor="#000" stopOpacity="0" /></radialGradient>
    <radialGradient id="tm-pool"><stop offset="0" stopColor="#fff" stopOpacity="0.26" /><stop offset="0.5" stopColor="#fff" stopOpacity="0.1" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
    <radialGradient id="tm-pool-cold"><stop offset="0" stopColor="#d8e0ea" stopOpacity="0.2" /><stop offset="0.55" stopColor="#d8e0ea" stopOpacity="0.07" /><stop offset="1" stopColor="#d8e0ea" stopOpacity="0" /></radialGradient>
    <radialGradient id="tm-glow"><stop offset="0" stopColor="#fff" stopOpacity="0.09" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
    <radialGradient id="tm-gold-glow"><stop offset="0" stopColor={GOLD} stopOpacity="0.22" /><stop offset="1" stopColor={GOLD} stopOpacity="0" /></radialGradient>
    <radialGradient id="tm-wall"><stop offset="0" stopColor="#1c1c20" /><stop offset="0.55" stopColor="#0e0e11" /><stop offset="1" stopColor={BG} stopOpacity="0" /></radialGradient>
    <radialGradient id="tm-wall-cold"><stop offset="0" stopColor="#141820" /><stop offset="1" stopColor={BG} stopOpacity="0" /></radialGradient>
    <radialGradient id="tm-haze"><stop offset="0" stopColor="#fff" stopOpacity="0.035" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
    <linearGradient id="tm-pillar" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#141418" stopOpacity="0" /><stop offset="0.45" stopColor="#141418" stopOpacity="0.9" /><stop offset="1" stopColor="#141418" stopOpacity="0" />
    </linearGradient>
    <linearGradient id="tm-pillar-x" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stopColor="#000" stopOpacity="0.5" /><stop offset="0.35" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.6" />
    </linearGradient>
    {/* light cones (userSpace: apex -> base) */}
    <linearGradient id="tm-cone" gradientUnits="userSpaceOnUse" x1="0" y1={MAIN.apexY} x2="0" y2={MAIN.baseY}>
      <stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset="0.45" stopColor="#fff" stopOpacity="0.018" /><stop offset="1" stopColor="#fff" stopOpacity="0.13" />
    </linearGradient>
    <linearGradient id="tm-cone-cold" gradientUnits="userSpaceOnUse" x1="0" y1={DCONE.apexY} x2="0" y2={DCONE.baseY}>
      <stop offset="0" stopColor="#cfd8e4" stopOpacity="0" /><stop offset="0.55" stopColor="#cfd8e4" stopOpacity="0.016" /><stop offset="1" stopColor="#cfd8e4" stopOpacity="0.09" />
    </linearGradient>
    {/* front faces: lit at the top edge, falling into black */}
    {LEVELS.map((L, i) => (
      <linearGradient key={i} id={`tm-front-${i}`} gradientUnits="userSpaceOnUse" x1="0" y1={L.y + FACE_FRONT} x2="0" y2={L.y + FACE_FRONT + 760}>
        <stop offset="0" stopColor="#36332d" /><stop offset="0.08" stopColor="#24221e" /><stop offset="0.35" stopColor="#151412" /><stop offset="0.75" stopColor="#0b0b0a" /><stop offset="1" stopColor="#070708" />
      </linearGradient>
    ))}
    <linearGradient id="tm-ao-down" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#000" stopOpacity="0.45" /><stop offset="1" stopColor="#000" stopOpacity="0" /></linearGradient>
    <filter id="tm-soft" x="-0.3" y="-0.1" width="1.6" height="1.2"><feGaussianBlur stdDeviation="26" /></filter>
    {/* screen */}
    <radialGradient id="tm-vig" cx="0.5" cy="0.5" r="0.72">
      <stop offset="0.5" stopColor="#000" stopOpacity="0" /><stop offset="0.82" stopColor="#000" stopOpacity="0.35" /><stop offset="1" stopColor="#000" stopOpacity="0.72" />
    </radialGradient>
  </defs>
);

// ---------------------------------------------------------------- backdrop (parallax 0.4)
const parallax = (t: number, p: number) => {
  const c = cam(t), kb = 1 + (c.k - 1) * p, bxx = 540 + (c.cx - 540) * p, byy = 960 + (c.cy - 960) * p;
  return `translate(${f1(c.cx)} ${f1(c.cy)}) scale(${(kb / c.k).toFixed(4)}) translate(${f1(-bxx)} ${f1(-byy)})`;
};
const Backdrop: React.FC<{ t: number }> = ({ t }) => {
  const dl = deathLightAt(t), L = lightAt(t);
  return (
    <g transform={parallax(t, 0.4)}>
      <rect x={-3000} y={-3000} width={8000} height={8000} fill={BG} />
      {/* far back wall: faint pillars of a big dark hall */}
      {Array.from({ length: 9 }, (_, i) => {
        const x = -900 + i * 460 + hash(i * 5) * 60, w = 120 + hash(i * 9) * 50;
        return (
          <g key={i} opacity={0.4}>
            <rect x={x} y={-600} width={w} height={2300} fill="url(#tm-pillar)" />
            <rect x={x} y={-600} width={w} height={2300} fill="url(#tm-pillar-x)" />
          </g>
        );
      })}
      <ellipse cx={460} cy={820} rx={980} ry={760} fill="url(#tm-wall)" opacity={0.9 * L.k} />
      <ellipse cx={1560} cy={1260} rx={700} ry={620} fill="url(#tm-wall-cold)" opacity={0.25 + 0.75 * dl} />
      {/* far floor line + haze band */}
      <rect x={-3000} y={1040} width={8000} height={2} fill="#ffffff" opacity={0.016} />
      {[0, 1, 2, 3, 4].map((i) => {
        const x = -300 + i * 560 + 120 * Math.sin((t / FILM) * TAU + i * 1.9), y = 980 + 70 * Math.sin((t / FILM) * TAU * 2 + i);
        return <ellipse key={i} cx={x} cy={y} rx={520 + 90 * hash(i)} ry={150 + 50 * hash(i + 4)} fill="url(#tm-haze)" />;
      })}
    </g>
  );
};

// ---------------------------------------------------------------- one block
const Block: React.FC<{ i: number; F: Face; vp: VP; next?: Face }> = ({ i, F, vp, next }) => {
  const BW = 58, seams: number[] = [];
  for (let x = F.x0 + ((F.x0 % BW) + BW) % BW; x < F.x1; x += BW) if (x > F.x0) seams.push(x);
  const edges = [F.x0, ...seams, F.x1];
  const top: [number, number][] = [[F.x0, F.yf], [F.x1, F.yf], [bx(F.x1, vp), F.yb], [bx(F.x0, vp), F.yb]];
  const dim = [0, 0.18, 0.26, 0.3][i];
  const showRiser = !!next && vp.x > F.x1;
  return (
    <g>
      {/* TOP FACE */}
      <polygon points={pts(top)} fill={`url(#tm-top-${i})`} />
      {edges.slice(0, -1).map((xa, k) => {
        const xb2 = edges[k + 1], h = hash(i * 131 + Math.round(xa / BW) * 7.7);
        const quad: [number, number][] = [[xa, F.yf], [xb2, F.yf], [bx(xb2, vp), F.yb], [bx(xa, vp), F.yb]];
        const d = 0.15 + hash(i * 17 + Math.round(xa / BW) * 3.3) * 0.7;
        const j0 = onFace(F, vp, xa, d), j1 = onFace(F, vp, xb2, d);
        return (
          <g key={k}>
            <polygon points={pts(quad)} fill={h > 0.5 ? "#fff" : "#000"} opacity={Math.abs(h - 0.5) * 0.12} />
            <line x1={j0[0]} y1={j0[1]} x2={j1[0]} y2={j1[1]} stroke="#12110f" strokeWidth={1.4} opacity={0.75} />
          </g>
        );
      })}
      {seams.map((x) => (
        <g key={x}>
          <line x1={x} y1={F.yf} x2={bx(x, vp)} y2={F.yb} stroke="#100f0d" strokeWidth={1.8} opacity={0.85} />
          <line x1={x + 1.6} y1={F.yf} x2={bx(x, vp) + 1.3} y2={F.yb} stroke="#7a756c" strokeWidth={0.8} opacity={0.22} />
        </g>
      ))}
      {/* back edge falls into the dark */}
      <polygon points={pts([[bx(F.x0, vp), F.yb], [bx(F.x1, vp), F.yb], [bx(F.x1, vp), F.yb + 10], [bx(F.x0, vp), F.yb + 10]])} fill="url(#tm-ao-down)" />
      {dim > 0 && <polygon points={pts(top)} fill="#000" opacity={dim} />}
      {/* FRONT FACE */}
      <rect x={F.x0} y={F.yf} width={F.x1 - F.x0} height={3400} fill={`url(#tm-front-${i})`} />
      {GRAIN[i].map((d, k) => <path key={k} d={d} stroke={k % 3 === 1 ? "#4a463f" : "#000"} strokeWidth={k % 3 === 1 ? 0.9 : 1.3} fill="none" opacity={(k % 3 === 1 ? 0.22 : 0.35) * (1 - k / 13)} />)}
      {KNOTS.filter(([x]) => x >= F.x0 && x < F.x1).map(([x, y, r], k) => (
        <ellipse key={k} cx={x} cy={y} rx={r * 2.2} ry={r * 0.7} fill="none" stroke="#000" strokeWidth={1.2} opacity={0.3} />
      ))}
      <rect x={F.x0} y={F.yf + 3} width={F.x1 - F.x0} height={22} fill="url(#tm-ao-down)" opacity={0.6} />
      {dim > 0 && <rect x={F.x0} y={F.yf} width={F.x1 - F.x0} height={3400} fill="#000" opacity={dim * 0.6} />}
      {/* bevel: the lit front edge */}
      <rect x={F.x0} y={F.yf - 1.5} width={F.x1 - F.x0} height={3.5} fill="#77726a" opacity={0.85 - dim} />
      <rect x={F.x0} y={F.yf + 2} width={F.x1 - F.x0} height={1.5} fill="#000" opacity={0.6} />
      {/* RISER: this block's right-facing side above the next level (seen only left of the VP) */}
      {next && showRiser && (
        <g>
          <polygon points={pts([[F.x1, F.yf], [bx(F.x1, vp), F.yb], [bx(F.x1, vp), next.yb], [F.x1, next.yf]])} fill={`url(#tm-riser-${i})`} />
          {/* side grain, receding */}
          {[0.25, 0.5, 0.75].map((v) => {
            const yA = F.yf + (next.yf - F.yf) * v, yB = F.yb + (next.yb - F.yb) * v;
            return <line key={v} x1={F.x1} y1={yA} x2={bx(F.x1, vp)} y2={yB} stroke="#000" strokeWidth={1} opacity={0.3} />;
          })}
          {/* AO where the riser meets the lower top face */}
          <line x1={F.x1} y1={next.yf} x2={bx(F.x1, vp)} y2={next.yb} stroke="#000" strokeWidth={9} opacity={0.22} />
          <line x1={F.x1} y1={next.yf} x2={bx(F.x1, vp)} y2={next.yb} stroke="#000" strokeWidth={3} opacity={0.4} />
        </g>
      )}
      {/* the outer vertical corner of the block catches a little light */}
      {next && <line x1={F.x1} y1={F.yf} x2={F.x1} y2={next.yf} stroke="#6f6a62" strokeWidth={1.6} opacity={showRiser ? 0.55 : 0.3} />}
    </g>
  );
};

// ---------------------------------------------------------------- light cone (soft edges = 3 nested layers)
const Cone: React.FC<{ c: typeof MAIN; fill: string; k: number; sway?: number }> = ({ c, fill, k, sway = 0 }) => (
  <g opacity={k} filter="url(#tm-soft)">
    {[1, 0.8, 0.6].map((w, i) => {
      const mid = (c.x0 + c.x1) / 2 + sway, hw = ((c.x1 - c.x0) / 2) * w;
      return <polygon key={i} points={pts([[c.x + sway * 0.3 - 30 * w, c.apexY], [c.x + sway * 0.3 + 30 * w, c.apexY], [mid + hw, c.baseY], [mid - hw, c.baseY]])} fill={fill} opacity={0.5} />;
    })}
  </g>
);

/** inside the camera group: backdrop, light, the slab + steps */
export const WorldBack: React.FC<{ t: number }> = ({ t }) => {
  const vp = vpAt(t), faces = LEVELS.map((_, i) => faceOf(i, vp)), L = lightAt(t), dl = deathLightAt(t);
  return (
    <g>
      <defs>
        {faces.map((F, i) => (
          <linearGradient key={i} id={`tm-top-${i}`} gradientUnits="userSpaceOnUse" x1="0" y1={F.yb} x2="0" y2={F.yf}>
            <stop offset="0" stopColor="#1b1a17" /><stop offset="0.55" stopColor="#302d29" /><stop offset="1" stopColor="#433f39" />
          </linearGradient>
        ))}
        {faces.slice(0, -1).map((F, i) => (
          <linearGradient key={i} id={`tm-riser-${i}`} gradientUnits="userSpaceOnUse" x1="0" y1={F.yb} x2="0" y2={faces[i + 1].yf}>
            <stop offset="0" stopColor="#2f2c27" /><stop offset="1" stopColor="#161512" />
          </linearGradient>
        ))}
      </defs>
      <Backdrop t={t} />
      {/* cones behind the stage */}
      <Cone c={MAIN} fill="url(#tm-cone)" k={L.k} sway={L.sway} />
      {dl > 0 && <Cone c={DCONE} fill="url(#tm-cone-cold)" k={dl} />}
      {/* blocks: lowest first, so each higher block (front face + riser) covers the lower top face behind it */}
      {[3, 2, 1, 0].map((i) => <Block key={i} i={i} F={faces[i]} vp={vp} next={faces[i + 1]} />)}
      {/* light pools on the top faces + spill on the upper front face */}
      <ellipse cx={MAIN.x + L.sway} cy={PILE.baseY - 6} rx={560} ry={70} fill="url(#tm-pool)" opacity={L.k} />
      <ellipse cx={MAIN.x + L.sway} cy={LEVELS[0].y + FACE_FRONT + 30} rx={600} ry={90} fill="url(#tm-glow)" opacity={L.k} />
      {dl > 0 && <ellipse cx={DEATH.x} cy={DEATH.y - 4} rx={210} ry={48} fill="url(#tm-pool-cold)" opacity={dl} />}
    </g>
  );
};

// ---------------------------------------------------------------- the pile + supply
const bagVar = (i: number) => ({ rot: (hash(i * 13.7 + 1) * 2 - 1) * 4, s: BAG_S * (1 + (hash(i * 7.3 + 2) * 2 - 1) * 0.04), tone: hash(i * 3.9 + 5) * 2 - 1 });
/** squash + tiny bounce for a = frames since landing (0..dur) */
const settle = (a: number, dur = 6) => {
  if (a < 0 || a >= dur) return { sx: 1, sy: 1, dy: 0 };
  const k = a / dur, sy = 1 - 0.16 * (1 - k) * Math.cos(k * Math.PI * 1.6);
  return { sx: 1 + (1 - sy) * 0.6, sy, dy: -4 * Math.sin(Math.PI * clamp((a - 1) / (dur - 2))) * (1 - k) };
};
const Puff: React.FC<{ x: number; y: number; a: number; size?: number; n?: number }> = ({ x, y, a, size = 1, n = 7 }) => {
  if (a < 0 || a >= 14) return null;
  const k = a / 14;
  return (
    <g>
      {Array.from({ length: n }, (_, j) => {
        const dir = (j / (n - 1)) * 2 - 1, h = hash(j * 9.1 + n);
        const dx = dir * (14 + 46 * ease.out(k)) * size, dy = -(3 + 16 * ease.out(k) * (0.4 + h)) * size * (1 - Math.abs(dir) * 0.5);
        return <circle key={j} cx={x + dx} cy={y + dy} r={(5 + 9 * k + 3 * h) * size} fill="#8f8a82" opacity={0.32 * (1 - k)} />;
      })}
    </g>
  );
};
type Sup = { y: number; op: number; land: number; falling: boolean } | null;
const GRAB_HIDE = B.grab[0] + 6; // 402: Dad has the last supply bag
const supplyAt = (t: number): Sup => {
  const tt = t >= B.LOOPIN[0] ? t - FILM : t;
  if (tt >= GRAB_HIDE) return null;
  let i = -1;
  for (let k = 0; k < PICKS.length; k++) if (PICKS[k] <= tt) i = k;
  if (i < 0) return { y: SUPPLY.y, op: 1, land: 99, falling: false };
  const P = PICKS[i], g = (i + 1 < PICKS.length ? PICKS[i + 1] : 1e9) - P;
  const ds = Math.min(8, Math.round(g * 0.3)), dd = Math.min(8, Math.round(g * 0.4)), a = tt - P;
  if (a < ds) return null;
  if (a < ds + dd) { const uu = (a - ds) / dd; return { y: SUPPLY.y - 400 * (1 - ease.in(uu)), op: clamp(0.35 + uu * 2), land: -1, falling: true }; }
  return { y: SUPPLY.y, op: 1, land: a - ds - dd, falling: false };
};
const goldAt = (t: number, slot: number) => {
  if (t < GOLD_RIM[0] || t > GOLD_RIM[1]) return 0;
  const env = clamp((t - GOLD_RIM[0]) / 5) * clamp((GOLD_RIM[1] - t) / 9);
  const [x, y] = PILE_SLOTS[slot], p = (PILE.baseY - y) / (PILE.rowH * (PILE.rows - 1)) * 0.75 + (x - PILE.cx + 260) / 520 * 0.25;
  const ph = ((t - GOLD_RIM[0]) / 24) * 1.4 - 0.2;
  return env * (0.4 + 0.6 * Math.exp(-((p - ph) ** 2) / 0.025));
};

/** inside the camera group, behind the figures: the pile (landed bags) + the supply bag(s) */
export const Pile: React.FC<{ t: number; only?: "pile" | "supply" }> = ({ t, only }) => {
  const showPile = only !== "supply", showSup = only !== "pile";
  const n = t >= B.LOOPIN[0] ? PILE_START : PILE_START + THROW_LAND.filter((l) => t >= l).length;
  const sup = supplyAt(t);
  const gEnv = t >= GOLD_RIM[0] && t <= GOLD_RIM[1] ? clamp((t - GOLD_RIM[0]) / 5) * clamp((GOLD_RIM[1] - t) / 9) : 0;
  const ss = sup && !sup.falling ? settle(sup.land) : { sx: 1, sy: 1, dy: 0 };
  return (
    <g>
      {showPile && gEnv > 0 && <ellipse cx={PILE.cx} cy={PILE.baseY - 230} rx={360} ry={330} fill="url(#tm-gold-glow)" opacity={gEnv} />}
      {/* the pile's contact shadow on the slab */}
      {showPile && <ellipse cx={PILE.cx} cy={PILE.baseY + 2} rx={300} ry={16} fill="url(#tm-shadow)" />}
      {showPile && PILE_SLOTS.slice(0, n).map(([x, y], j) => {
        const v = bagVar(j), land = j >= PILE_START ? THROW_LAND[j - PILE_START] : -999, a = t - land, st = settle(a);
        return (
          <g key={j}>
            <ellipse cx={x} cy={y + 1} rx={j < PILE.rows ? 38 : 33} ry={j < PILE.rows ? 7 : 9} fill="url(#tm-shadow)" opacity={j < PILE.rows ? 0.9 : 0.75} />
            <MoneyBag x={x} y={y + st.dy} s={v.s} rot={v.rot * (a >= 0 && a < 6 ? a / 6 : 1)} tone={v.tone} sx={st.sx} sy={st.sy} gold={goldAt(t, j)} />
            {j >= PILE_START && <Puff x={x} y={y} a={a} size={0.55} n={5} />}
          </g>
        );
      })}
      {/* SUPPLY */}
      {showSup && sup && (
        <g>
          <ellipse cx={SUPPLY.x} cy={SUPPLY.y + 1} rx={38 * (sup.falling ? 0.4 + 0.6 * clamp(1 - (SUPPLY.y - sup.y) / 400) : 1)} ry={7} fill="url(#tm-shadow)" />
          {sup.falling && [2, 1].map((g) => <MoneyBag key={g} x={SUPPLY.x} y={sup.y - g * 34} s={BAG_S} op={sup.op * 0.14 * (3 - g) / 2} rot={-2} />)}
          <MoneyBag x={SUPPLY.x} y={sup.y + ss.dy} s={BAG_S} op={sup.op} rot={sup.falling ? -2 : 1.5} tone={0.2} sx={ss.sx} sy={ss.sy} />
          {!sup.falling && <Puff x={SUPPLY.x} y={SUPPLY.y} a={sup.land} />}
        </g>
      )}
    </g>
  );
};

// ---------------------------------------------------------------- foreground: dust motes in the light
const MOTES = 48;
const Motes: React.FC<{ t: number }> = ({ t }) => {
  const L = lightAt(t), y0 = 360, y1 = MAIN.baseY - 12;
  return (
    <g>
      {Array.from({ length: MOTES }, (_, j) => {
        const h1 = hash(j * 3.17 + 1), h2 = hash(j * 5.71 + 2), h3 = hash(j * 8.13 + 3), cyc = 1 + (j % 2);
        const v = (h1 + (t / FILM) * cyc) % 1; // slow fall, periodic over the film
        const y = y0 + (y1 - y0) * v;
        const vv = (y - MAIN.apexY) / (MAIN.baseY - MAIN.apexY);
        const mid = MAIN.x + ((MAIN.x0 + MAIN.x1) / 2 - MAIN.x) * vv + L.sway * vv, hw = 30 + ((MAIN.x1 - MAIN.x0) / 2 - 30) * vv;
        const x = mid + (h2 * 2 - 1) * hw * 0.85 + 14 * Math.sin((t / FILM) * TAU * (2 + (j % 3)) + h3 * TAU);
        const tw = 0.6 + 0.4 * Math.sin((t / FILM) * TAU * (6 + (j % 5)) + h1 * TAU);
        const fade = clamp(v / 0.12) * clamp((1 - v) / 0.1) * (1 - Math.abs(h2 * 2 - 1) * 0.6);
        return <circle key={j} cx={x} cy={y} r={0.9 + 2.1 * h3} fill="#fff" opacity={(0.18 + 0.5 * h3) * tw * fade * L.k} />;
      })}
    </g>
  );
};
const ColdMotes: React.FC<{ t: number }> = ({ t }) => {
  const dl = deathLightAt(t);
  if (dl <= 0) return null;
  return (
    <g opacity={dl}>
      {Array.from({ length: 16 }, (_, j) => {
        const h1 = hash(j * 4.3 + 50), h2 = hash(j * 6.1 + 51), h3 = hash(j * 2.9 + 52);
        const v = (h1 + (t / FILM)) % 1, y = 900 + (DEATH.y - 20 - 900) * v;
        const vv = (y - DCONE.apexY) / (DCONE.baseY - DCONE.apexY), hw = 30 + 120 * vv;
        const x = DCONE.x + (h2 * 2 - 1) * hw * 0.8 + 10 * Math.sin((t / FILM) * TAU * 3 + h3 * TAU);
        return <circle key={j} cx={x} cy={y} r={0.8 + 1.6 * h3} fill="#dfe6ee" opacity={(0.15 + 0.35 * h3) * clamp(v / 0.15) * clamp((1 - v) / 0.1)} />;
      })}
    </g>
  );
};
/** inside the camera group, in front of the figures: foreground dust / fog */
export const WorldFront: React.FC<{ t: number }> = ({ t }) => (
  <g>
    <Motes t={t} />
    <ColdMotes t={t} />
  </g>
);

/** screen space, last: vignette / grain (deterministic: the noise seed is a function of t) */
export const ScreenFX: React.FC<{ t: number }> = ({ t }) => {
  const seed = ((Math.round(t) % 12) + 12) % 12;
  return (
    <g pointerEvents="none">
      <defs>
        <filter id={`tm-grain-${seed}`} x="0" y="0" width="100%" height="100%" filterUnits="userSpaceOnUse">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={1} seed={seed + 1} result="n" />
          <feColorMatrix in="n" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 2.2 -1.05" />
        </filter>
      </defs>
      <rect width={1080} height={1920} fill="url(#tm-vig)" />
      <rect width={1080} height={1920} filter={`url(#tm-grain-${seed})`} opacity={0.05} />
    </g>
  );
};
