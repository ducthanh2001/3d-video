import { writeFileSync, mkdirSync } from "fs";
import { EDGE_FRAMES, sfxCues } from "../src/episodes/edge/events";
mkdirSync("audio/edge", { recursive: true });
writeFileSync("audio/edge/sfx-cues.json", JSON.stringify({ frames: EDGE_FRAMES, cues: sfxCues() }, null, 1));
console.log("cues", sfxCues().length);
