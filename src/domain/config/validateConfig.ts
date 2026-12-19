import { assertValidBoardSize } from '../board';
import { CANONICAL_POSITIVE_INTEGER } from '../mechanics/diceValidation';
import type { GameConfig, OvershootPolicy, ResolvedGameConfig } from '../types';
import {
  ALLOWED_OVERSHOOT_POLICIES,
  DEFAULT_MAX_CHAINED_JUMPS,
  MIN_CHAINED_JUMPS,
  MIN_SINGLE_JUMP,
} from './parseConfig';

function formatInvalidValue(value: unknown): string {
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

function validateStartPosition(startPosition: number, totalSquares: number): void {
  if (
    !Number.isSafeInteger(startPosition) ||
    startPosition < 0 ||
    startPosition >= totalSquares
  ) {
    throw new Error(
      `startPosition must be an integer between 0 and ${totalSquares - 1}, received ${startPosition}`
    );
  }
}

function validateDiceConfig(dice: GameConfig['dice']): void {
  if (!dice || typeof dice !== 'object' || Array.isArray(dice)) {
    throw new Error('dice configuration must be an object with min and max');
  }

  const { min, max } = dice;
  if (!Number.isSafeInteger(min) || !Number.isSafeInteger(max) || min < 1 || max < min) {
    throw new Error(`Invalid dice range: min=${min}, max=${max}`);
  }
}

function validateOvershootPolicy(policy: GameConfig['overshootPolicy']): OvershootPolicy {
  if (!ALLOWED_OVERSHOOT_POLICIES.has(policy)) {
    throw new Error(`Invalid overshootPolicy: ${String(policy)}`);
  }
  return policy;
}

function validateChainedJumpsLimit(
  allowChainedJumps: boolean,
  maxChainedJumps: number | undefined
): number {
  if (maxChainedJumps !== undefined) {
    const minAllowed = allowChainedJumps ? MIN_CHAINED_JUMPS : MIN_SINGLE_JUMP;
    if (!Number.isSafeInteger(maxChainedJumps) || maxChainedJumps < minAllowed) {
      throw new Error(
        `maxChainedJumps must be a safe integer >= ${minAllowed}, received ${maxChainedJumps}`
      );
    }
    return maxChainedJumps;
  }
  return DEFAULT_MAX_CHAINED_JUMPS;
}

function validateSnakesAndLadders(
  snakesAndLadders: GameConfig['snakesAndLadders'],
  totalSquares: number,
  allowChainedJumps: boolean
): readonly (readonly [number, number])[] {
  if (!Array.isArray(snakesAndLadders)) {
    throw new Error('snakesAndLadders must be an array of [from, to] tuples');
  }

  const sources = new Set<number>();
  const destinations: Array<[number, number]> = [];

  for (const pair of snakesAndLadders) {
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

  if (!allowChainedJumps) {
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

  return destinations;
}

function validatePositionFormat(
  positionFormat: GameConfig['positionFormat']
): ResolvedGameConfig['positionFormat'] {
  if (
    !positionFormat ||
    typeof positionFormat !== 'object' ||
    Array.isArray(positionFormat)
  ) {
    throw new Error('positionFormat configuration must be an object');
  }

  if (!Array.isArray(positionFormat.rules)) {
    throw new Error('positionFormat.rules must be an array');
  }

  for (const rule of positionFormat.rules) {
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

  const { exactOverrides } = positionFormat;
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

  return {
    rules: positionFormat.rules.map((rule) => ({ ...rule })),
    exactOverrides: { ...exactOverrides },
  };
}

function validateGameRules(gameRules: GameConfig['gameRules']): readonly string[] {
  if (gameRules === undefined) {
    return [];
  }
  if (!Array.isArray(gameRules)) {
    throw new Error('gameRules must be an array of non-empty strings');
  }
  for (const rule of gameRules) {
    if (typeof rule !== 'string' || rule.trim().length === 0) {
      throw new Error('Each entry in gameRules must be a non-empty string');
    }
  }
  return [...gameRules];
}

export function validateConfig(config: GameConfig): ResolvedGameConfig {
  if (!config || typeof config !== 'object' || Array.isArray(config)) {
    throw new Error('Game configuration must be an object');
  }

  const totalSquares = assertValidBoardSize(config.boardSize);
  validateStartPosition(config.startPosition, totalSquares);
  validateDiceConfig(config.dice);
  const overshootPolicy = validateOvershootPolicy(config.overshootPolicy);

  if (typeof config.allowChainedJumps !== 'boolean') {
    throw new Error(`allowChainedJumps must be a boolean, received ${config.allowChainedJumps}`);
  }

  const maxChainedJumps = validateChainedJumpsLimit(
    config.allowChainedJumps,
    config.maxChainedJumps
  );
  const snakesAndLadders = validateSnakesAndLadders(
    config.snakesAndLadders,
    totalSquares,
    config.allowChainedJumps
  );
  const positionFormat = validatePositionFormat(config.positionFormat);
  const gameRules = validateGameRules(config.gameRules);

  return {
    boardSize: config.boardSize,
    totalSquares,
    startPosition: config.startPosition,
    dice: { min: config.dice.min, max: config.dice.max },
    overshootPolicy,
    allowChainedJumps: config.allowChainedJumps,
    maxChainedJumps,
    snakesAndLadders,
    positionFormat,
    gameRules,
  };
}
