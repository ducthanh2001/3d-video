// THE DOOR WAS NEVER LOCKED. The assembled scene (integrator): world + props + YOU + the others under the shot camera
// (cam.ts), then the screen-space finish and the HUD. Draw order (back to front, inside <Cam>):
//   Sky · Gap · Yard · Tower · boss · Hill · Workshop · per wheel (WheelBack · [dream] · runner while inside · WheelFront)
//   · runners already out of their wheels · Coin · MyDream (held) · Haze · Light
// then Vignette · Grain · HUD (never shaken, never blurred). Shot 3 (150-225) is a locked SPLIT: two panels, each its own camera.
import React from "react";
import { Cam, CamState } from "../../kit/camera";
import { V } from "../../kit/core";
import { BUBBLES, LABELS, NIGHT, PLATFORM_Y, WheelId } from "./tl";
import { KICKS, PANEL_DY, SPLIT_BOT, SPLIT_TOP, blurAt, camAt, project, sceneT, splitOn } from "./cam";
import { Bubble, BubbleLine, Captions, HudDefs, Label, Side, YearCounter, bubbleAt, captionRegion } from "./hud";
import { Gap, Grain, Haze, Hill, Light, Sky, Vignette, Yard } from "./world";
import { Coin, Held, MyDream, Tower, WheelBack, WheelFront, Workshop } from "./props";
import { COIN_AT_FEET, You, dreamHeld, youHead, youRoot } from "./you";
import { Others, OtherId, otherHead } from "./others";
const RUNNER: Record<WheelId, OtherId | "you"> = { w2: "worker2", w1: "worker1", old: "oldYou", you: "you" };

/** the ripped drawing follows YOU's hand (you.dreamHeld) */
const heldOf = (t: number): Held | undefined => {
  const d = dreamHeld(t);
  return d ? { x: d.pos[0], y: d.pos[1], rot: d.rot, crumple: d.crush } : undefined;
};

/** is the wheel's runner still inside it (drawn between WheelBack and WheelFront)? */
// v2.3: the others never leave their wheels; only YOU steps out
const inWheel = (id: WheelId, t: number) => (id === "you" ? youRoot(t).inWheel : true);
const runner = (id: WheelId, t: number) => (id === "you" ? <You t={t} /> : <Others t={t} only={[RUNNER[id] as OtherId]} drawCoin={false} />);

const WHEEL_ORDER: WheelId[] = ["w2", "w1", "old", "you"];

/** the world layers (inside a <Cam>) */
export const World: React.FC<{ t: number }> = ({ t }) => (
  <g>
    <Sky t={t} />
    <Gap t={t} />
    <Yard t={t} />
    <Tower t={t} />
    <Others t={t} only={["boss"]} drawCoin={false} />
    <Hill t={t} />
    <Workshop t={t} />
    {WHEEL_ORDER.map((id) => (
      <g key={id}>
        <WheelBack id={id} t={t} />
        {id === "you" && <MyDream t={t} part="wall" />}
        {inWheel(id, t) && runner(id, t)}
        <WheelFront id={id} t={t} />
      </g>
    ))}
    {/* once out of their wheels the runners walk in FRONT of every wheel */}
    {WHEEL_ORDER.filter((id) => !inWheel(id, t)).map((id) => <g key={`out-${id}`}>{runner(id, t)}</g>)}
    <MyDream t={t} part="held" held={heldOf(t)} />
    <Coin t={t} rest={COIN_AT_FEET} />
    <Haze t={t} />
    <Light t={t} />
  </g>
);

// ---------------------------------------------------------------- HUD anchors
type Who = BubbleLine["who"];
const headOf = (who: Who | "boss", ts: number): V => (who === "you" ? youHead(ts) : otherHead(who, ts));
/** head averaged over a few frames so a bubble never jitters */
const smoothHead = (who: Who, ts: number): V => {
  let x = 0, y = 0, n = 0;
  for (let k = -4; k <= 4; k += 2) { const h = headOf(who, ts + k); x += h[0]; y += h[1]; n++; }
  return [x / n, y / n];
};
/** per-line placement (screen side of the head) */
const sideFor = (l: BubbleLine): { side: Side; lift?: number; gap?: number } => {
  if (l.who === "boss" && l.from > 200) return { side: "right", lift: 60 }; // stage wide: beside the boss, toward the wheels
  if (l.who === "oldYou") return { side: "above", lift: 40 };
  return { side: "above", lift: 60 };
};
/** where a label goes (world px) */
const labelWorld = (on: string, ts: number): V => {
  if (on === "boss") { const h = otherHead("boss", ts); return [h[0] + 20, h[1] + 330]; } // under his deck
  if (on === "oldYou") { const h = otherHead("oldYou", ts); return [h[0], PLATFORM_Y + 80]; }
  return [0, 0];
};
const HUD_LABELS = LABELS.filter((l) => l.on === "boss" || l.on === "oldYou");

export const Hud: React.FC<{ t: number; ts: number }> = ({ t, ts }) => {
  const cap = captionRegion(ts);
  const minY = cap ? Math.max(380, cap.y1 + 24) : 300;
  const l = bubbleAt(ts);
  const P = (w: V) => project(t, w);
  return (
    <g>
      {HUD_LABELS.filter((x) => ts >= x.from && ts < x.to).map((x) => (
        <Label key={x.text} text={x.text} at={P(labelWorld(x.on, ts))} ts={ts} from={x.from} to={x.to} fs={x.on === "oldYou" ? 50 : 44} />
      ))}
      {l && <Bubble l={l} ts={ts} head={P(smoothHead(l.who, ts))} minY={minY} {...sideFor(l)} />}
      <YearCounter ts={ts} />
      <Captions ts={ts} />
    </g>
  );
};
void BUBBLES;

// ---------------------------------------------------------------- the scene
const Panel: React.FC<{ t: number; ts: number; cam: CamState; dy: number; id: string; y0: number }> = ({ t, ts, cam, dy, id, y0 }) => (
  <g>
    <defs><clipPath id={id}><rect x={0} y={y0} width={1080} height={960} /></clipPath></defs>
    <g clipPath={`url(#${id})`}>
      <g transform={`translate(0 ${dy})`}>
        <Cam f={t} keys={[]} state={() => cam} blur={0}>
          <World t={ts} />
        </Cam>
      </g>
    </g>
  </g>
);

/** shot 10 (640-700): back INSIDE, graded cold blue against the gold outside (screen space, hard cut in and out) */
const COLD: [number, number] = [640, 700];
const ColdGrade: React.FC = () => (
  <g>
    <rect x={0} y={0} width={1080} height={1920} fill="#6a84c4" style={{ mixBlendMode: "multiply" }} opacity={0.5} />
  </g>
);

export const WDScene: React.FC<{ t: number; camO?: CamState; hud?: boolean }> = ({ t, camO, hud = true }) => {
  const ts = camO ? t : sceneT(t);
  const split = !camO && splitOn(t);
  const state = camO ? () => camO : camAt;
  return (
    <g>
      <defs><HudDefs /></defs>
      {split ? (
        <g>
          <Panel t={t} ts={ts} cam={SPLIT_TOP} dy={PANEL_DY.top} id="wds-top" y0={0} />
          <Panel t={t} ts={ts} cam={SPLIT_BOT} dy={PANEL_DY.bot} id="wds-bot" y0={960} />
          <rect x={0} y={953} width={1080} height={14} fill="#000" />
          <rect x={0} y={958} width={1080} height={4} fill="#fff" opacity={0.35} />
        </g>
      ) : (
        <Cam f={t} keys={[]} state={state} blur={camO ? 0 : blurAt(t)} kicks={camO ? [] : KICKS}>
          <World t={ts} />
        </Cam>
      )}
      {!camO && ts >= COLD[0] && ts < COLD[1] && (
        <g>
          <ColdGrade />
          {/* the boss's tower keeps glowing warm through the cold grade (a second, screen-blended pass of the tower only) */}
          <g style={{ mixBlendMode: "screen" }} opacity={0.75}>
            <Cam f={t} keys={[]} state={camAt} blur={0}><Tower t={ts} /></Cam>
          </g>
        </g>
      )}
      <Vignette t={ts} />
      <Grain t={ts} />
      {hud && <Hud t={t} ts={ts} />}
    </g>
  );
};
export const BG = NIGHT;
