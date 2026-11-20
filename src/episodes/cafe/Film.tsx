// "When You Want Something, All the Universe Conspires" (long-form, 16:9). Composition CafeFilm: the shot of the frame,
// then the overlays (chapter card, the CAFÉ FUND jar, the row of help received, captions, vignette, grain).
// Silent; the mix is added with ffmpeg.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { KitDefs, clamp, lerp, ease, springF } from "../../kit";
import { Defs16, Vig, Grain, W, H, FONT, GOLD, INK, sm } from "./draw";
import { SetDefs } from "./sets";
import { LaneDefs } from "./lanes";
import { Jar, Keys, CoffeeCan } from "./props";
import { SHOTS_A } from "./shots1";
import { SHOTS_B } from "./shots2";
import { SHOTS_OPEN } from "./opening";
import { SHOTS_DOUBT } from "./doubt";
import { SHOTS_JOBS } from "./jobs";
import { SHOTS_END } from "./ending";
import { COVER } from "./cover";
import { CHAPTERS, FUND, FUND_ON, S, E, WW, CAFE_FRAMES, FPS } from "./timing";
import { CAPTION_WORDS } from "./captions";
import type { Shot } from "./shots1";

export { CAFE_FRAMES };
// later lists replace a shot of an earlier list that starts on the same frame
const byAt = new Map<number, Shot>();
for (const sh of [...SHOTS_A, ...SHOTS_B, ...SHOTS_OPEN, ...SHOTS_DOUBT, ...SHOTS_JOBS, ...SHOTS_END]) byAt.set(sh.at, sh);
const SHOTS = [...byAt.values()].sort((a, b) => a.at - b.at);

export const fundAt = (f: number) => {
  if (f <= FUND[0][0]) return FUND[0][1];
  for (let i = 1; i < FUND.length; i++) {
    const [f1, v1] = FUND[i], [f0, v0] = FUND[i - 1];
    if (f <= f1) return lerp(v0, v1, ease.inOut(clamp((f - f0) / Math.max(1, f1 - f0))));
  }
  return FUND[FUND.length - 1][1];
};

const ChapterCard: React.FC<{ f: number }> = ({ f }) => {
  const idx = CHAPTERS.findIndex(([, l], i) => f >= S(l) && (i === CHAPTERS.length - 1 || f < S(CHAPTERS[i + 1][1])));
  if (idx < 0) return null;
  const t = f - S(CHAPTERS[idx][1]);
  const a = sm(0, 10, t) * (1 - sm(80, 96, t));
  if (a <= 0) return null;
  return (
    <g opacity={a} transform={`translate(0 ${(1 - sm(0, 14, t, "out")) * -20})`}>
      <rect x={W / 2 - 330} y={34} width={660} height={118} rx={14} fill="#000" opacity={0.55} />
      <text x={W / 2} y={74} textAnchor="middle" fontFamily={FONT} fontSize={28} letterSpacing={8} fill={GOLD}>CHAPTER {idx + 1}</text>
      <text x={W / 2} y={132} textAnchor="middle" fontFamily={FONT} fontSize={56} letterSpacing={5} fill="#fff">{CHAPTERS[idx][0]}</text>
    </g>
  );
};

const FundHud: React.FC<{ f: number }> = ({ f }) => {
  const a = sm(FUND_ON[0], FUND_ON[0] + 15, f) * (1 - sm(FUND_ON[1] - 15, FUND_ON[1], f));
  if (a <= 0) return null;
  const v = fundAt(f);
  const prev = fundAt(f - 4);
  const down = v < prev - 0.5;
  return (
    <g opacity={a} transform="translate(40 36)">
      <rect x={0} y={0} width={330} height={110} rx={16} fill="#000" opacity={0.55} />
      <g transform="translate(58 98)"><Jar amount={v} fill={clamp(v / 42000) * 0.9 + 0.04} s={0.24} label={false} /></g>
      <text x={112} y={44} fontFamily={FONT} fontSize={26} letterSpacing={4} fill="#cfd3d8">CAFÉ FUND</text>
      <text x={112} y={92} fontFamily={FONT} fontSize={46} fill={down ? "#ff4b3e" : GOLD}>${Math.round(v).toLocaleString("en-US")}</text>
    </g>
  );
};

// ---------------------------------------------------------------- the help received so far (one gold icon per help, bigger each time)
const HELPS: { at: () => number; label: string; icon: React.ReactNode }[] = [
  { at: () => WW(39, "$20"), label: "$20", icon: <g><rect x={-20} y={-11} width={40} height={22} rx={3} fill={GOLD} /><circle r={6} fill="none" stroke="#3a2a10" strokeWidth={2} /></g> },
  { at: () => WW(40, "grabs"), label: "A HAND", icon: <g>{[-11, 11].map((dx, i) => <g key={i}><circle cx={dx} cy={-12} r={7} fill={GOLD} /><rect x={dx - 5} y={-4} width={10} height={20} rx={4} fill={GOLD} /></g>)}<rect x={-18} y={-8} width={36} height={6} fill={GOLD} /></g> },
  { at: () => WW(41, "friend"), label: "A JOB", icon: <g><rect x={-20} y={-13} width={40} height={26} rx={3} fill="none" stroke={GOLD} strokeWidth={3} /><rect x={-14} y={-6} width={22} height={4} fill={GOLD} /><rect x={-14} y={2} width={16} height={4} fill={GOLD} /></g> },
  { at: () => WW(47, "key"), label: "A KEY", icon: <g transform="translate(0 4)"><Keys s={0.22} rot={-30} glow={0.6} /></g> },
  { at: () => WW(53, "half"), label: "THE SPOT", icon: <g><path d="M-22 -4 L0 -20 L22 -4 Z" fill={GOLD} /><rect x={-18} y={-4} width={36} height={18} fill="none" stroke={GOLD} strokeWidth={3} /><rect x={-14} y={2} width={10} height={8} fill={GOLD} /></g> },
  { at: () => WW(54, "cooks"), label: "REGULARS", icon: <g>{[-14, 0, 14].map((dx, i) => <g key={i}><circle cx={dx} cy={-10 + (i % 2) * 4} r={7} fill={GOLD} /><rect x={dx - 5} y={-2 + (i % 2) * 4} width={10} height={18} rx={4} fill={GOLD} /></g>)}</g> },
  { at: () => WW(64, "photo"), label: "$912", icon: <g transform="translate(0 20)"><CoffeeCan s={0.14} /></g> },
  { at: () => WW(70, "keys"), label: "THE KEYS", icon: <g transform="translate(0 4)"><Keys s={0.26} rot={-20} glow={1} /></g> },
];
const HelpRow: React.FC<{ f: number }> = ({ f }) => {
  // shown for a few seconds each time a new help arrives (so it never sits on top of the picture for long)
  const last = HELPS.map((h) => h.at()).filter((at) => at <= f).pop();
  const a = last === undefined ? 0 : sm(last - 10, last, f) * (1 - sm(last + 150, last + 165, f)) * (1 - sm(FUND_ON[1] - 15, FUND_ON[1], f));
  if (a <= 0) return null;
  const shown = HELPS.filter((h) => f >= h.at());
  return (
    <g opacity={a} transform="translate(40 158) scale(1.35)">
      <rect x={0} y={0} width={70 + shown.length * 78} height={74} rx={14} fill="#000" opacity={0.5} />
      <text x={16} y={30} fontFamily={FONT} fontSize={18} letterSpacing={3} fill="#cfd3d8">HELP</text>
      <text x={16} y={58} fontFamily={FONT} fontSize={26} fill={GOLD}>×{shown.length}</text>
      {shown.map((h, i) => {
        const k = springF(f, h.at(), 0.5, 2.6);
        return (
          <g key={i} transform={`translate(${100 + i * 78} 37) scale(${Math.max(0.01, k) * (1 + i * 0.06)})`}>
            <circle r={30} fill={GOLD} opacity={0.18} />
            <circle r={30} fill="none" stroke={GOLD} strokeWidth={2.5} opacity={0.8} />
            {h.icon}
          </g>
        );
      })}
    </g>
  );
};

// ---------------------------------------------------------------- captions: the narration, a short chunk at a time, the spoken word in gold
type Chunk = { words: { w: string; s: number }[]; s: number; e: number };
const CHUNKS: Chunk[] = (() => {
  const out: Chunk[] = [];
  const byLine = new Map<number, typeof CAPTION_WORDS>();
  for (const w of CAPTION_WORDS) { if (!byLine.has(w.i)) byLine.set(w.i, []); byLine.get(w.i)!.push(w); }
  for (const [, ws] of byLine) {
    let cur: typeof CAPTION_WORDS = [];
    const flush = () => { if (cur.length) out.push({ words: cur.map((q) => ({ w: q.w, s: q.s * FPS })), s: cur[0].s * FPS, e: cur[cur.length - 1].e * FPS }); cur = []; };
    ws.forEach((w, k) => {
      cur.push(w);
      const len = cur.map((q) => q.w).join(" ").length;
      const next = ws[k + 1];
      const punct = /[.,?!:]$/.test(w.w);
      if (!next || len > 40 || (punct && len > 14) || (/[.?!]$/.test(w.w))) flush();
    });
    flush();
  }
  for (let i = 0; i < out.length; i++) out[i].e = Math.min(i + 1 < out.length ? out[i + 1].s : 1e9, out[i].e + 12);
  return out;
})();
const Captions: React.FC<{ f: number }> = ({ f }) => {
  const c = CHUNKS.find((q) => f >= q.s - 2 && f < q.e);
  if (!c) return null;
  const a = sm(c.s - 2, c.s + 2, f) * (1 - sm(c.e - 3, c.e, f));
  const text = c.words.map((q) => q.w).join(" ");
  const width = text.length * 25 + 70;
  return (
    <g opacity={a}>
      <rect x={W / 2 - width / 2} y={946} width={width} height={74} rx={14} fill="#000" opacity={0.62} />
      <text x={W / 2} y={996} textAnchor="middle" fontFamily='"Segoe UI", "Arial", sans-serif' fontWeight={700} fontSize={44} fill="#fff">
        {c.words.map((q, i) => <tspan key={i} fill={f >= q.s && (i + 1 >= c.words.length || f < c.words[i + 1].s) ? GOLD : "#fff"}>{(i ? " " : "") + q.w}</tspan>)}
      </text>
    </g>
  );
};

/** screen-space coverage: a shot can be re-framed at given frames (hard cuts to a closer or tilted angle of the same drawing) */
const coverAt = (f: number) => {
  let c: { x: number; y: number; z: number; r: number; at: number } | null = null;
  for (const k of COVER) { if (f >= k.at && f < k.end) c = { x: k.x, y: k.y, z: k.z, r: k.r ?? 0, at: k.at }; }
  return c;
};

export const CafeFrame: React.FC<{ f: number }> = ({ f }) => {
  let i = 0;
  while (i + 1 < SHOTS.length && SHOTS[i + 1].at <= f) i++;
  const sh = SHOTS[i];
  const d = (i + 1 < SHOTS.length ? SHOTS[i + 1].at : CAFE_FRAMES) - sh.at;
  const cv = coverAt(f);
  const push = cv ? 1 + (f - cv.at) * 0.0012 : 1;
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
      <KitDefs />
      <Defs16 />
      <SetDefs />
      <LaneDefs />
      <rect width={W} height={H} fill="#000" />
      <g transform={cv ? `translate(${W / 2} ${H / 2}) rotate(${cv.r}) scale(${cv.z * push}) translate(${-cv.x} ${-cv.y})` : undefined}>{sh.draw(f - sh.at, d)}</g>
      <Vig />
      <Grain f={f} />
      <FundHud f={f} />
      <HelpRow f={f} />
      <ChapterCard f={f} />
      <Captions f={f} />
    </svg>
  );
};

export const CafeFilm: React.FC = () => {
  const f = useCurrentFrame();
  return <AbsoluteFill style={{ background: "#000" }}><CafeFrame f={f} /></AbsoluteFill>;
};
export const keepFilm = { INK, E };
