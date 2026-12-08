// Integrator. Camera group: WorldBack (incl. the mirror reflection, which renders CastForMirror flipped) -> Cast -> WorldFront.
// Screen space: ScreenFX, Hud (preview cards, the FREEZE photo, words).
import React from "react";
import { BG, camTransform } from "./tl";
import { WorldDefs, WorldBack, WorldFront, ScreenFX } from "./world";
import { Cast } from "./cast";
import { SDDefs } from "./figs";
import { HudDefs, Hud } from "./hud";
export const AllDefs: React.FC = () => (<><SDDefs /><WorldDefs /><HudDefs /></>);
export const Scene: React.FC<{ t: number }> = ({ t }) => (
  <g>
    <rect width={1080} height={1920} fill={BG} />
    <g transform={camTransform(t)}><WorldBack t={t} /><Cast t={t} /><WorldFront t={t} /></g>
    <ScreenFX t={t} />
    <Hud t={t} />
  </g>
);
