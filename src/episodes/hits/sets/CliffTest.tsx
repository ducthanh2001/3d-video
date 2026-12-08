// Test composition for the cliff set: the set + placeholder stick figures at its anchors + the frame number.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Hero, POSES } from "../../../kit/hero";
import { KitDefs } from "../../../kit/materials";
import { Stage, figS, project } from "../engine";
import { CliffSet, cliffApi } from "./cliff";

export const HitsCliffTest: React.FC = () => {
  const f = useCurrentFrame(), cam = cliffApi.cam(f), env = cliffApi.env(f), an = cliffApi.anchors(f);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Stage cam={cam} bg={env.bg} fog={env.fog} bloom={env.bloom} exposure={env.exposure}><CliffSet f={f} cam={cam} /></Stage>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute", left: 0, top: 0 }}>
        <KitDefs />
        {Object.entries(an).filter(([, a]) => a.mode !== "hidden").map(([k, a]) => { const p = project(cam, a.feet); return p.behind ? null : <g key={k}><Hero x={p.x} y={p.y} pose={POSES.stand()} s={figS(cam, a.feet, a.heightM)} flip={a.facing < 0} /><text x={p.x} y={p.y + 40} textAnchor="middle" fontSize={28} fill="#ff0">{k}:{a.mode}</text>{Object.entries(a.extra ?? {}).map(([n, v]) => { if (typeof v === "number") return null; const q = project(cam, v); return q.behind ? null : <g key={n}><circle cx={q.x} cy={q.y} r={9} fill="none" stroke="#0ff" strokeWidth={4} /><text x={q.x + 14} y={q.y + 8} fontSize={24} fill="#0ff">{n}</text></g>; })}</g>; })}
        <text x={30} y={60} fontSize={44} fill="#ff0" fontFamily="Impact">cliff f{f}</text>
      </svg>
    </AbsoluteFill>
  );
};
