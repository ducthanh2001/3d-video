// WHO FALLS FIRST?  Integrator. Order (world coords, inside the camera): WorldBack -> shadows + figures + sweat -> Rope -> Held props
// -> WorldFront. Then the HUD in screen coords.
import React from "react";
import { WFWorldDefs, WorldBack, WorldFront } from "./world";
import { RopeDefs, Rope } from "./rope";
import { HudDefs, Hud } from "./hud";
import { actorsAt, sweatAt } from "./cast";
import { LeftHeld } from "./castLeft";
import { RightHeld } from "./castRight";
import { FigureSD, SDDefs, ShadowSD, SweatSD } from "./figs";
import { camTransform } from "./cam";

export const BG = "#07070a";
export const WFAllDefs: React.FC = () => (<><SDDefs /><WFWorldDefs /><RopeDefs /><HudDefs /></>);
export const CastLayer: React.FC<{ t: number }> = ({ t }) => {
  const as = [...actorsAt(t)].sort((a, b) => a.f.z - b.f.z);
  return (
    <g>
      {as.map((a) => <ShadowSD key={`s${a.who}`} f={a.f} />)}
      {as.map((a) => <FigureSD key={a.who} f={a.f} />)}
      <SweatSD drops={sweatAt(t)} />
    </g>
  );
};
export const WorldView: React.FC<{ t: number; world?: boolean; cast?: boolean; rope?: boolean }> = ({ t, world = true, cast = true, rope = true }) => (
  <g transform={camTransform(t)}>
    {world && <WorldBack t={t} />}
    {cast && <CastLayer t={t} />}
    {rope && <Rope t={t} />}
    {cast && <LeftHeld t={t} />}
    {cast && <RightHeld t={t} />}
    {world && <WorldFront t={t} />}
  </g>
);
/** loop seam: quick dark dip around LOOP_AT (1050) */
const dip = (t: number) => { const u = (t - 1052) / 9; return Math.max(0, 1 - u * u) * 0.95; };
export const WhoFallsScene: React.FC<{ t: number }> = ({ t }) => (
  <g>
    <WorldView t={t} />
    {dip(t) > 0.001 && <rect x={0} y={0} width={1080} height={1920} fill="#000" opacity={dip(t)} />}
    <Hud t={t} />
  </g>
);
