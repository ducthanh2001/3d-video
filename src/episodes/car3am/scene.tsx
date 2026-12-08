// CAR3AM. Integrator. Order: WorldBack (incl. windows, car, taxi) -> WindowPeople -> RoadCast -> WorldFront; then ScreenFX, Hud.
import React from "react";
import { BG, camTransform } from "./tl";
import { WorldDefs, WorldBack, WorldFront, ScreenFX } from "./world";
import { RoadCast, WindowPeople } from "./cast";
import { SDDefs } from "./figs";
import { HudDefs, Hud } from "./hud";
export const AllDefs: React.FC = () => (<><SDDefs /><WorldDefs /><HudDefs /></>);
export const CarScene: React.FC<{ t: number }> = ({ t }) => (
  <g>
    <rect width={1080} height={1920} fill={BG} />
    <g transform={camTransform(t)}>
      <WorldBack t={t} />
      <WindowPeople t={t} />
      <RoadCast t={t} />
      <WorldFront t={t} />
    </g>
    <ScreenFX t={t} />
    <Hud t={t} />
  </g>
);
