import { describe, expect, it } from 'vitest';
import {
  getFormattedPosition,
  getLastJump,
  getLastMove,
  getStatusType,
} from '../../src/application';
import { applyMove, buildJumpMap, createInitialState, validateConfig } from '../../src/domain';
import { defaultGameConfig } from '../../src/infrastructure/defaultConfig';

const resolved = validateConfig(defaultGameConfig);
const jumpMap = buildJumpMap(resolved.snakesAndLadders);

describe('application selectors', () => {
  it('returns null values for initial state with empty history', () => {
    const initial = createInitialState(resolved);

    expect(getLastMove(initial)).toBeNull();
    expect(getLastJump(null)).toBeNull();
    expect(getStatusType(initial)).toBeNull();
    expect(getFormattedPosition(initial, resolved)).toBe('0');
  });

  it('selects the last move, final jump in a chain, status type, and formatted position', () => {
    const ladderMove = applyMove(createInitialState(resolved), 2, resolved, jumpMap);

    expect(getLastMove(ladderMove)?.to).toBe(38);
    expect(getLastJump(getLastMove(ladderMove))).toEqual({
      from: 2,
      to: 38,
      type: 'ladder',
    });
    expect(getStatusType(ladderMove)).toBe('ladder');
    expect(getFormattedPosition(ladderMove, resolved)).toBe('38');

    const mixedConfig = validateConfig({
      ...defaultGameConfig,
      allowChainedJumps: true,
      maxChainedJumps: 2,
      snakesAndLadders: [
        [2, 50],
        [50, 9],
      ],
    });
    const mixedMove = applyMove(
      createInitialState(mixedConfig),
      2,
      mixedConfig,
      buildJumpMap(mixedConfig.snakesAndLadders)
    );

    expect(getLastJump(getLastMove(mixedMove))).toEqual({
      from: 50,
      to: 9,
      type: 'snake',
    });
    expect(getStatusType(mixedMove)).toBe('snake');
    expect(getFormattedPosition(mixedMove, mixedConfig)).toBe('huzz');
  });
});
