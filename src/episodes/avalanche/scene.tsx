// WHO SURVIVES THE AVALANCHE?  Integrator. Order (world coords, inside the camera): WorldBack -> SnowBack -> figures -> held props ->
// SnowFront -> WorldFront. Then the HUD in screen coords.
import React from "react";
import { AVWorldDefs, WorldBack, WorldFront } from "./world";
import { SnowDefs, SnowBack, SnowFront } from "./snowfx";
import { HudDefs, Hud } from "./hud";
import { actorsAt, sweatAt } from "./cast";
import { TopHeld } from "./castTop";
import { BottomHeld, BottomOverSnow } from "./castBottom";
import { FigureSD, SDDefs, SweatSD } from "./figs";
import { camTransform } from "./cam";

export const BG = "#070a12";
export const AVAllDefs: React.FC = () => (<><SDDefs /><AVWorldDefs /><SnowDefs /><HudDefs /></>);
export const CastLayer: React.FC<{ t: number }> = ({ t }) => {
  const as = [...actorsAt(t)].sort((a, b) => a.f.z - b.f.z);
  return (
    <g>
      {as.map((a) => <FigureSD key={a.who} f={a.f} />)}
      <SweatSD drops={sweatAt(t)} />
    </g>
  );
};
export const WorldView: React.FC<{ t: number; world?: boolean; snow?: boolean; cast?: boolean }> = ({ t, world = true, snow = true, cast = true }) => (
  <g transform={camTransform(t)}>
    {world && <WorldBack t={t} />}
    {snow && <SnowBack t={t} />}
    {cast && <CastLayer t={t} />}
    {cast && <TopHeld t={t} />}
    {cast && <BottomHeld t={t} />}
    {snow && <SnowFront t={t} />}
    {cast && <BottomOverSnow t={t} />}
    {world && <WorldFront t={t} />}
  </g>
);
/** loop seam: quick dark dip around LOOP_AT (1200) */
const dip = (t: number) => { const u = (t - 1202) / 9; return Math.max(0, 1 - u * u) * 0.95; };
export const AvalancheScene: React.FC<{ t: number }> = ({ t }) => (
  <g>
    <WorldView t={t} />
    {dip(t) > 0.001 && <rect x={0} y={0} width={1080} height={1920} fill="#000" opacity={dip(t)} />}
    <Hud t={t} />
  </g>
);
