/**
 * Uniform grid for broad-phase queries (no Phaser).
 * Cell buckets are reused across clears to avoid per-tick GC churn that
 * made long matches hitch (bullets skipping / soft freezes).
 */
export class SpatialHashGrid {
  private cells = new Map<number, number[]>();

  constructor(private readonly cellSize: number) {}

  clear(): void {
    for (const bucket of this.cells.values()) {
      bucket.length = 0;
    }
  }

  private key(cx: number, cy: number): number {
    return cy * 4096 + cx;
  }

  insert(id: number, x: number, y: number): void {
    const cx = Math.floor(x / this.cellSize);
    const cy = Math.floor(y / this.cellSize);
    const k = this.key(cx, cy);
    const bucket = this.cells.get(k);
    if (bucket) {
      bucket.push(id);
    } else {
      this.cells.set(k, [id]);
    }
  }

  /** Gather entity ids near (x,y) within radius (chebyshev cell ring). */
  query(x: number, y: number, radius: number): number[] {
    const r = Math.max(1, Math.ceil(radius / this.cellSize));
    const cx = Math.floor(x / this.cellSize);
    const cy = Math.floor(y / this.cellSize);
    const out: number[] = [];
    const seen = new Set<number>();
    for (let dy = -r; dy <= r; dy += 1) {
      for (let dx = -r; dx <= r; dx += 1) {
        const bucket = this.cells.get(this.key(cx + dx, cy + dy));
        if (!bucket || bucket.length === 0) {
          continue;
        }
        for (const id of bucket) {
          if (!seen.has(id)) {
            seen.add(id);
            out.push(id);
          }
        }
      }
    }
    return out;
  }
}
