// "What hits you now will carry you later." (SCRIPT-what-hits-you.md v3.2): 900 frames = 30 s, 1080x1920, no sound
// (FUNK UNIVERSO from 0:00 of the song is laid by the user; audio/make_audio_hits.py makes the SFX track).
// One 3D set per scene (sets/*.tsx), the 2D figures above it (figures.tsx), the screen words on top (this file).
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { clamp, ease } from "../../kit/core";
import { Flash } from "../../kit/camera";
import { Grain, KitDefs, Vignette } from "../../kit/materials";
import { Rain } from "../leap/sets";
import { Stage, project } from "./engine";
import { HITS_FRAMES, Q, SCENES, WAVE_WORDS } from "./events";
import { CliffFigures, SeaFigures, VillageFigures } from "./figures";
import { SeaSet, seaApi } from "./sets/sea";
import { VillageSet, villageApi } from "./sets/village";
import { CliffSet, cliffApi } from "./sets/cliff";

export { HITS_FRAMES };
const GOLD = "#f2b640", WHITE = "#f4f4f2", RED = "#ff4b3e";
const COND = 'Impact, "Arial Narrow", "Segoe UI", sans-serif';
const sm = (a: number, b: number, x: number) => ease.inOut(clamp((x - a) / Math.max(1e-6, b - a)));
const st = { stroke: "#000", strokeWidth: 12, paintOrder: "stroke" as const, strokeLinejoin: "round" as const };
const sceneOf = (f: number) => (f < SCENES.sea1[1] ? "sea" : f < SCENES.village[1] ? "village" : f < SCENES.cliff[1] ? "cliff" : "sea");

/** a two-stage line: appears with a small pop and stays until `b` */
const Line: React.FC<{ f: number; a: number; b: number; y: number; s: string; size?: number; color?: string }> = ({ f, a, b, y, s, size = 86, color = WHITE }) => {
  if (f < a || f >= b) return null;
  const k = 0.82 + 0.18 * ease.back(clamp((f - a) / 9)), op = sm(a, a + 4, f) * (1 - sm(b - 5, b, f));
  return <text x={540} y={y} fontSize={size} fill={color} {...st} opacity={op} transform={`translate(540 ${y}) scale(${k.toFixed(3)}) translate(-540 ${-y})`}>{s}</text>;
};

const Words: React.FC<{ f: number; waveWords: React.ReactNode }> = ({ f, waveWords }) => {
  const big = 1 - sm(64, 80, f), final = f >= Q.carry;
  const hy = 110 + 70 * big, hs = 54 + 44 * big;
  return (
    <g fontFamily={COND} textAnchor="middle" letterSpacing={2}>
      {waveWords}
      {!final && <text x={540} y={hy} fontSize={hs} fill={WHITE} {...st} strokeWidth={10}>WHAT HITS YOU NOW</text>}
      <Line f={f} a={Q.through} b={SCENES.sea1[1]} y={270} s="GO THROUGH IT." color={GOLD} size={92} />
      <Line f={f} a={Q.walls} b={SCENES.village[1]} y={240} s="SOME BUILD WALLS." size={80} />
      <Line f={f} a={Q.windmills} b={SCENES.village[1]} y={340} s="SOME BUILD WINDMILLS." size={80} color={GOLD} />
      <Line f={f} a={Q.broken} b={SCENES.cliff[1]} y={240} s="IT LOOKS BROKEN." size={84} />
      <Line f={f} a={Q.wayUp} b={SCENES.cliff[1]} y={340} s="IT'S THE WAY UP." size={84} color={GOLD} />
      {final && <g opacity={sm(Q.carry, Q.carry + 8, f)}>
        <text x={540} y={190} fontSize={92} fill={WHITE} {...st}>WHAT HITS YOU NOW</text>
        <text x={540} y={312} fontSize={104} fill={GOLD} {...st} transform={`translate(540 280) scale(${(0.85 + 0.15 * ease.back(clamp((f - Q.carry) / 10))).toFixed(3)}) translate(-540 -280)`}>WILL CARRY YOU LATER.</text>
      </g>}
    </g>
  );
};

export const HitsFrame: React.FC<{ f: number; bare?: boolean }> = ({ f, bare }) => {
  const sc = sceneOf(f);
  const api = sc === "sea" ? seaApi : sc === "village" ? villageApi : cliffApi;
  const cam = api.cam(f), env = api.env(f), an = api.anchors(f);
  // the wave labels (sea anchors word0..3): red, big, stuck to the wave face
  // the wave labels (sea anchors word0..3): red, big, stuck to the wave face. When several show at once (the big wave)
  // they are stacked in a column on the face so they never overlap.
  const shown = sc === "sea" ? WAVE_WORDS.map((w, i) => ({ w, i, a: an[`word${i}`] })).filter((o) => o.a && o.a.mode !== "hidden") : [];
  const waveWords = shown.map(({ w, i, a }, n) => {
    const p = project(cam, a!.feet);
    if (p.behind) return null;
    const stacked = shown.length > 1, size = stacked ? 104 : clamp(p.k * 2.2, 70, 150);
    const x = stacked ? 540 : clamp(p.x, 260, 820), y = stacked ? 560 + n * 128 : clamp(p.y, 460, 1400);
    const pop = 0.8 + 0.2 * ease.back(clamp((f - (Q.rise[0] + 3 * i)) / 6));
    return <text key={w} x={x} y={y} fontSize={size} fill={RED} stroke="#000" strokeWidth={size / 7} paintOrder="stroke" strokeLinejoin="round" transform={stacked ? `translate(${x} ${y}) scale(${pop.toFixed(3)}) translate(${-x} ${-y})` : undefined}>{w}</text>;
  });
  const flashAt = (Q.lightning as number[]).filter((h) => f >= h && f < h + 3).length;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Stage cam={cam} bg={env.bg} fog={env.fog} bloom={env.bloom} exposure={env.exposure}>
        {sc === "sea" && <SeaSet f={f} cam={cam} />}
        {sc === "village" && <VillageSet f={f} cam={cam} />}
        {sc === "cliff" && <CliffSet f={f} cam={cam} />}
      </Stage>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute", left: 0, top: 0 }}>
        <KitDefs />
        {sc === "sea" && <SeaFigures f={f} cam={cam} an={an} anAt={seaApi.anchors} />}
        {sc === "village" && <VillageFigures f={f} cam={cam} an={an} />}
        {sc === "cliff" && <CliffFigures f={f} cam={cam} an={an} anAt={cliffApi.anchors} />}
        {sc === "village" && <Rain f={f} a={0.5} />}
        {flashAt > 0 && sc === "village" && <rect x={0} y={0} width={1080} height={1920} fill="#dbe8ff" opacity={0.35} />}
        {[SCENES.village[0], SCENES.cliff[0], SCENES.sea2[0]].map((at) => <Flash key={at} f={f} at={at} dur={5} color="#ffffff" />)}
        <Flash f={f} at={Q.pop} dur={10} color="#fff3d0" />
        <Vignette a={0.35} />
        <Grain f={f} a={0.035} />
        {!bare && <Words f={f} waveWords={waveWords} />}
      </svg>
    </AbsoluteFill>
  );
};
export const HitsFilm: React.FC = () => <HitsFrame f={useCurrentFrame()} />;
