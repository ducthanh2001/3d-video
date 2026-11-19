// "Don't count the days. Make the days count." v6 (SCRIPT-make-the-days-count-v6.md): 6 reveal vignettes, 1064 frames = 35.5 s.
// Each scene owns its camera reveal; the shell adds the quote (line 1 from the scene's first frame, line 2 on the reveal), a punch +
// shake on the reveal that grows towards the drop (scene 4 = film 608), and a different transition at every cut.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { clamp, ease } from "../../kit/core";
import { KitDefs, Vignette } from "../../kit/materials";
import { Defs } from "../samehours/StyleFrames";
import { Quote } from "../days/common";
import { DAYS2_LEN, SCENES } from "./common";
import { Scene1, Scene6 } from "./s1_walls";
import { Scene2 } from "./s2_coins";
import { Scene3 } from "./s3_tide";
import { Scene4 } from "./s4_podium";
import { Scene5 } from "./s5_glass";

export const DAYS2_FRAMES = DAYS2_LEN;
export const SCENE_FCS: React.FC<{ t: number }>[] = [Scene1, Scene2, Scene3, Scene4, Scene5, Scene6];
export const QUOTES: [string[], string[]][] = [
  [["Don't count the days."], ["Make the days count."]],
  [["Every morning, you get one."], ["You can't save it for later."]],
  [["Time and tide"], ["wait for no man."]],
  [["It takes 20 years"], ["to make an overnight success."]],
  [["The days fall either way."], ["Stand on them."]],
  [["How we spend our days"], ["is how we spend our lives."]],
];
// reveal punch (zoom add) and shake (px) per scene: rising to the drop, quiet at the end
const PUNCH = [0.06, 0.07, 0.07, 0.03, 0.05, 0.02], SHAKE = [7, 8, 9, 20, 6, 0];
// how each scene ends: "white" flash, "cut", "wave" (white wipe up from the bottom), "dip" (to black)
const OUT = ["white", "cut", "wave", "white", "dip", "cut"] as const;

export const TopBand: React.FC = () => (
  <g>
    <defs><linearGradient id="d2-top" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#000" stopOpacity={0.92} /><stop offset="0.7" stopColor="#000" stopOpacity={0.7} /><stop offset="1" stopColor="#000" stopOpacity={0} /></linearGradient></defs>
    <rect x={0} y={0} width={1080} height={660} fill="url(#d2-top)" />
  </g>
);

const sceneAt = (t: number) => { let i = SCENES.length - 1; while (i > 0 && t < SCENES[i].start) i--; return i; };

export const Days2Film: React.FC = () => {
  const t = useCurrentFrame();
  const i = sceneAt(t);
  return <Shot t={t} i={i} o={t - SCENES[i].start} prevOut={i > 0 ? OUT[i - 1] : null} out={OUT[i]} />;
};

/** phone parts (<= 15 s): a list of scenes played back to back; no transition at the part's first and last frame */
export const DAYS2_PARTS = [[0, 1], [2, 3], [4, 5]];
export const days2PartLen = (k: number) => DAYS2_PARTS[k].reduce((a, i) => a + SCENES[i].len, 0);
export const Days2Part: React.FC<{ part: number }> = ({ part }) => {
  const t = useCurrentFrame(), ks = DAYS2_PARTS[part];
  let j = 0, o = t;
  while (j < ks.length - 1 && o >= SCENES[ks[j]].len) { o -= SCENES[ks[j]].len; j++; }
  const i = ks[j];
  return <Shot t={t} i={i} o={o} prevOut={j > 0 ? OUT[ks[j - 1]] : null} out={j < ks.length - 1 ? OUT[i] : "cut"} />;
};

type Tr = (typeof OUT)[number];
const Shot: React.FC<{ t: number; i: number; o: number; prevOut: Tr | null; out: Tr }> = ({ t, i, o, prevOut, out }) => {
  const sc = SCENES[i], S = SCENE_FCS[i];
  const after = o - sc.flip;
  const z = 1 + (after >= 0 ? PUNCH[i] * Math.exp(-after / 8) * Math.min(1, (after + 1) / 3) : 0);
  const sk = after >= 0 && after < 14 ? SHAKE[i] * (1 - after / 14) : 0;
  const camT = `translate(${Math.sin(t * 2.9) * sk} ${Math.cos(t * 3.7) * sk * 0.7}) translate(540 1150) scale(${z}) translate(-540 -1150)`;
  // transitions
  const outK = (n: number) => ease.in(clamp((o - (sc.len - n)) / n)), inK = (n: number) => 1 - ease.out(clamp(o / n));
  const prev = prevOut;
  let white = 0, black = 0, wave = 0;
  if (out === "white") white = Math.max(white, outK(5));
  if (prev === "white") white = Math.max(white, inK(9));
  if (out === "dip") black = Math.max(black, outK(7));
  if (prev === "dip") black = Math.max(black, inK(8));
  if (out === "wave") wave = outK(8);
  if (prev === "wave") white = Math.max(white, inK(7));
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <KitDefs /><Defs />
        <rect x={0} y={0} width={1080} height={1920} fill="#000" />
        <g transform={camT}><S t={o} /></g>
        <Vignette a={0.3} />
        <TopBand />
        <Quote t={o} flip={sc.flip} l1={QUOTES[i][0]} l2={QUOTES[i][1]} y0={470} />
        {wave > 0 && <path d={`M0 ${1920 - wave * 2100} q270 -60 540 0 t540 0 V1920 H0 Z`} fill="#f4f8fb" />}
        {white > 0 && <rect x={0} y={0} width={1080} height={1920} fill="#fffaf0" opacity={white} />}
        {black > 0 && <rect x={0} y={0} width={1080} height={1920} fill="#000" opacity={black} />}
      </svg>
    </AbsoluteFill>
  );
};
