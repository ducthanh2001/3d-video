// The world around the glass: a dark charcoal sky with a horizon behind the mockers, the sun (rise, day/night time-lapse, the final
// sunrise), mountains, haze, embers + ash, rain, the gold beam through the glass, the rock YOU stands on, and the floor.
import React from "react";
import { clamp, hash, lerp } from "../../kit/core";
import { DROP, FLOOR, G_SURF, G_TOP, STUB_L, STUB_R, sm } from "./tl";
import { PLAT } from "./neon";

const HZ = 818; // horizon line (behind the glass, just above it)
const CYCLE = 73; // one day/night turn in the time-lapse (frames)
const arc = (p: number) => ({ x: lerp(110, 970, p / 0.5), y: HZ + 10 - 250 * Math.sin(Math.PI * 2 * p) });
const phaseAt = (t: number) => 0.4 + (Math.min(t, 549) - 304) / CYCLE;

/** sun disc + daylight 0..1 + warm horizon 0..1 (PURPOSE's sunrise, the final dawn) */
export const sunState = (t: number) => {
  const dawn = sm(DROP, 700, t);
  if (t >= DROP) return { x: 800, y: lerp(HZ + 30, 720, sm(DROP, 760, t)), a: 1, day: 0.3 + 0.4 * dawn, moon: 0, dawn, warm: dawn, gold: 1 };
  if (t < 304) {
    const r = sm(150, 228, t), end = arc(0.4), warm = sm(150, 200, t) * (1 - sm(296, 318, t)) * 0.7;
    return { x: lerp(800, end.x, r), y: lerp(HZ + 60, end.y, r), a: sm(146, 160, t), day: 0.4 * r, moon: 0, dawn: 0, warm, gold: 1 };
  }
  const p = phaseAt(t), f = ((p % 1) + 1) % 1, warm = (1 - sm(296, 318, t)) * 0.7;
  if (f < 0.5) { const q = arc(f); return { x: q.x, y: q.y, a: 1, day: clamp(Math.sin(Math.PI * 2 * f) * 1.6) * 0.8, moon: 0, dawn: 0, warm, gold: 1 - sm(304, 330, t) }; }
  const q = arc(f - 0.5);
  return { x: q.x, y: q.y, a: 0, day: 0, moon: t > 549 ? 0.5 : 0.9, dawn: 0, warm, gold: 0 };
};

export const SkyDefs: React.FC = () => (
  <>
    <linearGradient id="pw-night" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#0c0c0f" /><stop offset="30%" stopColor="#18181c" /><stop offset="43%" stopColor="#26262c" />
      <stop offset="50%" stopColor="#1a1a1e" /><stop offset="80%" stopColor="#111114" /><stop offset="100%" stopColor="#08080a" />
    </linearGradient>
    <linearGradient id="pw-day" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#1b1b20" /><stop offset="32%" stopColor="#32323a" /><stop offset="43%" stopColor="#44444d" />
      <stop offset="50%" stopColor="#24242a" /><stop offset="100%" stopColor="#121215" />
    </linearGradient>
    <linearGradient id="pw-warm" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#ffc060" stopOpacity={0} /><stop offset="30%" stopColor="#ffc060" stopOpacity={0.04} />
      <stop offset="40%" stopColor="#ffbe5c" stopOpacity={0.2} /><stop offset="43%" stopColor="#ffd27a" stopOpacity={0.32} />
      <stop offset="47%" stopColor="#ffb050" stopOpacity={0.1} /><stop offset="60%" stopColor="#ffb050" stopOpacity={0} />
    </linearGradient>
    <radialGradient id="pw-sun"><stop offset="0%" stopColor="#fff3d0" /><stop offset="30%" stopColor="#ffd27a" stopOpacity={0.6} /><stop offset="100%" stopColor="#ffb050" stopOpacity={0} /></radialGradient>
    <radialGradient id="pw-sunpale"><stop offset="0%" stopColor="#f2f2f4" /><stop offset="35%" stopColor="#c8c8d0" stopOpacity={0.35} /><stop offset="100%" stopColor="#c8c8d0" stopOpacity={0} /></radialGradient>
    <radialGradient id="pw-moon"><stop offset="0%" stopColor="#e8e8ec" /><stop offset="40%" stopColor="#c8c8d0" stopOpacity={0.35} /><stop offset="100%" stopColor="#c8c8d0" stopOpacity={0} /></radialGradient>
    <linearGradient id="pw-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#ffe9a6" stopOpacity={0.8} /><stop offset="100%" stopColor="#ffcf5a" stopOpacity={0} /></linearGradient>
    <linearGradient id="pw-flood" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#ffe6b0" stopOpacity={0.45} /><stop offset="55%" stopColor="#ffc35a" stopOpacity={0.14} /><stop offset="100%" stopColor="#ff9a3a" stopOpacity={0} /></linearGradient>
    <linearGradient id="pw-rock" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#2a2a30" /><stop offset="100%" stopColor="#09090b" /></linearGradient>
    <linearGradient id="pw-floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#1c1c21" /><stop offset="100%" stopColor="#050506" /></linearGradient>
  </>
);

export const Sky: React.FC<{ t: number }> = ({ t }) => {
  const s = sunState(t);
  const drift = (k: number) => Math.sin(t * 0.004 + k) * 60;
  return (
    <g>
      <rect x={-60} y={-60} width={1200} height={2040} fill="url(#pw-night)" />
      <rect x={-60} y={-60} width={1200} height={2040} fill="url(#pw-day)" opacity={s.day} />
      <rect x={-60} y={-60} width={1200} height={2040} fill="url(#pw-warm)" opacity={s.warm} />
      {/* cool grey haze */}
      <g filter="url(#pw-b30)" opacity={0.55}>
        <ellipse cx={260 + drift(1)} cy={620} rx={380} ry={90} fill="#34343c" />
        <ellipse cx={820 + drift(2)} cy={540} rx={340} ry={70} fill="#2c2c33" />
        <ellipse cx={540 + drift(3)} cy={1260} rx={520} ry={150} fill="#24242a" />
      </g>
      {/* moon */}
      {s.moon > 0 && <g opacity={s.moon}><circle cx={s.x} cy={s.y} r={60} fill="url(#pw-moon)" /><circle cx={s.x} cy={s.y} r={20} fill="#dcdce2" /></g>}
      {/* sun: gold while it is PURPOSE's light and at the final dawn, a pale grey disc in the time-lapse */}
      {s.a > 0 && (
        <g opacity={s.a}>
          {s.gold < 1 && <><circle cx={s.x} cy={s.y} r={110} fill="url(#pw-sunpale)" opacity={(1 - s.gold) * 0.6} /><circle cx={s.x} cy={s.y} r={24} fill="#e6e6ea" opacity={(1 - s.gold) * 0.85} /></>}
          {s.gold > 0 && <><circle cx={s.x} cy={s.y} r={150} fill="url(#pw-sun)" opacity={0.55 * s.gold} /><circle cx={s.x} cy={s.y} r={30} fill="#ffe7b0" opacity={0.85 * s.gold} /></>}
        </g>
      )}
      {/* distant grey mountains on the horizon */}
      <path d={`M-20 ${HZ + 30} L60 ${HZ - 8} L130 ${HZ + 6} L220 ${HZ - 34} L300 ${HZ - 2} L380 ${HZ - 22} L470 ${HZ + 10} L560 ${HZ - 18} L640 ${HZ + 4} L720 ${HZ - 40} L820 ${HZ + 2} L900 ${HZ - 26} L990 ${HZ + 6} L1100 ${HZ - 16} L1100 ${G_TOP + 4} L-20 ${G_TOP + 4}Z`} fill="#141417" />
      <path d={`M-20 ${HZ + 30} L60 ${HZ - 8} L130 ${HZ + 6} L220 ${HZ - 34} L300 ${HZ - 2} L380 ${HZ - 22} L470 ${HZ + 10} L560 ${HZ - 18} L640 ${HZ + 4} L720 ${HZ - 40} L820 ${HZ + 2} L900 ${HZ - 26} L990 ${HZ + 6} L1100 ${HZ - 16}`} fill="none" stroke="#3a3a42" strokeWidth={1.5} />
      <rect x={-20} y={HZ + 6} width={1120} height={G_TOP - HZ} fill="#0f0f12" />
    </g>
  );
};

/** the gold beam from the sun through the glass down onto YOU (PURPOSE alone) */
export const Beam: React.FC<{ t: number; to: [number, number]; a: number }> = ({ t, to, a }) => {
  if (a <= 0) return null;
  const s = sunState(t), w = 40 + 6 * Math.sin(t * 0.1);
  return (
    <g opacity={a} filter="url(#pw-b6)">
      <path d={`M${s.x - w} ${s.y} L${s.x + w} ${s.y} L${to[0] + 190} ${to[1] + 140} L${to[0] - 150} ${to[1] + 140}Z`} fill="url(#pw-beam)" opacity={0.5} />
      <path d={`M${s.x - w * 0.3} ${s.y} L${s.x + w * 0.3} ${s.y} L${to[0] + 60} ${to[1] + 60} L${to[0] - 40} ${to[1] + 60}Z`} fill="#fff1c0" opacity={0.35} />
    </g>
  );
};

/** after the shatter: sunrise light pours down through the hole */
export const Flood: React.FC<{ t: number }> = ({ t }) => {
  const a = sm(DROP, 640, t);
  if (a <= 0) return null;
  return (
    <g opacity={a} filter="url(#pw-b16)">
      <path d={`M${STUB_L} ${G_SURF} L${STUB_R} ${G_SURF} L1180 ${FLOOR + 40} L-100 ${FLOOR + 40}Z`} fill="url(#pw-flood)" opacity={0.5} />
      {[0, 1, 2, 3].map((k) => {
        const x = 240 + k * 190 + Math.sin(t * 0.02 + k) * 20;
        return <path key={k} d={`M${x} ${G_SURF} L${x + 40} ${G_SURF} L${x + 140 + k * 20} ${FLOOR} L${x - 20 + k * 20} ${FLOOR}Z`} fill="#fff3cc" opacity={0.05} />;
      })}
    </g>
  );
};

/** the rock YOU stands on + the floor under the ceiling */
export const Ground: React.FC<{ t: number; rim: number }> = ({ t, rim }) => {
  const P = PLAT;
  const rock = `M170 ${FLOOR + 6} C205 ${FLOOR - 70} 240 ${P + 60} 290 ${P + 14} C305 ${P + 2} 322 ${P} 350 ${P} L740 ${P} C768 ${P} 790 ${P + 6} 806 ${P + 22} C846 ${P + 70} 874 ${FLOOR - 60} 910 ${FLOOR + 6}Z`;
  return (
    <g>
      <rect x={-40} y={FLOOR} width={1160} height={1920 - FLOOR + 60} fill="url(#pw-floor)" />
      <path d={`M-40 ${FLOOR} L1120 ${FLOOR}`} stroke="#3a3a40" strokeWidth={2} opacity={0.6} />
      {/* small stones on the floor */}
      {Array.from({ length: 16 }, (_, k) => <ellipse key={k} cx={hash(k * 3.3) * 1080} cy={FLOOR + 8 + hash(k * 1.9) * 120} rx={10 + 18 * hash(k)} ry={4 + 5 * hash(k + 2)} fill="#0e0e11" />)}
      <path d={rock} fill="url(#pw-rock)" />
      {/* rock facets */}
      <path d={`M290 ${P + 14} L380 ${P + 60} L350 ${P + 150} M520 ${P} L560 ${P + 50} L650 ${P + 80} M806 ${P + 22} L730 ${P + 110} L790 ${P + 170} M240 ${P + 90} L300 ${P + 170}`} stroke="#3a3a42" strokeWidth={3} fill="none" opacity={0.7} />
      <path d={`M290 ${P + 14} C305 ${P + 2} 322 ${P} 350 ${P} L740 ${P} C768 ${P} 790 ${P + 6} 806 ${P + 22}`} stroke="#ff8a2a" strokeWidth={3} fill="none" opacity={0.25 + 0.4 * rim} filter="url(#pw-b4)" />
      <path d={`M290 ${P + 14} C305 ${P + 2} 322 ${P} 350 ${P} L740 ${P} C768 ${P} 790 ${P + 6} 806 ${P + 22}`} stroke="#ffb47a" strokeWidth={1.5} fill="none" opacity={0.3 + 0.4 * rim} />
      {void t}
    </g>
  );
};

/** rising embers + falling ash, more and faster as the fight escalates */
export const Embers: React.FC<{ t: number; heat: number }> = ({ t, heat }) => (
  <g>
    {Array.from({ length: 70 }, (_, k) => {
      if (k > 30 + heat * 40) return null;
      const sp = (0.7 + 1.3 * hash(k * 2.1)) * (1 + heat * 0.8), y = 1960 - ((t * sp + hash(k * 3.7) * 2100) % 2100), x = hash(k * 1.3) * 1080 + Math.sin(t * 0.03 + k) * 24;
      const r = 1.6 + 2.4 * hash(k * 5.1), tw = 0.5 + 0.5 * Math.sin(t * 0.3 + k * 2);
      return <circle key={k} cx={x} cy={y} r={r * 0.8} fill={k % 7 ? "#9c9ca6" : "#c8a070"} opacity={(0.15 + 0.3 * tw) * clamp((1960 - y) / 200)} />;
    })}
    {Array.from({ length: 30 }, (_, k) => {
      const sp = 0.4 + 0.6 * hash(k * 7.7), y = ((t * sp + hash(k * 4.4) * 2000) % 2000) - 40, x = hash(k * 6.6) * 1080 + Math.sin(t * 0.02 + k) * 40;
      return <rect key={`a${k}`} x={x} y={y} width={3} height={2} fill="#7a7a82" opacity={0.3} transform={`rotate(${t * 2 + k * 30} ${x} ${y})`} />;
    })}
  </g>
);

/** rain above the glass (a stretch of the time-lapse), splashing on the slab */
export const Rain: React.FC<{ t: number }> = ({ t }) => {
  const a = sm(424, 438, t) * (1 - sm(478, 494, t));
  if (a <= 0) return null;
  return (
    <g opacity={a}>
      {Array.from({ length: 90 }, (_, k) => {
        const x0 = hash(k * 2.3) * 1200 - 60, sp = 42 + 18 * hash(k), y = ((t * sp + hash(k * 9.1) * 900) % 900) - 60;
        if (y > G_TOP) return null;
        return <path key={k} d={`M${x0 + y * 0.12} ${y} L${x0 + (y + 46) * 0.12} ${y + 46}`} stroke="#d9c8c8" strokeWidth={2} opacity={0.35} />;
      })}
      {Array.from({ length: 24 }, (_, k) => {
        const per = 9, u = ((t + k * 3.7) % per) / per, x = hash(k * 5.5 + Math.floor((t + k * 3.7) / per)) * 1080;
        return <ellipse key={`s${k}`} cx={x} cy={G_SURF - 3} rx={4 + 10 * u} ry={1.5 + 2 * u} fill="none" stroke="#e8dede" strokeWidth={1.2} opacity={0.5 * (1 - u)} />;
      })}
    </g>
  );
};
