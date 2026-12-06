/**
 * Authoritative enemy stats for multiplayer sim (mirrors Solo entity tunables).
 */
export type EnemyTypeId =
  | 'bug'
  | 'techDebt'
  | 'criticalBug'
  | 'memoryLeak'
  | 'productionError'
  | 'clientRequest'
  | 'scopeCreep';

export const ENEMY_TYPE_CODE: Record<EnemyTypeId, number> = {
  bug: 0,
  techDebt: 1,
  criticalBug: 2,
  memoryLeak: 3,
  productionError: 4,
  clientRequest: 5,
  scopeCreep: 6,
};

export const ENEMY_CODE_TYPE: EnemyTypeId[] = [
  'bug',
  'techDebt',
  'criticalBug',
  'memoryLeak',
  'productionError',
  'clientRequest',
  'scopeCreep',
];

export interface EnemyDef {
  type: EnemyTypeId;
  code: number;
  hp: number;
  speed: number;
  damage: number;
  radius: number;
  color: number;
  minLevel: number;
  weight: number;
}

export const ENEMY_DEFS: readonly EnemyDef[] = [
  { type: 'bug', code: 0, hp: 2, speed: 142, damage: 1, radius: 11, color: 0xff3366, minLevel: 1, weight: 8 },
  { type: 'techDebt', code: 1, hp: 8, speed: 70, damage: 2, radius: 28, color: 0x4a5568, minLevel: 1, weight: 4 },
  { type: 'criticalBug', code: 2, hp: 2, speed: 210, damage: 2, radius: 10, color: 0xff0044, minLevel: 2, weight: 5 },
  { type: 'memoryLeak', code: 3, hp: 3, speed: 92, damage: 1, radius: 14, color: 0x7c3aed, minLevel: 3, weight: 4 },
  { type: 'productionError', code: 4, hp: 4, speed: 110, damage: 2, radius: 17, color: 0xf97316, minLevel: 4, weight: 4 },
  { type: 'clientRequest', code: 5, hp: 3, speed: 170, damage: 1, radius: 13, color: 0x22d3ee, minLevel: 5, weight: 4 },
  { type: 'scopeCreep', code: 6, hp: 5, speed: 92, damage: 2, radius: 20, color: 0xeab308, minLevel: 6, weight: 3 },
] as const;

export function defForCode(code: number): EnemyDef {
  return ENEMY_DEFS[code] ?? ENEMY_DEFS[0]!;
}

export function defForType(type: EnemyTypeId): EnemyDef {
  return ENEMY_DEFS[ENEMY_TYPE_CODE[type]]!;
}
