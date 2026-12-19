import { describe, expect, it } from 'vitest';
import {
  buildJumpMap,
  generateBoardCells,
  getSquareCoordinates,
  getSquareIndex,
} from '../../src/domain';
import { defaultGameConfig } from '../../src/infrastructure/defaultConfig';

describe('board geometry', () => {
  it('maps 10x10 serpentine corners and row transitions accurately', () => {
    expect(getSquareIndex(9, 0, 10)).toBe(1);
    expect(getSquareIndex(9, 9, 10)).toBe(10);
    expect(getSquareIndex(8, 9, 10)).toBe(11);
    expect(getSquareIndex(8, 0, 10)).toBe(20);
    expect(getSquareIndex(0, 9, 10)).toBe(91);
    expect(getSquareIndex(0, 0, 10)).toBe(100);
  });

  it('round-trips forward and reverse coordinates for every square 1..100', () => {
    for (let square = 1; square <= 100; square += 1) {
      const { row, col } = getSquareCoordinates(square, 10);
      expect(getSquareIndex(row, col, 10)).toBe(square);
    }
  });

  it('generates 100 unique cells and attaches jumps from the map', () => {
    const jumpMap = buildJumpMap(defaultGameConfig.snakesAndLadders);
    const cells = generateBoardCells(10, jumpMap);

    expect(cells).toHaveLength(100);

    const uniqueIndices = new Set(cells.map((cell) => cell.index));
    expect(uniqueIndices.size).toBe(100);

    const square2 = cells.find((cell) => cell.index === 2);
    expect(square2?.jump).toEqual({ from: 2, to: 38, type: 'ladder' });

    const square99 = cells.find((cell) => cell.index === 99);
    expect(square99?.jump).toEqual({ from: 99, to: 80, type: 'snake' });

    const square1 = cells.find((cell) => cell.index === 1);
    expect(square1?.jump).toBeNull();
  });

  it('classifies snakes and ladders correctly', () => {
    const jumpMap = buildJumpMap([
      [2, 38],
      [99, 80],
    ]);

    expect(jumpMap.get(2)?.type).toBe('ladder');
    expect(jumpMap.get(99)?.type).toBe('snake');
  });

  it('places the final square at top right for an odd boardSize of 3', () => {
    expect(getSquareIndex(2, 0, 3)).toBe(1);
    expect(getSquareIndex(2, 2, 3)).toBe(3);
    expect(getSquareIndex(1, 2, 3)).toBe(4);
    expect(getSquareIndex(1, 0, 3)).toBe(6);
    expect(getSquareIndex(0, 0, 3)).toBe(7);
    expect(getSquareIndex(0, 2, 3)).toBe(9);
    expect(getSquareCoordinates(9, 3)).toEqual({ row: 0, col: 2 });
  });

  it('throws on out-of-bounds and non-integer inputs', () => {
    expect(() => getSquareIndex(-1, 0, 10)).toThrow(/out of bounds/i);
    expect(() => getSquareIndex(0, 10, 10)).toThrow(/out of bounds/i);
    expect(() => getSquareIndex(1.5, 0, 10)).toThrow(/integers/i);

    expect(() => getSquareCoordinates(0, 10)).toThrow(/between 1 and 100/i);
    expect(() => getSquareCoordinates(101, 10)).toThrow(/between 1 and 100/i);
    expect(() => getSquareCoordinates(2.5, 10)).toThrow(/integer/i);
  });

  it('rejects invalid boardSize values in all geometry helpers', () => {
    const emptyMap = new Map();
    for (const invalidSize of [-10, 0, 1, 2.5, Number.NaN, Number.POSITIVE_INFINITY, 51]) {
      expect(() => getSquareIndex(0, 0, invalidSize)).toThrow(/boardSize/);
      expect(() => getSquareCoordinates(1, invalidSize)).toThrow(/boardSize/);
      expect(() => generateBoardCells(invalidSize, emptyMap)).toThrow(/boardSize/);
    }
  });

  it('handles minimum 2x2 even board and ignores out-of-board jump map keys', () => {
    const jumpMap = buildJumpMap([
      [1, 3],
      [99, 50],
    ]);
    const cells = generateBoardCells(2, jumpMap);

    expect(cells.map((cell) => cell.index)).toEqual([4, 3, 1, 2]);
    expect(cells.find((cell) => cell.index === 1)?.jump).toEqual({
      from: 1,
      to: 3,
      type: 'ladder',
    });
    expect(cells.filter((cell) => cell.jump !== null)).toHaveLength(1);
  });
});
