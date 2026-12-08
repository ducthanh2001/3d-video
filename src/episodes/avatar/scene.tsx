// AVATAR. Integrator. One camera. The P1 room is translated by LANE_DY. Order: P1 room (world + cast) -> P2 room (world + cast)
// -> court (world + cast). Then screen space: ScreenFX, Hud.
import React from "react";
import { BG, LANE_DY, camTransform } from "./tl";
import { WorldDefs, WorldP1Room, WorldP2Room, WorldCourt, ScreenFX } from "./world";
import { RoomP1Cast, RoomP2Cast } from "./rooms";
import { CourtCast } from "./court";
import { SDDefs } from "./figs";
import { HudDefs, Hud } from "./hud";

export const AllDefs: React.FC = () => (<><SDDefs /><WorldDefs /><HudDefs /></>);
export const AvatarScene: React.FC<{ t: number }> = ({ t }) => (
  <g>
    <rect width={1080} height={1920} fill={BG} />
    <g transform={camTransform(t)}>
      <g transform={`translate(0 ${LANE_DY})`}><WorldP1Room t={t} /><RoomP1Cast t={t} /></g>
      <WorldP2Room t={t} /><RoomP2Cast t={t} />
      <WorldCourt t={t} /><CourtCast t={t} />
    </g>
    <ScreenFX t={t} />
    <Hud t={t} />
  </g>
);
