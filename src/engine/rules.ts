import { DEFAULT_MAX_CHAINED_JUMPS } from './config';
import type { GameConfig } from './types';

function getWinningRule(
  totalSquares: number,
  overshootPolicy: GameConfig['overshootPolicy']
): string {
  switch (overshootPolicy) {
    case 'exact':
      return `You must land on square ${totalSquares} with an exact roll to win. If your roll goes past ${totalSquares}, your pawn stays on its current square.`;
    case 'bounce':
      return `Reach square ${totalSquares} to win. If your roll goes past ${totalSquares}, your pawn bounces back by the extra spaces.`;
    case 'clamp':
      return `Reach square ${totalSquares} to win. Any roll past ${totalSquares} lands directly on square ${totalSquares}.`;
    default:
      throw new Error(`Invalid overshootPolicy: ${String(overshootPolicy)}`);
  }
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
    const maxJumps = config.maxChainedJumps ?? DEFAULT_MAX_CHAINED_JUMPS;
    const unit = maxJumps === 1 ? 'jump' : 'jumps';
    autoRules.push(
      `If you land on a jump that leads to another jump, chained jumps continue automatically (up to ${maxJumps} ${unit} per move).`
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
