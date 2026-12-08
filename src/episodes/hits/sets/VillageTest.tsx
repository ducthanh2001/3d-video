// Test composition for the village set: the set + placeholder stick figures at its anchors + the frame number.
// Yellow dots = the anchors' extra points (rope, hub, pin, bulb, hammerAt); a white line = YOU's rope from `rope` to his hands.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Hero, POSES } from "../../../kit/hero";
import { KitDefs } from "../../../kit/materials";
import { V3, Stage, figS, project } from "../engine";
import { VillageSet, villageApi } from "./village";

export const HitsVillageTest: React.FC = () => {
  const f = useCurrentFrame(), cam = villageApi.cam(f), env = villageApi.env(f), an = villageApi.anchors(f);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Stage cam={cam} bg={env.bg} fog={env.fog} bloom={env.bloom} exposure={env.exposure}><VillageSet f={f} cam={cam} /></Stage>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute", left: 0, top: 0 }}>
        <KitDefs />
        {Object.entries(an).filter(([, a]) => a.mode !== "hidden").map(([k, a]) => {
          const p = project(cam, a.feet), s = figS(cam, a.feet, a.heightM);
          if (p.behind) return null;
          const pts = Object.entries(a.extra ?? {}).filter(([, v]) => Array.isArray(v)) as [string, V3][];
          const rope = a.extra?.rope as V3 | undefined, rp = rope ? project(cam, rope) : null;
          return (
            <g key={k}>
              {k === "you" && rp && f >= 212 && f < 286 && <line x1={rp.x} y1={rp.y} x2={p.x + 20 * s} y2={p.y - 300 * s} stroke="#e8e2d4" strokeWidth={Math.max(1.5, 4 * s)} />}
              <Hero x={p.x} y={p.y} pose={POSES.stand()} s={s} flip={a.facing < 0} />
              <text x={p.x} y={p.y + 40} textAnchor="middle" fontSize={28} fill="#ff0">{k}:{a.mode}</text>
              {pts.map(([n, v]) => { const q = project(cam, v); return <g key={n}><circle cx={q.x} cy={q.y} r={6} fill="#ff0" /><text x={q.x + 9} y={q.y - 6} fontSize={20} fill="#ff0">{n}</text></g>; })}
            </g>
          );
        })}
        <text x={30} y={60} fontSize={44} fill="#ff0" fontFamily="Impact">village f{f}</text>
      </svg>
    </AbsoluteFill>
  );
};
