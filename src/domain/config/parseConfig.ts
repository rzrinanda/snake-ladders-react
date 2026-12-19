import type { GameConfig, OvershootPolicy } from '../types';

export const MIN_SINGLE_JUMP = 1;
export const MIN_CHAINED_JUMPS = 2;
export const DEFAULT_MAX_CHAINED_JUMPS = MIN_CHAINED_JUMPS;
export const DEFAULT_OVERSHOOT_POLICY: OvershootPolicy = 'exact';
export const ALLOWED_OVERSHOOT_POLICIES: ReadonlySet<string> = new Set<OvershootPolicy>([
  'exact',
  'bounce',
  'clamp',
]);

export function resolveOvershootPolicy(policy?: unknown): OvershootPolicy {
  if (typeof policy === 'string' && ALLOWED_OVERSHOOT_POLICIES.has(policy)) {
    return policy as OvershootPolicy;
  }
  return DEFAULT_OVERSHOOT_POLICY;
}

export function parseRawGameConfig(raw: unknown): GameConfig {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return raw as GameConfig;
  }

  const record = raw as Record<string, unknown>;
  const rawJumps = record.snakesAndLadders;
  const snakesAndLadders = Array.isArray(rawJumps)
    ? rawJumps.map((pair) =>
        Array.isArray(pair)
          ? ([...pair] as unknown as readonly [number, number])
          : (pair as unknown as readonly [number, number])
      )
    : (rawJumps as unknown as GameConfig['snakesAndLadders']);

  const rawGameRules = record.gameRules;
  const gameRules =
    rawGameRules === undefined
      ? undefined
      : Array.isArray(rawGameRules)
        ? ([...rawGameRules] as unknown as readonly string[])
        : (rawGameRules as unknown as GameConfig['gameRules']);

  return {
    ...(record as unknown as GameConfig),
    overshootPolicy:
      record.overshootPolicy === undefined
        ? DEFAULT_OVERSHOOT_POLICY
        : (record.overshootPolicy as OvershootPolicy),
    snakesAndLadders,
    ...(gameRules !== undefined ? { gameRules } : {}),
  };
}
