export type HudNetQuality = 'good' | 'ok' | 'bad';

export interface HudModel {
  hp: number;
  maxHp: number;
  xpFill: number;
  level: number;
  score: number;
  timeLeft: number;
  deadlineFill: number;
  /** Toolbox shield charges (0/undefined = hidden). */
  shield?: number;
  /** CLion overdrive burst active. */
  overdrive?: boolean;
  /** Round-trip latency (CO-OP). */
  pingMs?: number;
  /** World snapshot rate (CO-OP). */
  snapHz?: number;
  /** Inbound snapshot bitrate approx (CO-OP). */
  kbps?: number;
  /** Traffic quality hint for color. */
  netQuality?: HudNetQuality;
}
