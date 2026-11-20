// 16:9 drawing helpers for the café long-form film: camera, speech/thought bubbles, YOU label, gold threads, rain, the CAFÉ FUND
// jar on screen, vignette/grain. Everything is a pure function of the frame (no state).
import React from "react";
import { clamp, lerp, ease, noise1, springF, Hero, LOOK_GREY, LOOK_WHITE } from "../../kit";
import type { EaseName, Pose, HeroLook, V } from "../../kit";
import { STRIDE } from "../../kit";

export const W = 1920, H = 1080;
export const GOLD = "#f2b640", RED = "#ff4b3e", INK = "#0b0b0d", BLUE = "#8fc0ff";
export const FONT = 'Impact, "Arial Narrow", sans-serif';
export const HAND = '"Segoe Print", "Comic Sans MS", "Arial", sans-serif';

/** smooth 0..1 between frames a and b */
export const sm = (a: number, b: number, t: number, e: EaseName = "inOut") => ease[e](clamp((t - a) / Math.max(1e-6, b - a)));

// ---------------------------------------------------------------- camera
export type CamKey = { t: number; x: number; y: number; z?: number; r?: number; e?: EaseName };
export const camAt = (t: number, keys: CamKey[]) => {
  const k0 = keys[0];
  let c = { x: k0.x, y: k0.y, z: k0.z ?? 1, r: k0.r ?? 0 };
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1], b = keys[i];
    if (t <= a.t) break;
    const p = ease[b.e ?? "inOut"](clamp((t - a.t) / Math.max(1e-6, b.t - a.t)));
    c = { x: lerp(a.x, b.x, p), y: lerp(a.y, b.y, p), z: lerp(a.z ?? 1, b.z ?? 1, p), r: lerp(a.r ?? 0, b.r ?? 0, p) };
  }
  return c;
};
/** world (x, y) at the frame centre, zoom z, roll r; a slow hand-held drift keeps held frames alive */
export const Cam: React.FC<{ t: number; keys: CamKey[]; drift?: number; children: React.ReactNode }> = ({ t, keys, drift = 1, children }) => {
  const c = camAt(t, keys);
  const dx = noise1(t * 0.013, 3) * 6 * drift, dy = noise1(t * 0.011, 7) * 4 * drift, dr = noise1(t * 0.009, 11) * 0.25 * drift;
  return <g transform={`translate(${W / 2 + dx} ${H / 2 + dy}) rotate(${c.r + dr}) scale(${c.z}) translate(${-c.x} ${-c.y})`}>{children}</g>;
};

// ---------------------------------------------------------------- bubbles
/** speech or thought bubble. `at` = box centre, `tip` = where the tail points (a head). Pops in with a spring at local frame t0. */
export const Bubble: React.FC<{ t: number; t0: number; t1?: number; at: V; tip: V; text: string; kind?: "say" | "think"; size?: number; w?: number; color?: string }> = ({ t, t0, t1 = 1e9, at, tip, text, kind = "say", size = 46, w, color = "#fff" }) => {
  if (t < t0 || t > t1 + 8) return null;
  const pop = springF(t, t0, 0.55, 2.4);
  const out = t > t1 ? 1 - clamp((t - t1) / 8) : 1;
  const lines = text.split("|");
  const width = w ?? Math.max(...lines.map((l) => l.length)) * size * 0.56 + 70;
  const height = lines.length * size * 1.12 + 44;
  const [cx, cy] = at;
  const s = Math.max(0.01, pop) * out;
  const words = (l: string) => l.split(/(\[[^\]]+\])/).filter(Boolean).map((p, i) =>
    p.startsWith("[") ? <tspan key={i} fill={RED}>{p.slice(1, -1)}</tspan> : <tspan key={i}>{p}</tspan>);
  const tail = kind === "say"
    ? <path d={`M${cx - 26} ${cy + height / 2 - 6} L${tip[0]} ${tip[1]} L${cx + 26} ${cy + height / 2 - 6} Z`} fill={color} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
    : <g>{[0.35, 0.62, 0.84].map((k, i) => <circle key={i} cx={lerp(cx, tip[0], k)} cy={lerp(cy + height / 2, tip[1], k)} r={16 - i * 4} fill={color} stroke={INK} strokeWidth={5} />)}</g>;
  return (
    <g transform={`translate(${cx} ${cy}) scale(${s}) translate(${-cx} ${-cy})`} opacity={out}>
      {tail}
      {kind === "say"
        ? <rect x={cx - width / 2} y={cy - height / 2} width={width} height={height} rx={30} fill={color} stroke={INK} strokeWidth={6} />
        : <ellipse cx={cx} cy={cy} rx={width / 2 + 24} ry={height / 2 + 18} fill={color} stroke={INK} strokeWidth={6} />}
      {kind === "say" && <path d={`M${cx - 20} ${cy + height / 2 - 4} L${cx + 20} ${cy + height / 2 - 4}`} stroke={color} strokeWidth={10} />}
      <text x={cx} y={cy - ((lines.length - 1) * size * 1.12) / 2 + size * 0.36} textAnchor="middle" fontFamily={FONT} fontSize={size} letterSpacing={1.5} fill={INK}>
        {lines.map((l, i) => <tspan key={i} x={cx} dy={i ? size * 1.12 : 0}>{words(l)}</tspan>)}
      </text>
    </g>
  );
};

/** thought bubble that holds a picture instead of words (children drawn inside a w x h box centred on `at`) */
export const ThinkPic: React.FC<{ t: number; t0: number; t1?: number; at: V; tip: V; w: number; h: number; clip?: boolean; children: React.ReactNode }> = ({ t, t0, t1 = 1e9, at, tip, w, h, clip, children }) => {
  if (t < t0 || t > t1 + 8) return null;
  const s = Math.max(0.01, springF(t, t0, 0.6, 2.2)) * (t > t1 ? 1 - clamp((t - t1) / 8) : 1);
  const [cx, cy] = at;
  return (
    <g transform={`translate(${cx} ${cy}) scale(${s}) translate(${-cx} ${-cy})`}>
      {[0.3, 0.58, 0.82].map((k, i) => <circle key={i} cx={lerp(cx, tip[0], k)} cy={lerp(cy + h / 2, tip[1], k)} r={18 - i * 5} fill="#fff" stroke={INK} strokeWidth={5} />)}
      <ellipse cx={cx} cy={cy} rx={w / 2 + 40} ry={h / 2 + 34} fill="#fff" stroke={INK} strokeWidth={6} />
      {clip && <defs><clipPath id={`tp${Math.round(cx)}-${Math.round(cy)}`}><ellipse cx={cx} cy={cy} rx={w / 2 + 30} ry={h / 2 + 24} /></clipPath></defs>}
      <g clipPath={clip ? `url(#tp${Math.round(cx)}-${Math.round(cy)})` : undefined}><g transform={`translate(${cx - w / 2} ${cy - h / 2})`}>{children}</g></g>
      {clip && <ellipse cx={cx} cy={cy} rx={w / 2 + 30} ry={h / 2 + 24} fill="none" stroke={INK} strokeWidth={5} />}
    </g>
  );
};

/** the YOU tag over the hero's head */
export const YouTag: React.FC<{ x: number; y: number; s?: number; a?: number }> = ({ x, y, s = 1, a = 1 }) => (
  <g opacity={a} transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-14 6 L0 22 L14 6" fill="#fff" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
    <text x={0} y={0} textAnchor="middle" fontFamily={FONT} fontSize={44} letterSpacing={4} fill="#fff" stroke={INK} strokeWidth={7} paintOrder="stroke">YOU</text>
  </g>
);

/** plain caption on an object / a sign (not narration) */
export const Tag: React.FC<{ x: number; y: number; s: string; size?: number; c?: string; a?: number; anchor?: "start" | "middle" | "end" }> = ({ x, y, s, size = 40, c = "#fff", a = 1, anchor = "middle" }) => (
  <text x={x} y={y} opacity={a} textAnchor={anchor} fontFamily={FONT} fontSize={size} letterSpacing={2} fill={c} stroke={INK} strokeWidth={size * 0.16} paintOrder="stroke">{s}</text>
);

// ---------------------------------------------------------------- gold threads (the "universe")
export const Thread: React.FC<{ a: V; b: V; p: number; bow?: number; w?: number; glow?: number; id: string }> = ({ a, b, p, bow = -0.25, w = 5, glow = 1, id }) => {
  if (p <= 0) return null;
  const mx = (a[0] + b[0]) / 2 + (b[1] - a[1]) * bow, my = (a[1] + b[1]) / 2 - (b[0] - a[0]) * bow;
  const d = `M${a[0]} ${a[1]} Q${mx} ${my} ${b[0]} ${b[1]}`;
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]) * 1.25 + 10;
  return (
    <g>
      <path d={d} stroke={GOLD} strokeWidth={w * 5} fill="none" opacity={0.18 * glow} strokeDasharray={`${L * p} ${L}`} filter="url(#k-blur30)" strokeLinecap="round" />
      <path id={id} d={d} stroke={GOLD} strokeWidth={w} fill="none" strokeDasharray={`${L * p} ${L}`} strokeLinecap="round" />
      <path d={d} stroke="#fff6d8" strokeWidth={w * 0.35} fill="none" strokeDasharray={`${L * p} ${L}`} opacity={0.8} strokeLinecap="round" />
    </g>
  );
};
export const Glow: React.FC<{ x: number; y: number; r: number; a?: number; c?: string }> = ({ x, y, r, a = 0.5, c = GOLD }) => (
  <circle cx={x} cy={y} r={r} fill={c} opacity={a} filter="url(#k-blur30)" />
);

// ---------------------------------------------------------------- weather and light
export const Rain: React.FC<{ f: number; a?: number; n?: number; x0?: number; x1?: number; y0?: number; y1?: number; slant?: number }> = ({ f, a = 0.5, n = 140, x0 = -200, x1 = 2200, y0 = -100, y1 = 1180, slant = 0.18 }) => (
  <g opacity={a} stroke="#c9d6e6" strokeWidth={2.4} strokeLinecap="round">
    {Array.from({ length: n }, (_, i) => {
      const h1 = Math.sin(i * 91.7) * 0.5 + 0.5, h2 = Math.sin(i * 37.3 + 1.7) * 0.5 + 0.5;
      const sp = 38 + h2 * 20, len = 34 + h1 * 30;
      const y = y0 + (((f * sp + h1 * (y1 - y0)) % (y1 - y0)) + (y1 - y0)) % (y1 - y0);
      const x = x0 + h2 * (x1 - x0) - y * slant;
      return <line key={i} x1={x} y1={y} x2={x - len * slant} y2={y - len} />;
    })}
  </g>
);
export const Vig: React.FC<{ a?: number }> = ({ a = 1 }) => <rect x={0} y={0} width={W} height={H} fill="url(#cf-vig)" opacity={a} />;
export const Grain: React.FC<{ f: number; a?: number }> = ({ f, a = 0.06 }) => (
  <rect x={0} y={0} width={W} height={H} filter={`url(#cf-grain${f % 4})`} opacity={a} />
);
export const Defs16: React.FC = () => (
  <defs>
    <radialGradient id="cf-vig" cx="50%" cy="50%" r="72%"><stop offset="58%" stopColor="#000" stopOpacity={0} /><stop offset="100%" stopColor="#000" stopOpacity={0.62} /></radialGradient>
    {[0, 1, 2, 3].map((k) => (
      <filter key={k} id={`cf-grain${k}`} x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={1} seed={k * 7 + 1} />
        <feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.55 0" />
      </filter>
    ))}
  </defs>
);

// ---------------------------------------------------------------- people
export const greyLook = (g: number): HeroLook => ({ ...LOOK_GREY, body: `rgb(${g},${g},${g})`, far: `rgb(${Math.round(g * 0.72)},${Math.round(g * 0.72)},${Math.round(g * 0.72)})` });
export { LOOK_WHITE };

/** a walker: root x after t frames from x0 at `speed` px/frame (negative = left), feet planted */
export const walking = (t: number, x0: number, speed: number, energy = 1, s = 1) => {
  const x = x0 + t * speed;
  const phase = (t * Math.abs(speed)) / (2 * STRIDE * energy * s);
  return { x, phase, flip: speed < 0 };
};
/** distance covered after t frames when the speed (px/frame) changes over time: sum of speed(k) for each frame k */
export const distAt = (t: number, speed: (k: number) => number) => {
  let d = 0;
  const n = Math.floor(t);
  for (let k = 0; k < n; k++) d += speed(k);
  return d + (t - n) * speed(n);
};
export { Hero };
export type { Pose };
