// The glass ceiling: a thick slab (top surface + front face, teal edge tint, highlights, sheen streaks, etched "YOUR LIMIT"),
// spiderweb cracks (radials + concentric rings + forks + long seams joining the webs, glowing core + halo, grown along their
// length on every punch), the impact FX of each punch, glass dust drips, and the shatter into shards (slow-mo, gravity, glints).
import React from "react";
import { V, clamp, ease, hash, lerp } from "../../kit/core";
import { DROP, FLOOR, G_BOT, G_EDGE, G_SURF, G_TOP, HITS, IMPACT_Y, Hit, STUB_L, STUB_R, dtau, growG, sagAt, sm } from "./tl";
import { PLAT, fistAt } from "./neon";

const AY = 0.56; // vertical flattening of the webs (the underside is seen in perspective)
const ROCK_L = 300, ROCK_R = 790;
export const floorAt = (x: number) => (x > ROCK_L + 40 && x < ROCK_R - 40 ? PLAT : FLOOR);

// ---------------------------------------------------------------- crack geometry (built once)
type Line = { pts: V[]; cum: number[] };
type Rad = Line & { forks: (Line & { at: number })[] };
type Web = { cx: number; born: number; R: number; rads: Rad[]; rings: { r: number; k: number; inset: number }[]; seed: number };
type Seam = Line & { born: number; g0: number; x0: number };

const cumOf = (pts: V[]) => { const c = [0]; for (let i = 1; i < pts.length; i++) c.push(c[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return c; };
const line = (pts: V[]): Line => ({ pts, cum: cumOf(pts) });
/** the polyline cut at length l */
const trunc = (L: Line, l: number): V[] => {
  if (l <= 0) return [];
  const out: V[] = [L.pts[0]];
  for (let i = 1; i < L.pts.length; i++) {
    if (L.cum[i] <= l) { out.push(L.pts[i]); continue; }
    const a = L.pts[i - 1], b = L.pts[i], u = (l - L.cum[i - 1]) / (L.cum[i] - L.cum[i - 1]);
    out.push([lerp(a[0], b[0], u), lerp(a[1], b[1], u)]);
    break;
  }
  return out;
};
const pointAt = (L: Line, l: number): V | null => { if (l > L.cum[L.cum.length - 1]) return null; const p = trunc(L, l); return p[p.length - 1]; };
/** a jagged crack walking from the origin at angle th (web space; y up = negative), stopping at the slab faces */
const walkCrack = (seed: number, th: number, len: number, step = 17, wob = 0.08): V[] => {
  const pts: V[] = [[0, 0]];
  let a = th, p: V = [0, 0];
  for (let i = 0; i * step < len; i++) {
    a += (hash(seed + i * 1.71) - 0.5) * wob + (hash(seed + i * 4.13) > 0.8 ? (hash(seed + i * 2.9) - 0.5) * 0.5 : 0); // mostly straight, the odd kink
    const st = Math.min(step, len - i * step) * (0.75 + 0.5 * hash(seed + i * 3.3));
    const q: V = [p[0] + Math.cos(a) * st, p[1] + Math.sin(a) * st];
    const sy = IMPACT_Y + q[1] * AY;
    if (sy < G_EDGE + 3 || sy > G_BOT - 3) break; // reached the edge of the underside
    pts.push(q); p = q;
  }
  return pts;
};
const makeWeb = (cx: number, born: number, R: number, n: number, nRings: number, seed: number, angles?: number[]): Web => {
  const ths = angles ?? Array.from({ length: n }, (_, k) => -Math.PI + ((k + 0.2 + 0.6 * hash(seed + k)) / n) * Math.PI * 2);
  const rads: Rad[] = ths.map((th, k) => {
    const len = R * (0.6 + 0.6 * hash(seed + k * 9.1));
    const main = line(walkCrack(seed * 13 + k * 101, th, len));
    const forks: (Line & { at: number })[] = [];
    const nf = 1 + Math.floor(hash(seed + k * 5.7) * 1.6);
    for (let f = 0; f < nf; f++) {
      const at = main.cum[main.cum.length - 1] * (0.3 + 0.5 * hash(seed + k * 7 + f * 3));
      const o = pointAt(main, at); if (!o) continue;
      const side = hash(seed + k + f * 11) > 0.5 ? 1 : -1;
      const pts = walkCrack(seed * 7 + k * 31 + f * 17, th + side * (0.3 + 0.45 * hash(seed + f)), len * (0.16 + 0.26 * hash(seed + k + f * 2)), 13, 0.14).map((q) => [q[0] + o[0], q[1] + o[1]] as V);
      if (pts.length > 1) forks.push({ ...line(pts), at });
    }
    return { ...main, forks };
  });
  const rings = Array.from({ length: nRings }, (_, j) => ({ r: R * [0.14, 0.29, 0.46, 0.66, 0.9][j] * (0.9 + 0.2 * hash(seed + j * 3.9)), k: j, inset: 0.08 + 0.12 * hash(seed + j) }));
  return { cx, born, R, rads, rings, seed };
};

const FIST_X = new Map<number, number>(HITS.map((h) => [h.idx, fistAt(h.at)[0]]));
export const impactOf = (h: Hit): V => [FIST_X.get(h.idx)!, IMPACT_Y];

const WEBS: Web[] = [];
const SEAMS: Seam[] = [];
(() => {
  const s2 = HITS.filter((h) => h.stage === 2), s3 = HITS.filter((h) => h.stage === 3), s4 = HITS.filter((h) => h.stage === 4);
  // the first hairline: three thin lines
  WEBS.push(makeWeb(FIST_X.get(s2[0].idx)!, s2[0].at, 230, 4, 0, 5, [-2.9, -1.2, 0.35, 2.2]));
  s3.forEach((h, k) => { if (k % 2 === 0) WEBS.push(makeWeb(FIST_X.get(h.idx)!, h.at, 210 + 50 * hash(k * 3.1), 7 + Math.floor(hash(k * 1.7) * 2), 3, 40 + k * 17)); });
  s4.forEach((h, k) => { if (k % 2 === 0) WEBS.push(makeWeb(FIST_X.get(h.idx)!, h.at, 260 + 50 * hash(k * 2.3), 8 + Math.floor(hash(k * 4.1) * 2), 4, 300 + k * 23)); });
  // stress webs far along the slab, born as the seams reach them
  const nodes = [130, 905, 265, 800];
  nodes.forEach((x, k) => { const h = s4[Math.min(s4.length - 1, 1 + 2 * k)]; WEBS.push(makeWeb(x, h.at + 2, 170 + 40 * hash(k + 0.5), 5 + (k % 2), 3, 700 + k * 29)); });
  // long seams that run along the slab and join the webs
  const g = (t: number) => growG(t);
  [...s3.filter((_, k) => k % 2 === 1), ...s4.filter((_, k) => k % 3 === 0)].forEach((h, k) => {
    const x0 = FIST_X.get(h.idx)!, dir = k % 2 ? 1 : -1, len = dir > 0 ? 1100 - x0 : x0 + 20;
    const pts: V[] = [[x0, IMPACT_Y]];
    let y = IMPACT_Y + (hash(k * 7.7) - 0.5) * 120, x = x0;
    while ((dir > 0 ? x < 1100 : x > -20)) {
      x += dir * (14 + 10 * hash(k * 13 + x));
      y = clamp(y + (hash(k * 5 + x * 0.37) - 0.5) * 9, G_EDGE + 6, G_BOT - 6);
      pts.push([x, y]);
    }
    SEAMS.push({ ...line(pts), born: h.at, g0: g(h.at), x0 });
    void len;
  });
})();

const toScreen = (w: Web, p: V, t: number): V => { const x = w.cx + p[0]; return [x, IMPACT_Y + p[1] * AY + sagAt(x, t)]; };
const dPath = (pts: V[]) => (pts.length < 2 ? "" : "M" + pts.map((q) => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join("L"));

/** all crack lines at frame t as one path string */
const crackPath = (t: number) => {
  const G = growG(t), parts: string[] = [], forks: string[] = [], rings: string[] = [];
  for (const w of WEBS) {
    if (t < w.born) continue;
    const Rc = w.R * ease.out(clamp((t - w.born) / 9)) * (0.55 + 0.5 * G);
    for (const r of w.rads) {
      const len = r.cum[r.cum.length - 1], l = Math.min(len, Rc * (len / w.R));
      (t - w.born < 45 && w.rings.length ? parts : forks).push(dPath(trunc(r, l).map((p) => toScreen(w, p, t)))); // fresh webs bold, older ones thinner
      for (const f of r.forks) { const lf = l - f.at; if (lf > 0) forks.push(dPath(trunc(f, lf).map((p) => toScreen(w, p, t)))); }
    }
    for (const ring of w.rings) {
      const vis = clamp((Rc * 0.95 - ring.r) / 30);
      if (vis <= 0) continue;
      for (let k = 0; k < w.rads.length; k++) {
        if (hash(w.seed + ring.k * 31 + k * 7) < 0.1) continue;
        const a = pointAt(w.rads[k], ring.r), b = pointAt(w.rads[(k + 1) % w.rads.length], ring.r * (0.92 + 0.16 * hash(w.seed + k)));
        if (!a || !b) continue;
        const m: V = [lerp(a[0], b[0], 0.5) * (1 - ring.inset), lerp(a[1], b[1], 0.5) * (1 - ring.inset)];
        const seg = line([a, m, b]);
        rings.push(dPath(trunc(seg, seg.cum[2] * vis).map((p) => toScreen(w, p, t))));
      }
    }
  }
  for (const s of SEAMS) {
    if (t < s.born) continue;
    const f = clamp(0.12 + ((G - s.g0) / Math.max(0.05, 1 - s.g0)) * 1.15);
    forks.push(dPath(trunc(s, s.cum[s.cum.length - 1] * f).map((p) => [p[0], p[1] + sagAt(p[0], t)] as V)));
  }
  return { main: parts.join(""), fork: forks.join(""), ring: rings.join("") };
};

/** crack brightness: a flare on each punch, a heartbeat in the breath-hold */
export const heartbeat = (t: number) => { if (t < 549 || t >= DROP) return 0; const u = (t - 549) % 19.01; return Math.exp(-Math.pow(u / 2.2, 2)) + 0.6 * Math.exp(-Math.pow((u - 5.5) / 2.2, 2)); };
const crackGlow = (t: number) => {
  let f = 0;
  for (const h of HITS) if (h.stage >= 2 && h.stage <= 4 && t >= h.at) f = Math.max(f, Math.exp(-(t - h.at) / 4) * (0.5 + 0.2 * h.stage));
  const hold = t >= 549 ? 0.35 + 0.9 * heartbeat(t) : 0.8;
  return hold + f;
};

export const Cracks: React.FC<{ t: number }> = ({ t }) => {
  if (t < 360 || t >= DROP) return null;
  const c = crackPath(t), G = growG(t), I = crackGlow(t), wk = 0.6 + 0.6 * G;
  const all = c.main + c.fork + c.ring;
  const sets: [string, number][] = [[c.ring, 0.5], [c.fork, 0.55], [c.main, 1.15]];
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={all} stroke="#ff6a12" strokeWidth={18 * wk} opacity={0.28 * I} filter="url(#pw-b16)" />
      {sets.map(([d, m], k) => <path key={`g${k}`} d={d} stroke="#ff8a22" strokeWidth={9 * wk * m} opacity={0.7 * Math.min(1.4, I)} filter="url(#pw-b4)" />)}
      {sets.map(([d, m], k) => <path key={`m${k}`} d={d} stroke="#ffd27a" strokeWidth={4.6 * wk * m} opacity={Math.min(1, 0.7 + 0.5 * I)} />)}
      {sets.map(([d, m], k) => <path key={`c${k}`} d={d} stroke="#fffdf6" strokeWidth={2 * wk * m} />)}
    </g>
  );
};

// ---------------------------------------------------------------- the slab
const XS = Array.from({ length: 39 }, (_, i) => -20 + i * 30);
const edgeY = (y0: number, t: number) => XS.map((x) => [x, y0 + sagAt(x, t)] as V);
const polyD = (pts: V[]) => "M" + pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join("L") + "Z";

/** the slab's look inside a clip (the whole slab before the drop, the two stubs after): a thin top sliver where feet stand, the
 *  bright teal thickness EDGE, then the UNDERSIDE receding in perspective (reflections, YOU's glow mirrored, etched YOUR LIMIT) */
const SlabArt: React.FC<{ t: number; gold: number; frost: number; litX: number; lit: number }> = ({ t, gold, frost, litX, lit }) => {
  const top = edgeY(G_TOP, t), surf = edgeY(G_SURF, t), edge = edgeY(G_EDGE, t), bot = edgeY(G_BOT, t);
  const sweep = ((t * 0.9) % 1500) - 200;
  const sg = sagAt(540, t), sgL = sagAt(litX, t);
  const under = polyD([...edge, ...bot.slice().reverse()]);
  return (
    <g>
      <path d={polyD([...top, ...surf.slice().reverse()])} fill="url(#pw-gtop)" />
      <path d={under} fill="url(#pw-gunder)" />
      {lit > 0 && <ellipse cx={litX} cy={IMPACT_Y + 20 + sgL} rx={300} ry={95} fill="url(#pw-glit)" opacity={lit} />}
      {frost > 0 && <path d={under} fill="#ffe2c0" opacity={0.05 * frost} />}
      {gold > 0 && <path d={polyD([...top, ...bot.slice().reverse()])} fill="url(#pw-ggold)" opacity={gold} />}
      {/* sheen streaks on the underside, raked in perspective */}
      {[0, 1, 2, 3, 4].map((k) => {
        const x = ((sweep + k * 310 + hash(k) * 90) % 1500) - 150, w = 22 + 56 * hash(k + 4);
        return <path key={k} d={`M${x} ${G_EDGE + sg} L${x + w} ${G_EDGE + sg} L${x + w * 1.6 - 120} ${G_BOT + sg} L${x - 120} ${G_BOT + sg}Z`} fill="#ffffff" opacity={0.03 + 0.045 * hash(k + 9)} />;
      })}
      {/* receding support lines of the underside (perspective depth) */}
      {[0.28, 0.58].map((f, k) => <path key={`d${k}`} d={dPath(edgeY(lerp(G_EDGE, G_BOT, f), t))} stroke="#e6fffb" strokeWidth={1} opacity={0.07 + 0.04 * k} fill="none" />)}
      {/* etched YOUR LIMIT on the underside, foreshortened */}
      <g transform={`translate(540 ${1022 + sg}) scale(1 0.62)`}>
        <text x={2} y={2} textAnchor="middle" fontFamily='Georgia, "Times New Roman", serif' fontWeight={700} fontSize={76} letterSpacing={30} fill="#021412" opacity={0.35}>YOUR LIMIT</text>
        <text x={0} y={0} textAnchor="middle" fontFamily='Georgia, "Times New Roman", serif' fontWeight={700} fontSize={76} letterSpacing={30} fill="#dffff9" opacity={0.17} stroke="#ffffff" strokeOpacity={0.26} strokeWidth={1.4}>YOUR LIMIT</text>
      </g>
      {/* the thickness edge: bright green-teal glass, highlights top and bottom */}
      <path d={polyD([...surf, ...edge.slice().reverse()])} fill="url(#pw-gedge)" />
      <path d={dPath(top)} stroke="#e8fffb" strokeWidth={1.2} opacity={0.35} fill="none" />
      <path d={dPath(surf)} stroke="#ffffff" strokeWidth={2.6} opacity={0.9} fill="none" />
      <path d={dPath(edgeY(G_SURF + 6, t))} stroke="#ffffff" strokeWidth={1} opacity={0.35} fill="none" />
      <path d={dPath(edge)} stroke="#9ff3e6" strokeWidth={8} opacity={0.3} fill="none" filter="url(#pw-b4)" />
      <path d={dPath(edge)} stroke="#e4fffa" strokeWidth={2} opacity={0.85} fill="none" />
      <path d={dPath(bot)} stroke="#bff6ec" strokeWidth={1.4} opacity={0.5} fill="none" />
    </g>
  );
};

export const GlassDefs: React.FC = () => (
  <>
    <linearGradient id="pw-gtop" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#bdeee6" stopOpacity={0.12} /><stop offset="100%" stopColor="#d6fff8" stopOpacity={0.3} />
    </linearGradient>
    <linearGradient id="pw-gedge" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#d4fff5" stopOpacity={0.75} /><stop offset="35%" stopColor="#5cc4b1" stopOpacity={0.55} />
      <stop offset="70%" stopColor="#2d8b7c" stopOpacity={0.6} /><stop offset="100%" stopColor="#c8fff2" stopOpacity={0.8} />
    </linearGradient>
    <linearGradient id="pw-gunder" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#cdf5ee" stopOpacity={0.24} /><stop offset="30%" stopColor="#6fbfb2" stopOpacity={0.12} />
      <stop offset="80%" stopColor="#3f8f84" stopOpacity={0.1} /><stop offset="100%" stopColor="#bdf0e6" stopOpacity={0.2} />
    </linearGradient>
    <radialGradient id="pw-glit"><stop offset="0%" stopColor="#ffb060" stopOpacity={0.5} /><stop offset="100%" stopColor="#ff7a2a" stopOpacity={0} /></radialGradient>
    <linearGradient id="pw-ggold" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#ffcf5a" stopOpacity={0} /><stop offset="45%" stopColor="#ffcf5a" stopOpacity={0.45} />
      <stop offset="62%" stopColor="#fff0b0" stopOpacity={0.6} /><stop offset="80%" stopColor="#ffcf5a" stopOpacity={0} />
    </linearGradient>
    <radialGradient id="pw-flash"><stop offset="0%" stopColor="#ffffff" /><stop offset="25%" stopColor="#fff2cc" stopOpacity={0.9} /><stop offset="60%" stopColor="#ff9a3a" stopOpacity={0.35} /><stop offset="100%" stopColor="#ff6a1a" stopOpacity={0} /></radialGradient>
  </>
);

export const Slab: React.FC<{ t: number; gold: number; litX: number; lit: number }> = ({ t, gold, litX, lit }) => {
  const frost = growG(t);
  if (t < DROP) return <SlabArt t={t} gold={gold} frost={frost} litX={litX} lit={lit} />;
  return (
    <g>
      <clipPath id="pw-stubs"><path d={STUB_PATH} /></clipPath>
      <g clipPath="url(#pw-stubs)"><SlabArt t={600} gold={0} frost={0} litX={0} lit={0} /></g>
      <path d={STUB_EDGES} fill="none" stroke="#fff1cf" strokeWidth={2} opacity={0.8} />
    </g>
  );
};

// ---------------------------------------------------------------- shatter
const YS = [G_TOP, G_EDGE, 930, 992, G_BOT];
const COLS = 20;
const vtx = (i: number, j: number): V => {
  const x0 = lerp(STUB_L, STUB_R, i / COLS), edge = i === 0 || i === COLS, inner = j > 0 && j < YS.length - 1;
  const jx = edge ? (hash(i * 3.1 + j * 7.7) - 0.5) * 40 : (hash(i * 5.3 + j * 1.9) - 0.5) * 30;
  const jy = inner ? (hash(i * 2.7 + j * 9.1) - 0.5) * 30 : 0;
  const x = x0 + jx, y = YS[j] + jy;
  return [x, y + sagAt(x, 600)];
};
const STUB_PATH = (() => {
  const L = YS.map((_, j) => vtx(0, j)), R = YS.map((_, j) => vtx(COLS, j));
  return polyD([[-40, G_TOP], ...L, [-40, G_BOT]]) + polyD([[1120, G_TOP], [1120, G_BOT], ...R.slice().reverse()]);
})();
const STUB_EDGES = dPath(YS.map((_, j) => vtx(0, j))) + dPath(YS.map((_, j) => vtx(COLS, j)));

type Shard = { c: V; pts: V[]; v: V; w: number; ph: number; tl: number; small: boolean; i: number };
const GRAV = 1.25;
const landT = (c: V, v: V) => {
  const solve = (fy: number) => (-v[1] + Math.sqrt(v[1] * v[1] + 2 * GRAV * (fy - c[1]))) / GRAV;
  let tl = solve(FLOOR - 6);
  const x = c[0] + v[0] * tl;
  if (floorAt(x) !== FLOOR) { const t2 = solve(PLAT - 4); if (floorAt(c[0] + v[0] * t2) !== FLOOR) tl = t2; }
  return tl;
};
const SHARDS: Shard[] = (() => {
  const out: Shard[] = [];
  const I: V = [FIST_X.get(HITS[HITS.length - 1].idx)!, IMPACT_Y];
  const push = (pts: V[], small: boolean) => {
    const i = out.length, c: V = [pts.reduce((s, p) => s + p[0], 0) / pts.length, pts.reduce((s, p) => s + p[1], 0) / pts.length];
    const dx = c[0] - I[0], dy = c[1] - I[1] - 30, dist = Math.hypot(dx, dy) || 1;
    const sp = (small ? 6 : 3) + 19 * Math.exp(-dist / 280) * (0.5 + hash(i * 1.3));
    const v: V = [(dx / dist) * sp + (hash(i * 2.9) - 0.5) * 4, -(2 + 17 * Math.exp(-dist / 320) * (0.4 + 0.8 * hash(i * 3.7))) + (small ? -3 * hash(i) : 0)];
    out.push({ c, pts: pts.map((p) => [p[0] - c[0], p[1] - c[1]] as V), v, w: (hash(i * 4.1) - 0.5) * 18, ph: hash(i * 6.1) * 6.28, tl: landT(c, v), small, i });
  };
  for (let i = 0; i < COLS; i++) for (let j = 0; j + 1 < YS.length; j++) {
    const a = vtx(i, j), b = vtx(i + 1, j), c = vtx(i + 1, j + 1), d = vtx(i, j + 1);
    if ((i + j) % 2) { push([a, b, c], false); push([a, c, d], false); } else { push([a, b, d], false); push([b, c, d], false); }
  }
  for (let k = 0; k < 320; k++) {
    const x = lerp(STUB_L, STUB_R, hash(k * 1.37)), y = lerp(G_TOP, G_BOT, hash(k * 2.11)) + sagAt(x, 600), r = 3 + 7 * hash(k * 3.3), a = hash(k * 4.4) * 6.28;
    push([0, 1, 2].map((m) => [x + Math.cos(a + m * 2.2) * r * (0.6 + 0.6 * hash(k + m)), y + Math.sin(a + m * 2.2) * r * (0.6 + 0.6 * hash(k * 2 + m))] as V), true);
  }
  return out;
})();

export const Shards: React.FC<{ t: number; sun: number }> = ({ t, sun }) => {
  if (t < DROP) return null;
  const T = dtau(t), hot = 1 - sm(DROP, 625, t);
  return (
    <g>
      {SHARDS.map((s) => {
        const tt = Math.min(T, s.tl), landed = T >= s.tl;
        const x = s.c[0] + s.v[0] * tt, y = s.c[1] + s.v[1] * tt + 0.5 * GRAV * tt * tt;
        if (x < -60 || x > 1140) return null;
        const rot = s.w * tt, flipK = Math.cos(s.ph + tt * (0.15 + 0.1 * hash(s.i))), glint = Math.pow(Math.abs(Math.sin(s.ph * 2 + tt * 0.22)), 12) * (0.4 + 0.6 * sun);
        const sq = landed ? 0.35 : 1;
        const d = "M" + s.pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join("L") + "Z";
        return (
          <g key={s.i} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot.toFixed(1)}) scale(${(landed ? 1 : flipK).toFixed(3)} ${sq})`}>
            <path d={d} fill={glint > 0.3 ? "#fff3cf" : "#bdeee6"} fillOpacity={landed ? 0.28 : 0.2 + 0.7 * glint} stroke={hot > 0.05 ? "#ffd38a" : "#eafffb"} strokeOpacity={landed ? 0.45 : 0.55 + 0.45 * glint} strokeWidth={s.small ? 1 : 1.6} strokeLinejoin="round" />
          </g>
        );
      })}
    </g>
  );
};
/** shard glints as a glow layer (bloom) */
export const ShardBloom: React.FC<{ t: number; sun: number }> = ({ t, sun }) => {
  if (t < DROP) return null;
  const T = dtau(t);
  const pts = SHARDS.filter((s) => !s.small && T < s.tl).map((s) => {
    const tt = T, x = s.c[0] + s.v[0] * tt, y = s.c[1] + s.v[1] * tt + 0.5 * GRAV * tt * tt;
    const glint = Math.pow(Math.abs(Math.sin(s.ph * 2 + tt * 0.22)), 12);
    return { x, y, glint, i: s.i };
  }).filter((p) => p.glint > 0.35);
  return <g filter="url(#pw-b6)">{pts.map((p) => <circle key={p.i} cx={p.x} cy={p.y} r={9 + 8 * p.glint} fill="#ffe7a8" opacity={p.glint * (0.5 + 0.5 * sun)} />)}</g>;
};

// ---------------------------------------------------------------- punch impacts
const SPARK_C = ["#ffffff", "#fff0c4", "#ffc56a", "#ff9a3a"];
export const Impacts: React.FC<{ t: number }> = ({ t }) => (
  <g>
    {HITS.map((h) => {
      const u = t - h.at;
      if (u < 0 || u > 30) return null;
      const [ix, iy0] = impactOf(h), iy = iy0 + sagAt(ix, h.at);
      const L = h.lvl, out: React.ReactNode[] = [];
      // flash
      const fr = (50 + 62 * L) * (1 + u * 0.06), fa = Math.exp(-u / (2.5 + 0.6 * L));
      out.push(<circle key="f" cx={ix} cy={iy} r={fr} fill="url(#pw-flash)" opacity={fa} />);
      // the KENG glint: a four-point star while the glass still holds
      if (h.stage <= 1) {
        const s = (70 + 50 * L) * Math.max(0, 1 - u / 9);
        if (s > 0) out.push(<path key="st" d={`M${ix - s} ${iy} L${ix + s} ${iy} M${ix} ${iy - s * 0.45} L${ix} ${iy + s * 0.45}`} stroke="#ffffff" strokeWidth={4 * (1 - u / 9)} strokeLinecap="round" opacity={0.9} />);
      }
      // shock rings (flattened, they spread through the slab)
      const rings = h.stage >= 3 ? 2 : 1;
      for (let r = 0; r < rings; r++) {
        const uu = u + 1.5 - r * 3; if (uu < 0) continue;
        const p = clamp(uu / (12 + 3 * L)), rx = 20 + ease.out(p) * (90 + 80 * L);
        out.push(<ellipse key={`r${r}`} cx={ix} cy={iy} rx={rx} ry={rx * 0.38} fill="none" stroke={r ? "#ffb04a" : "#fff6e0"} strokeWidth={(5 + L) * (1 - p)} opacity={(1 - p) * 0.9} />);
      }
      // sparks spray down and along the glass
      const n = Math.round(8 + 7 * L);
      for (let k = 0; k < n; k++) {
        const sd = h.idx * 97 + k * 13, life = 7 + 10 * hash(sd);
        const us = u + 1.8;
        if (us > life) continue;
        const a = Math.PI * (-0.08 + 1.16 * hash(sd + 1)), sp = (7 + 15 * hash(sd + 2)) * (0.75 + 0.25 * L);
        const vx = Math.cos(a) * sp, vy = Math.sin(a) * sp * 0.8;
        const x = ix + vx * us, y = iy + vy * us + 0.45 * us * us, px = ix + vx * Math.max(0, us - 1.6), py = iy + vy * Math.max(0, us - 1.6) + 0.45 * Math.max(0, us - 1.6) ** 2;
        out.push(<path key={`s${k}`} d={`M${px.toFixed(1)} ${py.toFixed(1)} L${x.toFixed(1)} ${y.toFixed(1)}`} stroke={SPARK_C[Math.floor(hash(sd + 3) * 4)]} strokeWidth={2.8} strokeLinecap="round" opacity={1 - us / life} />);
      }
      // ember burst (stage 3+): slow glowing motes
      if (h.stage >= 3) for (let k = 0; k < 12; k++) {
        const sd = h.idx * 53 + k * 7, life = 22;
        if (u > life) continue;
        const a = Math.PI * (0.05 + 0.9 * hash(sd)), sp = 2 + 4 * hash(sd + 1);
        out.push(<circle key={`e${k}`} cx={ix + Math.cos(a) * sp * u} cy={iy + Math.sin(a) * sp * u * 0.6 - 0.04 * u * u} r={2.5 + 2 * hash(sd + 2)} fill="#ffb347" opacity={(1 - u / life) * 0.9} />);
      }
      // stylised red drops from the hurt fist (PAIN alone, after the first hit)
      if (h.stage === 0 && h.idx > 0) for (let k = 0; k < 2 + h.idx; k++) {
        const sd = h.idx * 31 + k * 5, d0 = 3 + 3 * hash(sd), uu = u - d0;
        if (uu < 0 || uu > 26) continue;
        const x = ix + (hash(sd + 1) - 0.5) * 30 + (hash(sd + 2) - 0.5) * 2 * uu, y = iy + 30 + 0.55 * uu * uu * 0.5 + 1.5 * uu, r = 5 + 3 * hash(sd + 3);
        out.push(<path key={`d${k}`} d={`M${x} ${y - r * 2.1} Q${x + r} ${y - r * 0.4} ${x} ${y + r} Q${x - r} ${y - r * 0.4} ${x} ${y - r * 2.1}Z`} fill="#ff3b30" opacity={1 - uu / 26} />);
      }
      return <g key={h.idx}>{out}</g>;
    })}
  </g>
);

/** glass dust and tiny shards dripping from the sagging slab (stage 4 + the hold) */
export const Drips: React.FC<{ t: number }> = ({ t }) => {
  if (t < 494 || t >= DROP + 4) return null;
  return (
    <g>
      {Array.from({ length: 70 }, (_, k) => {
        const b = 494 + hash(k * 1.9) * 104, u = t - b;
        if (u < 0 || u > 40) return null;
        const x = 200 + hash(k * 2.7) * 680, y = G_BOT + sagAt(x, b) + 0.35 * u * u, s = 2 + 3 * hash(k * 3.1);
        return <rect key={k} x={x - s / 2} y={y - s / 2} width={s} height={s} fill={k % 3 ? "#dffbf6" : "#ffd28a"} opacity={0.8 * (1 - u / 40)} transform={`rotate(${u * 20 + k * 40} ${x} ${y})`} />;
      })}
    </g>
  );
};
