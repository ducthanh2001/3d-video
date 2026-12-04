// SAME SALARY. TWO COUPLES.  Integrator: the whole frame as a pure function of t. Layer order per lane (lane-local, inside the camera):
// WorldBack -> BucketBack -> CoinPile -> BucketFront -> CoinStreams -> shadows + figures + sweat -> Held props -> WorldFront. Then the HUD.
import React from "react";
import { LANES, LANE_H, LANE_W, LaneId, loopT } from "./tl";
import { SSWorldDefs, WorldBack, BucketBack, BucketFront, WorldFront } from "./world";
import { CoinsDefs, CoinPile, CoinStreams } from "./coins";
import { HudDefs, Hud } from "./hud";
import { figsAt, sweatAt } from "./cast";
import { EarnHeld } from "./castEarn";
import { FixHeld } from "./castFix";
import { FigureSD, SDDefs, ShadowSD, SweatSD } from "./figs";
import { camTransform, laneCam } from "./cam";

export const BG = "#0b0b0e";
export const SSAllDefs: React.FC = () => (<><SDDefs /><SSWorldDefs /><CoinsDefs /><HudDefs /></>);

export const CastLayer: React.FC<{ lane: LaneId; t: number }> = ({ lane, t }) => {
  const figs = [...figsAt(lane, t)].sort((a, b) => a.z - b.z);
  return (
    <g>
      {figs.map((f) => <ShadowSD key={`s${f.id}`} f={f} />)}
      {figs.map((f) => <FigureSD key={f.id} f={f} />)}
      <SweatSD drops={sweatAt(lane, t)} />
      {lane === "earn" ? <EarnHeld t={t} /> : <FixHeld t={t} />}
    </g>
  );
};

export const LaneView: React.FC<{ lane: LaneId; t: number; world?: boolean; coins?: boolean; cast?: boolean }> = ({ lane, t, world = true, coins = true, cast = true }) => {
  const y0 = LANES[lane].y0, tt = t; // layers do their own loopT where needed
  return (
    <g transform={`translate(0 ${y0})`}>
      <clipPath id={`ss-clip-${lane}`}><rect x={0} y={0} width={LANE_W} height={LANE_H} /></clipPath>
      <g clipPath={`url(#ss-clip-${lane})`}>
        <g transform={camTransform(laneCam(lane, tt))}>
          {world && <WorldBack lane={lane} t={tt} />}
          {world && <BucketBack lane={lane} t={tt} />}
          {coins && <CoinPile lane={lane} t={tt} />}
          {world && <BucketFront lane={lane} t={tt} />}
          {coins && <CoinStreams lane={lane} t={tt} />}
          {cast && <CastLayer lane={lane} t={tt} />}
          {world && <WorldFront lane={lane} t={tt} />}
        </g>
      </g>
    </g>
  );
};

/** loop seam: a quick dark dip over both lanes (not the title band) hides the reset of the set at LOOP_AT (645) */
const loopDip = (t: number) => {
  const u = (t - 645) / 9;
  return Math.max(0, 1 - u * u) * 0.92; // peak at 645, 636..654
};
/** the only shake of the film: FIX lane on the drop, mild, ~12 frames */
const dropShake = (t: number): [number, number] => {
  const k = t - 480;
  if (k < 0 || k > 12) return [0, 0];
  const a = 7 * Math.exp(-k / 4);
  return [a * Math.sin(k * 2.3), a * 0.6 * Math.cos(k * 3.1)];
};

export const SameSalaryScene: React.FC<{ t: number }> = ({ t }) => {
  const [sx, sy] = dropShake(t), dip = loopDip(t);
  return (
    <g>
      <LaneView lane="earn" t={t} />
      <g transform={`translate(${sx.toFixed(2)} ${sy.toFixed(2)})`}><LaneView lane="fix" t={t} /></g>
      {dip > 0.001 && <rect x={0} y={LANES.earn.y0} width={LANE_W} height={1920 - LANES.earn.y0} fill="#000" opacity={dip} />}
      <Hud t={t} />
    </g>
  );
};
export { loopT };
