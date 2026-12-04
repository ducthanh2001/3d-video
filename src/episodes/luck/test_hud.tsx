// Preview composition owned by the HUD agent (LKHudTest in Root.tsx): dark stage + dummy anchor dots so every text
// element of hud.tsx can be checked across the whole film. The big archer's head is on-screen top-right for LOSER.,
// OFF-SCREEN to the right for GIVE UP!, and off-screen above-right for HE WAS JUST LUCKY. (tests the edge-clamped bubble).
// inputProps {thumb: true} shows the thumbnail text layer instead (over a placeholder art frame).
import React from "react";
import { AbsoluteFill, getInputProps, useCurrentFrame } from "remotion";
import { V, lerp } from "../../kit/core";
import { B, sm } from "./tl";
import { Bubbles, Caption, Counter, HUD_REGIONS, Heads, Heartbeat, HudSvg, RedFlash, Region, TheLuck, ThumbText, Title, offScreen } from "./hud";

const path = (t: number, keys: [number, number, number][]): V => {
  if (t <= keys[0][0]) return [keys[0][1], keys[0][2]];
  for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) { const a = keys[i - 1], b = keys[i], u = sm(a[0], b[0], t); return [lerp(a[1], b[1], u), lerp(a[2], b[2], u)]; }
  const z = keys[keys.length - 1]; return [z[1], z[2]];
};
// big archer: on-screen top-right early, then the camera follows YOU so he drifts off the right edge, then far above-right
const bigHead = (t: number): V => path(t, [[0, 900, 600], [60, 960, 520], [110, 1260, 360], [300, 1320, 300], [560, 1200, -260], [720, 1200, -260]]);
const youHead = (t: number): V => path(t, [[0, 420, 1250], [480, 420, 1150], [505, 520, 1300], [720, 520, 1300]]);
const heads = (t: number): Heads => ({ big: bigHead(t) });

const Dot: React.FC<{ p?: V; c: string; label: string }> = ({ p, c, label }) =>
  p && !offScreen(p) ? (
    <g>
      <circle cx={p[0]} cy={p[1]} r={26} fill="none" stroke={c} strokeWidth={4} />
      <text x={p[0]} y={p[1] + 62} textAnchor="middle" fontFamily="Arial" fontSize={24} fill={c}>{label}</text>
    </g>
  ) : p ? (
    <text x={Math.min(1060, Math.max(20, p[0]))} y={Math.min(1900, Math.max(30, p[1]))} textAnchor="end" fontFamily="Arial" fontSize={22} fill={c}>
      {label} off ({Math.round(p[0])},{Math.round(p[1])})
    </text>
  ) : null;
const Rg: React.FC<{ r: Region; c: string }> = ({ r, c }) => <rect x={r.x0} y={r.y0} width={r.x1 - r.x0} height={r.y1 - r.y0} fill="none" stroke={c} strokeWidth={2} strokeDasharray="10 8" opacity={0.6} />;

const Thumb: React.FC = () => (
  <AbsoluteFill style={{ background: "linear-gradient(#2a2a30, #3a2a10)" }}>
    <HudSvg><ThumbText /></HudSvg>
  </AbsoluteFill>
);

export const LKHudTest: React.FC = () => {
  const t = useCurrentFrame();
  if ((getInputProps() as { thumb?: boolean }).thumb) return <Thumb />;
  const h = heads(t);
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 30%, #2a2a30 0%, #121215 70%)" }}>
      <HudSvg>
        <Rg r={HUD_REGIONS.title} c="#3af" />
        <Rg r={HUD_REGIONS.counter} c="#3af" />
        {t >= B.theLuck[0] && t <= B.theLuck[1] && <Rg r={HUD_REGIONS.theLuck} c="#fc3" />}
        {t >= B.caption[0] && t <= B.caption[1] && <Rg r={HUD_REGIONS.caption} c="#fc3" />}
        <Dot p={youHead(t)} c="#ff8a2a" label="YOU" />
        <Dot p={h.big} c="#aaa" label="BIG" />
        <RedFlash t={t} />
        <Heartbeat t={t} />
        <Title t={t} />
        <Counter t={t} />
        <Bubbles t={t} heads={h} />
        <TheLuck t={t} />
        <Caption t={t} />
        <text x={30} y={1890} fontFamily="Arial" fontSize={28} fill="#666">{t}</text>
      </HudSvg>
    </AbsoluteFill>
  );
};
