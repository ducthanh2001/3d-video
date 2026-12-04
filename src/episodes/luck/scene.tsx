// THEY CALLED IT LUCK — the assembled scene (integrator): world + archers + YOU + HUD under ONE camera (cam.ts), v4.
//
// Draw order (back to front):
//   defs (LKWorldDefs, HudDefs, LKDefs) · [MIRRORED group: Sky · MidCliff · FarCliff · THEM (archers) · Wall · Summit
//   · Arrows · NeverArrow · depth fog under YOU's lowest point (hides the ladder below him until the reveal) · YOU · Trophy · Effects]
//   · HUD (never mirrored, shaken or blurred): RedFlash · Heartbeat · Title · Counter · Bubbles · TheLuck · Caption
// MIRROR: the world group is drawn with cam.MIRROR_T (translate(1080 0) scale(-1 1)) so the archers are on the LEFT and the
// wall + YOU on the RIGHT; world text counter-flips itself with tl.readable(). cam.toScreen() gives TRUE (mirrored) points.
// The loop: from cam.SWITCH (710, mid-whip, under the blur) the whole scene runs on sceneT = t - 720, so frame 719 is frame -1.
import React from "react";
import { V, clamp } from "../../kit/core";
import { ARCHERS, ARCHER_LEDGE, sm } from "./tl";
import { Cam, LOOP, MIRROR_T, SWITCH, camAt, camSpeedY, sceneT, shakeAt, toInner, toScreen } from "./cam";
import { Arrows, Effects, FarCliff, Held, LKWorldDefs, MidCliff, NeverArrow, Sky, Summit, Trophy, TrophyFn, Wall } from "./world";
import { camTransform } from "./world";
import { Bubbles, Caption, Counter, Heads, Heartbeat, HudDefs, Places, RedFlash, TheLuck, Title } from "./hud";
import { heldArrows, trophyAt as youTrophyAt, youJ } from "./you";
import { LKDefs, ThemFig, YouFig } from "./figs";
import { bowPoint, nock, themAt } from "./cast";

/** HUD text positions (moved from the HUD defaults so they sit over sky, never over YOU) */
export const LUCK_Y = 640;
export const CAPTION_Y = 820;
/** the big archer's head (world), for the bubbles */
const bigHead0 = (ts: number): V => themAt(ts).find((f) => f.id === "big")?.j.head ?? [ARCHERS[0].x, ARCHER_LEDGE.y - 600];
/** averaged over +-4 f so a bubble never jitters with his laugh */
const bigHead = (ts: number): V => {
  let x = 0, y = 0, n = 0;
  for (let k = -4; k <= 4; k += 2) { const h = bigHead0(ts + k); x += h[0]; y += h[1]; n++; }
  return [x / n, y / n];
};
/** heldArrows of the motion agent, in the world's Held[] shape */
const heldW = (ts: number): Held[] => heldArrows(ts) as unknown as Held[];
/** the trophy pose (motion agent) */
const trophyAt: TrophyFn = youTrophyAt;

// ---------------------------------------------------------------- the depth fog under YOU (hides the ladder below him)
/** 0..1: on through the climb + the silence + the drop, lifted by the reveal */
const fogK = (ts: number) => sm(54, 66, ts) * (1 - sm(504, 518, ts));
/** drawn INSIDE the mirrored group: full-width bands, only y matters */
const DepthFog: React.FC<{ ts: number; cam: Cam }> = ({ ts, cam }) => {
  const k = fogK(ts);
  if (k < 0.01) return null;
  const j = youJ(clamp(ts, 0, 699));
  // the LOWEST point of his body (upside down in the swing the feet are on top: never fog the shaft he hangs on)
  const feet = Math.max(j.aN[1], j.aF[1], j.head[1], j.wN[1], j.wF[1]);
  const y0 = toInner(cam, [0, feet])[1] + 34 * cam.z;
  const y1 = y0 + 190 * cam.z;
  return (
    <g opacity={k}>
      <defs>
        <linearGradient id="lki-fog" gradientUnits="userSpaceOnUse" x1={0} y1={y0} x2={0} y2={y1}>
          <stop offset="0" stopColor="#0e0e12" stopOpacity={0} />
          <stop offset="0.45" stopColor="#0e0e12" stopOpacity={0.75} />
          <stop offset="1" stopColor="#0a0a0d" stopOpacity={0.96} />
        </linearGradient>
      </defs>
      <rect x={-100} y={y0} width={1280} height={Math.max(0, y1 - y0)} fill="url(#lki-fog)" />
      {y1 < 2100 && <rect x={-100} y={y1 - 1} width={1280} height={2100 - y1} fill="#0a0a0d" opacity={0.96} />}
    </g>
  );
};

// ---------------------------------------------------------------- the scene
export type SceneProps = { t: number; camO?: Cam; hud?: boolean; fx?: boolean; fog?: boolean };
export const LuckScene: React.FC<SceneProps> = ({ t, camO, hud = true, fx = true, fog = true }) => {
  const cam = camO ?? camAt(t);
  const ts = camO ? t : sceneT(t); // the scene's clock (jumps to t - 720 at the loop switch)
  const sh = camO || !fx ? [0, 0] : shakeAt(t);
  const vy = camO ? 0 : Math.abs(camSpeedY(t));
  const blur = camO ? 0 : Math.min(36, Math.max(0, vy - 50) * 0.06);
  // between the loop start and the switch both figures hold their 699.9 pose (the camera whips away from them)
  const tFig = t >= LOOP[0] && t < SWITCH && !camO ? 699.9 : ts;

  const figs = themAt(tFig);
  const heads: Heads = { big: toScreen(cam, bigHead(tFig)) };
  // GIVE UP! sits mid-left (between the incoming arrows above and YOU) so it never covers the graze at 155 or YOU
  const place: Places = { big: { lift: 120, minY: t > 560 ? 412 : t >= 125 && t <= 175 ? 830 : undefined } };

  const world = (
    <g transform={MIRROR_T}>
      <Sky t={ts} cam={cam} />
      <MidCliff t={ts} cam={cam} />
      <FarCliff t={ts} cam={cam} />
      <g transform={camTransform(cam)}>{figs.map((f) => <ThemFig key={f.id} a={f} t={tFig} />)}</g>
      <Wall t={ts} cam={cam} />
      <Summit t={ts} cam={cam} trophyAt={trophyAt} />
      <Arrows t={ts} cam={cam} bowPoint={bowPoint} heldArrows={heldW} />
      <NeverArrow t={ts} cam={cam} nock={nock} heldArrows={heldW} bowPoint={bowPoint} />
      {fog && <DepthFog ts={ts} cam={cam} />}
      <g transform={camTransform(cam)}><YouFig t={tFig} /></g>
      <Trophy t={ts} cam={cam} at={trophyAt(tFig)} />
      <Effects t={ts} cam={cam} trophyAt={trophyAt} />
    </g>
  );
  return (
    <g>
      <defs>
        <LKWorldDefs />
        <HudDefs />
        {blur > 0.5 && <filter id="lki-whip" x="-5%" y="-20%" width="110%" height="140%"><feGaussianBlur stdDeviation={`0 ${blur.toFixed(1)}`} /></filter>}
      </defs>
      <LKDefs />
      <g transform={`translate(${sh[0].toFixed(2)} ${sh[1].toFixed(2)})`} filter={blur > 0.5 ? "url(#lki-whip)" : undefined}>{world}</g>
      {hud && (
        <g>
          <RedFlash t={t} />
          <Heartbeat t={t} />
          <Title t={t} />
          <Counter t={t} />
          <Bubbles t={t} heads={heads} place={place} luckY={LUCK_Y} captionY={CAPTION_Y} />
          <TheLuck t={t} y={LUCK_Y} />
          <Caption t={t} y={CAPTION_Y} />
        </g>
      )}
    </g>
  );
};
