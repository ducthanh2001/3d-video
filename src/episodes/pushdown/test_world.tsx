// Preview composition owned by the World agent (PDWorldTest in Root.tsx): the whole world through the film with a simple camera
// (z 0.62, plate at screen y 1250) that follows a dummy YOU up the pole after the drop. Dummies: orange boxes for YOU, grey for THEM.
// Wide view: inputProps { wide: true } (z 0.3).
import React from "react";
import { AbsoluteFill, getInputProps, useCurrentFrame } from "remotion";
import { V, ease, lerp } from "../../kit/core";
import { DROP, GREY, LEDGE, ORANGE, PLATE_CX, TOP_Y, plateDepth, sm } from "./tl";
import { Cam, Crane, Debris, LaunchScreen, Ledge, PDWorldDefs, Pit, Plate, Pole, PressureGauge, Sky, Spring, Weights, CloudsFront, camTransform, leverGrip } from "./world";

/** dummy YOU's shoulder height above the plate (stands, kneels, sinks into a push-up) */
const youHt = (t: number) => {
  const k: [number, number][] = [[0, 430], [4, 340], [60, 300], [135, 250], [210, 210], [290, 150], [600, 150]];
  for (let i = 1; i < k.length; i++) if (t <= k[i][0]) { const [a, va] = k[i - 1], [b, vb] = k[i]; return lerp(va, vb, sm(a, a + Math.min(8, b - a), t)); }
  return 430;
};
/** dummy YOU's feet y after the drop: rides the plate, then shoots up to TOP_Y by 662 */
const youFeet = (t: number) => (t < DROP ? plateDepth(t) : lerp(plateDepth(Math.min(t, 604)), TOP_Y, ease.inOut((t - 604) / 58)));
const shoulders = (t: number): V => [PLATE_CX, (t < DROP ? plateDepth(t) : youFeet(t)) - youHt(t)];

export const PDWorldTest: React.FC = () => {
  const t = useCurrentFrame();
  const wide = Boolean((getInputProps() as { wide?: boolean }).wide);
  const feet = youFeet(t);
  const cy = t < DROP ? 0 : Math.max(TOP_Y, feet);
  const cam: Cam = wide ? { cx: 300, cy: -300, ax: 540, ay: 1100, z: 0.3 } : { cx: 420, cy, ax: 540, ay: 1250, z: 0.62 };
  const sh = shoulders(t), up = youHt(t);
  const g = leverGrip(t);
  const trophyAt = (f: number): V | null => (f >= 668 ? [PLATE_CX + 70, TOP_Y - 470] : null);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <defs><PDWorldDefs /></defs>
        <Sky t={t} cam={cam} />
        <Pit t={t} cam={cam} />
        <Ledge t={t} cam={cam} />
        <Pole t={t} cam={cam} trophyAt={trophyAt} />
        <LaunchScreen t={t} cam={cam} />
        <Spring t={t} cam={cam} />
        <Plate t={t} cam={cam} />
        <PressureGauge t={t} cam={cam} />
        <Crane t={t} cam={cam} shoulders={shoulders} />
        <g transform={camTransform(cam)}>
          {/* THEM dummies on the ledge */}
          {[960, 1160, 1340].map((x, i) => (i === 0 || t > 200 + i * 12) && t < DROP ? <rect key={x} x={x - 40} y={LEDGE.y - 540} width={80} height={540} fill="none" stroke={GREY} strokeWidth={10} /> : null)}
          {/* YOU dummy: body + an arm to the lever */}
          <rect x={sh[0] - 45} y={sh[1] - 110} width={90} height={up + 110} fill="#1a0c04" stroke={ORANGE} strokeWidth={11} />
          <circle cx={sh[0]} cy={sh[1] - 150} r={46} fill="#140406" stroke={ORANGE} strokeWidth={11} />
          {t >= 240 && t < 610 && <path d={`M${sh[0] + 40} ${sh[1] + 20}L${g[0]} ${g[1]}`} stroke={ORANGE} strokeWidth={11} />}
        </g>
        <Weights t={t} cam={cam} shoulders={shoulders} />
        <Debris t={t} cam={cam} shoulders={shoulders} />
        <CloudsFront t={t} cam={cam} />
        <text x={20} y={1900} fill="#666" fontSize={28}>{wide ? "WIDE " : ""}f{t}</text>
      </svg>
    </AbsoluteFill>
  );
};
