// THEY PULLED HIM BACK. WORLD agent. A wide dusk field in 2.5D (mud, puddles, drag marks, dry grass, low clouds), the GIANT
// SLINGSHOT (two "dead trees" = its arms + the pale band to the pouch at the hero's back), the flight sky warming to gold,
// the gold city + the rooftop at sunrise. 2.5D like skip/world.tsx: ground things are authored on the figure plane and drawn
// at a depth q by scaling about a vanishing point (camera centre x, horizon HZ), so they swing with the camera (parallax).
// Colour = meaning: GOLD only for the city / the sunrise / the flight light. Everything else B&W. Pure function of t.
import React from "react";
import { clamp, ease, hash, lerp, noise1 } from "../../kit/core";
import { BG, CITY, EXIT, FILM, FORK, GOLD, GROUND_Y, HERO_X, LAUNCH_V, PULLERS, RED, RELEASE, SLING, STAKE, TENSION, T, bandRedAt, cam, humAt, launchPouch, u, w2s } from "./tl";
/** v2 beats (tl.T): the shot, the cut back to the field, the twang */
const FIRE = T.FIRE[0], FIELD_AT = T.FIELD[0], TWANG = 648, POP_AT = RELEASE;
import { pouchOnBack } from "./cast";

const TAU = Math.PI * 2;
const f1 = (n: number) => n.toFixed(1);
type Pt = [number, number];
const pts = (p: Pt[]) => p.map(([x, y]) => `${f1(x)},${f1(y)}`).join(" ");
const wrap = (t: number) => ((t % FILM) + FILM) % FILM;
const hx = (c: string) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
const mix = (a: string, b: string, k: number) => { const A = hx(a), B = hx(b), q = clamp(k); return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], q))).join(",")})`; };

/** the far horizon (world y); the field recedes from GROUND_Y to it */
export const HZ = 1150;
/** chest height of the pouch on the hero's back */
export const POUCH_Y = GROUND_Y - 150;

// ---------------------------------------------------------------- timeline helpers
const ip = (keys: [number, number][], t: number) => {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) {
    const [a, A] = keys[i], [b, B] = keys[i + 1];
    if (t < b) return lerp(A, B, ease.inOut((t - a) / (b - a)));
  }
  return keys[keys.length - 1][1];
};
export const heroXAt = (t: number) => ip(HERO_X, wrap(t));
const tensionAt = (t: number) => { t = wrap(t); return t < FIRE ? ip(TENSION, t) : 0; };
/** min x the hero has been dragged to by t (for the drag marks) */
const minHeroX = (t: number) => { t = wrap(t); let m = heroXAt(Math.min(t, FIRE - 1)); for (const [f, x] of HERO_X) if (f <= t) m = Math.min(m, x); return m; };
const fieldTime = (t: number) => { t = wrap(t); return t < FIRE + 30 || t >= FIELD_AT; };

/** the arm tops lean toward the pouch with tension, spring and shiver after the shot */
const armLean = (t: number) => {
  t = wrap(t);
  const strain = (f: number) => -16 * tensionAt(f) / 100 - 10 * bandRedAt(f); // wood strain: the tops bend toward the pouch
  if (t < RELEASE) return strain(t) + 0.7 * humAt(t) * Math.sin(t * 2.9);
  if (t < FIELD_AT) { const s = t - RELEASE; return strain(RELEASE - 0.01) * Math.exp(-s / 7) * Math.cos(s * 0.95); } // spring back + damped shiver
  const s = t - FIELD_AT, s2 = t - TWANG;
  return 3 * Math.exp(-s / 20) * Math.sin(s * 0.5) + (s2 >= 0 ? 5 * Math.exp(-s2 / 5) * Math.sin(s2 * 2.6) : 0);
};
const armTops = (t: number): [Pt, Pt] => { const l = armLean(t); return [[SLING.nearArmX + l, SLING.armTopY], [SLING.farArmX + l * 0.9, SLING.armTopY - 6]]; };

/** the empty pouch after EXIT: leaves the fork with LAUNCH_V, overshoots, decelerates, swings back (damped spring) + settles a little lower */
const SW_W = TAU / 12, SW_D = 9;
const emptySwing = (s: number): Pt => {
  const e = Math.exp(-s / SW_D) * Math.sin(SW_W * s) / SW_W;
  return [FORK.x + LAUNCH_V.x * e, FORK.y + LAUNCH_V.y * e + 30 * (1 - Math.exp(-s / 8))];
};
/** where the band ends: the pouch (on the hero's back until FIRE 360, then empty and swinging) */
export const pouchAt = (t: number): Pt => {
  t = wrap(t);
  if (t < RELEASE) { const q = pouchOnBack(t); return [q.x, q.y]; } // the band meets the pouch drawn on his back (= MAXPULL 345-352)
  if (t < EXIT) { const q = launchPouch(t); return [q.x, q.y]; }
  if (t < FIELD_AT) return emptySwing(t - EXIT);
  const s = t - FIELD_AT, s2 = t - TWANG;
  const sw = 70 * Math.exp(-s / 22) * Math.sin(s * TAU / 19 + 0.6);
  const kick = s2 >= 0 ? 14 * Math.exp(-s2 / 4) * Math.sin(s2 * 2.2) : 0;
  return [FORK.x + sw + kick, FORK.y + 30 + Math.abs(sw) * 0.18];
};

// ---------------------------------------------------------------- perspective
type VP = { x: number; y: number };
const vpAt = (t: number): VP => ({ x: cam(t).cx, y: HZ });
const depthT = (vp: VP, q: number) => `translate(${f1(vp.x)} ${f1(vp.y)}) scale(${q.toFixed(4)}) translate(${f1(-vp.x)} ${f1(-vp.y)})`;
const Dg: React.FC<{ vp: VP; q: number; op?: number; children: React.ReactNode }> = ({ vp, q, op, children }) => (
  <g transform={depthT(vp, q)} opacity={op}>{children}</g>
);
/** x-only parallax for the sky (clouds, birds): factor p (0 = fixed to the screen, 1 = world) */
const Px: React.FC<{ t: number; p: number; children: React.ReactNode }> = ({ t, p, children }) => {
  const c = cam(t);
  return <g transform={`translate(${f1(c.cx * (1 - p))} ${f1((c.cy - 1200) * (1 - p) * 0.6)})`}>{children}</g>;
};
const view = (t: number) => { const c = cam(t); return { x0: c.cx - 540 / c.k - 40, x1: c.cx + 540 / c.k + 40, y0: c.cy - 960 / c.k - 40, y1: c.cy + 960 / c.k + 40 }; };
/** 0 on the field, 1 at the city: the sky warms as the camera travels right */
const warmAt = (t: number) => { t = wrap(t); if (t >= FIELD_AT) return 0; return clamp((cam(t).cx - 1000) / 1700); };

type BoxC = { front: string; top: string; side: string; edge?: string };
const prj = (vp: VP, x: number, y: number, q: number): Pt => [vp.x + (x - vp.x) * q, vp.y + (y - vp.y) * q];
const Box: React.FC<{ vp: VP; x0: number; x1: number; y0: number; y1: number; qN: number; qF: number; c: BoxC }> = ({ vp, x0, x1, y0, y1, qN, qF, c }) => {
  const a = prj(vp, x0, y0, qN), b = prj(vp, x1, y0, qN), bf = prj(vp, x1, y0, qF), af = prj(vp, x0, y0, qF);
  const a2 = prj(vp, x0, y1, qN), b2 = prj(vp, x1, y1, qN), bf2 = prj(vp, x1, y1, qF), af2 = prj(vp, x0, y1, qF);
  return (
    <g>
      {vp.x > x1 && <polygon points={pts([b, bf, bf2, b2])} fill={c.side} />}
      {vp.x < x0 && <polygon points={pts([a, af, af2, a2])} fill={c.side} />}
      {y0 > vp.y && <polygon points={pts([a, b, bf, af])} fill={c.top} />}
      <rect x={a[0]} y={a[1]} width={b[0] - a[0]} height={a2[1] - a[1]} fill={c.front} />
      {c.edge && <rect x={a[0]} y={a[1] - 1} width={b[0] - a[0]} height={2.5} fill={c.edge} opacity={0.85} />}
    </g>
  );
};

// ---------------------------------------------------------------- defs
export const WorldDefs: React.FC = () => (
  <defs>
    <linearGradient id="sl-w-sky" gradientUnits="userSpaceOnUse" x1="0" y1={HZ - 1500} x2="0" y2={HZ}>
      <stop offset="0" stopColor="#040506" /><stop offset="0.55" stopColor="#0d0f13" /><stop offset="0.85" stopColor="#1d2025" /><stop offset="1" stopColor="#3a3c40" />
    </linearGradient>
    <linearGradient id="sl-w-skywarm" gradientUnits="userSpaceOnUse" x1="0" y1={HZ - 1500} x2="0" y2={HZ}>
      <stop offset="0" stopColor="#1a1712" /><stop offset="0.5" stopColor="#5a4520" /><stop offset="0.85" stopColor="#c98f35" /><stop offset="1" stopColor="#ffd77a" />
    </linearGradient>
    <linearGradient id="sl-w-ground" gradientUnits="userSpaceOnUse" x1="0" y1={HZ} x2="0" y2={2300}>
      <stop offset="0" stopColor="#3b3b3d" /><stop offset="0.04" stopColor="#262628" /><stop offset="0.3" stopColor="#1c1b1c" /><stop offset="0.6" stopColor="#131213" /><stop offset="1" stopColor="#09090a" />
    </linearGradient>
    <linearGradient id="sl-w-mist" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#a4a7ad" stopOpacity="0" /><stop offset="0.5" stopColor="#a4a7ad" stopOpacity="0.22" /><stop offset="1" stopColor="#a4a7ad" stopOpacity="0" /></linearGradient>
    <linearGradient id="sl-w-goldmist" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={GOLD} stopOpacity="0" /><stop offset="0.4" stopColor={GOLD} stopOpacity="0.3" /><stop offset="1" stopColor="#7a5a22" stopOpacity="0.1" /></linearGradient>
    <radialGradient id="sl-w-glow"><stop offset="0" stopColor="#ffe09a" stopOpacity="0.75" /><stop offset="0.25" stopColor={GOLD} stopOpacity="0.35" /><stop offset="0.6" stopColor="#c98f35" stopOpacity="0.1" /><stop offset="1" stopColor="#c98f35" stopOpacity="0" /></radialGradient>
    <radialGradient id="sl-w-sun"><stop offset="0" stopColor="#fffaf0" /><stop offset="0.55" stopColor="#fff1c8" /><stop offset="1" stopColor="#ffd77a" /></radialGradient>
    <radialGradient id="sl-w-shadow"><stop offset="0" stopColor="#000" stopOpacity="0.75" /><stop offset="0.6" stopColor="#000" stopOpacity="0.3" /><stop offset="1" stopColor="#000" stopOpacity="0" /></radialGradient>
    <radialGradient id="sl-w-white"><stop offset="0" stopColor="#fff" stopOpacity="0.18" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
    <linearGradient id="sl-w-puddle" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#56595f" /><stop offset="1" stopColor="#2a2c30" /></linearGradient>
    <linearGradient id="sl-w-bark" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#0a0908" /><stop offset="0.35" stopColor="#24211d" /><stop offset="0.6" stopColor="#1a1815" /><stop offset="1" stopColor="#070706" /></linearGradient>
    <linearGradient id="sl-w-barkfar" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#060605" /><stop offset="0.4" stopColor="#15130f" /><stop offset="1" stopColor="#050504" /></linearGradient>
    <linearGradient id="sl-w-facade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2a2620" /><stop offset="0.4" stopColor="#16140f" /><stop offset="1" stopColor="#09090a" /></linearGradient>
    <linearGradient id="sl-w-ray" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#ffe6a8" stopOpacity="0.32" /><stop offset="1" stopColor="#ffe6a8" stopOpacity="0" /></linearGradient>
    <radialGradient id="sl-w-vig" cx="0.5" cy="0.5" r="0.72">
      <stop offset="0.5" stopColor="#000" stopOpacity="0" /><stop offset="0.82" stopColor="#000" stopOpacity="0.4" /><stop offset="1" stopColor="#000" stopOpacity="0.8" />
    </radialGradient>
    <radialGradient id="sl-w-bloom"><stop offset="0" stopColor="#ffe3a0" stopOpacity="0.55" /><stop offset="0.35" stopColor={GOLD} stopOpacity="0.2" /><stop offset="1" stopColor={GOLD} stopOpacity="0" /></radialGradient>
    <filter id="sl-w-soft" x="-0.5" y="-0.5" width="2" height="2"><feGaussianBlur stdDeviation="6" /></filter>
  </defs>
);

// ---------------------------------------------------------------- sky
const Cloud: React.FC<{ x: number; y: number; w: number; s: number; fill: string; rim?: string; op?: number }> = ({ x, y, w, s, fill, rim, op = 1 }) => {
  const n = 6;
  return (
    <g opacity={op}>
      {Array.from({ length: n }, (_, i) => {
        const cx = x - w / 2 + (i + 0.5) * (w / n) + (hash(s + i * 3.1) - 0.5) * 30, r = w * (0.12 + 0.1 * hash(s + i * 7.3)) * (1 - Math.abs(i - (n - 1) / 2) / n);
        return <ellipse key={i} cx={cx} cy={y - r * 0.35} rx={r * 1.5} ry={r * 0.75} fill={fill} />;
      })}
      <ellipse cx={x} cy={y} rx={w * 0.55} ry={w * 0.06} fill={fill} />
      {rim && <ellipse cx={x + w * 0.05} cy={y + w * 0.045} rx={w * 0.36} ry={w * 0.012} fill={rim} opacity={0.4} />}
    </g>
  );
};
type CL = { x: number; y: number; w: number };
const CLOUDS_FAR: CL[] = Array.from({ length: 14 }, (_, i) => ({ x: -800 + i * 420 + hash(i * 1.7) * 200, y: 820 + hash(i * 2.3) * 220, w: 380 + hash(i * 3.9) * 260 }));
const CLOUDS_MID: CL[] = Array.from({ length: 12 }, (_, i) => ({ x: -400 + i * 470 + hash(i * 4.1) * 250, y: 560 + hash(i * 5.3) * 380, w: 300 + hash(i * 6.7) * 240 }));
const CLOUDS_NEAR: CL[] = Array.from({ length: 10 }, (_, i) => ({ x: 600 + i * 520 + hash(i * 8.3) * 260, y: 380 + hash(i * 9.1) * 620, w: 260 + hash(i * 2.9) * 220 }));

const Sky: React.FC<{ t: number }> = ({ t }) => {
  const v = view(t), wk = warmAt(t), tt = wrap(t);
  const sunUp = tt >= FIRE && tt < FIELD_AT ? ease.out(u(tt, 400, 599)) : 0;
  const sunX = CITY.x0 + 470, sunY = lerp(1150, 960, sunUp);
  const cloudFill = mix("#17191d", "#3b2e1c", wk), rimFar = wk > 0.05 ? mix("#2c2f34", GOLD, wk) : "#2c2f34";
  return (
    <g>
      <rect x={v.x0} y={v.y0} width={v.x1 - v.x0} height={v.y1 - v.y0} fill="url(#sl-w-sky)" />
      {wk > 0.01 && <rect x={v.x0} y={v.y0} width={v.x1 - v.x0} height={v.y1 - v.y0} fill="url(#sl-w-skywarm)" opacity={wk} />}
      {/* the sunrise over the real city */}
      {wk > 0.2 && (
        <g opacity={clamp((wk - 0.2) / 0.5)}>
          <ellipse cx={sunX} cy={sunY} rx={1300} ry={900} fill="url(#sl-w-glow)" opacity={0.8} />
          <g transform={`translate(${sunX} ${sunY}) rotate(${f1(tt * 0.06)})`}>
            {Array.from({ length: 14 }, (_, i) => {
              const a = (i / 14) * 360 + hash(i * 3.3) * 10, L = 900 + hash(i * 1.9) * 700, wdt = 30 + hash(i * 7.1) * 50;
              return <polygon key={i} transform={`rotate(${f1(a)})`} points={pts([[60, -6], [L, -wdt], [L, wdt], [60, 6]])} fill="url(#sl-w-ray)" opacity={0.35 + 0.35 * Math.sin(tt * 0.05 + i)} />;
            })}
          </g>
          <circle cx={sunX} cy={sunY} r={78} fill="url(#sl-w-sun)" />
          <circle cx={sunX} cy={sunY} r={160} fill="url(#sl-w-white)" />
        </g>
      )}
      <Px t={t} p={0.25}>{CLOUDS_FAR.map((c, i) => <Cloud key={i} x={c.x} y={c.y} w={c.w} s={i * 11} fill={mix("#121418", "#4a3a20", wk)} rim={rimFar} op={0.85} />)}</Px>
      <Px t={t} p={0.5}>{CLOUDS_MID.map((c, i) => <Cloud key={i} x={c.x} y={c.y} w={c.w} s={i * 17 + 5} fill={cloudFill} rim={wk > 0.05 ? mix("#33363c", "#ffd98a", wk) : "#2a2d32"} op={0.9} />)}</Px>
    </g>
  );
};

// ---------------------------------------------------------------- the far gold city on the horizon (the goal, visible from frame 0)
const FAR_CITY_X = 1460;
const FAR_TOWERS = Array.from({ length: 15 }, (_, i) => {
  const w = 34 + hash(i * 2.1) * 50, h = 90 + hash(i * 3.7) * 300 * (1 - Math.abs(i - 7) / 10);
  return { x: FAR_CITY_X - 400 + i * 54 + hash(i * 5.9) * 16, w, h };
});
const FarCity: React.FC<{ t: number; vp: VP }> = ({ t, vp }) => {
  const tt = wrap(t), op = tt >= FIRE && tt < FIELD_AT ? 1 - u(tt, 386, 422) : 1;
  if (op <= 0.001) return null;
  const tw = (i: number) => 0.6 + 0.4 * Math.sin(tt * 0.08 + i * 1.7);
  return (
    <Dg vp={vp} q={0.25} op={op}>
      <ellipse cx={FAR_CITY_X} cy={HZ - 40} rx={1500} ry={620} fill="url(#sl-w-glow)" opacity={0.9} />
      <ellipse cx={FAR_CITY_X} cy={HZ - 10} rx={700} ry={140} fill="#ffe7a8" opacity={0.18} filter="url(#sl-w-soft)" />
      {FAR_TOWERS.map((b, i) => <rect key={i} x={b.x} y={HZ - b.h} width={b.w} height={b.h} fill={mix("#5a4116", "#2c2010", hash(i))} />)}
      {FAR_TOWERS.map((b, i) => (
        <g key={`w${i}`}>
          {Array.from({ length: Math.floor(b.h / 26) }, (_, r) => Array.from({ length: Math.max(1, Math.floor(b.w / 16)) }, (_, c) => (
            hash(i * 31 + r * 7 + c) > 0.45 ? <rect key={`${r}_${c}`} x={b.x + 5 + c * 16} y={HZ - b.h + 10 + r * 26} width={8} height={11} fill={GOLD} opacity={0.7 * tw(i + r)} /> : null
          )))}
        </g>
      ))}
      <rect x={FAR_CITY_X - 460} y={HZ - 6} width={920} height={12} fill={GOLD} opacity={0.45} />
    </Dg>
  );
};

// ---------------------------------------------------------------- the field
const Hills: React.FC<{ vp: VP }> = ({ vp }) => {
  const P: Pt[] = [[-6000, HZ + 10]];
  for (let i = 0; i <= 60; i++) { const x = -6000 + i * 250; P.push([x, HZ - 40 - 70 * (0.5 + 0.5 * noise1(i * 0.45, 3)) - 30 * hash(i * 9.1)]); }
  P.push([9000, HZ + 10]);
  return <Dg vp={vp} q={0.3}><polygon points={pts(P)} fill="#141518" /></Dg>;
};
const FarTree: React.FC<{ x: number; h: number; s: number }> = ({ x, h, s }) => (
  <g stroke="#0e0f11" strokeLinecap="round" fill="none">
    <path d={`M${x} ${GROUND_Y} L${x + 4} ${GROUND_Y - h}`} strokeWidth={10} />
    {[0.45, 0.62, 0.78].map((k, i) => { const d = (hash(s + i) > 0.5 ? 1 : -1) * (30 + 40 * hash(s * 3 + i)); return <path key={i} d={`M${x + 2} ${GROUND_Y - h * k} q${d * 0.5} ${-20} ${d} ${-50 - 30 * hash(s + i * 5)}`} strokeWidth={5} />; })}
  </g>
);
const Tuft: React.FC<{ x: number; y: number; s: number; t: number; h: number; col: string; sw?: number }> = ({ x, y, s, t, h, col, sw = 2.2 }) => {
  const n = 5 + Math.floor(hash(s) * 4), wind = 0.1 * noise1(t / 26 + s, 2) + 0.05;
  return (
    <g stroke={col} strokeWidth={sw} strokeLinecap="round" fill="none">
      {Array.from({ length: n }, (_, i) => {
        const a = -Math.PI / 2 + (i / (n - 1) - 0.5) * 1.1 + (hash(s + i) - 0.5) * 0.3 + wind * (0.6 + hash(s * 2 + i)), L = h * (0.55 + 0.45 * hash(s * 3 + i));
        const ex = x + Math.cos(a) * L, ey = y + Math.sin(a) * L, mx = x + Math.cos(a - wind) * L * 0.5, my = y + Math.sin(a - wind) * L * 0.5;
        return <path key={i} d={`M${f1(x + (i - n / 2) * 1.5)} ${f1(y)} Q${f1(mx)} ${f1(my)} ${f1(ex)} ${f1(ey)}`} />;
      })}
    </g>
  );
};
type GItem = { x: number; q: number; s: number };
const PUDDLES: GItem[] = Array.from({ length: 26 }, (_, i) => ({ x: -1400 + hash(i * 3.3) * 4300, q: 0.3 + hash(i * 7.7) * 0.85, s: i }));
const BLOTCH: GItem[] = Array.from({ length: 70 }, (_, i) => ({ x: -1500 + hash(i * 1.3 + 9) * 4500, q: 0.22 + Math.pow(hash(i * 4.9 + 2), 0.8) * 1.2, s: i }));
const TUFTS: GItem[] = Array.from({ length: 46 }, (_, i) => ({ x: -1500 + hash(i * 2.7 + 4) * 4400, q: 0.3 + hash(i * 6.1 + 1) * 0.6, s: i * 5 }));
const PUDDLE_SKIP = (x: number) => x > 380 && x < 700; // keep the drag strip clean

const Puddle: React.FC<{ g: GItem; t: number }> = ({ g, t }) => {
  const rx = 50 + hash(g.s * 2.1) * 110, ry = rx * 0.13 * g.q, y = GROUND_Y + 4;
  const rip = (k: number) => { const ph = ((t / 34 + hash(g.s * 5 + k)) % 1); return { r: ph, o: (1 - ph) * 0.4 }; };
  return (
    <g>
      <ellipse cx={g.x} cy={y + 2} rx={rx + 8} ry={ry + 3} fill="#0b0b0c" opacity={0.6} />
      <ellipse cx={g.x} cy={y} rx={rx} ry={ry} fill="url(#sl-w-puddle)" />
      <ellipse cx={g.x - rx * 0.2} cy={y - ry * 0.3} rx={rx * 0.55} ry={Math.max(1, ry * 0.18)} fill="#8a8e95" opacity={0.35} />
      {[0, 1].map((k) => { const r = rip(k), px = g.x + (hash(g.s * 9 + k + Math.floor(t / 34 + hash(g.s * 5 + k))) - 0.5) * rx; return <ellipse key={k} cx={px} cy={y} rx={4 + r.r * 30} ry={(4 + r.r * 30) * 0.13 * g.q * 2} fill="none" stroke="#b9bdc3" strokeWidth={1.4} opacity={r.o} />; })}
    </g>
  );
};

/** max / min hero x over [t0, t] (sampled) */
const heroRange = (t0: number, t: number) => { let lo = 1e9, hi = -1e9; for (let f = t0; f <= t; f += 2) { const x = heroXAt(f); lo = Math.min(lo, x); hi = Math.max(hi, x); } const x = heroXAt(t); return { lo: Math.min(lo, x), hi: Math.max(hi, x) }; };
const CLAW_END = 742; // his fingertips stop an inch from the trunk at the end of the crawl
const HAND_DX = CLAW_END - heroXAt(T.CRAWL[1]); // reaching hand ahead of the pouch (belly down, arm stretched)
const CLAW = { t0: T.CRAWL[0], t1: T.CRAWL[1], x0: heroXAt(T.CRAWL[0]) + HAND_DX, x1: CLAW_END };
/** the hero's drag marks: heel furrows (deepening over the struggle), the belly smear + CLAW MARKS of the crawl, the finger slip */
const DragMarks: React.FC<{ t: number }> = ({ t }) => {
  const tt = wrap(t), deep = tt < FIRE ? 0.35 + 0.65 * ease.inOut(u(tt, 0, 345)) : 1;
  const x0 = minHeroX(t) - 6, x1 = 650;
  const furrow = (y: number, wd: number, s: number) => {
    const N = 22, top: Pt[] = [], bot: Pt[] = [];
    for (let i = 0; i <= N; i++) { const x = lerp(x0, x1, i / N), w = wd * deep * (0.6 + 0.4 * (1 - i / N)) * (0.8 + 0.4 * hash(s + i)), yy = y + 2.5 * noise1(i * 0.7, s); top.push([x, yy - w * 0.5]); bot.push([x, yy + w * 0.5]); }
    return (
      <g key={s}>
        <polygon points={pts([...top, ...bot.reverse()])} fill="#070707" opacity={0.85} />
        <polyline points={pts(top.map(([x, y2]) => [x, y2 - 1.5] as Pt))} fill="none" stroke="#5c5d61" strokeWidth={1.6} opacity={0.55 * deep} />
      </g>
    );
  };
  // belly smear: everywhere his body slid since he fell (112)
  const fell = tt >= CLAW.t0 ? heroRange(CLAW.t0, Math.min(tt, FIRE - 1)) : null;
  const handX = tt < CLAW.t0 ? -1e9 : tt < CLAW.t1 ? heroXAt(tt) + HAND_DX : CLAW.x1 + 3;
  const claws = [] as React.ReactNode[];
  for (let i = 0, x = CLAW.x0; x <= CLAW.x1; i++, x += 22 + 6 * hash(i * 3.7)) {
    if (handX < x) break;
    const fresh = clamp((handX - x) / 30), L = (18 + 10 * hash(i * 1.9)) * fresh;
    claws.push(
      <g key={i}>
        {[0, 1, 2, 3].map((j) => { const y = GROUND_Y - 6 + j * 4 + hash(i * 5 + j) * 1.5, xs = x + j * 1.5; return (
          <g key={j}>
            <line x1={xs} y1={y} x2={xs - L} y2={y + 1} stroke="#050505" strokeWidth={2.4} strokeLinecap="round" />
            <line x1={xs} y1={y - 1.6} x2={xs - L} y2={y - 0.6} stroke="#6a6b6f" strokeWidth={0.9} opacity={0.6} />
          </g>); })}
        <ellipse cx={x + 3} cy={GROUND_Y + 1} rx={4} ry={6} fill="#2c2b2a" opacity={0.8} />
      </g>,
    );
  }
  // finger slip: the noose rips him back, his four fingers rake long lines from the trunk back to where he stops
  const slip = tt >= T.NOOSE[1] - 10 ? heroXAt(Math.min(tt, FIRE - 1)) + HAND_DX : null;
  return (
    <g>
      {furrow(GROUND_Y - 4, 7, 1)}
      {furrow(GROUND_Y + 10, 9, 7)}
      {fell && <polygon points={pts([[fell.lo - 30, GROUND_Y - 4], [fell.hi + 20, GROUND_Y - 2], [fell.hi + 30, GROUND_Y + 8], [fell.lo - 40, GROUND_Y + 10]])} fill="#060606" opacity={0.55} />}
      {claws}
      {slip !== null && slip < CLAW.x1 && [0, 1, 2, 3].map((j) => { const y = GROUND_Y - 5 + j * 4; return (
        <g key={`s${j}`}>
          <path d={`M${f1(CLAW.x1 + 2 - j)} ${y} Q${f1((CLAW.x1 + slip) / 2)} ${f1(y + 2 + noise1(j, 4) * 2)} ${f1(slip)} ${f1(y + 1)}`} stroke="#040404" strokeWidth={2.2} fill="none" strokeLinecap="round" />
          <path d={`M${f1(CLAW.x1 + 2 - j)} ${y - 1.6} Q${f1((CLAW.x1 + slip) / 2)} ${f1(y + 0.4)} ${f1(slip)} ${f1(y - 0.6)}`} stroke="#66676b" strokeWidth={0.8} fill="none" opacity={0.5} />
        </g>); })}
      {/* heel dig ridges where he dug in */}
      {[[610, 90], [600, 102]].map(([x, f], i) => tt >= f ? <path key={i} d={`M${x - 8} ${GROUND_Y + 12} q10 -14 22 0`} fill="#2a2a2b" stroke="#4a4b4e" strokeWidth={1.2} /> : null)}
    </g>
  );
};

const Field: React.FC<{ t: number; vp: VP }> = ({ t, vp }) => {
  const v = view(t);
  return (
    <g>
      <rect x={v.x0} y={HZ} width={v.x1 - v.x0} height={Math.max(10, v.y1 - HZ)} fill="url(#sl-w-ground)" />
      <Hills vp={vp} />
      <Dg vp={vp} q={0.38}>{[-900, -500, 140, 2400, 3000].map((x, i) => <FarTree key={i} x={x} h={230 + 120 * hash(i * 3.1)} s={i * 7} />)}</Dg>
      {/* horizon mist */}
      <rect x={v.x0} y={HZ - 70} width={v.x1 - v.x0} height={150} fill="url(#sl-w-mist)" />
      {BLOTCH.map((g) => (
        <Dg key={`b${g.s}`} vp={vp} q={g.q}>
          <ellipse cx={g.x} cy={GROUND_Y + 2} rx={40 + 120 * hash(g.s * 2.3)} ry={(40 + 120 * hash(g.s * 2.3)) * 0.1 * g.q} fill={hash(g.s * 5.1) > 0.5 ? "#0c0c0d" : "#2f3033"} opacity={0.5} />
        </Dg>
      ))}
      {PUDDLES.filter((g) => !(PUDDLE_SKIP(g.x) && g.q > 0.8)).map((g) => <Dg key={`p${g.s}`} vp={vp} q={g.q}><Puddle g={g} t={t} /></Dg>)}
      {TUFTS.map((g) => <Dg key={`t${g.s}`} vp={vp} q={g.q}><Tuft x={g.x} y={GROUND_Y} s={g.s} t={t} h={36 + 30 * hash(g.s)} col={mix("#34353a", "#4b4c50", hash(g.s * 3))} sw={3} /></Dg>)}
      {/* low ground mist drifting */}
      <g opacity={0.6}>
        {[0, 1, 2].map((i) => <ellipse key={i} cx={((i * 900 + t * (1.2 + i * 0.4)) % 3000) - 900} cy={GROUND_Y - 30 + i * 12} rx={700} ry={50} fill="#9a9ea5" opacity={0.06} />)}
      </g>
      <DragMarks t={t} />
      {warmAt(t) > 0.01 && <rect x={v.x0} y={HZ - 70} width={v.x1 - v.x0} height={Math.max(10, v.y1 - HZ + 70)} fill="url(#sl-w-goldmist)" opacity={0.7 * warmAt(t)} />}
    </g>
  );
};

// ---------------------------------------------------------------- the giant slingshot
const Twig: React.FC<{ x: number; y: number; a: number; L: number; w: number; col: string; s: number }> = ({ x, y, a, L, w, col, s }) => {
  const ex = x + Math.cos(a) * L, ey = y + Math.sin(a) * L, mx = x + Math.cos(a + 0.25) * L * 0.5, my = y + Math.sin(a + 0.25) * L * 0.5;
  const b = a + (hash(s) > 0.5 ? 0.7 : -0.7), bx = mx + Math.cos(b) * L * 0.4, by = my + Math.sin(b) * L * 0.4;
  return (
    <g stroke={col} strokeLinecap="round" fill="none">
      <path d={`M${f1(x)} ${f1(y)} Q${f1(mx)} ${f1(my)} ${f1(ex)} ${f1(ey)}`} strokeWidth={w} />
      <path d={`M${f1(mx)} ${f1(my)} L${f1(bx)} ${f1(by)}`} strokeWidth={w * 0.55} />
    </g>
  );
};
/** one arm: a tapered bark limb from the fork to the (leaning) top, with a broken stump top + rope lashing */
const Arm: React.FC<{ x0: number; top: Pt; w0: number; w1: number; fill: string; line: string; s: number }> = ({ x0, top, w0, w1, fill, line, s }) => {
  const y0 = SLING.forkY + 30, N = 10, L: Pt[] = [], R: Pt[] = [];
  for (let i = 0; i <= N; i++) {
    const k = i / N, cx = lerp(x0, top[0], ease.inOut(k)) + 6 * noise1(k * 3, s), cy = lerp(y0, top[1], k), w = lerp(w0, w1, k);
    L.push([cx - w / 2, cy]); R.push([cx + w / 2, cy]);
  }
  const tp = L[N], tq = R[N];
  const stump: Pt[] = [tp, [tp[0] + 4, tp[1] - 16], [tp[0] + w1 * 0.4, tp[1] - 8], [tp[0] + w1 * 0.6, tp[1] - 22], [tq[0], tq[1] - 6], tq];
  return (
    <g>
      <polygon points={pts([...L, ...stump.slice(1, -1), ...R.reverse()])} fill={fill} />
      {Array.from({ length: 9 }, (_, i) => {
        const k = 0.08 + i * 0.1, cx = lerp(x0, top[0], ease.inOut(k)) + 6 * noise1(k * 3, s), cy = lerp(y0, top[1], k), w = lerp(w0, w1, k);
        return <path key={i} d={`M${f1(cx - w * 0.3 + hash(s + i) * 6)} ${f1(cy)} l${f1(2 * (hash(s * 2 + i) - 0.5))} ${f1(-14 - 12 * hash(s + i * 3))}`} stroke={line} strokeWidth={1.6} opacity={0.6} />;
      })}
      {/* rope lashing where the band is tied */}
      {[0, 1, 2].map((i) => <rect key={i} x={tp[0] - 2} y={tp[1] + 16 + i * 7} width={tq[0] - tp[0] + 4} height={4} rx={2} fill="#6b665c" opacity={0.85} />)}
    </g>
  );
};
/** ground-level bark of the trunk (the "tree" he crawls to): bark plates, cracks, a knot, mud splashed up the base */
const TrunkBase: React.FC<{ cx: number }> = ({ cx }) => {
  const B = SLING.baseY, xl = (y: number) => lerp(cx - 32, cx - 48, clamp((y - (B - 40)) / 46)) + (y < B - 40 ? 2 * (B - 40 - y) / 200 : 0);
  return (
    <g>
      {Array.from({ length: 14 }, (_, i) => {
        const y0 = B - 8 - i * 17 - hash(i * 2.3) * 6, col = i % 3;
        return Array.from({ length: 4 }, (_, c) => {
          const x = xl(y0) + 6 + c * 15 + (col + i) % 2 * 6, h = 12 + hash(i * 7 + c) * 8;
          return <g key={`${i}_${c}`}><rect x={x} y={y0 - h} width={11} height={h} rx={3} fill="#2b2722" opacity={0.75} /><line x1={x + 0.5} y1={y0 - h + 2} x2={x + 0.5} y2={y0 - 1} stroke="#4c463d" strokeWidth={1.1} opacity={0.7} /></g>;
        });
      })}
      {[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M${f1(cx - 24 + i * 12)} ${B} q${f1(3 * (hash(i) - 0.5))} -40 ${f1(2 * (hash(i * 3) - 0.5))} ${f1(-80 - 60 * hash(i * 5))}`} stroke="#060505" strokeWidth={2} fill="none" />)}
      <ellipse cx={cx + 8} cy={B - 150} rx={10} ry={14} fill="#060505" /><ellipse cx={cx + 8} cy={B - 150} rx={14} ry={18} fill="none" stroke="#3b362f" strokeWidth={2.5} />
      <path d={`M${cx - 48} ${B + 6} L${cx - 34} ${B - 34} Q${cx} ${B - 22 - 10} ${cx + 34} ${B - 36} L${cx + 70} ${B + 6} Z`} fill="#1d1c1b" opacity={0.7} />
      {Array.from({ length: 9 }, (_, i) => <circle key={i} cx={cx - 34 + hash(i * 4.1) * 80} cy={B - 20 - hash(i * 6.3) * 40} r={1.5 + 3 * hash(i)} fill="#33312e" />)}
    </g>
  );
};
const Slingshot: React.FC<{ t: number }> = ({ t }) => {
  const [nt, ft] = armTops(t), cx = (SLING.nearArmX + SLING.farArmX) / 2;
  const trunk: Pt[] = [[cx - 48, SLING.baseY + 6], [cx - 32, SLING.baseY - 40], [cx - 28, SLING.forkY + 40], [cx - 36, SLING.forkY], [cx + 40, SLING.forkY], [cx + 30, SLING.forkY + 40], [cx + 36, SLING.baseY - 40], [cx + 70, SLING.baseY + 6]];
  return (
    <g>
      <ellipse cx={cx} cy={SLING.baseY + 6} rx={150} ry={20} fill="url(#sl-w-shadow)" />
      {/* the far arm (darker, a bit thinner) */}
      <Arm x0={cx + 14} top={ft} w0={40} w1={26} fill="url(#sl-w-barkfar)" line="#2a2722" s={3} />
      <Twig x={ft[0] + 8} y={SLING.armTopY + 90} a={-0.6} L={70} w={6} col="#0b0a09" s={2} />
      <polygon points={pts(trunk)} fill="url(#sl-w-bark)" />
      {Array.from({ length: 8 }, (_, i) => <path key={i} d={`M${f1(cx - 22 + hash(i * 3.1) * 44)} ${f1(SLING.baseY - 30 - i * 36)} l${f1(3 * (hash(i) - 0.5))} -22`} stroke="#3a362f" strokeWidth={1.8} opacity={0.6} />)}
      {/* roots */}
      <path d={`M${cx + 30} ${SLING.baseY - 8} q30 6 70 16`} stroke="#141210" strokeWidth={9} strokeLinecap="round" fill="none" />
      <TrunkBase cx={cx} />
      {/* the near arm */}
      <Arm x0={cx - 16} top={nt} w0={46} w1={30} fill="url(#sl-w-bark)" line="#3d3932" s={9} />
      <Twig x={nt[0] - 8} y={SLING.armTopY + 120} a={-2.5} L={80} w={7} col="#171512" s={5} />
      <Twig x={cx - 22} y={SLING.forkY + 120} a={-2.75} L={60} w={6} col="#151311" s={8} />
      <Twig x={cx + 30} y={SLING.forkY + 70} a={-0.35} L={55} w={6} col="#141210" s={1} />
    </g>
  );
};

/** the two pale strands (arm top -> pouch); visible faintly until the reveal, thinning as TENSION stretches them */
const bandVis = (t: number) => { const tt = wrap(t); return tt < FIRE ? ease.inOut(u(tt, T.REVEAL[0] + 4, T.REVEAL[1] + 2)) : 1; };
const Band: React.FC<{ t: number; part: "far" | "near" }> = ({ t, part }) => {
  const tt = wrap(t), [nt, ft] = armTops(t), P = pouchAt(t);
  const A: Pt = part === "far" ? [ft[0] + 10, ft[1] + 22] : [nt[0] + 6, nt[1] + 26];
  const dx = P[0] - A[0], dy = P[1] - A[1], d = Math.max(1, Math.hypot(dx, dy)), nx = -dy / d, ny = dx / d;
  const sag = tt >= EXIT ? clamp(1 - (d - 120) / 240) * 34 : 0;
  // release ring-out + the field twang: a low-mode wobble
  let vib = 0;
  if (tt >= EXIT && tt < EXIT + 30) vib = 10 * Math.exp(-(tt - EXIT) / 8) * Math.sin(tt * 3.1);
  if (tt >= TWANG) vib += 14 * Math.exp(-(tt - TWANG) / 5) * Math.sin((tt - TWANG) * 3.4 + (part === "far" ? 0.8 : 0));
  // the HUM at full stretch: a standing wave (2 + 3 nodes), phase flips every frame
  const hum = tt < RELEASE ? humAt(tt) : 0, fr = Math.round(tt), ph = part === "far" ? 1.3 : 0;
  const strand = (sgn: number) => {
    const N = 24, P2: Pt[] = [];
    for (let i = 0; i <= N; i++) {
      const k = i / N, bow = 4 * k * (1 - k);
      const w = hum * sgn * (Math.sin(2 * Math.PI * k) * Math.cos(fr * 2.6 + ph) + 0.6 * Math.sin(3 * Math.PI * k) * Math.cos(fr * 3.7 + ph * 2)) + vib * bow;
      P2.push([A[0] + dx * k + nx * w, A[1] + dy * k + ny * w + sag * bow]);
    }
    return `M${P2.map(([x, y]) => `${f1(x)} ${f1(y)}`).join(" L")}`;
  };
  const dPath = strand(1);
  const stretch = clamp((d - 150) / 470), wd = tt < EXIT ? lerp(13, 4.5, stretch) : 12;
  const red = bandRedAt(tt), vis = bandVis(t);
  const pale = part === "far" ? "#b9b2a4" : "#e2dccd", col = mix(mix("#1c1a17", pale, vis), RED, red);
  return (
    <g opacity={0.55 + 0.45 * vis}>
      {red > 0.6 && <path d={dPath} stroke={RED} strokeOpacity={0.45 * (red - 0.6) / 0.4} strokeWidth={wd + 16} fill="none" strokeLinecap="round" filter="url(#sl-w-soft)" />}
      <path d={dPath} stroke="#000" strokeOpacity={0.45} strokeWidth={wd + 4} fill="none" strokeLinecap="round" />
      {hum > 0 && <path d={strand(-1)} stroke={col} strokeOpacity={0.35} strokeWidth={wd * 0.8} fill="none" strokeLinecap="round" />}
      <path d={dPath} stroke={col} strokeWidth={wd} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d={dPath} stroke="#fff" strokeOpacity={(0.3 + 0.25 * red) * vis} strokeWidth={Math.max(1, wd * 0.22)} fill="none" strokeLinecap="round" transform="translate(0 -2)" />
      {tt >= TWANG && tt < FILM && <path d={`M${f1(A[0])} ${f1(A[1])} Q${f1((A[0] + P[0]) / 2 - nx * vib)} ${f1((A[1] + P[1]) / 2 - ny * vib + sag)} ${f1(P[0])} ${f1(P[1])}`} stroke={col} strokeOpacity={0.25} strokeWidth={wd * 0.7} fill="none" />}
    </g>
  );
};
/** the empty leather pouch after the shot */
const EmptyPouch: React.FC<{ t: number }> = ({ t }) => {
  const tt = wrap(t);
  if (tt < EXIT) return null;
  const [x, y] = pouchAt(t), p2 = pouchAt(t - 1), a = clamp((x - p2[0]) * 1.2, -35, 35);
  return (
    <g transform={`translate(${f1(x)} ${f1(y)}) rotate(${f1(a)})`}>
      <path d="M-30 -10 Q0 26 30 -10 L26 -16 Q0 10 -26 -16 Z" fill="#3a332b" stroke="#16130f" strokeWidth={2} />
      <path d="M-22 -8 Q0 14 22 -8" stroke="#6a5f50" strokeWidth={1.4} strokeDasharray="3 3" fill="none" />
    </g>
  );
};

// ---------------------------------------------------------------- the city + the rooftop
const CITY_BACK = Array.from({ length: 22 }, (_, i) => ({ x: CITY.x0 - 500 + i * 95 + hash(i * 3.3) * 40, w: 70 + hash(i * 5.1) * 70, top: 640 + hash(i * 7.9) * 420 }));
const CITY_MID = Array.from({ length: 12 }, (_, i) => ({ x: CITY.x0 - 260 + i * 150 + hash(i * 4.4) * 50, w: 110 + hash(i * 6.2) * 60, top: 860 + hash(i * 8.8) * 280 }));
const Windows: React.FC<{ x: number; y0: number; w: number; y1: number; s: number; t: number; cw?: number; ch?: number; op?: number }> = ({ x, y0, w, y1, s, t, cw = 14, ch = 20, op = 1 }) => {
  const cols = Math.max(1, Math.floor((w - 10) / (cw * 1.9))), rows = Math.max(1, Math.floor((y1 - y0 - 10) / (ch * 1.7)));
  const out: React.ReactNode[] = [];
  for (let r = 0; r < Math.min(rows, 26); r++) for (let c = 0; c < cols; c++) {
    const h = hash(s * 13 + r * 7.1 + c * 3.7);
    if (h < 0.35) continue;
    out.push(<rect key={`${r}_${c}`} x={x + 8 + c * cw * 1.9} y={y0 + 12 + r * ch * 1.7} width={cw} height={ch} fill={h > 0.8 ? "#fff0c4" : GOLD} opacity={op * (0.45 + 0.45 * h) * (0.85 + 0.15 * Math.sin(t * 0.07 + h * 9))} />);
  }
  return <g>{out}</g>;
};
const City: React.FC<{ t: number; vp: VP }> = ({ t, vp }) => {
  const tt = wrap(t), c = cam(t);
  if (tt >= FIELD_AT || c.cx < 1500) return null;
  const vb: VP = { x: c.cx, y: c.cy - 140 };
  const R = { x0: CITY.roofX - 170, x1: CITY.roofX + 190, y: CITY.roofY };
  const roofC: BoxC = { front: "url(#sl-w-facade)", top: "#3a342a", side: "#100f0c", edge: GOLD };
  const par: BoxC = { front: "#2a261f", top: "#6e5a33", side: "#14120e", edge: "#ffdf8f" };
  return (
    <g>
      <Dg vp={vp} q={0.55}>
        {CITY_BACK.map((b, i) => <g key={i}><rect x={b.x} y={b.top} width={b.w} height={5000 - b.top} fill={mix("#3a2e1a", "#1d170e", hash(i * 2.2))} /><rect x={b.x} y={b.top} width={b.w} height={3} fill={GOLD} opacity={0.6} /><Windows x={b.x} y0={b.top} w={b.w} y1={1500} s={i} t={t} cw={10} ch={14} op={0.6} /></g>)}
      </Dg>
      <rect x={c.cx - 3000} y={1050} width={6000} height={500} fill="url(#sl-w-goldmist)" opacity={0.8} />
      <Dg vp={vp} q={0.8}>
        {CITY_MID.map((b, i) => <g key={i}><rect x={b.x} y={b.top} width={b.w} height={5000 - b.top} fill={mix("#1e1912", "#100e0b", hash(i * 3.2))} /><rect x={b.x + b.w - 6} y={b.top} width={6} height={5000 - b.top} fill={GOLD} opacity={0.35} /><Windows x={b.x} y0={b.top} w={b.w} y1={2000} s={i + 40} t={t} op={0.85} /></g>)}
      </Dg>
      {/* the landing building */}
      <Box vp={vb} x0={R.x0} x1={R.x1} y0={R.y} y1={4000} qN={1.12} qF={0.86} c={roofC} />
      <Windows x={prj(vb, R.x0, R.y, 1.12)[0] + 6} y0={prj(vb, 0, R.y, 1.12)[1] + 30} w={(R.x1 - R.x0) * 1.12 - 10} y1={prj(vb, 0, 2700, 1.12)[1]} s={77} t={t} cw={18} ch={26} op={0.9} />
      {/* back parapet + side parapets */}
      <Box vp={vb} x0={R.x0} x1={R.x1} y0={R.y - 34} y1={R.y} qN={0.9} qF={0.86} c={par} />
      <Box vp={vb} x0={R.x0} x1={R.x0 + 16} y0={R.y - 34} y1={R.y} qN={1.12} qF={0.86} c={par} />
      <Box vp={vb} x0={R.x1 - 16} x1={R.x1} y0={R.y - 34} y1={R.y} qN={1.12} qF={0.86} c={par} />
      {/* roof props: a water tank on legs, a vent box, an antenna */}
      <g transform={depthT(vb, 0.9)}>
        {[R.x0 + 30, R.x0 + 82].map((x, i) => <rect key={i} x={x} y={R.y - 110} width={6} height={110} fill="#14120e" />)}
        <rect x={R.x0 + 22} y={R.y - 210} width={74} height={104} rx={8} fill="#1f1b15" />
        <path d={`M${R.x0 + 16} ${R.y - 208} L${R.x0 + 59} ${R.y - 250} L${R.x0 + 102} ${R.y - 208} Z`} fill="#18150f" />
        <rect x={R.x0 + 92} y={R.y - 210} width={4} height={104} fill={GOLD} opacity={0.55} />
        <line x1={R.x1 - 40} y1={R.y} x2={R.x1 - 40} y2={R.y - 230} stroke="#1a1712" strokeWidth={4} />
        <line x1={R.x1 - 56} y1={R.y - 180} x2={R.x1 - 24} y2={R.y - 180} stroke="#1a1712" strokeWidth={3} />
        <line x1={R.x1 - 52} y1={R.y - 205} x2={R.x1 - 28} y2={R.y - 205} stroke="#1a1712" strokeWidth={3} />
        <circle cx={R.x1 - 40} cy={R.y - 232} r={3.5} fill={GOLD} opacity={0.5 + 0.5 * Math.sin(tt * 0.3)} />
      </g>
      {/* the sun's warm wash on the roof top + long shadow pool under him */}
      <ellipse cx={CITY.roofX + 60} cy={R.y + 6} rx={200} ry={12} fill={GOLD} opacity={0.18} />
      <ellipse cx={CITY.roofX - 30} cy={R.y + 2} rx={70} ry={6} fill="url(#sl-w-shadow)" opacity={tt >= T.LAND[0] + 2 ? 1 : 0} />
    </g>
  );
};

/** birds over the city during the flight + the hold */
const Birds: React.FC<{ t: number }> = ({ t }) => {
  const tt = wrap(t);
  if (tt < FIRE + 30 || tt >= FIELD_AT) return null;
  return (
    <Px t={t} p={0.7}>
      {Array.from({ length: 7 }, (_, i) => {
        const x = 2900 + i * 46 + hash(i) * 30 + tt * 1.4, y = 760 + hash(i * 3.3) * 80 + 8 * Math.sin(tt * 0.12 + i), fl = Math.sin(tt * 0.6 + i * 1.3) * 7;
        return <path key={i} d={`M${f1(x - 12)} ${f1(y - fl)} Q${f1(x - 5)} ${f1(y - 3)} ${f1(x)} ${f1(y)} Q${f1(x + 5)} ${f1(y - 3)} ${f1(x + 12)} ${f1(y - fl)}`} stroke="#1a140b" strokeWidth={3} fill="none" strokeLinecap="round" />;
      })}
    </Px>
  );
};

/** everything behind the figures */
export const WorldBack: React.FC<{ t: number }> = ({ t }) => {
  const vp = vpAt(t), c = cam(t);
  return (
    <g>
      <rect x={c.cx - 3000} y={c.cy - 3000} width={6000} height={6000} fill={BG} />
      <Sky t={t} />
      <FarCity t={t} vp={vp} />
      <Field t={t} vp={vp} />
      <City t={t} vp={vp} />
      <Birds t={t} />
      {c.cx < 2300 && <><Band t={t} part="far" /><Slingshot t={t} /><Band t={t} part="near" /><EmptyPouch t={t} /></>}
    </g>
  );
};

// ---------------------------------------------------------------- foreground
type Splash = { t0: number; x: number; y: number; n: number; s: number; dir: number; dust?: boolean };
const SPLASHES: Splash[] = (() => {
  const L: Splash[] = [];
  const drag = (a: number, b: number, step: number, s: number, dx = 22) => { for (let f = a; f < b; f += step) L.push({ t0: f, x: heroXAt(f) + dx, y: GROUND_Y + 4, n: 6, s, dir: -1 }); };
  drag(0, 20, 3, 0.9); drag(102, 112, 2, 0.9); drag(205, 240, 3, 0.9); drag(240, 290, 10, 0.4);
  for (let f = 118; f < 195; f += 9) L.push({ t0: f, x: heroXAt(f) + HAND_DX, y: GROUND_Y + 2, n: 4, s: 0.4, dir: -0.6 }); // claw flicks
  L.push({ t0: 112, x: heroXAt(112), y: GROUND_Y + 6, n: 14, s: 1.2, dir: 0 }); // belly flop after MOCKED's yank
  L.push({ t0: 206, x: heroXAt(206) + HAND_DX, y: GROUND_Y + 4, n: 10, s: 0.9, dir: -1 }); // fingers ripped off the mud
  L.push({ t0: POP_AT, x: STAKE.x, y: GROUND_Y, n: 14, s: 1.1, dir: 0.4 });
  L.push({ t0: RELEASE, x: heroXAt(RELEASE - 1) + 30, y: GROUND_Y + 4, n: 10, s: 0.9, dir: 1 });
  PULLERS.forEach((p, i) => L.push({ t0: RELEASE + 4 + i * 7, x: p.x + 60, y: GROUND_Y + p.dy + 6, n: 18, s: 1.3 * (1 + p.dy / 1500), dir: 0.5 }));
  L.push({ t0: T.LAND[0], x: CITY.roofX, y: CITY.roofY + 2, n: 12, s: 0.9, dir: 0, dust: true });
  return L;
})();
const SplashFX: React.FC<{ t: number; sp: Splash; i: number }> = ({ t, sp, i }) => {
  const dt = wrap(t) - sp.t0, life = 16;
  if (dt < 0 || dt > life) return null;
  const k = dt / life, col = sp.dust ? "#a99c80" : "#2b2925";
  return (
    <g>
      <ellipse cx={sp.x} cy={sp.y} rx={(18 + 60 * ease.out(k)) * sp.s} ry={(5 + 9 * ease.out(k)) * sp.s} fill={sp.dust ? "#c9b98f" : "#0d0c0b"} opacity={(sp.dust ? 0.35 : 0.6) * (1 - k)} />
      {Array.from({ length: sp.n }, (_, j) => {
        const h1 = hash(i * 17.3 + j * 3.1), h2 = hash(i * 7.9 + j * 5.7), a = -Math.PI / 2 + (h1 - 0.5) * 2.0 + sp.dir * 0.7;
        const v = (5 + 9 * h2) * sp.s, x = sp.x + Math.cos(a) * v * dt, y = sp.y + Math.sin(a) * v * dt + 0.9 * dt * dt;
        if (y > sp.y + 14) return null;
        const r = (2.5 + 6 * hash(i + j * 9.1)) * sp.s * (1 - 0.4 * k);
        return <g key={j}><circle cx={x} cy={y} r={r} fill={col} opacity={sp.dust ? 0.5 * (1 - k) : 0.95} />{!sp.dust && <circle cx={x - r * 0.3} cy={y - r * 0.3} r={r * 0.35} fill="#6a6660" opacity={0.6} />}</g>;
      })}
    </g>
  );
};
const FRONT_TUFTS: GItem[] = Array.from({ length: 14 }, (_, i) => ({ x: -700 + i * 190 + hash(i * 4.4) * 120, q: 1.3 + hash(i * 2.2) * 0.35, s: 100 + i * 3 }));
const Rain: React.FC<{ t: number }> = ({ t }) => {
  const v = view(t), W2 = v.x1 - v.x0, H2 = v.y1 - v.y0, k = cam(t).k;
  return (
    <g stroke="#c9ced6" strokeLinecap="round">
      {Array.from({ length: 70 }, (_, i) => {
        const sp = 38 + 20 * hash(i * 2.3), y = v.y0 + ((hash(i * 5.7) * H2 + t * sp / k) % H2), x = v.x0 + ((hash(i * 9.1) * W2 - t * 6 / k) % W2 + W2) % W2, L = (26 + 22 * hash(i)) / k;
        return <line key={i} x1={x} y1={y} x2={x - L * 0.18} y2={y + L} strokeWidth={1.3 / k} opacity={0.08 + 0.1 * hash(i * 3.3)} />;
      })}
    </g>
  );
};
const NearClouds: React.FC<{ t: number }> = ({ t }) => {
  const tt = wrap(t);
  if (tt < FIRE || tt >= FIRE + 100) return null;
  const op = u(tt, FIRE + 4, FIRE + 18) * (1 - u(tt, 444, 458)), wk = warmAt(t);
  return (
    <Px t={t} p={1.35}>
      {CLOUDS_NEAR.map((c, i) => <Cloud key={i} x={c.x} y={c.y} w={c.w} s={i * 23 + 2} fill={mix("#26292e", "#6b552e", wk)} rim={mix("#3a3d43", "#ffe09a", wk)} op={0.55 * op} />)}
    </Px>
  );
};
/** in front of the figures: mud splashes, foreground grass, rain + mist on the field, near clouds in the flight */
export const WorldFront: React.FC<{ t: number }> = ({ t }) => {
  const vp = vpAt(t), field = fieldTime(t) && cam(t).cx < 2300;
  return (
    <g>
      {SPLASHES.map((sp, i) => <SplashFX key={i} t={t} sp={sp} i={i} />)}
      {field && (
        <g>
          {FRONT_TUFTS.map((g) => <Dg key={g.s} vp={vp} q={g.q}><Tuft x={g.x} y={GROUND_Y + 40} s={g.s} t={t} h={60 + 40 * hash(g.s)} col="#0a0a0b" sw={4} /></Dg>)}
          <Rain t={t} />
        </g>
      )}
      <NearClouds t={t} />
    </g>
  );
};

// ---------------------------------------------------------------- screen space
/** vignette, grain, flight streaks, gold bloom on the roof, the flash cut at 600 */
export const ScreenFX: React.FC<{ t: number }> = ({ t }) => {
  const tt = wrap(t), fr = Math.round(tt), seed = fr % 12;
  const fly = tt >= FIRE && tt < 460 ? u(tt, FIRE, FIRE + 6) * (1 - u(tt, 440, 454)) : 0;
  const roof = tt >= 446 && tt < FIELD_AT ? u(tt, 446, 470) : 0;
  const flash = tt >= FIELD_AT ? Math.pow(1 - u(tt, FIELD_AT, FIELD_AT + 7), 2) : 0;
  const snap = tt >= RELEASE && tt < RELEASE + 5 ? u(tt, RELEASE, RELEASE + 5) : -1;
  const [fx, fy] = w2s(t, FORK.x, FORK.y), ck = cam(t).k;
  const squeeze = tt >= 315 && tt < RELEASE ? u(tt, 315, 345) : 0;
  const [sx, sy] = w2s(t, CITY.x0 + 470, lerp(1150, 960, ease.out(u(tt, 400, 599))));
  return (
    <g pointerEvents="none">
      <defs>
        <filter id={`sl-w-grain-${seed}`} x="0" y="0" width="100%" height="100%" filterUnits="userSpaceOnUse">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={1} seed={seed + 1} result="n" />
          <feColorMatrix in="n" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 2.2 -1.05" />
        </filter>
      </defs>
      {fly > 0.01 && (
        <g>
          {Array.from({ length: 30 }, (_, i) => {
            const y = 180 + hash(i * 13.7) * 1560, len = 160 + hash(i * 3.3 + fr) * 620, x = 1200 - ((hash(i * 7.1) * 2400 + fr * (110 + 70 * hash(i))) % 2600);
            const g = hash(i * 2.2) < u(tt, 390, 440) * 0.7;
            return <rect key={i} x={x} y={y} width={len} height={1 + hash(i * 5.1) * 3} fill={g ? GOLD : "#ffffff"} opacity={fly * (0.12 + 0.32 * hash(i * 2.9 + fr))} />;
          })}
        </g>
      )}
      {roof > 0 && <g style={{ mixBlendMode: "screen" }} opacity={roof}><circle cx={sx} cy={sy} r={760} fill="url(#sl-w-bloom)" /><rect width={1080} height={1920} fill={GOLD} opacity={0.05} /></g>}
      {snap >= 0 && (
        <g>
          <rect width={1080} height={1920} fill="#fff" opacity={0.16 * (1 - snap)} />
          <circle cx={fx} cy={fy} r={(20 + 220 * ease.out(snap)) * ck} fill="none" stroke="#fff" strokeWidth={(10 * (1 - snap) + 1.5) * ck} opacity={0.7 * (1 - snap)} />
          <circle cx={fx} cy={fy} r={(8 + 110 * ease.out(snap)) * ck} fill="none" stroke="#fff" strokeWidth={3 * ck} opacity={0.45 * (1 - snap)} />
        </g>
      )}
      <rect width={1080} height={1920} fill="url(#sl-w-vig)" />
      {squeeze > 0 && <rect width={1080} height={1920} fill="url(#sl-w-vig)" opacity={0.6 * squeeze} />}
      <rect width={1080} height={1920} filter={`url(#sl-w-grain-${seed})`} opacity={0.05} />
      {flash > 0 && <rect width={1080} height={1920} fill="#fff" opacity={0.9 * flash} />}
    </g>
  );
};
