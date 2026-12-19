import rawGameConfig from '../config/gameConfig.json';
import { MAX_BOARD_SIZE } from './board';
import type { GameConfig, OvershootPolicy } from './types';

export const MIN_SINGLE_JUMP = 1;
export const MIN_CHAINED_JUMPS = 2;
export const DEFAULT_MAX_CHAINED_JUMPS = MIN_CHAINED_JUMPS;

export function resolveOvershootPolicy(policy?: unknown): OvershootPolicy {
  if (policy === 'bounce' || policy === 'clamp') {
    return policy;
  }
  return 'exact';
}

const CANONICAL_POSITIVE_INTEGER = /^[1-9]\d*$/;

function formatInvalidValue(value: unknown): string {
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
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
        ? 'exact'
        : (record.overshootPolicy as OvershootPolicy),
    snakesAndLadders,
    ...(gameRules !== undefined ? { gameRules } : {}),
  };
}

export const defaultGameConfig: GameConfig = parseRawGameConfig(rawGameConfig);

export function validateConfig(config: GameConfig): number {
  if (!config || typeof config !== 'object' || Array.isArray(config)) {
    throw new Error('Game configuration must be an object');
  }

  if (
    !Number.isSafeInteger(config.boardSize) ||
    config.boardSize < 2 ||
    config.boardSize > MAX_BOARD_SIZE
  ) {
    throw new Error(
      `boardSize must be a safe integer between 2 and ${MAX_BOARD_SIZE}, received ${config.boardSize}`
    );
  }

  const totalSquares = config.boardSize * config.boardSize;
  if (!Number.isSafeInteger(totalSquares)) {
    throw new Error(`boardSize ${config.boardSize} exceeds safe integer square count`);
  }

  if (
    !Number.isSafeInteger(config.startPosition) ||
    config.startPosition < 0 ||
    config.startPosition >= totalSquares
  ) {
    throw new Error(
      `startPosition must be an integer between 0 and ${totalSquares - 1}, received ${config.startPosition}`
    );
  }

  if (!config.dice || typeof config.dice !== 'object' || Array.isArray(config.dice)) {
    throw new Error('dice configuration must be an object with min and max');
  }

  const { min, max } = config.dice;
  if (!Number.isSafeInteger(min) || !Number.isSafeInteger(max) || min < 1 || max < min) {
    throw new Error(`Invalid dice range: min=${min}, max=${max}`);
  }

  const allowedPolicies = new Set<string>(['exact', 'bounce', 'clamp']);
  if (!allowedPolicies.has(config.overshootPolicy)) {
    throw new Error(`Invalid overshootPolicy: ${String(config.overshootPolicy)}`);
  }

  if (typeof config.allowChainedJumps !== 'boolean') {
    throw new Error(`allowChainedJumps must be a boolean, received ${config.allowChainedJumps}`);
  }

  if (config.maxChainedJumps !== undefined) {
    const minAllowed = config.allowChainedJumps ? MIN_CHAINED_JUMPS : MIN_SINGLE_JUMP;
    if (!Number.isSafeInteger(config.maxChainedJumps) || config.maxChainedJumps < minAllowed) {
      throw new Error(
        `maxChainedJumps must be a safe integer >= ${minAllowed}, received ${config.maxChainedJumps}`
      );
    }
  }

  if (!Array.isArray(config.snakesAndLadders)) {
    throw new Error('snakesAndLadders must be an array of [from, to] tuples');
  }

  const sources = new Set<number>();
  const destinations: Array<[number, number]> = [];

  for (const pair of config.snakesAndLadders) {
    if (!Array.isArray(pair) || pair.length !== 2) {
      throw new Error(
        `Each jump must be a [from, to] tuple of length 2, received ${formatInvalidValue(pair)}`
      );
    }
    const [from, to] = pair;
    if (!Number.isSafeInteger(from) || !Number.isSafeInteger(to)) {
      throw new Error(`Jump values must be integers: [${from}, ${to}]`);
    }
    if (from < 1 || from > totalSquares || to < 1 || to > totalSquares) {
      throw new Error(`Jump out of range 1..${totalSquares}: [${from}, ${to}]`);
    }
    if (from === totalSquares) {
      throw new Error(`Jump cannot start on final square ${totalSquares}`);
    }
    if (from === to) {
      throw new Error(`Self-loop jump is not allowed: [${from}, ${to}]`);
    }
    if (sources.has(from)) {
      throw new Error(`Duplicate jump source square: ${from}`);
    }
    sources.add(from);
    destinations.push([from, to]);
  }

  if (!config.allowChainedJumps) {
    for (const [from, to] of destinations) {
      if (sources.has(to)) {
        throw new Error(`Chained jump is not allowed: [${from}, ${to}] chains into ${to}`);
      }
    }
  } else {
    const jumpTargets = new Map<number, number>(destinations);
    for (const [start] of destinations) {
      const visited = new Set<number>([start]);
      let next = jumpTargets.get(start);
      while (next !== undefined) {
        if (visited.has(next)) {
          throw new Error(`Cyclic jump chain is not allowed starting at square ${start}`);
        }
        visited.add(next);
        next = jumpTargets.get(next);
      }
    }
  }

  if (
    !config.positionFormat ||
    typeof config.positionFormat !== 'object' ||
    Array.isArray(config.positionFormat)
  ) {
    throw new Error('positionFormat configuration must be an object');
  }

  if (!Array.isArray(config.positionFormat.rules)) {
    throw new Error('positionFormat.rules must be an array');
  }

  for (const rule of config.positionFormat.rules) {
    if (!rule || typeof rule !== 'object' || Array.isArray(rule)) {
      throw new Error('Each divisibility rule must be an object');
    }
    if (!Number.isSafeInteger(rule.divisor) || rule.divisor < 1) {
      throw new Error(`Divisibility rule divisor must be an integer >= 1, received ${rule.divisor}`);
    }
    if (typeof rule.label !== 'string' || rule.label.trim().length === 0) {
      throw new Error(`Divisibility rule label must be a non-empty string`);
    }
  }

  const { exactOverrides } = config.positionFormat;
  if (!exactOverrides || typeof exactOverrides !== 'object' || Array.isArray(exactOverrides)) {
    throw new Error('positionFormat.exactOverrides must be an object');
  }

  for (const [key, value] of Object.entries(exactOverrides)) {
    if (!CANONICAL_POSITIVE_INTEGER.test(key)) {
      throw new Error(
        `exactOverrides key must be a positive integer string, received "${key}"`
      );
    }
    if (typeof value !== 'string' || value.trim().length === 0) {
      throw new Error(
        `exactOverrides value for key "${key}" must be a non-empty string`
      );
    }
  }

  if (config.gameRules !== undefined) {
    if (!Array.isArray(config.gameRules)) {
      throw new Error('gameRules must be an array of non-empty strings');
    }
    for (const rule of config.gameRules) {
      if (typeof rule !== 'string' || rule.trim().length === 0) {
        throw new Error('Each entry in gameRules must be a non-empty string');
      }
    }
  }

  return totalSquares;
}
