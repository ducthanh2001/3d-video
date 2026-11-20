// Shots, chapters 0-3 (hook, the napkin, a thousand jobs, ten past six). Each shot draws itself from its local frame t.
import React from "react";
import { clamp, lerp, springF } from "../../kit";
import { Cam, Bubble, ThinkPic, Thread, Glow, Rain, Tag, GOLD, RED, INK, sm, walking, YouTag } from "./draw";
import { Street, SkyBg, Stars, BigStar, Office, Kitchen, Stairwell, STAIR, Bus, CoffeeShop, Counter, AptKitchen, Note } from "./sets";
import { CupTop, Jar, Napkin, PhoneChat, Bike, Couch, Keys, CoffeeCan, PriceTag, Mug, CafeSketch } from "./props";
import { You, Lane, walkPose, apronOnShoulder, apronWorn, bikePose, scrubPose, sleepSit, carryUp, coatOn, POSES, EMOTE, HIP_H, AR, mixPose } from "./people";
import { Hero, LOOK_GREY, act } from "../../kit";
import type { Pose } from "../../kit";
import { S } from "./timing";

export type Shot = { at: number; draw: (t: number, d: number) => React.ReactNode };

// ---------------------------------------------------------------- shared pieces
/** the five o'clock street with the crowd walking left and YOU walking right. ox = YOU start x */
export const FiveOClock: React.FC<{ t: number; id: string; camKeys?: Parameters<typeof Cam>[0]["keys"]; withYou?: number; youX0?: number; youSpeed?: number; push?: number; thread?: number; sky?: "dusk" | "night"; dense?: number; red?: number; kid?: boolean }> = ({ t, id, camKeys, withYou = 0, youX0 = 300, youSpeed = 3.4, push = 0, thread = 0, sky = "dusk", dense = 1, red = 0, kid }) => {
  const y = walking(t, youX0, youSpeed, 0.9, 1.1);
  const ck = camKeys ?? [{ t: 0, x: youX0 + 300, y: 620, z: 1 }, { t: 400, x: youX0 + 300 + 400 * youSpeed, y: 620, z: 1, e: "linear" as const }];
  const camX = ck[0].x;
  return (
    <Cam t={t} keys={ck}>
      <Street f={t} camX={camX} sky={sky} id={id} clock={[5, 0]} />
      {thread > 0 && <><BigStar x={youX0 + 1300} y={60} s={1.1} /><Thread id={`${id}-th`} a={[youX0 + 1300, 60]} b={[y.x, 470]} p={thread} bow={-0.15} w={4} /></>}
      <Lane t={t} n={Math.round(14 * dense)} seed={3} xMin={-900} xMax={3400} ground={862} s={0.82} tone={120} withYou={withYou * 0.8} warmWithYou />
      <Lane t={t} n={Math.round(16 * dense)} seed={9} xMin={-900} xMax={3400} ground={890} s={0.95} tone={160} withYou={withYou} warmWithYou />
      <You x={y.x} y={924} s={1.1} pose={walkPose(y.phase, { push, energy: 0.9 })} hold={apronOnShoulder} />
      {kid && <><Hero x={500 + t * 3.0} y={924} s={0.85} pose={walkPose((t * 3.0) / 187)} look={{ ...LOOK_GREY, body: "#f2f2ee", glow: 0.3 }} hold={apronOnShoulder} /><Thread id={`${id}-kid`} a={[1500, 80]} b={[500 + t * 3.0, 560]} p={sm(30, 90, t)} w={3} /></>}
      <Lane t={t} n={Math.round(5 * dense)} seed={17} xMin={-900} xMax={3400} ground={980} s={1.14} tone={185} withYou={withYou} warmWithYou />
      {red > 0 && <rect x={-3000} y={-2000} width={9000} height={5000} fill={RED} opacity={0.08 * red} />}
    </Cam>
  );
};

/** coffee-shop wide: YOU behind the counter pouring, the 6:10 woman on the customer side */
const ShopWide: React.FC<{ t: number; clock: [number, number]; woman?: number; pour?: boolean; night?: boolean; owner?: number; cam?: Parameters<typeof Cam>[0]["keys"]; extra?: React.ReactNode; apron?: number; nod?: number; youPose?: Pose; youHold?: (j: Joints) => React.ReactNode }> = ({ t, clock, woman = 0, pour = true, night, owner = 0, cam, extra, apron = 1, nod = 0, youPose, youHold }) => {
  const pp: Pose = pour
    ? { hip: [0, -HIP_H], lean: 10 + Math.sin(t * 0.08) * 2, head: 26, hN: [86, 26 + Math.sin(t * 0.2) * 6], hF: [70, 44], fN: [16, 0], fF: [-16, 0], elbow: 1 }
    : POSES.idle(t);
  const wx = lerp(2300, 1620, sm(0, 50, woman * 60));
  const wPose: Pose = { hip: [0, -HIP_H], lean: -2, head: 10 + nod * 18 * Math.max(0, Math.sin(t * 0.2)), hN: [14, AR - 12], hF: [-10, AR - 12], fN: [14, 0], fF: [-14, 0] };
  return (
    <Cam t={t} keys={cam ?? [{ t: 0, x: 960, y: 560, z: 1 }, { t: 300, x: 1000, y: 560, z: 1.06 }]}>
      <CoffeeShop f={t} clock={clock} night={night} />
      <You x={1010} y={1000} pose={youPose ?? pp} hold={youHold ?? ((j) => <g>{apron > 0 && apronWorn(j)}<path d={`M${j.wN[0] - 10} ${j.wN[1] - 18} l40 0 l-6 54 l-30 0 z`} fill="#c9c9c9" stroke={INK} strokeWidth={4} /></g>)} />
      {owner > 0 && <Hero x={lerp(-200, 520, sm(0, 1, owner))} y={1000} s={1.05} look={LOOK_GREY} pose={owner < 1 ? walkPose(owner * 4) : POSES.point()} hold={apronWorn} />}
      <Counter />
      <g transform="translate(1125 800)"><Mug /></g>
      {woman > 0 && <Hero x={wx} y={1050} s={1.05} pose={wPose} flip look={LOOK_GREY} behind={coatOn()} />}
      {extra}
    </Cam>
  );
};

/** top-down cup insert on a wooden counter */
const CupInsert: React.FC<{ t: number; art: "potato" | "sad" | "heart"; pourT?: number; glow?: number; z?: number }> = ({ t, art, pourT = 40, glow = 0, z = 1.05 }) => {
  const fill = sm(6, pourT, t);
  return (
    <Cam t={t} keys={[{ t: 0, x: 960, y: 540, z: 1 }, { t: 120, x: 960, y: 560, z }]}>
      <rect x={-500} y={-500} width={3000} height={2200} fill="url(#cf-wood)" />
      <ellipse cx={900} cy={420} rx={900} ry={520} fill="#fff" opacity={0.07} filter="url(#k-blur30)" />
      <g transform="translate(960 560)"><CupTop r={300} art={art} fill={fill} target glow={glow} /></g>
      {t < pourT + 6 && <g transform={`translate(0 ${-sm(pourT - 6, pourT + 6, t) * 300})`}>
        <path d="M1010 -40 L1010 120 Q1010 150 1040 150 L1150 150 Q1180 150 1180 120 L1180 -40 Z" fill="#c7c7c7" stroke={INK} strokeWidth={6} />
        <path d="M1010 140 Q1000 200 980 300" stroke="#f3ece2" strokeWidth={10} fill="none" strokeLinecap="round" opacity={0.9} />
      </g>}
    </Cam>
  );
};

/** close-up of the CAFÉ jar on the kitchen counter */
const JarInsert: React.FC<{ t: number; amount: number; fill: number; drop?: number[]; red?: boolean; label?: string }> = ({ t, amount, fill, drop = [], red, label }) => (
  <Cam t={t} keys={[{ t: 0, x: 960, y: 560, z: 1 }, { t: 200, x: 960, y: 540, z: 1.08 }]}>
    <rect x={-400} y={-400} width={2800} height={2000} fill="#26272c" />
    <rect x={-400} y={-400} width={2800} height={1210} fill="url(#cf-wall)" />
    <rect x={-400} y={810} width={2800} height={60} fill="#55575f" stroke={INK} strokeWidth={5} />
    <rect x={-400} y={870} width={2800} height={600} fill="#2a2c33" />
    <ellipse cx={960} cy={300} rx={600} ry={300} fill="#fff" opacity={0.05} filter="url(#k-blur30)" />
    <g transform="translate(960 812)"><Jar amount={amount} fill={fill} s={1.25} red={red} /></g>
    {drop.map((t0, i) => {
      const k = clamp((t - t0) / 14);
      return k > 0 && k < 1 ? <rect key={i} x={930 + (i % 3) * 20} y={lerp(100, 520, k * k)} width={80} height={36} rx={4} fill="#93ad7d" stroke="#4c6340" strokeWidth={3} transform={`rotate(${k * 120 + i * 30} ${960} ${lerp(100, 520, k * k)})`} /> : null;
    })}
    {label && <Tag x={960} y={150} s={label} size={64} c={GOLD} a={sm(10, 22, t)} />}
  </Cam>
);

const youOffice = (t: number): Pose => ({ ...POSES.sit(110), lean: 26, head: 30, hN: [80, 66 + Math.sin(t * 0.4) * 4], hF: [64, 76], elbow: 1 });

// ---------------------------------------------------------------- the shots
export const SHOTS_A: Shot[] = [
  // 0. FIVE O'CLOCK --------------------------------------------------------------------------------------------------
  { at: 0, draw: (t) => <FiveOClock t={t} id="s1" thread={sm(40, 110, t)} youX0={260} /> },
  { at: S(4), draw: (t, d) => (
    <g>
      <Cam t={t} keys={[{ t: 0, x: 960, y: 700, z: 1 }, { t: d, x: 960, y: 240, z: 1.05 }]}>
        <Street f={t} sky="dusk" id="s2" />
        <BigStar x={1200} y={-80} s={1.4} />
        <Lane t={t + 300} n={14} seed={9} xMin={-900} xMax={3400} ground={890} s={0.95} tone={160} />
      </Cam>
      <g opacity={sm(30, 60, t)}>
        <text x={960} y={140} textAnchor="middle" fontFamily='Georgia, serif' fontStyle="italic" fontSize={44} fill="#f3efe4" stroke="#000" strokeWidth={5} paintOrder="stroke">"When you want something, all the universe</text>
        <text x={960} y={200} textAnchor="middle" fontFamily='Georgia, serif' fontStyle="italic" fontSize={44} fill="#f3efe4" stroke="#000" strokeWidth={5} paintOrder="stroke">conspires in helping you to achieve it."</text>
        <text x={960} y={258} textAnchor="middle" fontFamily='Georgia, serif' fontSize={30} letterSpacing={4} fill={GOLD} stroke="#000" strokeWidth={4} paintOrder="stroke">PAULO COELHO</text>
      </g>
    </g>
  ) },
  { at: S(2), draw: (t) => {
    // rain on the window, keys dropping onto a wet counter
    const k = sm(20, 40, t, "in"), b = t > 40 ? Math.abs(Math.sin((t - 40) * 0.4)) * Math.exp(-(t - 40) * 0.12) : 0;
    return (
      <Cam t={t} keys={[{ t: 0, x: 960, y: 540, z: 1 }, { t: 160, x: 960, y: 560, z: 1.1 }]}>
        <rect x={-400} y={-400} width={2800} height={1300} fill="#1e2228" />
        <rect x={-400} y={700} width={2800} height={900} fill="#2f3239" />
        <rect x={-400} y={700} width={2800} height={20} fill="#55575f" />
        <Rain f={t} a={0.6} y1={700} />
        <ellipse cx={960} cy={780} rx={300} ry={30} fill="#9fb6d0" opacity={0.1} />
        <g transform={`translate(960 ${lerp(-200, 740, k) - b * 40})`}><Keys s={1.4} rot={70} glow={sm(40, 70, t)} /></g>
        <path d={`M1700 ${lerp(-100, 300, sm(0, 30, t))} q-40 120 -260 380`} stroke="#5a5c62" strokeWidth={46} fill="none" strokeLinecap="round" opacity={sm(0, 10, t) * (1 - sm(46, 70, t))} />
      </Cam>
    );
  } },
  { at: S(13), draw: (t) => <JarInsert t={t} amount={340} fill={0.04} label="$340" /> },

  // 1. THE NAPKIN --------------------------------------------------------------------------------------------------
  { at: S(14), draw: (t, d) => (
    <Cam t={t} keys={[{ t: 0, x: 900, y: 560, z: 1 }, { t: d, x: 900, y: 600, z: 1.18 }]}>
      <Office f={t} />
      <OfficeFloor f={t} front={[150, 1350]} />
      <OfficeChair x={760} y={950} />
      <Desk x={760} y={950} f={t} seed={4} />
      <You x={760} y={950} pose={youOffice(t)} />
      <rect x={880} y={782} width={110} height={10} fill="#f7f5ef" stroke="#cfcac0" strokeWidth={2} />
      <g transform="translate(1050 790)"><Mug s={0.6} paper /></g>
      <ThinkPic t={t} t0={40} at={[1180, 300]} tip={[860, 560]} w={300} h={200}><g transform="scale(0.5)"><CafeSketch p={sm(40, 120, t)} /></g></ThinkPic>
      <Tag x={1700} y={140} s="12:30" size={56} c="#cfd3d8" />
    </Cam>
  ) },
  { at: S(15), draw: (t, d) => (
    <Cam t={t} keys={[{ t: 0, x: 960, y: 540, z: 1 }, { t: d, x: 960, y: 540, z: 1.15 }]}>
      <rect x={-400} y={-400} width={2800} height={2000} fill="#4a4c55" />
      <rect x={-400} y={-400} width={2800} height={2000} fill="url(#cf-winlight)" opacity={0.5} />
      <g transform="translate(960 560) rotate(-4)"><Napkin p={sm(0, d - 20, t)} s={1.05} /></g>
      {(() => { const p = sm(0, d - 20, t); const x = 960 - 300 + 300 + Math.sin(p * 40) * 160, y = 560 - 200 + p * 380; return <g transform={`translate(${x} ${y}) rotate(-30)`}><rect x={-10} y={-200} width={20} height={200} fill="#2c4a8a" stroke={INK} strokeWidth={3} /><path d="M-10 0 L0 26 L10 0 Z" fill="#ddd" stroke={INK} strokeWidth={3} /></g>; })()}
    </Cam>
  ) },
  { at: S(16), draw: (t) => {
    const k = sm(10, 26, t, "bounce");
    return (
      <Cam t={t} keys={[{ t: 0, x: 960, y: 540, z: 1.1 }, { t: 30, x: 960, y: 540, z: 1.0, e: "burst" }]}>
        <rect x={-400} y={-400} width={2800} height={2000} fill="#4a4c55" />
        <g transform="translate(960 560) rotate(-4)"><Napkin p={1} s={1.05} /></g>
        <g transform={`translate(${960} ${lerp(-300, 560, k)})`}><PriceTag text="$100,000+" s={1.4} rot={-8} /></g>
      </Cam>
    );
  } },
  { at: S(17), draw: (t, d) => {
    // YOU drops the money in, writes CAFÉ on the jar
    const pose = act(t, [{ at: 0, pose: { ...POSES.stand(), hN: [70, 20], hF: [40, 60] } }, { at: 30, pose: { ...POSES.stand(), lean: 14, head: 24, hN: [96, 30], hF: [40, 70] }, move: 12 }, { at: 70, pose: { ...POSES.stand(), lean: 10, head: 20, hN: [86, 10 + Math.sin(t * 0.6) * 8], hF: [70, 40] }, move: 10 }]);
    return (
      <Cam t={t} keys={[{ t: 0, x: 900, y: 600, z: 1 }, { t: d, x: 1040, y: 640, z: 1.25 }]}>
        <AptKitchen f={t} night />
        <You x={760} y={950} pose={pose} />
        <g transform="translate(1000 600)"><Jar amount={340} fill={sm(30, 50, t) * 0.04} s={0.55} label={t > 70} /></g>
      </Cam>
    );
  } },
  { at: S(18), draw: (t, d) => (
    <Cam t={t} keys={[{ t: 0, x: 1000, y: 580, z: 1.05 }, { t: d, x: 1040, y: 560, z: 1.12 }]}>
      <Office f={t} />
      <OfficeFloor f={t} front={[150]} />
      <OfficeChair x={760} y={950} />
      <Desk x={760} y={950} f={t} seed={4} />
      <You x={760} y={950} pose={{ ...youOffice(t), head: lerp(30, -6, sm(50, 70, t)), hN: t > 60 ? [60, 30] : youOffice(t).hN }} />
      {[1300, 1460, 1620].map((x, i) => <Hero key={i} x={x} y={952} s={1.0} flip look={LOOK_GREY} pose={{ ...EMOTE.handsOnKnees(), lean: 30 + Math.sin(t * 0.5 + i) * 10, head: -10 }} />)}
      <Bubble t={t} t0={14} at={[1470, 400]} tip={[1440, 560]} text="CAN YOU EVEN|MAKE [TOAST]?" size={48} />
    </Cam>
  ) },
  { at: S(19), draw: (t) => (
    <Cam t={t} keys={[{ t: 0, x: 960, y: 540, z: 1 }, { t: 160, x: 960, y: 540, z: 1.06 }]}>
      <rect x={-400} y={-400} width={2800} height={2000} fill="#101116" />
      <g transform="translate(960 560)"><PhoneChat s={0.92} glow msgs={[{ text: "BAR AT 8?", show: sm(4, 14, t) }, { text: "COMING??", show: sm(20, 30, t) }, { me: true, text: "CAN'T. WORKING.", show: sm(70, 82, t) }]} /></g>
    </Cam>
  ) },
  { at: S(20), draw: (t, d) => {
    const pose = act(t, [{ at: 0, pose: walkPose(t / 30) }, { at: 30, pose: { ...POSES.stand(), lean: 6, head: 24, hN: [10, 70], hF: [-10, 66], elbow: 1 }, move: 10 }]);
    return (
      <Cam t={t} keys={[{ t: 0, x: 900, y: 600, z: 1 }, { t: d, x: 960, y: 620, z: 1.12 }]}>
        <SkyBg sky="night" id="s13" /><Stars f={t} n={60} />
        <rect x={-400} y={140} width={2800} height={800} fill="#33353c" />
        {Array.from({ length: 14 }, (_, i) => <rect key={i} x={-400} y={140 + i * 56} width={2800} height={3} fill="#2a2c32" />)}
        <rect x={760} y={480} width={240} height={420} fill="#1c1d21" stroke="#4a4c54" strokeWidth={10} />
        <rect x={720} y={420} width={320} height={50} fill="#2b2c31" /><Tag x={880} y={458} s="STAFF ONLY" size={34} c="#cfd3d8" />
        <circle cx={1080} cy={380} r={60} fill="#ffe4b0" opacity={0.35} filter="url(#k-blur30)" /><rect x={1060} y={370} width={40} height={20} rx={6} fill="#fff1cf" />
        {[0, 1, 2].map((i) => { const p = (t * 0.015 + i / 3) % 1; return <circle key={i} cx={1300 + Math.sin(p * 5) * 30} cy={300 - p * 300} r={40 + p * 80} fill="#fff" opacity={(1 - p) * 0.1} filter="url(#k-blur30)" />; })}
        <rect x={-400} y={900} width={2800} height={400} fill="#1a1b1f" />
        <You x={lerp(400, 640, sm(0, 30, t))} y={920} pose={pose} hold={(j) => (t > 30 ? apronWorn(j) : apronOnShoulder(j))} />
      </Cam>
    );
  } },

  // 2. A THOUSAND JOBS ----------------------------------------------------------------------------------------------------
  { at: S(27), draw: (t, d) => (
    <Cam t={t} keys={[{ t: 0, x: 960, y: 520, z: 1 }, { t: d, x: 980, y: 540, z: 1.1 }]}>
      <Kitchen f={t} clock={[11, Math.min(59, 50 + Math.floor(t / 12))]} />
      {[300, 1550].map((x, i) => <Hero key={i} x={x + Math.sin(t * 0.03 + i) * 60} y={1040} s={1.35} look={LOOK_GREY} pose={walkPose(t / 40 + i)} flip={i === 1} hold={(j) => <g>{chefHat(j)}</g>} />)}
      {/* dish stacks: grows on the left, shrinks? no, both grow */}
      {[0, 1].map((k) => <g key={k}>{Array.from({ length: 6 + Math.floor(sm(0, d, t) * 8) + k * 3 }, (_, i) => <ellipse key={i} cx={680 - k * 120} cy={600 - i * 14} rx={70} ry={12} fill="#e8e6e0" stroke={INK} strokeWidth={3} />)}</g>)}
      <You x={980} y={1040} s={1.4} pose={scrubPose(t)} hold={(j) => <g>{apronWorn(j)}<ellipse cx={j.wN[0]} cy={j.wN[1] - 4} rx={36} ry={10} fill="#e8e6e0" stroke={INK} strokeWidth={3} /></g>} />
      <rect x={-600} y={640} width={3200} height={40} fill="#a9adb4" opacity={0} />
    </Cam>
  ) },
  { at: S(28), draw: (t, d) => {
    const pose = act(t, [{ at: 0, pose: EMOTE.rubNeck() }, { at: 40, pose: { ...EMOTE.trudge(), hF: [-30, 10], elbow: 1 }, move: 14 }]);
    return (
      <Cam t={t} keys={[{ t: 0, x: 960, y: 600, z: 1.15 }, { t: d, x: 960, y: 600, z: 1.25 }]}>
        <Kitchen f={t} clock={[0, 20]} />
        <You x={960} y={1040} s={1.4} pose={pose} hold={apronWorn} />
        {[0, 1, 2].map((i) => { const p = (t * 0.03 + i / 3) % 1; return <circle key={i} cx={1020 + i * 10} cy={440 - p * 80} r={7} fill="#cfe3ff" opacity={1 - p} />; })}
      </Cam>
    );
  } },
  { at: S(29), draw: (t, d) => (
    <Cam t={t} keys={[{ t: 0, x: 960, y: 540, z: 1 }, { t: d, x: 960, y: 540, z: 1.06 }]}>
      <rect x={-400} y={-400} width={2800} height={2000} fill="#101116" />
      <g transform="translate(960 560)">
        <rect x={-560} y={-330} width={1120} height={660} rx={50} fill="#111216" stroke="#3a3b42" strokeWidth={12} />
        <svg x={-520} y={-290} width={1040} height={580} viewBox="0 0 1920 1080">
          <Kitchen f={t} clock={[9, 5]} />
          <You x={960} y={1040} s={1.4} pose={{ ...EMOTE.armsWide(), hN: [86 + Math.sin(t * 0.3) * 10, -104], hF: [-52, -112 + Math.sin(t * 0.3) * 10] }} hold={apronWorn} />
          <Bubble t={t} t0={8} at={[1300, 300]} tip={[1060, 470]} text="HAPPY|BIRTHDAY!" size={70} />
        </svg>
        <circle cx={-500} cy={-270} r={16} fill={RED} /><text x={-470} y={-258} fontFamily="Arial" fontWeight={700} fontSize={30} fill="#fff">REC</text>
      </g>
      <Tag x={960} y={1010} s="SORRY I MISSED IT" size={44} c="#cfd3d8" a={sm(20, 34, t)} />
    </Cam>
  ) },
  { at: S(30), draw: (t) => <FiveOClock t={t + 200} id="s19" youX0={100} /> },
  { at: S(31), draw: (t, d) => <FiveOClock t={t} id="s20" youX0={500} youSpeed={2.2} push={1} dense={1.5} red={1} camKeys={[{ t: 0, x: 760, y: 640, z: 1.25 }, { t: d, x: 760 + d * 2.2, y: 640, z: 1.3, e: "linear" }]} /> },
  { at: S(32), draw: (t, d) => (
    <Cam t={t} keys={[{ t: 0, x: 960, y: 600, z: 1 }, { t: d, x: 1050, y: 560, z: 1.2 }]}>
      <Street f={t} sky="night" id="s22" clock={[11, 40]} />
      <rect x={700} y={420} width={760} height={480} fill="#121317" stroke="#2b2c31" strokeWidth={16} />
      <rect x={700} y={420} width={760} height={480} fill="#ffe8bf" opacity={0.08} />
      <g transform="translate(1180 760)"><g transform="scale(0.9)"><rect x={-180} y={0} width={360} height={30} fill="#3a3b42" /></g></g>
      <g transform="translate(1180 760)">{/* the machine in the window */}<g transform="scale(0.9)"><Hero x={0} y={0} pose={POSES.stand()} opacity={0} /></g></g>
      <g transform="translate(1180 760) scale(0.9)"><rect x={-150} y={-250} width={300} height={250} rx={18} fill="#2a2b31" stroke={INK} strokeWidth={6} /><circle cx={-30} cy={-222} r={13} fill={GOLD} /></g>
      <rect x={700} y={420} width={760} height={480} fill="url(#cf-winlight)" />
      <Tag x={1180} y={480} s="$1,899" size={54} c={RED} />
      <You x={560} y={918} pose={{ ...POSES.stand(), head: -6, lean: 4 }} hold={apronOnShoulder} />
    </Cam>
  ) },

  // 3. TEN PAST SIX ------------------------------------------------------------------------------------------------------
  { at: S(42), draw: (t) => { const tie = apronTie(sm(16, 90, t, "linear")); return <ShopWide t={t} clock={[5, 0]} pour={false} youPose={tie.pose} youHold={tie.hold} cam={[{ t: 0, x: 980, y: 600, z: 1.5 }, { t: 100, x: 960, y: 580, z: 1.35 }, { t: 200, x: 960, y: 560, z: 1.05 }]} />; } },
  { at: S(43), draw: (t, d) => (t < d * 0.5 ? <CupInsert t={t} art="potato" /> : <CupInsert t={t - d * 0.5} art="sad" />) },
  { at: S(44), draw: (t) => <ShopWide t={t} clock={[6, 10]} woman={1} cam={[{ t: 0, x: 1100, y: 560, z: 1.0 }, { t: 200, x: 1200, y: 600, z: 1.12 }]} /> },
  { at: S(45), draw: (t, d) => {
    const k = sm(10, 30, t);
    return (
      <Cam t={t} keys={[{ t: 0, x: 960, y: 560, z: 1.3 }, { t: d, x: 1100, y: 560, z: 1.05 }]}>
        <CoffeeShop f={t} clock={[6, 12]} />
        <Counter />
        <g transform="translate(1000 800)"><path d="M-50 -110 L50 -110 L44 0 L-44 0 Z" fill="#cfe3ff" fillOpacity={0.2} stroke="#dfe8f0" strokeWidth={5} /><Tag x={0} y={-40} s="TIPS" size={30} c="#cfd3d8" /></g>
        <rect x={980} y={lerp(560, 760, k)} width={60} height={28} rx={3} fill="#93ad7d" stroke="#4c6340" strokeWidth={3} opacity={k < 1 ? 1 : 0.9} />
        <Hero x={lerp(1400, 2400, sm(40, d, t))} y={1050} s={1.05} flip={t < 40} look={LOOK_GREY} pose={t < 40 ? POSES.stand() : walkPose((t - 40) / 30)} behind={coatOn()} />
      </Cam>
    );
  } },
  { at: S(46), draw: (t) => <ShopWide t={t} clock={[11, 30]} night owner={sm(30, 70, t)} cam={[{ t: 0, x: 960, y: 600, z: 1.05 }, { t: 160, x: 860, y: 600, z: 1.0 }]} extra={<g transform="translate(1180 800)"><rect x={-20} y={-60} width={40} height={60} fill="#f1ede4" stroke={INK} strokeWidth={3} /><Tag x={0} y={-24} s="MILK" size={14} c={INK} /></g>} /> },
  { at: S(47), draw: (t) => <ShopWide t={t} clock={[11, 32]} night owner={1} cam={[{ t: 0, x: 860, y: 600, z: 1.0 }, { t: 160, x: 900, y: 640, z: 1.15 }]} extra={<g>
    <g transform={`translate(${lerp(600, 840, sm(10, 30, t))} 790)`}><Keys s={0.5} rot={80} glow={sm(30, 50, t)} /></g>
    <Bubble t={t} t0={20} at={[520, 380]} tip={[540, 560]} text="LOCK UP WHEN|YOU'RE DONE." size={42} />
    <Thread id="th1" a={[840, 790]} b={[1010, 640]} p={sm(40, 70, t)} />
  </g>} /> },
  { at: S(48), draw: (t, d) => (
    <Cam t={t} keys={[{ t: 0, x: 960, y: 560, z: 1 }, { t: d, x: 960, y: 560, z: 1.18 }]}>
      <rect x={-400} y={-400} width={2800} height={2000} fill="url(#cf-wood)" />
      <rect x={-400} y={-400} width={2800} height={2000} fill="#000" opacity={0.45} />
      <Glow x={960} y={540} r={300} a={0.25 + 0.2 * Math.sin(t * 0.15)} />
      <g transform="translate(960 520)"><Keys s={2.2} rot={-14} glow={0.8 + 0.2 * Math.sin(t * 0.15)} /></g>
      <Thread id="th1b" a={[960, 600]} b={[1900, 200]} p={sm(10, 50, t)} w={6} />
      <Tag x={960} y={960} s="1" size={80} c={GOLD} a={sm(30, 44, t)} />
    </Cam>
  ) },
  { at: S(49), draw: (t, d) => (t < d * 0.55 ? <CupInsert t={t} art="heart" glow={sm(30, 50, t)} pourT={36} /> : <ShopWide t={t} clock={[6, 10]} woman={1} nod={1} cam={[{ t: 0, x: 1300, y: 600, z: 1.15 }, { t: 100, x: 1300, y: 600, z: 1.2 }]} />) },
];

import { chefHat, apronTie } from "./people";
import { BakeryStall } from "./details";
import type { Joints } from "../../kit";
import { OfficeChair, Desk, OfficeFloor } from "./details";
export const keep = { Stairwell, STAIR, Bus, Bike, Couch, CoffeeCan, bikePose, carryUp, BakeryStall, springF, YouTag, mixPose, CafeSketch, Note, sleepSit };
