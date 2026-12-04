// "SAME SALARY. TWO COUPLES." (SCRIPT-same-bucket.md, v2): two fixed stacked lanes, EARN MORE (red) over FIX THE LEAKS (warm), 660 f = 22 s.
// Music added by the user: FUNK UNIVERSO from 0:04, near-silence 429-480, DROP = frame 480. Frame 659 loops into frame 0.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { FILM } from "./tl";
import { SSAllDefs, SameSalaryScene, BG } from "./scene";

export const SAMESALARY_FRAMES = FILM;
/** phone parts <= 15 s */
export const SAMESALARY_PARTS: [number, number][] = [[0, 330], [330, 660]];
export const SameSalaryFrame: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill style={{ background: BG }}>
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <SSAllDefs />
      <SameSalaryScene t={t} />
    </svg>
  </AbsoluteFill>
);
export const SameSalaryFilm: React.FC = () => <SameSalaryFrame t={useCurrentFrame()} />;
export const SameSalaryPart: React.FC<{ part: number }> = ({ part }) => <SameSalaryFrame t={useCurrentFrame() + SAMESALARY_PARTS[part][0]} />;
