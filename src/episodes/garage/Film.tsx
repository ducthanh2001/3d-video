// YOU'RE NOT BEHIND. YOU'RE ON YOUR OWN CLOCK. (SCRIPT-own-clock.md v5) 1350 f = 45 s, SFX only (music added by the user;
// the drop belongs on the engine ROAR at 1168 = 38.9 s). 1349 loops into 0.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { FILM, BG, SceneId } from "./tl";
import { AllDefs, GarageScene, Room } from "./scene";

export const GARAGE_FRAMES = FILM;
export const GarageFrame: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill style={{ background: BG }}>
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <AllDefs />
      <GarageScene t={t} />
    </svg>
  </AbsoluteFill>
);
export const GarageFilm: React.FC = () => <GarageFrame t={useCurrentFrame()} />;
/** one room only, no HUD/whip: for the agents' checks. Props: id, offset (global frame of this composition's frame 0) */
export const GarageRoomTest: React.FC<{ id: SceneId; offset: number }> = ({ id, offset }) => {
  const t = useCurrentFrame() + offset;
  return (
    <AbsoluteFill style={{ background: BG }}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920"><AllDefs /><Room id={id} t={t} /></svg>
    </AbsoluteFill>
  );
};
