// AVATAR. HUD (screen space). OWNED BY THE HUD/AUDIO agent.
// A video-game HUD over real life, drawn in a PIXEL font built from rects (5x7 glyphs, merged runs, black pixel outline).
//  1. GAME OVER (red, WORDS.GAME_OVER_POS) at 0-30, 380-402, 548-570; steady state identical (569 == 0: the match cut).
//  2. PLATES over P1 / P2 (name, LV, gold XP bar, red HP bar) while WORDS.HUD_ON (+ P2's at the frozen 0-30); BOSS: TRYOUT
//     plate over the boss 331-462 (with an HP bar that empties at the swish). P1's plate never above y 282.
//  3. POPS: rise ~60 px + fade over ~22 f beside the head (side away from the nearer screen edge).
//  4. LEVEL UP burst at LEVEL_UPS (+ the LV number pops gold in the plate).
//  5. COUNTER "TRYOUT IN nn DAYS" in the strip between the stacked rooms (odometer wheel; spins in the rewind 30-48).
//  6. NOT YET. bubble from the coach 192-216. 7. COMBO xN 292-330. 8. BOSS FIGHT 336-360. 9. BOSS DEFEATED 462-492.
// 10. LINE "HIS AVATAR WAS / LEVEL 99." top-centre 486-540.
// Every word stays inside the phone safe area (x 60-1020, y 270-1650).
import React from "react";
import { clamp, ease } from "../../kit/core";
import {
  COACH, COMBO_SWISH, DAY_KEYS, FILM, FLOOR_Y, GOLD, GREY, HP_RED, LANE_DY, LEVEL_UPS, P1_HP, P1_LVL, P1_XP, P1_SWISH,
  P2_HP, P2_LVL, P2_XP, POPS, RED, T, WHITE, WORDS, F_HIT, barAt, cam, keyAt, stageAt, w2s,
} from "./tl";
import { headP1, headP2 } from "./rooms";
import { courtHeads } from "./court";

const wrap = (t: number) => ((t % FILM) + FILM) % FILM;
const SAFE = { x0: 60, x1: 1020, y0: 270, y1: 1650 };
const DARK = "#07080b";

// ---------------------------------------------------------------- pixel font (5x7, a few narrow glyphs)
const RAW: Record<string, string> = {
  A: ".###. #...# #...# ##### #...# #...# #...#", B: "####. #...# #...# ####. #...# #...# ####.",
  C: ".###. #...# #.... #.... #.... #...# .###.", D: "####. #...# #...# #...# #...# #...# ####.",
  E: "##### #.... #.... ####. #.... #.... #####", F: "##### #.... #.... ####. #.... #.... #....",
  G: ".###. #...# #.... #.### #...# #...# .####", H: "#...# #...# #...# ##### #...# #...# #...#",
  I: ".###. ..#.. ..#.. ..#.. ..#.. ..#.. .###.", J: "..### ...#. ...#. ...#. ...#. #..#. .##..",
  K: "#...# #..#. #.#.. ##... #.#.. #..#. #...#", L: "#.... #.... #.... #.... #.... #.... #####",
  M: "#...# ##.## #.#.# #.#.# #...# #...# #...#", N: "#...# #...# ##..# #.#.# #..## #...# #...#",
  O: ".###. #...# #...# #...# #...# #...# .###.", P: "####. #...# #...# ####. #.... #.... #....",
  Q: ".###. #...# #...# #...# #.#.# #..#. .##.#", R: "####. #...# #...# ####. #.#.. #..#. #...#",
  S: ".#### #.... #.... .###. ....# ....# ####.", T: "##### ..#.. ..#.. ..#.. ..#.. ..#.. ..#..",
  U: "#...# #...# #...# #...# #...# #...# .###.", V: "#...# #...# #...# #...# #...# .#.#. ..#..",
  W: "#...# #...# #...# #.#.# #.#.# #.#.# .#.#.", X: "#...# #...# .#.#. ..#.. .#.#. #...# #...#",
  Y: "#...# #...# .#.#. ..#.. ..#.. ..#.. ..#..", Z: "##### ....# ...#. ..#.. .#... #.... #####",
  "0": ".###. #...# #..## #.#.# ##..# #...# .###.", "1": "..#.. .##.. ..#.. ..#.. ..#.. ..#.. .###.",
  "2": ".###. #...# ....# ...#. ..#.. .#... #####", "3": "####. ....# ....# .###. ....# ....# ####.",
  "4": "...#. ..##. .#.#. #..#. ##### ...#. ...#.", "5": "##### #.... ####. ....# ....# #...# .###.",
  "6": ".###. #.... #.... ####. #...# #...# .###.", "7": "##### ....# ...#. ..#.. .#... .#... .#...",
  "8": ".###. #...# #...# .###. #...# #...# .###.", "9": ".###. #...# #...# .#### ....# ....# .###.",
  "+": "..... ..#.. ..#.. ##### ..#.. ..#.. .....", "-": "..... ..... ..... ##### ..... ..... .....",
  x: "..... ..... #...# .#.#. ..#.. .#.#. #...#", ".": ".. .. .. .. .. ## ##", ":": ". . # . . # .",
};
const GL: Record<string, string[]> = Object.fromEntries(Object.entries(RAW).map(([k, v]) => [k, v.split(" ")]));
const SPACE = 3;
const cache = new Map<string, { d: string; w: number }>();
/** the path of a string at origin (cap top = 0), cell size c; w = advance width in px */
const pix = (s: string, c: number) => {
  const key = s + "|" + c;
  const hit = cache.get(key);
  if (hit) return hit;
  let x = 0, d = "";
  const chars = [...s];
  chars.forEach((ch, i) => {
    const g = GL[ch] ?? GL[ch.toUpperCase()];
    if (!g) x += SPACE;
    else {
      const gw = g[0].length;
      g.forEach((row, ry) => {
        let cx = 0;
        while (cx < gw) {
          if (row[cx] === "#") {
            let e = cx;
            while (e < gw && row[e] === "#") e++;
            d += `M${((x + cx) * c).toFixed(1)} ${(ry * c).toFixed(1)}h${((e - cx) * c).toFixed(1)}v${c.toFixed(1)}h${(-(e - cx) * c).toFixed(1)}z`;
            cx = e;
          } else cx++;
        }
      });
      x += gw;
    }
    if (i < chars.length - 1) x += 1;
  });
  const r = { d, w: x * c };
  cache.set(key, r);
  return r;
};
const pixW = (s: string, c: number) => pix(s, c).w;

type Anchor = "start" | "middle" | "end";
/** pixel text, y = cap top. ol = black pixel outline width, sh = hard drop-shadow colour (offset 0.5 cell) */
const PT: React.FC<{ s: string; x: number; y: number; c: number; fill: string; a?: Anchor; ol?: number; sh?: string; op?: number; filter?: string }> =
  ({ s, x, y, c, fill, a = "start", ol, sh, op = 1, filter }) => {
    if (op <= 0.001) return null;
    const { d, w } = pix(s, c);
    const x0 = a === "middle" ? x - w / 2 : a === "end" ? x - w : x;
    const o = ol ?? Math.max(2, c * 0.55);
    return (
      <g transform={`translate(${x0.toFixed(1)} ${y.toFixed(1)})`} opacity={op} filter={filter}>
        {sh && <path d={d} transform={`translate(${(c * 0.5).toFixed(1)} ${(c * 0.5).toFixed(1)})`} fill={sh} stroke={sh} strokeWidth={o} strokeLinejoin="miter" />}
        <path d={d} fill={fill} stroke="#000" strokeWidth={o} strokeLinejoin="miter" paintOrder="stroke" />
      </g>
    );
  };
const scaleAt = (x: number, y: number, s: number) => `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${s.toFixed(4)}) translate(${(-x).toFixed(1)} ${(-y).toFixed(1)})`;

// ---------------------------------------------------------------- defs
const CNT_C = 8, CNT_SC = 4; // counter: number cell 8 (56 px caps), label cell 4 (28 px)
/** the strip between the rooms at the ROOMS camera: P1's floor line (lane-local FLOOR_Y + LANE_DY) .. P2's room top */
const P2_ROOM_TOP_W = FLOOR_Y - 450; // ASSUMPTION (world.tsx unknown at write time): the P2 room's ceiling line, world y
const CNT_T = 200; // any frame in the ROOMS shot
const STRIP0 = w2s(CNT_T, 0, FLOOR_Y + LANE_DY)[1], STRIP1 = w2s(CNT_T, 0, P2_ROOM_TOP_W)[1];
const CNT_CY = clamp((STRIP0 + STRIP1) / 2 + 4, STRIP0 + 7 * CNT_C / 2 + 4, 1600);
const CNT_TOP = CNT_CY - 3.5 * CNT_C;
const CNT_LBL = "TRYOUT IN", CNT_DAYS = "DAYS";
const DIG_ADV = 6 * CNT_C;
const CNT_GAP = 3 * CNT_C; // digits -> DAYS
const CNT_TOTAL = pixW(CNT_LBL, CNT_SC) + 4 * CNT_C + 2 * DIG_ADV - CNT_C + CNT_GAP + pixW(CNT_DAYS, CNT_C);
const CNT_X0 = 540 - CNT_TOTAL / 2;
const CNT_DX = CNT_X0 + pixW(CNT_LBL, CNT_SC) + 4 * CNT_C; // first digit x

export const HudDefs: React.FC = () => (
  <defs>
    <filter id="av-h-red" x="-15%" y="-60%" width="130%" height="220%">
      <feGaussianBlur in="SourceGraphic" stdDeviation={10} result="g" />
      <feColorMatrix in="g" type="matrix" values="1 0 0 0 0  0 0.15 0 0 0  0 0 0.2 0 0  0 0 0 0.7 0" result="g2" />
      <feMerge><feMergeNode in="g2" /><feMergeNode in="SourceGraphic" /></feMerge>
    </filter>
    <filter id="av-h-gold" x="-20%" y="-60%" width="140%" height="220%">
      <feGaussianBlur in="SourceGraphic" stdDeviation={8} result="g" />
      <feColorMatrix in="g" type="matrix" values="1 0 0 0 0.05  0 0.8 0 0 0  0 0 0.1 0 0  0 0 0 0.65 0" result="g2" />
      <feMerge><feMergeNode in="g2" /><feMergeNode in="SourceGraphic" /></feMerge>
    </filter>
    <filter id="av-h-soft" x="-10%" y="-30%" width="120%" height="160%">
      <feDropShadow dx={0} dy={3} stdDeviation={4} floodColor="#000" floodOpacity={0.85} />
    </filter>
    <clipPath id="av-h-cnt-clip"><rect x={CNT_DX - 6} y={CNT_TOP - 3} width={2 * DIG_ADV + 6} height={7 * CNT_C + 6} /></clipPath>
  </defs>
);

// ---------------------------------------------------------------- heads on screen
type HS = { x: number; y: number; r: number };
const toS = (t: number, h: { x: number; y: number; r: number } | null, dy = 0): HS | null => {
  if (!h) return null;
  const [x, y] = w2s(t, h.x, h.y + dy);
  return { x, y, r: h.r * cam(t).k };
};
const headS = (who: "p1" | "p2" | "boss", t: number): HS | null => {
  const st = stageAt(t);
  if (st === "rooms") return who === "p1" ? toS(t, headP1(t), LANE_DY) : who === "p2" ? toS(t, headP2(t)) : null;
  if (st === "court") { const c = courtHeads(t); return toS(t, c[who]); }
  return null;
};

// ---------------------------------------------------------------- GAME OVER
const GO_C = Math.round(WORDS.GAME_OVER_POS.size / 7); // 17 -> 119 px caps
const GO_W = pixW("GAME OVER", GO_C);
const GO_RECT = { x0: WORDS.GAME_OVER_POS.x - GO_W / 2 - 10, x1: WORDS.GAME_OVER_POS.x + GO_W / 2 + 10, y0: WORDS.GAME_OVER_POS.y - 3.5 * GO_C - 10, y1: WORDS.GAME_OVER_POS.y + 3.5 * GO_C + 14 };
/** [opacity, scale] of GAME OVER; steady state (1, 1) is identical in every window */
const goState = (k: number): [number, number] => {
  for (const [a, b] of WORDS.GAME_OVER) {
    if (k < a || k >= b) continue;
    if (a === 0) return [1 - clamp((k - (b - 4)) / 4), 1]; // frame 0: already steady (the loop arrives with it)
    const q = k - a, inE = ease.out(clamp(q / 4));
    const out = b >= FILM ? 1 : 1 - clamp((k - (b - 4)) / 4);
    return [Math.min(clamp((q + 1) / 2), out), 1 + 0.25 * (1 - inE)];
  }
  return [0, 1];
};
const GameOver: React.FC<{ k: number }> = ({ k }) => {
  const [op, s] = goState(k);
  if (op <= 0.001) return null;
  const { x, y } = WORDS.GAME_OVER_POS;
  return (
    <g transform={scaleAt(x, y, s)} opacity={op}>
      <PT s="GAME OVER" x={x} y={y - 3.5 * GO_C} c={GO_C} fill={RED} a="middle" ol={GO_C * 0.6} sh="#4a0006" filter="url(#av-h-red)" />
    </g>
  );
};

// ---------------------------------------------------------------- plates
const PL_W = 250, PL_H = 75, PL_PAD = 9, PL_NC = 3, PL_LC = 4;
const BOSS_C = 3, BOSS_TXT = "BOSS: TRYOUT", BOSS_W = pixW(BOSS_TXT, BOSS_C) + 2 * PL_PAD, BOSS_H = PL_PAD + 21 + 8 + 10 + PL_PAD;
const plateOp = (who: "p1" | "p2" | "boss", t: number) => {
  if (who === "boss") return t >= 331 && t < 462 ? Math.min(clamp((t - 340) / 6), clamp((462 - t) / 4)) * (1 - goState(t)[0]) : 0;
  if (t < 31) return who === "p2" ? 1 - clamp((t - 26) / 4) : 0;
  const [a, b] = WORDS.HUD_ON;
  if (t < a || t >= b) return 0;
  if (t < 331) return Math.min(clamp((t - a) / 6), clamp((331 - t) / 5));
  const base = Math.min(clamp((t - 340) / 6), clamp((b - t) / 3));
  // integrator: get the plates off the action on the court (the block, the fall, P1's drive past P2, the shot)
  const hide = who === "p2" ? 1 - Math.min(clamp((368 - t) / 4) + clamp((t - 432) / 6), 1) : 1 - Math.min(clamp((446 - t) / 4) + clamp((t - 470) / 4), 1);
  return base * (1 - hide);
};
type Box = { who: "p1" | "p2" | "boss"; h: HS; x0: number; y0: number; w: number; hh: number; op: number; tick: boolean };
const overlap = (a: { x0: number; y0: number; w: number; hh: number }, b: { x0: number; y0: number; x1: number; y1: number }) =>
  a.x0 < b.x1 && a.x0 + a.w > b.x0 && a.y0 < b.y1 && a.y0 + a.hh > b.y0;
const layoutPlates = (k: number): Box[] => {
  const out: Box[] = [];
  const goOn = goState(k)[0] > 0;
  for (const who of ["p1", "p2", "boss"] as const) {
    const op = plateOp(who, k);
    if (op <= 0.001) continue;
    const h = headS(who, k);
    if (!h) continue;
    const w = who === "boss" ? BOSS_W : PL_W, hh = who === "boss" ? BOSS_H : PL_H;
    let cx = h.x, y0 = h.y - h.r - 16 - hh, tick = true;
    const side = h.x > 540 ? -1 : 1;
    if (y0 < 282) { // P1 near the top: hold at 282, move beside the head if it would cover it
      y0 = 282;
      if (y0 + hh > h.y - h.r - 6) { cx = h.x + side * (h.r + 14 + w / 2); tick = false; }
    }
    cx = clamp(cx, SAFE.x0 + w / 2, SAFE.x1 - w / 2);
    const b: Box = { who, h, x0: cx - w / 2, y0: clamp(y0, 282, SAFE.y1 - hh), w, hh, op, tick };
    if (goOn && overlap(b, GO_RECT)) { // never under GAME OVER: beside the head on the screen-edge side, below GAME OVER
      const es = h.x < 540 ? -1 : 1;
      b.x0 = es < 0 ? h.x - h.r - 12 - w : h.x + h.r + 12;
      b.y0 = Math.max(GO_RECT.y1 + 8, h.y - hh / 2);
      if (b.x0 < SAFE.x0 || b.x0 + w > SAFE.x1) { b.x0 = clamp(b.x0, SAFE.x0, SAFE.x1 - w); b.y0 = Math.max(b.y0, h.y + h.r + 12); }
      b.y0 = Math.min(b.y0, SAFE.y1 - hh);
      b.tick = false;
    }
    out.push(b);
  }
  // push overlapping plates apart sideways (the court: P1 and P2 spawn 140 px apart)
  for (let it = 0; it < 4; it++) for (let i = 0; i < out.length; i++) for (let j = i + 1; j < out.length; j++) {
    const a = out[i], b = out[j];
    const ox = Math.min(a.x0 + a.w, b.x0 + b.w) - Math.max(a.x0, b.x0) + 12;
    const oy = Math.min(a.y0 + a.hh, b.y0 + b.hh) - Math.max(a.y0, b.y0) + 6;
    if (ox <= 0 || oy <= 0) continue;
    const L = a.x0 + a.w / 2 <= b.x0 + b.w / 2 ? a : b, R = L === a ? b : a;
    L.x0 -= ox / 2; R.x0 += ox / 2;
    for (const q of [L, R]) { q.x0 = clamp(q.x0, SAFE.x0, SAFE.x1 - q.w); q.tick = q.tick && Math.abs(q.x0 + q.w / 2 - q.h.x) < q.w / 2 - 10; }
    if (L.x0 + L.w + 12 > R.x0) { // stuck against an edge: stack the boss (or the later one) above
      const top = a.who === "boss" ? a : b, low = top === a ? b : a;
      top.y0 = Math.max(282, low.y0 - top.hh - 10);
    }
  }
  return out;
};
const notch = (x: number, y: number, w: number, h: number, n: number) =>
  `M${x + n} ${y}H${x + w - n}V${y + n}H${x + w}V${y + h - n}H${x + w - n}V${y + h}H${x + n}V${y + h - n}H${x}V${y + n}H${x + n}Z`;
const Bar: React.FC<{ x: number; y: number; w: number; h: number; v: number; col: string; blink?: number }> = ({ x, y, w, h, v, col, blink = 1 }) => {
  const segs = [];
  for (let sx = x + 11; sx < x + w - 2; sx += 11) segs.push(<rect key={sx} x={sx} y={y} width={2} height={h} fill={DARK} opacity={0.75} />);
  return (
    <g>
      <rect x={x - 2} y={y - 2} width={w + 4} height={h + 4} fill="#000" />
      <rect x={x} y={y} width={w} height={h} fill="#24262c" />
      <rect x={x} y={y} width={Math.max(0, w * clamp(v))} height={h} fill={col} opacity={blink} />
      <rect x={x} y={y} width={Math.max(0, w * clamp(v))} height={Math.max(2, h * 0.28)} fill="#fff" opacity={0.28 * blink} />
      {segs}
    </g>
  );
};
const lvPop = (k: number) => { for (const f of LEVEL_UPS) { const q = k - f; if (q >= 0 && q < 20) return q; } return -1; };
const Plate: React.FC<{ b: Box; k: number }> = ({ b, k }) => {
  const { x0, y0, w, hh, who, op } = b;
  const tick = b.tick ? <path d={`M${(b.h.x - 9).toFixed(1)} ${y0 + hh}h18l-9 9z`} fill={who === "p1" ? WHITE : GREY} opacity={0.85} /> : null;
  if (who === "boss") {
    const hp = k < P1_SWISH - 10 ? 1 : 1 - ease.out(clamp((k - (P1_SWISH - 10)) / 10));
    return (
      <g opacity={op} filter="url(#av-h-soft)">
        <path d={notch(x0, y0, w, hh, 4)} fill={DARK} fillOpacity={0.82} stroke={GREY} strokeWidth={3} />
        <PT s={BOSS_TXT} x={x0 + PL_PAD} y={y0 + PL_PAD} c={BOSS_C} fill="#b9bdc5" ol={2} />
        <Bar x={x0 + PL_PAD} y={y0 + PL_PAD + 29} w={w - 2 * PL_PAD} h={10} v={hp} col={HP_RED} />
        {tick}
      </g>
    );
  }
  const p1 = who === "p1";
  const tb = k < 31 ? F_HIT + 8 : k; // the frozen open shows the values of the block (P2: HP empty)
  const lv = keyAt(p1 ? P1_LVL : P2_LVL, tb);
  const xp = barAt(p1 ? P1_XP : P2_XP, tb), hp = barAt(p1 ? P1_HP : P2_HP, tb);
  const nameCol = p1 ? WHITE : "#a3a8b0";
  const q = p1 ? lvPop(k) : -1;
  const lvLift = q >= 0 ? -7 * Math.sin(Math.PI * clamp(q / 8)) : 0;
  const lvCol = q >= 0 && q < 16 ? GOLD : nameCol;
  const lx = x0 + PL_PAD, ly = y0 + PL_PAD + 21 + 8;
  const bx = x0 + PL_PAD + 27 * PL_LC + 12, bw = x0 + w - PL_PAD - bx;
  const hpBlink = hp < 0.4 && hp > 0.01 ? (Math.floor(k / 4) % 2 === 0 ? 1 : 0.45) : 1;
  return (
    <g opacity={op} filter="url(#av-h-soft)">
      <path d={notch(x0, y0, w, hh, 4)} fill={DARK} fillOpacity={0.8} stroke={p1 ? WHITE : GREY} strokeOpacity={p1 ? 0.85 : 0.75} strokeWidth={3} />
      <PT s={p1 ? "PLAYER 1" : "PLAYER 2"} x={lx} y={y0 + PL_PAD} c={PL_NC} fill={nameCol} ol={2} />
      <g transform={`translate(0 ${lvLift.toFixed(1)})`}><PT s={`LV ${lv}`} x={lx} y={ly} c={PL_LC} fill={lvCol} ol={2.5} /></g>
      <Bar x={bx} y={ly + 1} w={bw} h={11} v={xp} col={GOLD} />
      <Bar x={bx} y={ly + 17} w={bw} h={11} v={hp} col={HP_RED} blink={hpBlink} />
      {tick}
    </g>
  );
};

// ---------------------------------------------------------------- pops
const POP_C = 5, POP_LEN = 22;
const POP_COL = { gold: GOLD, grey: "#a3a8b0", red: HP_RED } as const;
const popHead = (who: string, t: number): HS | null =>
  who === "p1" ? headS("p1", t) : who === "p2" ? headS("p2", t) : who === "court1" ? (stageAt(t) === "court" ? toS(t, courtHeads(t).p1) : null)
    : who === "court2" ? (stageAt(t) === "court" ? toS(t, courtHeads(t).p2) : null) : null;
const Pops: React.FC<{ k: number }> = ({ k }) => (
  <g>
    {POPS.map(([f, who, txt, col], i) => {
      const q = k - f;
      if (q < 0 || q >= POP_LEN) return null;
      const h = popHead(who, k) ?? popHead(who, f);
      if (!h) return null;
      const w = pixW(txt, POP_C), side = h.x > 540 ? -1 : 1;
      const rise = 60 * ease.out(q / POP_LEN);
      let x0 = side > 0 ? h.x + h.r + 16 : h.x - h.r - 16 - w;
      x0 = clamp(x0, SAFE.x0, SAFE.x1 - w);
      const y = clamp(h.y + 50 - 7 * POP_C - rise, SAFE.y0 + 2, SAFE.y1 - 7 * POP_C);
      const s = q < 3 ? 0.6 + 0.55 * (q / 3) : q < 6 ? 1.15 - 0.15 * ((q - 3) / 3) : 1;
      const op = q < 14 ? 1 : 1 - (q - 14) / (POP_LEN - 14);
      return (
        <g key={i} transform={scaleAt(x0 + w / 2, y + 3.5 * POP_C, s)}>
          <PT s={txt} x={x0} y={y} c={POP_C} fill={POP_COL[col]} op={op} ol={3} filter={col === "gold" ? "url(#av-h-gold)" : undefined} />
        </g>
      );
    })}
  </g>
);

// ---------------------------------------------------------------- LEVEL UP
const LU_C = 6, LU_LEN = 26;
const LevelUp: React.FC<{ k: number; boxes: Box[] }> = ({ k, boxes }) => {
  const f = LEVEL_UPS.find((a) => k >= a && k < a + LU_LEN);
  if (f === undefined) return null;
  const q = k - f, h = headS("p1", k);
  const st = stageAt(k);
  if (!h || st !== stageAt(f)) return null; // a level-up never carries across a cut
  const floorS = st === "rooms" ? w2s(k, 0, FLOOR_Y + LANE_DY)[1] : w2s(k, 0, FLOOR_Y)[1];
  const capH = 7 * LU_C, w = pixW("LEVEL UP", LU_C);
  let cy = h.y + h.r + 80;
  if (cy + capH / 2 > floorS - 8) { // no room under his head (push-ups, sitting): above the plate instead
    const pb = boxes.find((b) => b.who === "p1");
    cy = (pb ? pb.y0 : h.y - h.r - 20) - 14 - capH / 2;
  }
  cy = clamp(cy, SAFE.y0 + capH / 2 + 4, SAFE.y1 - capH / 2) - 18 * ease.out(q / LU_LEN);
  const cx = clamp(h.x, SAFE.x0 + w / 2 + 4, SAFE.x1 - w / 2 - 4);
  const s = q < 4 ? 0.5 + 0.7 * (q / 4) : q < 8 ? 1.2 - 0.2 * ((q - 4) / 4) : 1;
  const op = q < 18 ? 1 : 1 - (q - 18) / (LU_LEN - 18);
  const fill = q < 8 && q % 2 === 1 ? WHITE : GOLD;
  const ring = ease.out(clamp(q / 16)), rs = 30 + 190 * ring;
  const sparks = Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * Math.PI * 2 + f, d = 30 + 170 * ease.out(clamp(q / 18)), sz = 10 - 6 * clamp(q / 18);
    return <rect key={i} x={h.x + Math.cos(a) * d - sz / 2} y={h.y + Math.sin(a) * d - sz / 2} width={sz} height={sz} fill={GOLD} opacity={1 - clamp(q / 18)} />;
  });
  return (
    <g>
      <rect x={h.x - rs} y={h.y - rs} width={2 * rs} height={2 * rs} fill="none" stroke={GOLD} strokeWidth={8} strokeDasharray="8 8"
        opacity={(1 - ring) * 0.9} transform={`rotate(45 ${h.x.toFixed(1)} ${h.y.toFixed(1)})`} />
      {sparks}
      <g transform={scaleAt(cx, cy, s)}>
        <PT s="LEVEL UP" x={cx} y={cy - capH / 2} c={LU_C} fill={fill} a="middle" ol={3.5} sh="#5a3c00" op={op} filter="url(#av-h-gold)" />
      </g>
    </g>
  );
};

// ---------------------------------------------------------------- COUNTER (odometer)
const dayV = (k: number) => {
  if (k < T.REWIND[0]) return 0;
  if (k < T.REWIND[1]) return 30 * ease.inOut((k - T.REWIND[0]) / (T.REWIND[1] - T.REWIND[0]));
  let i = 0;
  for (let j = 0; j < DAY_KEYS.length; j++) if (k >= DAY_KEYS[j][0]) i = j;
  const [f, v] = DAY_KEYS[i], prev = f === T.REWIND[1] ? v : i > 0 ? DAY_KEYS[i - 1][1] : v;
  return prev + (v - prev) * ease.out(clamp((k - f) / 8));
};
const wheel = (v: number, d: number) => {
  if (d === 0) return ((v % 10) + 10) % 10;
  const p = Math.pow(10, d);
  return (Math.floor(v / p) % 10) + clamp(((v % p) / p) * 10 - 9);
};
const Digit: React.FC<{ pos: number; x: number; col: string }> = ({ pos, x, col }) => {
  const a = Math.floor(pos), f = pos - a, h = 9 * CNT_C;
  return (
    <g>
      {[0, 1].map((j) => {
        const n = (((a + j) % 10) + 10) % 10, dy = (j - f) * h;
        if (Math.abs(dy) >= h) return null;
        return <PT key={j} s={String(n)} x={x} y={CNT_TOP + dy} c={CNT_C} fill={col} ol={4} op={1 - (Math.abs(dy) / h) * 0.7} />;
      })}
    </g>
  );
};
const Counter: React.FC<{ k: number }> = ({ k }) => {
  const [a, b] = WORDS.COUNTER;
  if (k < a || k >= b) return null;
  const op = Math.min(clamp((k - a + 1) / 3), clamp((b - k) / 5));
  const v = dayV(k) + 1e-6;
  const zero = k >= T.SPAWN[0];
  const col = zero ? (Math.floor(k / 3) % 2 === 0 ? RED : WHITE) : WHITE;
  let bump = 0; // a small bump when a new day lands
  for (const [f] of DAY_KEYS) { const q = k - f - 8; if (f > T.REWIND[1] && q >= 0 && q < 6) bump = 0.08 * (1 - q / 6); }
  const spinning = k < T.REWIND[1];
  return (
    <g opacity={op} transform={scaleAt(540, CNT_CY, 1 + bump)}>
      <rect x={CNT_X0 - 22} y={CNT_TOP - 10} width={CNT_TOTAL + 44} height={7 * CNT_C + 20} fill={DARK} opacity={0.72} />
      <PT s={CNT_LBL} x={CNT_X0} y={CNT_TOP + 7 * CNT_C - 7 * CNT_SC} c={CNT_SC} fill="#c9c6bf" ol={2.5} />
      <g clipPath="url(#av-h-cnt-clip)">
        <Digit pos={wheel(v, 1)} x={CNT_DX} col={spinning ? GOLD : col} />
        <Digit pos={wheel(v, 0)} x={CNT_DX + DIG_ADV} col={spinning ? GOLD : col} />
      </g>
      <PT s={CNT_DAYS} x={CNT_DX + 2 * DIG_ADV - CNT_C + CNT_GAP} y={CNT_TOP} c={CNT_C} fill={col} ol={4} />
    </g>
  );
};

// ---------------------------------------------------------------- NOT YET. (the coach)
const NY_C = 6, NY_TXT = "NOT YET.";
const NotYet: React.FC<{ k: number; t: number }> = ({ k, t }) => {
  const [a, b] = WORDS.NOT_YET;
  if (k < a || k >= b) return null;
  const [hx, hy] = w2s(t, COACH.x, FLOOR_Y - 235 + LANE_DY); // ASSUMPTION: the coach's head, lane-local estimate
  const tw = pixW(NY_TXT, NY_C), pad = 20, bw = tw + 2 * pad, bh = 7 * NY_C + 2 * pad;
  const x1 = Math.min(SAFE.x1 - 6, hx - 46), x0 = x1 - bw;
  const y1 = Math.max(SAFE.y0 + bh + 4, hy - 56), y0 = y1 - bh;
  const q = k - a, s = q < 3 ? 0.4 + 0.6 * ease.out(q / 3) : q < 6 ? 1.08 - 0.08 * ((q - 3) / 3) : 1;
  const op = Math.min(1, clamp((b - k) / 4));
  const tail = `M${x1 - 46} ${y1}h22v10h10v10h10v10h-10v-10h-10v-10h-22z`; // a stepped pixel tail toward the coach
  return (
    <g opacity={op} transform={scaleAt(x1 - 20, y1, s)} filter="url(#av-h-soft)">
      <path d={notch(x0, y0, bw, bh, 8)} fill={WHITE} stroke="#000" strokeWidth={4} />
      <path d={tail} fill={WHITE} stroke="#000" strokeWidth={3} />
      <rect x={x1 - 44} y={y1 - 4} width={20} height={6} fill={WHITE} />
      <PT s={NY_TXT} x={x0 + pad} y={y0 + pad} c={NY_C} fill="#111" ol={0.01} />
    </g>
  );
};

// ---------------------------------------------------------------- COMBO xN
const Combo: React.FC<{ k: number }> = ({ k }) => {
  const [a, b] = WORDS.COMBO;
  if (k < a || k >= b) return null;
  const n = COMBO_SWISH.filter((f) => k >= f).length;
  if (n < 1) return null;
  const q = k - COMBO_SWISH[n - 1];
  const s = q < 2 ? 1.35 : q < 7 ? 1.35 - 0.35 * ease.out((q - 2) / 5) : 1;
  const h = headS("p1", k);
  const cx = (h ? h.x : 700) > 540 ? 250 : 830;
  const op = Math.min(clamp((k - a + 1) / 2), clamp((b - k) / 4));
  const top = 440, numTop = top + 7 * 5 + 14;
  return (
    <g opacity={op}>
      <PT s="COMBO" x={cx} y={top} c={5} fill={WHITE} a="middle" ol={3} />
      <g transform={scaleAt(cx, numTop + 35, s)}>
        <PT s={`x${n}`} x={cx} y={numTop} c={10} fill={GOLD} a="middle" ol={4.5} sh="#5a3c00" filter="url(#av-h-gold)" />
      </g>
    </g>
  );
};

// ---------------------------------------------------------------- BOSS FIGHT / BOSS DEFEATED
const BF_C = 11;
const BossFight: React.FC<{ k: number }> = ({ k }) => {
  const [a, b] = WORDS.BOSS_FIGHT;
  if (k < a || k >= b) return null;
  const cy = 540, bandH = 7 * BF_C + 54;
  const inW = ease.out(clamp((k - a + 1) / 5)), outW = ease.in(clamp((k - (b - 5)) / 5));
  const bx0 = -20 + 1120 * outW, bx1 = -20 + 1120 * inW;
  const tq = k - (a + 3), s = tq < 0 ? 0 : tq < 4 ? 1.5 - 0.5 * ease.out(tq / 4) : 1;
  const blink = tq >= 6 && tq < 12 && Math.floor(tq / 2) % 2 === 1 ? 0.35 : 1;
  const tOp = tq < 0 ? 0 : Math.min(1, 1 - clamp((k - (b - 4)) / 4));
  return (
    <g>
      <rect x={bx0} y={cy - bandH / 2} width={Math.max(0, bx1 - bx0)} height={bandH} fill={RED} opacity={0.92} />
      <rect x={bx0} y={cy - bandH / 2 - 14} width={Math.max(0, bx1 - bx0)} height={6} fill={WHITE} />
      <rect x={bx0} y={cy + bandH / 2 + 8} width={Math.max(0, bx1 - bx0)} height={6} fill={WHITE} />
      {s > 0 && (
        <g transform={scaleAt(540, cy, s)}>
          <PT s="BOSS FIGHT" x={540} y={cy - 3.5 * BF_C} c={BF_C} fill={WHITE} a="middle" ol={5} sh="#3a0005" op={tOp * blink} />
        </g>
      )}
    </g>
  );
};
const BD_C = 12;
const BossDefeated: React.FC<{ k: number }> = ({ k }) => {
  const [a, b] = WORDS.BOSS_DEFEATED;
  if (k < a || k >= b) return null;
  const q = k - a, op = 1 - clamp((k - (b - 6)) / 6);
  const s = q < 4 ? 1.6 - 0.7 * ease.out(q / 4) : q < 8 ? 0.9 + 0.1 * ((q - 4) / 4) : 1;
  const y1 = 300, y2 = y1 + 7 * BD_C + 26, cy = (y1 + y2 + 7 * BD_C) / 2;
  const rays = Array.from({ length: 14 }, (_, i) => {
    const an = (i / 14) * Math.PI * 2, r0 = 200 + 120 * ease.out(clamp(q / 14)), r1 = r0 + 60;
    return <line key={i} x1={540 + Math.cos(an) * r0} y1={cy + Math.sin(an) * r0 * 0.55} x2={540 + Math.cos(an) * r1} y2={cy + Math.sin(an) * r1 * 0.55}
      stroke={GOLD} strokeWidth={10} opacity={(1 - clamp(q / 18)) * 0.9} />;
  });
  return (
    <g opacity={op}>
      {rays}
      <g transform={scaleAt(540, cy, s)} filter="url(#av-h-gold)">
        <PT s="BOSS" x={540} y={y1} c={BD_C} fill={GOLD} a="middle" ol={5} sh="#5a3c00" />
        <PT s="DEFEATED" x={540} y={y2} c={BD_C} fill={GOLD} a="middle" ol={5} sh="#5a3c00" />
      </g>
    </g>
  );
};

// ---------------------------------------------------------------- the LINE
const LN_C = 8, LN_LINES = ["HIS AVATAR WAS", "LEVEL 99."];
const Line: React.FC<{ k: number }> = ({ k }) => {
  const L = WORDS.LINE;
  if (k < L.in || k >= L.out) return null;
  const outP = clamp((L.out - k) / 6);
  return (
    <g>
      {LN_LINES.map((s, i) => {
        const e = ease.out(clamp((k - L.in - i * 8 + 1) / 10));
        const y = 330 + i * (7 * LN_C + 26) + (1 - e) * 20;
        return <PT key={i} s={s} x={540} y={y} c={LN_C} fill={WHITE} a="middle" ol={4} sh="#000" op={Math.min(e, outP)} />;
      })}
    </g>
  );
};

export const Hud: React.FC<{ t: number }> = ({ t }) => {
  const k = wrap(t);
  const boxes = layoutPlates(k);
  return (
    <g>
      <Counter k={k} />
      {boxes.map((b) => <Plate key={b.who} b={b} k={k} />)}
      <NotYet k={k} t={k} />
      <Combo k={k} />
      <Pops k={k} />
      <LevelUp k={k} boxes={boxes} />
      <BossFight k={k} />
      <BossDefeated k={k} />
      <GameOver k={k} />
      <Line k={k} />
    </g>
  );
};
