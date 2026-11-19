// "Your doubters are your future audience." (SCRIPT-doubters-audience.md v4): 4 scenes, 837 frames = 27.9 s, loops to frame 0.
// Scenes own their world + camera moves. The shell draws the quote at the top (line 1 from the scene's first frame, line 2 pops on
// the flip) over a black band, and a short transition at each cut. FUNK UNIVERSO from song 0:10: the 808 drop = film frame 304 (the fireworks launch).
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { clamp, ease } from "../../kit/core";
import { KitDefs, Vignette } from "../../kit/materials";
import { Defs } from "../samehours/StyleFrames";
import { Quote } from "../days/common";
import { DOUBTERS_LEN, QUOTES, SCENES } from "./common";
import { ScenePool } from "./s1_pool";
import { ScenePlane } from "./s2_plane";
import { Scene5 } from "./s5_shadow";
import { SceneReserved } from "./s4_reserved";

export const DOUBTERS_FRAMES = DOUBTERS_LEN;
/** the shadow scene was built for 152 frames; it plays 1.5x slower (228) so each torch step and the giant shadow can land */
const ShadowSlow: React.FC<{ t: number }> = ({ t }) => <Scene5 t={(t * 152) / 228} />;
export const DB_SCENES: React.FC<{ t: number }>[] = [ScenePool, ScenePlane, ShadowSlow, SceneReserved];
// how each scene ends: white flash / hard cut / whip (slide + streaks)
const OUT = ["whip", "white", "cut", "cut"] as const; // the last scene draws its own whip into the loop
type Tr = (typeof OUT)[number];
const sceneAt = (t: number) => { let i = SCENES.length - 1; while (i > 0 && t < SCENES[i].start) i--; return i; };

export const TopBand: React.FC = () => (
  <g>
    <defs><linearGradient id="db-top" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#000" stopOpacity={0.92} /><stop offset="0.7" stopColor="#000" stopOpacity={0.7} /><stop offset="1" stopColor="#000" stopOpacity={0} /></linearGradient></defs>
    <rect x={0} y={0} width={1080} height={640} fill="url(#db-top)" />
  </g>
);

export const Shot: React.FC<{ i: number; o: number; prevOut: Tr | null; out: Tr | null }> = ({ i, o, prevOut, out }) => {
  const sc = SCENES[i], S = DB_SCENES[i];
  const outK = (n: number) => ease.in(clamp((o - (sc.len - n)) / n)), inK = (n: number) => 1 - ease.out(clamp(o / n));
  let white = 0, tx = 0, streak = 0;
  if (out === "white") white = Math.max(white, outK(5));
  if (prevOut === "white") white = Math.max(white, inK(8));
  if (out === "whip") { tx -= 1200 * outK(5); streak = Math.max(streak, outK(5)); }
  if (prevOut === "whip") { tx += 1200 * inK(6); streak = Math.max(streak, inK(6)); }
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <KitDefs /><Defs />
        <rect x={0} y={0} width={1080} height={1920} fill="#000" />
        <g transform={`translate(${tx} 0)`}><S t={o} /></g>
        <Vignette a={0.28} />
        <TopBand />
        <Quote t={o} flip={sc.flip} l1={QUOTES[i][0]} l2={QUOTES[i][1]} y0={470} />
        {streak > 0.05 && Array.from({ length: 14 }, (_, k) => <rect key={k} x={((k * 211) % 1300) - 200} y={(k * 137) % 1900} width={(260 + ((k * 89) % 300)) * 2} height={4} fill="#fff" opacity={0.18 * streak} />)}
        {white > 0 && <rect x={0} y={0} width={1080} height={1920} fill="#fffaf0" opacity={white} />}
      </svg>
    </AbsoluteFill>
  );
};
export const DoubtersFilm: React.FC = () => {
  const t = useCurrentFrame(), i = sceneAt(t);
  return <Shot i={i} o={t - SCENES[i].start} prevOut={i > 0 ? OUT[i - 1] : null} out={i < SCENES.length - 1 ? OUT[i] : null} />;
};
export const DoubtersTest: React.FC<{ k: number }> = ({ k }) => <Shot i={k} o={useCurrentFrame()} prevOut={null} out={null} />;
/** phone parts <= 15 s */
export const DB_PARTS = [[0], [1], [2, 3]]; // 9.3 s, 7.6 s, 14.6 s (each under 15 s)
export const dbPartLen = (k: number) => DB_PARTS[k].reduce((a, i) => a + SCENES[i].len, 0);
export const DoubtersPart: React.FC<{ part: number }> = ({ part }) => {
  const t = useCurrentFrame(), ks = DB_PARTS[part];
  let j = 0, o = t;
  while (j < ks.length - 1 && o >= SCENES[ks[j]].len) { o -= SCENES[ks[j]].len; j++; }
  return <Shot i={ks[j]} o={o} prevOut={j > 0 ? OUT[ks[j - 1]] : null} out={j < ks.length - 1 ? OUT[ks[j]] : null} />;
};
