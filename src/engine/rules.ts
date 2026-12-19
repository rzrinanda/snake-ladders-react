import type { GameConfig } from './types';

function getWinningRule(
  totalSquares: number,
  overshootPolicy: GameConfig['overshootPolicy']
): string {
  if (overshootPolicy === 'bounce') {
    return `Reach square ${totalSquares} to win. If your roll goes past ${totalSquares}, your pawn bounces back by the extra spaces.`;
  }
  if (overshootPolicy === 'clamp') {
    return `Reach square ${totalSquares} to win. Any roll past ${totalSquares} lands directly on square ${totalSquares}.`;
  }
  return `You must land on square ${totalSquares} with an exact roll to win. If your roll goes past ${totalSquares}, your pawn stays on its current square.`;
}

function interpolateRule(
  template: string,
  tokens: Readonly<Record<string, number>>
): string {
  return template
    .replace(/\{\{\s*(\w+)\s*\}\}/g, (match, key: string) =>
      Object.hasOwn(tokens, key) ? String(tokens[key]) : match
    )
    .trim();
}

export function buildGameRules(config: GameConfig): string[] {
  const totalSquares = config.boardSize * config.boardSize;

  const startingRule =
    config.startPosition === 0
      ? 'Your pawn starts off the board at square 0 before your first move.'
      : `Your pawn starts on square ${config.startPosition}.`;

  const diceRule =
    config.dice.min === config.dice.max
      ? `Enter ${config.dice.min}, then click Move or press Enter.`
      : `Enter a whole number from ${config.dice.min} to ${config.dice.max}, then click Move or press Enter.`;

  const autoRules: string[] = [
    startingRule,
    diceRule,
    getWinningRule(totalSquares, config.overshootPolicy),
  ];

  if (config.allowChainedJumps) {
    autoRules.push(
      'If you land on a jump that leads to another jump, chained jumps continue automatically.'
    );
  }

  const tokens: Readonly<Record<string, number>> = {
    startPosition: config.startPosition,
    diceMin: config.dice.min,
    diceMax: config.dice.max,
    boardSize: config.boardSize,
    totalSquares,
  };

  const configuredRules = (config.gameRules ?? []).map((rule) =>
    interpolateRule(rule, tokens)
  );

  return [...autoRules, ...configuredRules];
}
