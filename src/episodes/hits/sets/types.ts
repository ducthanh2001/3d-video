// The contract between each 3D set (sea.tsx, village.tsx, cliff.tsx) and the rest of the film.
// A set owns: its geometry and lights (R3F JSX), its camera for its frames, its environment (background, fog, bloom),
// and the WORLD positions where the 2D figures stand or hang. figures.tsx projects those positions to the screen with
// the same camera and draws the stick figures there; words.tsx draws the screen text.
import { Cam3, V3 } from "../engine";

export type Env = { bg: string; fog?: { color: string; near: number; far: number }; bloom?: number; exposure?: number };

/** where one 2D figure is at frame f */
export type Anchor = {
  feet: V3; // world point under the figure's feet (or the hips for a lying / swimming figure, see `mode`)
  facing: 1 | -1; // +1 = the figure faces screen-right, -1 = screen-left (decided by the set, which knows the camera)
  mode: "stand" | "prone" | "under" | "tumble" | "climb" | "sit" | "hidden";
  heightM?: number; // default 1.8
  extra?: Record<string, V3 | number>; // set-specific points: a rope end, a hand hold, the board tip...
};

export type SetApi = {
  range: readonly [number, number]; // frames this set is on screen
  cam: (f: number) => Cam3;
  env: (f: number) => Env;
  anchors: (f: number) => Record<string, Anchor>;
};
