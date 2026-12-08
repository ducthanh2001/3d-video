// FIREMONEY. Integrator. 2 stacked lanes, lane-local, clipped. Per lane: WorldBack -> FireBack -> figures -> held -> FireFront ->
// WorldFront. Then the HUD (labels, DAY counter, bubbles) in screen coords.
import React from "react";
import { BG, FILM, LANES, LANE_H, LANE_K, LANE_OX, LANE_Y, LaneId } from "./tl";
import { WorldDefs, WorldBack, WorldFront } from "./world";
import { FireDefs, FireBack, FireFront } from "./fire";
import { actorsTop, HeldTop } from "./castTop";
import { actorsBottom, HeldBottom } from "./castBottom";
import { FigureSD, SDDefs } from "./figs";
import { HudDefs, Hud } from "./hud";

export const AllDefs: React.FC = () => (
  <>
    <SDDefs /><WorldDefs /><FireDefs /><HudDefs />
    {LANES.map((l, i) => <clipPath key={l} id={`fm-lane-${i}`}><rect x={0} y={0} width={1080} height={LANE_H} /></clipPath>)}
  </>
);
export const Lane: React.FC<{ lane: LaneId; t: number }> = ({ lane, t }) => {
  const i = LANES.indexOf(lane);
  const figs = [...(lane === "fast" ? actorsTop(t) : actorsBottom(t))].sort((a, b) => a.z - b.z);
  const Held = lane === "fast" ? HeldTop : HeldBottom;
  return (
    <g transform={`translate(${LANE_OX} ${LANE_Y[i]}) scale(${LANE_K})`} clipPath={`url(#fm-lane-${i})`}>
      <WorldBack lane={lane} t={t} />
      <FireBack lane={lane} t={t} />
      {figs.map((f, k) => <FigureSD key={k} f={f} />)}
      <Held t={t} />
      <FireFront lane={lane} t={t} />
      <WorldFront lane={lane} t={t} />
    </g>
  );
};
const dip = (t: number) => (t > FILM - 8 ? (t - (FILM - 8)) / 8 : 0);
export const FireMoneyScene: React.FC<{ t: number }> = ({ t }) => (
  <g>
    <rect width={1080} height={1920} fill={BG} />
    {LANES.map((l) => <Lane key={l} lane={l} t={t} />)}
    <Hud t={t} />
    {dip(t) > 0 && <rect width={1080} height={1920} fill={BG} opacity={dip(t) * 0.9} />}
  </g>
);
