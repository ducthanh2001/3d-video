// SAME SALARY test composition owned by agent CAST-FIX (SSFixTest in Root.tsx). Edit freely; nobody else touches this file.
// Normal: both lanes at the current frame. Contact sheet: --props='{"frames":[0,20,70,...]}' draws the FIX lane at up to 8 frames
// (2 x 4 grid, half size), each labelled with its frame number.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { SSAllDefs, BG, LaneView } from "./scene";
import { LANES } from "./tl";

export const SSFixTest: React.FC<{ frames?: number[]; zoom?: number }> = ({ frames, zoom }) => {
  const t = useCurrentFrame();
  if (frames && frames.length) {
    const z = zoom ?? 0.5, cw = 1080 * z, ch = 800 * z, cols = Math.max(1, Math.floor(1080 / cw));
    return (
      <AbsoluteFill style={{ background: BG }}>
        <svg width={1080} height={1920} viewBox="0 0 1080 1920">
          <SSAllDefs />
          {frames.map((f, i) => (
            <g key={i} transform={`translate(${(i % cols) * cw} ${Math.floor(i / cols) * (ch + 8)})`}>
              <g transform={`scale(${z}) translate(0 ${-LANES.fix.y0})`}>
                <LaneView lane="fix" t={f} />
              </g>
              <rect x={0} y={0} width={cw} height={ch} fill="none" stroke="#555" strokeWidth={1} />
              <text x={8} y={22} fill="#0f0" fontSize={20} fontFamily="monospace">{f}</text>
            </g>
          ))}
        </svg>
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill style={{ background: BG }}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <SSAllDefs />
        <LaneView lane="earn" t={t} />
        <LaneView lane="fix" t={t} />
      </svg>
    </AbsoluteFill>
  );
};
