// "Be so good they can't ignore you." (31.7 s, SCRIPT-be-so-good.md): 7 quote vignettes, each flips on its 4th beat.
//  V1 street juggler: count to 1,000, the phones turn to film him   V2 truck pull: the bumper moves the man who said it can't be done
//  V3 TALENT one blow then the phone, HARD WORK 1 -> 40 logs        V4 garage at 2 AM, the door goes up into the morning sun
//  V5 two rowboats: EASIER drifts away, BETTER rows to the dock      V6 one mosquito vs a grown man at 3 AM (YOU)
//  V7 sofa at 11:52 PM -> through the window -> back to V1's frame 0 (loop)
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { clamp } from "../../kit/core";
import { KitDefs, Vignette } from "../../kit/materials";
import { Defs, SANS } from "../samehours/StyleFrames";
import { Q } from "./events";
import { Quote, W } from "./common";
import { StreetScene } from "./s1";
import { TruckScene } from "./s2";
import { ChopScene } from "./s3";
import { GarageScene } from "./s4";
import { RiverScene } from "./s5";
import { MosquitoScene } from "./s6";
import { SofaScene } from "./s7";

export const SOGOOD_FILM_FRAMES = Q.LEN;
const BOUNDS = [Q.S2, Q.S3, Q.S4, Q.S5, Q.S6, Q.S7];
const LINES: [string[], string[]][] = [
  [["Be so good"], ["they can't ignore you."]],
  [["Those who say it can't be done"], ["shouldn't interrupt", "those doing it."]],
  [["Hard work beats talent"], ["when talent doesn't work hard."]],
  [["It's what you do in the dark"], ["that puts you in the light."]],
  [["Don't wish it were easier."], ["Wish you were better."]],
  [["Think you're too small", "to make a difference?"], ["Try sleeping with a mosquito."]],
  [["When you're not practicing,"], ["someone somewhere is."]],
];

export const SgDefs: React.FC = () => (
  <defs>
    <linearGradient id="sg-spot" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff4d6" stopOpacity={0.55} /><stop offset="1" stopColor="#fff4d6" stopOpacity={0.12} /></linearGradient>
    <linearGradient id="sg-cone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffe2a8" stopOpacity={0.32} /><stop offset="1" stopColor="#ffd9a0" stopOpacity={0.04} /></linearGradient>
    <linearGradient id="sg-box" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#d4d5da" /><stop offset="1" stopColor="#8e9096" /></linearGradient>
    <linearGradient id="sg-cab" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#c4c6cc" /><stop offset="1" stopColor="#62646c" /></linearGradient>
    <linearGradient id="sg-steel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#e8ebef" /><stop offset="0.5" stopColor="#8d939b" /><stop offset="1" stopColor="#c8ccd2" /></linearGradient>
    <linearGradient id="sg-car" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#a4a6ae" /><stop offset="1" stopColor="#3e4048" /></linearGradient>
    <radialGradient id="sg-rim"><stop offset="0" stopColor="#d8dce2" /><stop offset="1" stopColor="#6a6e76" /></radialGradient>
    <linearGradient id="sg-dawn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1a1a22" /><stop offset="0.55" stopColor="#6a4a22" /><stop offset="0.85" stopColor="#ffbf3a" /><stop offset="1" stopColor="#ffe6a0" /></linearGradient>
    <linearGradient id="sg-beam" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffd77a" stopOpacity={0.35} /><stop offset="1" stopColor="#ffd77a" stopOpacity={0.02} /></linearGradient>
    <linearGradient id="sg-bulbcone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffe2a8" stopOpacity={0.3} /><stop offset="1" stopColor="#ffd9a0" stopOpacity={0.03} /></linearGradient>
    <linearGradient id="sg-wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8a7056" /><stop offset="1" stopColor="#4a3a2c" /></linearGradient>
    <linearGradient id="sg-river" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2a3a44" /><stop offset="1" stopColor="#0e161c" /></linearGradient>
  </defs>
);

const sceneAt = (t: number): { node: React.ReactNode; i: number; lt: number } => {
  if (t < Q.S2) return { node: <StreetScene t={t} />, i: 0, lt: t };
  if (t < Q.S3) return { node: <TruckScene t={t - Q.S2} />, i: 1, lt: t - Q.S2 };
  if (t < Q.S4) return { node: <ChopScene t={t - Q.S3} />, i: 2, lt: t - Q.S3 };
  if (t < Q.S5) return { node: <GarageScene t={t - Q.S4} />, i: 3, lt: t - Q.S4 };
  if (t < Q.S6) return { node: <RiverScene t={t - Q.S5} />, i: 4, lt: t - Q.S5 };
  if (t < Q.S7) return { node: <MosquitoScene t={t - Q.S6} />, i: 5, lt: t - Q.S6 };
  return { node: <SofaScene t={t - Q.S7} />, i: 6, lt: t - Q.S7 };
};

export const SoGoodFilm: React.FC = () => {
  const t = useCurrentFrame();
  const { node, i, lt } = sceneAt(t);
  const dip = 0.8 * Math.max(0, ...BOUNDS.map((b) => clamp(1 - Math.abs(t - b + 0.5) / 3)));
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <KitDefs /><Defs /><SgDefs />
        <rect x={0} y={0} width={1080} height={1920} fill="#000" />
        {node}
        <Vignette a={0.3} />
        {dip > 0 && <rect x={0} y={0} width={1080} height={1920} fill="#000" opacity={dip} />}
        <Quote t={lt} a={LINES[i][0]} b={LINES[i][1]} />
      </svg>
    </AbsoluteFill>
  );
};

/** the thumbnail: the neck catch on 1,000 with seven phones filming him */
export const SoGoodThumb: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <KitDefs /><Defs /><SgDefs />
      <rect x={0} y={0} width={1080} height={1920} fill="#000" />
      <g transform="translate(540 930) scale(1.3) translate(-540 -1100)"><StreetScene t={150} thumb dark /></g>
      <Vignette a={0.3} />
      <text x={540} y={1500} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={128} fill={W} stroke="#000" strokeWidth={16} paintOrder="stroke">NOW THEY'RE</text>
      <text x={540} y={1640} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={128} fill={W} stroke="#000" strokeWidth={16} paintOrder="stroke">FILMING.</text>
    </svg>
  </AbsoluteFill>
);
