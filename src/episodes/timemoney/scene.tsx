// TIMEMONEY. Integrator. One continuous stage under one camera (tl.cam). Inside the camera group: WorldBack -> Pile -> Death ->
// girl -> Ball(back) -> Dad (+ ghosts) -> HeldDad -> Ball(front) -> WorldFront. Then screen space: ScreenFX, Hud, the dip.
import React from "react";
import { BG, CRY_X, LEVELS, RED, camTransform, dipAt } from "./tl";
import { WorldDefs, WorldBack, Pile, WorldFront, ScreenFX } from "./world";
import { actorsDad, HeldDad } from "./castDad";
import { actorsGirl, actorsGirlEnd } from "./castGirl";
import { Ball } from "./ball";
import { DeathDefs, DeathFig } from "./death";
import { FigureSD, SDDefs, ShadowSD } from "./figs";
import { HudDefs, Hud } from "./hud";

export const AllDefs: React.FC = () => (<><SDDefs /><WorldDefs /><DeathDefs /><HudDefs />
  <defs><filter id="tm-cry-glow" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation={28} /></filter></defs></>);
export const TimeMoneyScene: React.FC<{ t: number }> = ({ t }) => {
  const girl = actorsGirl(t), dad = [...actorsDad(t)].sort((a, b) => a.z - b.z);
  const d = dipAt(t);
  return (
    <g>
      <rect width={1080} height={1920} fill={BG} />
      <g transform={camTransform(t)}>
        <WorldBack t={t} />
        <Pile t={t} only="pile" />
        {actorsGirlEnd(t).map((f, k) => (
          <g key={`ce${k}`}>
            {/* a faint red glow around her: red = time (her dress, the ball, the sand) */}
            <ellipse cx={CRY_X + 58} cy={LEVELS[3].y - 40} rx={120} ry={80} fill={RED} opacity={0.16 * f.op} filter="url(#tm-cry-glow)" />
            <ShadowSD f={f} /><FigureSD f={f} />
          </g>
        ))}
        <DeathFig t={t} />
        {girl.map((f, k) => <g key={`gs${k}`}><ShadowSD f={f} /></g>)}
        {girl.map((f, k) => <FigureSD key={`g${k}`} f={f} />)}
        <Ball t={t} layer="back" />
        <Pile t={t} only="supply" />
        {dad.map((f, k) => <g key={`ds${k}`} opacity={f.op}><ShadowSD f={f} /></g>)}
        {dad.map((f, k) => <FigureSD key={`d${k}`} f={f} />)}
        <HeldDad t={t} />
        <Ball t={t} layer="front" />
        <WorldFront t={t} />
      </g>
      <ScreenFX t={t} />
      <Hud t={t} />
      {d > 0 && <rect width={1080} height={1920} fill={BG} opacity={d} />}
    </g>
  );
};
