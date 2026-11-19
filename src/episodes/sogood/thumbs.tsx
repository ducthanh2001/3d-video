// Thumbnails for the three phone parts of "Be so good they can't ignore you.": BEFORE on top, AFTER below, one big word each.
//  1 DAY 1 (nobody looks) -> DAY 300 (spotlight, the street films him)
//  2 CAN'T BE DONE. (the doubter in the way) -> DONE. (YOU over FINISH, the doubter on the ground looking up)
//  3 IN THE DARK (one lamp, an empty court) -> IN THE LIGHT (the arena, HOME 100, the crowd's phone torches)
import React from "react";
import { AbsoluteFill } from "remotion";
import { V } from "../../kit/core";
import { KitDefs, Vignette } from "../../kit/materials";
import { Defs, GOLD, RED, SANS } from "../samehours/StyleFrames";
import { W } from "./common";
import { SgDefs } from "./Film";
import { StreetScene } from "./s1";
import { TruckScene } from "./s2";
import { CourtScene } from "./s8";

const PH = 940, GAP = 40;
const Panel: React.FC<{ k: number; f: V; z: number; label: string; c: string; children: React.ReactNode }> = ({ k, f, z, label, c, children }) => {
  const y = k * (PH + GAP), id = `sgt-p${k}`;
  return (
    <g>
      <defs><clipPath id={id}><rect x={0} y={y} width={1080} height={PH} /></clipPath></defs>
      <g clipPath={`url(#${id})`}>
        <rect x={0} y={y} width={1080} height={PH} fill="#000" />
        <g transform={`translate(540 ${y + PH / 2}) scale(${z}) translate(${-f[0]} ${-f[1]})`}>{children}</g>
        <rect x={0} y={y} width={1080} height={230} fill="url(#sgt-top)" />
      </g>
      <text x={540} y={y + 150} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={label.length > 10 ? 112 : 132} letterSpacing={2} fill={c} stroke="#000" strokeWidth={18} paintOrder="stroke">{label}</text>
    </g>
  );
};
const Frame: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <AbsoluteFill style={{ background: "#000" }}>
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <KitDefs /><Defs /><SgDefs />
      <defs><linearGradient id="sgt-top" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#000" stopOpacity={0.85} /><stop offset="1" stopColor="#000" stopOpacity={0} /></linearGradient></defs>
      <rect x={0} y={0} width={1080} height={1920} fill="#000" />
      {children}
      <Vignette a={0.25} />
      {/* the seam: a down arrow, before -> after */}
      <rect x={0} y={PH} width={1080} height={GAP} fill="#000" />
      <path d={`M510 ${PH + 4} L570 ${PH + 4} L540 ${PH + GAP - 2} Z`} fill={W} />
    </svg>
  </AbsoluteFill>
);

export const SoGoodThumb1: React.FC = () => (
  <Frame>
    <Panel k={0} f={[560, 1130]} z={1.12} label="DAY 1" c={W}><StreetScene t={14} you dark bare /></Panel>
    <Panel k={1} f={[540, 1130]} z={1.12} label="DAY 300" c={GOLD}><StreetScene t={150} jt0={140} thumb you dark bare /></Panel>
  </Frame>
);
export const SoGoodThumb2: React.FC = () => (
  <Frame>
    <Panel k={0} f={[440, 1080]} z={1.05} label="CAN'T BE DONE." c={RED}><TruckScene t={30} you /></Panel>
    <Panel k={1} f={[500, 1150]} z={0.95} label="DONE." c={GOLD}><TruckScene t={145} you /></Panel>
  </Frame>
);
export const SoGoodThumb3: React.FC = () => (
  <Frame>
    <Panel k={0} f={[540, 1060]} z={1.0} label="IN THE DARK" c={W}><CourtScene t={8} /></Panel>
    <Panel k={1} f={[540, 980]} z={0.92} label="IN THE LIGHT" c={GOLD}><CourtScene t={150} /></Panel>
  </Frame>
);
