// Preview composition owned by the World agent (LPWorldTest in Root.tsx): the stadium through the film with a dummy camera that
// tracks X_KEY (zoom 0.9, ax 400, ay 1300) + crude neon dummies (YOU orange in lane 4, rivals grey in their lanes) to check contrast.
// Wide view: render with inputProps { wide: true } (z 0.25) to see the whole stadium.
import React from "react";
import { AbsoluteFill, getInputProps, useCurrentFrame } from "remotion";
import { GREY, ORANGE, RIVALS, X_KEY } from "./tl";
import { Back, Barrier, Beams, Cam, Confetti, Scoreboard, Sky, Stands, Track, WorldDefs, camTransform, laneScale, laneY } from "./world";

const keyX = (t: number) => {
  if (t >= 810) { const u = Math.min(1, (t - 810) / 30); return 2930 * (1 - u * u * (3 - 2 * u)); }
  if (t >= 600) return 2930;
  for (let i = 1; i < X_KEY.length; i++) if (t <= X_KEY[i].f) { const a = X_KEY[i - 1], b = X_KEY[i]; return a.x + ((b.x - a.x) * (t - a.f)) / (b.f - a.f); }
  return X_KEY[X_KEY.length - 1].x;
};
const smoothX = (t: number) => { let s = 0; for (let k = -6; k <= 6; k += 2) s += keyX(Math.max(0, t + k)); return s / 7; };

const Dummy: React.FC<{ x: number; y: number; s: number; c: string; down?: boolean }> = ({ x, y, s, c, down }) => {
  const d = down
    ? "M-260 -30 L0 -40 M0 -40 L200 -20 M-160 -34 L-60 -10"
    : "M0 -300 L-60 -150 L-30 0 M0 -300 L80 -160 L140 -10 M0 -300 L0 -460 M0 -440 L-90 -330 M0 -440 L100 -350";
  const hy = down ? -50 : -510, hx = down ? 250 : 0;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill="none" strokeLinecap="round">
      <path d={d} stroke={c} strokeWidth={26} opacity={0.45} filter="url(#lp-b12)" />
      <path d={d} stroke={c} strokeWidth={11} />
      <path d={d} stroke="#fff4e6" strokeWidth={4} />
      <circle cx={hx} cy={hy} r={44} stroke={c} strokeWidth={11} fill="#140406" />
    </g>
  );
};

export const LPWorldTest: React.FC = () => {
  const t = useCurrentFrame();
  const wide = Boolean((getInputProps() as { wide?: boolean }).wide);
  const yx = keyX(t);
  const cam: Cam = wide ? { cx: 1100, cy: 0, ax: 540, ay: 1060, z: 0.25 } : { cx: smoothX(t), cy: 0, ax: 400, ay: 1300, z: 0.9 };
  const rivals = RIVALS.map((n, i) => ({ n, x: Math.min(3300 + i * 90, -140 - 60 * i + 27 * t) }));
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <defs><WorldDefs /></defs>
        <Sky t={t} cam={cam} />
        <Back t={t} cam={cam} />
        <Stands t={t} cam={cam} />
        <Scoreboard t={t} cam={cam} />
        <Beams t={t} cam={cam} />
        <Track t={t} cam={cam} />
        <Barrier t={t} cam={cam} />
        <g transform={camTransform(cam)}>
          {rivals.slice().sort((a, b) => laneY(a.n) - laneY(b.n)).map((r) => <Dummy key={r.n} x={r.x} y={laneY(r.n)} s={1.3 * laneScale(r.n)} c={GREY} />)}
          <Dummy x={yx} y={0} s={1.3} c={ORANGE} down={t > 20 && t < 600 && (t < 60 || t > 425)} />
        </g>
        <Confetti t={t} cam={cam} />
        <text x={20} y={1900} fill="#666" fontSize={28}>{wide ? "WIDE " : ""}f{t}</text>
      </svg>
    </AbsoluteFill>
  );
};
