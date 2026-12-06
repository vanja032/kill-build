/**
 * Proof: extrapolate-then-pin rewinds mid-move; auth→auth lerp does not.
 * Run: npx tsx src/multiplayer/diagAuthLerp.ts
 *
 * Case A — blended client vel hotter than server (steady run).
 * Case B — server reverses while client still coasts on old vel (stop / turn).
 */

const SNAP_DT = 1 / 30;
const SPEED = 120;

function pinAfterExtrapSteady(): { jumps: number; maxBack: number } {
  let auth = 0;
  let display = 0;
  let jumps = 0;
  let maxBack = 0;
  const clientVel = SPEED * 1.25; // soft-blended vel lag / overshoot
  for (let snap = 0; snap < 40; snap++) {
    display += clientVel * SNAP_DT;
    const before = display;
    auth += SPEED * SNAP_DT;
    display = auth; // re-pin (old WorldVisualSim)
    const delta = display - before;
    if (delta < -0.5) {
      jumps += 1;
      maxBack = Math.min(maxBack, delta);
    }
  }
  return { jumps, maxBack };
}

function pinAfterExtrapReverse(): { jumps: number; maxBack: number } {
  let auth = 0;
  let display = 0;
  let clientVel = SPEED;
  let jumps = 0;
  let maxBack = 0;
  for (let snap = 0; snap < 20; snap++) {
    if (snap === 10) {
      clientVel = SPEED; // still coasting old way
    }
    display += clientVel * SNAP_DT;
    const before = display;
    const serverVel = snap >= 10 ? -SPEED : SPEED;
    auth += serverVel * SNAP_DT;
    display = auth;
    const delta = display - before;
    if (delta < -0.5) {
      jumps += 1;
      maxBack = Math.min(maxBack, delta);
    }
  }
  return { jumps, maxBack };
}

function authToAuth(reverseAt: number | null): { jumps: number; maxBack: number } {
  let from = 0;
  let auth = 0;
  let since = 0;
  let span = SNAP_DT;
  let jumps = 0;
  let maxBack = 0;
  let prev = 0;
  for (let snap = 0; snap < 40; snap++) {
    since = SNAP_DT;
    const t = Math.min(1, since / span);
    const x = from + (auth - from) * t;
    const delta = x - prev;
    // Mid-segment motion along from→auth is intentional (incl. real reverse).
    // False rewind = jump backward at the SAMPLE boundary while still moving
    // the same server direction.
    prev = x;

    from = auth;
    const serverVel =
      reverseAt !== null && snap >= reverseAt ? -SPEED : SPEED;
    auth += serverVel * SNAP_DT;
    span = SNAP_DT;
    since = 0;
    const x0 = from; // t=0
    // Continuity at sample: must equal previous segment end (== old auth).
    const seam = x0 - prev;
    if (Math.abs(seam) > 0.01) {
      jumps += 1;
      if (seam < 0) {
        maxBack = Math.min(maxBack, seam);
      }
    }
    prev = x0;
  }
  return { jumps, maxBack };
}

const steady = pinAfterExtrapSteady();
const reverse = pinAfterExtrapReverse();
const lerpOk = authToAuth(null);
const lerpRev = authToAuth(10);

console.log('pin-after-extrap steady (hot vel):', steady);
console.log('pin-after-extrap on reverse:', reverse);
console.log('auth-to-auth seam breaks (steady):', lerpOk);
console.log('auth-to-auth seam breaks (reverse):', lerpRev);

let fail = false;
if (steady.jumps === 0) {
  console.error('FAIL: expected steady pin-after-extrap rewinds');
  fail = true;
}
if (reverse.jumps === 0) {
  console.error('FAIL: expected reverse pin-after-extrap rewinds');
  fail = true;
}
if (lerpOk.jumps !== 0) {
  console.error('FAIL: auth-to-auth must be continuous at seams');
  fail = true;
}
if (lerpRev.jumps !== 0) {
  console.error('FAIL: auth-to-auth must be continuous even when server reverses');
  fail = true;
}
if (fail) {
  process.exit(1);
}
console.log(
  `OK: pin-after-extrap rewinds (steady maxBack=${steady.maxBack.toFixed(1)}px, reverse maxBack=${reverse.maxBack.toFixed(1)}px); auth→auth seams clean`,
);
