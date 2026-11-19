// "Be so good they can't ignore you." RISE cut (28.9 s). Same seven vignettes, re-ordered as a climb:
//  1 truck (hook: a man in the way says "Can't be done.")  2 mosquito (surprise close-up, a laugh)  3 TALENT vs HARD WORK
//  4 the river against the current  5 the garage door into the sun (the drop)  6 the sofa (the quiet before the end)
//  7 through the window: the juggler hits 1,000 and the whole street films him (the title line, the climax).
// Each scene runs fast before its flip and in slow motion on it; the camera punches in and shakes on every flip, harder
// each time; every cut is a different move (whip, white flash, drop, iris, hard cut, push through the window).
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { V, clamp, ease, lerp } from "../../kit/core";
import { KitDefs, Vignette } from "../../kit/materials";
import { Defs, GOLD } from "../samehours/StyleFrames";
import { Quote, WARM } from "./common";
import { SgDefs } from "./Film";
import { RISE, RISE_LEN, mapT } from "./rise";
import { StreetScene } from "./s1";
import { TruckScene } from "./s2";
import { ChopScene } from "./s3";
import { GarageScene } from "./s4";
import { RiverScene } from "./s5";
import { MosquitoScene } from "./s6";
import { SofaScene } from "./s7";

export const SOGOOD_RISE_FRAMES = RISE_LEN;
type Tr = "whip" | "flash" | "drop" | "iris" | "cut";
interface Cam { z0: number; z1: number; f: V; punch: number; shake: number; flash: number; fc: string; dk?: number }
interface Seg { S: React.FC<{ t: number }>; a: string[]; b: string[]; flip: number; cam: Cam; out: Tr; irisOut?: V; irisIn?: V }
const SEGS: Seg[] = [
  { S: TruckScene, a: ["Those who say it can't be done"], b: ["shouldn't interrupt", "those doing it."], flip: 49, out: "whip",
    cam: { z0: 1.12, z1: 1.03, f: [230, 1260], punch: 0.1, shake: 7, flash: 0.18, fc: "#fff" } },
  { S: MosquitoScene, a: ["Think you're too small", "to make a difference?"], b: ["Try sleeping with a mosquito."], flip: 57, out: "flash",
    cam: { z0: 1, z1: 1.04, f: [450, 1200], punch: 0.07, shake: 9, flash: 0.3, fc: WARM } },
  { S: ChopScene, a: ["Hard work beats talent"], b: ["when talent doesn't work hard."], flip: 38, out: "drop",
    cam: { z0: 1, z1: 1.03, f: [420, 1420], punch: 0.09, shake: 10, flash: 0.22, fc: "#fff" } },
  { S: RiverScene, a: ["Don't wish it were easier."], b: ["Wish you were better."], flip: 57, out: "iris", irisOut: [125, 1000],
    cam: { z0: 1, z1: 1.07, f: [540, 1250], punch: 0.06, shake: 0, flash: 0.3, fc: GOLD } },
  { S: GarageScene, a: ["It's what you do in the dark"], b: ["that puts you in the light."], flip: 76, out: "cut", irisIn: [460, 700],
    cam: { z0: 1, z1: 1, f: [800, 1150], punch: 0.12, shake: 14, flash: 0.6, fc: GOLD } },
  { S: SofaScene, a: ["When you're not practicing,"], b: ["someone somewhere is."], flip: 57, out: "cut",
    cam: { z0: 1, z1: 1, f: [540, 960], punch: 0, shake: 0, flash: 0, fc: "#fff" } },
  { S: StreetScene, a: ["Be so good"], b: ["they can't ignore you."], flip: 76, out: "cut",
    cam: { z0: 1, z1: 1, f: [580, 1260], punch: 0.32, shake: 12, flash: 0.7, fc: "#fff", dk: 30 } },
];
const segAt = (t: number) => { let i = RISE.length - 1; while (i > 0 && t < RISE[i].start) i--; return i; };

const camOf = (c: Cam, o: number, len: number, flip: number) => {
  const after = o - flip;
  const z = lerp(c.z0, c.z1, ease.inOut(clamp(o / len))) + (after >= 0 ? c.punch * Math.exp(-after / (c.dk ?? 7)) * Math.min(1, (after + 1) / 3) : 0);
  const sk = after >= 0 && after < 12 ? c.shake * (1 - after / 12) : 0;
  return `translate(${Math.sin(o * 2.9) * sk} ${Math.cos(o * 3.7) * sk * 0.7}) translate(${c.f[0]} ${c.f[1]}) scale(${z}) translate(${-c.f[0]} ${-c.f[1]})`;
};

export const SoGoodRise: React.FC = () => {
  const t = useCurrentFrame();
  const i = segAt(t), r = RISE[i], g = SEGS[i], o = t - r.start, lt = mapT(r.map, o), prev = i > 0 ? SEGS[i - 1].out : null;
  const { S } = g;
  // transitions: the way out of this scene (last frames) and the way in from the previous one (first frames)
  let tx = 0, ty = 0, white = 0, iris: { c: V; r: number } | null = null, streak = 0;
  const xo = (n: number) => ease.in(clamp((o - (r.len - n)) / n)), xi = (n: number) => 1 - ease.out(clamp(o / n));
  if (g.out === "whip") { tx -= 1200 * xo(5); streak = Math.max(streak, xo(5)); }
  if (prev === "whip") { tx += 1200 * xi(5); streak = Math.max(streak, xi(5)); }
  if (g.out === "flash") white = Math.max(white, 0.9 * xo(3));
  if (prev === "flash") white = Math.max(white, 0.9 * xi(6));
  if (g.out === "drop") { ty -= 1920 * xo(6); streak = Math.max(streak, xo(6)); }
  if (prev === "drop") { ty += 1920 * xi(6); streak = Math.max(streak, xi(6)); }
  if (g.out === "iris" && o > r.len - 10) iris = { c: g.irisOut ?? [540, 960], r: 1500 * (1 - ease.in(clamp((o - (r.len - 10)) / 10))) };
  if (prev === "iris" && o < 12) iris = { c: g.irisIn ?? [540, 960], r: 1500 * ease.in(clamp(o / 12)) };
  const after = o - g.flip, fl = after >= 0 && after < 9 ? g.cam.flash * Math.pow(1 - after / 9, 2) : 0;
  // the climax: phones keep flashing while the street films him
  const phones = i === 6 && after > 10 ? [14, 21, 29, 34, 43, 52, 58, 66].reduce((m, k) => Math.max(m, after >= k && after < k + 3 ? 0.15 * (1 - (after - k) / 3) : 0), 0) : 0;
  const vert = ty !== 0;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <KitDefs /><Defs /><SgDefs />
        <defs>{iris && <clipPath id="rise-iris"><circle cx={iris.c[0]} cy={iris.c[1]} r={Math.max(0.1, iris.r)} /></clipPath>}</defs>
        <rect x={0} y={0} width={1080} height={1920} fill="#000" />
        <g transform={`translate(${tx} ${ty})`} clipPath={iris ? "url(#rise-iris)" : undefined}>
          <g transform={camOf(g.cam, o, r.len, g.flip)}><S t={lt} /></g>
          <Vignette a={0.3} />
          <Quote t={lt} a={g.a} b={g.b} />
        </g>
        {streak > 0.05 && Array.from({ length: 14 }, (_, k) => {
          const p = (k * 137) % 1900, w = 260 + ((k * 89) % 300);
          return vert
            ? <rect key={k} x={(k * 83) % 1080} y={p - 300} width={4} height={w * 2} fill="#fff" opacity={0.18 * streak} />
            : <rect key={k} x={((k * 211) % 1300) - 200} y={p} width={w * 2} height={4} fill="#fff" opacity={0.18 * streak} />;
        })}
        {fl > 0 && <rect x={0} y={0} width={1080} height={1920} fill={g.cam.fc} opacity={fl} />}
        {phones > 0 && <rect x={0} y={0} width={1080} height={1920} fill="#fff" opacity={phones} />}
        {white > 0 && <rect x={0} y={0} width={1080} height={1920} fill="#fff" opacity={white} />}
      </svg>
    </AbsoluteFill>
  );
};
