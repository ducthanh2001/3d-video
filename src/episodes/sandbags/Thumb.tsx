// SOME PEOPLE ARE SANDBAGS.  Thumbnail (integrator): two stacked panels, BEFORE (top) / AFTER (bottom), one huge serif line each.
//   BEFORE: the balloon stuck over the dark grass, 3 taut ropes, the hooded holder - "WHY WON'T IT RISE?" (RISE red)
//   AFTER:  the balloon above the gold clouds, arms wide - "CUT THE ROPE." (ROPE gold)
import React from "react";
import { AbsoluteFill } from "remotion";
import { SceneGL } from "./scene";
import { alt, GOLD, RED, SERIF, WHITE } from "./tl";
import type { Cam } from "./cam";

const BEFORE_T = 300, AFTER_T = 574;
const beforeCam: Cam = { pos: [3.0, 6.2, 9.4], target: [0, 1.6, -0.6], fov: 50, roll: 0 };
const afterCam = (): Cam => { const a = alt(AFTER_T); return { pos: [5.5, a - 1.5, 13], target: [0, a + 4.5, 0], fov: 62, roll: 0 }; };

const Line: React.FC<{ y: number; parts: [string, string][]; fs: number }> = ({ y, parts, fs }) => (
  <div style={{ position: "absolute", left: 0, right: 0, top: y, textAlign: "center", fontFamily: SERIF, fontWeight: 700, fontSize: fs, lineHeight: 1, letterSpacing: 1,
    WebkitTextStroke: `${Math.round(fs * 0.06)}px #000`, paintOrder: "stroke", textShadow: "0 0 30px rgba(0,0,0,0.95), 0 0 12px rgba(0,0,0,0.9)" } as React.CSSProperties}>
    {parts.map(([s, c], i) => <span key={i} style={{ color: c }}>{s}</span>)}
  </div>
);

export const SBThumb: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 954, overflow: "hidden" }}>
      <SceneGL t={BEFORE_T} cam={beforeCam} w={1080} h={954} />
      <Line y={70} fs={104} parts={[["WHY WON'T IT ", WHITE], ["RISE?", RED]]} />
    </div>
    <div style={{ position: "absolute", left: 0, top: 966, width: 1080, height: 954, overflow: "hidden" }}>
      <SceneGL t={AFTER_T} cam={afterCam()} w={1080} h={954} />
      <Line y={786} fs={114} parts={[["CUT THE ", WHITE], ["ROPE.", GOLD]]} />
    </div>
  </AbsoluteFill>
);
