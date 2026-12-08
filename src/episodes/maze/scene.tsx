// Integrator. Depth order per row (back to front), see tl.ts. Then MapTop, WorldFront; screen space ScreenFX, Hud.
import React from "react";
import { BG, camTransform } from "./tl";
import { MAZE_H } from "./mazeData";
import { WorldDefs, WorldBack, HedgeLine, HedgeCols, WorldFront, ScreenFX, OutsideBench } from "./world";
import { MapDefs, MapRow, MapTop } from "./map";
import { AT, ATLabel, atRow } from "./castAT";
import { PF, PLabel, pRow } from "./castP";
import { SDDefs } from "./figs";
import { HudDefs, Hud } from "./hud";
export const AllDefs: React.FC = () => (<><SDDefs /><WorldDefs /><MapDefs /><HudDefs /></>);
export const Scene: React.FC<{ t: number }> = ({ t }) => {
  // rows >= MAZE_H = OUTSIDE the south border (the entrance terrace): drawn after the south hedge
  const ra = Math.min(MAZE_H, Math.max(0, Math.floor(atRow(t)))), rp = Math.min(MAZE_H, Math.max(0, Math.floor(pRow(t))));
  const rows = Array.from({ length: MAZE_H }, (_, r) => r);
  return (
    <g>
      <rect width={1080} height={1920} fill={BG} />
      <g transform={camTransform(t)}>
        <WorldBack t={t} />
        {rows.map((r) => (
          <g key={r}>
            <HedgeLine t={t} line={r} />
            <HedgeCols t={t} row={r} />
            <MapRow t={t} row={r} />
            {rp === r && <PF t={t} noLabel />}
            {ra === r && <AT t={t} noLabel />}
          </g>
        ))}
        <HedgeLine t={t} line={MAZE_H} />
        <OutsideBench t={t} />
        {rp === MAZE_H && <PF t={t} noLabel />}
        {ra === MAZE_H && <AT t={t} noLabel />}
        <MapTop t={t} />
        <PLabel t={t} />
        <ATLabel t={t} />
        <WorldFront t={t} />
      </g>
      <ScreenFX t={t} />
      <Hud t={t} />
    </g>
  );
};
