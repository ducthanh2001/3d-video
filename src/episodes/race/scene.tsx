// "WHO REACHES THE TOP?" — the single continuous scene (810 frames = 27 s, 30 fps). Script: SCRIPT-weight-race.md (v1.1, approved).
// Four neon racers each push their own stone ball up ONE long 200 M slope (gentle 18 deg 0-90 M, medium 30 deg 90-180 M, steep wet
// 48 deg wall 180-200 M; 28 px per metre, ~2.7x the WEIGHT slope), each in its own depth lane: YOU (orange, front, biggest),
// TALENT (purple), MOTIVATION (blue), DISCIPLINE (gold). Live leaderboard top-right (ranks computed from the same ball positions
// that are drawn), the question on top, a glowing flag "THE TOP · 200 M" on the far end of the summit, START/50/100/150 M posts.
// Music FUNK UNIVERSO from 0:00 (intro 0-240, bass builds 240-525, near-silence 549-600, DROP 601). Push cycles sit on the
// 19.01-frame beat grid (half beats, third beats while the bass builds). Wide shots draw the racers up to 2.7x world scale
// ("boost") so they never shrink to specks. One bubble at a time (>= 34 f), tail to the speaker (off-screen: to the frame edge).
// ONE camera shake (601-617, mild). No faces, no black time cards.
// Files: tl.ts (slope profile, lanes, ball paths, ranking, weather, camera, boost), figs.tsx (figures, poses, contact solver,
// stepping feet, the four racers, the core lift), boulder.tsx (stone ball, shadow, wedge, shell break, gold core), world.tsx (sky,
// clouds, bolts, hill, posts, flag, summit mist, rain).
//
// TIMELINE (frames)
//   0-44     HOOK, close (z 1.08). The "GO!" horn has just gone. YOU lies flat on his front BELOW the start line, his ball rolling
//            back onto his raised hands and shoving him down the slope (0-24), then he holds it off himself, trembling. TALENT
//            stands right beside him, one hand back on his wedged ball, laughing and pointing. MOTIVATION and DISCIPLINE are
//            already out of frame. Board: MOTIVATION 14 M, DISCIPLINE 8 M, TALENT 1 M, YOU 0 M (4th).
//            TALENT "LAST PLACE. LOL." 0-36.
//   43-49    TALENT turns round (quick squash-turn), 58 kicks his wedge away, strolls his ball up with ONE hand.
//   44-102   CRANE: the camera sweeps up the slope to the glowing flag in the summit mist (62), pulls back to the WHOLE slope
//            (73-84, 2.4-2.8 s), then comes down to the group (102). MOTIVATION "LET'S GOOO!" 44-80.
//   88-133   YOU gets up (front -> knee -> push), pushes from 133 (half-beat cycles).
//   102-148  GROUP (z 0.38). TALENT yawns and overtakes DISCIPLINE at 109 (board swap): "TOO EASY." 84-119.
//            DISCIPLINE "ONE MORE STEP." 120-154.
//   148-176  ON MOTIVATION at 60 M: he sags, knees going. "I'M... DONE." 156-192. 174 he LETS GO (board: MOTIVATION red X).
//   176-197  WHIP PAN down with his loose ball: it bounces (lift-off ~189, lands 195, 201, 206) and comes forward into YOU's lane.
//   197-236  ON YOU: he ducks flat against his own ball; the loose ball SLAMS onto the top of his ball at 211.5 (chips fly), skims
//            over his back at 215 and lands below him at 224.5 (more bounces 231, 235), rolling off along the valley floor.
//            YOU pushes on from 228.
//   236-298  WHOLE SLOPE (8.9-9.9 s). Clouds roll in (236-330), wind. TALENT reaches 120 M, jams the wedge under his ball (268-280),
//            climbs on top and lies down to sleep (280-294). "I'LL WIN ANYWAY." 250-286. Z z z rises 296-372.
//   298-446  MID-WIDE on TALENT / DISCIPLINE / YOU. Rain from 330 (slanted), flickers 352 / 394, bolts 437 / 471. DISCIPLINE passes
//            the sleeping TALENT at 355 (board swap). TALENT wakes 372 "WAIT, WHAT?!" 372-408, jumps down (382-390), scrambles
//            (390-397, kicks the wedge out 391), SLIPS 397: flat on his front he is swept down the slope by his own ball, sliding
//            past YOU (board swap 415: YOU 2nd) "NOOO!" 410-446. The ball hops over him (428-450) and rolls to the valley floor
//            (510). Board: TALENT red X at 432. He slides to a stop, covers his head, then sits up (446-462).
//   446-549  THE WALL: framing YOU, DISCIPLINE and the summit overhead. DISCIPLINE stuck at 190 M (468), his ball slipping back:
//            "TOO HEAVY..." 460-496. NEAR STRIKE 500: a bolt hits the wet wall beside them (rock burst). Flicker 530.
//            Below, off-screen, TALENT mocks: "HE'S FINISHED." 505-541. YOU catches up to 186 M; both stuck (520-549).
//   549-600  SILENCE, close push-in on YOU. The ball slips back (551-566); he is crushed to ONE KNEE, trembling; heartbeat pulses.
//            Top text becomes "TALENT + MOTIVATION / + DISCIPLINE = ?". Three spirits leave the others (who turn flat grey) and
//            swirl into his chest: TALENT purple 549 -> 567, MOTIVATION blue 553 -> 580 (both rise in from below the frame),
//            DISCIPLINE gold 572 -> 592 (he is right beside YOU). Each word lights as its spirit enters. Silent flashes
//            556 / 575 / 591.
//   598-616  He springs up (598-601) and SHOVES: DROP 601 "= YOU" (gold), white-gold flash, the only shake, three colour ribbons
//            wound round him; the ball flies over the crest (passes 200 M at 604, board: YOU #1 200 M gold tick from 601); a
//            forked bolt hits it, the shell bursts (slow-mo 603-662) around a GOLD CORE. He charges up the last of the wall (602-616).
//   604-704  Storm breaks, gold shafts. Camera rises to the summit (634). YOU straightens (616-632), walks to the core (632-662),
//            squats (668-682), presses it overhead with ONE arm (698), "#1" tag pops. TALENT below, off-screen: "HOW?!" 640-676.
//   704-810  CRANE BACK to the whole slope at dawn (772): YOU with the gold core beside the flag; DISCIPLINE grey on the wall,
//            TALENT and MOTIVATION grey and small below, looking up. "DON'T PICK ONE." 706, "BE ALL THREE." 752 (keyword gold).
//
// Sound cues (frames)
//   Horn tail (the "GO!" horn has just gone): 0-14, fading.
//   YOU's ball rolling back onto him: stone grind 0-24 + body scrape (he is shoved down) 0-24, heavy stop thud 24. Strain creak
//     (low, trembling) 24-88. Getting-up scrape 88-133.
//   Push drives (one soft body thud each, ground scrape under it). YOU: 133, 143, 152, 162, 171, 181, 190 | 228, 238, 247, 257,
//     266, 276, 285, 295, 304, 314, 323 | every third beat 333-516 (333, 339, 345, 352, 358 ... 510, 516) | 523, 532, 542.
//     DISCIPLINE (quieter, panned back): every half beat from -6 (4, 13, 23, 32, 42 ...) to 333, every third beat 333-466,
//     strain creaks 466-600.
//   MOTIVATION: fast light footfalls + panting 0-150; wheeze 150-174; let-go gasp 174; he slumps down (thud) 186.
//   Loose ball: rolling rumble 174-189; bounces 195, 201, 206 (louder each); SLAM on YOU's ball 211.5 (stone crack + chips);
//     whoosh over his back 215; lands 224.5, bounces 231, 235; rumble fading along the valley 224-260.
//   TALENT: laugh loop 0-40 (big, mocking); turn swish 44; wedge kick clack 58; yawn 92-118; wedge jammed (stone clack) 274;
//     climb scuffle 280-294; snoring with the Z z z 296-370; wake gasp 372; jump-down thud 390; feet spinning in mud 390-397;
//     wedge kicked out clack 391; SLIP squelch 397; long mud slide 397-446 + his ball's rumble 397-510; ball whoosh over him 428,
//     slam 450; he covers his head 428-440. Mocking laugh under "HE'S FINISHED." 505-541.
//   Bubble pops: 0 (no pop, already open), 44, 84, 120, 156, 250, 372, 410, 460, 505, 640.
//   Board swaps (soft tick + up/down blip): 109 (TALENT up), 174 (MOTIVATION X, red buzz), 355 (DISCIPLINE up),
//     415 (YOU up), 432 (TALENT X, red buzz), 601 (YOU #1) + bright chime when the tick appears (604).
//   Weather: wind rises 240-320, gusts 330-549; darkening rumble 236-330; rain starts 330 (hiss builds to 362), heavy 362-600,
//     fades 612-668. Distant thunder: 352 (soft), 394, 437 (+ ~25 f roll), 471. NEAR STRIKE 500: crack + rock burst, LOUD.
//     Flicker 530 (soft roll).
//   Silence 549-600: near silence; heartbeat thumps 552, 562, 571, 581, 590, 596; ball slip scrape 551-566; knee hits the ground
//     ~566; merge swirls: TALENT spirit whoosh 549-567 (enter chime 567), MOTIVATION 553-580 (chime 580), DISCIPLINE 572-592
//     (chime 592); silent flashes 556 / 575 / 591 (no thunder).
//   598-601 spring up (grunt-less inhale whoosh). 601 DROP: shove + the strike (thunder crack) + shell explosion + 808 hit together;
//     "= YOU" stinger 601; charge footsteps 604-616; slow-mo debris tinkle 603-660; pieces land 650-700.
//   Gold core hum 606-810 (warm drone); core settles thud 638; footsteps 632-662; lift strain 668-698, lock-out "pop" 698
//     + "#1" tag pop 698. "HOW?!" 640. Crane-back swell 704-772. Text pops: "DON'T PICK ONE." 706, "BE ALL THREE." 752.
import React from "react";
import { V, clamp, ease, hash, lerp } from "../../kit/core";
import { BONE } from "../../kit/hero";
import {
  ANCHOR, DIS_D, DROP, FRONT_D, Lane, MOT_D, MOT_LET, NEAR_S, NEAR_STRIKE, RIDS, Rid, SL, TAL_D, TAL_SLIP, T_HIT, W, boost, camera, cycleAt,
  disRot, disS, finished, flashAt, gp, isOut, metres, motRot, motS, ranking, shake, sm, talRot, talS, theta, toScreen, youC, youR, youRot, youS,
} from "./tl";
import {
  COL, Fig, LIFT, OSt, SPIRITS, St, chestOf, disC, disR, disState, headOf, liftCore, mixHex, motBall, motState, talBall, talR, talState, talWedge,
  youChest, youFeet, youHead, youSlides, youState,
} from "./figs";
import { Boulder, BoulderDefs, ContactShadow, GoldCore, ShellBreak, Wedge, heartbeat } from "./boulder";
import { BackDetail, Bolt, Clouds, DistantBolts, Flag, FrontDetail, Ground, Haze, Posts, Rain, Shafts, Sky, Splashes, SummitMist, WindDebris } from "./world";

const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = '"Segoe UI", Arial, sans-serif';
const RED = "#ff3b30", GOLD = "#ffcf5a", INK = "#0b0b0d", WHITE = "#f6f1ea", GREEN = "#3ddc6e";
const NAME: Record<Rid, string> = { you: "YOU", tal: "TALENT", mot: "MOTIVATION", dis: "DISCIPLINE" };
const LABEL_COL: Record<Rid, string> = { you: "#ffb36a", tal: "#c9a6ff", mot: "#7fbcff", dis: GOLD };
const BOARD = { x: 688, y: 352, w: 366, head: 32, row: 50 };

// ---------------------------------------------------------------- bubbles (screen space, one at a time)
type Line = { a: number; b: number; who: Rid; s: string };
const LINES: Line[] = [
  { a: 0, b: 36, who: "tal", s: "LAST PLACE. [LOL.]" },
  { a: 44, b: 80, who: "mot", s: "LET'S [GOOO!]" },
  { a: 84, b: 119, who: "tal", s: "TOO [EASY.]" },
  { a: 120, b: 154, who: "dis", s: "ONE MORE [STEP.]" },
  { a: 156, b: 192, who: "mot", s: "I'M... [DONE.]" },
  { a: 250, b: 286, who: "tal", s: "I'LL WIN [ANYWAY.]" },
  { a: 372, b: 408, who: "tal", s: "WAIT, [WHAT?!]" },
  { a: 410, b: 446, who: "tal", s: "[NOOO!]" },
  { a: 460, b: 496, who: "dis", s: "TOO [HEAVY...]" },
  { a: 505, b: 541, who: "tal", s: "HE'S [FINISHED.]" },
  { a: 640, b: 676, who: "tal", s: "[HOW?!]" },
];
const capsW = (str: string, fs: number) => [...str].reduce((w, c) => w + fs * (c === " " ? 0.3 : "I.'!,".includes(c) ? 0.34 : c === "?" ? 0.6 : "WM".includes(c) ? 0.98 : 0.74), 0);
/** `top` = screen point just above the speaker's label (may be off-screen: the tail then points at the frame edge) */
const Bubble: React.FC<{ l: Line; t: number; top: V }> = ({ l, t, top }) => {
  const parts = l.s.split(/(\[[^\]]+\])/).filter(Boolean), plain = l.s.replace(/[[\]]/g, "");
  const fs = 42, w = capsW(plain, fs) + 54, h = 72;
  const op = (l.a === 0 ? 1 : sm(l.a, l.a + 3, t)) * (1 - sm(l.b - 6, l.b, t)), pop = l.a === 0 ? 1 : ease.back(clamp((t - l.a) / 8));
  const tip: V = [clamp(top[0], 40, 1040), clamp(top[1], 470, 1890)];
  let x0 = clamp(tip[0] - w * 0.5, 24, 1056 - w);
  const yc = tip[1] - 30 - h / 2;
  // keep clear of the leaderboard
  if (yc - h / 2 < BOARD.y + BOARD.head + 4 * BOARD.row + 12 && x0 + w > BOARD.x - 8) x0 = Math.max(24, BOARD.x - 8 - w);
  const ty = yc + h / 2 - 2, tx = clamp(tip[0], x0 + 30, x0 + w - 30);
  return (
    <g opacity={op} transform={`translate(${tip[0]} ${tip[1]}) scale(${pop.toFixed(3)}) translate(${-tip[0]} ${-tip[1]})`}>
      <path d={`M${tx - 15} ${ty - 4} L${tip[0]} ${tip[1]} L${tx + 15} ${ty - 4} Z`} fill="#ffffff" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <rect x={x0} y={yc - h / 2} width={w} height={h} rx={22} fill="#ffffff" stroke={INK} strokeWidth={3} />
      <path d={`M${tx - 13} ${ty - 3} L${tip[0]} ${tip[1]} L${tx + 13} ${ty - 3} Z`} fill="#ffffff" />
      <text x={x0 + w / 2} y={yc + 15} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={fs} letterSpacing={0.5}>
        {parts.map((q, i) => (q.startsWith("[") ? <tspan key={i} fill={RED}>{q.slice(1, -1)}</tspan> : <tspan key={i} fill={INK}>{q}</tspan>))}
      </text>
    </g>
  );
};

// ---------------------------------------------------------------- HUD: question -> equation -> end text
const SPIRIT_IN = { tal: SPIRITS[0].enter, mot: SPIRITS[1].enter, dis: SPIRITS[2].enter };
const Title: React.FC<{ t: number }> = ({ t }) => {
  const qA = 1 - sm(543, 551, t), eA = sm(549, 556, t) * (1 - sm(696, 704, t));
  const word = (id: "tal" | "mot" | "dis", txt: string) => {
    const lit = sm(SPIRIT_IN[id] - 1, SPIRIT_IN[id] + 3, t);
    return <tspan fill={lit > 0.5 ? COL[id] : "#6f6b66"} fontSize={lit > 0 && lit < 1 ? 64 * (1 + 0.18 * Math.sin(Math.PI * lit)) : 64}>{txt}</tspan>;
  };
  const youPop = t >= DROP ? ease.back(clamp((t - DROP) / 10)) : 0;
  const stroke = { stroke: "#000", strokeWidth: 7, paintOrder: "stroke" as const };
  return (
    <g>
      {qA > 0 && (
        <g opacity={qA}>
          <text x={540} y={214} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={96} letterSpacing={3} fill={WHITE} {...stroke}>WHO REACHES</text>
          <text x={540} y={316} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={96} letterSpacing={3} {...stroke}>
            <tspan fill={WHITE}>THE </tspan><tspan fill={GOLD}>TOP?</tspan>
          </text>
        </g>
      )}
      {eA > 0 && (
        <g opacity={eA}>
          <text x={540} y={212} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={64} letterSpacing={2} {...stroke}>
            {word("tal", "TALENT")}<tspan fill={WHITE}> + </tspan>{word("mot", "MOTIVATION")}
          </text>
          <text x={t >= DROP ? 470 : 540} y={300} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={64} letterSpacing={2} {...stroke}>
            <tspan fill={WHITE}>+ </tspan>{word("dis", "DISCIPLINE")}<tspan fill={WHITE}>{t < DROP ? " = ?" : " ="}</tspan>
          </text>
          {t >= DROP && (
            <g transform={`translate(890 302) scale(${youPop.toFixed(3)})`}>
              <text x={0} y={0} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={104} fill={GOLD} filter="url(#rc-b16)" opacity={0.9}>YOU</text>
              <text x={0} y={0} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={104} fill="#fff4d6" stroke="#3a1a00" strokeWidth={5} paintOrder="stroke">YOU</text>
            </g>
          )}
        </g>
      )}
      {t >= 704 && (
        <g>
          {[{ a: 706, y: 214, el: <><tspan fill={WHITE}>DON'T PICK </tspan><tspan fill={WHITE}>ONE.</tspan></> }, { a: 752, y: 318, el: <><tspan fill={WHITE}>BE </tspan><tspan fill={GOLD}>ALL THREE.</tspan></> }].map((q, i) => {
            if (t < q.a) return null;
            const pp = ease.back(clamp((t - q.a) / 10));
            return (
              <g key={i} transform={`translate(540 ${q.y}) scale(${pp.toFixed(3)}) translate(-540 ${-q.y})`}>
                <text x={540} y={q.y} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={90} letterSpacing={2} {...stroke}>{q.el}</text>
              </g>
            );
          })}
        </g>
      )}
    </g>
  );
};

// ---------------------------------------------------------------- the live leaderboard
const rankAt = (t: number) => ranking(Math.max(0, Math.floor(t)));
/** last rank change of a racer within the past 26 frames */
const lastSwap = (id: Rid, t: number) => {
  const f = Math.floor(t);
  for (let q = f; q > f - 26 && q > 0; q--) {
    const a = rankAt(q).indexOf(id), b = rankAt(q - 1).indexOf(id);
    if (a !== b) return { at: q, from: b, to: a };
  }
  return null;
};
const Board: React.FC<{ t: number }> = ({ t }) => {
  const order = rankAt(t);
  const { x, y, w, head, row } = BOARD;
  const fin = finished(t);
  return (
    <g>
      <rect x={x} y={y} width={w} height={head + 4 * row + 8} rx={14} fill="#0b0b0e" opacity={0.78} stroke="#3a3a40" strokeWidth={2} />
      <circle cx={x + 22} cy={y + 18} r={6} fill={RED} opacity={0.6 + 0.4 * Math.abs(Math.sin(t * 0.12))} />
      <text x={x + 36} y={y + 25} fontFamily={SANS} fontWeight={800} fontSize={19} letterSpacing={3} fill="#b9b4ad">LIVE · 200 M RACE</text>
      {[...RIDS].sort((a, c) => { const ua = lastSwap(a, t), uc = lastSwap(c, t); return (ua && ua.to < ua.from ? 1 : 0) - (uc && uc.to < uc.from ? 1 : 0); }).map((id) => {
        const sw = lastSwap(id, t), r = order.indexOf(id);
        const shown = sw ? lerp(sw.from, sw.to, ease.inOut(clamp((t - sw.at) / 10))) : r;
        const ry = y + head + 4 + shown * row, sliding = sw && t - sw.at < 10 ? Math.sin(Math.PI * (t - sw.at) / 10) : 0;
        const flash = sw ? 1 - clamp((t - sw.at) / 24) : 0, up = sw ? sw.to < sw.from : false;
        const out = isOut(id, t), done = id === "you" && fin;
        const m = metres(id, t);
        const nameCol = out ? "#77737a" : LABEL_COL[id];
        return (
          <g key={id} transform={`translate(${sw && !up ? (14 * sliding).toFixed(1) : 0} 0)`}>
            <rect x={x + 6} y={ry} width={w - 12} height={row - 6} rx={9} fill={done ? "#3a2a08" : id === "you" ? "#2a1a0c" : "#17171b"} stroke={done ? GOLD : id === "you" ? "#ff8a2a" : "none"} strokeWidth={done ? 3 : 2} />
            {flash > 0 && <rect x={x + 6} y={ry} width={w - 12} height={row - 6} rx={9} fill={up ? GREEN : RED} opacity={0.35 * flash} />}
            <text x={x + 28} y={ry + 32} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={26} fill={WHITE}>{r + 1}</text>
            <text x={x + 50} y={ry + 32} fontFamily={SANS} fontWeight={900} fontSize={25} letterSpacing={1} fill={nameCol}>{NAME[id]}</text>
            <text x={x + w - 52} y={ry + 32} textAnchor="end" fontFamily={SANS} fontWeight={800} fontSize={25} fill={out ? "#77737a" : WHITE}>{`${m} M`}</text>
            {out && <text x={x + w - 30} y={ry + 33} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={30} fill={RED}>✗</text>}
            {done && <text x={x + w - 30} y={ry + 33} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={30} fill={GOLD}>✓</text>}
            {flash > 0 && (
              <text x={x - 22} y={ry + 34} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={34} fill={up ? GREEN : RED} opacity={flash} stroke="#000" strokeWidth={4} paintOrder="stroke">{up ? "▲" : "▼"}</text>
            )}
          </g>
        );
      })}
    </g>
  );
};

// ---------------------------------------------------------------- particles (world space)
/** dust (dry) / mud (wet) kicked at a ground point; emitted over the last 16 frames whenever `at(frame)` returns a point */
const Kick: React.FC<{ t: number; at: (t: number) => V | null; seed: number; amt: number; dir?: number }> = ({ t, at, seed, amt, dir = -1 }) => {
  const out: React.ReactNode[] = [];
  for (let k = 0; k < 16; k++) {
    const te = Math.floor(t) - k, p0 = at(te);
    if (!p0) continue;
    const wet = W(te).wet;
    const n = Math.max(1, Math.round(3 * Math.min(amt, 1.6)));
    for (let i = 0; i < n; i++) {
      const h1 = hash(seed + te * 3.1 + i * 7.7), h2 = hash(seed + te * 5.3 + i * 2.9), age = t - te;
      if (wet > 0.4) {
        const vx = dir * (2 + 6 * h1) * amt, vy = -(4 + 6 * h2) * amt, x = p0[0] + vx * age, y = p0[1] + vy * age + 0.5 * 0.9 * amt * age * age;
        if (y > p0[1] + 10) continue;
        out.push(<circle key={`${k}-${i}`} cx={x} cy={y} r={(3 + 4 * h1) * amt} fill="#2a241e" stroke="#6b5f52" strokeWidth={1} opacity={0.9 * (1 - age / 16)} />);
      } else {
        const x = p0[0] + dir * (1 + 3 * h1) * age * amt, y = p0[1] - (0.6 + 1.6 * h2) * age * amt;
        out.push(<circle key={`${k}-${i}`} cx={x} cy={y} r={(8 + 2.2 * age * (0.5 + h1)) * amt} fill="#7a7066" opacity={0.16 * (1 - age / 16)} />);
      }
    }
  }
  return <g>{out}</g>;
};
/** sweat flung from his head on each drive, drops falling straight off him in the breath-hold */
const Sweat: React.FC<{ t: number }> = ({ t }) => {
  if (t > 600 || t < 133) return null;
  const out: React.ReactNode[] = [];
  const { i, c0, c1 } = cycleAt(t);
  for (let k = 0; k <= 2; k++) {
    const te = c0 - k * (c1 - c0) + 0.55 * (c1 - c0), age = t - te;
    if (age < 0 || age > 18 || te < 133 || (te > 199 && te < 228) || te > 549) continue;
    const hd = youHead(te), b = boost(t);
    for (let q = 0; q < 2; q++) {
      const vx = -(3 + 3 * hash(i * 3 + k + q)) * b, vy = -(5 + 4 * hash(i * 7 + k + q)) * b;
      const x = hd[0] + vx * age, y = hd[1] + vy * age + 0.5 * 0.8 * b * age * age;
      out.push(<ellipse key={`${k}-${q}`} cx={x} cy={y} rx={4 * b} ry={6 * b} fill="#e8f2ff" opacity={0.85 * (1 - age / 18)} />);
    }
  }
  if (t >= 556 && t < 600) {
    for (let q = 0; q < 3; q++) {
      const te = 556 + q * 14, age = t - te;
      if (age < 0 || age > 16) continue;
      const hd = youHead(te);
      out.push(<ellipse key={`h${q}`} cx={hd[0] - 6} cy={hd[1] + 20 + 0.5 * 0.9 * age * age} rx={4} ry={7} fill="#e8f2ff" opacity={0.9 * (1 - age / 16)} />);
    }
  }
  return <g>{out}</g>;
};
/** the near strike: rock chunks blown off the wet wall */
const StrikeBurst: React.FC<{ t: number; p: V; s: number }> = ({ t, p, s }) => {
  const d = t - NEAR_STRIKE;
  if (d < 0 || d > 34) return null;
  return (
    <g>
      <circle cx={p[0]} cy={p[1]} r={(60 + 16 * d) * s} fill="#cfe0ff" opacity={0.5 * (1 - d / 14)} filter="url(#rc-b16)" />
      <ellipse cx={p[0]} cy={p[1]} rx={70 * s} ry={22 * s} fill="#ffd9a0" opacity={0.7 * (1 - d / 34)} filter="url(#rc-b6)" />
      {Array.from({ length: 14 }, (_, k) => {
        const a = -Math.PI * (0.1 + 0.8 * hash(k * 3.7)), sp = (10 + 14 * hash(k * 1.9)) * s;
        const x = p[0] + Math.cos(a) * sp * d, y = p[1] + Math.sin(a) * sp * d + 0.5 * 1.2 * s * d * d;
        return <rect key={k} x={x} y={y} width={(10 + 14 * hash(k)) * s} height={(8 + 10 * hash(k + 2)) * s} fill="#3a3633" stroke="#0e0e0e" strokeWidth={2} opacity={1 - sm(24, 34, d)} transform={`rotate(${d * 30 * (hash(k) - 0.5)} ${x} ${y})`} />;
      })}
    </g>
  );
};

// ---------------------------------------------------------------- screen-space fx: labels, Z z z, spirits, ribbons
/** screen positions of the four name labels (baseline), pushed apart so they never sit on top of each other */
type LabelPos = { id: Rid; x: number; y: number; w: number; fs: number; show: boolean };
const labelLayout = (sts: Record<Rid, St>, t: number): Record<Rid, LabelPos> => {
  const z = camera(t).z;
  const ls: LabelPos[] = (["you", "tal", "mot", "dis"] as Rid[]).map((id) => {
    const st = sts[id], h = toScreen(t, headOf(st)), fs = id === "you" ? 40 : 34;
    const w = NAME[id].length * fs * 0.72 + 12;
    const x = h[0], y = h[1] - BONE.head * 1.02 * st.s * z - 14;
    return { id, x, y, w, fs, show: x - w / 2 > -20 && x + w / 2 < 1100 && y > 60 && y < 1940 };
  });
  // nearer racers keep their place; farther ones move up out of the way
  for (let i = 1; i < ls.length; i++) for (let pass = 0; pass < 3; pass++) for (let j = 0; j < i; j++) {
    const a = ls[j], b = ls[i];
    if (!a.show || !b.show) continue;
    if (Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs(a.y - b.y) < 40) b.y = a.y - 42;
  }
  return Object.fromEntries(ls.map((l) => [l.id, l])) as Record<Rid, LabelPos>;
};
const Label: React.FC<{ l: LabelPos; grey: number }> = ({ l, grey }) => {
  if (!l.show) return null;
  return (
    <text x={l.x} y={l.y} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={l.fs} letterSpacing={3} fill={grey > 0 ? mixHex(LABEL_COL[l.id], "#8b8b91", grey) : LABEL_COL[l.id]} stroke="#000" strokeWidth={6} paintOrder="stroke">{NAME[l.id]}</text>
  );
};
const Zzz: React.FC<{ t: number; head: V }> = ({ t, head }) => {
  if (t < 294 || t > 380) return null;
  const out: React.ReactNode[] = [];
  for (let k = 0; k < 7; k++) {
    const t0 = 296 + k * 11, age = t - t0;
    if (age < 0 || age > 40 || t0 > 362) continue;
    const kill = t >= 372 ? 1 - clamp((t - 372) / 4) : 1;
    const op = Math.min(1, age / 5) * (1 - sm(28, 40, age)) * kill;
    const fs = 30 + 1.1 * age;
    out.push(
      <text key={k} x={head[0] + 26 + age * 2.6 + Math.sin(age * 0.25 + k) * 8} y={head[1] - 34 - age * 4.2} fontFamily={SANS} fontWeight={900} fontSize={fs} fill="#e9e4ff" opacity={op} stroke="#000" strokeWidth={5} paintOrder="stroke">{k % 2 ? "z" : "Z"}</text>,
    );
  }
  return <g>{out}</g>;
};
const SpiritFx: React.FC<{ t: number; src: Record<"tal" | "mot" | "dis", (t: number) => V>; you: V }> = ({ t, src, you }) => {
  const out: React.ReactNode[] = [];
  SPIRITS.forEach((sp, i) => {
    if (t < sp.leave - 1 || t > sp.enter + 22) return;
    const raw = src[sp.id](t), rr = Math.hypot(raw[0] - you[0], raw[1] - you[1]);
    // far-away sources (off-screen below): the spirit enters from the frame edge in their direction
    const from: V = rr > 820 ? [you[0] + ((raw[0] - you[0]) / rr) * 820, you[1] + ((raw[1] - you[1]) / rr) * 820] : raw;
    const a0 = Math.atan2(from[1] - you[1], from[0] - you[0]), r0 = Math.hypot(from[0] - you[0], from[1] - you[1]);
    const at = (u: number): V => {
      const e = ease.in(clamp(u)), sw = Math.pow(clamp((e - 0.3) / 0.7), 1.3);
      const a = a0 + (i % 2 ? -1 : 1) * 1.6 * Math.PI * sw, r = r0 * Math.pow(1 - e, 1.05);
      return [you[0] + Math.cos(a) * r, you[1] + Math.sin(a) * r * 0.8];
    };
    const u = (t - sp.leave) / (sp.enter - sp.leave);
    if (u <= 1) {
      // leaving glow at the source
      if (u < 0.3) out.push(<circle key={`l${i}`} cx={from[0]} cy={from[1]} r={40 + 160 * u} fill="none" stroke={sp.color} strokeWidth={10 * (1 - u / 0.3)} opacity={1 - u / 0.3} />);
      const pts = Array.from({ length: 36 }, (_, q) => u - q * 0.01).filter((v) => v >= 0).map(at);
      if (pts.length > 1) {
        const d = "M" + pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join("L");
        out.push(<path key={`g${i}`} d={d} stroke={sp.color} strokeWidth={34} fill="none" strokeLinecap="round" opacity={0.6} filter="url(#rc-b6)" />);
        out.push(<path key={`c${i}`} d={d} stroke={sp.core} strokeWidth={8} fill="none" strokeLinecap="round" />);
      }
      const hd = at(u);
      out.push(<circle key={`h${i}`} cx={hd[0]} cy={hd[1]} r={26} fill={sp.color} opacity={0.8} filter="url(#rc-b16)" />);
      out.push(<circle key={`hc${i}`} cx={hd[0]} cy={hd[1]} r={12} fill={sp.core} />);
    }
    const ub = (t - sp.enter) / 20;
    if (ub > -0.1 && ub < 1) {
      const q = clamp(ub);
      out.push(<circle key={`b${i}`} cx={you[0]} cy={you[1]} r={30 + 260 * ease.out(q)} fill="none" stroke={sp.color} strokeWidth={14 * (1 - q)} opacity={1 - q} />);
      out.push(<circle key={`b2${i}`} cx={you[0]} cy={you[1]} r={60 * (1 - q) + 10} fill={sp.color} opacity={0.5 * (1 - q)} filter="url(#rc-b16)" />);
    }
  });
  return <g>{out}</g>;
};
/** after the drop: three colour ribbons wound round him */
const Ribbons: React.FC<{ t: number; st: St }> = ({ t, st }) => {
  const a = sm(DROP - 1, DROP + 6, t) * (1 - sm(690, 760, t));
  if (a <= 0) return null;
  const z = camera(t).z, foot = toScreen(t, [st.x, st.y]), head = toScreen(t, headOf(st));
  const R = 70 * st.s * z;
  return (
    <g opacity={a}>
      {SPIRITS.map((sp, k) => {
        const pts: V[] = [];
        for (let i = 0; i <= 24; i++) {
          const v = i / 24, ph = t * 0.22 + v * 7 + (k * 2 * Math.PI) / 3;
          pts.push([lerp(foot[0], head[0], v) + Math.sin(ph) * R * (0.6 + 0.4 * Math.sin(v * 3.1)), lerp(foot[1], head[1], v) - 20 * z + Math.cos(ph) * R * 0.22]);
        }
        const d = "M" + pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join("L");
        return (
          <g key={k}>
            <path d={d} stroke={sp.color} strokeWidth={20 * z * st.s} fill="none" opacity={0.55} filter="url(#rc-b6)" strokeLinecap="round" />
            <path d={d} stroke={sp.core} strokeWidth={4 * z * st.s} fill="none" opacity={0.9} strokeLinecap="round" />
          </g>
        );
      })}
    </g>
  );
};
/** "#1" pops over the core the moment he locks it out overhead */
const OneTag: React.FC<{ t: number }> = ({ t }) => {
  if (t < LIFT.up - 2 || t > 772) return null;
  const { c, r } = liftCore(t), p = toScreen(t, [c[0], c[1] - r - 30]);
  const op = sm(LIFT.up - 2, LIFT.up + 4, t) * (1 - sm(760, 772, t)), pop = ease.back(clamp((t - LIFT.up + 2) / 9));
  return (
    <g opacity={op} transform={`translate(${p[0].toFixed(1)} ${p[1].toFixed(1)}) scale(${pop.toFixed(3)})`}>
      <text x={0} y={0} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={84} fill={GOLD} filter="url(#rc-b6)" opacity={0.7}>#1</text>
      <text x={0} y={0} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={84} fill="#fff4d6" stroke="#3a1a00" strokeWidth={6} paintOrder="stroke">#1</text>
    </g>
  );
};

// ---------------------------------------------------------------- the scene
type Thing = { k: number; node: React.ReactNode };
export const RaceScene: React.FC<{ t: number; hud?: boolean }> = ({ t, hud = true }) => {
  const w = W(t), fl = flashAt(t), cam = camera(t), [sx, sy] = shake(t), b = boost(t);
  const dark = clamp(w.storm * 0.8 + w.cloud * 0.25 - w.clear * 0.3);
  const brk = t >= DROP + 2; // the shell is open
  const you = youState(t), yc = youC(t), yr = youR(t);
  const dis = disState(t), mot = motState(t), tal = talState(t);
  const mb = motBall(t);
  const sunK = w.sun * (1 - w.cloud);
  const merged = SPIRITS.filter((sp) => t >= sp.enter).length;
  const blaze = sm(592, DROP, t);
  const youCol = blaze > 0 ? mixHex("#ff8a2a", "#ffd27a", blaze) : COL.you;
  const flame = t < 566 ? 0 : t < DROP ? 0.12 * merged + 0.2 * blaze : 0.75 * (1 - 0.4 * sm(700, 800, t));
  const youGlow = 1 + 0.12 * merged + 0.4 * blaze;
  const strike = t >= DROP && t < DROP + 5 ? [1, 0.5, 1, 0.6, 0.3][Math.floor(t - DROP)] : 0;
  const ballScreen = toScreen(t, [yc[0], yc[1] - yr]);
  const summitScreen = toScreen(t, gp(SL));
  const dropFlash = t >= DROP ? Math.exp(-(t - DROP) / 4.5) : 0;
  const disL = dis.lane, talL = tal.lane;

  const things: Thing[] = [];
  const lanes: [Lane, number, number][] = [[DIS_D, 0.74, 1], [MOT_D, 0.8, 0.7], [TAL_D, 0.88, 0.45]];
  lanes.forEach(([d, k, tone], i) => {
    const L = { k: d.k * b, lift: d.lift * b };
    things.push({ k: k - 0.01, node: <g key={`gr${i}`}><Ground t={t} L={L} tone={tone} /><BackDetail L={L} seed={i * 11} /></g> });
  });
  things.push({ k: 0.94, node: <g key="grF"><Ground t={t} L={FRONT_D} tone={0} /><FrontDetail t={t} /><Posts t={t} b={b} /><Flag t={t} /></g> });
  // DISCIPLINE
  things.push({
    k: 0.74, node: (
      <g key="dis">
        <ContactShadow p={gp(disS(t), disL)} r={disR(t)} sun={sunK} ang={theta(disS(t))} />
        <Boulder c={disC(t)} r={disR(t)} rot={disRot(t)} seed={7} sun={w.sun} dark={dark} wet={w.wet} flash={fl.a} />
        <Fig x={dis.x} y={dis.y} pose={dis.pose} s={dis.s} color={COL.dis} grey={dis.grey} glow={dis.glow} gs={dis.gs} />
      </g>
    ),
  });
  // MOTIVATION (him) + his ball (which leaves his lane once loose)
  things.push({ k: 0.8, node: <Fig key="mot" x={mot.x} y={mot.y} pose={mot.pose} s={mot.s} color={COL.mot} grey={mot.grey} glow={mot.glow} gs={mot.gs} /> });
  const mbK = mb.lane.k / b;
  things.push({
    k: t < MOT_LET ? 0.795 : Math.min(0.97, mbK), node: (
      <g key="mb">
        {motS(t) > -1100 && <ContactShadow p={gp(mb.s, mb.lane)} r={mb.r} sun={sunK} ang={theta(mb.s)} />}
        {t > MOT_LET + 4 && t < 236 && [3, 2, 1].map((q) => { const p = motBall(t - q * 0.7); return <circle key={q} cx={p.c[0]} cy={p.c[1]} r={p.r * 0.98} fill="#9a958e" opacity={0.1 * (4 - q)} />; })}
        <Boulder c={mb.c} r={mb.r} rot={motRot(t)} seed={3} sun={w.sun} dark={dark} wet={w.wet} flash={fl.a} />
        {t >= MOT_LET && <Kick t={t} seed={31} amt={mb.lane.k} dir={1} at={(te) => (te >= MOT_LET + 3 && te < 270 && Math.abs(motS(te) - motS(te - 1)) > 2 ? gp(motS(te), motBall(te).lane) : null)} />}
      </g>
    ),
  });
  // TALENT: his ball, the wedge, him
  const tw = talWedge(t);
  things.push({
    k: 0.88, node: (
      <g key="tal">
        <ContactShadow p={gp(talS(t), talL)} r={talR(t)} sun={sunK} ang={theta(talS(t))} />
        <Boulder c={talBall(t)} r={talR(t)} rot={talRot(t)} seed={5} sun={w.sun} dark={dark} wet={w.wet} flash={fl.a} />
        {tw && <Wedge p={tw.p} s={talL.k} a={tw.a} op={tw.op} />}
        {t >= TAL_SLIP && <Kick t={t} seed={41} amt={talL.k} dir={1} at={(te) => (te >= TAL_SLIP && te < 470 && Math.abs(talS(te) - talS(te - 1)) > 2 ? gp(talS(te), { k: TAL_D.k * boost(te), lift: TAL_D.lift * boost(te) }) : null)} />}
        <Fig x={tal.x} y={tal.y} pose={tal.pose} s={tal.s} flip={tal.flip} sx={tal.sx} color={COL.tal} grey={tal.grey} glow={tal.glow} gs={tal.gs} />
      </g>
    ),
  });
  // YOU
  things.push({
    k: 1, node: (
      <g key="you">
        {!brk && <ContactShadow p={gp(youS(t))} r={yr} sun={sunK} ang={theta(youS(t))} />}
        {!brk && <Boulder c={yc} r={yr} rot={youRot(t)} seed={1} sun={w.sun} dark={dark} wet={w.wet} gold={merged * 0.25 + blaze * 0.4 + heartbeat(t) * 0.3} flash={fl.a} />}
        <Kick t={t} seed={5} amt={1.3 * b} dir={1} at={(te) => { if (te >= DROP || te < 0) return null; const v = youS(te) - youS(te - 1); return Math.abs(v) > 3.5 ? gp(youS(te)) : null; }} />
        <Kick t={t} seed={9} amt={b} dir={-1} at={(te) => {
          if (te < 0 || te >= 600) return null;
          if (youSlides(te)) return youFeet(te)[1];
          const { u } = cycleAt(te);
          return te >= 228 && te < 549 && u > 0.32 && u < 0.5 && W(te).wet > 0.3 ? youFeet(te)[1] : null;
        }} />
        {t >= T_HIT && t < T_HIT + 9 && (() => {
          const d = t - T_HIT, top: V = [yc[0], yc[1] - yr];
          return (
            <g>
              <ellipse cx={top[0]} cy={top[1]} rx={40 + 10 * d} ry={12 + 2 * d} fill="#fff1d0" opacity={0.8 * (1 - d / 9)} filter="url(#rc-b6)" />
              {Array.from({ length: 9 }, (_, k) => { const a = -Math.PI * (0.15 + 0.7 * hash(k * 2.3)), v = 9 + 9 * hash(k); return <rect key={k} x={top[0] + Math.cos(a) * v * d} y={top[1] + Math.sin(a) * v * d + 0.6 * d * d} width={9} height={7} fill="#5a5550" stroke="#111" strokeWidth={1.5} opacity={1 - d / 9} />; })}
            </g>
          );
        })()}
        <GoldCore t={t} />
        <Fig x={you.x} y={you.y} pose={you.pose} s={you.s} flip={you.flip} color={youCol} core={blaze > 0 ? "#fffaf0" : "#fff1e0"} glow={youGlow} flame={flame} t={t} gs={you.gs} />
        <Sweat t={t} />
        <ShellBreak t={t} lit={brk ? 1 : 0} />
        <Splashes t={t} balls={brk ? [] : [{ c: yc, r: yr }]} s0={youS(Math.min(t, 600)) - 1100} s1={youS(Math.min(t, 600)) + 600} />
      </g>
    ),
  });
  things.sort((a, c) => a.k - c.k);

  // bubbles: speaker label tops
  const stOf: Record<Rid, St> = { you, tal, mot, dis };
  const labs = labelLayout(stOf, t);
  const nearP = gp(NEAR_S, { k: 1, lift: 300 * b });

  return (
    <g>
      <defs>
        {[4, 6, 16, 30].map((s) => (
          <filter key={s} id={`rc-b${s}`} filterUnits="userSpaceOnUse" x={-9000} y={-9000} width={20000} height={20000}><feGaussianBlur stdDeviation={s} /></filter>
        ))}
        <BoulderDefs />
        <radialGradient id="rc-vig" cx="0.5" cy="0.6" r="0.75"><stop offset="55%" stopColor="#000" stopOpacity={0} /><stop offset="100%" stopColor="#000" stopOpacity={0.7} /></radialGradient>
        <radialGradient id="rc-flagglow"><stop offset="0%" stopColor="#ffd77a" stopOpacity={0.75} /><stop offset="40%" stopColor="#ffb340" stopOpacity={0.25} /><stop offset="100%" stopColor="#ff9a2a" stopOpacity={0} /></radialGradient>
      </defs>
      <Sky t={t} cy={cam.c[1]} />
      <DistantBolts t={t} cy={cam.c[1]} />
      <Clouds t={t} cy={cam.c[1]} />
      <Shafts t={t} to={summitScreen} />
      <g transform={`translate(${sx.toFixed(2)} ${sy.toFixed(2)}) translate(${ANCHOR[0]} ${ANCHOR[1]}) scale(${cam.z.toFixed(4)}) translate(${(-cam.c[0]).toFixed(1)} ${(-cam.c[1]).toFixed(1)})`}>
        <SummitMist t={t} />
        {things.map((q) => q.node)}
        <StrikeBurst t={t} p={nearP} s={b} />
      </g>
      {/* THE STRIKE (screen space): from the clouds onto the ball */}
      {strike > 0 && <Bolt seed={5} from={[ballScreen[0] + 160, -40]} to={ballScreen} a={strike} w={1.6} jag={110} />}
      {t >= NEAR_STRIKE && t < NEAR_STRIKE + 5 && (() => { const p = toScreen(t, nearP); return <Bolt seed={9} from={[p[0] - 140, -40]} to={p} a={[1, 0.5, 1, 0.6, 0.3][Math.floor(t - NEAR_STRIKE)]} w={1.3} jag={120} />; })()}
      <Haze t={t} />
      <WindDebris t={t} />
      <Rain t={t} />
      {fl.a > 0.01 && <rect x={0} y={0} width={1080} height={1920} fill="#cfdcff" opacity={fl.a * 0.22} />}
      {dropFlash > 0.004 && <rect x={0} y={0} width={1080} height={1920} fill="#fff6dc" opacity={Math.min(1, dropFlash * 1.1)} />}
      {w.storm > 0.01 && <rect x={0} y={0} width={1080} height={1920} fill="url(#rc-vig)" opacity={w.storm} />}
      <Ribbons t={t} st={you} />
      <SpiritFx t={t} you={toScreen(t, youChest(t))} src={{ tal: (q) => toScreen(q, chestOf(talState(q))), mot: (q) => toScreen(q, chestOf(motState(q))), dis: (q) => toScreen(q, chestOf(disState(q))) }} />
      <Zzz t={t} head={toScreen(t, headOf(tal))} />
      {(["dis", "mot", "tal", "you"] as Rid[]).map((id) => <Label key={id} l={labs[id]} grey={id === "you" ? 0 : (stOf[id] as OSt).grey} />)}
      {hud && LINES.map((l, i) => (t >= l.a && t <= l.b ? <Bubble key={i} l={l} t={t} top={[labs[l.who].x, labs[l.who].y - 44]} /> : null))}
      <OneTag t={t} />
      {hud && <Title t={t} />}
      <Board t={t} />
    </g>
  );
};
