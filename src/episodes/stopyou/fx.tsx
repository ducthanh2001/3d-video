// Hit effects: the red manga impact flash (speed lines + rings + red tint, 6 frames), dust puffs, sweat drops.
import React from "react";
import { V, clamp, ease, hash } from "../../kit/core";

/** red manga-style impact flash in screen space, d = frames since the hit */
export const MangaFlash: React.FC<{ d: number; p: V; k?: number; seed: number; full?: boolean }> = ({ d, p, k = 1, seed, full = true }) => {
  const dur = full ? 6 : 4;
  if (d < 0 || d >= dur) return null;
  const a = 1 - d / dur, e = ease.out(d / dur), j = Math.floor(d / 2); // the lines re-jitter every 2 frames, like drawn cels
  const lines: React.ReactNode[] = [];
  const nL = full ? 44 : 16;
  for (let i = 0; i < nL; i++) {
    const ang = (i / nL) * Math.PI * 2 + (hash(seed + i * 3.1 + j) - 0.5) * 0.12;
    const r0 = (230 + 260 * hash(seed + i * 7.7 + j)) * k * (full ? 1 : 1.8), r1 = full ? 1500 : 900, w = (6 + 16 * hash(seed + i * 1.3)) * k;
    const c = Math.cos(ang), s = Math.sin(ang), nx = -s, ny = c;
    const tip: V = [p[0] + c * r0, p[1] + s * r0], b1: V = [p[0] + c * r1 + nx * w, p[1] + s * r1 + ny * w], b2: V = [p[0] + c * r1 - nx * w, p[1] + s * r1 - ny * w];
    lines.push(<path key={i} d={`M${tip[0].toFixed(1)} ${tip[1].toFixed(1)} L${b1[0].toFixed(1)} ${b1[1].toFixed(1)} L${b2[0].toFixed(1)} ${b2[1].toFixed(1)}Z`} fill={i % 3 === 0 ? "#ff3b30" : "#ffffff"} opacity={0.85} />);
  }
  return (
    <g opacity={a}>
      <rect x={0} y={0} width={1080} height={1920} fill="#ff1e14" opacity={full ? 0.2 : 0.08} style={{ mixBlendMode: "screen" }} />
      <g>{lines}</g>
      <ellipse cx={p[0]} cy={p[1]} rx={(90 + 420 * e) * k} ry={(34 + 150 * e) * k} fill="none" stroke="#ff3b30" strokeWidth={16 * a} />
      <ellipse cx={p[0]} cy={p[1]} rx={(60 + 260 * e) * k} ry={(22 + 92 * e) * k} fill="none" stroke="#ffffff" strokeWidth={7 * a} />
      {d < 2 && <circle cx={p[0]} cy={p[1]} r={120 * k} fill="#fff4ee" opacity={0.8} filter="url(#pw-b16)" />}
    </g>
  );
};

/** a dust puff on the ground (world), d = frames since it started */
export const Puff: React.FC<{ x: number; y: number; d: number; dur?: number; n?: number; size?: number; seed?: number; spread?: number }> = ({ x, y, d, dur = 26, n = 7, size = 40, seed = 1, spread = 1 }) => {
  if (d < 0 || d > dur) return null;
  const p = d / dur;
  return (
    <g>
      {Array.from({ length: n }, (_, k) => {
        const dir = (k - (n - 1) / 2) / ((n - 1) / 2 || 1);
        const cx = x + dir * (40 + 160 * ease.out(p)) * spread + (hash(seed + k) - 0.5) * 30;
        const cy = y - 10 - (20 + 50 * hash(seed * 3 + k)) * ease.out(p);
        return <circle key={k} cx={cx} cy={cy} r={size * (0.5 + 0.9 * p) * (0.7 + 0.5 * hash(seed + k * 2))} fill="#74747e" opacity={0.42 * (1 - p)} />;
      })}
    </g>
  );
};

/** a sweat drop thrown off the head (world), u = frames since it left, dir = -1 / +1 */
export const Drop: React.FC<{ p: V; u: number; dir: number; seed: number }> = ({ p, u, dir, seed }) => {
  if (u < 0 || u > 14) return null;
  const vx = dir * (4 + 4 * hash(seed)), vy = -(6 + 4 * hash(seed * 2));
  const x = p[0] + vx * u, y = p[1] + vy * u + 0.7 * u * u;
  const ang = (Math.atan2(vy + 1.4 * u, vx) * 180) / Math.PI - 90;
  return (
    <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${ang.toFixed(1)}) scale(1.6)`} opacity={clamp(1 - (u - 9) / 5)}>
      <path d="M0 -9 Q6 0 0 5 Q-6 0 0 -9Z" fill="#dff1ff" />
      <path d="M0 -9 Q6 0 0 5 Q-6 0 0 -9Z" fill="none" stroke="#8ec8ff" strokeWidth={1.2} />
    </g>
  );
};
