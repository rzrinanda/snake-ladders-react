import { describe, expect, it } from 'vitest';
import { buildJumpMap } from '../src/engine/board';
import { defaultGameConfig } from '../src/engine/config';
import { applyMove, createInitialState, gameReducer } from '../src/engine/game';
import type { GameConfig, GameState } from '../src/engine/types';

const defaultJumpMap = buildJumpMap(defaultGameConfig.snakesAndLadders);

function stateAt(position: number, overrides: Partial<GameState> = {}): GameState {
  return {
    ...createInitialState(defaultGameConfig),
    position,
    ...overrides,
  };
}

describe('game engine', () => {
  it('starts at position 0 with status playing and empty history', () => {
    const initial = createInitialState(defaultGameConfig);
    expect(initial).toEqual({
      position: 0,
      status: 'playing',
      lastMessage: '',
      history: [],
    });
  });

  it('climbs ladder 2 to 38 when rolling 2 from 0', () => {
    const next = applyMove(
      createInitialState(defaultGameConfig),
      2,
      defaultGameConfig,
      defaultJumpMap
    );

    expect(next.position).toBe(38);
    expect(next.status).toBe('playing');
    expect(next.history).toHaveLength(1);
    expect(next.history[0]).toMatchObject({
      turn: 1,
      roll: 2,
      from: 0,
      landedOn: 2,
      to: 38,
      outcome: 'ladder',
      jump: { from: 2, to: 38, type: 'ladder' },
    });
  });

  it('handles a normal move without jumps', () => {
    const next = applyMove(stateAt(10), 3, defaultGameConfig, defaultJumpMap);

    expect(next.position).toBe(13);
    expect(next.status).toBe('playing');
    expect(next.lastMessage).toBe('Rolled 3 from 10 to 13.');
    expect(next.history).toHaveLength(1);
    expect(next.history[0].outcome).toBe('moved');
  });

  it('slides down snake 99 to 80', () => {
    const next = applyMove(stateAt(96), 3, defaultGameConfig, defaultJumpMap);

    expect(next.position).toBe(80);
    expect(next.status).toBe('playing');
    expect(next.history[0]).toMatchObject({
      from: 96,
      landedOn: 99,
      to: 80,
      outcome: 'snake',
      jump: { from: 99, to: 80, type: 'snake' },
    });
  });

  it('keeps pawn on current square and records history on exact overshoot', () => {
    const next = applyMove(stateAt(98), 4, defaultGameConfig, defaultJumpMap);

    expect(next.position).toBe(98);
    expect(next.status).toBe('playing');
    expect(next.lastMessage).toBe('Move exceeds 100, staying on square 98.');
    expect(next.history).toHaveLength(1);
    expect(next.history[0]).toMatchObject({
      roll: 4,
      from: 98,
      landedOn: 98,
      to: 98,
      jump: null,
      outcome: 'overshoot',
    });
  });

  it('wins when landing on 100 and ignores further moves after winning', () => {
    const won = applyMove(stateAt(96), 4, defaultGameConfig, defaultJumpMap);

    expect(won.position).toBe(100);
    expect(won.status).toBe('won');
    expect(won.history[0].outcome).toBe('won');
    expect(won.lastMessage).toMatch(/won/i);

    const afterWin = applyMove(won, 1, defaultGameConfig, defaultJumpMap);
    expect(afterWin).toBe(won);
  });

  it('throws on out-of-range or non-integer rolls', () => {
    const initial = createInitialState(defaultGameConfig);
    expect(() => applyMove(initial, 0, defaultGameConfig, defaultJumpMap)).toThrow(/Roll must be/);
    expect(() => applyMove(initial, 7, defaultGameConfig, defaultJumpMap)).toThrow(/Roll must be/);
    expect(() => applyMove(initial, 2.5, defaultGameConfig, defaultJumpMap)).toThrow(/Roll must be/);
  });

  it('supports bounce overshoot policy', () => {
    const bounceConfig: GameConfig = {
      ...defaultGameConfig,
      overshootPolicy: 'bounce',
    };

    const next = applyMove(stateAt(98), 4, bounceConfig, defaultJumpMap);
    expect(next.position).toBe(98);
    expect(next.status).toBe('playing');
    expect(next.lastMessage).toMatch(/bounced back to 98/);

    const bounceToSnake = applyMove(stateAt(98), 3, bounceConfig, defaultJumpMap);
    expect(bounceToSnake.position).toBe(80);
    expect(bounceToSnake.history[0]).toMatchObject({
      landedOn: 99,
      to: 80,
      outcome: 'snake',
    });
  });

  it('supports clamp overshoot policy', () => {
    const clampConfig: GameConfig = {
      ...defaultGameConfig,
      overshootPolicy: 'clamp',
    };

    const next = applyMove(stateAt(98), 5, clampConfig, defaultJumpMap);
    expect(next.position).toBe(100);
    expect(next.status).toBe('won');
    expect(next.history[0].outcome).toBe('won');
  });

  it('executes all 10 supplied snake and ladder transitions accurately', () => {
    expect(defaultGameConfig.snakesAndLadders).toHaveLength(10);

    for (const [from, to] of defaultGameConfig.snakesAndLadders) {
      const expectedType = to > from ? 'ladder' : 'snake';
      const next = applyMove(
        stateAt(from - 1),
        1,
        defaultGameConfig,
        defaultJumpMap
      );

      expect(next.position).toBe(to);
      expect(next.status).toBe('playing');
      expect(next.history).toHaveLength(1);
      expect(next.history[0]).toMatchObject({
        turn: 1,
        roll: 1,
        from: from - 1,
        landedOn: from,
        to,
        outcome: expectedType,
        jump: { from, to, type: expectedType },
      });
    }
  });

  it('executes at most one jump when allowChainedJumps is false', () => {
    const singleJumpConfig: GameConfig = {
      ...defaultGameConfig,
      allowChainedJumps: false,
      snakesAndLadders: [
        [2, 10],
        [10, 30],
      ],
    };
    const chainedMap = buildJumpMap(singleJumpConfig.snakesAndLadders);
    const next = applyMove(
      createInitialState(singleJumpConfig),
      2,
      singleJumpConfig,
      chainedMap
    );

    expect(next.position).toBe(10);
    expect(next.history[0]).toMatchObject({
      from: 0,
      landedOn: 2,
      to: 10,
      outcome: 'ladder',
      jump: { from: 2, to: 10, type: 'ladder' },
    });
  });

  it('follows chained jumps when allowChainedJumps is true', () => {
    const chainedConfig: GameConfig = {
      ...defaultGameConfig,
      allowChainedJumps: true,
      snakesAndLadders: [
        [2, 10],
        [10, 30],
      ],
    };
    const chainedMap = buildJumpMap(chainedConfig.snakesAndLadders);
    const next = applyMove(
      createInitialState(chainedConfig),
      2,
      chainedConfig,
      chainedMap
    );

    expect(next.position).toBe(30);
    expect(next.history[0].outcome).toBe('ladder');
  });

  it('handles MOVE and RESET actions through gameReducer', () => {
    const moved = gameReducer(
      createInitialState(defaultGameConfig),
      { type: 'MOVE', roll: 2 },
      defaultGameConfig,
      defaultJumpMap
    );
    expect(moved.position).toBe(38);
    expect(moved.history).toHaveLength(1);

    const reset = gameReducer(
      moved,
      { type: 'RESET' },
      defaultGameConfig,
      defaultJumpMap
    );
    expect(reset).toEqual({
      position: 0,
      status: 'playing',
      lastMessage: '',
      history: [],
    });
  });

  it('wins directly via a ladder or chained jump landing on totalSquares', () => {
    const ladderWinConfig: GameConfig = {
      ...defaultGameConfig,
      snakesAndLadders: [[95, 100]],
    };
    const ladderWinMap = buildJumpMap(ladderWinConfig.snakesAndLadders);
    const ladderWin = applyMove(stateAt(94), 1, ladderWinConfig, ladderWinMap);

    expect(ladderWin.position).toBe(100);
    expect(ladderWin.status).toBe('won');
    expect(ladderWin.history[0]).toMatchObject({
      landedOn: 95,
      to: 100,
      outcome: 'won',
      jump: { from: 95, to: 100, type: 'ladder' },
    });
    expect(ladderWin.lastMessage).toContain('Climbed ladder to 100.');
    expect(ladderWin.lastMessage).toContain('won!');

    const chainedWinConfig: GameConfig = {
      ...defaultGameConfig,
      allowChainedJumps: true,
      snakesAndLadders: [
        [2, 50],
        [50, 100],
      ],
    };
    const chainedWinMap = buildJumpMap(chainedWinConfig.snakesAndLadders);
    const chainedWin = applyMove(
      createInitialState(chainedWinConfig),
      2,
      chainedWinConfig,
      chainedWinMap
    );
    expect(chainedWin.position).toBe(100);
    expect(chainedWin.status).toBe('won');
    expect(chainedWin.history[0].outcome).toBe('won');
  });

  it('does not trigger a snake on exact overshoot while standing on a snake source', () => {
    const startOnSnake = stateAt(99);
    const next = applyMove(startOnSnake, 2, defaultGameConfig, defaultJumpMap);

    expect(next.position).toBe(99);
    expect(next.status).toBe('playing');
    expect(next.history[0]).toMatchObject({
      from: 99,
      landedOn: 99,
      to: 99,
      jump: null,
      outcome: 'overshoot',
    });
  });

  it('clamps extreme bounce to square 1 and handles bounce onto a winning ladder', () => {
    const tinyBounceConfig: GameConfig = {
      ...defaultGameConfig,
      boardSize: 2,
      dice: { min: 1, max: 10 },
      overshootPolicy: 'bounce',
      snakesAndLadders: [[1, 4]],
    };
    const tinyMap = buildJumpMap(tinyBounceConfig.snakesAndLadders);
    const next = applyMove(stateAt(3), 10, tinyBounceConfig, tinyMap);

    expect(next.position).toBe(4);
    expect(next.status).toBe('won');
    expect(next.history[0]).toMatchObject({
      landedOn: 1,
      to: 4,
      outcome: 'won',
    });
  });

  it('terminates safely on cyclic jumps when applyMove is called directly and preserves immutability', () => {
    const cyclicConfig: GameConfig = {
      ...defaultGameConfig,
      allowChainedJumps: true,
      snakesAndLadders: [
        [2, 10],
        [10, 2],
      ],
    };
    const cyclicMap = buildJumpMap(cyclicConfig.snakesAndLadders);
    const initial = createInitialState(cyclicConfig);
    const next = applyMove(initial, 2, cyclicConfig, cyclicMap);

    expect(next.position).toBe(2);
    expect(next.status).toBe('playing');
    expect(initial.position).toBe(0);
    expect(initial.history).toHaveLength(0);
  });

  it('uses numeric square equality for win detection so bazbar squares below 100 do not win', () => {
    for (const square of [20, 40, 80]) {
      const noJumpMap = buildJumpMap([]);
      const next = applyMove(stateAt(square - 1), 1, defaultGameConfig, noJumpMap);
      expect(next.position).toBe(square);
      expect(next.status).toBe('playing');
    }
  });

  it('logs every hop in order for mixed ladder-to-snake chained jumps', () => {
    const mixedConfig: GameConfig = {
      ...defaultGameConfig,
      allowChainedJumps: true,
      maxChainedJumps: 2,
      snakesAndLadders: [
        [2, 50],
        [50, 10],
      ],
    };
    const mixedMap = buildJumpMap(mixedConfig.snakesAndLadders);
    const next = applyMove(createInitialState(mixedConfig), 2, mixedConfig, mixedMap);

    expect(next.position).toBe(10);
    expect(next.lastMessage).toBe(
      'Rolled 2 from 0 to 2. Climbed ladder to 50. Slid down snake to 10.'
    );
    expect(next.history[0].jumps).toEqual([
      { from: 2, to: 50, type: 'ladder' },
      { from: 50, to: 10, type: 'snake' },
    ]);
    expect(next.history[0].jump).toEqual({ from: 50, to: 10, type: 'snake' });
  });

  it('enforces maxChainedJumps default of 2 and supports custom higher limits', () => {
    const threeHopConfig: GameConfig = {
      ...defaultGameConfig,
      allowChainedJumps: true,
      maxChainedJumps: undefined,
      snakesAndLadders: [
        [2, 10],
        [10, 20],
        [20, 30],
      ],
    };
    const threeHopMap = buildJumpMap(threeHopConfig.snakesAndLadders);

    const capped = applyMove(createInitialState(threeHopConfig), 2, threeHopConfig, threeHopMap);
    expect(capped.position).toBe(20);
    expect(capped.history[0].jumps).toHaveLength(2);
    expect(capped.lastMessage).toBe(
      'Rolled 2 from 0 to 2. Climbed ladder to 10. Climbed ladder to 20.'
    );

    const extendedConfig: GameConfig = { ...threeHopConfig, maxChainedJumps: 3 };
    const extended = applyMove(
      createInitialState(extendedConfig),
      2,
      extendedConfig,
      threeHopMap
    );
    expect(extended.position).toBe(30);
    expect(extended.history[0].jumps).toHaveLength(3);
    expect(extended.lastMessage).toBe(
      'Rolled 2 from 0 to 2. Climbed ladder to 10. Climbed ladder to 20. Climbed ladder to 30.'
    );
  });

  it('defaults an unknown overshootPolicy to exact behavior', () => {
    const unknownPolicyConfig = {
      ...defaultGameConfig,
      overshootPolicy: 'teleport' as GameConfig['overshootPolicy'],
    };
    const next = applyMove(stateAt(98), 4, unknownPolicyConfig, defaultJumpMap);

    expect(next.position).toBe(98);
    expect(next.status).toBe('playing');
    expect(next.history[0].outcome).toBe('overshoot');
    expect(next.lastMessage).toBe('Move exceeds 100, staying on square 98.');
  });

  it('rejects invalid maxChainedJumps when allowChainedJumps is true on direct applyMove calls', () => {
    for (const badMax of [0, 1, -1, Number.NaN]) {
      const badConfig: GameConfig = {
        ...defaultGameConfig,
        allowChainedJumps: true,
        maxChainedJumps: badMax,
        snakesAndLadders: [[2, 10]],
      };
      const map = buildJumpMap(badConfig.snakesAndLadders);
      expect(() => applyMove(createInitialState(badConfig), 2, badConfig, map)).toThrow(
        /maxChainedJumps/
      );
    }
  });
});
