// SOME PEOPLE ARE SANDBAGS.  Film entry (integrator): the assembled 3D scene + HUD, the two upload parts, the thumbnail.
import React from "react";
import { useCurrentFrame } from "remotion";
import { FILM } from "./tl";
import { Scene } from "./scene";
export { SBThumb } from "./Thumb";
export const SB_FRAMES = FILM;
export const SB_PARTS: [number, number][] = [[0, 300], [300, 600]];
export const SBFrame: React.FC<{ t: number }> = ({ t }) => <Scene t={t} />;
export const SBFilm: React.FC = () => <SBFrame t={useCurrentFrame()} />;
export const SBPart: React.FC<{ part: number }> = ({ part }) => <SBFrame t={useCurrentFrame() + SB_PARTS[part][0]} />;
