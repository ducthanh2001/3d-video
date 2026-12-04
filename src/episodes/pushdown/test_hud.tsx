// Preview composition owned by the Hud agent (PDHudTest in Root.tsx): dark stage + dummy anchor dots moving roughly along
// the script so every text element of hud.tsx can be checked across the whole film.
// inputProps {thumb: true} shows the thumbnail text layer instead (over a placeholder art frame).
import React from "react";
import { AbsoluteFill, getInputProps, useCurrentFrame } from "remotion";
import { V, ease, clamp, lerp } from "../../kit/core";
import { DROP, heightM, plateDepth, sm } from "./tl";
import { Bubbles, Caption, Counter, HUD_REGIONS, Heads, Heartbeat, HudSvg, PressureFlash, Region, ThumbText, Title } from "./hud";

const path = (t: number, keys: [number, number, number][]): V => {
  if (t <= keys[0][0]) return [keys[0][1], keys[0][2]];
  for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) { const a = keys[i - 1], b = keys[i], u = sm(a[0], b[0], t); return [lerp(a[1], b[1], u), lerp(a[2], b[2], u)]; }
  const z = keys[keys.length - 1]; return [z[1], z[2]];
};
// rough screen heads: YOU sinks with the plate, THEM on the ledge upper right, two more THEM climb on the stack
const youHead = (t: number): V => (t < DROP ? [470, 1180 + plateDepth(t) * 0.5] : path(t, [[600, 470, 1380], [640, 520, 900], [700, 540, 1000], [840, 540, 1000]]));
const bigHead = (t: number): V => [850 + Math.sin(t * 0.12) * 6, 760];
const stackHead = (t: number): V => path(t, [[200, 160, 860], [270, 160, 860], [292, 380, 640], [560, 380, 660]]);
const stomperHead = (): V => [740, 1120];
const pitHead = (t: number): V => [560 + Math.sin(t * 0.2) * 4, 1460];
const LAUNCH: Region = { x0: 760, y0: 1300, x1: 1000, y1: 1400 }; // dummy LAUNCH screen to keep clear

const heads = (t: number): Heads => ({
  big: t < 560 ? bigHead(t) : undefined,
  stack: t >= 200 && t < 600 ? stackHead(t) : undefined,
  stomper: t >= 380 && t < 440 ? stomperHead() : undefined,
  you: t < 690 ? youHead(t) : undefined,
  pit: t >= 690 && t < 760 ? pitHead(t) : undefined,
});
const meters = (t: number) => (t < DROP ? heightM(plateDepth(t)) : t < 818 ? 1000 * ease.out(clamp((t - DROP) / 66)) : 0);

const Dot: React.FC<{ p?: V; c: string; label: string }> = ({ p, c, label }) =>
  p ? (
    <g>
      <circle cx={p[0]} cy={p[1]} r={26} fill="none" stroke={c} strokeWidth={4} />
      <text x={p[0]} y={p[1] + 62} textAnchor="middle" fontFamily="Arial" fontSize={24} fill={c}>{label}</text>
    </g>
  ) : null;
const Rg: React.FC<{ r: Region; c: string }> = ({ r, c }) => <rect x={r.x0} y={r.y0} width={r.x1 - r.x0} height={r.y1 - r.y0} fill="none" stroke={c} strokeWidth={2} strokeDasharray="10 8" opacity={0.6} />;

const Thumb: React.FC = () => (
  <AbsoluteFill style={{ background: "linear-gradient(#2a2a30, #3a2a10)" }}>
    <HudSvg><ThumbText /></HudSvg>
  </AbsoluteFill>
);

export const PDHudTest: React.FC = () => {
  const t = useCurrentFrame();
  if ((getInputProps() as { thumb?: boolean }).thumb) return <Thumb />;
  const h = heads(t);
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 30%, #2a2a30 0%, #121215 70%)" }}>
      <HudSvg>
        <Rg r={HUD_REGIONS.title1} c="#3af" />
        <Rg r={t >= 606 && t < 830 ? HUD_REGIONS.counterPost : HUD_REGIONS.counterPre} c="#3af" />
        {t >= 380 && t < 520 && <Rg r={LAUNCH} c="#fc3" />}
        <Dot p={h.you} c="#ff8a2a" label="YOU" />
        <Dot p={h.big} c="#aaa" label="BIG" />
        <Dot p={h.stack} c="#888" label="STACK" />
        <Dot p={h.stomper} c="#888" label="STOMP" />
        <Dot p={h.pit} c="#888" label="PIT" />
        <PressureFlash t={t} />
        <Heartbeat t={t} />
        <Title t={t} />
        <Counter t={t} m={meters(t)} />
        <Bubbles t={t} heads={h} place={{ you: { dx: -60 }, stomper: { dx: 40 }, pit: { lift: 40 } }} avoid={t >= 380 && t < 520 ? [LAUNCH] : []} />
        <Caption t={t} />
        <text x={30} y={1890} fontFamily="Arial" fontSize={28} fill="#666">{t}</text>
      </HudSvg>
    </AbsoluteFill>
  );
};
