// THEY CUT HIS ROPES. The assembled scene (integrator): world + props + YOU + THEM under the shot camera (cam.ts), then the
// screen-space finish and the HUD. Draw order (back to front, inside <Cam>):
//   Sky · FarLand · Clouds · Abyss · BalloonBack · Cliff · Haze · Stakes · Them · Ropes · Knives · You · BasketFront · Light
// then Vignette · Grain · (phone frame in shot 6) · HUD (never shaken, never blurred).
// Shot 6 (phone POV): the outer frame is the dimmed, blurred stage; the phone screen shows the same world through
// phoneCamAt(t), fitted into PHONE_RECT.
import React from "react";
import { Cam, CamState } from "../../kit/camera";
import { V, hash } from "../../kit/core";
import { LABELS, ThemId } from "./tl";
import { KICKS, PHONE_RECT, blurAt, camAt, phoneCamAt, phoneOn, phoneXf, project, sceneT, toScreen } from "./cam";
import { Abyss, Cliff, Clouds, FarLand, Grain, Haze, Light, Sky, Vignette } from "./world";
import { You, youHead, youRoot } from "./you";
import { EDGE_X, GROUND_Y } from "./tl";
import { Them, themHead } from "./them";
import { BalloonBack, BasketFront, Knives, Ropes, Stakes } from "./props";
import { Bubble, BubbleLine, Captions, HudDefs, Label, PhoneFrame, Side, bubbleAt, captionRegion } from "./hud";

/** the world layers (inside a <Cam>) */
export const World: React.FC<{ t: number }> = ({ t }) => (
  <g>
    <Sky t={t} />
    <FarLand t={t} />
    <Clouds t={t} />
    <Abyss t={t} />
    <BalloonBack t={t} />
    <Cliff t={t} />
    <Haze t={t} />
    <Stakes t={t} />
    <Them t={t} />
    <Ropes t={t} />
    <Knives t={t} />
    <You t={t} />
    <BasketFront t={t} />
    <Light t={t} />
  </g>
);

// ---------------------------------------------------------------- HUD anchors
const headOf = (who: "you" | ThemId, ts: number): V => (who === "you" ? youHead(ts) : themHead(who, ts));
/** head averaged over a few frames so a bubble never jitters */
const smoothHead = (who: "you" | ThemId, ts: number): V => {
  let x = 0, y = 0, n = 0;
  for (let k = -4; k <= 4; k += 2) { const h = headOf(who, ts + k); x += h[0]; y += h[1]; n++; }
  return [x / n, y / n];
};
/** per-line placement (screen side of the head) */
const sideFor = (l: BubbleLine, t: number): { side: Side; lift?: number; gap?: number } => {
  if (l.text === "WAIT...") return { side: "left", lift: 130 }; // the pilot flame is above his head: keep it clear
  if (l.who === "you") return { side: "above", lift: 40 };
  if (l.who === "friendA") return { side: "left", lift: 150 }; // keep it left of friendB's phone (x 622)
  if (t >= 150 && t < 210) return { side: "right", lift: 160 }; // dutch close: beside the boss, toward YOU
  return { side: "above", lift: 60 };
};
/** where a label goes: under the figure (feet / basket bottom) in world px */
const labelWorld = (who: "you" | ThemId, ts: number): V => {
  if (who === "you") { const r = youRoot(ts); return [r.x - 60, r.y + 70]; }
  const h = themHead(who, ts);
  return [h[0], GROUND_Y + 70];
};

export const Hud: React.FC<{ t: number; ts: number }> = ({ t, ts }) => {
  const cap = captionRegion(ts);
  const minY = cap ? Math.max(430, cap.y1 + 20) : 330;
  const l = bubbleAt(ts);
  const P = (w: V) => project(t, w);
  return (
    <g>
      {LABELS.map((x) => (x.who === "you" ? { ...x, to: 138 } : x)).filter((x) => ts >= x.from && ts < x.to).map((x) => {
        const at = P(labelWorld(x.who, ts));
        return <Label key={x.text} text={x.text} at={at} ts={ts} from={x.from} to={x.to} red={x.who !== "you"} />;
      })}
      {l && <Bubble l={l} ts={ts} head={P(smoothHead(l.who, ts))} minY={minY} {...sideFor(l, t)} />}
      <Captions ts={ts} />
    </g>
  );
};

// ---------------------------------------------------------------- shot 4 foreground (low, ground-level framing)
/** screen-space foreground grass + a rock lip, out of focus, so shot 4 reads as a camera lying on the cliff top */
const LowFg: React.FC<{ t: number }> = ({ t }) => {
  if (t < 210 || t >= 300) return null;
  const c = camAt(t), gy = toScreen(c, [0, GROUND_Y])[1], ex = toScreen(c, [EDGE_X, GROUND_Y])[0];
  const blades: React.ReactNode[] = [];
  // a few big out-of-focus blades in the near left corner only (the lens is in the grass), the stakes + hands stay clear
  for (let i = 0; i < 9; i++) {
    const x = -30 + i * 22 + 14 * hash(i * 3.7), h = 260 + 260 * hash(i * 5.1), w = 26 + 16 * hash(i * 1.3);
    const sw = 12 * Math.sin(t * 0.05 + i * 1.9) + 60 * (hash(i * 9.2) - 0.3);
    blades.push(<path key={i} d={`M${(x - w / 2).toFixed(1)} ${gy + 420} Q ${(x + sw * 0.4).toFixed(1)} ${(gy + 200 - h * 0.5).toFixed(1)} ${(x + sw).toFixed(1)} ${(gy + 200 - h).toFixed(1)} Q ${(x + sw * 0.3 + 5).toFixed(1)} ${(gy + 200 - h * 0.45).toFixed(1)} ${(x + w / 2).toFixed(1)} ${gy + 420} Z`} fill="#030406" />);
  }
  void ex;
  return <g filter="url(#crs-fg)" opacity={0.95}>{blades}</g>;
};

// ---------------------------------------------------------------- the scene
export const CRScene: React.FC<{ t: number; camO?: CamState; hud?: boolean }> = ({ t, camO, hud = true }) => {
  const ts = camO ? t : sceneT(t);
  const ph = !camO && phoneOn(t);
  const state = camO ? () => camO : camAt;
  const px = phoneXf();
  return (
    <g>
      <defs><HudDefs /></defs>
      <g filter={ph ? "url(#crs-out)" : undefined}>
        <Cam f={t} keys={[]} state={state} blur={camO ? 0 : blurAt(t)} kicks={camO ? [] : KICKS}>
          <World t={ts} />
        </Cam>
      </g>
      {!camO && <LowFg t={ts} />}
      <defs><filter id="crs-fg" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation={7} /></filter></defs>
      <defs><filter id="crs-out" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation={10} /></filter></defs>
      {ph && (
        <g>
          <rect x={0} y={0} width={1080} height={1920} fill="#000" opacity={0.55} />
          <defs><clipPath id="crs-phone"><rect x={PHONE_RECT.x} y={PHONE_RECT.y} width={PHONE_RECT.w} height={PHONE_RECT.h} rx={40} /></clipPath></defs>
          <g clipPath="url(#crs-phone)">
            <rect x={PHONE_RECT.x} y={PHONE_RECT.y} width={PHONE_RECT.w} height={PHONE_RECT.h} fill="#000" />
            <g transform={px.str}>
              <Cam f={t} keys={[]} state={phoneCamAt} blur={0}>
                <World t={ts} />
              </Cam>
            </g>
          </g>
        </g>
      )}
      <Vignette t={ts} />
      <Grain t={ts} />
      {ph && <PhoneFrame t={t} />}
      {hud && <Hud t={t} ts={ts} />}
    </g>
  );
};
