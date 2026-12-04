// QUICKSAND. Integrator. 4 stacked lanes, each lane-local, clipped. Per lane: WorldBack -> FxBack -> figures -> held props ->
// SandFront (hides what is under the sand) -> FxFront (storm dust over everything). Dead lanes fade to grey. Then the HUD.
import React from "react";
import { BG, FILM, GREY_AT, LANES, LANE_H, LANE_Y, Who, u } from "./tl";
import { WorldDefs, WorldBack, SandFront } from "./world";
import { FxDefs, FxBack, FxFront } from "./fx";
import { actorsA, HeldA } from "./castA";
import { actorsB, HeldB } from "./castB";
import { FigureSD, SDDefs } from "./figs";
import { HudDefs, Hud } from "./hud";

const A_LANES: Who[] = ["ego", "panic"];
export const actorsFor = (w: Who, t: number) => (A_LANES.includes(w) ? actorsA(w, t) : actorsB(w, t));

export const AllDefs: React.FC = () => (
  <>
    <SDDefs /><WorldDefs /><FxDefs /><HudDefs />
    {LANES.map((w, i) => <clipPath key={w} id={`qs-lane-${i}`}><rect x={0} y={0} width={1080} height={LANE_H} /></clipPath>)}
    <filter id="qs-grey"><feColorMatrix type="saturate" values="0" /></filter>
  </>
);

export const Lane: React.FC<{ who: Who; t: number }> = ({ who, t }) => {
  const figs = [...actorsFor(who, t)].sort((a, b) => a.z - b.z);
  const g = GREY_AT[who];
  const grey = g !== undefined ? u(t, g, g + 20) : 0;
  const Held = A_LANES.includes(who) ? HeldA : HeldB;
  const body = (
    <g>
      <WorldBack who={who} t={t} />
      <FxBack who={who} t={t} />
      {figs.map((f, k) => <FigureSD key={k} f={f} />)}
      <Held who={who} t={t} />
      <SandFront who={who} t={t} />
      <FxFront who={who} t={t} />
    </g>
  );
  return (
    <g transform={`translate(0 ${LANE_Y[LANES.indexOf(who)]})`} clipPath={`url(#qs-lane-${LANES.indexOf(who)})`}>
      {body}
      {grey > 0 && <g opacity={grey} filter="url(#qs-grey)">{body}</g>}
      {grey > 0 && <rect width={1080} height={LANE_H} fill="#000" opacity={0.35 * grey} />}
    </g>
  );
};

const dip = (t: number) => (t > FILM - 8 ? (t - (FILM - 8)) / 8 : 0);
export const QuicksandScene: React.FC<{ t: number }> = ({ t }) => (
  <g>
    <rect width={1080} height={1920} fill={BG} />
    {LANES.map((w) => <Lane key={w} who={w} t={t} />)}
    <Hud t={t} />
    {dip(t) > 0 && <rect width={1080} height={1920} fill={BG} opacity={dip(t) * 0.9} />}
  </g>
);
