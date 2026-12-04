// "SAME DEBT. TWO COUPLES." (SCRIPT-same-debt.md, v4): two fixed stacked lanes, RUN (red) over HOLD (warm), 600 f = 20 s.
// Music added later: FUNK UNIVERSO from 0:04, near-silence 429-480, DROP = frame 480. Frame 599 loops into frame 0.
// Assembly: scene.tsx (world + cast + HUD), Thumb.tsx (thumbnail).
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { FILM } from "./tl";
import { SDAllDefs, SameDebtScene, BG } from "./scene";
import { SameDebtThumbImpl } from "./Thumb";

export const SAMEDEBT_FRAMES = FILM;
/** phone parts <= 15 s */
export const SAMEDEBT_PARTS: [number, number][] = [[0, 300], [300, 600]];
export const SameDebtFrame: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill style={{ background: BG }}>
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <SDAllDefs />
      <SameDebtScene t={t} />
    </svg>
  </AbsoluteFill>
);
export const SameDebtFilm: React.FC = () => <SameDebtFrame t={useCurrentFrame()} />;
export const SameDebtPart: React.FC<{ part: number }> = ({ part }) => <SameDebtFrame t={useCurrentFrame() + SAMEDEBT_PARTS[part][0]} />;
export const SameDebtThumb: React.FC = () => <SameDebtThumbImpl />;
