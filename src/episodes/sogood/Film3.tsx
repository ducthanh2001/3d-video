// "Be so good they can't ignore you." v3 (25 s, SCRIPT-be-so-good.md v3). One rule all film: the white figure labelled YOU
// works, grey people ignore or doubt him, on the flip they have to look.
//  1 juggler (title, hook): nobody looks -> DAY 300, 1,000 touches, the street films him (big phones, flashes)
//  2 truck: "Can't be done." -> the bumper sits the doubter down, he looks up at YOU crossing FINISH
//  3 TALENT vs YOU: one blow then the phone -> 40 logs, TALENT drops his phone
//  4 a grey man on a sofa at 11:52 PM; across the street a dark court where someone is shooting -> through the window
//  5 the dark court, NIGHT 1 -> 214 -> the arena lights bang on (the 808 drop), 0.1 s, swish, HOME 100, the crowd films.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { V, clamp, ease, lerp } from "../../kit/core";
import { KitDefs, Vignette } from "../../kit/materials";
import { Defs } from "../samehours/StyleFrames";
import { Quote, WARM } from "./common";
import { SgDefs } from "./Film";
import { RISE3, RISE3_LEN } from "./rise3";
import { mapT } from "./rise";
import { StreetScene } from "./s1";
import { TruckScene } from "./s2";
import { ChopScene } from "./s3";
import { SofaScene } from "./s7";
import { CourtScene } from "./s8";

export const SOGOOD_V3_FRAMES = RISE3_LEN;
type Tr = "whip" | "flash" | "cut";
interface Cam { z: (o: number) => number; f: V; punch: number; shake: number; flash: number; fc: string; dk?: number }
interface Seg { S: React.FC<{ t: number }>; a: string[]; b: string[]; flip: number; cam: Cam; out: Tr }
const Juggle: React.FC<{ t: number }> = ({ t }) => <StreetScene t={t} you dark />;
const Truck: React.FC<{ t: number }> = ({ t }) => <TruckScene t={t} you />;
const Chop: React.FC<{ t: number }> = ({ t }) => <ChopScene t={t} you />;
const Sofa: React.FC<{ t: number }> = ({ t }) => <SofaScene t={t} Out={CourtScene} grey />;
const SEGS: Seg[] = [
  { S: Juggle, a: ["Be so good"], b: ["they can't ignore you."], flip: 76, out: "whip",
    cam: { z: (o) => lerp(1.3, 1.0, ease.inOut(clamp((o - 80) / 60))), f: [560, 1180], punch: 0.1, shake: 8, flash: 0.35, fc: "#fff" } },
  { S: Truck, a: ["They said it can't be done."], b: ["Then they watched."], flip: 57, out: "flash",
    cam: { z: (o) => lerp(1.12, 1.03, o / 152), f: [230, 1260], punch: 0.1, shake: 9, flash: 0.2, fc: "#fff" } },
  { S: Chop, a: ["Hard work beats talent"], b: ["when talent doesn't work hard."], flip: 57, out: "cut",
    cam: { z: () => 1.08, f: [480, 1230], punch: 0.09, shake: 11, flash: 0.25, fc: WARM } },
  { S: Sofa, a: ["While they scroll,"], b: ["you practice."], flip: 42, out: "cut",
    cam: { z: () => 1, f: [540, 960], punch: 0, shake: 0, flash: 0, fc: "#fff" } },
  { S: CourtScene, a: ["It's what you do in the dark"], b: ["that puts you in the light."], flip: 57, out: "cut",
    cam: { z: () => 1, f: [540, 1150], punch: 0.08, shake: 16, flash: 0.15, fc: "#fff" } },
];
const segAt = (t: number) => { let i = RISE3.length - 1; while (i > 0 && t < RISE3[i].start) i--; return i; };
const camOf = (c: Cam, o: number, flip: number) => {
  const after = o - flip;
  const z = c.z(o) + (after >= 0 ? c.punch * Math.exp(-after / (c.dk ?? 7)) * Math.min(1, (after + 1) / 3) : 0);
  const sk = after >= 0 && after < 12 ? c.shake * (1 - after / 12) : 0;
  return `translate(${Math.sin(o * 2.9) * sk} ${Math.cos(o * 3.7) * sk * 0.7}) translate(${c.f[0]} ${c.f[1]}) scale(${z}) translate(${-c.f[0]} ${-c.f[1]})`;
};

/** parts for phone upload (<= 15 s each): segments from..to, no transition at either edge, `tail` frames held after the last one */
export const SOGOOD_PARTS = [{ from: 0, to: 0, tail: 45 }, { from: 1, to: 2, tail: 0 }, { from: 3, to: 4, tail: 0 }];
export const partLen = (k: number) => { const p = SOGOOD_PARTS[k]; return RISE3[p.to].start + RISE3[p.to].len + p.tail - RISE3[p.from].start; };
export const SoGoodPart: React.FC<{ part: number }> = ({ part }) => {
  const p = SOGOOD_PARTS[part];
  return <SoGoodV3 at={RISE3[p.from].start + useCurrentFrame()} from={p.from} to={p.to} />;
};

export const SoGoodV3: React.FC<{ at?: number; from?: number; to?: number }> = ({ at, from = 0, to = RISE3.length - 1 }) => {
  const frame = useCurrentFrame(), t = at ?? frame;
  const i = Math.min(segAt(t), to), r = RISE3[i], o = t - r.start, lt = mapT(r.map, o), prev = i > from ? SEGS[i - 1].out : null;
  const g = i === to && to < RISE3.length - 1 ? { ...SEGS[i], out: "cut" as Tr } : SEGS[i];
  const { S } = g;
  let tx = 0, white = 0, streak = 0;
  const xo = (n: number) => ease.in(clamp((o - (r.len - n)) / n)), xi = (n: number) => 1 - ease.out(clamp(o / n));
  if (g.out === "whip") { tx -= 1200 * xo(5); streak = Math.max(streak, xo(5)); }
  if (prev === "whip") { tx += 1200 * xi(5); streak = Math.max(streak, xi(5)); }
  if (g.out === "flash") white = Math.max(white, 0.9 * xo(3));
  if (prev === "flash") white = Math.max(white, 0.9 * xi(6));
  const after = o - g.flip, fl = after >= 0 && after < 9 ? g.cam.flash * Math.pow(1 - after / 9, 2) : 0;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <KitDefs /><Defs /><SgDefs />
        <defs><linearGradient id="sg3-top" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#000" stopOpacity={0.9} /><stop offset="0.75" stopColor="#000" stopOpacity={0.75} /><stop offset="1" stopColor="#000" stopOpacity={0} /></linearGradient></defs>
        <rect x={0} y={0} width={1080} height={1920} fill="#000" />
        <g transform={`translate(${tx} 0)`}>
          <g transform={camOf(g.cam, o, g.flip)}><S t={lt} /></g>
          <Vignette a={0.3} />
          {i === 4 && <rect x={0} y={0} width={1080} height={520} fill="url(#sg3-top)" />}
          <Quote t={lt} a={g.a} b={g.b} flip={mapT(r.map, g.flip)} />
        </g>
        {streak > 0.05 && Array.from({ length: 14 }, (_, k) => <rect key={k} x={((k * 211) % 1300) - 200} y={(k * 137) % 1900} width={(260 + ((k * 89) % 300)) * 2} height={4} fill="#fff" opacity={0.18 * streak} />)}
        {fl > 0 && <rect x={0} y={0} width={1080} height={1920} fill={g.cam.fc} opacity={fl} />}
        {white > 0 && <rect x={0} y={0} width={1080} height={1920} fill="#fff" opacity={white} />}
      </svg>
    </AbsoluteFill>
  );
};
