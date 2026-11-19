// "Work hard in silence. Let success make the noise." (99-Failures formula): 4 scenes, 989 frames = 33.0 s.
// Scenes own their words and cameras; the shell only cuts between them with a short dip through black (the competitor's ~0.4 s dips)
// and adds a light vignette. Music: FUNK UNIVERSO from song 0:03.2 -> the 808 drop on film frame 513 (the hall lights up).
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { clamp, ease } from "../../kit/core";
import { KitDefs, Vignette } from "../../kit/materials";
import { Defs } from "../samehours/StyleFrames";
import { SCENES, SILENCE_LEN } from "./common";
import { Scene1 } from "./s1_fish";
import { Scene2 } from "./s2_hall";
import { Scene3 } from "./s3_slope";
import { Scene4 } from "./s4_bell";

export const SILENCE_FRAMES = SILENCE_LEN;
export const SIL_SCENES: React.FC<{ t: number }>[] = [Scene1, Scene2, Scene3, Scene4];
const sceneAt = (t: number) => { let i = SCENES.length - 1; while (i > 0 && t < SCENES[i].start) i--; return i; };

export const Shot: React.FC<{ i: number; o: number; dipIn?: boolean; dipOut?: boolean }> = ({ i, o, dipIn = true, dipOut = true }) => {
  const sc = SCENES[i], S = SIL_SCENES[i];
  const out = dipOut ? ease.in(clamp((o - (sc.len - 6)) / 6)) : 0, inn = dipIn ? 1 - ease.out(clamp(o / 7)) : 0;
  const black = Math.max(out, inn);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <KitDefs /><Defs />
        <rect x={0} y={0} width={1080} height={1920} fill="#000" />
        <S t={o} />
        <Vignette a={0.28} />
        {black > 0 && <rect x={0} y={0} width={1080} height={1920} fill="#000" opacity={black} />}
      </svg>
    </AbsoluteFill>
  );
};

export const SilenceFilm: React.FC = () => {
  const t = useCurrentFrame(), i = sceneAt(t);
  return <Shot i={i} o={t - SCENES[i].start} dipIn={i > 0} dipOut={i < SCENES.length - 1} />;
};
/** single-scene test compositions SIL1..SIL4 */
export const SilenceTest: React.FC<{ k: number }> = ({ k }) => <Shot i={k} o={useCurrentFrame()} dipIn={false} dipOut={false} />;

/** phone parts (<= 15 s): [scenes], with an optional cut of the last scene's tail */
export const SIL_PARTS: { ks: number[]; trim?: number }[] = [{ ks: [0] }, { ks: [1] }, { ks: [2, 3], trim: 9 }];
export const silPartLen = (k: number) => SIL_PARTS[k].ks.reduce((a, i) => a + SCENES[i].len, 0) - (SIL_PARTS[k].trim ?? 0);
export const SilencePart: React.FC<{ part: number }> = ({ part }) => {
  const t = useCurrentFrame(), ks = SIL_PARTS[part].ks;
  let j = 0, o = t;
  while (j < ks.length - 1 && o >= SCENES[ks[j]].len) { o -= SCENES[ks[j]].len; j++; }
  return <Shot i={ks[j]} o={o} dipIn={j > 0} dipOut={j < ks.length - 1} />;
};
