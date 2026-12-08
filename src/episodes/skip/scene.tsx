// SKIP. Integrator. One camera (tl.cam). Inside the camera group: WorldBack -> Others (grandma, boy) -> Ghosts -> Hero ->
// RemoteFront -> WorldFront. Screen space: ScreenFX, Hud.
import React from "react";
import { BG, camTransform } from "./tl";
import { WorldDefs, WorldBack, WorldFront, ScreenFX } from "./world";
import { actorsHero, RemoteFront } from "./cast";
import { GhostDefs, Ghosts, Others } from "./ghosts";
import { FigureSD, SDDefs, ShadowSD } from "./figs";
import { HudDefs, Hud } from "./hud";

export const AllDefs: React.FC = () => (<><SDDefs /><WorldDefs /><GhostDefs /><HudDefs /></>);
export const SkipScene: React.FC<{ t: number }> = ({ t }) => {
  const hero = [...actorsHero(t)].sort((a, b) => a.z - b.z);
  return (
    <g>
      <rect width={1080} height={1920} fill={BG} />
      <g transform={camTransform(t)}>
        <WorldBack t={t} />
        <Others t={t} />
        <Ghosts t={t} />
        {hero.map((f, k) => <g key={`hs${k}`} opacity={f.op}><ShadowSD f={f} /></g>)}
        {hero.map((f, k) => <FigureSD key={`h${k}`} f={f} />)}
        <RemoteFront t={t} />
        <WorldFront t={t} />
      </g>
      <ScreenFX t={t} />
      <Hud t={t} />
    </g>
  );
};
