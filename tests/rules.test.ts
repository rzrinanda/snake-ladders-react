import { describe, expect, it } from 'vitest';
import { defaultGameConfig } from '../src/engine/config';
import { buildGameRules } from '../src/engine/rules';
import type { GameConfig } from '../src/engine/types';

function makeConfig(overrides: Partial<GameConfig> = {}): GameConfig {
  return {
    ...defaultGameConfig,
    dice: { ...defaultGameConfig.dice },
    snakesAndLadders: [],
    positionFormat: {
      rules: defaultGameConfig.positionFormat.rules.map((rule) => ({ ...rule })),
      exactOverrides: { ...defaultGameConfig.positionFormat.exactOverrides },
    },
    ...overrides,
  };
}

describe('buildGameRules', () => {
  it('generates default auto rules followed by configured default gameRules', () => {
    const rules = buildGameRules(defaultGameConfig);

    expect(rules).toEqual([
      'Your pawn starts off the board at square 0 before your first move.',
      'Enter a whole number from 1 to 6, then click Move or press Enter.',
      'You must land on square 100 with an exact roll to win. If your roll goes past 100, your pawn stays on its current square.',
      'Landing on a square with a green number climbs up to that square. Landing on a square with a red number slides down to that square.',
      'Your current position appears below the board using the configured word rules. Click Reset at any time to restart at square 0.',
    ]);
  });

  it('handles non-zero startPosition, equal dice bounds, bounce, clamp, and chained jumps', () => {
    const bounceRules = buildGameRules(
      makeConfig({
        boardSize: 5,
        startPosition: 4,
        dice: { min: 3, max: 3 },
        overshootPolicy: 'bounce',
        allowChainedJumps: true,
        gameRules: [],
      })
    );

    expect(bounceRules).toEqual([
      'Your pawn starts on square 4.',
      'Enter 3, then click Move or press Enter.',
      'Reach square 25 to win. If your roll goes past 25, your pawn bounces back by the extra spaces.',
      'If you land on a jump that leads to another jump, chained jumps continue automatically (up to 2 jumps per move).',
    ]);

    const clampRules = buildGameRules(
      makeConfig({
        overshootPolicy: 'clamp',
        gameRules: undefined,
      })
    );

    expect(clampRules).toEqual([
      'Your pawn starts off the board at square 0 before your first move.',
      'Enter a whole number from 1 to 6, then click Move or press Enter.',
      'Reach square 100 to win. Any roll past 100 lands directly on square 100.',
    ]);
  });

  it('interpolates supported tokens and leaves unknown tokens intact', () => {
    const rules = buildGameRules(
      makeConfig({
        boardSize: 4,
        startPosition: 2,
        dice: { min: 1, max: 8 },
        gameRules: [
          'Board is {{boardSize}}x{{boardSize}} ({{ totalSquares }} squares).',
          'Start {{startPosition}}, dice {{diceMin}}-{{diceMax}}, keep {{unknown}}.',
        ],
      })
    );

    expect(rules).toContain('Board is 4x4 (16 squares).');
    expect(rules).toContain('Start 2, dice 1-8, keep {{unknown}}.');
  });

  it('leaves prototype property tokens and empty braces intact during interpolation', () => {
    const rules = buildGameRules(
      makeConfig({
        gameRules: ['Keep {{toString}}, {{constructor}}, and {{}}.'],
      })
    );

    expect(rules).toContain('Keep {{toString}}, {{constructor}}, and {{}}.');
  });

  it('omits chained-jumps rule when maxChainedJumps is 1 and formats plural limits >= 2', () => {
    const singleChain = buildGameRules(
      makeConfig({ allowChainedJumps: true, maxChainedJumps: 1, gameRules: [] })
    );
    expect(singleChain.some((rule) => /chained jumps/i.test(rule))).toBe(false);

    const doubleChain = buildGameRules(
      makeConfig({ allowChainedJumps: true, maxChainedJumps: 2, gameRules: [] })
    );
    expect(doubleChain).toContain(
      'If you land on a jump that leads to another jump, chained jumps continue automatically (up to 2 jumps per move).'
    );

    const tripleChain = buildGameRules(
      makeConfig({ allowChainedJumps: true, maxChainedJumps: 3, gameRules: [] })
    );
    expect(tripleChain).toContain(
      'If you land on a jump that leads to another jump, chained jumps continue automatically (up to 3 jumps per move).'
    );

    const unknownPolicyConfig = makeConfig({
      overshootPolicy: 'teleport' as GameConfig['overshootPolicy'],
    });
    expect(buildGameRules(unknownPolicyConfig)).toContain(
      'You must land on square 100 with an exact roll to win. If your roll goes past 100, your pawn stays on its current square.'
    );
  });
});
