export interface HudModel {
  hp: number;
  maxHp: number;
  /** Toolbox shield charge (0 = none). */
  shield?: number;
  xpFill: number;
  level: number;
  score: number;
  timeLeft: number;
  deadlineFill: number;
}
