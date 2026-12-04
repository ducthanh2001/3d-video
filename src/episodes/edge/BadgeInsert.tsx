// The close-up (Q.insert = 396-452): the 9 TO 5 badge YOU threw spins down onto the carpet, the focus racks onto it, and his
// foot steps past it and leaves. Full-frame 2D over the 3D frame (the camera "cuts" to it).
import React from "react";
import { clamp, ease, lerp } from "../../kit/core";
import { Q } from "./events";

const INK = "#0b0b0d", RED = "#e2382f";
const sm = (a: number, b: number, x: number) => ease.inOut(clamp((x - a) / Math.max(1e-6, b - a)));

export const BadgeInsert: React.FC<{ f: number }> = ({ f }) => {
  if (f < Q.insert[0] || f >= Q.insert[1]) return null;
  const t = f - Q.insert[0], land = Q.badgeLand - Q.insert[0];
  // the badge: falls and spins, lands, bounces a hair, slides to rest
  const fall = clamp(t / land), fe = fall * fall;
  const bounce = t > land ? Math.exp(-(t - land) * 0.35) * Math.abs(Math.sin((t - land) * 0.9)) * 26 : 0;
  const slide = t > land ? (1 - Math.exp(-(t - land) * 0.3)) * 38 : 0;
  const bx = lerp(640, 560, fall) + slide, by = lerp(-260, 1080, fe) - bounce;
  const rot = t < land ? lerp(-160, -8, ease.out(fall)) : -8 + slide * 0.05;
  const tilt = t < land ? Math.cos(t * 0.6) : 1; // spinning card: its width flips through edge-on
  const kick = t >= land && t < land + 6 ? (land + 6 - t) * 3 : 0;
  // rack focus: the background is soft; the badge is soft while it falls, sharp once it lands
  const blurBg = 14, blurCard = t < land ? 6 * (1 - fall) : 0;
  const push = 1 + 0.06 * (t / (Q.insert[1] - Q.insert[0]));
  // his foot steps past and leaves
  const step = sm(28, 36, t) - sm(44, 52, t);
  const footY = lerp(-500, 1180, step), footX = lerp(300, 250, step);
  return (
    <g transform={`translate(540 ${960 + kick}) scale(${push.toFixed(4)}) translate(-540 -960)`}>
      <defs>
        <filter id="ins-bg" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation={blurBg} /></filter>
        <filter id="ins-card" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation={blurCard} /></filter>
        <filter id="ins-foot"><feGaussianBlur stdDeviation={4} /></filter>
        <linearGradient id="ins-floor" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5c6b7c" /><stop offset="0.45" stopColor="#3d4a59" /><stop offset="1" stopColor="#262f3a" />
        </linearGradient>
        <linearGradient id="ins-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f6e2b8" /><stop offset="1" stopColor="#cfd9e2" />
        </linearGradient>
        <pattern id="ins-carpet" width="14" height="14" patternUnits="userSpaceOnUse">
          <rect width="14" height="14" fill="transparent" /><circle cx="3" cy="4" r="1.6" fill="#000" opacity="0.18" /><circle cx="10" cy="10" r="1.4" fill="#fff" opacity="0.07" />
        </pattern>
      </defs>
      {/* far: the office out of focus, the open edge bright behind */}
      <g filter="url(#ins-bg)">
        <rect x={-100} y={-100} width={1280} height={760} fill="url(#ins-sky)" />
        <rect x={-100} y={560} width={1280} height={1500} fill="url(#ins-floor)" />
        {[0, 1, 2].map((k) => <rect key={k} x={-60 + k * 420} y={420 - k * 30} width={300} height={70} fill="#e9ecef" opacity={0.75} />)}
        {[0, 1, 2].map((k) => <rect key={`m${k}`} x={-10 + k * 420} y={330 - k * 30} width={120} height={90} fill="#1c2026" opacity={0.8} />)}
        <rect x={820} y={360} width={110} height={70} fill="#ff4b3e" opacity={0.85} />
      </g>
      {/* near carpet in focus */}
      <rect x={-100} y={760} width={1280} height={1300} fill="url(#ins-carpet)" opacity={0.9} />
      <rect x={-100} y={560} width={1280} height={300} fill="url(#ins-floor)" opacity={0.0} />
      {/* contact shadow once it lies */}
      <ellipse cx={bx + 10} cy={by + 230} rx={220 * clamp(fall * 1.2)} ry={34} fill="#000" opacity={0.35 * fe} />
      {/* the lanyard */}
      <path d={`M${bx - 60} ${by - 210} C ${bx - 260} ${by - 380 + (1 - fall) * 300}, ${bx - 420} ${by + 40}, ${bx - 300} ${by + 230} S ${bx - 80} ${by + 260}, ${bx + 60} ${by - 210}`}
        stroke="#2a3a5a" strokeWidth={18} fill="none" strokeLinecap="round" filter="url(#ins-card)" />
      {/* the card */}
      <g filter="url(#ins-card)" transform={`translate(${bx} ${by}) rotate(${rot}) scale(${Math.max(0.08, Math.abs(tilt)).toFixed(3)} 1)`}>
        <rect x={-190} y={-250} width={380} height={500} rx={22} fill="#fbfbf8" stroke={INK} strokeWidth={8} />
        <rect x={-190} y={-250} width={380} height={96} rx={20} fill={RED} />
        <rect x={-190} y={-180} width={380} height={26} fill={RED} />
        <rect x={-36} y={-232} width={72} height={20} rx={10} fill="#fbfbf8" stroke={INK} strokeWidth={4} />
        <rect x={-110} y={-130} width={220} height={190} rx={8} fill="#d9dde1" stroke={INK} strokeWidth={5} />
        <circle cx={0} cy={-62} r={40} fill="#f7f7f5" stroke={INK} strokeWidth={6} />
        <path d="M -70 60 Q 0 -30 70 60 Z" fill="#f7f7f5" stroke={INK} strokeWidth={6} />
        <rect x={-48} y={-74} width={96} height={20} rx={8} fill={RED} stroke={INK} strokeWidth={3} />
        <text x={0} y={160} textAnchor="middle" fontFamily='Impact, "Arial Narrow", sans-serif' fontSize={104} fill={INK} letterSpacing={4}>9 TO 5</text>
        {[...Array(18)].map((_, k) => <rect key={k} x={-120 + k * 13.5} y={190} width={k % 3 === 0 ? 7 : 4} height={36} fill={INK} />)}
      </g>
      {/* his foot (foreground, a little soft) */}
      {step > 0.01 && (
        <g filter="url(#ins-foot)">
          <path d={`M${footX} ${footY - 900} L${footX + 8} ${footY}`} stroke={INK} strokeWidth={128} strokeLinecap="round" />
          <path d={`M${footX} ${footY - 900} L${footX + 8} ${footY}`} stroke="#f7f7f5" strokeWidth={112} strokeLinecap="round" />
          <ellipse cx={footX + 40} cy={footY + 40} rx={110} ry={46} fill="#f7f7f5" stroke={INK} strokeWidth={8} />
        </g>
      )}
    </g>
  );
};
