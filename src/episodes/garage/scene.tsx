// YOU'RE NOT BEHIND (garage). Integrator. One ROOM per scene, each in its own world under its own camera (cam.ts).
// Per room: SetBack -> CarsBack -> figures (sorted by z) -> held props -> CarsFront -> SetFront. Then the HUD (screen coords).
// Cuts are WHIP-PANS: for WHIP frames on each side of a cut both rooms are drawn sliding left with a horizontal blur.
import React from "react";
import { SCENES, Scene, SceneId, WHIP, BG, FILM } from "./tl";
import { camTransform } from "./cam";
import { KitDefs } from "./setkit";
import { SetADefs, SetABack, SetAFront } from "./setsA";
import { SetBDefs, SetBBack, SetBFront } from "./setsB";
import { CarsDefs, CarsBack, CarsFront } from "./cars";
import { actorsA, HeldA } from "./castA";
import { actorsB, HeldB } from "./castB";
import { FigureSD, SDDefs } from "./figs";
import { HudDefs, Hud } from "./hud";
import { Fig } from "./rig";

const B_SCENES: SceneId[] = ["garage", "street"];
export const isB = (id: SceneId) => B_SCENES.includes(id);
export const actorsFor = (id: SceneId, t: number): Fig[] => (isB(id) ? actorsB(id, t) : actorsA(id, t));

export const AllDefs: React.FC = () => (
  <>
    <SDDefs /><KitDefs /><SetADefs /><SetBDefs /><CarsDefs /><HudDefs />
    <filter id="g-whip" x="-20%" y="0" width="140%" height="100%"><feGaussianBlur stdDeviation="28 0" /></filter>
  </>
);

export const Room: React.FC<{ id: SceneId; t: number; dx?: number }> = ({ id, t, dx = 0 }) => {
  const figs = [...actorsFor(id, t)].sort((a, b) => a.z - b.z);
  const b = isB(id);
  return (
    <g transform={camTransform(id, t, dx)}>
      {b ? <SetBBack id={id} t={t} /> : <SetABack id={id} t={t} />}
      <CarsBack id={id} t={t} />
      {figs.map((f, i) => <FigureSD key={i} f={f} />)}
      {b ? <HeldB id={id} t={t} /> : <HeldA id={id} t={t} />}
      <CarsFront id={id} t={t} />
      {b ? <SetBFront id={id} t={t} /> : <SetAFront id={id} t={t} />}
    </g>
  );
};

/** which rooms are on screen at t, with their x offsets (whip-pan) */
export const roomsAt = (t: number): { s: Scene; dx: number; blur: boolean }[] => {
  for (let i = 1; i < SCENES.length; i++) {
    const c = SCENES[i].start;
    if (t >= c - WHIP && t < c + WHIP) {
      const k = (t - (c - WHIP)) / (2 * WHIP); // 0..1 across the whip
      const e = k * k * (3 - 2 * k);
      return [{ s: SCENES[i - 1], dx: -e * 1180, blur: true }, { s: SCENES[i], dx: (1 - e) * 1180, blur: true }];
    }
  }
  const s = SCENES.find((q) => t >= q.start && t < q.end) ?? SCENES[SCENES.length - 1];
  return [{ s, dx: 0, blur: false }];
};

/** loop seam: a quick dark dip over the last 8 frames into frame 0 */
const dip = (t: number) => (t > FILM - 8 ? (t - (FILM - 8)) / 8 : 0);

export const GarageScene: React.FC<{ t: number }> = ({ t }) => (
  <g>
    <rect width={1080} height={1920} fill={BG} />
    {roomsAt(t).map(({ s, dx, blur }) => (
      <g key={s.id} filter={blur ? "url(#g-whip)" : undefined}>
        <Room id={s.id} t={t} dx={dx} />
      </g>
    ))}
    <Hud t={t} />
    {dip(t) > 0 && <rect width={1080} height={1920} fill={BG} opacity={dip(t) * 0.9} />}
  </g>
);
