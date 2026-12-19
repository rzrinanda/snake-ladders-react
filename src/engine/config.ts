import rawGameConfig from '../config/gameConfig.json';
import type { GameConfig, OvershootPolicy } from './types';

const CANONICAL_POSITIVE_INTEGER = /^[1-9]\d*$/;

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

  return {
    ...(record as unknown as GameConfig),
    overshootPolicy: record.overshootPolicy as OvershootPolicy,
    snakesAndLadders,
  };
}

export const defaultGameConfig: GameConfig = parseRawGameConfig(rawGameConfig);

export function validateConfig(config: GameConfig): number {
  if (!config || typeof config !== 'object' || Array.isArray(config)) {
    throw new Error('Game configuration must be an object');
  }

  if (!Number.isInteger(config.boardSize) || config.boardSize < 2) {
    throw new Error(`boardSize must be an integer >= 2, received ${config.boardSize}`);
  }

  const totalSquares = config.boardSize * config.boardSize;

  if (
    !Number.isInteger(config.startPosition) ||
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
  if (!Number.isInteger(min) || !Number.isInteger(max) || min < 1 || max < min) {
    throw new Error(`Invalid dice range: min=${min}, max=${max}`);
  }

  const allowedPolicies = new Set<string>(['exact', 'bounce', 'clamp']);
  if (!allowedPolicies.has(config.overshootPolicy)) {
    throw new Error(`Invalid overshootPolicy: ${config.overshootPolicy}`);
  }

  if (typeof config.allowChainedJumps !== 'boolean') {
    throw new Error(`allowChainedJumps must be a boolean, received ${config.allowChainedJumps}`);
  }

  if (!Array.isArray(config.snakesAndLadders)) {
    throw new Error('snakesAndLadders must be an array of [from, to] tuples');
  }

  const sources = new Set<number>();
  const destinations: Array<[number, number]> = [];

  for (const pair of config.snakesAndLadders) {
    if (!Array.isArray(pair) || pair.length !== 2) {
      throw new Error(
        `Each jump must be a [from, to] tuple of length 2, received ${JSON.stringify(pair)}`
      );
    }
    const [from, to] = pair;
    if (!Number.isInteger(from) || !Number.isInteger(to)) {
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
    if (!Number.isInteger(rule.divisor) || rule.divisor < 1) {
      throw new Error(`Divisibility rule divisor must be an integer >= 1, received ${rule.divisor}`);
    }
    if (typeof rule.label !== 'string' || rule.label.length === 0) {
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
    if (typeof value !== 'string' || value.length === 0) {
      throw new Error(
        `exactOverrides value for key "${key}" must be a non-empty string`
      );
    }
  }

  return totalSquares;
}
