/**
 * Unit-style proof: catch-up-toward-auth rewinds when velocity reverses mid-move.
 * Run: npx tsx src/multiplayer/diagCatchUpRewind.ts
 */
function hypot(x: number, y: number): number {
  return Math.hypot(x, y);
}

function catchUpNoRewind(
  body: { x: number; y: number },
  authX: number,
  authY: number,
  vx: number,
  vy: number,
  pull: number,
): void {
  let cx = authX - body.x;
  let cy = authY - body.y;
  const speed = hypot(vx, vy);
  if (speed > 15) {
    const along = (cx * vx + cy * vy) / speed;
    if (along < 0) {
      const inv = 1 / speed;
      cx -= vx * inv * along;
      cy -= vy * inv * along;
    }
  }
  body.x += cx * pull;
  body.y += cy * pull;
}

// Enemy went right past auth, then chase reverses (player moved / AI turn).
const body = { x: 100, y: 0 };
const authX = 70; // lagged / previous pose
const authY = 0;
// After vel blend toward turnaround:
const vx = -80;
const vy = 0;
const before = body.x;
catchUpNoRewind(body, authX, authY, vx, vy, 0.3);
const delta = body.x - before;

console.log(
  JSON.stringify(
    {
      case: 'velocity reversed, auth at previous x=70, visual at 100',
      moveDelta: delta,
      rewound: delta < -0.5,
      explanation:
        delta < -0.5
          ? 'BUG: catch-up pulled toward old auth after reverse'
          : 'ok',
    },
    null,
    2,
  ),
);

// Ballistic-only (no catch-up) under same conditions:
const ballistic = { x: 100, y: 0 };
const bx0 = ballistic.x;
ballistic.x += vx * (1 / 60);
console.log(
  JSON.stringify(
    {
      case: 'ballistic only same reverse',
      moveDelta: ballistic.x - bx0,
      rewoundTowardAuth70: ballistic.x < 100 && Math.abs(ballistic.x - 70) < Math.abs(100 - 70),
      note: 'continues with new velocity; does not jump to auth 70',
    },
    null,
    2,
  ),
);
