// The world: Power/Weight's charcoal haze sky with a faint low-hill horizon (screen space, parallax), ONE road (world space) with its
// earth below, the FEAR chasm (cracks open, crumbling lips, debris, the giant red word deep inside), the gold DREAM gate
// (glowing far ahead from frame 0, right ahead at the stand-off, bursting open on the drop), the FAILED imprints, ash in the air.
// Every loop-visible thing is periodic over the 840-frame film and over LOOP_L in x, so frame 839 -> 0 is seamless.
import React from "react";
import { V, clamp, ease, hash, lerp } from "../../kit/core";
import { Cam, FILM, HZ } from "./cam";
import { DECOR_P, LIP, LOOP_L, sm } from "./you";

export const SERIF = 'Georgia, "Times New Roman", serif';
export const SANS = '"Segoe UI", Arial, sans-serif';
export const RED = "#ff3b30", GOLD = "#ffcf5a", ORANGE = "#ff8a2a", WHITE = "#f6f1ea", GREY = "#a4a4ac";
const TAU = Math.PI * 2;
const per = (t: number, k = 1) => Math.sin((TAU * k * t) / FILM);
export const ROAD_TOP = -110, ROAD_FRONT = 16;

export const WorldDefs: React.FC = () => (
  <>
    <linearGradient id="sy-sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#0b0b0e" /><stop offset="28%" stopColor="#151519" /><stop offset="47%" stopColor="#222228" />
      <stop offset="51.5%" stopColor="#2a2a31" /><stop offset="54%" stopColor="#18181c" /><stop offset="80%" stopColor="#0f0f12" /><stop offset="100%" stopColor="#08080a" />
    </linearGradient>
    <linearGradient id="sy-road" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#1a1a1f" /><stop offset="100%" stopColor="#2a2a31" /></linearGradient>
    <linearGradient id="sy-earth" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#141417" /><stop offset="35%" stopColor="#0c0c0e" /><stop offset="100%" stopColor="#050506" /></linearGradient>
    <linearGradient id="sy-void" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#030303" /><stop offset="40%" stopColor="#0a0204" /><stop offset="75%" stopColor="#2a0608" /><stop offset="100%" stopColor="#120203" />
    </linearGradient>
    <radialGradient id="sy-redglow"><stop offset="0%" stopColor="#ff3020" stopOpacity={0.55} /><stop offset="45%" stopColor="#c01810" stopOpacity={0.18} /><stop offset="100%" stopColor="#800000" stopOpacity={0} /></radialGradient>
    <radialGradient id="sy-goldglow"><stop offset="0%" stopColor="#fff2c8" stopOpacity={0.95} /><stop offset="22%" stopColor="#ffd36a" stopOpacity={0.5} /><stop offset="60%" stopColor="#ffb040" stopOpacity={0.12} /><stop offset="100%" stopColor="#ff9a30" stopOpacity={0} /></radialGradient>
    <linearGradient id="sy-door" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#1c160c" /><stop offset="100%" stopColor="#0d0a06" /></linearGradient>
    <linearGradient id="sy-light" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#fff6dc" /><stop offset="60%" stopColor="#ffe08a" /><stop offset="100%" stopColor="#ffc24a" /></linearGradient>
    <linearGradient id="sy-ray" x1="1" y1="0" x2="0" y2="0"><stop offset="0%" stopColor="#ffe6a0" stopOpacity={0.55} /><stop offset="100%" stopColor="#ffc860" stopOpacity={0} /></linearGradient>
  </>
);

// ---------------------------------------------------------------- sky + hills (screen space)
const hillY = (x: number, base: number, amp: number, seed: number) =>
  base - amp * (0.55 + 0.45 * Math.sin((TAU * x) / 1200 + seed)) - amp * 0.35 * Math.sin((TAU * x) / 400 + seed * 2.1) - amp * 0.2 * Math.sin((TAU * x) / 300 + seed * 0.7);
/** parallax factor rounded so that one loop shift LOOP_L moves the hills by a whole period (1200) */
const parallax = (want: number) => { const n = Math.max(1, Math.round((want * LOOP_L) / 1200)); return (n * 1200) / LOOP_L; };
const P1 = parallax(0.05), P2 = parallax(0.11);
export const Sky: React.FC<{ t: number; cam: Cam; warm: number }> = ({ t, cam, warm }) => {
  const hills = (P: number, base: number, amp: number, seed: number, fill: string, rim: string) => {
    const off = ((cam.cx * P) % 1200 + 1200) % 1200;
    const pts: string[] = [];
    for (let x = -40; x <= 1120; x += 20) pts.push(`${x} ${hillY(x + off, base, amp, seed).toFixed(1)}`);
    const d = `M${pts.join(" L")}`;
    return (
      <g>
        <path d={`${d} L1120 1960 L-40 1960Z`} fill={fill} />
        <path d={d} fill="none" stroke={rim} strokeWidth={1.5} opacity={0.7} />
      </g>
    );
  };
  return (
    <g>
      <rect x={-60} y={-60} width={1200} height={2040} fill="url(#sy-sky)" />
      {/* soft drifting haze, like Power */}
      <g filter="url(#pw-b30)" opacity={0.55}>
        <ellipse cx={260 + 60 * per(t, 1)} cy={640} rx={380} ry={90} fill="#34343c" />
        <ellipse cx={820 + 50 * per(t + 200, 1)} cy={560} rx={340} ry={70} fill="#2c2c33" />
        <ellipse cx={540 + 70 * per(t + 400, 1)} cy={HZ - 70} rx={560} ry={60} fill="#2a2a31" />
      </g>
      {warm > 0 && <rect x={-60} y={-60} width={1200} height={2040} fill="#ffb54a" opacity={0.05 * warm} />}
      {hills(P1, HZ - 8, 46, 0.7, "#141418", "#2f2f37")}
      {hills(P2, HZ + 10, 26, 2.3, "#0f0f12", "#25252c")}
      {/* the plain between the hills and the road */}
      <rect x={-60} y={HZ + 10} width={1200} height={1000} fill="#0d0d10" opacity={0.6} />
    </g>
  );
};

// ---------------------------------------------------------------- the road (world space)
const decorH = (k: number) => { const M = Math.round(LOOP_L / DECOR_P); return hash(((k % M) + M) % M + 0.37); };
export const Road: React.FC<{ x0: number; x1: number }> = ({ x0, x1 }) => {
  const tiles: React.ReactNode[] = [];
  for (let k = Math.floor(x0 / DECOR_P); k <= Math.ceil(x1 / DECOR_P); k++) {
    const h = decorH(k), h2 = decorH(k + 1000.5), X = k * DECOR_P;
    tiles.push(
      <g key={k}>
        <ellipse cx={X + 60 + h * 160} cy={-70 + h2 * 50} rx={6 + 10 * h2} ry={2.5 + 2 * h} fill="#0e0e11" />
        <ellipse cx={X + 200 + h2 * 80} cy={-20 + h * 30} rx={4 + 6 * h} ry={2 + h2 * 2} fill="#3a3a42" opacity={0.5} />
        <path d={`M${X + h * 250} ${-90 + h2 * 50} l${30 + 40 * h2} ${6 - 10 * h}`} stroke="#121215" strokeWidth={2} />
        {/* stones in the earth face */}
        <ellipse cx={X + 40 + h2 * 220} cy={60 + h * 140} rx={14 + 16 * h} ry={7 + 6 * h2} fill="#121215" />
        <path d={`M${X} ${120 + h * 40} L${X + DECOR_P} ${118 + h2 * 40}`} stroke="#000" strokeOpacity={0.35} strokeWidth={3} />
      </g>,
    );
  }
  return (
    <g>
      <rect x={x0} y={ROAD_FRONT} width={x1 - x0} height={3200} fill="url(#sy-earth)" />
      <rect x={x0} y={ROAD_TOP} width={x1 - x0} height={ROAD_FRONT - ROAD_TOP} fill="url(#sy-road)" />
      <path d={`M${x0} ${ROAD_TOP} L${x1} ${ROAD_TOP}`} stroke="#34343c" strokeWidth={1.5} />
      {tiles}
      <path d={`M${x0} ${ROAD_FRONT} L${x1} ${ROAD_FRONT}`} stroke="#7a7a88" strokeWidth={3} opacity={0.35} filter="url(#pw-b4)" />
      <path d={`M${x0} ${ROAD_FRONT} L${x1} ${ROAD_FRONT}`} stroke="#5c5c68" strokeWidth={1.6} />
    </g>
  );
};

// ---------------------------------------------------------------- the FEAR chasm
/** state of a chasm at its own time tt (0 = frame 0: just cracked fully open) */
export const chasmOpen = (tt: number) => ease.out(clamp((tt + 16) / 10));
const crackK = (tt: number) => clamp((tt + 26) / 9);
const wallPts = (side: number, o: number): V[] => {
  const pts: V[] = [];
  for (let i = 0; i <= 16; i++) {
    const y = ROAD_TOP + i * 60, w = (LIP + 70 * Math.sin(Math.min(1, i / 9) * Math.PI * 0.5) - (i > 11 ? (i - 11) * 18 : 0)) * o;
    const j = i === 0 ? 0 : (hash(i * 3.1 + side * 7) - 0.5) * 46 * o;
    pts.push([side * (w + j), y]);
  }
  return pts;
};
const CHUNKS = Array.from({ length: 18 }, (_, k) => ({ side: k % 2 ? 1 : -1, t0: -14 + (k * 4.3) % 34, dx: (hash(k * 2.7) - 0.3) * 60, r: 10 + 26 * hash(k * 5.3), spin: (hash(k) - 0.5) * 30, vy: -2 - 5 * hash(k * 1.9) }));
export const Chasm: React.FC<{ xc: number; tt: number; t: number }> = ({ xc, tt, t }) => {
  const o = chasmOpen(tt), ck = crackK(tt);
  if (ck <= 0) return null;
  const out: React.ReactNode[] = [];
  if (o < 0.02) {
    // the crack running across the road
    const pts: V[] = Array.from({ length: 9 }, (_, i) => [xc + (hash(i * 4.4) - 0.5) * 50, ROAD_TOP + i * 12] as V).slice(0, 1 + Math.round(8 * ck));
    out.push(<path key="crk" d={`M${pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" L")}`} stroke="#000" strokeWidth={8} fill="none" />);
    out.push(<path key="crk2" d={`M${pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" L")}`} stroke={RED} strokeWidth={2.5} fill="none" opacity={0.8} filter="url(#pw-b4)" />);
    return <g>{out}</g>;
  }
  const L = wallPts(-1, o), R = wallPts(1, o);
  const poly = [...L, ...R.slice().reverse()].map((p) => `${(xc + p[0]).toFixed(1)} ${p[1].toFixed(1)}`).join(" L");
  out.push(<path key="void" d={`M${poly}Z`} fill="url(#sy-void)" />);
  // the giant red word deep inside, and its light on the walls
  const breathe = 0.85 + 0.15 * Math.sin(t * 0.21);
  out.push(<ellipse key="rg" cx={xc} cy={360} rx={520 * o} ry={360} fill="url(#sy-redglow)" opacity={o * breathe} />);
  out.push(
    <g key="fear" opacity={o} transform={`translate(${xc} 400) scale(${(0.7 + 0.3 * o).toFixed(3)})`}>
      <text x={0} y={0} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={236} letterSpacing={10} fill={RED} filter="url(#pw-b16)" opacity={0.75 * breathe}>FEAR</text>
      <text x={0} y={0} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={236} letterSpacing={10} fill="#d8261c" stroke="#ff7060" strokeWidth={3}>FEAR</text>
    </g>,
  );
  // rock walls: ledges + strata, rim-lit red from below and grey on the lips
  [L, R].forEach((W, s) => {
    const d = `M${W.map((p) => `${(xc + p[0]).toFixed(1)} ${p[1].toFixed(1)}`).join(" L")}`;
    out.push(<path key={`w${s}`} d={d} fill="none" stroke="#ff4a30" strokeWidth={3} opacity={0.35 * o} filter="url(#pw-b4)" />);
    out.push(<path key={`wc${s}`} d={d} fill="none" stroke="#5a5a64" strokeWidth={2.2} opacity={0.8} />);
    W.slice(1, 10).forEach((p, i) => out.push(<path key={`l${s}${i}`} d={`M${xc + p[0]} ${p[1]} l${(s ? 1 : -1) * (30 + 30 * hash(i + s * 9))} ${8 + 6 * hash(i * 2)}`} stroke="#3c3c44" strokeWidth={2} opacity={0.7} />));
  });
  // the lips: the road's cut faces
  for (const s of [-1, 1]) {
    const lx = xc + s * LIP * o;
    out.push(<path key={`lip${s}`} d={`M${lx} ${ROAD_TOP} L${lx + s * 6} ${ROAD_TOP + 14} L${lx - s * 4} ${ROAD_FRONT + 10} L${lx + s * 10} ${ROAD_FRONT + 40}`} stroke="#8a8a96" strokeWidth={2.4} fill="none" opacity={0.75} />);
  }
  // debris: chunks crumbling off the lips and falling into the dark
  CHUNKS.forEach((c, k) => {
    const u = tt - c.t0;
    if (u < 0 || u > 46) return;
    const x = xc + c.side * (LIP * o - 20 + c.dx * 0.3) + c.side * u * 0.6, y = ROAD_TOP + 10 + c.vy * u + 0.55 * u * u;
    const pts = Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * TAU, rr = c.r * (0.7 + 0.5 * hash(k * 7 + i)); return `${(Math.cos(a) * rr).toFixed(1)} ${(Math.sin(a) * rr * 0.8).toFixed(1)}`; }).join(" L");
    out.push(<path key={`c${k}`} d={`M${pts}Z`} fill="#26262c" stroke="#62626e" strokeWidth={1.5} opacity={1 - clamp((u - 30) / 16)} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(c.spin * u).toFixed(1)})`} />);
  });
  // dust off the lips while it opens
  const du = tt + 16;
  if (du > 0 && du < 50) {
    const p = du / 50;
    for (let k = 0; k < 10; k++) {
      const s = k % 2 ? 1 : -1;
      out.push(<circle key={`d${k}`} cx={xc + s * (LIP * o + (hash(k) - 0.5) * 80)} cy={ROAD_TOP - 10 - p * 60 * hash(k * 3)} r={10 + 34 * p} fill="#6e6e78" opacity={0.16 * (1 - p)} />);
    }
  }
  return <g>{out}</g>;
};

// ---------------------------------------------------------------- the DREAM gate
/** where a gate is drawn: its true place when near, a small gold light on the horizon when far (it grows as he closes in) */
export const gatePlace = (gx: number, youX: number, cam: Cam) => {
  const dist = gx - youX, f = ease.inOut(clamp((dist - 900) / 2600));
  const wxFar = cam.cx + (905 - cam.ax) / cam.z, wyFar = (HZ + 4 - cam.ay) / cam.z;
  return { x: lerp(gx, wxFar, f), y: lerp(0, wyFar, f), k: lerp(1, 0.17 / cam.z, f), far: f };
};
const GW = 250, PW = 74, PH = 840, DH = 740;
const neon = (d: string, c: string, w: number, key: string, glow = 1) => (
  <g key={key} fill="none" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} stroke={c} strokeWidth={w * 4} opacity={0.35 * glow} filter="url(#pw-b16)" />
    <path d={d} stroke={c} strokeWidth={w * 1.9} opacity={0.85 * glow} filter="url(#pw-b4)" />
    <path d={d} stroke={c} strokeWidth={w} />
    <path d={d} stroke="#fff6dc" strokeWidth={w * 0.38} />
  </g>
);
export const Gate: React.FC<{ x: number; y: number; k: number; far: number; open: number; t: number; flood: number; op?: number }> = ({ x, y, k, far, open, t, flood, op = 1 }) => {
  const pulse = 0.85 + 0.15 * Math.sin(t * 0.12);
  const o = open;
  const door = (side: number) => {
    // a door panel hinged on the pillar; it swings toward us (its free edge sweeps out to the hinge and grows taller)
    const hx = side * GW, fx = lerp(0, side * (GW - 40), o), lift = 40 * o;
    const d = `M${hx} 0 L${fx} ${lift * 0.6} L${fx} ${-DH - lift} L${hx} ${-DH}Z`;
    return (
      <g key={`door${side}`}>
        <path d={d} fill="url(#sy-door)" />
        {neon(d, GOLD, 5, `dn${side}`, 0.8)}
        {o < 0.6 && neon(`M${lerp(side * 60, side * (GW - 40), o)} -120 L${lerp(side * 60, side * (GW - 40), o)} ${-DH + 120}`, GOLD, 3, `dp${side}`, 0.5 * (1 - o))}
      </g>
    );
  };
  const pillar = (side: number) => {
    const x0 = side * GW, x1 = side * (GW + PW);
    const d = `M${x0} 0 L${x0} ${-PH} L${x1} ${-PH} L${x1} 0Z`;
    return <g key={`p${side}`}><path d={d} fill="#15120c" />{neon(d, GOLD, 6, `pn${side}`)}{neon(`M${(x0 + x1) / 2} -60 L${(x0 + x1) / 2} ${-PH + 60}`, GOLD, 2.4, `pi${side}`, 0.5)}</g>;
  };
  const arch = `M${-(GW + PW + 30)} ${-PH} Q0 ${-PH - 190} ${GW + PW + 30} ${-PH}`;
  return (
    <g opacity={op} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${k.toFixed(4)})`}>
      {/* the halo: bigger (relative) when far so it reads as a light on the horizon */}
      <ellipse cx={0} cy={-DH / 2} rx={(700 + 700 * far) * (1 + 0.6 * o)} ry={(560 + 600 * far) * (1 + 0.4 * o)} fill="url(#sy-goldglow)" opacity={(0.32 + 0.35 * far) * pulse + 0.3 * o} />
      {/* the light behind the doors: leaking at the seam before, flooding out after */}
      <rect x={-GW} y={-DH} width={GW * 2} height={DH} fill="url(#sy-light)" opacity={0.8 * o} />
      {o > 0 && <ellipse cx={0} cy={-DH * 0.5} rx={GW * 1.5} ry={DH * 0.75} fill="#fff4d0" opacity={0.22 * o} filter="url(#pw-b30)" />}
      {o < 1 && neon(`M0 -10 L0 ${-DH + 10}`, "#ffe9a8", 5, "seam", (1 - o) * (0.7 + 0.3 * pulse))}
      {o < 1 && <rect x={-GW} y={-8} width={GW * 2} height={8} fill="#ffe08a" opacity={0.7 * (1 - o)} filter="url(#pw-b4)" />}
      {door(-1)}{door(1)}
      {pillar(-1)}{pillar(1)}
      <path d={`${arch} L${GW + PW + 30} ${-PH + 30} Q0 ${-PH - 150} ${-(GW + PW + 30)} ${-PH + 30}Z`} fill="#15120c" />
      {neon(arch, GOLD, 6, "arch")}
      <text x={0} y={-PH - 40} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={104} letterSpacing={14} fill={GOLD} filter="url(#pw-b16)" opacity={0.9}>DREAM</text>
      <text x={0} y={-PH - 40} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={104} letterSpacing={14} fill="#fff1c8" stroke="#6a4a10" strokeWidth={2}>DREAM</text>
      {/* gold rays fanning out of the open gate along the road (toward us / back down the road) */}
      {flood > 0 && (
        <g opacity={flood} filter="url(#pw-b16)">
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const a = -0.5 + i * 0.22 + 0.03 * Math.sin(t * 0.05 + i), L = 2600;
            const y0 = -DH * 0.5 + (i - 2.5) * 90;
            return <path key={i} d={`M0 ${y0 - 60} L0 ${y0 + 60} L${-L} ${y0 + 60 + Math.tan(a) * L + 260} L${-L} ${y0 - 60 + Math.tan(a) * L - 260}Z`} fill="url(#sy-ray)" opacity={0.5 + 0.2 * Math.sin(t * 0.07 + i * 2)} />;
          })}
          <ellipse cx={-300} cy={0} rx={1600} ry={90} fill="#ffd27a" opacity={0.35} />
        </g>
      )}
    </g>
  );
};

// ---------------------------------------------------------------- FAILED imprints on the road
export const Imprint: React.FC<{ x: number; age: number; seed: number }> = ({ x, age, seed }) => {
  const fresh = Math.exp(-age / 8);
  return (
    <g transform={`translate(${x.toFixed(1)} ${-50}) scale(1 0.42) rotate(${((hash(seed) - 0.5) * 3).toFixed(2)})`} opacity={0.62 + 0.38 * fresh}>
      <rect x={-262} y={-82} width={524} height={150} rx={14} fill="none" stroke="#c8231c" strokeWidth={14} />
      <text x={0} y={42} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={124} letterSpacing={8} fill="#d4271e">FAILED</text>
      {fresh > 0.05 && <text x={0} y={42} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={124} letterSpacing={8} fill="#ff5a40" opacity={fresh} filter="url(#pw-b6)">FAILED</text>}
      {/* rubber texture: gaps in the ink */}
      {Array.from({ length: 9 }, (_, i) => <ellipse key={i} cx={-230 + hash(seed + i) * 460} cy={-60 + hash(seed * 3 + i) * 110} rx={12 + 20 * hash(i + seed)} ry={4} fill="#1d1d22" opacity={0.8} />)}
    </g>
  );
};

// ---------------------------------------------------------------- ambient ash (screen space, loops over 840 frames)
export const Ash: React.FC<{ t: number; warm: number }> = ({ t, warm }) => (
  <g>
    {Array.from({ length: 44 }, (_, k) => {
      const cyc = 1 + Math.floor(hash(k * 2.1) * 3), y = 1960 - (((t / FILM) * cyc * 2100 + hash(k * 3.7) * 2100) % 2100);
      const x = hash(k * 1.3) * 1080 + 24 * per(t + k * 40, 2);
      const tw = 0.5 + 0.5 * Math.sin((TAU * 6 * t) / FILM + k * 2);
      return <circle key={k} cx={x} cy={y} r={1.4 + 2.2 * hash(k * 5.1)} fill={k % 6 ? "#9c9ca6" : warm > 0.3 ? "#ffd58a" : "#c8a070"} opacity={(0.12 + 0.28 * tw) * clamp((1960 - y) / 200)} />;
    })}
  </g>
);
export const ease2 = sm;
