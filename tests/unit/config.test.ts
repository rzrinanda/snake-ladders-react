import { describe, expect, it } from 'vitest';
import {
  parseRawGameConfig,
  resolveOvershootPolicy,
  validateConfig,
  type GameConfig,
  type OvershootPolicy,
} from '../../src/domain';
import { defaultGameConfig } from '../../src/infrastructure/defaultConfig';

function makeConfig(overrides: Partial<GameConfig> = {}): GameConfig {
  return {
    ...defaultGameConfig,
    dice: { ...defaultGameConfig.dice },
    snakesAndLadders: defaultGameConfig.snakesAndLadders.map(
      (pair) => [pair[0], pair[1]] as const
    ),
    positionFormat: {
      rules: defaultGameConfig.positionFormat.rules.map((rule) => ({ ...rule })),
      exactOverrides: { ...defaultGameConfig.positionFormat.exactOverrides },
    },
    ...overrides,
  };
}

describe('validateConfig', () => {
  it('accepts the default game configuration and returns a resolved config object', () => {
    const resolved = validateConfig(defaultGameConfig);
    expect(resolved.totalSquares).toBe(100);
    expect(resolved.boardSize).toBe(10);
    expect(resolved.overshootPolicy).toBe('exact');
    expect(resolved.maxChainedJumps).toBe(2);
    expect(resolved.gameRules).toEqual(defaultGameConfig.gameRules);
  });

  it('rejects invalid boardSize values', () => {
    expect(() => validateConfig(makeConfig({ boardSize: 1 }))).toThrow(/boardSize/);
    expect(() => validateConfig(makeConfig({ boardSize: 0 }))).toThrow(/boardSize/);
    expect(() => validateConfig(makeConfig({ boardSize: 3.5 }))).toThrow(/boardSize/);
  });

  it('rejects invalid startPosition values', () => {
    expect(() => validateConfig(makeConfig({ startPosition: -1 }))).toThrow(/startPosition/);
    expect(() => validateConfig(makeConfig({ startPosition: 100 }))).toThrow(/startPosition/);
    expect(() => validateConfig(makeConfig({ startPosition: 1.2 }))).toThrow(/startPosition/);
  });

  it('rejects invalid dice bounds', () => {
    expect(() => validateConfig(makeConfig({ dice: { min: 0, max: 6 } }))).toThrow(/dice/i);
    expect(() => validateConfig(makeConfig({ dice: { min: 6, max: 5 } }))).toThrow(/dice/i);
    expect(() => validateConfig(makeConfig({ dice: { min: 1.5, max: 6 } }))).toThrow(/dice/i);
  });

  it('defaults missing overshootPolicy to exact and rejects invalid or misspelled policies', () => {
    expect(resolveOvershootPolicy(undefined)).toBe('exact');
    expect(resolveOvershootPolicy('wrap')).toBe('exact');
    expect(resolveOvershootPolicy('bounce')).toBe('bounce');
    expect(resolveOvershootPolicy('clamp')).toBe('clamp');

    const parsedMissing = parseRawGameConfig({
      ...defaultGameConfig,
      overshootPolicy: undefined,
    });
    expect(parsedMissing.overshootPolicy).toBe('exact');
    expect(validateConfig(parsedMissing).totalSquares).toBe(100);

    for (const invalidPolicy of ['wrap', 'bounc', 'clmap', 'EXACT', '', null, 123]) {
      const parsedInvalid = parseRawGameConfig({
        ...defaultGameConfig,
        overshootPolicy: invalidPolicy,
      });
      expect(parsedInvalid.overshootPolicy).toBe(invalidPolicy);
      expect(() => validateConfig(parsedInvalid)).toThrow(/overshootPolicy/);
    }

    expect(() =>
      validateConfig(makeConfig({ overshootPolicy: 'bounc' as OvershootPolicy }))
    ).toThrow(/overshootPolicy/);
  });

  it('rejects non-integer and out-of-range jumps', () => {
    expect(() =>
      validateConfig(makeConfig({ snakesAndLadders: [[2.5, 10]] }))
    ).toThrow(/integers/i);
    expect(() =>
      validateConfig(makeConfig({ snakesAndLadders: [[0, 10]] }))
    ).toThrow(/out of range/i);
    expect(() =>
      validateConfig(makeConfig({ snakesAndLadders: [[2, 101]] }))
    ).toThrow(/out of range/i);
  });

  it('rejects self loops, duplicate sources, and jumps starting on totalSquares', () => {
    expect(() =>
      validateConfig(makeConfig({ snakesAndLadders: [[12, 12]] }))
    ).toThrow(/Self-loop/);
    expect(() =>
      validateConfig(
        makeConfig({
          snakesAndLadders: [
            [12, 24],
            [12, 30],
          ],
        })
      )
    ).toThrow(/Duplicate jump source/);
    expect(() =>
      validateConfig(makeConfig({ snakesAndLadders: [[100, 50]] }))
    ).toThrow(/final square/);
  });

  it('rejects non-boolean allowChainedJumps values', () => {
    expect(() =>
      validateConfig(
        makeConfig({
          allowChainedJumps: 'false' as unknown as boolean,
        })
      )
    ).toThrow(/allowChainedJumps/);
  });

  it('rejects chained jumps when allowChainedJumps is false and allows them when true', () => {
    const chained = [
      [2, 10],
      [10, 30],
    ] as const;

    expect(() =>
      validateConfig(
        makeConfig({
          allowChainedJumps: false,
          snakesAndLadders: chained,
        })
      )
    ).toThrow(/Chained jump/);

    expect(
      validateConfig(
        makeConfig({
          allowChainedJumps: true,
          snakesAndLadders: chained,
        })
      ).totalSquares
    ).toBe(100);
  });

  it('rejects invalid positionFormat rules', () => {
    expect(() =>
      validateConfig(
        makeConfig({
          positionFormat: {
            rules: [{ divisor: 0, label: 'zero' }],
            exactOverrides: {},
          },
        })
      )
    ).toThrow(/divisor/);

    expect(() =>
      validateConfig(
        makeConfig({
          positionFormat: {
            rules: [{ divisor: 3, label: '' }],
            exactOverrides: {},
          },
        })
      )
    ).toThrow(/label/);
  });

  it('parses and accepts an empty snakesAndLadders array inferred as never[]', () => {
    const emptyJumpsRaw = {
      ...defaultGameConfig,
      snakesAndLadders: [] as never[],
    };

    const parsed = parseRawGameConfig(emptyJumpsRaw);
    expect(parsed.snakesAndLadders).toEqual([]);
    expect(validateConfig(parsed).totalSquares).toBe(100);
  });

  it('rejects jump tuples whose length is not 2 or non-array entries', () => {
    const badLengthOne = parseRawGameConfig({
      ...defaultGameConfig,
      snakesAndLadders: [[2]],
    });
    expect(() => validateConfig(badLengthOne)).toThrow(/length 2/i);

    const badLengthThree = parseRawGameConfig({
      ...defaultGameConfig,
      snakesAndLadders: [[2, 38, 99]],
    });
    expect(() => validateConfig(badLengthThree)).toThrow(/length 2/i);

    const nonArrayEntry = parseRawGameConfig({
      ...defaultGameConfig,
      snakesAndLadders: ['2->38'],
    });
    expect(() => validateConfig(nonArrayEntry)).toThrow(/length 2/i);
  });

  it('validates positionFormat.exactOverrides keys and values', () => {
    expect(
      validateConfig(
        makeConfig({
          positionFormat: {
            rules: defaultGameConfig.positionFormat.rules,
            exactOverrides: {},
          },
        })
      ).totalSquares
    ).toBe(100);

    expect(
      validateConfig(
        makeConfig({
          boardSize: 3,
          snakesAndLadders: [],
          positionFormat: {
            rules: defaultGameConfig.positionFormat.rules,
            exactOverrides: { '9': 'huzz', '99': 'still-valid-key' },
          },
        })
      ).totalSquares
    ).toBe(9);

    for (const invalidOverrides of [
      null,
      [],
      { '0': 'zero' },
      { '-3': 'neg' },
      { '09': 'leading-zero' },
      { abc: 'letters' },
      { '9': '' },
      { '9': 123 },
      { '9': null },
    ]) {
      const cfg = parseRawGameConfig({
        ...defaultGameConfig,
        positionFormat: {
          rules: defaultGameConfig.positionFormat.rules,
          exactOverrides: invalidOverrides,
        },
      });
      expect(() => validateConfig(cfg)).toThrow(/exactOverrides/);
    }
  });

  it('validates optional gameRules arrays and entries', () => {
    const emptyRules = parseRawGameConfig({
      ...defaultGameConfig,
      gameRules: [] as never[],
    });
    expect(emptyRules.gameRules).toEqual([]);
    expect(validateConfig(emptyRules).gameRules).toEqual([]);

    const omittedRules = makeConfig({ gameRules: undefined });
    expect(validateConfig(omittedRules).gameRules).toEqual([]);

    const customRules = parseRawGameConfig({
      ...defaultGameConfig,
      gameRules: ['Custom rule one.', 'Custom rule two.'],
    });
    expect(validateConfig(customRules).gameRules).toEqual([
      'Custom rule one.',
      'Custom rule two.',
    ]);

    for (const invalidGameRules of [null, 'not-an-array', {}, [123], [''], ['   ']]) {
      const cfg = parseRawGameConfig({
        ...defaultGameConfig,
        gameRules: invalidGameRules,
      });
      expect(() => validateConfig(cfg)).toThrow(/gameRules/);
    }
  });

  it('rejects whitespace-only format labels, safe-integer overflows, and cyclic chains', () => {
    expect(() =>
      validateConfig(
        makeConfig({
          positionFormat: {
            rules: [{ divisor: 3, label: '   ' }],
            exactOverrides: {},
          },
        })
      )
    ).toThrow(/label/);

    expect(() =>
      validateConfig(
        makeConfig({
          positionFormat: {
            rules: defaultGameConfig.positionFormat.rules,
            exactOverrides: { '9': '   ' },
          },
        })
      )
    ).toThrow(/exactOverrides/);

    expect(() =>
      validateConfig(makeConfig({ boardSize: 100_000_000 }))
    ).toThrow(/safe integer/i);

    expect(() =>
      validateConfig(
        makeConfig({
          dice: { min: 1, max: Number.MAX_SAFE_INTEGER + 2 },
        })
      )
    ).toThrow(/dice/i);

    expect(() =>
      validateConfig(
        makeConfig({
          allowChainedJumps: true,
          snakesAndLadders: [
            [2, 10],
            [10, 2],
          ],
        })
      )
    ).toThrow(/Cyclic jump chain/);

    expect(() => validateConfig(parseRawGameConfig(null))).toThrow(/object/i);
    expect(() => validateConfig(parseRawGameConfig([]))).toThrow(/object/i);
  });

  it('enforces boardSize cap of 50, maxChainedJumps bounds, and safe cycle/circular rejections', () => {
    expect(validateConfig(makeConfig({ boardSize: 50, snakesAndLadders: [] })).totalSquares).toBe(
      2500
    );
    expect(() => validateConfig(makeConfig({ boardSize: 51, snakesAndLadders: [] }))).toThrow(
      /between 2 and 50/i
    );

    expect(validateConfig(makeConfig({ maxChainedJumps: undefined })).maxChainedJumps).toBe(2);
    expect(
      validateConfig(makeConfig({ allowChainedJumps: false, maxChainedJumps: 1 })).maxChainedJumps
    ).toBe(1);
    expect(
      validateConfig(makeConfig({ allowChainedJumps: true, maxChainedJumps: 2 })).maxChainedJumps
    ).toBe(2);
    expect(
      validateConfig(makeConfig({ allowChainedJumps: true, maxChainedJumps: 5 })).maxChainedJumps
    ).toBe(5);

    expect(() =>
      validateConfig(makeConfig({ allowChainedJumps: true, maxChainedJumps: 1 }))
    ).toThrow(/maxChainedJumps.*>= 2/);

    for (const badMax of [0, -1, 1.5, Number.NaN, Number.MAX_SAFE_INTEGER + 1]) {
      expect(() => validateConfig(makeConfig({ maxChainedJumps: badMax }))).toThrow(
        /maxChainedJumps/
      );
    }

    expect(() =>
      validateConfig(
        makeConfig({
          positionFormat: {
            rules: [{ divisor: Number.MAX_SAFE_INTEGER + 1, label: 'big' }],
            exactOverrides: {},
          },
        })
      )
    ).toThrow(/divisor/);

    expect(() =>
      validateConfig(
        makeConfig({
          allowChainedJumps: true,
          snakesAndLadders: [
            [2, 10],
            [10, 20],
            [20, 2],
          ],
        })
      )
    ).toThrow(/Cyclic jump chain/);

    expect(() =>
      validateConfig(
        makeConfig({
          allowChainedJumps: true,
          snakesAndLadders: [
            [1, 2],
            [2, 10],
            [10, 2],
          ],
        })
      )
    ).toThrow(/Cyclic jump chain/);

    const circular: Record<string, unknown> = {};
    circular.self = circular;
    const circularConfig = parseRawGameConfig({
      ...defaultGameConfig,
      snakesAndLadders: [circular],
    });
    expect(() => validateConfig(circularConfig)).toThrow(/length 2/i);
  });
});
