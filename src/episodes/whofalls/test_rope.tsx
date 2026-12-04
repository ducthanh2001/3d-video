// WHO FALLS FIRST? test composition owned by agent ROPE (WFRopeTest in Root.tsx). Edit freely; nobody else touches this file.
// MOCK = true: the rope is driven by a mock grip timeline (all special cases) with hand dots + rough pillar outlines, under the real
// world. MOCK = false: the real scene (world + casts + rope).
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { WFAllDefs, BG, WorldView } from "./scene";
import { Rope } from "./rope";
import type { Grip } from "./cast";
import { V } from "../../kit/core";
import { camTransform } from "./cam";
import { HOME_X, LEFT_EDGE, RIGHT_EDGE, ROPE_Y, TOP_Y, loopT, ropeShift, sm } from "./tl";

const MOCK = false;

const mix = (a: number, b: number, u: number) => a + (b - a) * u;
/** a plausible v4 grip timeline that exercises every rope case */
const mockGrips = (t: number): Grip[] => {
  const tt = loopT(t), sh = ropeShift(t);
  const two = (x: number, y = ROPE_Y): V[] => [[x - 18, y], [x + 18, y]];
  const out: Grip[] = [];
  // UNFOCUSED: one hand off 400-445, both off at 445
  const ux = HOME_X.unfocused + 40 + sh;
  out.push({ who: "unfocused", hands: tt >= 400 ? [[ux + 18, ROPE_Y]] : two(ux), holding: tt < 445 });
  // DISCIPLINE: on the pillar until 680, hangs below the left edge 692-822, pulled up 822-860
  let dx = HOME_X.discipline + 40 + sh, dy = ROPE_Y;
  if (tt >= 680) {
    const fall = sm(680, 692, tt), up = sm(822, 860, tt);
    dx = mix(mix(548, 566, fall), 470, up);
    dy = mix(mix(900, 1150, fall) - 70 * sm(722, 810, tt), ROPE_Y, up);
  }
  out.push({ who: "discipline", hands: tt >= 684 && tt < 856 ? [[dx, dy - 14], [dx + 4, dy + 16]] : two(dx, dy), holding: true });
  // MOTIVATION: holds until 185; grabs the tail at 814 and hauls
  const mx = tt < 814 ? HOME_X.motivation + 40 + sh : mix(430, 300, sm(816, 850, tt));
  out.push({ who: "motivation", hands: two(mx, tt < 814 ? ROPE_Y : mix(960, ROPE_Y, sm(814, 830, tt))), holding: tt < 185 || tt >= 814 });
  // OVERTHINKING (front right, one hand): dragged off the edge ~834
  let ox = HOME_X.overthinking - 40 + sh, oy = ROPE_Y;
  if (tt >= 866) { ox = mix(ox, RIGHT_EDGE - 10, sm(866, 878, tt)); oy = mix(ROPE_Y, 1600, sm(878, 892, tt) ** 1.5); }
  out.push({ who: "overthinking", hands: [[ox, oy]], holding: tt < 890 });
  // TALENT: lets go at 905
  out.push({ who: "talent", hands: two(HOME_X.talent - 40 + sh), holding: tt < 905 });
  // EXCUSES (back right, one hand from 222): dragged off ~858
  let ex = HOME_X.excuses - 40 + sh, ey = ROPE_Y;
  if (tt >= 872) { ex = mix(ex, RIGHT_EDGE - 10, sm(872, 898, tt)); ey = mix(ROPE_Y, 1600, sm(898, 912, tt) ** 1.5); }
  out.push({ who: "excuses", hands: tt >= 222 ? [[ex, ey]] : two(ex, ey), holding: tt < 910 });
  return out;
};

const MockMarks: React.FC<{ t: number }> = ({ t }) => (
  <g transform={camTransform(t)}>
    <path d={`M-300 ${TOP_Y} H${LEFT_EDGE} V2700 M${RIGHT_EDGE} 2700 V${TOP_Y} H1900`} stroke="#555" strokeWidth={3} fill="none" />
    {mockGrips(t).map((g) => g.hands.map((h, i) => <circle key={`${g.who}${i}`} cx={h[0]} cy={h[1]} r={7} fill={g.holding ? "#fff" : "#666"} />))}
  </g>
);

export const WFRopeTest: React.FC = () => {
  const t = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: BG }}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <WFAllDefs />
        {MOCK ? (
          <>
            <WorldView t={t} cast={false} rope={false} />
            <MockMarks t={t} />
            <g transform={camTransform(t)}><Rope t={t} grips={mockGrips} /></g>
          </>
        ) : (
          <WorldView t={t} />
        )}
      </svg>
    </AbsoluteFill>
  );
};
