// SAME SALARY. TWO COUPLES.  WORLD layer (agent WORLD). Every component is a pure function of { lane, t } in LANE-LOCAL coords
// (1080 x 800, floor y 700). Layer order (scene.tsx): WorldBack -> BucketBack -> CoinPile -> BucketFront -> CoinStreams -> figures
// -> held props -> WorldFront. Everything uses tt = loopT(t), so frame 659 matches frame 0 (no car, no extra bags, no tape, dashed
// house, dusk window).
//
//  WorldBack   : back wall + floor, the lane spotlight (earn cold red -> dims on the drop; fix warm amber -> blooms gold), window
//                (dusk / NIGHT + moon), door (swings open onto the night), the dream house (dashed -> real + lit / fades away),
//                floor reflection, the target props (takeout bag(s), stool + phone, coffee cup, the car), the bucket stand legs,
//                the BILLS crate and the tap.
//  BucketBack  : the back glass of the bucket (inner volume, back rim arc, inner bottom) + the falling car key (EARN).
//  BucketFront : front glass, base slab, the stand hoop, rim, highlights, "OUR MONEY", holes (+ the NEW CAR crack), tape patches,
//                the counter plate.
//  WorldFront  : the prop labels (pop at LABEL_POP), front haze, the EARN drop dimming, the FIX gold bloom, vignette, panel edges.
import React from "react";
import {
  LaneId, loopT, FLOOR_Y, DOOR, WINDOW, DREAM, BUCKET, halfW, levelY, PLATE, BILLS, HOLES, HoleId, holeX, PROPS, CAR_KEY_DROP,
  CAR_CRACK, PLUG, TAPE_WORD, holeExists, CUP_PICK, CUP_DOWN, LABEL_POP, nightAt, doorOpenAt, moneyAt, fmt$, sm, B, DROP, RED, GOLD,
  WARM, WHITE, GLASS, NIGHT, SANS, LANE_W, LANE_H,
} from "./tl";

type WP = { lane: LaneId; t: number };
const BG = "#0b0b0e";
const cl = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
const f1 = (n: number) => (Math.round(n * 10) / 10).toString();
const hash = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const eOut = (u: number) => 1 - Math.pow(1 - cl(u), 3);
const EARN_RED = "#ff4338";
const laneTint = (lane: LaneId) => (lane === "earn" ? EARN_RED : WARM);
const F = FLOOR_Y;
const CX = BUCKET.cx;
const scaleAt = (x: number, y: number, s: number) => (Math.abs(s - 1) < 1e-4 ? undefined : `translate(${f1(x)} ${f1(y)}) scale(${Math.max(0.001, s).toFixed(4)}) translate(${f1(-x)} ${f1(-y)})`);

/** spotlight state: a = intensity, gold = warm->gold mix (FIX after the drop), w = width factor */
function spot(lane: LaneId, tt: number) {
  if (lane === "earn") { const u = sm(DROP, DROP + 30, tt); return { a: lerp(1, 0.1, u), gold: 0, w: lerp(1, 0.8, u) }; }
  const u = sm(DROP, DROP + 26, tt);
  return { a: lerp(1, 1.3, u), gold: u, w: lerp(1, 1.18, u) };
}

// =====================================================================================================================
// DEFS
// =====================================================================================================================
const lg = (id: string, stops: [number, string, number][], v = true) => (
  <linearGradient id={id} x1="0" y1="0" x2={v ? "0" : "1"} y2={v ? "1" : "0"}>{stops.map(([o, c, a], i) => <stop key={i} offset={o} stopColor={c} stopOpacity={a} />)}</linearGradient>
);
const rg = (id: string, stops: [number, string, number][]) => (
  <radialGradient id={id}>{stops.map(([o, c, a], i) => <stop key={i} offset={o} stopColor={c} stopOpacity={a} />)}</radialGradient>
);
const LIGHTS: [string, string][] = [["earn", EARN_RED], ["fix", WARM], ["gold", GOLD]];
export const SSWorldDefs: React.FC = () => (
  <defs>
    {LIGHTS.map(([k, c]) => (
      <React.Fragment key={k}>
        {lg(`ssw-cone-${k}`, [[0, c, 0.5], [0.4, c, 0.16], [1, c, 0.02]])}
        {rg(`ssw-haze-${k}`, [[0, c, 0.2], [0.55, c, 0.07], [1, c, 0]])}
        {rg(`ssw-pool-${k}`, [[0, c, 0.55], [0.5, c, 0.17], [1, c, 0]])}
      </React.Fragment>
    ))}
    {lg("ssw-wall", [[0, "#101014", 1], [0.7, "#141318", 1], [1, "#18171c", 1]])}
    {lg("ssw-floor", [[0, "#1c1b21", 1], [0.25, "#141318", 1], [1, "#0b0b0e", 1]])}
    {lg("ssw-dusk", [[0, "#26365a", 1], [0.55, "#6b5d78", 1], [0.85, "#c98a6a", 1], [1, "#e6a771", 1]])}
    {lg("ssw-night", [[0, "#0b1430", 1], [0.7, NIGHT, 1], [1, "#24366a", 1]])}
    {lg("ssw-doorwood", [[0, "#3b2c21", 1], [1, "#221812", 1]], false)}
    {lg("ssw-frame", [[0, "#2e2924", 1], [1, "#1d1915", 1]])}
    {/* glass: fresnel (edges denser) across the bucket width */}
    <linearGradient id="ssw-glass-f" gradientUnits="userSpaceOnUse" x1={CX - 162} y1={0} x2={CX + 162} y2={0}>
      <stop offset={0} stopColor={GLASS} stopOpacity={0.34} /><stop offset={0.07} stopColor={GLASS} stopOpacity={0.13} />
      <stop offset={0.22} stopColor={GLASS} stopOpacity={0.035} /><stop offset={0.78} stopColor={GLASS} stopOpacity={0.035} />
      <stop offset={0.93} stopColor={GLASS} stopOpacity={0.12} /><stop offset={1} stopColor={GLASS} stopOpacity={0.3} />
    </linearGradient>
    <linearGradient id="ssw-glass-b" gradientUnits="userSpaceOnUse" x1={CX - 160} y1={0} x2={CX + 160} y2={0}>
      <stop offset={0} stopColor={GLASS} stopOpacity={0.16} /><stop offset={0.15} stopColor={GLASS} stopOpacity={0.05} />
      <stop offset={0.85} stopColor={GLASS} stopOpacity={0.05} /><stop offset={1} stopColor={GLASS} stopOpacity={0.15} />
    </linearGradient>
    <linearGradient id="ssw-inner" gradientUnits="userSpaceOnUse" x1={0} y1={BUCKET.rimY} x2={0} y2={BUCKET.baseY}>
      <stop offset={0} stopColor="#0d1320" stopOpacity={0.15} /><stop offset={1} stopColor="#0a0f18" stopOpacity={0.45} />
    </linearGradient>
    {lg("ssw-spec", [[0, "#ffffff", 0], [0.12, "#ffffff", 0.5], [0.6, "#ffffff", 0.22], [1, "#ffffff", 0]])}
    {lg("ssw-metal", [[0, "#5d5f66", 1], [0.35, "#d9dbe0", 1], [0.6, "#8a8d95", 1], [1, "#2c2e33", 1]], false)}
    {lg("ssw-metal-v", [[0, "#e4e6ea", 1], [0.5, "#8d9098", 1], [1, "#3a3c42", 1]])}
    {lg("ssw-crate", [[0, "#6e4d2f", 1], [1, "#40291a", 1]])}
    {lg("ssw-kraft", [[0, "#c39a64", 1], [1, "#8c6439", 1]])}
    {lg("ssw-kraft-side", [[0, "#9b744a", 1], [1, "#6a4a2a", 1]])}
    {lg("ssw-wood", [[0, "#8a6440", 1], [1, "#5a3e25", 1]])}
    {lg("ssw-cup", [[0, "#f3f0ea", 1], [1, "#c9c4bb", 1]], false)}
    {lg("ssw-tape", [[0, "#b9b8b3", 1], [0.5, "#a4a39e", 1], [1, "#8d8c88", 1]])}
    {lg("ssw-car", [[0, "#9aa0ab", 1], [0.35, "#5f6570", 1], [0.7, "#363a42", 1], [1, "#1a1c21", 1]])}
    {lg("ssw-carglass", [[0, "#3c4658", 1], [1, "#0f131b", 1]])}
    {lg("ssw-plate", [[0, "#17171c", 1], [1, "#060608", 1]])}
    {lg("ssw-housewall", [[0, "#7a5c3c", 1], [1, "#3e2d1d", 1]])}
    {lg("ssw-houseroof", [[0, "#3a2f27", 1], [1, "#1a1511", 1]])}
    {lg("ssw-housewin", [[0, "#fff3c8", 1], [1, "#ffae45", 1]])}
    {rg("ssw-winglow", [[0, "#ffc46b", 0.6], [1, "#ffc46b", 0]])}
    {rg("ssw-halo", [[0, GOLD, 0.5], [0.5, WARM, 0.16], [1, WARM, 0]])}
    {rg("ssw-phoneglow", [[0, "#9fd4ff", 0.6], [1, "#5aa8ff", 0]])}
    {rg("ssw-shadow", [[0, "#000", 0.8], [1, "#000", 0]])}
    {rg("ssw-headlight", [[0, "#fffbe8", 0.9], [0.4, "#fff2c0", 0.3], [1, "#fff2c0", 0]])}
    <radialGradient id="ssw-vig" cx="0.5" cy="0.47" r="0.72"><stop offset="0.55" stopColor={BG} stopOpacity={0} /><stop offset="1" stopColor={BG} stopOpacity={0.85} /></radialGradient>
    <radialGradient id="ssw-dim" cx="0.55" cy="0.55" r="0.75"><stop offset="0" stopColor={BG} stopOpacity={0.35} /><stop offset="1" stopColor={BG} stopOpacity={0.9} /></radialGradient>
    {lg("ssw-refl-fade", [[0, "#fff", 1], [1, "#fff", 0]])}
    <mask id="ssw-refl-mask" maskUnits="userSpaceOnUse" x={0} y={F} width={LANE_W} height={LANE_H - F}>
      <rect x={0} y={F + 2} width={LANE_W} height={90} fill="url(#ssw-refl-fade)" />
    </mask>
    <filter id="ssw-glow" x="-40%" y="-80%" width="180%" height="260%"><feGaussianBlur stdDeviation="7" /></filter>
    <filter id="ssw-glow-s" x="-40%" y="-80%" width="180%" height="260%"><feGaussianBlur stdDeviation="3" /></filter>
    <filter id="ssw-blur-l" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="16" /></filter>
  </defs>
);

// =====================================================================================================================
// STAGE: wall, floor, light
// =====================================================================================================================
const WallFloor: React.FC<{ lane: LaneId; tt: number }> = ({ lane, tt }) => {
  const s = spot(lane, tt);
  return (
    <g>
      <rect x={0} y={0} width={LANE_W} height={LANE_H} fill={BG} />
      <rect x={0} y={0} width={LANE_W} height={F} fill="url(#ssw-wall)" />
      {/* light falling on the back wall behind the bucket */}
      <ellipse cx={CX} cy={420} rx={560 * s.w} ry={400} fill={`url(#ssw-haze-${lane})`} opacity={s.a * (1 - s.gold)} />
      {s.gold > 0 && <ellipse cx={CX} cy={400} rx={620 * s.w} ry={440} fill="url(#ssw-haze-gold)" opacity={s.a * s.gold} />}
      {/* skirting board */}
      <rect x={0} y={F - 16} width={LANE_W} height={16} fill="#121116" />
      <line x1={0} y1={F - 16} x2={LANE_W} y2={F - 16} stroke="#ffffff" strokeOpacity={0.06} strokeWidth={2} />
      {/* floor */}
      <rect x={0} y={F} width={LANE_W} height={LANE_H - F} fill="url(#ssw-floor)" />
      {[0, 1, 2, 3].map((i) => <line key={i} x1={0} y1={F + 14 + i * i * 9} x2={LANE_W} y2={F + 14 + i * i * 9} stroke="#000" strokeOpacity={0.25} strokeWidth={1.2} />)}
    </g>
  );
};
const Cones: React.FC<{ lane: LaneId; tt: number }> = ({ lane, tt }) => {
  const s = spot(lane, tt);
  const cone = (w0: number, w1: number, op: number, grad: string, k: string) => (
    <polygon key={k} points={`${f1(CX - w0 / 2)},-40 ${f1(CX + w0 / 2)},-40 ${f1(CX + w1 / 2)},${F + 30} ${f1(CX - w1 / 2)},${F + 30}`} fill={`url(#${grad})`} opacity={op} />
  );
  const set = (g: string, a: number) => [cone(150 * s.w, 1100 * s.w, 0.42 * a, g, g + 1), cone(110 * s.w, 780 * s.w, 0.45 * a, g, g + 2), cone(70 * s.w, 470 * s.w, 0.5 * a, g, g + 3)];
  const k = lane === "earn" ? "earn" : "fix";
  return (
    <g>
      {set(`ssw-cone-${k}`, s.a * (1 - s.gold))}
      {s.gold > 0 && set("ssw-cone-gold", s.a * s.gold)}
      {/* pool of light on the floor */}
      <ellipse cx={CX} cy={F + 14} rx={430 * s.w} ry={52} fill={`url(#ssw-pool-${k})`} opacity={0.9 * cl(s.a) * (1 - s.gold)} />
      {s.gold > 0 && <ellipse cx={CX} cy={F + 14} rx={470 * s.w} ry={58} fill="url(#ssw-pool-gold)" opacity={cl(s.a) * s.gold} />}
      {/* the lamp */}
      <ellipse cx={CX} cy={-6} rx={60 * s.w} ry={14} fill={lane === "earn" ? "#ffc0b8" : "#fff0cc"} opacity={0.85 * cl(s.a)} />
      <ellipse cx={CX} cy={-6} rx={150 * s.w} ry={36} fill={`url(#ssw-pool-${s.gold > 0.5 ? "gold" : k})`} opacity={0.9 * cl(s.a)} />
    </g>
  );
};

// =====================================================================================================================
// WINDOW + DOOR
// =====================================================================================================================
const STARS: [number, number, number][] = Array.from({ length: 14 }, (_, i) => [hash(i + 3), hash(i + 40), 0.8 + hash(i + 80) * 1.2]);
const Window: React.FC<WP & { tt: number }> = ({ lane, t, tt }) => {
  const n = nightAt(lane, t);
  const { x0, x1, y0, y1 } = WINDOW, w = x1 - x0, h = y1 - y0, mx = (x0 + x1) / 2, my = y0 + h * 0.42;
  const s = spot(lane, tt);
  const lit = lane === "earn" ? lerp(1, 0.55, 1 - s.a) : 1;
  return (
    <g>
      {/* soft light spilling around the window */}
      <ellipse cx={mx} cy={(y0 + y1) / 2} rx={180} ry={150} fill="url(#ssw-winglow)" opacity={0.22 * (1 - n) * lit} />
      <ellipse cx={mx} cy={(y0 + y1) / 2} rx={170} ry={140} fill="url(#ssw-phoneglow)" opacity={0.1 * n} />
      <rect x={x0 - 10} y={y0 - 10} width={w + 20} height={h + 20} rx={3} fill="url(#ssw-frame)" />
      <rect x={x0} y={y0} width={w} height={h} fill="url(#ssw-dusk)" opacity={lit} />
      <rect x={x0} y={y0} width={w} height={h} fill="url(#ssw-night)" opacity={n} />
      {n > 0 && (
        <g opacity={n}>
          {STARS.map(([a, b, r], i) => <circle key={i} cx={f1(x0 + 8 + a * (w - 16))} cy={f1(y0 + 8 + b * (h * 0.6))} r={f1(r)} fill="#e8eeff" opacity={0.75} />)}
          <circle cx={x1 - 44} cy={y0 + 42} r={30} fill="#f3eedb" opacity={0.18} filter="url(#ssw-glow-s)" />
          <circle cx={x1 - 44} cy={y0 + 42} r={17} fill="#f3eedb" />
          <circle cx={x1 - 36} cy={y0 + 37} r={15} fill={NIGHT} />
        </g>
      )}
      <polygon points={`${x0 + 14},${y1} ${x0 + 44},${y1} ${x0 + 120},${y0} ${x0 + 90},${y0}`} fill="#ffffff" opacity={0.05} />
      {/* far skyline at the bottom of the glass */}
      <path d={`M${x0},${y1} L${x0},${y1 - 18} L${x0 + 30},${y1 - 18} L${x0 + 30},${y1 - 34} L${x0 + 58},${y1 - 34} L${x0 + 58},${y1 - 14} L${x0 + 96},${y1 - 14} L${x0 + 96},${y1 - 28} L${x0 + 130},${y1 - 28} L${x0 + 130},${y1 - 12} L${x1},${y1 - 12} L${x1},${y1} Z`} fill="#0f1220" opacity={0.75} />
      {n > 0 && [[x0 + 36, y1 - 28], [x0 + 46, y1 - 22], [x0 + 104, y1 - 22], [x0 + 118, y1 - 20]].map(([a, b], i) => <rect key={i} x={a} y={b} width={4} height={4} fill="#ffd27a" opacity={0.8 * n} />)}
      {/* mullions + sill */}
      <rect x={mx - 3} y={y0} width={6} height={h} fill="#26221d" />
      <rect x={x0} y={my - 3} width={w} height={6} fill="#26221d" />
      <rect x={x0 - 18} y={y1 + 8} width={w + 36} height={10} rx={2} fill="#3a332c" />
      <rect x={x0 - 18} y={y1 + 8} width={w + 36} height={2} fill="#ffffff" opacity={0.08} />
    </g>
  );
};

const Door: React.FC<WP> = ({ lane, t }) => {
  const u = doorOpenAt(lane, t), th = (u * 74 * Math.PI) / 180, sn = Math.sin(th);
  const { x0, x1, top } = DOOR, w = x1 - x0;
  const fx = x0 + w * Math.cos(th), ft = top - 12 * sn, fb = F + 7 * sn;
  return (
    <g>
      {/* casing */}
      <rect x={x0 - 9} y={top - 9} width={w + 18} height={F - top + 9} fill="url(#ssw-frame)" />
      <rect x={x0 - 9} y={top - 9} width={w + 18} height={2} fill="#ffffff" opacity={0.07} />
      {/* outside: night */}
      {u > 0 && (
        <g>
          <rect x={x0} y={top} width={w} height={F - top} fill="url(#ssw-night)" />
          {STARS.slice(0, 7).map(([a, b, r], i) => <circle key={i} cx={f1(x0 + 8 + a * (w - 16))} cy={f1(top + 10 + b * 150)} r={f1(r)} fill="#e8eeff" opacity={0.7} />)}
          <rect x={x0} y={F - 48} width={w} height={48} fill="#090d18" />
          <circle cx={x0 + w * 0.7} cy={F - 92} r={3} fill="#ffe2a0" />
          <circle cx={x0 + w * 0.7} cy={F - 92} r={16} fill="#ffe2a0" opacity={0.18} />
          {/* cold night light falling into the room */}
          <polygon points={`${x0},${F} ${x1},${F} ${x1 + 150},${LANE_H} ${x0 + 20},${LANE_H}`} fill="#4a66b0" opacity={0.18 * u} />
        </g>
      )}
      {/* the leaf, hinged on the left, swinging into the room */}
      <polygon points={`${x0},${top} ${f1(fx)},${f1(ft)} ${f1(fx)},${f1(fb)} ${x0},${F}`} fill="url(#ssw-doorwood)" />
      {u < 0.95 && (
        <g opacity={1 - u}>
          {[[top + 26, top + 140], [top + 168, F - 30]].map(([a, b], i) => {
            const px0 = x0 + 18, px1 = x0 + 18 + (w - 36) * Math.cos(th);
            return <polygon key={i} points={`${f1(px0)},${a} ${f1(px1)},${f1(a - 10 * sn)} ${f1(px1)},${f1(b + 6 * sn)} ${f1(px0)},${b}`} fill="none" stroke="#0e0a07" strokeOpacity={0.55} strokeWidth={3} />;
          })}
        </g>
      )}
      <polygon points={`${f1(fx)},${f1(ft)} ${f1(fx + 7 * sn)},${f1(ft + 2)} ${f1(fx + 7 * sn)},${f1(fb - 2)} ${f1(fx)},${f1(fb)}`} fill="#4a382a" />
      <circle cx={f1(x0 + (w - 14) * Math.cos(th))} cy={F - 170} r={5.5} fill="#c9a050" />
      <circle cx={f1(x0 + (w - 14) * Math.cos(th) - 1.5)} cy={F - 171.5} r={2} fill="#fff1c0" opacity={0.7} />
    </g>
  );
};

// =====================================================================================================================
// DREAM HOUSE (back wall, top right)
// =====================================================================================================================
const DH = { eL: DREAM.x0, eR: DREAM.x1, eY: 178, px: (DREAM.x0 + DREAM.x1) / 2, py: DREAM.y0 + 4, wl: 722, wr: 978, base: DREAM.y1 };
const DH_DOOR = [828, 246, 872, DH.base] as const;
const DH_WINS = [[748, 202, 800, 244], [900, 202, 952, 244]] as const;
const DH_CHIM = [935, 104, 958] as const;
const roofY = (x: number) => DH.py + (Math.abs(x - DH.px) / (DH.eR - DH.px)) * (DH.eY - DH.py);
const DREAM_D = [
  `M${DH.eL},${DH.eY} L${DH.px},${DH.py} L${DH.eR},${DH.eY} Z`,
  `M${DH.wl},${DH.eY} L${DH.wl},${DH.base} L${DH.wr},${DH.base} L${DH.wr},${DH.eY}`,
  `M${DH_DOOR[0]},${DH.base} L${DH_DOOR[0]},${DH_DOOR[1]} L${DH_DOOR[2]},${DH_DOOR[1]} L${DH_DOOR[2]},${DH.base}`,
  ...DH_WINS.map((w) => `M${w[0]},${w[1]} H${w[2]} V${w[3]} H${w[0]} Z M${(w[0] + w[2]) / 2},${w[1]} V${w[3]} M${w[0]},${(w[1] + w[3]) / 2} H${w[2]}`),
  `M${DH_CHIM[0]},${f1(roofY(DH_CHIM[0]))} V${DH_CHIM[1]} H${DH_CHIM[2]} V${f1(roofY(DH_CHIM[2]))}`,
].join(" ");
const DreamHouse: React.FC<{ lane: LaneId; tt: number }> = ({ lane, tt }) => {
  const [r0, r1] = B.houseReal;
  if (lane === "earn") {
    const g = sm(r0, r1, tt);
    if (g >= 1) return null;
    return <path d={DREAM_D} transform={`translate(0 ${f1(10 * g)})`} fill="none" stroke="#e9e3d6" strokeOpacity={0.36 * (1 - g)} strokeWidth={3} strokeDasharray="11 9" strokeLinecap="round" strokeLinejoin="round" />;
  }
  const rise = sm(r0, r0 + 20, tt), dashOut = sm(r0 + 22, r1 + 10, tt);
  const lit = (a: number) => sm(a, a + 6, tt);
  const wl = [lit(r0 + 12), lit(r0 + 16)], dl = lit(r0 + 20), halo = sm(r0, r1, tt);
  const top = DH.base - (DH.base - DH.py + 30) * rise;
  return (
    <g>
      {halo > 0 && <ellipse cx={DH.px} cy={210} rx={300} ry={220} fill="url(#ssw-halo)" opacity={halo} />}
      {rise > 0 && (
        <g>
          <clipPath id="ssw-house-rise"><rect x={DH.eL - 20} y={top} width={DH.eR - DH.eL + 40} height={DH.base - top + 4} /></clipPath>
          <g clipPath="url(#ssw-house-rise)">
            <rect x={DH_CHIM[0]} y={DH_CHIM[1]} width={DH_CHIM[2] - DH_CHIM[0]} height={60} fill="#3a2e24" />
            <rect x={DH_CHIM[0] - 3} y={DH_CHIM[1] - 6} width={DH_CHIM[2] - DH_CHIM[0] + 6} height={7} fill="#4a3b2e" />
            <rect x={DH.wl} y={DH.eY - 4} width={DH.wr - DH.wl} height={DH.base - DH.eY + 4} fill="url(#ssw-housewall)" />
            {[200, 222, 266, 288].map((y) => <line key={y} x1={DH.wl} y1={y} x2={DH.wr} y2={y} stroke="#000" strokeOpacity={0.2} strokeWidth={1.5} />)}
            <polygon points={`${DH.eL},${DH.eY} ${DH.px},${DH.py} ${DH.eR},${DH.eY}`} fill="url(#ssw-houseroof)" />
            {[110, 140].map((y) => { const k = (y - DH.py) / (DH.eY - DH.py); return <line key={y} x1={DH.px - k * (DH.px - DH.eL)} y1={y} x2={DH.px + k * (DH.eR - DH.px)} y2={y} stroke="#000" strokeOpacity={0.3} strokeWidth={1.5} />; })}
            <polyline points={`${DH.eL},${DH.eY} ${DH.px},${DH.py} ${DH.eR},${DH.eY}`} fill="none" stroke={GOLD} strokeWidth={4} strokeLinejoin="round" strokeLinecap="round" />
            <line x1={DH.eL} y1={DH.eY} x2={DH.eR} y2={DH.eY} stroke="#000" strokeOpacity={0.5} strokeWidth={3} />
            {DH_WINS.map((w, i) => (
              <g key={i}>
                <rect x={w[0] - 4} y={w[1] - 4} width={w[2] - w[0] + 8} height={w[3] - w[1] + 8} fill="#1a130d" />
                <rect x={w[0]} y={w[1]} width={w[2] - w[0]} height={w[3] - w[1]} fill="#17120d" />
                <rect x={w[0]} y={w[1]} width={w[2] - w[0]} height={w[3] - w[1]} fill="url(#ssw-housewin)" opacity={wl[i]} />
                <line x1={(w[0] + w[2]) / 2} y1={w[1]} x2={(w[0] + w[2]) / 2} y2={w[3]} stroke="#1a130d" strokeWidth={3} />
                <line x1={w[0]} y1={(w[1] + w[3]) / 2} x2={w[2]} y2={(w[1] + w[3]) / 2} stroke="#1a130d" strokeWidth={3} />
                <rect x={w[0] - 6} y={w[3] + 3} width={w[2] - w[0] + 12} height={5} fill="#5a4630" />
              </g>
            ))}
            <rect x={DH_DOOR[0] - 4} y={DH_DOOR[1] - 4} width={DH_DOOR[2] - DH_DOOR[0] + 8} height={DH_DOOR[3] - DH_DOOR[1] + 4} fill="#1a130d" />
            <rect x={DH_DOOR[0]} y={DH_DOOR[1]} width={DH_DOOR[2] - DH_DOOR[0]} height={DH_DOOR[3] - DH_DOOR[1]} fill="#3a2a1c" />
            <rect x={DH_DOOR[0]} y={DH_DOOR[1]} width={DH_DOOR[2] - DH_DOOR[0]} height={DH_DOOR[3] - DH_DOOR[1]} fill="url(#ssw-housewin)" opacity={dl} />
            <circle cx={DH_DOOR[2] - 8} cy={DH_DOOR[1] + 40} r={3} fill="#5a3d1c" />
          </g>
          {DH_WINS.map((w, i) => <circle key={i} cx={(w[0] + w[2]) / 2} cy={(w[1] + w[3]) / 2} r={62} fill="url(#ssw-winglow)" opacity={wl[i]} />)}
          <circle cx={(DH_DOOR[0] + DH_DOOR[2]) / 2} cy={DH_DOOR[1] + 40} r={70} fill="url(#ssw-winglow)" opacity={dl} />
        </g>
      )}
      {dashOut < 1 && (
        <path d={DREAM_D} fill="none" stroke={rise > 0 ? GOLD : "#e9e3d6"} strokeOpacity={(rise > 0 ? 0.8 : 0.36) * (1 - dashOut)} strokeWidth={3} strokeDasharray="11 9" strokeLinecap="round" strokeLinejoin="round" />
      )}
    </g>
  );
};

// =====================================================================================================================
// PROPS
// =====================================================================================================================
/** a kraft delivery bag standing on y (bottom), centre x, with twisted paper handles and a stapled receipt */
const Bag: React.FC<{ x: number; y: number; rot?: number; shade?: number; sq?: number }> = ({ x, y, rot = 0, shade = 0, sq = 1 }) => {
  const { w, h } = PROPS.bag, hw = w / 2;
  return (
    <g transform={`translate(${f1(x)} ${f1(y)}) rotate(${f1(rot)}) scale(${(2 - sq).toFixed(3)} ${sq.toFixed(3)})`}>
      <ellipse cx={4} cy={1} rx={hw + 10} ry={5} fill="url(#ssw-shadow)" opacity={0.8} />
      {/* handles (behind the front panel) */}
      <path d={`M${-hw + 14},${-h + 2} C${-hw + 14},${-h - 26} ${-hw + 34},${-h - 26} ${-hw + 34},${-h + 2}`} fill="none" stroke="#7a5532" strokeWidth={4} />
      <path d={`M${hw - 30},${-h + 2} C${hw - 30},${-h - 24} ${hw - 10},${-h - 24} ${hw - 10},${-h + 2}`} fill="none" stroke="#8c6439" strokeWidth={4} />
      {/* side gusset */}
      <polygon points={`${hw},${-h} ${hw + 12},${-h + 4} ${hw + 12},0 ${hw},0`} fill="url(#ssw-kraft-side)" />
      <rect x={-hw} y={-h} width={w} height={h} fill="url(#ssw-kraft)" />
      {/* folded top + creases */}
      <rect x={-hw} y={-h} width={w} height={8} fill="#000" opacity={0.12} />
      <line x1={-hw} y1={-h + 8} x2={hw} y2={-h + 8} stroke="#f0d8b0" strokeOpacity={0.35} strokeWidth={1.2} />
      <line x1={-hw + 6} y1={-12} x2={hw - 6} y2={-12} stroke="#000" strokeOpacity={0.12} strokeWidth={1.5} />
      <line x1={hw - 4} y1={-h + 10} x2={hw - 8} y2={-4} stroke="#000" strokeOpacity={0.1} strokeWidth={1.5} />
      {/* receipt stapled at the top */}
      <rect x={-hw + 8} y={-h + 4} width={20} height={30} fill="#f3f0e8" transform={`rotate(-4 ${-hw + 18} ${-h + 18})`} />
      {[12, 17, 22].map((d) => <line key={d} x1={-hw + 11} y1={-h + 4 + d} x2={-hw + 25} y2={-h + 4 + d - 1} stroke="#555" strokeOpacity={0.5} strokeWidth={1.2} />)}
      {shade > 0 && <rect x={-hw} y={-h} width={w + 12} height={h} fill="#000" opacity={shade} />}
    </g>
  );
};
/** EARN only: extra delivery bags arriving one by one by the door (too tired to cook) */
const EXTRA_BAGS: { x: number; y: number; at: number; rot: number }[] = [
  { x: 264, y: F, at: 200, rot: 3 },
  { x: 230, y: F - 64, at: 238, rot: -4 },
  { x: 330, y: F, at: 284, rot: -2 },
  { x: 298, y: F - 64, at: 350, rot: 5 },
  { x: 262, y: F - 128, at: 416, rot: -3 },
];
const ExtraBags: React.FC<{ tt: number }> = ({ tt }) => (
  <g>
    {EXTRA_BAGS.map((b, i) => {
      const k = tt - b.at;
      if (k < 0) return null;
      const fall = cl(k / 6), y = b.y - 70 * (1 - fall * fall);
      const sq = k >= 6 && k < 12 ? 1 - 0.08 * Math.sin(((k - 6) / 6) * Math.PI) : 1;
      return <g key={i} opacity={cl(k / 3)}><Bag x={b.x} y={y} rot={b.rot} sq={sq} shade={0.08 * (i % 2)} /></g>;
    })}
  </g>
);

const Stool: React.FC<{ tt: number; lane?: LaneId }> = ({ tt, lane }) => {
  const phoneHeld = lane === "fix" && tt >= 162 && tt < 175; // castFix PHONE_HELD: she holds it then
  const { x, top, w } = PROPS.stool, hw = w / 2;
  const glow = 0.75 + 0.15 * Math.sin(tt * 0.21);
  return (
    <g>
      <ellipse cx={x + 4} cy={F + 1} rx={hw + 18} ry={6} fill="url(#ssw-shadow)" opacity={0.7} />
      {/* back legs */}
      <line x1={x - hw + 22} y1={top + 8} x2={x - hw + 18} y2={F - 4} stroke="#3e2a18" strokeWidth={6} strokeLinecap="round" />
      <line x1={x + hw - 22} y1={top + 8} x2={x + hw - 18} y2={F - 4} stroke="#3e2a18" strokeWidth={6} strokeLinecap="round" />
      {/* rung */}
      <line x1={x - hw + 10} y1={top + 62} x2={x + hw - 10} y2={top + 62} stroke="#5a3e25" strokeWidth={5} />
      {/* front legs */}
      <line x1={x - hw + 8} y1={top + 8} x2={x - hw - 2} y2={F} stroke="url(#ssw-wood)" strokeWidth={8} strokeLinecap="round" />
      <line x1={x + hw - 8} y1={top + 8} x2={x + hw + 2} y2={F} stroke="url(#ssw-wood)" strokeWidth={8} strokeLinecap="round" />
      {/* seat */}
      <ellipse cx={x} cy={top + 9} rx={hw + 2} ry={7} fill="#4a321d" />
      <rect x={x - hw - 2} y={top} width={w + 4} height={9} fill="url(#ssw-wood)" />
      <ellipse cx={x} cy={top} rx={hw + 2} ry={7} fill="#9a7048" />
      <ellipse cx={x - 8} cy={top - 1} rx={hw - 18} ry={3} fill="#ffffff" opacity={0.08} />
      {/* the phone lying screen up */}
      {!phoneHeld && <g>
      <ellipse cx={x} cy={top - 18} rx={56} ry={26} fill="url(#ssw-phoneglow)" opacity={0.55 * glow} />
      <polygon points={`${x - 30},${top - 3} ${x + 28},${top - 3} ${x + 30},${top + 1} ${x - 32},${top + 1}`} fill="#0a0a0c" />
      <polygon points={`${x - 26},${top - 9} ${x + 26},${top - 9} ${x + 28},${top - 3} ${x - 30},${top - 3}`} fill="#1b2a44" stroke="#2a2a30" strokeWidth={1.5} />
      {[0, 1, 2, 3, 4].map((i) => [0, 1].map((r) => (
        <rect key={`${i}-${r}`} x={f1(x - 22 + i * 9.5 - r * 1.5)} y={f1(top - 8 + r * 3)} width={6} height={2.2} rx={0.8}
          fill={["#ff5a5f", "#5ac8fa", "#ffd60a", "#34c759", "#bf5af2"][(i + r * 2) % 5]} opacity={0.9} />
      )))}
      </g>}
    </g>
  );
};

const Cup: React.FC<{ lane: LaneId; tt: number }> = ({ lane, tt }) => {
  if (lane === "fix" && tt >= CUP_PICK && tt < CUP_DOWN) return null;
  const { x, h } = PROPS.cup;
  const b0 = 13, b1 = 18;
  return (
    <g>
      <ellipse cx={x + 3} cy={F + 1} rx={26} ry={4.5} fill="url(#ssw-shadow)" opacity={0.8} />
      <polygon points={`${x - b0},${F} ${x + b0},${F} ${x + b1},${F - h + 8} ${x - b1},${F - h + 8}`} fill="url(#ssw-cup)" />
      {/* sleeve */}
      <polygon points={`${x - b0 - 2.2},${F - 12} ${x + b0 + 2.2},${F - 12} ${x + b0 + 4.6},${F - 30} ${x - b0 - 4.6},${F - 30}`} fill="#8a5a32" />
      <line x1={x - b0 - 3} y1={F - 21} x2={x + b0 + 3} y2={F - 21} stroke="#6a4224" strokeWidth={1.2} />
      {/* lid */}
      <rect x={x - b1 - 3} y={F - h + 3} width={2 * b1 + 6} height={6} rx={2} fill="#f6f4ef" />
      <path d={`M${x - b1 + 1},${F - h + 3} Q${x},${F - h - 6} ${x + b1 - 1},${F - h + 3} Z`} fill="#e6e2da" />
      <rect x={x + 3} y={F - h - 1} width={7} height={2.5} rx={1} fill="#2a2a2a" />
      <line x1={x - b0 + 3} y1={F - 4} x2={x - b1 + 5} y2={F - h + 12} stroke="#ffffff" strokeOpacity={0.6} strokeWidth={2} />
    </g>
  );
};

/** EARN: the new car rolls in from the right (inAt..parkAt), suspension bounce, nose parks at x ~880 behind the stool */
const CAR_LEN = 420;
const carX = (tt: number) => {
  const { x0, inAt, parkAt } = PROPS.car;
  const u = cl((tt - inAt) / (parkAt - inAt));
  return x0 + 300 * (1 - eOut(u));
};
const Car: React.FC<{ tt: number }> = ({ tt }) => {
  const { inAt, parkAt } = PROPS.car;
  if (tt < inAt) return null;
  const x = carX(tt), k = tt - parkAt;
  const dip = k > 0 && k < 14 ? 5 * Math.sin((k / 14) * Math.PI * 2) * Math.exp(-k / 6) : 0;
  const wr = 50, wx = 112, wy = -wr;
  const spin = -((x - PROPS.car.x0) / wr) * (180 / Math.PI);
  const body = `M2,-30 C-2,-48 0,-74 8,-88 L14,-96 C40,-104 90,-110 128,-114 L150,-114 C176,-148 196,-186 218,-200 L${CAR_LEN},-206 L${CAR_LEN},-24 L${wx + wr + 12},-24 A${wr + 10},${wr + 10} 0 0 0 ${wx - wr - 10},-24 L18,-24 C8,-24 4,-26 2,-30 Z`;
  return (
    <g transform={`translate(${f1(x)} ${F})`}>
      <ellipse cx={CAR_LEN / 2 - 20} cy={2} rx={CAR_LEN / 2 + 30} ry={10} fill="url(#ssw-shadow)" opacity={0.9} />
      <g transform={`translate(0 ${f1(dip)})`}>
        <path d={body} fill="url(#ssw-car)" />
        {/* windshield + side window */}
        <path d={`M160,-118 C182,-150 198,-180 216,-192 L232,-192 L232,-120 Z`} fill="url(#ssw-carglass)" />
        <path d={`M244,-192 L${CAR_LEN},-196 L${CAR_LEN},-122 L244,-120 Z`} fill="url(#ssw-carglass)" />
        <line x1={238} y1={-196} x2={238} y2={-114} stroke="#16181d" strokeWidth={10} />
        <path d="M168,-124 C186,-152 200,-176 214,-186" fill="none" stroke="#ffffff" strokeOpacity={0.22} strokeWidth={4} />
        {/* lit top edges (spotlight) + body crease + chrome */}
        <path d={`M14,-96 C40,-104 90,-110 128,-114 L150,-114 C176,-148 196,-186 218,-200 L${CAR_LEN},-206`} fill="none" stroke={EARN_RED} strokeOpacity={0.55} strokeWidth={3} />
        <path d="M14,-96 C40,-104 90,-110 128,-114" fill="none" stroke="#ffffff" strokeOpacity={0.35} strokeWidth={1.5} />
        <path d={`M20,-70 L${CAR_LEN},-84`} fill="none" stroke="#ffffff" strokeOpacity={0.12} strokeWidth={2} />
        <rect x={250} y={-108} width={28} height={6} rx={3} fill="#9ea2aa" />
        {/* headlight, grille, bumper */}
        <path d="M10,-86 C24,-92 40,-94 52,-92 L50,-78 C34,-76 20,-74 8,-74 Z" fill="#f5f2e6" />
        <path d="M14,-84 C26,-88 38,-89 48,-88" fill="none" stroke="#ffffff" strokeWidth={2} />
        <ellipse cx={14} cy={-82} rx={60} ry={26} fill="url(#ssw-headlight)" opacity={0.7} />
        <rect x={4} y={-64} width={34} height={16} rx={4} fill="#08090b" />
        {[0, 1, 2].map((i) => <line key={i} x1={6} y1={-60 + i * 5} x2={36} y2={-60 + i * 5} stroke="#3a3d44" strokeWidth={1.2} />)}
        <path d="M2,-40 L44,-40" stroke="#5a5e66" strokeWidth={3} />
        {/* mirror */}
        <path d="M206,-130 L230,-132 L228,-118 L208,-118 Z" fill="#1b1d22" />
      </g>
      {/* wheel */}
      <g transform={`translate(${wx} ${wy})`}>
        <circle r={wr} fill="#0b0b0c" />
        <circle r={wr - 12} fill="url(#ssw-metal-v)" />
        <circle r={wr - 17} fill="#2a2c31" />
        <g transform={`rotate(${f1(spin)})`}>
          {[0, 72, 144, 216, 288].map((a) => <rect key={a} x={-4} y={-(wr - 15)} width={8} height={wr - 18} rx={3} fill="#c3c6cc" transform={`rotate(${a})`} />)}
        </g>
        <circle r={8} fill="#9ea2aa" />
      </g>
    </g>
  );
};

// =====================================================================================================================
// STAND + BILLS crate + tap
// =====================================================================================================================
const HOOP = { y: 624, rx: halfW(624) + 4, ry: 10 };
const StandBack: React.FC = () => (
  <g>
    {/* back hoop arc + back legs (seen through the glass) */}
    <path d={`M${CX - HOOP.rx},${HOOP.y} A${HOOP.rx},${HOOP.ry} 0 0 1 ${CX + HOOP.rx},${HOOP.y}`} fill="none" stroke="#6a6d74" strokeWidth={5} />
    <line x1={CX - 70} y1={HOOP.y - 8} x2={CX - 64} y2={F - 6} stroke="#4c4f56" strokeWidth={6} strokeLinecap="round" />
    <line x1={CX + 70} y1={HOOP.y - 8} x2={CX + 64} y2={F - 6} stroke="#4c4f56" strokeWidth={6} strokeLinecap="round" />
  </g>
);
const StandFrontLegs: React.FC = () => (
  <g>
    {[-1, 1].map((sd) => (
      <g key={sd}>
        <line x1={CX + sd * (HOOP.rx - 2)} y1={HOOP.y} x2={CX + sd * (HOOP.rx + 14)} y2={F - 3} stroke="url(#ssw-metal)" strokeWidth={8} strokeLinecap="round" />
        <ellipse cx={CX + sd * (HOOP.rx + 14)} cy={F - 1} rx={8} ry={3.5} fill="#111" />
      </g>
    ))}
  </g>
);
const Crate: React.FC<{ text?: boolean }> = ({ text = true }) => {
  const { x0, x1, y0 } = BILLS, w = x1 - x0, fy = y0 + 12;
  return (
    <g>
      <polygon points={`${x0 + 6},${y0} ${x1 - 6},${y0} ${x1},${fy} ${x0},${fy}`} fill="#140d08" />
      <polygon points={`${x0 + 6},${y0} ${x1 - 6},${y0} ${x1},${fy} ${x0},${fy}`} fill="none" stroke="#7a5636" strokeWidth={2} />
      <rect x={x0} y={fy} width={w} height={F - fy} fill="url(#ssw-crate)" />
      <line x1={x0} y1={fy + 13} x2={x1} y2={fy + 13} stroke="#1c120a" strokeWidth={2.5} />
      <line x1={x0} y1={fy + 27} x2={x1} y2={fy + 27} stroke="#1c120a" strokeWidth={2.5} />
      <rect x={x0} y={fy} width={7} height={F - fy} fill="#2e1f13" />
      <rect x={x1 - 7} y={fy} width={7} height={F - fy} fill="#2e1f13" />
      <line x1={x0} y1={fy} x2={x1} y2={fy} stroke="#a07a52" strokeWidth={2} />
      {text && <text x={(x0 + x1) / 2} y={F - 8} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={27} letterSpacing={3} fill="#f1e7d2" stroke="#1c120a" strokeWidth={3} paintOrder="stroke">BILLS</text>}
    </g>
  );
};
const Tap: React.FC = () => {
  const { tapX, tapY } = BILLS;
  return (
    <g>
      <rect x={tapX - 4} y={BUCKET.baseY - 4} width={8} height={8} fill="url(#ssw-metal)" />
      <rect x={tapX - 8} y={BUCKET.baseY + 2} width={16} height={7} rx={2} fill="url(#ssw-metal)" />
      <rect x={tapX + 6} y={BUCKET.baseY + 1} width={14} height={4} rx={2} fill="#c9ccd2" />
      <rect x={tapX - 3.5} y={BUCKET.baseY + 8} width={7} height={tapY - BUCKET.baseY - 6} fill="url(#ssw-metal)" />
      <ellipse cx={tapX} cy={tapY + 2} rx={3.5} ry={1.4} fill="#111" />
    </g>
  );
};

/** all the props standing on the floor (also mirrored for the reflection) */
const FloorProps: React.FC<{ lane: LaneId; tt: number; mirror?: boolean }> = ({ lane, tt, mirror = false }) => (
  <g>
    {lane === "earn" && <Car tt={tt} />}
    <Bag x={PROPS.bag.x} y={F} />
    {lane === "earn" && <ExtraBags tt={tt} />}
    <Stool tt={tt} lane={lane} />
    <Cup lane={lane} tt={tt} />
    <StandBack />
    <Crate text={!mirror} />
    <StandFrontLegs />
  </g>
);

// =====================================================================================================================
// WORLD BACK
// =====================================================================================================================
export const WorldBack: React.FC<WP> = ({ lane, t }) => {
  const tt = loopT(t), s = spot(lane, tt);
  return (
    <g>
      <WallFloor lane={lane} tt={tt} />
      <Window lane={lane} t={t} tt={tt} />
      <Door lane={lane} t={t} />
      <DreamHouse lane={lane} tt={tt} />
      <Cones lane={lane} tt={tt} />
      {/* glossy floor reflection */}
      <g mask="url(#ssw-refl-mask)" opacity={0.2 * cl(s.a, 0.3, 1)}>
        <g transform={`translate(0 ${2 * F}) scale(1 -1)`}><FloorProps lane={lane} tt={tt} mirror /></g>
      </g>
      {/* lit floor edge + soft shadow under the stand */}
      <line x1={0} y1={F} x2={LANE_W} y2={F} stroke={s.gold > 0.5 ? GOLD : laneTint(lane)} strokeOpacity={0.35 * cl(s.a)} strokeWidth={2} />
      <ellipse cx={CX} cy={F + 2} rx={HOOP.rx + 50} ry={10} fill="url(#ssw-shadow)" opacity={0.9} />
      <FloorProps lane={lane} tt={tt} />
      <Tap />
    </g>
  );
};

// =====================================================================================================================
// THE BUCKET
// =====================================================================================================================
const T_GL = 7; // glass thickness
const RIM = { y: BUCKET.rimY, rx: BUCKET.rimHalfW, ry: 16 };
const BASE = { y: BUCKET.baseY, rx: BUCKET.baseHalfW, ry: 11 };
const IB = { y: BUCKET.innerBottomY, rx: halfW(BUCKET.innerBottomY) - T_GL, ry: 10 };
const xl = (y: number, d = 0) => CX - halfW(y) + d;
const xr = (y: number, d = 0) => CX + halfW(y) - d;
/** front face of the glass (rim front arc down the walls to the base front arc) */
const FRONT_D = `M${CX - RIM.rx},${RIM.y} A${RIM.rx},${RIM.ry} 0 0 0 ${CX + RIM.rx},${RIM.y} L${CX + BASE.rx},${BASE.y} A${BASE.rx},${BASE.ry} 0 0 1 ${CX - BASE.rx},${BASE.y} Z`;
/** the whole silhouette (rim back arc) for the back glass */
const BACK_D = `M${CX - RIM.rx},${RIM.y} A${RIM.rx},${RIM.ry} 0 0 1 ${CX + RIM.rx},${RIM.y} L${CX + BASE.rx},${BASE.y} A${BASE.rx},${BASE.ry} 0 0 1 ${CX - BASE.rx},${BASE.y} Z`;

/** EARN: the car key falling into the bucket */
const KEY_X = 616;
const CarKey: React.FC<{ tt: number }> = ({ tt }) => {
  const [k0, k1] = CAR_KEY_DROP;
  if (tt < k0 - 1 || tt > k1 + 8) return null;
  const land = levelY(moneyAt("earn", k1)) - 4;
  const u = cl((tt - k0) / (k1 - k0));
  let x = lerp(668, KEY_X, u), y = lerp(-60, land, u * u), rot = 840 * u, op = 1;
  if (tt > k1) { const k = tt - k1; y = land + 14 * eOut(k / 8); rot = 840 + 20 * eOut(k / 8); op = 1 - cl(k / 8); x = KEY_X; }
  const trail = tt <= k1 && u > 0.2;
  return (
    <g opacity={op}>
      {trail && <line x1={x} y1={y - 70} x2={x} y2={y - 14} stroke="#ffffff" strokeOpacity={0.18} strokeWidth={10} strokeLinecap="round" />}
      <g transform={`translate(${f1(x)} ${f1(y)}) rotate(${f1(rot)}) scale(1.35)`}>
        <circle cx={0} cy={-19} r={6} fill="none" stroke="#c9ccd2" strokeWidth={2.2} />
        <rect x={-9} y={-14} width={18} height={24} rx={6} fill="#141417" stroke="#3a3c42" strokeWidth={1.2} />
        <circle cx={0} cy={-5} r={3} fill="#3a3c42" />
        <rect x={-4} y={2} width={8} height={4} rx={1.5} fill={EARN_RED} opacity={0.9} />
        <path d="M-3,10 L-3,30 L1,33 L3,30 L3,26 L1,25 L3,22 L3,10 Z" fill="url(#ssw-metal)" />
        <circle cx={-4} cy={-10} r={2} fill="#ffffff" opacity={0.5} />
      </g>
    </g>
  );
};

export const BucketBack: React.FC<WP> = ({ lane, t }) => {
  const tt = loopT(t);
  return (
    <g>
      <path d={BACK_D} fill="url(#ssw-inner)" />
      <path d={BACK_D} fill="url(#ssw-glass-b)" />
      {/* inner back edges of the walls (refraction lines) */}
      <line x1={xl(RIM.y, T_GL + 6)} y1={RIM.y + 4} x2={xl(IB.y, T_GL + 6)} y2={IB.y} stroke={GLASS} strokeOpacity={0.1} strokeWidth={2} />
      <line x1={xr(RIM.y, T_GL + 6)} y1={RIM.y + 4} x2={xr(IB.y, T_GL + 6)} y2={IB.y} stroke={GLASS} strokeOpacity={0.1} strokeWidth={2} />
      {/* back rim arc */}
      <path d={`M${CX - RIM.rx + 4},${RIM.y} A${RIM.rx - 4},${RIM.ry - 2} 0 0 1 ${CX + RIM.rx - 4},${RIM.y}`} fill="none" stroke={GLASS} strokeOpacity={0.38} strokeWidth={5} />
      <path d={`M${CX - RIM.rx + 4},${RIM.y} A${RIM.rx - 4},${RIM.ry - 2} 0 0 1 ${CX + RIM.rx - 4},${RIM.y}`} fill="none" stroke="#ffffff" strokeOpacity={0.18} strokeWidth={1.2} />
      {/* inner bottom */}
      <ellipse cx={CX} cy={IB.y} rx={IB.rx} ry={IB.ry} fill="#0a0e16" fillOpacity={0.5} stroke={GLASS} strokeOpacity={0.22} strokeWidth={1.5} />
      {lane === "earn" && <CarKey tt={tt} />}
    </g>
  );
};

// ---- holes
const HOLE_IDS: HoleId[] = ["takeout", "apps", "just5", "car"];
const holeC = (h: HoleId) => ({ x: holeX(h) - HOLES[h].side * HOLES[h].r * 0.22, y: HOLES[h].y });
const CHIP = Object.fromEntries(HOLE_IDS.map((h, j) => [h, Array.from({ length: 13 }, (_, i) => hash(j * 31 + i * 7.3))])) as Record<HoleId, number[]>;
const Hole: React.FC<{ h: HoleId; k?: number }> = ({ h, k = 1 }) => {
  const { r } = HOLES[h], c = holeC(h), rx = r * 0.74 * k, ry = r * k;
  const chip = CHIP[h].map((v, i) => {
    const a = (i / 13) * Math.PI * 2, f = 1.28 + v * 0.42;
    return `${f1(c.x + Math.cos(a) * rx * f)},${f1(c.y + Math.sin(a) * ry * f)}`;
  }).join(" ");
  const cracks = [0, 1, 2, 3].map((i) => {
    const a = CHIP[h][i] * 0.8 + i * 1.57, l = r * (1.3 + CHIP[h][i + 4] * 1.1) * k;
    const p = (ang: number, d: number) => `${f1(c.x + Math.cos(ang) * (rx * 1.35 + d))},${f1(c.y + Math.sin(ang) * (ry * 1.35 + d))}`;
    return `M${p(a, 0)} L${p(a + 0.15, l * 0.55)} L${p(a - 0.05, l)}`;
  }).join(" ");
  return (
    <g>
      <polygon points={chip} fill={GLASS} fillOpacity={0.16} stroke="#ffffff" strokeOpacity={0.55} strokeWidth={1.3} strokeLinejoin="bevel" />
      <path d={cracks} fill="none" stroke="#ffffff" strokeOpacity={0.4} strokeWidth={1.1} />
      <ellipse cx={c.x} cy={c.y} rx={rx} ry={ry} fill="#040406" />
      <ellipse cx={c.x} cy={c.y} rx={rx} ry={ry} fill="none" stroke={RED} strokeOpacity={0.7} strokeWidth={1.6} />
      <path d={`M${f1(c.x - rx * 0.7)},${f1(c.y - ry * 0.7)} A${f1(rx)},${f1(ry)} 0 0 1 ${f1(c.x + rx * 0.7)},${f1(c.y - ry * 0.7)}`} fill="none" stroke="#ffffff" strokeOpacity={0.5} strokeWidth={1.2} />
    </g>
  );
};
/** EARN: the NEW CAR hole cracks open (crack lines 266-272, hole at CAR_CRACK, a few shards fly out) */
const CAR_CRACKS = Array.from({ length: 7 }, (_, i) => ({ a: -Math.PI * 0.95 + i * 0.52 + hash(i + 900) * 0.3, l: 34 + hash(i + 950) * 34, kink: (hash(i + 990) - 0.5) * 0.5 }));
const CarCrack: React.FC<{ tt: number }> = ({ tt }) => {
  if (tt < CAR_CRACK - 4) return null;
  const g = sm(CAR_CRACK - 4, CAR_CRACK + 2, tt), c = holeC("car"), r = HOLES.car.r;
  const open = tt >= CAR_CRACK ? eOut((tt - CAR_CRACK + 1) / 3) : 0;
  return (
    <g>
      {CAR_CRACKS.map((q, i) => {
        const L = q.l * g, a = q.a;
        const m = [c.x + Math.cos(a) * (r * 0.6 + L * 0.5), c.y + Math.sin(a) * (r * 0.8 + L * 0.5)];
        const e = [c.x + Math.cos(a + q.kink) * (r * 0.6 + L), c.y + Math.sin(a + q.kink) * (r * 0.8 + L)];
        return <polyline key={i} points={`${f1(c.x)},${f1(c.y)} ${f1(m[0])},${f1(m[1])} ${f1(e[0])},${f1(e[1])}`} fill="none" stroke="#ffffff" strokeOpacity={0.55} strokeWidth={1.4} strokeLinejoin="bevel" />;
      })}
      {open > 0 && <Hole h="car" k={open} />}
      {tt >= CAR_CRACK && tt < CAR_CRACK + 20 && [0, 1, 2, 3, 4, 5].map((i) => {
        const k = tt - CAR_CRACK, vx = 3 + hash(i + 700) * 5, vy = -4 + hash(i + 720) * 4;
        const x = c.x + vx * k, y = c.y + vy * k + 0.45 * k * k, s = 3 + hash(i + 740) * 4;
        return <polygon key={i} points={`${f1(x)},${f1(y - s)} ${f1(x + s)},${f1(y + s * 0.6)} ${f1(x - s * 0.7)},${f1(y + s * 0.4)}`} fill={GLASS} opacity={0.75 * (1 - k / 20)} transform={`rotate(${k * 37 + i * 50} ${f1(x)} ${f1(y)})`} />;
      })}
    </g>
  );
};

// ---- tape patches (FIX)
type Taped = "takeout" | "apps" | "just5";
/** patch centre offset from the hole (dx, dy) and its resting tilt (deg) */
const TAPE_AT: Record<Taped, { dx: number; dy: number; rot: number }> = {
  takeout: { dx: 4, dy: 4, rot: -5 },
  apps: { dx: 18, dy: 19, rot: -3 },
  just5: { dx: 14, dy: 9, rot: 4 },
};
const TapeIcon: React.FC<{ h: Taped }> = ({ h }) => {
  const ink = "#1b1b1d";
  if (h === "takeout") return ( // cooking pot
    <g>
      <path d="M-11,-3 H11 V6 A5,5 0 0 1 6,11 H-6 A5,5 0 0 1 -11,6 Z" fill={ink} />
      <line x1={-13} y1={-6} x2={13} y2={-6} stroke={ink} strokeWidth={3} strokeLinecap="round" />
      <circle cx={0} cy={-9.5} r={2.4} fill={ink} />
      <line x1={-15} y1={0} x2={-11} y2={0} stroke={ink} strokeWidth={3} strokeLinecap="round" />
      <line x1={11} y1={0} x2={15} y2={0} stroke={ink} strokeWidth={3} strokeLinecap="round" />
    </g>
  );
  if (h === "apps") return ( // crossed-out phone
    <g>
      <rect x={-7} y={-12} width={14} height={24} rx={3} fill="none" stroke={ink} strokeWidth={2.6} />
      <circle cx={0} cy={8} r={1.4} fill={ink} />
      <line x1={-12} y1={-11} x2={12} y2={11} stroke="#b3261e" strokeWidth={3.2} strokeLinecap="round" />
    </g>
  );
  return ( // one cup, two straws
    <g>
      <line x1={-2} y1={-5} x2={-7} y2={-14} stroke={ink} strokeWidth={2.2} strokeLinecap="round" />
      <line x1={2} y1={-5} x2={7} y2={-14} stroke={ink} strokeWidth={2.2} strokeLinecap="round" />
      <rect x={-9} y={-6} width={18} height={3.5} rx={1.5} fill={ink} />
      <path d="M-7.5,-2 H7.5 L5.5,12 H-5.5 Z" fill={ink} />
    </g>
  );
};
const TAPE_H = 46;
const Tape: React.FC<{ h: Taped; tt: number; plug: number }> = ({ h, tt, plug }) => {
  const word = TAPE_WORD[h] ?? "";
  const ww = [...word].reduce((s, ch) => s + ("COANH".includes(ch) ? 0.76 : 0.66) * 28, 0) + 3 * (word.length - 1);
  const W = 30 + ww + 30, hw = W / 2, hh = TAPE_H / 2;
  const P = TAPE_AT[h], side = HOLES[h].side;
  const cx = holeX(h) + P.dx, cy = HOLES[h].y + P.dy;
  const k = tt - plug;
  const sc = k < 4 ? lerp(1.18, 1, eOut((k + 1) / 4)) : 1;
  const rot = P.rot + side * 7 * (1 - eOut((k + 1) / 6));
  // torn ends
  const n = 6, ends = (x: number, dir: number) => Array.from({ length: n + 1 }, (_, i) => `${f1(x + dir * (i % 2 ? 3.5 : -1.5) + dir * (hash(i + word.length * 9) - 0.5) * 2)},${f1(-hh + (i * TAPE_H) / n)}`);
  const d = `M${ends(hw, 1).join(" L")} L${ends(-hw, -1).reverse().join(" L")} Z`;
  return (
    <g transform={`translate(${f1(cx)} ${f1(cy)}) rotate(${f1(rot)}) scale(${sc.toFixed(4)})`} opacity={cl((k + 1) / 2)}>
      <path d={d} fill="#000" opacity={0.4} transform="translate(2.5 3.5)" />
      <path d={d} fill="url(#ssw-tape)" />
      {[-14, -6, 3, 11, 17].map((y, i) => <line key={i} x1={-hw + 3} y1={y} x2={hw - 3} y2={y + 0.6} stroke="#000" strokeOpacity={0.05} strokeWidth={1} />)}
      <line x1={-hw + 2} y1={-hh + 1.5} x2={hw - 2} y2={-hh + 1.5} stroke="#ffffff" strokeOpacity={0.4} strokeWidth={1.5} />
      <g transform={`translate(${f1(-hw + 22)} 1)`}><TapeIcon h={h} /></g>
      <text x={f1(-hw + 40)} y={10} fontFamily={SANS} fontWeight={900} fontSize={28} letterSpacing={3} fill="#17171a">{word}</text>
    </g>
  );
};

// ---- the counter plate
const Plate: React.FC<{ lane: LaneId; t: number; tt: number }> = ({ lane, t, tt }) => {
  const m = moneyAt(lane, t);
  const red = lane === "earn" && tt >= 60 && m < 5;
  const gold = lane === "fix" && tt >= 150 && m >= 1000;
  const glow = lane === "fix" ? sm(DROP, DROP + 8, tt) : 0;
  const pulse = lane === "fix" && tt >= DROP && tt < DROP + 12 ? 1 + 0.08 * Math.sin(((tt - DROP) / 12) * Math.PI) : 1;
  const col = red ? "#ff4a3d" : gold ? GOLD : WHITE;
  const { cx, cy, w, h } = PLATE;
  const txt = fmt$(m);
  const fs = 66;
  const tl = txt.length > 6 ? w - 24 : undefined;
  const common = { x: cx, y: cy + fs * 0.35, textAnchor: "middle" as const, fontFamily: SANS, fontWeight: 900, fontSize: fs, letterSpacing: -1, textLength: tl, lengthAdjust: tl ? ("spacingAndGlyphs" as const) : undefined };
  return (
    <g transform={scaleAt(cx, cy, pulse)}>
      {glow > 0 && <rect x={cx - w / 2 - 14} y={cy - h / 2 - 14} width={w + 28} height={h + 28} rx={22} fill={GOLD} opacity={0.55 * glow * (0.85 + 0.15 * Math.sin(tt * 0.18))} filter="url(#ssw-glow)" />}
      <rect x={cx - w / 2 + 3} y={cy - h / 2 + 5} width={w} height={h} rx={12} fill="#000" opacity={0.45} />
      <rect x={cx - w / 2} y={cy - h / 2} width={w} height={h} rx={12} fill="url(#ssw-plate)" opacity={0.92} />
      <rect x={cx - w / 2} y={cy - h / 2} width={w} height={h} rx={12} fill="none" stroke={glow > 0 ? GOLD : "#e8e4da"} strokeOpacity={0.45 + 0.4 * glow} strokeWidth={2.5} />
      <rect x={cx - w / 2 + 6} y={cy - h / 2 + 6} width={w - 12} height={h - 12} rx={8} fill="none" stroke="#ffffff" strokeOpacity={0.07} strokeWidth={1.5} />
      {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sy], i) => <circle key={i} cx={cx + sx * (w / 2 - 11)} cy={cy + sy * (h / 2 - 11)} r={2.6} fill="#8d9098" />)}
      {(red || gold) && <text {...common} fill={col} opacity={red ? 0.7 : 0.6 + 0.3 * glow} filter="url(#ssw-glow-s)">{txt}</text>}
      <text {...common} fill={col}>{txt}</text>
    </g>
  );
};

export const BucketFront: React.FC<WP> = ({ lane, t }) => {
  const tt = loopT(t);
  const s = spot(lane, tt);
  const rimLight = lane === "earn" ? EARN_RED : s.gold > 0.5 ? GOLD : WARM;
  // highlight strips that follow the taper
  const strip = (d0: number, d1: number, y0: number, y1: number, left: boolean) => {
    const X = left ? xl : xr;
    return `${f1(X(y0, d0))},${y0} ${f1(X(y0, d1))},${y0} ${f1(X(y1, d1))},${y1} ${f1(X(y1, d0))},${y1}`;
  };
  const kd = tt - CAR_KEY_DROP[1];
  return (
    <g>
      {/* front glass body */}
      <path d={FRONT_D} fill="url(#ssw-glass-f)" />
      {/* glass base slab */}
      <path d={`M${CX - IB.rx - T_GL},${IB.y} A${IB.rx + T_GL},${IB.ry} 0 0 0 ${CX + IB.rx + T_GL},${IB.y} L${CX + BASE.rx},${BASE.y} A${BASE.rx},${BASE.ry} 0 0 1 ${CX - BASE.rx},${BASE.y} Z`} fill={GLASS} fillOpacity={0.2} />
      <path d={`M${CX - IB.rx},${IB.y} A${IB.rx},${IB.ry} 0 0 0 ${CX + IB.rx},${IB.y}`} fill="none" stroke="#ffffff" strokeOpacity={0.3} strokeWidth={1.4} />
      <path d={`M${CX - BASE.rx},${BASE.y} A${BASE.rx},${BASE.ry} 0 0 0 ${CX + BASE.rx},${BASE.y}`} fill="none" stroke={GLASS} strokeOpacity={0.65} strokeWidth={2.5} />
      {/* walls: outer edge + glass thickness band + coloured rim light */}
      {[-1, 1].map((sd) => {
        const X = sd < 0 ? xl : xr;
        return (
          <g key={sd}>
            <polygon points={`${f1(X(RIM.y))},${RIM.y} ${f1(X(RIM.y, T_GL))},${RIM.y + 4} ${f1(X(BASE.y - 6, T_GL))},${BASE.y - 6} ${f1(X(BASE.y))},${BASE.y}`} fill={GLASS} fillOpacity={0.22} />
            <line x1={X(RIM.y)} y1={RIM.y} x2={X(BASE.y)} y2={BASE.y} stroke={GLASS} strokeOpacity={0.75} strokeWidth={2.2} />
            <line x1={X(RIM.y, T_GL)} y1={RIM.y + 4} x2={X(BASE.y - 6, T_GL)} y2={BASE.y - 6} stroke={GLASS} strokeOpacity={0.3} strokeWidth={1.2} />
            <line x1={X(RIM.y + 6)} y1={RIM.y + 6} x2={X(560)} y2={560} stroke={rimLight} strokeOpacity={0.45 * cl(s.a)} strokeWidth={2} />
          </g>
        );
      })}
      {/* specular highlights */}
      <polygon points={strip(16, 31, 402, 616, true)} fill="url(#ssw-spec)" opacity={0.75} />
      <polygon points={strip(36, 41, 410, 590, true)} fill="url(#ssw-spec)" opacity={0.5} />
      <polygon points={strip(11, 17, 404, 600, false)} fill="url(#ssw-spec)" opacity={0.45} />
      {/* the stand hoop (front arc) */}
      <path d={`M${CX - HOOP.rx},${HOOP.y} A${HOOP.rx},${HOOP.ry} 0 0 0 ${CX + HOOP.rx},${HOOP.y}`} fill="none" stroke="url(#ssw-metal-v)" strokeWidth={7} />
      <path d={`M${CX - HOOP.rx},${HOOP.y - 2} A${HOOP.rx},${HOOP.ry} 0 0 0 ${CX + HOOP.rx},${HOOP.y - 2}`} fill="none" stroke="#ffffff" strokeOpacity={0.35} strokeWidth={1.2} />
      {/* rim: thick front lip */}
      <path d={`M${CX - RIM.rx},${RIM.y} A${RIM.rx},${RIM.ry} 0 0 0 ${CX + RIM.rx},${RIM.y}`} fill="none" stroke={GLASS} strokeOpacity={0.6} strokeWidth={8} />
      <path d={`M${CX - RIM.rx + 2},${RIM.y - 2} A${RIM.rx - 2},${RIM.ry - 1} 0 0 0 ${CX + RIM.rx - 2},${RIM.y - 2}`} fill="none" stroke="#ffffff" strokeOpacity={0.6} strokeWidth={1.6} />
      <path d={`M${CX - RIM.rx},${RIM.y} A${RIM.rx},${RIM.ry} 0 0 1 ${CX + RIM.rx},${RIM.y}`} fill="none" stroke={rimLight} strokeOpacity={0.35 * cl(s.a)} strokeWidth={2} />
      <ellipse cx={CX - 96} cy={RIM.y + 11} rx={22} ry={3.5} fill="#ffffff" opacity={0.65} />
      {/* OUR MONEY, etched on the upper band */}
      <text x={CX} y={441} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={36} letterSpacing={3} fill="#f4f6fa" fillOpacity={0.94} stroke={BG} strokeOpacity={0.85} strokeWidth={6} strokeLinejoin="round" paintOrder="stroke">OUR MONEY</text>
      <Plate lane={lane} t={t} tt={tt} />
      {/* holes, the car crack, tape (tape sits on top of the plate edge where they meet) */}
      {(["takeout", "apps", "just5"] as const).map((h) => (tt >= PLUG[lane][h] + 2 ? null : <Hole key={h} h={h} />))}
      {lane === "earn" && <CarCrack tt={tt} />}
      {(["takeout", "apps", "just5"] as const).map((h) => (tt >= PLUG[lane][h] && holeExists(lane, h, t) ? <Tape key={h} h={h} tt={tt} plug={PLUG[lane][h]} /> : null))}
      {/* the key's landing ring on the coins */}
      {lane === "earn" && kd >= 0 && kd < 9 && (
        <ellipse cx={KEY_X} cy={levelY(moneyAt("earn", CAR_KEY_DROP[1]))} rx={8 + 3.5 * kd} ry={2 + 0.9 * kd} fill="none" stroke={GOLD} strokeWidth={2} opacity={0.8 * (1 - kd / 9)} />
      )}
    </g>
  );
};

// =====================================================================================================================
// WORLD FRONT: labels, haze, drop light, vignette
// =====================================================================================================================
/** where each prop label sits (lane-local text baseline; anchor) */
export const LABEL_POS: Record<HoleId, { x: number; y: number; anchor: "middle" | "end" }> = {
  takeout: { x: PROPS.bag.x + 18, y: 752, anchor: "middle" },
  just5: { x: 768, y: 752, anchor: "middle" },
  apps: { x: 948, y: 752, anchor: "middle" },
  car: { x: 1048, y: 418, anchor: "end" },
};
const PropLabel: React.FC<{ h: HoleId; tt: number; op: number }> = ({ h, tt, op }) => {
  const k = tt - LABEL_POP[h];
  if (k < 0 || op <= 0) return null;
  const sc = k < 5 ? 1.15 * eOut((k + 1) / 5) : 1.15 - 0.15 * sm(5, 8, k);
  const p = LABEL_POS[h];
  const fs = h === "car" ? 36 : 34;
  const ox = p.anchor === "end" ? p.x - 90 : p.x, oy = p.y - fs * 0.35 + (h === "car" ? fs * 0.5 : 0);
  return (
    <g transform={scaleAt(ox, oy, sc)} opacity={op * cl((k + 1) / 2)}>
      <text x={p.x} y={p.y} textAnchor={p.anchor} fontFamily={SANS} fontWeight={900} fontSize={fs} letterSpacing={1.5} fill={WHITE} stroke={BG} strokeWidth={7} strokeLinejoin="round" paintOrder="stroke">
        {h === "car" ? <>NEW CAR<tspan x={p.x} dy={fs * 1.1} fill="#ff5a4e">−$450/MO</tspan></> : HOLES[h].label}
      </text>
    </g>
  );
};

export const WorldFront: React.FC<WP> = ({ lane, t }) => {
  const tt = loopT(t), s = spot(lane, tt);
  const dim = lane === "earn" ? sm(DROP, DROP + 30, tt) : 0;
  // EARN floor labels give way to the dark + the typed caption (HUD, over the EARN floor strip from 504)
  // FIX: they bow out while the camera pushes in on the brim (430+), leaving the payoff clean
  const floorOp = lane === "earn" ? 1 - sm(DROP + 4, DROP + 18, tt) : 1 - sm(428, 444, tt);
  const k = lane === "earn" ? "earn" : "fix";
  return (
    <g>
      {/* volumetric haze in front of everything (very faint) */}
      <polygon points={`${CX - 40},-40 ${CX + 40},-40 ${CX + 300},${F + 40} ${CX - 300},${F + 40}`} fill={`url(#ssw-cone-${s.gold > 0.5 ? "gold" : k})`} opacity={0.12 * cl(s.a)} />
      {/* drop: EARN goes dark, FIX blooms */}
      {dim > 0 && <rect x={0} y={0} width={LANE_W} height={LANE_H} fill="url(#ssw-dim)" opacity={0.85 * dim} />}
      {s.gold > 0 && <ellipse cx={CX + 80} cy={360} rx={620} ry={460} fill="url(#ssw-halo)" opacity={0.35 * s.gold} />}
      <rect x={0} y={0} width={LANE_W} height={LANE_H} fill="url(#ssw-vig)" />
      {/* the labels (EARN: dimmed with the room after the drop) */}
      {(["takeout", "apps", "just5"] as const).map((h) => <PropLabel key={h} h={h} tt={tt} op={floorOp} />)}
      {lane === "earn" && <PropLabel h="car" tt={tt} op={1 - 0.55 * dim} />}
      <rect x={1} y={1} width={LANE_W - 2} height={LANE_H - 2} fill="none" stroke="#ffffff" strokeOpacity={0.07} strokeWidth={2} />
      <line x1={0} y1={1} x2={LANE_W} y2={1} stroke={laneTint(lane)} strokeOpacity={0.35 * cl(s.a, 0.3, 1)} strokeWidth={2} />
      <line x1={0} y1={LANE_H - 1} x2={LANE_W} y2={LANE_H - 1} stroke={laneTint(lane)} strokeOpacity={0.2 * cl(s.a, 0.3, 1)} strokeWidth={2} />
    </g>
  );
};
