// Scene 4 (bell) of "Work hard in silence" (SCRIPT-work-in-silence-99f.md): the last vignette, 285 f = 9.5 s.
// t 0-196  THE FOUNDRY (brick walls, the furnace burning on the right, 4 AM night in the high window). YOU stands on a low casting
//          deck next to a clay bell mould. "WORK HARD IN SILENCE." at the top; a second line names the silence of the work (NO ONE WATCHING. ... AGAIN.).
//          0-30   YOU pours: the crucible hangs from the hoist chain, he heaves its long shank up with both hands, it tips and a
//                 molten stream falls into the mould's pour cup (sparks). 30-40 tips it back, lets go; the hoist hauls it away.
//          38-59  he takes the sledge standing on its head and swings it up overhead.
//          63     strike 1 cracks the mould · 82 strike 2: the shell crumbles away, the rough, still-hot bell with YOU cast on it.
//          101-196 strikes 3-8 on the bell's shoulder every 19 f (wind-up, whip down, impact, recoil): sparks, a ring of light,
//                 a crust patch knocked off each time, the bronze going from dull dark to bright gold.
//          196    the last strike: a white flash (heat / steam) fills the frame.
// t 199-284 THE POSTER: dawn over the city, purple to gold. The same bell hangs in an open stone belfry high above the roofs; YOU
//          pulls the rope (reach up, drop the body), the bell swings on its axle with the wheel and rings at 215 / 241 / 267:
//          huge gold rings cross the sky, the birds burst off the roofs, windows light up as the sound reaches them.
//          "LET SUCCESS MAKE THE NOISE." (gold) on the first ring. Camera: close on the belfry, pulls back to the whole city.
import React from "react";
import { V, clamp, ease, lerp, lerpV } from "../../kit/core";
import { HIP_H, Hero, Pose, mixPose } from "../../kit/hero";
import { Glow, ImpactRing, Particle, Particles, Rays, drawSpark } from "../../kit/fx";
import { J, reach } from "../pressure/Frames3";
import { Caption, GOLD, NoiseRings, SERIF, YOU_LOOK, cam, rnd } from "./common";

// ---------------------------------------------------------------- timing
export const STRIKES = [63, 82, 101, 120, 139, 158, 177, 196];
const BREAK = 84; // the mould shell starts to fall (strike 2 lands at 82)
const FLASH = 196, POSTER = 199;
const RINGS = [215, 241, 267];
const LABELS: [number, string][] = [[0, "NO ONE WATCHING."], [82, "NO ONE CLAPPING."], [120, "NO ONE KNOWS."], [158, "STILL WORKING."], [177, "AGAIN."]];

// ---------------------------------------------------------------- small maths
const D2R = Math.PI / 180;
const dir = (deg: number): V => [Math.cos(deg * D2R), Math.sin(deg * D2R)];
const add = (a: V, b: V, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k];
const angOf = (v: V) => Math.atan2(v[1], v[0]) / D2R;
const rot = (p: V, deg: number): V => { const c = Math.cos(deg * D2R), s = Math.sin(deg * D2R); return [p[0] * c - p[1] * s, p[0] * s + p[1] * c]; };
const hx = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mixC = (a: string, b: string, u: number) => { const A = hx(a), B = hx(b), k = clamp(u); return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], k))).join(",")})`; };
const bez = (p0: V, p1: V, p2: V, p3: V, u: number): V => {
  const m = 1 - u;
  return [m * m * m * p0[0] + 3 * m * m * u * p1[0] + 3 * m * u * u * p2[0] + u * u * u * p3[0], m * m * m * p0[1] + 3 * m * m * u * p1[1] + 3 * m * u * u * p2[1] + u * u * u * p3[1]];
};
/** sample the LEFT edge of a symmetric profile (cubic segments from the lip upward) -> x at height h */
const edgeFn = (segs: [V, V, V, V][]) => {
  const pts: V[] = [];
  segs.forEach((s) => { for (let i = 0; i <= 40; i++) pts.push(bez(s[0], s[1], s[2], s[3], i / 40)); });
  return (h: number) => {
    for (let i = 1; i < pts.length; i++) if (-pts[i][1] >= h) { const a = pts[i - 1], b = pts[i], u = (h + a[1]) / Math.max(1e-6, a[1] - b[1]); return lerp(a[0], b[0], clamp(u)); }
    return 0;
  };
};

// ---------------------------------------------------------------- the bell (local: lip centre at 0,0; y up is negative)
const BELL_SEGS: [V, V, V, V][] = [
  [[-192, 0], [-188, -34], [-160, -62], [-140, -112]],
  [[-140, -112], [-124, -162], [-116, -232], [-110, -282]],
  [[-110, -282], [-106, -320], [-84, -344], [0, -348]],
];
const BELL_D = "M-192 0 C-188 -34 -160 -62 -140 -112 C-124 -162 -116 -232 -110 -282 C-106 -320 -84 -344 0 -348 C84 -344 106 -320 110 -282 C116 -232 124 -162 140 -112 C160 -62 188 -34 192 0 Z";
const bellEdge = edgeFn(BELL_SEGS);
const band = (h: number, e: (h: number) => number) => { const x = e(h); return `M${x + 3} ${-h} Q0 ${-h + 7} ${-x - 3} ${-h}`; };
/** clay crust on the rough bell: [x, y, rx, ry, strike index that knocks it off] */
const CRUST: [number, number, number, number, number][] = [
  [-62, -300, 34, 18, 2], [44, -258, 40, 22, 2],
  [-98, -205, 26, 38, 3], [86, -116, 42, 24, 3],
  [-46, -178, 44, 30, 4], [122, -56, 34, 20, 4],
  [8, -190, 40, 34, 5], [-140, -66, 38, 22, 5],
  [62, -168, 36, 30, 6], [-22, -62, 50, 20, 6],
  [-118, -132, 24, 20, 7], [22, -318, 34, 14, 7],
];
const blob = (rx: number, ry: number, seed: number) => {
  const n = 9, pts: string[] = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, k = 0.8 + rnd(seed * 13 + i) * 0.35; pts.push(`${(Math.cos(a) * rx * k).toFixed(1)} ${(Math.sin(a) * ry * k).toFixed(1)}`); }
  return `M${pts.join(" L")} Z`;
};
const Bell: React.FC<{ shine: number; warm?: number; t?: number; crust?: boolean; glint?: number }> = ({ shine, warm = 0, t = 0, crust = false, glint = 0 }) => {
  const id = React.useId().replace(/:/g, "");
  const s = clamp(shine);
  const dark = mixC("#1e140b", "#6e420a", s), base = mixC("#4a3220", "#d8992e", s), light = mixC("#6d5136", "#ffeaa6", s), deep = mixC("#120c06", "#4a2a06", s);
  const ink = "#0b0b0d";
  return (
    <g>
      <defs>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={deep} /><stop offset="0.16" stopColor={base} /><stop offset="0.3" stopColor={light} /><stop offset="0.42" stopColor={base} />
          <stop offset="0.74" stopColor={dark} /><stop offset="0.9" stopColor={base} /><stop offset="1" stopColor={deep} />
        </linearGradient>
        <clipPath id={`${id}c`}><path d={BELL_D} /></clipPath>
      </defs>
      {/* crown: the canopy block and its hanging loop */}
      <path d="M-26 -372 Q-26 -406 0 -406 Q26 -406 26 -372" fill="none" stroke={ink} strokeWidth={20} />
      <path d="M-26 -372 Q-26 -406 0 -406 Q26 -406 26 -372" fill="none" stroke={base} strokeWidth={12} />
      <rect x={-42} y={-376} width={84} height={32} rx={7} fill={`url(#${id}g)`} stroke={ink} strokeWidth={4} />
      <path d={BELL_D} fill={`url(#${id}g)`} stroke={ink} strokeWidth={5} strokeLinejoin="round" />
      <g clipPath={`url(#${id}c)`}>
        {/* cast rings near the lip and the shoulder */}
        {[40, 54, 284, 296].map((h) => <path key={h} d={band(h, bellEdge)} fill="none" stroke={deep} strokeWidth={4} opacity={0.8} />)}
        {[40, 54, 284, 296].map((h) => <path key={`l${h}`} d={band(h - 3, bellEdge)} fill="none" stroke={light} strokeWidth={2} opacity={0.5} />)}
        {/* polished sheen: a bright vertical streak and a soft highlight on the shoulder */}
        <rect x={-92} y={-360} width={26} height={370} fill="#fffbe6" opacity={0.55 * s} />
        <rect x={-58} y={-360} width={8} height={370} fill="#fffbe6" opacity={0.35 * s} />
        <ellipse cx={-30} cy={-318} rx={70} ry={16} fill="#fff6d0" opacity={0.4 * s} />
        {glint > 0 && <rect x={-200 + glint * 400} y={-360} width={40} height={370} fill="#fff" opacity={0.6 * Math.sin(glint * Math.PI)} transform="skewX(-14)" />}
        {/* still hot from the pour: a dull red glow from inside the bronze */}
        {warm > 0 && <path d={BELL_D} fill="#ff4a10" opacity={0.42 * warm} style={{ mixBlendMode: "screen" }} />}
      </g>
      {/* the lip */}
      <rect x={-200} y={-17} width={400} height={17} rx={8} fill={`url(#${id}g)`} stroke={ink} strokeWidth={4} />
      {/* YOU, cast in raised letters */}
      <text x={0} y={-150} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={96} letterSpacing={10}
        fill={mixC("#3b2817", "#fff0b8", s)} stroke={mixC("#120b05", "#4a2a04", s)} strokeWidth={7} paintOrder="stroke" strokeLinejoin="round">YOU</text>
      {/* clay crust, knocked off one strike at a time */}
      {crust && CRUST.map(([x, y, rx, ry, k], i) => {
        const tau = t - STRIKES[k];
        if (tau > 14) return null;
        const f = Math.max(0, tau), dx = (x < 0 ? -1 : 1) * f * 1.6, dy = 0.7 * f * f, a = 1 - clamp((f - 4) / 10);
        return (
          <g key={i} transform={`translate(${x + dx} ${y + dy}) rotate(${f * (x < 0 ? -9 : 9)})`} opacity={a}>
            <path d={blob(rx, ry, i)} fill="#6a5c4e" stroke={ink} strokeWidth={3} strokeLinejoin="round" />
            <path d={blob(rx * 0.5, ry * 0.4, i + 40)} fill="#857565" transform={`translate(${-rx * 0.2} ${-ry * 0.25})`} />
          </g>
        );
      })}
    </g>
  );
};

// ---------------------------------------------------------------- the clay mould (local: base centre at 0,0)
const MOULD_SEGS: [V, V, V, V][] = [
  [[-228, 0], [-224, -40], [-190, -72], [-166, -128]],
  [[-166, -128], [-146, -180], [-138, -250], [-130, -310]],
  [[-130, -310], [-124, -360], [-80, -392], [0, -394]],
];
const MOULD_D = "M-228 0 C-224 -40 -190 -72 -166 -128 C-146 -180 -138 -250 -130 -310 C-124 -360 -80 -392 0 -394 C80 -392 124 -360 130 -310 C138 -250 146 -180 166 -128 C190 -72 224 -40 228 0 Z";
const mouldEdge = edgeFn(MOULD_SEGS);
// the shell breaks along these cells: [polygon, outward x drift, spin, release delay]
const CELLS: [string, number, number, number][] = [
  ["-260,-440 260,-440 260,-300 60,-286 -60,-322 -260,-300", 0.3, -2.5, 3],
  ["-260,-300 -60,-322 -20,-170 -260,-190", -1, -4, 0],
  ["-60,-322 60,-286 260,-300 260,-160 40,-182 -20,-170", 1.2, 3.5, 1],
  ["-260,-190 -20,-170 -40,30 -260,30", -0.8, -2, 2],
  ["-20,-170 40,-182 90,30 -40,30", 0.2, 1.5, 4],
  ["40,-182 260,-160 260,30 90,30", 1.6, 3, 2],
];
const CRACK_D = "M-60 -322 L-20 -170 L40 -182 L60 -286 M-260 -190 L-20 -170 L-40 30 M40 -182 L260 -160 M40 -182 L90 30 M-60 -322 L60 -286";
const MouldBody: React.FC<{ id: string; molten: number }> = ({ id, molten }) => (
  <g>
    <rect x={-242} y={-20} width={484} height={20} rx={4} fill="#3e3128" stroke="#0b0b0d" strokeWidth={4} />
    <path d={MOULD_D} fill={`url(#${id}m)`} stroke="#0b0b0d" strokeWidth={5} strokeLinejoin="round" />
    {/* iron straps */}
    {[96, 258].map((h) => <path key={h} d={band(h, mouldEdge)} fill="none" stroke="#0b0b0d" strokeWidth={14} />)}
    {[96, 258].map((h) => <path key={`s${h}`} d={band(h, mouldEdge)} fill="none" stroke="#55555c" strokeWidth={8} />)}
    {/* clay texture */}
    {Array.from({ length: 16 }, (_, i) => <ellipse key={i} cx={(rnd(i * 3) - 0.5) * 220} cy={-30 - rnd(i * 7) * 330} rx={8 + rnd(i) * 16} ry={4 + rnd(i + 9) * 5} fill="#000" opacity={0.12} />)}
    <path d="M-100 -300 Q-60 -372 0 -380" fill="none" stroke="#c9b49a" strokeWidth={6} strokeLinecap="round" opacity={0.35} />
    {/* the pour cup */}
    <path d="M-24 -392 L-40 -424 L40 -424 L24 -392 Z" fill="#5a4838" stroke="#0b0b0d" strokeWidth={4} strokeLinejoin="round" />
    <ellipse cx={0} cy={-424} rx={40} ry={8} fill="#1a120c" stroke="#0b0b0d" strokeWidth={3} />
    {molten > 0 && <ellipse cx={0} cy={-423} rx={34} ry={6} fill={mixC("#5a2a14", "#ffc44a", molten)} />}
  </g>
);
const Mould: React.FC<{ t: number; at: V; hit0: V }> = ({ t, at, hit0 }) => {
  const id = React.useId().replace(/:/g, "");
  const molten = t < 30 ? 1 : 1 - ease.out(clamp((t - 30) / 36));
  const crack1 = ease.out(clamp((t - STRIKES[0]) / 5)), crack2 = ease.out(clamp((t - STRIKES[1]) / 3));
  const hp: V = [hit0[0] - at[0], hit0[1] - at[1]];
  const crack1D = `M${hp[0]} ${hp[1]} l${48 * crack1} ${-30 * crack1} l${30 * crack1} ${-6 * crack1} M${hp[0]} ${hp[1]} l${40 * crack1} ${44 * crack1} l${10 * crack1} ${40 * crack1} M${hp[0]} ${hp[1]} l${56 * crack1} ${6 * crack1}`;
  return (
    <g transform={`translate(${at[0]} ${at[1]})`}>
      <defs>
        <linearGradient id={`${id}m`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#3a2c22" /><stop offset="0.3" stopColor="#8a7258" /><stop offset="0.7" stopColor="#5e4a3a" /><stop offset="1" stopColor="#2c221a" /></linearGradient>
        {CELLS.map(([pts], i) => <clipPath key={i} id={`${id}k${i}`}><polygon points={pts} /></clipPath>)}
      </defs>
      {CELLS.map(([, sx, sp, dl], i) => {
        const tau = t - BREAK - dl;
        const f = Math.max(0, tau), a = 1 - clamp((f - 5) / 7);
        if (a <= 0) return null;
        const tr = f > 0 ? `translate(${sx * f * 3} ${0.75 * f * f + f * 2}) rotate(${sp * f} 0 -200) scale(${1 + f * 0.012})` : undefined;
        return (
          <g key={i} transform={tr} opacity={a}>
            <g clipPath={`url(#${id}k${i})`}><MouldBody id={id} molten={molten} /></g>
          </g>
        );
      })}
      {t >= STRIKES[0] && t < BREAK + 2 && <path d={crack1D} fill="none" stroke="#0b0b0d" strokeWidth={5} strokeLinecap="round" />}
      {t >= STRIKES[1] && t < BREAK + 1 && <path d={CRACK_D} fill="none" stroke="#0b0b0d" strokeWidth={6 * crack2} strokeLinecap="round" />}
      {t >= STRIKES[1] && t < BREAK + 1 && <path d={CRACK_D} fill="none" stroke="#ff9a3a" strokeWidth={2 * crack2} opacity={0.8} />}
    </g>
  );
};

// ---------------------------------------------------------------- the foundry set (world = the wide shot)
const G = 1560, BX = 660, PH = 100, GP = G - PH, YX = 280, S = 0.9, H = HIP_H;
const PIV: V = [565, 1070]; // crucible pivot while it hangs on the hoist
const LG = 140; // sledge: grip to the middle of the head
const CUP: V = [BX, G - 422];
const BRICKS = (() => {
  const out: { x: number; y: number; w: number; c: number }[] = [];
  const RH = 44, BW = 104;
  for (let r = 0; r < 26; r++) {
    const y = G - (r + 1) * RH; if (y < 380) break;
    for (let k = -1; k < 13; k++) out.push({ x: k * BW - (r % 2) * (BW / 2), y, w: BW, c: rnd(r * 31 + k * 7) });
  }
  return out;
})();
const BRICK_C = ["#3a1f16", "#432519", "#311a12", "#4b2a1c", "#3d2318"];
const Foundry: React.FC<{ t: number; fire: number }> = ({ t, fire }) => (
  <g>
    {/* ceiling and rafters */}
    <rect x={-400} y={-400} width={1900} height={800} fill="#0c0908" />
    {[-200, 160, 520, 880, 1240].map((x, i) => <path key={i} d={`M${x} 380 L${x + 260} 120`} stroke="#1c1410" strokeWidth={26} />)}
    {/* brick wall */}
    <rect x={-400} y={380} width={1900} height={G - 380} fill="#24130e" />
    {BRICKS.map((b, i) => (
      <rect key={i} x={b.x + 3} y={b.y + 3} width={b.w - 6} height={38} rx={3} fill={BRICK_C[Math.floor(b.c * BRICK_C.length)]} />
    ))}
    {/* the high window: still night at 4 AM */}
    <rect x={102} y={758} width={168} height={196} fill="#120d0b" />
    <rect x={114} y={770} width={144} height={172} rx={4} fill="#0f1a33" />
    <circle cx={226} cy={806} r={14} fill="#dfe6f4" /><circle cx={232} cy={801} r={12} fill="#0f1a33" />
    {[[140, 830], [168, 794], [204, 870], [150, 900]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={2.2} fill="#cfd8ea" />)}
    <rect x={182} y={770} width={8} height={172} fill="#120d0b" /><rect x={114} y={852} width={144} height={8} fill="#120d0b" />
    {/* the hoist beam */}
    <rect x={-400} y={660} width={1900} height={40} fill="#26262b" stroke="#000" strokeWidth={4} />
    <rect x={-400} y={666} width={1900} height={6} fill="#5a5a62" />
    
    {/* the furnace (right) */}
    <path d="M920 1560 L920 980 Q920 930 970 930 L1160 930 L1160 1560 Z" fill="#3a2016" stroke="#000" strokeWidth={5} />
    {Array.from({ length: 12 }, (_, r) => <path key={r} d={`M922 ${1520 - r * 46} L1160 ${1520 - r * 46}`} stroke="#1c0e09" strokeWidth={4} />)}
    <path d="M950 930 L990 380 L1110 380 L1150 930 Z" fill="#2a1710" stroke="#000" strokeWidth={5} />
    <path d="M960 1480 L960 1340 Q960 1270 1040 1270 Q1120 1270 1120 1340 L1120 1480 Z" fill="#160804" stroke="#000" strokeWidth={6} />
    <path d="M968 1480 L968 1344 Q968 1280 1040 1280 Q1112 1280 1112 1344 L1112 1480 Z" fill="#ff7a1a" opacity={0.55 + 0.25 * fire} />
    {[0, 1, 2, 3].map((i) => {
      const x = 990 + i * 34, h = 90 + 60 * (0.5 + 0.5 * Math.sin(t * 0.45 + i * 1.7)) * fire, w = 20;
      return <path key={i} d={`M${x - w} 1480 Q${x - w * 0.6} ${1480 - h * 0.6} ${x + Math.sin(t * 0.3 + i) * 8} ${1480 - h} Q${x + w * 0.6} ${1480 - h * 0.6} ${x + w} 1480 Z`} fill={i % 2 ? "#ffd25a" : "#ff9a2a"} opacity={0.9} />;
    })}
    <rect x={952} y={1480} width={176} height={24} fill="#1a0c06" stroke="#000" strokeWidth={4} />
    {/* floor */}
    <rect x={-400} y={G} width={1900} height={600} fill="#17110d" />
    <rect x={-400} y={G - 3} width={1900} height={6} fill="#4a3628" />
    <ellipse cx={BX} cy={G + 26} rx={330} ry={34} fill="#2a1f17" />
    {/* the casting deck YOU stands on */}
    <rect x={150} y={GP} width={275} height={20} fill="#6a4628" stroke="#000" strokeWidth={4} />
    <rect x={156} y={GP + 3} width={262} height={4} fill="#a07040" opacity={0.6} />
    {[162, 286, 400].map((x) => <rect key={x} x={x} y={GP + 20} width={16} height={PH - 20} fill="#4a301c" stroke="#000" strokeWidth={3} />)}
    <path d={`M170 ${GP + 24} L400 ${G - 6} M400 ${GP + 24} L170 ${G - 6}`} stroke="#3a2614" strokeWidth={8} />
    {/* tools: a rack of tongs on the wall */}
    {[0, 1, 2].map((i) => <path key={i} d={`M${720 + i * 26} 790 L${708 + i * 26} 960 M${720 + i * 26} 790 L${734 + i * 26} 960`} stroke="#2e2e34" strokeWidth={6} strokeLinecap="round" />)}
    <rect x={700} y={776} width={100} height={14} rx={3} fill="#2a1a10" />
  </g>
);

// crucible (local: pivot at the trunnion, 0,0; spout top-right)
const LIP: V = [64, -67];
const Crucible: React.FC<{ at: V; a: number; hot: number }> = ({ at, a, hot }) => (
  <g>
    {/* chain from the trolley to the hook, hanger strap down to the pivot */}
    <rect x={at[0] - 34} y={696} width={68} height={30} rx={5} fill="#1e1e22" stroke="#000" strokeWidth={3} />
    <line x1={at[0]} y1={726} x2={at[0]} y2={at[1] - 120} stroke="#000" strokeWidth={12} strokeDasharray="16 6" />
    <line x1={at[0]} y1={726} x2={at[0]} y2={at[1] - 120} stroke="#6a6a72" strokeWidth={6} strokeDasharray="16 6" />
    <path d={`M${at[0] - 10} ${at[1] - 120} q10 -16 20 0`} fill="none" stroke="#000" strokeWidth={8} />
    <line x1={at[0]} y1={at[1] - 118} x2={at[0]} y2={at[1]} stroke="#000" strokeWidth={14} strokeLinecap="round" />
    <line x1={at[0]} y1={at[1] - 118} x2={at[0]} y2={at[1]} stroke="#4a4a52" strokeWidth={8} strokeLinecap="round" />
    <g transform={`translate(${at[0]} ${at[1]}) rotate(${a})`}>
      <path d="M-54 -60 L54 -60 L66 -70 L60 -54 L46 46 Q0 70 -46 46 Z" fill="#34343a" stroke="#000" strokeWidth={5} strokeLinejoin="round" />
      <path d="M-46 46 Q0 70 46 46 L50 10 Q0 30 -50 10 Z" fill="#ff6a1a" opacity={0.35 * hot} />
      <ellipse cx={0} cy={-60} rx={52} ry={9} fill={mixC("#3a1a0e", "#ffcf5a", hot)} stroke="#000" strokeWidth={3} />
      <rect x={-60} y={-8} width={120} height={16} rx={4} fill="#2a2a30" stroke="#000" strokeWidth={3} />
      <circle cx={0} cy={0} r={9} fill="#7a7a82" stroke="#000" strokeWidth={3} />
    </g>
    {hot > 0 && <Glow at={at} r={190} color="#ff9a3a" a={0.35 * hot} />}
  </g>
);
const Shank: React.FC<{ at: V; th: number }> = ({ at, th }) => {
  const e = add(at, dir(th), 310);
  return (
    <g strokeLinecap="round">
      <line x1={at[0]} y1={at[1]} x2={e[0]} y2={e[1]} stroke="#000" strokeWidth={15} />
      <line x1={at[0]} y1={at[1]} x2={e[0]} y2={e[1]} stroke="#6c6c74" strokeWidth={8} />
    </g>
  );
};
const Sledge: React.FC<{ hn: V; phi: number }> = ({ hn, phi }) => {
  const butt = add(hn, dir(phi), -16), head = add(hn, dir(phi), LG);
  return (
    <g>
      <line x1={butt[0]} y1={butt[1]} x2={head[0]} y2={head[1]} stroke="#000" strokeWidth={15} strokeLinecap="round" />
      <line x1={butt[0]} y1={butt[1]} x2={head[0]} y2={head[1]} stroke="#9a7044" strokeWidth={8} strokeLinecap="round" />
      <g transform={`translate(${head[0]} ${head[1]}) rotate(${phi})`}>
        <rect x={-20} y={-36} width={40} height={72} rx={6} fill="url(#sil4-steel)" stroke="#000" strokeWidth={4} />
        <rect x={-14} y={-30} width={8} height={60} fill="#fff" opacity={0.3} />
      </g>
    </g>
  );
};
const drawChip = (p: Particle) => (
  <g transform={`translate(${p.x} ${p.y}) rotate(${p.rot}) scale(${p.s})`} opacity={p.a}>
    <path d="M-9 -6 L8 -8 L10 5 L-6 9 Z" fill="#7a6450" stroke="#0b0b0d" strokeWidth={2} />
  </g>
);
const drawDrop = (p: Particle) => <circle cx={p.x} cy={p.y} r={3.2 * p.s} fill={p.i % 3 ? "#ffb23a" : "#fff2b0"} opacity={p.a} />;

// ---------------------------------------------------------------- YOU: poses and the sledge swing
const FN = 50, FF = -46;
const feet = (p: Omit<Pose, "fN" | "fF">): Pose => ({ ...p, fN: [FN, 0], fF: [FF, 0] });
const P_POUR = (k: number) => feet({ hip: [-6, -H + 10], lean: lerp(-4, -12, k), head: lerp(-16, -26, k), hN: [0, 0], hF: [0, 0], elbow: 1 });
const P_PICK = feet({ hip: [8, -H + 40], lean: 30, head: 24, hN: [0, 0], hF: [0, 0], elbow: 1 });
const P_TOP = feet({ hip: [-12, -H + 4], lean: -10, head: -8, hN: [0, 0], hF: [0, 0], elbow: 1 });
const P_HIT = feet({ hip: [18, -H + 40], lean: 22, head: 16, hN: [0, 0], hF: [0, 0], elbow: 1 });
const P_REC = mixPose(P_HIT, P_TOP, 0.22);
const shoulder = (p: Pose) => J(YX, GP, p, false, S).sh;
const SH_HIT = shoulder(P_HIT);
const PSI_TOP = 255, RH_TOP = 70, PHI_TOP = 200, D_TOP = 50;
/** where each strike lands: 0-1 on the mould's shoulder, 2-7 on the bell's shoulder */
const HIT_H = [326, 300, 322, 306, 330, 312, 326, 318];
const PHI_C = [-26, -22, -20, -22, -16, -21, -18, -20];
const contactPt = (k: number): V => (k < 2 ? [BX + mouldEdge(HIT_H[k]) + 2, G - HIT_H[k]] : [BX + bellEdge(HIT_H[k]) + 2, G - HIT_H[k]]);
type Cfg = { psi: number; rh: number; phi: number; d: number };
const CFG_C: Cfg[] = STRIKES.map((_, k) => {
  const C = contactPt(k), phi = PHI_C[k];
  const head = add(C, dir(phi + 90), -36), hn = add(head, dir(phi), -LG);
  const v: V = [hn[0] - SH_HIT[0], hn[1] - SH_HIT[1]];
  let psi = angOf(v); while (psi < PSI_TOP) psi += 360;
  return { psi, rh: Math.hypot(v[0], v[1]), phi: phi + 360, d: 12 };
});
const CFG_TOP: Cfg = { psi: PSI_TOP, rh: RH_TOP, phi: PHI_TOP, d: D_TOP };
const mixCfg = (a: Cfg, b: Cfg, u: number, uPhi = u): Cfg => ({ psi: lerp(a.psi, b.psi, u), rh: lerp(a.rh, b.rh, u), phi: lerp(a.phi, b.phi, uPhi), d: lerp(a.d, b.d, u) });
const recCfg = (c: Cfg): Cfg => ({ psi: c.psi - 14, rh: c.rh - 6, phi: c.phi - 24, d: 16 });
// the pour: tilt of the crucible (deg, clockwise) over time
const tiltAt = (t: number) => (t < 26 ? lerp(52, 70, ease.inOut(t / 26)) : t < 31 ? 70 : t < 40 ? lerp(70, 42, ease.inOut((t - 31) / 9)) : 42);
const GRIP: V = [375, GP - 18 - LG]; // the sledge stands on its head on the deck; its handle top
const SH_PICK = shoulder(P_PICK);
const PICK_CFG: Cfg = (() => { const v: V = [GRIP[0] - SH_PICK[0], GRIP[1] - SH_PICK[1]]; return { psi: angOf(v), rh: Math.hypot(v[0], v[1]), phi: 90, d: 40 }; })();
const TOP_UNWRAP: Cfg = { psi: PSI_TOP - 360, rh: RH_TOP, phi: PHI_TOP - 360, d: D_TOP };

type YouState = { pose: Pose; hn: V; hf: V; sledge: { hn: V; phi: number } | null; shank: number | null };
const youAt = (t: number): YouState => {
  // 0-38 pour: both hands on the shank (front hand 240 from the pivot, rear hand 285)
  if (t < 38) {
    const a = tiltAt(t), th = 105 + a, k = clamp((a - 52) / 18);
    return { pose: P_POUR(k), hn: add(PIV, dir(th), 240), hf: add(PIV, dir(th), 285), sledge: null, shank: th };
  }
  if (t < 44) {
    // let go of the shank, bend and take the sledge handle
    const u = ease.inOut((t - 38) / 6), th = 105 + tiltAt(38);
    const pose = mixPose(P_POUR(0), P_PICK, u);
    const hn = lerpV(add(PIV, dir(th), 240), GRIP, u), hf = lerpV(add(PIV, dir(th), 285), add(GRIP, dir(90), 40), u);
    return { pose, hn, hf, sledge: null, shank: null };
  }
  let pose: Pose, c: Cfg;
  const next = STRIKES.findIndex((s) => s >= t);
  if (t < 59) {
    // swing the sledge up and over to the top (44-55), settle (55-59)
    const u = ease.inOut(clamp((t - 44) / 11));
    pose = mixPose(P_PICK, P_TOP, u);
    c = mixCfg(PICK_CFG, TOP_UNWRAP, u);
  } else if (next >= 0 && t >= STRIKES[next] - 4) {
    // downswing: 4 frames, body leads, the head whips in last
    const u = (t - (STRIKES[next] - 4)) / 4;
    pose = mixPose(P_TOP, P_HIT, ease.inOut(u));
    c = mixCfg(CFG_TOP, CFG_C[next], ease.in(u));
  } else {
    // after strike j: recoil 4 f, lift 10 f, hold
    const j = (next < 0 ? STRIKES.length : next) - 1, tau = t - STRIKES[j];
    if (tau <= 4) { const u = ease.out(tau / 4); pose = mixPose(P_HIT, P_REC, u); c = mixCfg(CFG_C[j], recCfg(CFG_C[j]), u); }
    else if (j === STRIKES.length - 1) { pose = P_REC; c = recCfg(CFG_C[j]); }
    else { const u = ease.inOut(clamp((tau - 4) / 10)); pose = mixPose(P_REC, P_TOP, u); c = mixCfg(recCfg(CFG_C[j]), CFG_TOP, u); }
  }
  const sh = shoulder(pose), hn = add(sh, dir(c.psi), c.rh), hf = add(hn, dir(c.phi), c.d);
  return { pose, hn, hf, sledge: { hn, phi: c.phi }, shank: null };
};

// ---------------------------------------------------------------- camera
const camAt = (t: number): { z: number; f: V } => {
  const shake = STRIKES.reduce((s, c, i) => (t >= c ? s + (i === 1 ? 13 : i === 0 ? 7 : 6) * Math.exp(-(t - c) / 3) * Math.sin((t - c) * 2.6) : s), 0);
  let z: number, f: V;
  if (t < 36) { z = lerp(1.4, 1.36, ease.inOut(t / 36)); f = [470, 1196]; }
  else if (t < 64) { const u = ease.inOut((t - 36) / 28); z = lerp(1.36, 1.06, u); f = lerpV([470, 1196], [520, 1240], u); }
  else { const u = ease.inOut(clamp((t - 64) / 132)); z = lerp(1.06, 1.17, u); f = lerpV([520, 1240], [505, 1256], u); }
  return { z, f: [f[0] + shake * 0.4, f[1] + shake] };
};

// ---------------------------------------------------------------- the foundry vignette
const FoundryShot: React.FC<{ t: number }> = ({ t }) => {
  const { z, f } = camAt(t);
  const fire = 0.8 + 0.2 * Math.sin(t * 0.37) * Math.sin(t * 0.23 + 1);
  const y = youAt(t);
  const pose = reach(y.pose, YX, GP, y.hn, y.hf, false, S);
  // the crucible: tilted on its pivot; after the release it swings upright and the hoist hauls it up
  const rel = t - 40;
  const cA = t < 40 ? tiltAt(t) : 42 * Math.exp(-rel / 7) * Math.cos(rel * 0.42);
  const cAt: V = t < 40 ? PIV : [PIV[0] + 900 * ease.inOut(clamp((t - 45) / 18)), PIV[1] - 150 * ease.inOut(clamp((t - 41) / 10))];
  const lip = add(cAt, rot(LIP, cA));
  const pouring = t < 32;
  const tail = clamp((t - 26) / 6);
  const end: V = [CUP[0] + Math.sin(t * 1.3) * 2, CUP[1] + 4];
  const ctrl: V = [lip[0] + 12, lip[1] + (end[1] - lip[1]) * 0.25];
  const streamPt = (u: number): V => { const m = 1 - u; return [m * m * lip[0] + 2 * m * u * ctrl[0] + u * u * end[0], m * m * lip[1] + 2 * m * u * ctrl[1] + u * u * end[1]]; };
  const s0 = streamPt(tail), s1 = streamPt(1), sm = streamPt(lerp(tail, 1, 0.5));
  const streamD = `M${s0[0]} ${s0[1]} Q${sm[0]} ${sm[1]} ${s1[0]} ${s1[1]}`;
  // bell state
  const shine = Math.pow(STRIKES.slice(2).reduce((s, c) => s + ease.out(clamp((t - c) / 5)), 0) / 6, 1.35);
  const warm = t < BREAK ? 1 : 1 - ease.inOut(clamp((t - BREAK) / 70));
  const lastK = STRIKES.reduce((k, c, i) => (c <= t ? i : k), -1);
  const flashK = lastK >= 0 ? Math.exp(-(t - STRIKES[lastK]) / 3) : 0;
  const glint = t >= 178 && t < 194 ? (t - 178) / 16 : 0;
  return (
    <g transform={cam(z, f[0], f[1])}>
      <Foundry t={t} fire={fire} />
      {/* furnace light over the room, the molten light around the cup */}
      <Glow at={[1040, 1380]} r={760} color="#ff7a2a" a={0.42 * fire} />
      <Glow at={[CUP[0], CUP[1] + 60]} r={420} color="#ff9a3a" a={0.5 * (t < 40 ? 1 : 1 - clamp((t - 40) / 30))} />
      {/* the bell (behind the mould until it breaks) */}
      {t >= STRIKES[1] && (
        <g transform={`translate(${BX} ${G})`}>
          <Bell shine={shine} warm={warm} t={t} crust glint={glint} />
        </g>
      )}
      {t >= BREAK - 2 && t < BREAK + 40 && <Particles f={t} f0={BREAK} n={18} at={[BX, G - 40]} seed={31} speed={[2, 6]} dir={0} cone={160} gravity={-0.03} drag={0.93} life={[24, 40]} spin={0} draw={(p) => <circle cx={p.x} cy={p.y} r={(14 + p.t * 1.6) * p.s} fill="#8a7462" opacity={p.a * 0.35} />} />}
      {t >= BREAK + 6 && [[-250, 18, 1], [-160, 30, 0.8], [210, 22, 1.1], [270, 34, 0.7], [-60, 38, 0.6], [120, 40, 0.9]].map(([dx, dy, k], i) => (
        <path key={i} d={blob(30 * k, 13 * k, i + 70)} transform={`translate(${BX + dx} ${G + dy})`} fill="#5e4c3c" stroke="#0b0b0d" strokeWidth={3} opacity={ease.out(clamp((t - BREAK - 6) / 5))} />
      ))}
      {t < BREAK + 14 && <Mould t={t} at={[BX, G]} hit0={contactPt(0)} />}
      {/* the crucible and its molten stream */}
      {cAt[0] < 1500 && <><Shank at={cAt} th={105 + cA} /><Crucible at={cAt} a={cA} hot={t < 34 ? 1 : 1 - clamp((t - 34) / 30)} /></>}
      {pouring && (
        <g>
          <path d={streamD} fill="none" stroke="#ff8a1a" strokeWidth={18 * (1 - tail * 0.5)} strokeLinecap="round" opacity={0.55} />
          <path d={streamD} fill="none" stroke="#ffb53a" strokeWidth={11 * (1 - tail * 0.5)} strokeLinecap="round" />
          <path d={streamD} fill="none" stroke="#fff3b8" strokeWidth={4 * (1 - tail * 0.5)} strokeLinecap="round" />
          <Glow at={end} r={120} color="#ffb040" a={0.7} />
        </g>
      )}
      {t < 40 && <Particles f={t} f0={-12} n={46} at={[CUP[0], CUP[1] - 4]} seed={11} spread={40} speed={[3, 9]} dir={0} cone={150} gravity={0.45} drag={0.97} life={[8, 16]} spin={0} draw={drawDrop} />}
      {/* the sledge standing on its head, then in his hands (behind the body) */}
      <Sledge hn={y.sledge ? y.sledge.hn : GRIP} phi={y.sledge ? y.sledge.phi : 90} />
      <Hero x={YX} y={GP} s={S} look={YOU_LOOK} pose={pose} />
      {/* strikes: sparks or clay chips, a ring of light, a flash */}
      {STRIKES.map((c, k) => {
        if (t < c || t > c + 30) return null;
        const at = contactPt(k);
        return (
          <g key={k}>
            {k < 2
              ? <Particles f={t} f0={c} n={k === 1 ? 26 : 14} at={at} seed={50 + k} speed={[5, 13]} dir={-60} cone={110} gravity={0.8} life={[16, 28]} spin={14} draw={drawChip} />
              : <Particles f={t} f0={c} n={26} at={at} seed={60 + k} speed={[7, 18]} dir={-55} cone={130} gravity={0.6} drag={0.94} life={[12, 24]} spin={0} draw={drawSpark} />}
            <ImpactRing f={t} f0={c} at={at} size={k < 2 ? 120 : 170} dur={12} color={k < 2 ? "#ffd9a0" : "#fff3c8"} flat={0.85} />
            {k >= 2 && <ImpactRing f={t} f0={c + 2} at={at} size={260} dur={14} color={GOLD} flat={0.85} />}
          </g>
        );
      })}
      {lastK >= 0 && <Glow at={contactPt(lastK)} r={260} color={lastK < 2 ? "#ffcf8a" : "#ffe08a"} a={0.75 * flashK} />}
      {shine > 0 && <Glow at={[BX - 30, G - 200]} r={340} color={GOLD} a={0.28 * shine} />}
    </g>
  );
};

// ---------------------------------------------------------------- the poster: dawn over the city, the bell rings
const PA: V = [740, 884]; // the bell's axle in the belfry
const PB = 0.36; // bell scale in the tower
const PYX = 586, PG = 1062, PSY = 0.36; // YOU in the belfry
const WHEEL_R = 66;
const TW = { x0: 520, x1: 920, arch: 820, floor: 1062 };
const BELL_C: V = [PA[0], PA[1] + 210 * PB];
type Bld = { x: number; w: number; h: number; base: number; layer: number; win: [number, number][] };
const CITY: Bld[] = (() => {
  const out: Bld[] = [];
  const mk = (layer: number, base: number, x0: number, x1: number, hMin: number, hMax: number, wMin: number, wMax: number, seed: number) => {
    let x = x0, i = 0;
    while (x < x1) {
      const w = wMin + rnd(seed + i * 3) * (wMax - wMin), h = hMin + Math.pow(rnd(seed + i * 5 + 1), 1.4) * (hMax - hMin);
      const win: [number, number][] = [];
      if (layer > 0) {
        const cols = Math.max(1, Math.floor((w - 16) / 26)), rows = Math.floor((h - 24) / 34);
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (rnd(seed + i * 97 + r * 13 + c * 7) < 0.55) win.push([x + 12 + c * 26 + (w - 16 - cols * 26) / 2, base - h + 18 + r * 34]);
      }
      out.push({ x, w, h, base, layer, win });
      x += w + (layer === 2 ? 4 : 2); i++;
    }
  };
  mk(0, 1300, -500, 1700, 40, 190, 50, 130, 100);
  mk(1, 1440, -500, 1700, 90, 300, 70, 150, 300);
  mk(2, 2100, -500, 1700, 420, 640, 110, 220, 500);
  return out;
})();
const BIRDS = (() => {
  const b = CITY.filter((c) => c.layer === 2 && c.x > -200 && c.x < 1300);
  return Array.from({ length: 30 }, (_, i) => {
    const host = b[Math.floor(rnd(i * 17 + 3) * b.length)];
    const x = host.x + 10 + rnd(i * 11) * (host.w - 20), y = host.base - host.h - 6;
    return { x, y, s: 0.4 + rnd(i * 5) * 0.25, ph: rnd(i * 7), vx: (x < PA[0] ? -1 : 1) * (2.5 + rnd(i * 9) * 3.5) + (rnd(i * 13) - 0.5) * 3, vy: -(7 + rnd(i * 19) * 4) };
  });
})();
const PBird: React.FC<{ x: number; y: number; s: number; flap: number }> = ({ x, y, s, flap }) => {
  const w = Math.sin(flap * Math.PI * 2);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d={`M-70 ${-40 * w} Q-34 ${-30 * w - 12} 0 0 Q34 ${-30 * w - 12} 70 ${-40 * w} Q34 ${-14 * w + 8} 0 14 Q-34 ${-14 * w + 8} -70 ${-40 * w} Z`} fill="#140c1e" />
      <ellipse cx={0} cy={6} rx={12} ry={10} fill="#140c1e" />
    </g>
  );
};
const swingAt = (t: number) => {
  const amp = 21 * ease.out(clamp((t - POSTER) / 16));
  const ph = (2 * Math.PI * (t - 202)) / 52;
  return { beta: amp * Math.sin(ph), ph, amp };
};
const P_ROPE = (drop: number): Pose => ({ hip: [-4, -H + 6 + 46 * drop], lean: 2 + 14 * drop, head: lerp(-26, -6, drop), hN: [0, 0], hF: [0, 0], fN: [30, 0], fF: [-26, 0], elbow: 1 });

const Poster: React.FC<{ t: number }> = ({ t }) => {
  const u = ease.inOut(clamp((t - 203) / 58)), drift = ease.inOut(clamp((t - 261) / 24));
  const z = Math.exp(lerp(Math.log(2.1), Math.log(1.04), u)) * (1 - 0.025 * drift);
  const F = lerpV([712, 812], [600, 1150], u);
  // the sky moves less (depth)
  const zs = Math.exp(lerp(Math.log(z), Math.log(1.04), 0.6)), Fs = lerpV(F, [600, 1150], 0.6);
  const sunY = lerp(1296, 1196, ease.out(clamp((t - POSTER) / 85)));
  const ringK = RINGS.reduce((s, r) => (t >= r ? s + Math.exp(-(t - r) / 9) : s), 0);
  const waveR = t > RINGS[0] ? 1600 * ease.out(clamp((t - RINGS[0]) / 55)) : -1;
  const { beta, ph, amp } = swingAt(t);
  const clap = clamp(-amp * 0.6 * Math.cos(ph), -11, 11);
  // the rope: hands go down when the bell's mouth swings away (beta > 0)
  const pull = clamp(0.5 + 0.5 * (beta / 21));
  const ropeTop: V = [PA[0] - WHEEL_R, PA[1]];
  const handY = lerp(912, 984, pull);
  const hN: V = [624, handY], hF: V = [628, handY - 22];
  const pose = reach(P_ROPE(pull), PYX, PG, hN, hF, false, PSY);
  const youJ = J(PYX, PG, pose, false, PSY);
  const lit = (x: number, y: number) => (waveR < 0 ? 0 : clamp((waveR - Math.hypot(x - BELL_C[0], y - BELL_C[1])) / 60));
  const sunGlow = 1 + 0.35 * ringK;
  const ropeD = `M${ropeTop[0]} ${ropeTop[1]} L${hF[0]} ${hF[1]} L${hN[0]} ${hN[1]} Q${hN[0] - 6} ${(hN[1] + PG) / 2} ${hN[0] + 10} ${PG - 4}`;
  return (
    <g>
      <defs>
        <linearGradient id="sil4-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#150c2c" /><stop offset="0.3" stopColor="#3a1d5c" /><stop offset="0.55" stopColor="#8a3c78" />
          <stop offset="0.74" stopColor="#e8704e" /><stop offset="0.88" stopColor="#ffb456" /><stop offset="1" stopColor="#ffe2a0" />
        </linearGradient>
        <radialGradient id="sil4-sun"><stop offset="0" stopColor="#fff6d6" /><stop offset="0.35" stopColor="#ffd27a" stopOpacity={0.9} /><stop offset="1" stopColor="#ff9a4a" stopOpacity={0} /></radialGradient>
        <linearGradient id="sil4-stone" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#c9a27a" /><stop offset="0.45" stopColor="#8a6a5a" /><stop offset="1" stopColor="#3a2a3a" /></linearGradient>
      </defs>
      {/* sky, sun, far city (slower layer) */}
      <g transform={cam(zs, Fs[0], Fs[1], 540, 1150)}>
        <rect x={-1400} y={-1600} width={3900} height={2940} fill="url(#sil4-sky)" />
        <circle cx={330} cy={sunY} r={420 * sunGlow} fill="url(#sil4-sun)" opacity={0.75} />
        <Rays f={t} at={[330, sunY]} n={16} len={1500} a={0.32 + 0.25 * ringK} color="#ffd98a" speed={0.05} width={6} />
        <circle cx={330} cy={sunY} r={96} fill="#fff1c4" />
        {CITY.filter((b) => b.layer === 0).map((b, i) => <rect key={i} x={b.x} y={b.base - b.h} width={b.w} height={b.h + 400} fill="#5a3466" />)}
        <rect x={-1400} y={1296} width={3900} height={600} fill="#5a3466" />
      </g>
      <g transform={cam(z, F[0], F[1], 540, 1150)}>
        {/* the rings of sound across the sky (behind the tower and the near roofs) */}
        {RINGS.map((r, i) => <NoiseRings key={i} t={t} t0={r} at={BELL_C} gold n={4} r1={1500} dur={50} w={20} squash={0.78} />)}
        {/* mid city with windows */}
        {CITY.filter((b) => b.layer === 1).map((b, i) => (
          <g key={i}>
            <rect x={b.x} y={b.base - b.h} width={b.w} height={b.h + 700} fill="#2e1c40" />
            <rect x={b.x} y={b.base - b.h} width={5} height={b.h} fill="#ffb87a" opacity={0.25} />
            {b.win.map(([x, y], k) => { const l = lit(x, y); return <rect key={k} x={x} y={y} width={12} height={16} fill={l > 0 ? mixC("#3a2850", "#ffd27a", l) : "#3a2850"} />; })}
          </g>
        ))}
        {/* the bell tower */}
        <rect x={TW.x0} y={TW.floor} width={TW.x1 - TW.x0} height={1200} fill="url(#sil4-stone)" stroke="#120a16" strokeWidth={6} />
        {Array.from({ length: 22 }, (_, r) => <path key={r} d={`M${TW.x0} ${TW.floor + 40 + r * 44} L${TW.x1} ${TW.floor + 40 + r * 44}`} stroke="#2a1a28" strokeWidth={3} opacity={0.5} />)}
        <rect x={680} y={1170} width={70} height={120} rx={35} fill="#1a1020" /><rect x={690} y={1182} width={50} height={100} rx={25} fill={mixC("#2a1a30", "#ffcf6a", lit(715, 1230))} />
        {/* belfry: back wall in shadow */}
        <rect x={TW.x0} y={600} width={TW.x1 - TW.x0} height={TW.floor - 600} fill="#2a1a2c" />
        <path d={`M${TW.x0 + 40} ${TW.floor} L${TW.x0 + 40} ${TW.arch} A${(TW.x1 - TW.x0 - 80) / 2} 150 0 0 1 ${TW.x1 - 40} ${TW.arch} L${TW.x1 - 40} ${TW.floor} Z`} fill="#3c2440" />
        <Glow at={BELL_C} r={300} color={GOLD} a={0.35 + 0.5 * ringK} />
        {/* the bell frame beam, the wheel, the bell */}
        <rect x={TW.x0 + 30} y={PA[1] - 12} width={TW.x1 - TW.x0 - 60} height={24} fill="#4a2e1c" stroke="#000" strokeWidth={4} />
        <g transform={`rotate(${-beta} ${PA[0]} ${PA[1]})`}>
          <circle cx={PA[0]} cy={PA[1]} r={WHEEL_R} fill="none" stroke="#000" strokeWidth={14} />
          <circle cx={PA[0]} cy={PA[1]} r={WHEEL_R} fill="none" stroke="#8a5a32" strokeWidth={8} />
          {[0, 60, 120].map((a) => { const p = dir(a); return <line key={a} x1={PA[0] - p[0] * WHEEL_R} y1={PA[1] - p[1] * WHEEL_R} x2={PA[0] + p[0] * WHEEL_R} y2={PA[1] + p[1] * WHEEL_R} stroke="#6a4224" strokeWidth={6} />; })}
          {/* clapper: only the ball shows under the lip */}
          <g transform={`rotate(${clap} ${PA[0]} ${PA[1] + 30})`}>
            <line x1={PA[0]} y1={PA[1] + 30} x2={PA[0]} y2={PA[1] + 146} stroke="#2a2a30" strokeWidth={6} />
            <circle cx={PA[0]} cy={PA[1] + 148} r={9} fill="#3a3a40" stroke="#000" strokeWidth={3} />
          </g>
          <g transform={`translate(${PA[0]} ${PA[1] + 392 * PB}) scale(${PB})`}><Bell shine={1} glint={t >= RINGS[0] && t < RINGS[0] + 14 ? (t - RINGS[0]) / 14 : 0} /></g>
          <rect x={PA[0] - 70} y={PA[1] - 16} width={140} height={22} rx={5} fill="#5a3820" stroke="#000" strokeWidth={4} />
          <circle cx={PA[0]} cy={PA[1]} r={10} fill="#8a8a92" stroke="#000" strokeWidth={3} />
        </g>
        {/* the rope: off the wheel, through his hands, the tail to the floor */}
        <path d={ropeD} fill="none" stroke="#000" strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />
        <path d={ropeD} fill="none" stroke="#e8d6a8" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
        <Glow at={[youJ.head[0], youJ.head[1] + 30]} r={110} color="#ffffff" a={0.25} />
        <Hero x={PYX} y={PG} s={PSY} look={YOU_LOOK} pose={pose} shadow={0} />
        {/* pillars and arch in front, cornice, cap, warm side light */}
        <path d={`M${TW.x0} 600 L${TW.x1} 600 L${TW.x1} ${TW.floor} L${TW.x1 - 40} ${TW.floor} L${TW.x1 - 40} ${TW.arch} A${(TW.x1 - TW.x0 - 80) / 2} 150 0 0 0 ${TW.x0 + 40} ${TW.arch} L${TW.x0 + 40} ${TW.floor} L${TW.x0} ${TW.floor} Z`} fill="url(#sil4-stone)" stroke="#120a16" strokeWidth={6} />
        <rect x={TW.x0 - 20} y={TW.floor - 4} width={TW.x1 - TW.x0 + 40} height={26} fill="#6a4a4a" stroke="#120a16" strokeWidth={5} />
        <rect x={TW.x0 - 26} y={580} width={TW.x1 - TW.x0 + 52} height={30} fill="#7a5a52" stroke="#120a16" strokeWidth={5} />
        <path d={`M${TW.x0 - 10} 580 L${(TW.x0 + TW.x1) / 2} 470 L${TW.x1 + 10} 580 Z`} fill="#4a2c3c" stroke="#120a16" strokeWidth={6} strokeLinejoin="round" />
        <path d={`M${TW.x0 - 10} 580 L${(TW.x0 + TW.x1) / 2} 470`} stroke="#e0a070" strokeWidth={5} opacity={0.6} />
        <rect x={TW.x0} y={600} width={14} height={TW.floor - 600} fill="#f0c090" opacity={0.35} />
        {/* near roofs with windows, birds bursting off them */}
        {CITY.filter((b) => b.layer === 2).map((b, i) => (
          <g key={i}>
            <rect x={b.x} y={b.base - b.h} width={b.w} height={b.h + 300} fill="#160e20" />
            <path d={`M${b.x - 6} ${b.base - b.h} L${b.x + b.w + 6} ${b.base - b.h}`} stroke="#3a2440" strokeWidth={8} />
            {b.win.map(([x, y], k) => { const l = lit(x, y); return <rect key={k} x={x} y={y} width={12} height={16} fill={l > 0 ? mixC("#221630", "#ffc860", l) : "#221630"} />; })}
          </g>
        ))}
        {BIRDS.map((b, i) => {
          const tb = RINGS[0] + 1 + Math.hypot(b.x - BELL_C[0], b.y - BELL_C[1]) / 70 + b.ph * 5, tau = t - tb;
          if (tau < 0) return <PBird key={i} x={b.x} y={b.y} s={b.s * 0.7} flap={0.75} />;
          const x = b.x + b.vx * tau + 0.02 * b.vx * tau * tau, y = b.y + b.vy * tau + 0.035 * tau * tau;
          return <PBird key={i} x={x} y={y} s={b.s * (1 + tau * 0.004)} flap={tau * 0.18 + b.ph} />;
        })}
        {RINGS.map((r) => t >= r && t < r + 10 && <ImpactRing key={r} f={t} f0={r} at={BELL_C} size={220} dur={10} color="#fff6d0" flat={0.8} />)}
      </g>
    </g>
  );
};

// ---------------------------------------------------------------- scene
export const Scene4: React.FC<{ t: number }> = ({ t }) => {
  const label = LABELS.filter(([f]) => f <= t).pop()!;
  const pop = label[0] > 0 ? 1 + 0.3 * Math.exp(-(t - label[0]) / 3) : 1;
  const flash = t < FLASH ? 0 : t < FLASH + 6 ? ease.out((t - FLASH) / 2) : 1 - ease.inOut((t - FLASH - 6) / 6);
  const burstR = t >= FLASH && t < FLASH + 3 ? lerp(60, 1800, ease.out((t - FLASH) / 3)) : 0;
  return (
    <g>
      <defs>
        <linearGradient id="sil4-steel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#c4c6cc" /><stop offset="1" stopColor="#55575f" /></linearGradient>
      </defs>
      {t < POSTER ? <FoundryShot t={t} /> : <Poster t={t} />}
      {t < POSTER && (
        <g>
          <Caption t={t} at={-8} lines={["WORK HARD IN SILENCE."]} y={300} size={50} />
          <g transform={`translate(540 404) scale(${pop}) translate(-540 -404)`}>
            <Caption t={t} at={label[0] - 6} lines={[label[1]]} y={404} size={52} c="#c9c9cf" />
          </g>
        </g>
      )}
      {t >= POSTER && <Caption t={t} at={POSTER} lines={["WORK HARD IN SILENCE."]} y={205} size={44} />}
      {t >= POSTER && <Caption t={t} at={RINGS[0] - 1} lines={["LET SUCCESS", "MAKE THE NOISE."]} y={300} size={64} c={GOLD} />}
      {burstR > 0 && <circle cx={540} cy={1060} r={burstR} fill="#fffaf0" opacity={0.95} />}
      {flash > 0 && <rect x={0} y={0} width={1080} height={1920} fill="#fffdf6" opacity={flash} />}
    </g>
  );
};
