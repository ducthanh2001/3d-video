// Shots, chapters 4-8 (the cart, the fall, the keys, opening day, five o'clock).
import React from "react";
import { clamp, lerp, hash } from "../../kit";
import { Cam, Bubble, Thread, Glow, Rain, Tag, GOLD, RED, INK, sm, walking, distAt } from "./draw";
import { Street, Market, Office, AptKitchen, CornerShop, NightSky, Note, SkyBg, Stars, BigStar } from "./sets";
import { Jar, Napkin, Bike, Keys, CroissantBox, CoffeeCan, CoffeeCart, Mug, PhoneChat } from "./props";
import { You, Lane, walkPose, apronOnShoulder, apronWorn, bikePose, coatOn, chefHat, braceOn, sitFloor, POSES, EMOTE, HIP_H, AR } from "./people";
import { Hero, LOOK_GREY, STRIDE } from "../../kit";
import type { Pose, Joints } from "../../kit";
import { FiveOClock } from "./shots1";
import { OfficeChair, Desk, OfficeFloor } from "./details";
import { WalkInQueue, BAKER_LOOK, bakerHold } from "./jobs";
import type { Shot } from "./shots1";
import { S } from "./timing";

const CART_X = 620, MG = 940; // the cart spot at the market (next to the trash cans), market ground

/** YOU behind the cart, serving */
const serve = (t: number): Pose => ({ hip: [0, -HIP_H], lean: 8, head: 14, hN: [70 + Math.sin(t * 0.18) * 14, 40], hF: [58, 54], elbow: 1, fN: [16, 0], fF: [-16, 0] });
/** a queue of customers in front of the cart; n grows; each one steps forward */
const Queue: React.FC<{ t: number; n: number; x0: number; seed: number; ground?: number; s?: number; dir?: number; types?: ("chef" | "coat" | "bag" | "plain")[] }> = ({ t, n, x0, seed, ground = MG, s = 0.95, dir = 1, types }) => (
  <g>
    {Array.from({ length: Math.max(0, Math.floor(n)) }, (_, i) => n - 1 - i).map((i) => {
      const g = 120 + Math.round(hash(seed + i) * 70);
      const ty = types ? types[i % types.length] : "plain";
      const hold = ty === "chef" ? chefHat : ty === "coat" ? coatOn("#5b5d63") : undefined;
      return <Hero key={i} x={x0 + dir * i * 95} y={ground + (i % 2) * 6} s={s * (0.95 + hash(seed + i * 3) * 0.1)} flip={dir > 0} look={{ ...LOOK_GREY, body: `rgb(${g},${g},${g})` }} pose={{ ...POSES.idle(t + i * 13), head: 4 }} hold={hold as ((j: Joints) => React.ReactNode) | undefined} shadow={0.25} />;
    })}
  </g>
);
const CupCounter: React.FC<{ n: number }> = ({ n }) => (
  <g transform="translate(1560 110)">
    <rect x={-170} y={-60} width={340} height={110} rx={16} fill="#111" opacity={0.75} stroke="#444" strokeWidth={3} />
    <text x={-120} y={20} fontFamily='Impact, sans-serif' fontSize={40} fill="#cfd3d8">CUPS</text>
    <text x={140} y={22} textAnchor="end" fontFamily='Impact, sans-serif' fontSize={66} fill={GOLD}>{Math.round(n)}</text>
  </g>
);

export const SHOTS_B: Shot[] = [
  // 4. THE CART ------------------------------------------------------------------------------------------------------------
  { at: S(50), draw: (t, d) => {
    // dawn street: YOU pushes the used cart with its bad wheel
    const x = 200 + t * 3;
    return (
      <Cam t={t} keys={[{ t: 0, x: 600, y: 600, z: 1 }, { t: d, x: 600 + d * 3, y: 600, z: 1, e: "linear" }]}>
        <Street f={t} camX={600 + t * 3} sky="dawn" id="s31" clock={[4, 50]} />
        <g transform={`translate(${x + 300} 920)`}><CoffeeCart wob={Math.sin(t * 0.5) * 14} open={false} f={t} /></g>
        <You x={x} y={920} pose={{ ...POSES.push(), hip: [-22, -HIP_H + 22 + Math.abs(Math.sin(t * 0.2)) * 4], fN: walkPose(t * 3 / 208).fN, fF: walkPose(t * 3 / 208).fF }} />
        <Tag x={x + 170} y={980} s="BAD WHEEL" size={30} c="#cfd3d8" a={sm(30, 40, t) * (1 - sm(110, 120, t))} />
      </Cam>
    );
  } },
  { at: S(51), draw: (t, d) => (
    <Cam t={t} keys={[{ t: 0, x: 1100, y: 560, z: 0.8 }, { t: d, x: 760, y: 600, z: 1.0 }]}>
      <Market f={t} id="s32" />
      <g transform={`translate(${CART_X} ${MG})`}><CoffeeCart f={t} /></g>
      <You x={CART_X + 40} y={MG - 4} pose={serve(t * 0.3)} hold={apronWorn} />
      <Tag x={360} y={MG - 210} s="WORST SPOT" size={34} c="#cfd3d8" a={sm(40, 52, t)} />
    </Cam>
  ) },
  { at: S(52), draw: (t) => (
    <Cam t={t} keys={[{ t: 0, x: 760, y: 600, z: 1.05 }, { t: 200, x: 820, y: 600, z: 1.12 }]}>
      <Market f={t} id="s33" />
      <g transform={`translate(${CART_X} ${MG})`}><CoffeeCart f={t} /></g>
      <You x={CART_X + 40} y={MG - 4} pose={t > 90 ? { ...EMOTE.handsOnKnees() } : serve(t)} hold={apronWorn} />
      <Hero x={lerp(1500, 1000, sm(10, 50, t))} y={MG} s={1.0} flip look={LOOK_GREY} pose={t < 50 ? walkPose(t / 30) : POSES.point()} />
      <Bubble t={t} t0={50} t1={110} at={[1140, 400]} tip={[1010, 540]} text="LEMONADE?" size={52} />
      <CupCounter n={Math.min(14, t / 6)} />
    </Cam>
  ) },
  { at: S(53), draw: (t, d) => {
    // the old baker next door; on the fourth Sunday he brings yesterday's croissants
    const week = Math.min(4, 1 + Math.floor((t / (d * 0.5)) * 3));
    const give = sm(d * 0.5, d * 0.68, t);
    return (
      <Cam t={t} keys={[{ t: 0, x: 900, y: 560, z: 0.95 }, { t: d, x: 820, y: 580, z: 1.1 }]}>
        <Market f={t} id="s34" />
        <g transform={`translate(${CART_X} ${MG})`}><CoffeeCart f={t} /></g>
        <You x={CART_X + 40} y={MG - 4} pose={serve(t)} hold={apronWorn} />
        <Hero x={lerp(1250, 900, give)} y={MG} s={1.0} flip look={{ ...LOOK_GREY, body: "#b9b9b9" }} pose={give > 0 && give < 1 ? walkPose(t / 30) : { ...POSES.carry(), hN: [64, 40], hF: [54, 46] }} hold={(j) => <g>{chefHat(j)}{apronWorn(j)}{give > 0 && <g transform={`translate(${j.wN[0]} ${j.wN[1] - 20}) scale(0.45)`}><CroissantBox /></g>}</g>} />
        <Tag x={1620} y={130} s={`SUNDAY ${week}`} size={50} c="#cfd3d8" />
        <Bubble t={t} t0={d * 0.7} at={[1180, 360]} tip={[930, 520]} text="SELL THEM.|KEEP THE MONEY." size={44} />
        <Thread id="th2" a={[900, 700]} b={[CART_X + 40, 560]} p={sm(d * 0.72, d * 0.9, t)} />
      </Cam>
    );
  } },
  { at: S(54), draw: (t, d) => (
    <Cam t={t} keys={[{ t: 0, x: 900, y: 580, z: 1 }, { t: d, x: 1100, y: 560, z: 0.9 }]}>
      <Market f={t} id="s35" trash={null} bakery={140} bakeryShrink={1} />
      <Hero x={300} y={MG - 4} look={BAKER_LOOK} pose={{ ...POSES.idle(t), head: 6 }} hold={bakerHold} />
      <g transform={`translate(${CART_X} ${MG})`}><CoffeeCart f={t} /></g>
      <You x={CART_X + 40} y={MG - 4} pose={serve(t)} hold={apronWorn} />
      <WalkInQueue t={t} nAt={(q) => 1 + sm(0, d * 0.5, q) * 3 + sm(d * 0.5, d, q) * 4} x0={CART_X + 330} seed={5} ground={MG} hold={(i) => [chefHat, chefHat, chefHat, coatOn("#5b5d63"), undefined, coatOn("#5b5d63"), undefined][i % 7]} />
      {[0, 1, 2].map((i) => <Thread key={i} id={`th35${i}`} a={[CART_X + 330 + i * 95, 520]} b={[CART_X + 40, 540]} p={sm(20 + i * 20, 60 + i * 20, t)} w={3} />)}
      <Tag x={1100} y={300} s="THE STEAKHOUSE COOKS" size={40} c="#e8e1d2" a={sm(10, 24, t) * (1 - sm(d * 0.5 - 10, d * 0.5, t))} />
      <Tag x={1300} y={300} s="YOUR DELIVERY CUSTOMERS" size={40} c="#e8e1d2" a={sm(d * 0.5, d * 0.5 + 14, t)} />
    </Cam>
  ) },
  { at: S(55), draw: (t, d) => (
    <Cam t={t} keys={[{ t: 0, x: 1100, y: 560, z: 0.85 }, { t: d, x: 1300, y: 540, z: 0.75 }]}>
      <Market f={t} id="s36" sky={t < d * 0.5 ? "dawn" : "day"} trash={null} bakery={140} bakeryShrink={1} />
      <Hero x={300} y={MG - 4} look={BAKER_LOOK} pose={{ ...POSES.idle(t), head: 6 }} hold={bakerHold} />
      <g transform={`translate(${CART_X} ${MG})`}><CoffeeCart f={t} /></g>
      <You x={CART_X + 40} y={MG - 4} pose={serve(t * 1.6)} hold={apronWorn} />
      <WalkInQueue t={t} nAt={(q) => 6 + sm(0, d, q) * 14} x0={CART_X + 330} seed={8} s={0.92} ground={MG} />
      <CupCounter n={t < d * 0.45 ? lerp(14, 60, sm(0, d * 0.4, t)) : lerp(60, 200, sm(d * 0.5, d * 0.95, t))} />
    </Cam>
  ) },
  { at: S(56), draw: (t) => <FiveOClock t={t + 100} id="s37" youX0={200} withYou={0.25} /> },

  // 5. THE FALL --------------------------------------------------------------------------------------------------------------
  { at: S(22), draw: (t, d) => {
    // the curb: a hard cut on a flash, then the bike on the ground, a wheel still spinning; YOU sits holding the wrist; the brace
    const flash = t < 6 ? 1 - t / 6 : 0;
    return (
      <g>
        <Cam t={t} keys={[{ t: 0, x: 960, y: 640, z: 1.2 }, { t: d, x: 960, y: 620, z: 1.05 }]}>
          <Street f={t} sky="night" rain id="s39" clock={[9, 41]} />
          <rect x={700} y={890} width={600} height={30} fill="#55575f" />
          <g transform="translate(1250 930) rotate(-80)"><Bike a={t * 6} box={false} /></g>
          <g transform="translate(1450 925)"><rect x={-60} y={-60} width={130} height={60} rx={6} fill="#3d3f47" stroke={INK} strokeWidth={4} /></g>
          <You x={880} y={930} pose={{ ...POSES.sit(10), hip: [0, -30], lean: 14, head: 30, hN: [50, 40], hF: [40, 46], elbow: 1 }} hold={t > d * 0.5 ? braceOn : undefined} />
          <Rain f={t} a={0.7} />
          {t > d * 0.5 && <Tag x={960} y={300} s="6 WEEKS" size={80} c={RED} a={sm(d * 0.5, d * 0.6, t)} />}
        </Cam>
        {flash > 0 && <rect x={0} y={0} width={1920} height={1080} fill="#fff" opacity={flash} />}
      </g>
    );
  } },
  { at: S(59), draw: (t, d) => (
    <Cam t={t} keys={[{ t: 0, x: 960, y: 560, z: 1 }, { t: d, x: 960, y: 540, z: 1.08 }]}>
      <rect x={-400} y={-400} width={2800} height={2000} fill="#26272c" />
      <rect x={-400} y={810} width={2800} height={60} fill="#55575f" stroke={INK} strokeWidth={5} />
      <g transform="translate(760 812)"><Jar amount={lerp(3500, 1900, sm(0, d, t))} fill={lerp(0.3, 0.16, sm(0, d, t))} s={1.15} red /></g>
      <g transform="translate(1340 520)"><Note lines={["RENT DUE", "$1,600"]} s={0.7} rot={5} /></g>
      {["NO DISHES", "NO DELIVERIES", "NO CART"].map((s, i) => <Tag key={i} x={1340} y={180 + i * 70} s={s} size={48} c={RED} a={sm(10 + i * 18, 20 + i * 18, t)} />)}
    </Cam>
  ) },
  { at: S(60), draw: (t, d) => (
    <Cam t={t} keys={[{ t: 0, x: 1000, y: 580, z: 1.05 }, { t: d, x: 1000, y: 560, z: 1.1 }]}>
      <Office f={t} />
      <OfficeFloor f={t} front={[150]} />
      <OfficeChair x={760} y={950} />
      <Desk x={760} y={950} f={t} seed={4} />
      <You x={760} y={950} pose={{ ...POSES.sit(110), lean: 22, head: 36, hN: [120, 60], hF: [104, 70], elbow: 1, fN: [92, 0], fF: [110, 0] }} hold={braceOn} />
      {[1300, 1460, 1620].map((x, i) => <Hero key={i} x={x} y={952} flip look={LOOK_GREY} pose={i === 0 ? POSES.point() : { ...EMOTE.handsOnKnees(), lean: 30 + Math.sin(t * 0.5 + i) * 10 }} />)}
      <Bubble t={t} t0={8} at={[1400, 380]} tip={[1320, 540]} text="[TOLD YOU.]|A CAFÉ? COME ON." size={46} />
    </Cam>
  ) },
  { at: S(61), draw: (t, d) => (
    // the kitchen floor, the napkin in the good hand, a long silence
    <Cam t={t} keys={[{ t: 0, x: 960, y: 600, z: 1 }, { t: d, x: 820, y: 760, z: 1.45 }]}>
      <AptKitchen f={t} />
      <You x={640} y={950} pose={sitFloor()} hold={(j) => <g>{braceOn({ ...j, wN: j.wF })}<g transform={`translate(${j.wN[0] + 20} ${j.wN[1] - 10}) rotate(-20) scale(0.12)`}><Napkin p={1} /></g></g>} tag={0.6} />
      <rect x={-400} y={-400} width={2800} height={2000} fill="#000" opacity={0.25} />
    </Cam>
  ) },
  { at: S(63), draw: (t, d) => (
    <Cam t={t} keys={[{ t: 0, x: 820, y: 760, z: 1.45 }, { t: d, x: 900, y: 820, z: 1.6 }]}>
      <AptKitchen f={t} />
      <You x={640} y={950} pose={{ ...sitFloor(), head: lerp(34, -4, sm(10, 26, t)) }} tag={0.6} />
      <g transform="translate(1000 940)"><rect x={-40} y={-12} width={80} height={14} rx={4} fill="#111" /><rect x={-36} y={-11} width={72} height={10} fill="#8fc0ff" opacity={0.5 + 0.5 * Math.abs(Math.sin(t * 0.5))} /><circle r={70} fill="#8fc0ff" opacity={0.25 * Math.abs(Math.sin(t * 0.5))} filter="url(#k-blur30)" /></g>
      <Tag x={1000} y={890} s="BZZ" size={34} c="#8fc0ff" a={Math.abs(Math.sin(t * 0.5))} />
    </Cam>
  ) },
  { at: S(64), draw: (t, d) => (
    <Cam t={t} keys={[{ t: 0, x: 960, y: 540, z: 1 }, { t: d, x: 960, y: 540, z: 1.06 }]}>
      <rect x={-400} y={-400} width={2800} height={2000} fill="#101116" />
      <g transform="translate(960 560)">
        <rect x={-600} y={-360} width={1200} height={720} rx={50} fill="#111216" stroke="#3a3b42" strokeWidth={12} />
        <svg x={-560} y={-320} width={1120} height={640} viewBox="0 0 1920 1080">
          <Market f={t} id="s44" sky="day" />
          <g transform={`translate(${900} ${MG})`}><CoffeeCart f={t} /></g>
          <Hero x={700} y={MG} look={{ ...LOOK_GREY, body: "#b9b9b9" }} pose={EMOTE.fistPump()} hold={(j) => <g>{chefHat(j)}{apronWorn(j)}</g>} />
          <Hero x={1250} y={MG} look={LOOK_GREY} pose={POSES.armsUp()} />
          <Hero x={1400} y={MG} look={LOOK_GREY} pose={POSES.armsUp()} />
          <g transform="translate(1000 640)"><CoffeeCan s={0.9} /></g>
        </svg>
      </g>
      <Thread id="th3" a={[1500, 300]} b={[1900, 0]} p={sm(20, 60, t)} w={8} />
      <Glow x={960} y={560} r={500} a={0.12 * sm(10, 40, t)} />
    </Cam>
  ) },
  { at: S(65), draw: (t, d) => (
    <Cam t={t} keys={[{ t: 0, x: 960, y: 540, z: 1 }, { t: d, x: 960, y: 560, z: 1.1 }]}>
      <rect x={-400} y={-400} width={2800} height={2000} fill="url(#cf-wood)" />
      <g transform="translate(700 600)"><Note lines={["Your customers keep", "asking when you're", "back. Get well."]} s={1.05} /></g>
      <g transform="translate(1480 760)"><CoffeeCan s={1.25} /></g>
      <Tag x={1480} y={330} s="$912" size={120} c={GOLD} a={sm(6, 18, t)} />
      <Glow x={1480} y={560} r={260} a={0.3} />
    </Cam>
  ) },

  // 6. THE KEYS -------------------------------------------------------------------------------------------------------------
  { at: S(66), draw: (t, d) => (
    <Cam t={t} keys={[{ t: 0, x: 900, y: 560, z: 0.9 }, { t: d, x: 1100, y: 560, z: 0.8 }]}>
      <Market f={t} id="s46" sky="day" trash={null} bakery={140} bakeryShrink={1} />
      <Hero x={300} y={MG - 4} look={BAKER_LOOK} pose={{ ...POSES.idle(t), head: 6 }} hold={bakerHold} />
      <g transform={`translate(${CART_X} ${MG})`}><CoffeeCart f={t} /></g>
      <You x={CART_X + 40} y={MG - 4} pose={serve(t)} hold={(j) => <g>{apronWorn(j)}{braceOn(j)}</g>} />
      <WalkInQueue t={t} nAt={() => 14} x0={CART_X + 330} seed={21} s={0.92} ground={MG} />
      <g transform="translate(1600 330)">{[0, 1, 2].map((i) => <g key={i} transform={`translate(${(i - 1) * 110} 0)`} opacity={sm(i * 30, i * 30 + 20, t)}><Jar amount={0} fill={0.85} s={0.3} label={false} /></g>)}</g>

    </Cam>
  ) },
  { at: S(67), draw: (t, d) => {
    const dist = distAt(t, (k) => 3.4 - 2.6 * sm(d * 0.3, d * 0.5, k));
    const w = { x: 200 + dist, phase: dist / (2 * STRIDE * 0.8) };
    return (
      <Cam t={t} keys={[{ t: 0, x: 700, y: 560, z: 1 }, { t: d, x: 900, y: 600, z: 1.1 }]}>
        <Street f={t} sky="dawn" id="s47" clock={[6, 0]} corner={<CornerShop f={t} cafe={0} lease={t > d * 0.35 ? 2 : 1} x={1100} />} />
        <You x={Math.min(w.x, 760)} y={918} pose={w.x < 760 ? walkPose(w.phase, { energy: 0.8 }) : { ...POSES.stand(), head: -10 }} hold={apronOnShoulder} />
      </Cam>
    );
  } },
  { at: S(68), draw: (t, d) => (
    <Cam t={t} keys={[{ t: 0, x: 960, y: 560, z: 0.95 }, { t: d, x: 1000, y: 580, z: 1.05 }]}>
      <Market f={t} id="s48" sky="rain" trash={null} bakery={140} bakeryShrink={1} />
      <Hero x={300} y={MG - 4} look={BAKER_LOOK} pose={{ ...POSES.idle(t), head: 6 }} hold={bakerHold} />
      <g transform={`translate(${CART_X} ${MG})`}><CoffeeCart f={t} /></g>
      <You x={CART_X + 40} y={MG - 4} pose={serve(t)} hold={apronWorn} />
      <Hero x={lerp(1700, 1000, sm(0, d * 0.8, t))} y={MG} flip look={LOOK_GREY} pose={walkPose(t / 32)} behind={coatOn()} hold={(j) => <g><line x1={j.wN[0]} y1={j.wN[1]} x2={j.wN[0]} y2={j.wN[1] - 150} stroke="#222" strokeWidth={5} /><path d={`M${j.wN[0] - 110} ${j.wN[1] - 130} Q${j.wN[0]} ${j.wN[1] - 230} ${j.wN[0] + 110} ${j.wN[1] - 130} Z`} fill="#2b2c31" stroke={INK} strokeWidth={4} /></g>} />
      <Rain f={t} a={0.6} />
      <Tag x={1620} y={140} s="6:10 AM" size={60} c={GOLD} />
    </Cam>
  ) },
  { at: S(69), draw: (t, d) => (
    <Cam t={t} keys={[{ t: 0, x: 860, y: 560, z: 1.1 }, { t: d, x: 860, y: 580, z: 1.18 }]}>
      <Market f={t} id="s49" sky="rain" trash={null} bakery={140} bakeryShrink={1} />
      <Hero x={300} y={MG - 4} look={BAKER_LOOK} pose={{ ...POSES.idle(t), head: 6 }} hold={bakerHold} />
      <g transform={`translate(${CART_X} ${MG})`}><CoffeeCart f={t} /></g>
      <You x={CART_X + 40} y={MG - 4} pose={t > d * 0.5 ? { ...POSES.stand(), hN: [70, 0], hF: [10, 60], head: -6 } : serve(t)} hold={(j) => <g>{apronWorn(j)}{t > d * 0.5 && <g transform={`translate(${j.wN[0] + 30} ${j.wN[1] - 30}) scale(0.16) rotate(-8)`}><Napkin p={1} /></g>}</g>} />
      <Hero x={1000} y={MG} flip look={LOOK_GREY} pose={POSES.stand()} behind={coatOn()} />
      <Bubble t={t} t0={4} t1={d * 0.5} at={[1250, 330]} tip={[1010, 520]} text="EVER THOUGHT ABOUT|A REAL CAFÉ?" size={42} />
      <Bubble t={t} t0={d * 0.55} at={[480, 330]} tip={[640, 520]} text="EVERY DAY." size={52} />
    </Cam>
  ) },
  { at: S(70), draw: (t, d) => {
    const k = sm(d * 0.45, d * 0.62, t, "in"), b = t > d * 0.62 ? Math.abs(Math.sin((t - d * 0.62) * 0.4)) * Math.exp(-(t - d * 0.62) * 0.12) : 0;
    return (
      <Cam t={t} keys={[{ t: 0, x: 860, y: 560, z: 1.0 }, { t: d * 0.4, x: 1200, y: 560, z: 0.9 }, { t: d, x: 760, y: 700, z: 1.3 }]}>
        <Street f={t} sky="rain" rain id="s50" clock={[6, 12]} corner={<CornerShop f={t} cafe={0} lease={2} x={1500} />} />
        <g transform={`translate(${CART_X} 920)`}><CoffeeCart f={t} /></g>
        <You x={CART_X + 40} y={916} pose={{ ...POSES.stand(), head: lerp(0, 20, k) }} hold={apronWorn} />
        <Hero x={940} y={920} flip={t > d * 0.4} look={LOOK_GREY} pose={t < d * 0.4 ? POSES.point() : { ...POSES.stand(), hN: [70, 20] }} behind={coatOn()} />
        <g transform={`translate(${CART_X + 120} ${lerp(200, 640, k) - b * 30})`}><Keys s={0.7} rot={70} glow={sm(d * 0.62, d * 0.8, t) * 1.5} /></g>
        <Thread id="th4" a={[1500, 500]} b={[CART_X + 120, 640]} p={sm(d * 0.62, d * 0.9, t)} w={10} />
        <Tag x={1500} y={180} s="HALF RENT. FIRST YEAR." size={52} c={GOLD} a={sm(d * 0.2, d * 0.3, t)} />
        <Rain f={t} a={0.55} />
      </Cam>
    );
  } },
  { at: S(71), draw: (t, d) => (
    <Cam t={t} keys={[{ t: 0, x: 860, y: 600, z: 1.2 }, { t: d, x: 860, y: 600, z: 1.25 }]}>
      <Street f={t} sky="rain" rain id="s51" clock={[6, 13]} />
      <g transform={`translate(${CART_X} 920)`}><CoffeeCart f={t} /></g>
      <You x={CART_X + 40} y={916} pose={t < d * 0.3 ? { ...POSES.stand(), hN: [50, -10], head: -10 } : { ...POSES.stand(), head: 10 }} hold={apronWorn} />
      <Hero x={940} y={920} flip look={LOOK_GREY} pose={t > d * 0.45 ? { ...POSES.stand(), hN: [40, 20], hF: [-30, 20], elbow: 1 } : POSES.stand()} behind={coatOn()} />
      <Bubble t={t} t0={2} t1={d * 0.35} at={[500, 340]} tip={[650, 520]} text="WHY?" size={60} />
      <Bubble t={t} t0={d * 0.4} at={[1260, 340]} tip={[950, 520]} text="YOUR COFFEE?|AVERAGE." size={50} />
      <Rain f={t} a={0.5} />
    </Cam>
  ) },
  { at: S(72), draw: (t, d) => {
    // two years of ten past six: seasons flip, YOU is always already there
    const n = 6, k = Math.min(n - 1, Math.floor((t / d) * n));
    const sky = (["rain", "night", "dawn", "day", "rain", "dawn"] as const)[k];
    const snow = k === 1;
    return (
      <Cam t={t} keys={[{ t: 0, x: 860, y: 580, z: 1.05 }, { t: d, x: 860, y: 580, z: 1.12 }]}>
        <Market f={t} id={`s52-${k}`} sky={sky} trash={null} bakery={140} bakeryShrink={1} />
        <Hero x={300} y={MG - 4} look={BAKER_LOOK} pose={{ ...POSES.idle(t), head: 6 }} hold={bakerHold} />
        <g transform={`translate(${CART_X} ${MG})`}><CoffeeCart f={t} /></g>
        <You x={CART_X + 40} y={MG - 4} pose={serve(t + k * 20)} hold={apronWorn} />
        {k !== 3 && <Rain f={t} a={snow ? 0.9 : 0.4} slant={snow ? 0.05 : 0.18} />}
        <g transform="translate(1600 150)"><rect x={-180} y={-70} width={360} height={130} rx={16} fill="#111" opacity={0.75} /><text x={0} y={30} textAnchor="middle" fontFamily='Impact, sans-serif' fontSize={80} fill={GOLD}>6:10</text></g>
        <Tag x={1600} y={260} s={["MARCH", "JANUARY", "MAY", "JULY", "NOVEMBER", "TODAY"][k]} size={44} c="#cfd3d8" />
      </Cam>
    );
  } },

  // 7. OPENING DAY ------------------------------------------------------------------------------------------------------------
  { at: S(73), draw: (t, d) => (
    <Cam t={t} keys={[{ t: 0, x: 960, y: 520, z: 1.25 }, { t: d, x: 960, y: 560, z: 0.95 }]}>
      <Street f={t} sky="dawn" id="s53" clock={[6, 50]} corner={<CornerShop f={t} cafe={sm(0, 30, t)} x={960} />} />
      <g opacity={1 - sm(20, 60, t)} transform="translate(660 260) scale(1)"><Napkin p={1} s={0.9} /></g>
      <You x={1360} y={918} pose={{ ...EMOTE.lookUp() }} hold={apronWorn} />
    </Cam>
  ) },
  { at: S(74), draw: (t, d) => {
    // the line, walking past each face we know: baker, cooks, couch people, the shop owner, the toast guy
    const xs = [1450, 1620, 1760, 1950, 2130, 2310, 2440, 2540, 2640, 2740, 2840, 2940];
    const holds: (((j: Joints) => React.ReactNode) | undefined)[] = [
      (j) => <g>{chefHat(j)}{apronWorn(j)}</g>, chefHat, chefHat,
      (j) => <rect x={j.wN[0] - 10} y={j.wN[1] - 40} width={70} height={50} rx={12} fill="#6b6e78" stroke={INK} strokeWidth={4} />,
      apronWorn,
      (j) => <rect x={j.wN[0] - 4} y={j.wN[1] - 30} width={40} height={40} rx={6} fill="#c79a5a" stroke={INK} strokeWidth={3} />,
    ];
    const labels: [number, string, number][] = [[1450, "THE BAKER", 10], [1690, "THE COOKS", 40], [1950, "THE COUCH PEOPLE", 75], [2130, "THE KEY", 110], [2310, "THE TOAST GUY", 140]];
    return (
      <Cam t={t} keys={[{ t: 0, x: 1300, y: 600, z: 1.1 }, { t: d, x: 2300, y: 600, z: 1.0, e: "linear" }]}>
        <Street f={t} sky="dawn" id="s54" clock={[6, 58]} corner={<CornerShop f={t} cafe={1} x={960} />} />
        {xs.map((x, i) => { const g = 150 + (i * 23) % 60; return <Hero key={i} x={x} y={918 + (i % 2) * 6} flip look={{ ...LOOK_GREY, body: `rgb(${g},${g},${g})` }} pose={{ ...POSES.idle(t + i * 9), head: -4 }} hold={holds[i]} />; })}
        {labels.map(([x, s, t0], i) => <Tag key={i} x={x} y={i % 2 ? 420 : 470} s={s} size={36} c={i === 4 ? GOLD : "#e8e1d2"} a={sm(t0, t0 + 10, t)} />)}
      </Cam>
    );
  } },
  { at: S(75), draw: (t, d) => (
    <Cam t={t} keys={[{ t: 0, x: 1500, y: 560, z: 0.85 }, { t: d, x: 1400, y: 520, z: 0.75 }]}>
      <Street f={t} sky="dawn" id="s55" clock={[7, 0]} corner={<CornerShop f={t} cafe={1} x={960} />} />
      {Array.from({ length: 16 }, (_, i) => <Hero key={i} x={1500 + i * 95} y={918 + (i % 2) * 6} flip look={LOOK_GREY} pose={POSES.idle(t + i * 7)} />)}
      {Array.from({ length: 16 }, (_, i) => <Thread key={i} id={`th55-${i}`} a={[1500 + i * 95, 560]} b={[960, 420]} p={sm(i * 5, 40 + i * 5, t)} w={3} bow={-0.1} />)}
      <Glow x={960} y={420} r={300} a={0.3 * sm(40, 90, t)} />
    </Cam>
  ) },
  { at: S(76), draw: (t, d) => (
    <g>
      <Cam t={t} keys={[{ t: 0, x: 960, y: 700, z: 0.9 }, { t: d, x: 960, y: 400, z: 0.75 }]}>
        <NightSky f={t} sx={960} sy={360} p={sm(10, d * 0.8, t)} id="s56" />
      </Cam>
    </g>
  ) },
  { at: S(77), draw: (t, d) => {
    // five o'clock again: half of the crowd turns into the café
    const people = Array.from({ length: 26 }, (_, i) => {
      const sp = 3.6 + hash(i * 3.3) * 1.2, x0 = 1100 + i * 120, x = x0 - sp * t;
      const enters = hash(i * 7.1) < 0.55, door = 1260;
      const k = enters ? clamp((door - x) / 90) : 0;
      return { i, x: enters ? Math.max(x, door - 90 * k) : x, k, g: 130 + Math.round(hash(i) * 70), ph: (sp * t) / 187 + hash(i), y: 900 + (i % 3) * 18 };
    });
    return (
      <Cam t={t} keys={[{ t: 0, x: 1200, y: 560, z: 0.9 }, { t: d, x: 1200, y: 580, z: 0.95 }]}>
        <Street f={t} sky="dusk" id="s57" clock={[5, 0]} corner={<CornerShop f={t} cafe={1} x={960} />} />
        {people.sort((a, b) => a.y - b.y).map((p) => p.k >= 1 ? null : (
          <g key={p.i} opacity={1 - p.k}><Hero x={p.x} y={p.y - p.k * 40} s={1 - p.k * 0.3} flip look={{ ...LOOK_GREY, body: p.k > 0 ? "#e6d3a3" : `rgb(${p.g},${p.g},${p.g})` }} pose={walkPose(p.ph)} /></g>
        ))}
        <Glow x={1260} y={760} r={200} a={0.25} />
      </Cam>
    );
  } },

  // 8. FIVE O'CLOCK ---------------------------------------------------------------------------------------------------------
  { at: S(78), draw: (t, d) => (
    <Cam t={t} keys={[{ t: 0, x: 960, y: 560, z: 1 }, { t: d, x: 960, y: 580, z: 1.08 }]}>
      <rect x={-400} y={-400} width={2800} height={2000} fill="#2b2620" />
      <rect x={-400} y={-400} width={2800} height={2000} fill={GOLD} opacity={0.06} />
      <rect x={380} y={140} width={1160} height={700} fill="#3a3f4a" />
      <svg x={380} y={140} width={1160} height={700} viewBox="0 0 1920 1160"><Street f={t} sky="dusk" id="s58in" clock={[5, 5]} /><Lane t={t} n={14} seed={9} xMin={-200} xMax={2200} ground={900} s={0.95} tone={150} /></svg>
      <rect x={380} y={140} width={1160} height={700} fill="url(#cf-winlight)" />
      <rect x={380} y={140} width={1160} height={700} fill="none" stroke="#1d1a16" strokeWidth={30} />
      <You x={760} y={1080} s={1.5} pose={{ ...POSES.stand(), head: -2 }} hold={apronWorn} tag={0.8} />
    </Cam>
  ) },
  { at: S(79), draw: (t, d) => <FiveOClock t={t} id="s59" youX0={-2000} kid camKeys={[{ t: 0, x: 960, y: 600, z: 1 }, { t: d, x: 1100, y: 600, z: 1.05 }]} /> },
  { at: S(80), draw: (t, d) => (
    <Cam t={t} keys={[{ t: 0, x: 960, y: 540, z: 1 }, { t: d, x: 960, y: 540, z: 1.1 }]}>
      <rect x={-400} y={-400} width={2800} height={2000} fill="#2b2620" />
      <rect x={200} y={60} width={1520} height={960} fill="#3a3f4a" />
      <svg x={200} y={60} width={1520} height={960} viewBox="0 0 1920 1212"><Street f={t + 200} sky="dusk" id="s60in" clock={[5, 6]} /><Lane t={t + 200} n={14} seed={9} xMin={-200} xMax={2200} ground={900} s={0.95} tone={150} /></svg>
      <rect x={200} y={60} width={1520} height={960} fill="url(#cf-winlight)" />
      <g transform={`translate(960 ${lerp(-300, 520, sm(4, 22, t, "out"))}) rotate(-2)`}>
        <rect x={-360} y={-170} width={720} height={340} fill="#f4f0e6" stroke="#cfc8b8" strokeWidth={4} />
        <text x={0} y={-30} textAnchor="middle" fontFamily='Impact, sans-serif' fontSize={110} fill={INK}>HIRING.</text>
        <text x={0} y={100} textAnchor="middle" fontFamily='Impact, sans-serif' fontSize={110} fill="#a8761a">WILL TEACH.</text>
        {[[-340, -150], [340, -150], [-340, 150], [340, 150]].map(([x, y], i) => <rect key={i} x={x - 30} y={y - 12} width={60} height={24} fill="#e8e1b8" opacity={0.85} transform={`rotate(${i % 2 ? 30 : -30} ${x} ${y})`} />)}
      </g>
    </Cam>
  ) },
  { at: S(81), draw: (t) => (
    <Cam t={t} keys={[{ t: 0, x: 960, y: 560, z: 1.05 }, { t: 240, x: 960, y: 500, z: 0.85 }]}>
      <Street f={t} sky="night" id="s61" clock={[8, 0]} corner={<CornerShop f={t} cafe={1} x={960} />} />
      <BigStar x={960} y={-60} s={1.4} />
      <Thread id="th61" a={[960, -60]} b={[960, 440]} p={sm(20, 80, t)} w={5} bow={0} />
      <Lane t={t} n={12} seed={9} xMin={-900} xMax={3000} ground={905} s={0.95} tone={150} withYou={0.5} warmWithYou />
    </Cam>
  ) },
];
export const keep2 = { bikePose, Queue, Mug, PhoneChat, CroissantBox, Glow, RED, SkyBg, Stars, AR, Bike, walking };
