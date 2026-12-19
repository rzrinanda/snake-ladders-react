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
});
