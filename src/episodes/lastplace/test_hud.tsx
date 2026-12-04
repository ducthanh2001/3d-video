// Preview composition owned by the Hud agent (LPHudTest in Root.tsx): dark stage + dummy anchors moving roughly along
// the script so every text element of hud.tsx can be checked across the whole film.
// inputProps {thumb: true} shows the thumbnail text layer instead (over a placeholder art frame).
import React from "react";
import { AbsoluteFill, getInputProps, useCurrentFrame } from "remotion";
import { V, lerp } from "../../kit/core";
import { B, X_KEY, sm } from "./tl";
import { CrowdHeckles, youLineBox, Caption, Counter, CrowdLol, FanShouts, Heartbeat, HudSvg, LINES, OfficialLine, RedVignette, Region, RivalLine, Snap, ThumbText, Title, YouLines, bubbleBox } from "./hud";

const xAt = (t: number) => {
  if (t <= 0) return X_KEY[0].x;
  for (let i = 1; i < X_KEY.length; i++) if (t <= X_KEY[i].f) { const a = X_KEY[i - 1], b = X_KEY[i]; return lerp(a.x, b.x, (t - a.f) / (b.f - a.f)); }
  return X_KEY[X_KEY.length - 1].x;
};
const path = (t: number, keys: [number, number, number][]): V => {
  if (t <= keys[0][0]) return [keys[0][1], keys[0][2]];
  for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) { const a = keys[i - 1], b = keys[i], u = sm(a[0], b[0], t); return [lerp(a[1], b[1], u), lerp(a[2], b[2], u)]; }
  const z = keys[keys.length - 1]; return [z[1], z[2]];
};
// YOU's head on screen (camera roughly follows him)
const youHead = (t: number): V => {
  const p = path(t, [[0, 540, 1000], [6, 550, 1000], [20, 600, 1250], [40, 600, 1390], [60, 590, 1400], [100, 560, 1250], [150, 540, 1020], [420, 540, 1020], [430, 540, 1400], [600, 540, 1430], [650, 540, 1420], [668, 540, 900], [700, 540, 880], [718, 540, 640], [735, 540, 880], [752, 540, 620], [770, 540, 880], [812, 540, 1000]]);
  const hop = t > 150 && t < 420 ? -Math.abs(Math.sin((t - 150) * 0.16)) * 50 : 0;
  return [p[0], p[1] + hop];
};
const rivalHead = (t: number): V => path(t, [[150, 900, 980], [300, 860, 990]]);
const officialHead = (t: number): V => path(t, [[300, 120, 1030], [318, 300, 1030], [420, 300, 1030]]);
const STANDS: Region = { x0: 40, y0: 500, x1: 1040, y1: 880 };
const FANS: Region = { x0: 40, y0: 480, x1: 1040, y1: 800 };
// a dummy keep-clear box inside the stands (blue dashes) to prove CrowdHeckles' avoid works
const TEST_AVOID: Region = { x0: 440, y0: 720, x1: 660, y1: 800 };

const Dot: React.FC<{ p: V; c: string; label: string }> = ({ p, c, label }) => (
  <g>
    <circle cx={p[0]} cy={p[1]} r={26} fill="none" stroke={c} strokeWidth={4} />
    <text x={p[0]} y={p[1] + 62} textAnchor="middle" fontFamily="Arial" fontSize={24} fill={c}>{label}</text>
  </g>
);

const Thumb: React.FC = () => (
  <AbsoluteFill style={{ background: "linear-gradient(#3a3020, #15120c)" }}>
    <HudSvg><ThumbText /></HudSvg>
  </AbsoluteFill>
);

export const LPHudTest: React.FC = () => {
  const t = useCurrentFrame();
  if ((getInputProps() as { thumb?: boolean }).thumb) return <Thumb />;
  const yh = youHead(t), rh = rivalHead(t), oh = officialHead(t);
  const knee: V = [560, 1270];
  const rivalBox = bubbleBox(LINES.rival, rh, -40).region;
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 35%, #2a2a30 0%, #121215 70%)" }}>
      <HudSvg>
        <rect x={STANDS.x0} y={STANDS.y0} width={STANDS.x1 - STANDS.x0} height={STANDS.y1 - STANDS.y0} fill="#ffffff" opacity={0.04} />
        <line x1={0} x2={1080} y1={1480} y2={1480} stroke="#444" strokeWidth={3} />
        <Dot p={yh} c="#ff8a2a" label="YOU" />
        {t >= 150 && t < 300 && <Dot p={rh} c="#aaa" label="#1" />}
        {t >= 300 && t < 420 && <Dot p={oh} c="#888" label="OFFICIAL" />}
        {t < 40 && <Dot p={knee} c="#f33" label="knee" />}
        <RedVignette t={t} />
        <Heartbeat t={t} />
        <Title t={t} />
        <Counter t={t} x={xAt(t)} />
        <Snap t={t} knee={knee} />
        <YouLines t={t} head={yh} />
        <RivalLine t={t} head={rh} dx={-40} />
        <OfficialLine t={t} head={oh} />
        <CrowdLol t={t} region={STANDS} avoid={t >= B.winnerMock[0] && t <= B.winnerMock[1] ? [rivalBox] : []} />
        {t >= 425 && t <= 525 && <rect x={TEST_AVOID.x0} y={TEST_AVOID.y0} width={TEST_AVOID.x1 - TEST_AVOID.x0} height={TEST_AVOID.y1 - TEST_AVOID.y0} fill="none" stroke="#3af" strokeWidth={3} strokeDasharray="10 8" />}
        <CrowdHeckles t={t} region={STANDS} avoid={(f) => [youLineBox(f, youHead(f)), TEST_AVOID]} />
        <FanShouts t={t} region={FANS} />
        <Caption t={t} />
        <text x={30} y={1890} fontFamily="Arial" fontSize={28} fill="#666">{t}</text>
      </HudSvg>
    </AbsoluteFill>
  );
};
