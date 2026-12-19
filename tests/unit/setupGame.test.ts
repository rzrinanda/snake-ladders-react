import { describe, expect, it } from 'vitest';
import { createGameplayConfigKey, setupGame } from '../../src/application';
import { validateConfig } from '../../src/domain';
import { defaultGameConfig } from '../../src/infrastructure/defaultConfig';

describe('setupGame', () => {
  it('returns resolved config, jumpMap, board cells, and configKey for a valid config', () => {
    const result = setupGame(defaultGameConfig);

    expect(result.valid).toBe(true);
    if (!result.valid) {
      return;
    }

    expect(result.config.totalSquares).toBe(100);
    expect(result.cells).toHaveLength(100);
    expect(result.jumpMap.get(2)).toEqual({ from: 2, to: 38, type: 'ladder' });
    expect(typeof result.configKey).toBe('string');
  });

  it('returns an error message without throwing for an invalid config', () => {
    const result = setupGame({
      ...defaultGameConfig,
      boardSize: 1,
    });

    expect(result.valid).toBe(false);
    if (result.valid) {
      return;
    }

    expect(result.error).toMatch(/boardSize/i);
  });

  it('excludes gameRules from createGameplayConfigKey while reflecting gameplay changes', () => {
    const base = validateConfig(defaultGameConfig);
    const updatedRules = validateConfig({
      ...defaultGameConfig,
      gameRules: ['Updated rule text only.'],
    });
    const updatedBoard = validateConfig({
      ...defaultGameConfig,
      boardSize: 5,
      snakesAndLadders: [],
    });

    expect(createGameplayConfigKey(base)).toBe(createGameplayConfigKey(updatedRules));
    expect(createGameplayConfigKey(base)).not.toBe(createGameplayConfigKey(updatedBoard));
  });
});
