// QUICKSAND · WORLD. Lane-local desert at dusk (x 0..1080, y 0..LANE_H): violet sky + low orange sun on the right, far dune
// silhouettes, dry tan ground, the dune they leap, the glossy wet PIT, the firm BANK with a dead ROOT, a dead TREE whose BRANCH
// reaches over the pit (SNAPS in OVERTHINKING's lane at B.BRANCH_SNAP). The sky darkens ahead of the storm and clears to gold
// after STORM_PASS. SandFront (drawn after the figures) hides every body part under the pit surface + a bulging collar ring.
import React from "react";
import { clamp, ease, hash, lerp, noise1 } from "../../kit/core";
import { B, BANK_X, BRANCH, DUNE, GROUND_Y, LAND_X, LANE_H, PIT, ROOT, SINK_PX, STORM_PASS, Who, stormX, sunk, u } from "./tl";

// ---------------------------------------------------------------- helpers
const hx = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mix = (a: string, b: string, f: number) => {
  const A = hx(a), Bc = hx(b), k = clamp(f);
  return "#" + A.map((v, i) => Math.round(lerp(v, Bc[i], k)).toString(16).padStart(2, "0")).join("");
};
const f1 = (n: number) => n.toFixed(1);
const smooth = (x: number) => { const k = clamp(x); return k * k * (3 - 2 * k); };

/** storm shade strength (0..1) and after-storm gold (0..1); same in every lane */
export const stormShade = (t: number) => (0.3 + 0.7 * smooth(t / 760)) * (1 - smooth((t - (STORM_PASS - 15)) / 45));
export const goldAt = (t: number) => smooth((t - 870) / 70);

// ---------------------------------------------------------------- branch (exported: CAST-B grabs it, draws the broken piece)
/** where the branch breaks (fraction along base -> tip); the outer piece BRANCH_BREAK -> tip goes into OVERTHINKING's hand */
export const BRANCH_BREAK_F = 0.55;
/** point on the (slightly drooping) branch at fraction f from base (0) to tip (1), at rest */
export const branchPt = (f: number): [number, number] => [lerp(BRANCH.baseX, BRANCH.tipX, f), lerp(BRANCH.baseY, BRANCH.tipY, f) + 6 * Math.sin(Math.PI * f)];
export const BRANCH_BREAK = { x: branchPt(BRANCH_BREAK_F)[0], y: branchPt(BRANCH_BREAK_F)[1] };
export const branchSnapped = (who: Who, t: number) => who === "overthinking" && t >= B.BRANCH_SNAP;
/** how far (px, down) OVERTHINKING's grab bends the branch tip before the snap */
export const branchPull = (who: Who, t: number) => (who === "overthinking" && t < B.BRANCH_SNAP ? 14 * ease.inOut(u(t, B.otLunge[0] + 10, B.otLunge[1])) : 0);

// ---------------------------------------------------------------- the body ring in the sand (exported: casts can match it)
export type Ring = { x: number; hw: number; depth: number; agit: number; on: number };
/** where each figure's body crosses the pit surface: hip x, half width of the collar, sink depth px, agitation 0..1, visibility */
export const sandRing = (who: Who, t: number): Ring => {
  const s = sunk(who, t), depth = s * SINK_PX;
  let x = LAND_X, hw = 24, agit = 0.25, on = t >= B.SPLASH - 1 ? 1 : 0;
  if (who === "ego") {
    if (t >= B.egoRip[0] && t < B.egoLeap[1]) agit = 0.5;
    if (t >= B.egoLeap[0] + 30 && t < B.egoLeap[1] + 15) agit = 1; // the crash
    if (t >= B.egoFacePlant[0]) hw = lerp(24, 50, u(t, B.egoFacePlant[0], B.egoFacePlant[1])), agit = 0.6;
    if (t >= B.egoBuried) on = 1 - u(t, B.egoBuried, B.egoBuried + 12);
  } else if (who === "panic") {
    if (t >= B.panicThrash[0] && t < B.panicThrash[1]) agit = 1, hw = 30;
    if (t >= B.panicUnder - 20) hw = lerp(30, 8, u(t, B.panicUnder - 20, B.panicUnder));
    if (t >= B.panicUnder) on = 1 - u(t, B.panicUnder, B.panicUnder + 10);
  } else if (who === "discipline") {
    agit = t < B.discStop[1] ? 0.5 : 0.05;
    hw = lerp(24, 70, ease.inOut(u(t, B.discLieBack[0], B.discLieBack[1])));
    if (t >= B.pull[0]) {
      const p = ease.inOut(u(t, B.pull[0], B.pull[1]));
      hw = lerp(70, 40, p); x = lerp(LAND_X, BANK_X - 40, p); agit = 0.3;
    }
    if (t >= B.rollOut[0]) on = 1 - u(t, B.rollOut[0], B.rollOut[1]);
  } else {
    agit = 0.2;
    if (t >= B.otLunge[0] && t < B.otLunge[1] + 30) agit = 0.7, x = LAND_X + 14 * Math.sin(Math.PI * u(t, B.otLunge[0], B.otLunge[1] + 30));
    if (t >= B.otLeanBack[0]) hw = lerp(24, 58, ease.inOut(u(t, B.otLeanBack[0], B.otLeanBack[1])));
    if (t >= B.otClawOut[0]) {
      const p = ease.inOut(u(t, B.otClawOut[0], B.otClawOut[1]));
      x = lerp(LAND_X, BANK_X - 40, p); hw = lerp(58, 34, p); agit = 0.8;
      on = 1 - u(t, B.otClawOut[1] - 10, B.otClawOut[1]);
    }
  }
  if (x + hw > PIT.x1 - 4) x = PIT.x1 - 4 - hw;
  return { x, hw, depth, agit, on };
};

// ---------------------------------------------------------------- static shapes
const SUN = { x: 965, y: 222 };
const farDune = (base: number, amp: number, seed: number) => {
  let d = `M0 ${LANE_H} L0 ${f1(base)}`;
  for (let x = 0; x <= 1080; x += 20) {
    const y = base - amp * (0.55 * Math.sin(x * 0.0062 + seed) + 0.3 * Math.sin(x * 0.017 + seed * 2.3) + 0.15 * Math.sin(x * 0.041 + seed * 5));
    d += ` L${x} ${f1(y)}`;
  }
  return d + ` L1080 ${LANE_H} Z`;
};
const FAR_A = farDune(212, 16, 1.3), FAR_B = farDune(232, 10, 4.1);
// dry ground (left of the pit + the dune) and the bank (right of the pit), as cross-sections down to the lane bottom
const DUNE_L = DUNE.x - 95;
const duneY = (x: number) => {
  if (x <= DUNE_L || x >= PIT.x0) return GROUND_Y;
  if (x <= DUNE.x) { const k = (x - DUNE_L) / (DUNE.x - DUNE_L); return GROUND_Y - DUNE.h * Math.sin(k * Math.PI / 2) ** 1.6; }
  const k = (x - DUNE.x) / (PIT.x0 - DUNE.x); return GROUND_Y - DUNE.h * Math.cos(k * Math.PI / 2) ** 1.3;
};
let LEFT_TOP = `M0 ${GROUND_Y}`;
for (let x = 0; x <= PIT.x0; x += 6) LEFT_TOP += ` L${x} ${f1(duneY(x))}`;
LEFT_TOP += ` L${PIT.x0} ${GROUND_Y}`;
const LEFT_GROUND = LEFT_TOP + ` L${PIT.x0 + 4} ${LANE_H} L0 ${LANE_H} Z`;
const BANK_TOP = `M${PIT.x1 - 6} ${PIT.y} Q${PIT.x1 + 4} ${GROUND_Y - 1} ${PIT.x1 + 22} ${GROUND_Y} L1080 ${GROUND_Y}`;
const BANK = BANK_TOP + ` L1080 ${LANE_H} L${PIT.x1 - 14} ${LANE_H} Z`;
// sand strata + pebbles in the cross-section (deterministic)
const STRATA = Array.from({ length: 12 }, (_, i) => {
  const y = GROUND_Y + 9 + (i % 8) * 5.5 + hash(i + 3) * 3, x0 = hash(i + 11) * 1000, len = 90 + hash(i + 19) * 220;
  return { y, x0, len, o: 0.18 + 0.15 * hash(i + 7) };
}).filter((s) => s.x0 + s.len < PIT.x0 - 6 || s.x0 > PIT.x1 + 14);
const PEBBLES = Array.from({ length: 30 }, (_, i) => ({ x: hash(i * 3.1 + 1) * 1080, y: GROUND_Y + 6 + hash(i * 7.7 + 2) * 46, r: 1 + hash(i * 1.3 + 5) * 2.2 }))
  .filter((p) => p.x < PIT.x0 - 4 || p.x > PIT.x1 + 12);
const STARS = Array.from({ length: 34 }, (_, i) => ({ x: hash(i * 9.1 + 0.5) * 1080, y: 6 + hash(i * 4.3 + 7) * 120, r: 0.6 + hash(i * 2.2) * 1.1, s: i }));
const TUFTS = [70, 152, 236, 880, 925, 1046];

// the dead tree on the bank: trunk + a few short dead limbs; the long BRANCH over the pit is drawn separately (it can snap)
const TRUNK = `M1004 ${GROUND_Y} C1000 200 1000 150 990 112 C982 84 972 62 968 28 L978 26 C985 60 994 80 1003 108 C1014 146 1016 200 1024 ${GROUND_Y} Z`;
const LIMBS = [
  "M985 60 C1000 40 1012 30 1030 14",
  "M1004 130 C1024 118 1036 108 1052 84",
  "M972 40 C962 28 956 22 944 8",
  "M1018 104 C1030 100 1040 102 1050 96",
];

// ---------------------------------------------------------------- defs
export const WorldDefs: React.FC = () => (
  <>
    <linearGradient id="qsw-sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#0d0e2a" /><stop offset="0.5" stopColor="#221b46" /><stop offset="0.8" stopColor="#47295a" /><stop offset="1" stopColor="#7a3d55" />
    </linearGradient>
    <linearGradient id="qsw-sky-gold" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#2d3064" /><stop offset="0.45" stopColor="#8a5a7c" /><stop offset="0.78" stopColor="#e39a5c" /><stop offset="1" stopColor="#ffd88e" />
    </linearGradient>
    <radialGradient id="qsw-sun" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stopColor="#ffb25a" stopOpacity="0.75" /><stop offset="0.35" stopColor="#ff7a3a" stopOpacity="0.32" /><stop offset="1" stopColor="#ff6a3a" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="qsw-sun-gold" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stopColor="#fff0b8" stopOpacity="0.95" /><stop offset="0.3" stopColor="#ffd070" stopOpacity="0.5" /><stop offset="1" stopColor="#ffb050" stopOpacity="0" />
    </radialGradient>
    <linearGradient id="qsw-shaft" x1="1" y1="0" x2="0" y2="0">
      <stop offset="0" stopColor="#ffb870" stopOpacity="0.32" /><stop offset="1" stopColor="#ffb870" stopOpacity="0" />
    </linearGradient>
    <linearGradient id="qsw-dry-u" x1="0" y1={GROUND_Y - 30} x2="0" y2={LANE_H} gradientUnits="userSpaceOnUse">
      <stop offset="0" stopColor="#806043" /><stop offset="0.35" stopColor="#64482f" /><stop offset="1" stopColor="#33241a" />
    </linearGradient>
    <linearGradient id="qsw-bank-u" x1="0" y1={GROUND_Y} x2="0" y2={LANE_H} gradientUnits="userSpaceOnUse">
      <stop offset="0" stopColor="#6e5038" /><stop offset="0.4" stopColor="#553c29" /><stop offset="1" stopColor="#2c1f16" />
    </linearGradient>
    <linearGradient id="qsw-pit-u" x1="0" y1={PIT.y - 12} x2="0" y2={LANE_H} gradientUnits="userSpaceOnUse">
      <stop offset="0" stopColor="#4d3222" /><stop offset="0.25" stopColor="#3a2418" /><stop offset="1" stopColor="#1a0f09" />
    </linearGradient>
    <linearGradient id="qsw-pitedge" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stopColor="#140a05" stopOpacity="0.7" /><stop offset="0.12" stopColor="#140a05" stopOpacity="0" />
      <stop offset="0.88" stopColor="#140a05" stopOpacity="0" /><stop offset="1" stopColor="#140a05" stopOpacity="0.7" />
    </linearGradient>
    <radialGradient id="qsw-gloss" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stopColor="#d7a47a" stopOpacity="0.45" /><stop offset="1" stopColor="#d7a47a" stopOpacity="0" />
    </radialGradient>
  </>
);

// per-lane storm shade gradient (moves with stormX; ids are per lane because the lanes share one document)
const ShadeGrad: React.FC<{ id: string; t: number; k: number }> = ({ id, t, k }) => {
  const sx = stormX(t);
  return (
    <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={sx - 200} y1="0" x2={sx + 760} y2="0">
      <stop offset="0" stopColor="#1e1a1c" stopOpacity={0.85 * k} />
      <stop offset="0.25" stopColor="#2a2326" stopOpacity={0.72 * k} />
      <stop offset="0.6" stopColor="#2c2630" stopOpacity={0.35 * k} />
      <stop offset="1" stopColor="#2c2630" stopOpacity={0.08 * k} />
    </linearGradient>
  );
};

// ---------------------------------------------------------------- the branch
const Branch: React.FC<{ who: Who; t: number; g: number }> = ({ who, t, g }) => {
  const snapped = branchSnapped(who, t);
  const col = mix("#2a1f1a", "#4a3226", g), hi = mix("#5a463a", "#c89060", g);
  const end = snapped ? BRANCH_BREAK_F : 1;
  // sway (tiny) + after the snap the stub whips up and settles
  const sway = 1.2 * noise1(t / 40, 3) + (snapped ? -9 * Math.exp(-(t - B.BRANCH_SNAP) / 9) * Math.cos((t - B.BRANCH_SNAP) * 0.7) : 0);
  const pull = branchPull(who, t);
  const N = 12, pts: [number, number][] = [];
  for (let i = 0; i <= N; i++) { const f = (i / N) * end, [x, y] = branchPt(f); pts.push([x, y + (sway + pull) * f * f]); }
  const width = (f: number) => lerp(11, 2.5, f);
  const top: string[] = [], bot: string[] = [];
  pts.forEach(([x, y], i) => { const w = width((i / N) * end) / 2; top.push(`${f1(x)} ${f1(y - w)}`); bot.unshift(`${f1(x)} ${f1(y + w)}`); });
  const d = `M${top.join(" L")} L${bot.join(" L")} Z`;
  const at = (f: number) => pts[Math.min(N, Math.round((f / end) * N))];
  const twigs: [number, number, number][] = [[0.3, -28, -16], [0.62, 18, -20], [0.8, -22, 12], [0.92, -16, -12]];
  const last = pts[N];
  return (
    <g>
      <path d={d} fill={col} />
      <path d={`M${pts.slice(0, N - 2).map(([x, y], i) => `${f1(x)} ${f1(y - width((i / N) * end) / 2 + 0.8)}`).join(" L")}`} fill="none" stroke={hi} strokeWidth={1.2} opacity={0.6} />
      {twigs.filter(([f]) => f < end).map(([f, dx, dy], i) => { const p = at(f); return <path key={i} d={`M${f1(p[0])} ${f1(p[1])} q${dx * 0.4} ${dy * 0.7} ${dx} ${dy}`} stroke={col} strokeWidth={2.2} fill="none" strokeLinecap="round" />; })}
      {snapped && <path d={`M${f1(last[0] + 1)} ${f1(last[1] - 4)} l-7 1 l4 2 l-6 2 l5 1 l-4 3 l8 -1 Z`} fill={mix("#c8a884", "#f0d0a0", g)} />}
    </g>
  );
};

const Root: React.FC<{ g: number }> = ({ g }) => {
  const col = mix("#2e221b", "#4e3628", g), hi = mix("#6a5242", "#d8a070", g);
  // a gnarled loop sticking out of the bank: up out of the ground, a hooked knuckle at ROOT, back into the ground
  const d = `M${ROOT.x - 14} ${GROUND_Y + 2} C${ROOT.x - 14} ${ROOT.y + 2} ${ROOT.x - 6} ${ROOT.y - 6} ${ROOT.x + 2} ${ROOT.y - 4} C${ROOT.x + 12} ${ROOT.y - 2} ${ROOT.x + 14} ${ROOT.y + 8} ${ROOT.x + 20} ${GROUND_Y + 1}`;
  return (
    <g>
      <path d={d} fill="none" stroke={col} strokeWidth={6} strokeLinecap="round" />
      <path d={d} fill="none" stroke={hi} strokeWidth={1.2} strokeLinecap="round" opacity={0.6} transform="translate(-0.5 -2)" />
      <path d={`M${ROOT.x + 2} ${ROOT.y - 4} l6 -8`} stroke={col} strokeWidth={2.5} strokeLinecap="round" />
    </g>
  );
};

// ---------------------------------------------------------------- WorldBack
export const WorldBack: React.FC<{ who: Who; t: number }> = ({ who, t }) => {
  const g = goldAt(t), k = stormShade(t), sid = `qsw-shade-${who}`;
  const lane = { ego: 0, panic: 1, discipline: 2, overthinking: 3 }[who];
  const tw = (i: number) => 0.35 + 0.35 * (0.5 + 0.5 * noise1(t / 18 + i * 3.7, 9));
  const wood = mix("#20181a", "#3e2a22", g);
  return (
    <g>
      <defs><ShadeGrad id={sid} t={t} k={k} /></defs>
      {/* sky */}
      <rect width={1080} height={LANE_H} fill="url(#qsw-sky)" />
      {g > 0 && <rect width={1080} height={LANE_H} fill="url(#qsw-sky-gold)" opacity={g} />}
      {STARS.map((s) => <circle key={s.s} cx={s.x} cy={s.y} r={s.r} fill="#e8e4ff" opacity={tw(s.s + lane) * (1 - g) * (1 - 0.7 * k)} />)}
      {/* sun glow + light shafts (the Varkyn lamp-shaft feel) */}
      <ellipse cx={SUN.x} cy={SUN.y} rx={420} ry={240} fill="url(#qsw-sun)" opacity={1 - 0.5 * g} />
      {g > 0 && <ellipse cx={SUN.x - 40} cy={SUN.y - 10} rx={620} ry={330} fill="url(#qsw-sun-gold)" opacity={g} />}
      <circle cx={SUN.x} cy={SUN.y} r={34} fill={mix("#ffb466", "#fff2c4", g)} opacity={0.85} />
      <g opacity={0.55 + 0.45 * g}>
        {[[0.32, 70], [0.2, 46], [0.09, 60], [-0.03, 36]].map(([a, w], i) => {
          const L = 1150, x2 = SUN.x - L * Math.cos(a), y2 = SUN.y - L * Math.sin(a), nx = Math.sin(a) * w, ny = Math.cos(a) * w;
          return <path key={i} d={`M${SUN.x} ${SUN.y} L${f1(x2 - nx)} ${f1(y2 + ny)} L${f1(x2 + nx)} ${f1(y2 - ny)} Z`} fill="url(#qsw-shaft)" opacity={0.45 + 0.2 * noise1(t / 50 + i, 4)} />;
        })}
      </g>
      {/* far dunes */}
      <path d={FAR_A} fill={mix("#271c3a", "#7a5466", g)} />
      <path d={FAR_A} fill="none" stroke={mix("#6a3e58", "#ffd08a", g)} strokeWidth={1} opacity={0.5} />
      <path d={FAR_B} fill={mix("#3a2836", "#94664e", g)} />
      <path d={FAR_B} fill="none" stroke={mix("#8a4e4e", "#ffcf8a", g)} strokeWidth={1} opacity={0.45} />
      {/* the dead tree */}
      <path d={TRUNK} fill={wood} />
      {LIMBS.map((d, i) => <path key={i} d={d} fill="none" stroke={wood} strokeWidth={i < 2 ? 4 : 2.5} strokeLinecap="round" />)}
      <path d="M1016 120 C1018 170 1020 210 1021 246" stroke={mix("#5a3e32", "#e0a46a", g)} strokeWidth={1.4} fill="none" opacity={0.55} />
      {who === "overthinking" && <Branch who={who} t={t} g={g} />}
      {/* back lip of the pit (wet, darker) between the two dry edges */}
      <path d={`M${PIT.x0 - 6} ${GROUND_Y} Q${(PIT.x0 + PIT.x1) / 2} ${PIT.y - 9} ${PIT.x1 + 6} ${GROUND_Y} L${PIT.x1 + 6} ${PIT.y + 4} L${PIT.x0 - 6} ${PIT.y + 4} Z`} fill={mix("#3b281e", "#6a4a32", g)} />
      {/* dry ground left + dune, and the firm bank right */}
      <path d={LEFT_GROUND} fill="url(#qsw-dry-u)" />
      <path d={LEFT_TOP} fill="none" stroke={mix("#b08a5e", "#ffd49a", g)} strokeWidth={2} opacity={0.75} />
      <path d={BANK} fill="url(#qsw-bank-u)" />
      <path d={BANK_TOP} fill="none" stroke={mix("#a07c58", "#ffcf90", g)} strokeWidth={2} opacity={0.7} />
      {[[840, 6], [905, 12], [970, 4], [1035, 9]].map(([x, d], i) => <path key={i} d={`M${x} ${GROUND_Y + 1} l${3 - d / 3} ${5 + d / 2} l4 3 l-2 ${d / 2}`} stroke="#22170f" strokeWidth={1} fill="none" opacity={0.7} />)}
      {STRATA.map((s, i) => <path key={i} d={`M${f1(s.x0)} ${f1(s.y)} q${f1(s.len / 2)} ${f1(1.5 - 3 * hash(i))} ${f1(s.len)} 0`} stroke="#2a1d14" strokeWidth={1} fill="none" opacity={s.o} />)}
      {PEBBLES.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={p.r} fill={i % 3 ? "#2a1e15" : "#8a6c50"} opacity={0.5} />)}
      {TUFTS.map((x, i) => (
        <g key={i} stroke={mix("#4a3a2a", "#a0784a", g)} strokeWidth={1.4} strokeLinecap="round" fill="none">
          {[-7, -3, 0, 4, 8].map((dx, j) => <path key={j} d={`M${f1(x + dx * 0.4)} ${GROUND_Y + 1} q${f1(dx * 0.6)} -6 ${f1(dx * 1.2 + 1.5 * noise1(t / 25 + i + j, 2))} -${8 + ((i + j) % 3) * 3}`} />)}
        </g>
      ))}
      <Root g={g} />
      {/* storm shade ahead of the wall (darker + desaturated) */}
      {k > 0.001 && <rect width={1080} height={LANE_H} fill={`url(#${sid})`} />}
      {/* after-storm warm wash on the ground */}
      {g > 0 && <rect y={GROUND_Y - 30} width={1080} height={LANE_H - GROUND_Y + 30} fill="#ffb456" opacity={0.12 * g} style={{ mixBlendMode: "screen" }} />}
    </g>
  );
};

// ---------------------------------------------------------------- SandFront
const surfaceY = (x: number, t: number, r: Ring, quiet: number) => {
  let y = PIT.y + 1.3 * noise1(x / 60 + t / 45, 5) + 0.8 * Math.sin(x * 0.045 - t * 0.06);
  if (r.on > 0) {
    const dx = Math.abs(x - r.x), s = (dx - r.hw) / 22;
    const bulge = (4 + 0.06 * r.depth) * r.on; // collar mound around the body, grows with the sink depth
    if (s < 1) y -= bulge * (s <= 0 ? 1 : 0.5 + 0.5 * Math.cos(Math.PI * s));
    if (dx > r.hw) { // outward ripples
      const dd = dx - r.hw;
      y += (0.8 + 2.6 * r.agit) * r.on * Math.sin(dd * 0.16 - t * (0.25 + 0.3 * r.agit)) * Math.exp(-dd / (60 + 110 * r.agit));
    }
  }
  return lerp(y, PIT.y + 0.6 * Math.sin(x * 0.045 - t * 0.05), quiet);
};

export const SandFront: React.FC<{ who: Who; t: number }> = ({ who, t }) => {
  const g = goldAt(t), k = stormShade(t), sid = `qsw-shade-${who}`;
  const r = sandRing(who, t);
  // PANIC after going under: the surface closes, ripples die away
  const quiet = who === "panic" ? u(t, B.panicUnder + 20, B.panicUnder + 110) : 0;
  const pts: [number, number][] = [];
  for (let x = PIT.x0 - 2; x <= PIT.x1 + 3; x += 5) pts.push([x, surfaceY(x, t, r, quiet)]);
  const top = pts.map(([x, y], i) => `${i ? "L" : "M"}${x} ${f1(y)}`).join(" ");
  const xe = pts[pts.length - 1][0];
  const fill = `${top} L${xe} ${LANE_H} L${PIT.x0 - 2} ${LANE_H} Z`;
  const cy = PIT.y - (4 + 0.06 * r.depth) + 1.5;
  // bubbles where PANIC went under
  const bubbles = who === "panic" && t >= B.panicUnder - 5 && t < B.panicUnder + 120
    ? [0, 1, 2, 3, 4, 5].map((i) => {
      const t0 = B.panicUnder - 5 + i * 17 + hash(i) * 8, a = (t - t0) / 14;
      if (a < 0 || a > 1) return null;
      const bx = LAND_X - 14 + hash(i + 4) * 28, br = (2 + 3 * hash(i + 9)) * (0.5 + a);
      return <g key={i} opacity={1 - a * a}><circle cx={f1(bx)} cy={f1(PIT.y - br * 0.6)} r={f1(br)} fill="#3a2418" stroke="#c09a74" strokeWidth={1} /><circle cx={f1(bx - br * 0.3)} cy={f1(PIT.y - br)} r={f1(br * 0.25)} fill="#e0c0a0" opacity={0.7} /></g>;
    })
    : null;
  // ambient slow mud bubbles (tiny domes) for life
  const amb = [0, 1, 2].map((i) => {
    const per = 70 + i * 23, ph = ((t + i * 41) % per) / per, cyc = Math.floor((t + i * 41) / per);
    const bx = PIT.x0 + 40 + hash(cyc * 3.3 + i) * (PIT.x1 - PIT.x0 - 80);
    if (Math.abs(bx - r.x) < r.hw + 30 || ph > 0.35) return null;
    const a = ph / 0.35, br = 3 + 3 * a;
    return <path key={i} d={`M${f1(bx - br)} ${PIT.y + 1} Q${f1(bx)} ${f1(PIT.y + 1 - br * 1.4)} ${f1(bx + br)} ${PIT.y + 1}`} fill="#5a3c2a" stroke="#a88060" strokeWidth={0.8} opacity={(1 - a) * (1 - quiet * 0.5)} />;
  });
  // EGO buried: the storm leaves a dune mound over his spot
  const mh = who === "ego" ? 30 * ease.out(u(t, B.egoBuried - 10, STORM_PASS)) : 0;
  const moundTop = `M${LAND_X - 150} ${PIT.y + 2} C${LAND_X - 90} ${f1(PIT.y + 2 - mh * 0.2)} ${LAND_X - 60} ${f1(PIT.y - mh)} ${LAND_X} ${f1(PIT.y - mh)} C${LAND_X + 60} ${f1(PIT.y - mh)} ${LAND_X + 90} ${f1(PIT.y + 2 - mh * 0.15)} ${LAND_X + 150} ${PIT.y + 2}`;
  // gloss highlights drift slowly on the wet surface
  const gl = [0, 1, 2].map((i) => {
    const x = PIT.x0 + 60 + ((i * 160 + t * (0.25 + i * 0.08)) % (PIT.x1 - PIT.x0 - 120));
    return <ellipse key={i} cx={f1(x)} cy={PIT.y + 9 + i * 4} rx={46 - i * 8} ry={3.2} fill="url(#qsw-gloss)" opacity={0.8 - 0.25 * i} />;
  });
  return (
    <g>
      {/* wet pit body (opaque) from the surface down */}
      <path d={fill} fill="url(#qsw-pit-u)" />
      <rect x={PIT.x0 - 2} y={PIT.y + 4} width={PIT.x1 - PIT.x0 + 4} height={LANE_H} fill="url(#qsw-pitedge)" />
      {/* the bowl walls: dry sand wedges at both edges of the cross-section */}
      <path d={`M${PIT.x0 - 3} ${GROUND_Y} L${PIT.x0 + 4} ${PIT.y + 2} Q${PIT.x0 + 26} ${PIT.y + 28} ${PIT.x0 + 52} ${LANE_H} L${PIT.x0 - 3} ${LANE_H} Z`} fill="url(#qsw-dry-u)" />
      <path d={`M${PIT.x0 + 4} ${PIT.y + 2} Q${PIT.x0 + 26} ${PIT.y + 28} ${PIT.x0 + 52} ${LANE_H}`} stroke="#1a0f08" strokeWidth={2} fill="none" opacity={0.55} />
      <path d={`M${PIT.x1 + 3} ${GROUND_Y} L${PIT.x1 - 6} ${PIT.y + 2} Q${PIT.x1 - 30} ${PIT.y + 30} ${PIT.x1 - 50} ${LANE_H} L${PIT.x1 + 3} ${LANE_H} Z`} fill="url(#qsw-bank-u)" />
      <path d={`M${PIT.x1 - 6} ${PIT.y + 2} Q${PIT.x1 - 30} ${PIT.y + 30} ${PIT.x1 - 50} ${LANE_H}`} stroke="#1a0f08" strokeWidth={2} fill="none" opacity={0.55} />
      {/* wet sheen: the lit surface line + drifting gloss */}
      {gl}
      <path d={top} fill="none" stroke={mix("#b88c64", "#ffd9a0", g)} strokeWidth={2} opacity={0.85} />
      <path d={top} fill="none" stroke="#f2d2aa" strokeWidth={0.8} opacity={0.35} transform="translate(0 3)" strokeDasharray="30 18 8 22" />
      {/* collar ring around the body */}
      {r.on > 0.01 && (
        <g opacity={r.on}>
          <path d={`M${f1(r.x - r.hw - 6)} ${f1(cy)} A${f1(r.hw + 6)} 5 0 0 0 ${f1(r.x + r.hw + 6)} ${f1(cy)}`} fill="none" stroke="#e0b88c" strokeWidth={1.6} opacity={0.7} />
          <path d={`M${f1(r.x - r.hw - 14)} ${f1(cy + 5)} A${f1(r.hw + 14)} 6 0 0 0 ${f1(r.x + r.hw + 14)} ${f1(cy + 5)}`} fill="none" stroke="#21140c" strokeWidth={1.4} opacity={0.5} />
          {r.agit > 0.6 && [0, 1, 2, 3].map((i) => {
            const side = i % 2 ? 1 : -1, ph = ((t * 0.9 + i * 7) % 16) / 16;
            return <circle key={i} cx={f1(r.x + side * (r.hw + 6 + 14 * ph))} cy={f1(cy - 10 * Math.sin(Math.PI * ph))} r={2.2} fill="#4a3020" stroke="#a07a58" strokeWidth={0.6} opacity={1 - ph} />;
          })}
        </g>
      )}
      {bubbles}
      {amb}
      {/* shade + gold wash on the sand only (never over the figures) */}
      {k > 0.001 && <path d={fill} fill={`url(#${sid})`} />}
      {g > 0 && <path d={fill} fill="#ffb456" opacity={0.1 * g} style={{ mixBlendMode: "screen" }} />}
      {mh > 0.5 && (
        <g>
          <path d={moundTop + " Z"} fill={mix("#7c5d40", "#c89a64", g)} />
          <path d={moundTop} fill="none" stroke={mix("#b08a5e", "#ffe0a8", g)} strokeWidth={2} opacity={0.8} />
        </g>
      )}
    </g>
  );
};
