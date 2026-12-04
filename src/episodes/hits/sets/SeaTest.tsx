// Test composition for the sea set: the set + placeholder stick figures at its anchors (pose by mode), the board line
// (board -> nose), the wave words, and the frame number.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Hero, POSES } from "../../../kit/hero";
import { KitDefs } from "../../../kit/materials";
import { WAVE_WORDS } from "../events";
import { Stage, V3, figS, project } from "../engine";
import { SeaSet, seaApi } from "./sea";

export const HitsSeaTest: React.FC = () => {
  const f = useCurrentFrame(), cam = seaApi.cam(f), env = seaApi.env(f), an = seaApi.anchors(f);
  const keys = Object.keys(an).filter((k) => an[k].mode !== "hidden");
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Stage cam={cam} bg={env.bg} fog={env.fog} bloom={env.bloom} exposure={env.exposure}><SeaSet f={f} cam={cam} /></Stage>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute", left: 0, top: 0 }}>
        <KitDefs />
        {keys.map((k) => {
          const a = an[k], p = project(cam, a.feet);
          if (p.behind) return null;
          if (k.startsWith("word")) return <text key={k} x={p.x} y={p.y} textAnchor="middle" fontFamily="Impact" fontSize={90} fill="#fff" stroke="#000" strokeWidth={3}>{WAVE_WORDS[Number(k.slice(4))]}</text>;
          const s = figS(cam, a.feet, a.heightM), ex = a.extra ?? {};
          const b = ex.board as V3 | undefined, n = ex.nose as V3 | undefined;
          const pb = b ? project(cam, b) : null, pn = n ? project(cam, n) : null;
          const pose = a.mode === "sit" ? POSES.hugKnees() : a.mode === "stand" ? POSES.stand() : a.mode === "tumble" ? POSES.tuck() : POSES.lie();
          const rot = a.mode === "tumble" ? Number(ex.spin ?? 0) : a.mode === "under" ? -8 * a.facing : 0;
          return (
            <g key={k}>
              {pb && pn && !pb.behind && !pn.behind && <line x1={pb.x - (pn.x - pb.x)} y1={pb.y - (pn.y - pb.y)} x2={pn.x} y2={pn.y} stroke="#ff4fd8" strokeWidth={Math.max(3, s * 14)} strokeLinecap="round" />}
              <Hero x={p.x} y={p.y} pose={pose} s={s} flip={a.facing < 0} rot={rot} />
              <text x={p.x} y={p.y + 40} textAnchor="middle" fontSize={28} fill="#ff0">{k}:{a.mode}</text>
            </g>
          );
        })}
        <text x={30} y={60} fontSize={44} fill="#ff0" fontFamily="Impact">sea f{f}</text>
      </svg>
    </AbsoluteFill>
  );
};
