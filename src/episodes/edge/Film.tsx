// "They couldn't see the risk. So they jumped." 900 frames = 30 s, 1080x1920, no sound (FUNK UNIVERSO from 0:00 is laid by
// the user; audio/make_audio_edge.py makes the SFX track). The 3D office/tower (set.tsx) under the 2D stick figures
// (figures.tsx), the badge close-up (BadgeInsert.tsx) and the screen words on top (this file).
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { clamp, ease } from "../../kit/core";
import { Flash } from "../../kit/camera";
import { Grain, KitDefs, Vignette } from "../../kit/materials";
import { Stage } from "../hits/engine";
import { BadgeInsert } from "./BadgeInsert";
import { camAt } from "./cam";
import { EDGE_FRAMES, Q } from "./events";
import { EdgeFigures } from "./figures";
import { OfficeSet, goldTopY, officeEnv } from "./set";

export { EDGE_FRAMES };
const GOLD = "#f2b640", WHITE = "#f4f4f2", RED = "#ff4b3e";
const COND = 'Impact, "Arial Narrow", "Segoe UI", sans-serif';
const sm = (a: number, b: number, x: number) => ease.inOut(clamp((x - a) / Math.max(1e-6, b - a)));
const st = { stroke: "#000", strokeWidth: 12, paintOrder: "stroke" as const, strokeLinejoin: "round" as const };

/** one line of screen text: pops in at a, fades out at b */
const Line: React.FC<{ f: number; a: number; b: number; y: number; s: string; size?: number; color?: string; x?: number }> = ({ f, a, b, y, s, size = 96, color = WHITE, x = 520 }) => {
  if (f < a || f >= b) return null;
  const k = a <= 0 ? 1 : 0.82 + 0.18 * ease.back(clamp((f - a) / 9)), op = (a <= 0 ? 1 : sm(a, a + 4, f)) * (1 - sm(b - 5, b, f));
  return <text x={x} y={y} fontSize={size} fill={color} {...st} opacity={op} transform={`translate(${x} ${y}) scale(${k.toFixed(3)}) translate(${-x} ${-y})`}>{s}</text>;
};

const Words: React.FC<{ f: number }> = ({ f }) => (
  <g fontFamily={COND} textAnchor="middle" letterSpacing={2}>
    {/* the hook: the red band = they can't see the drop; YOU pulls his off: he can */}
    <Line f={f} a={0} b={Q.header[1]} y={250} s="THEY CAN'T" size={104} />
    <Line f={f} a={0} b={Q.header[1]} y={370} s="SEE THE RISK." size={104} color={RED} />
    <Line f={f} a={Q.youCan} b={Q.header[1]} y={500} s="YOU CAN." size={120} />
    {/* below: they jumped blind and landed in money */}
    <Line f={f} a={Q.line1} b={Q.tiltUp[0] + 4} y={250} s="THOSE WHO CAN'T" size={100} />
    <Line f={f} a={Q.line1} b={Q.tiltUp[0] + 4} y={366} s="SEE THE RISK" size={100} />
    <Line f={f} a={Q.line2} b={Q.tiltUp[0] + 4} y={500} s="JUMP. AND WIN." size={116} color={GOLD} />
    {/* up there: YOU */}
    <Line f={f} a={Q.line3} b={Q.end + 30} y={1150} s="THOSE WHO SEE" size={100} />
    <Line f={f} a={Q.line3} b={Q.end + 30} y={1266} s="EVERY RISK" size={100} />
    <Line f={f} a={Q.line4} b={Q.end + 30} y={1420} s="STAY." size={150} color={RED} />
  </g>
);

export const EdgeFrame: React.FC<{ f: number; bare?: boolean }> = ({ f, bare }) => {
  const cam = camAt(f), env = officeEnv(f);
  const inInsert = f >= Q.insert[0] && f < Q.insert[1];
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Stage cam={cam} bg={env.bg} fog={env.fog} bloom={env.bloom} exposure={env.exposure}>
        <OfficeSet f={f} cam={cam} />
      </Stage>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute", left: 0, top: 0 }}>
        <KitDefs />
        {!inInsert && <EdgeFigures f={f} cam={cam} goldTopY={goldTopY} />}
        {inInsert && <rect x={0} y={0} width={1080} height={1920} fill="#2b3440" />}
        <BadgeInsert f={f} />
        <Flash f={f} at={Q.burst} dur={8} color="#fff6dc" />
        <Flash f={f} at={Q.insert[0]} dur={3} color="#ffffff" />
        <Vignette a={0.3} />
        <Grain f={f} a={0.03} />
        {!bare && <Words f={f} />}
      </svg>
    </AbsoluteFill>
  );
};
export const EdgeFilm: React.FC = () => <EdgeFrame f={useCurrentFrame()} />;
