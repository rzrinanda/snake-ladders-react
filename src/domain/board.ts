import type { BoardCell, JumpInfo } from './types';

export const MIN_BOARD_SIZE = 2;
export const MAX_BOARD_SIZE = 50;

export function buildJumpMap(
  snakesAndLadders: readonly (readonly [number, number])[]
): Map<number, JumpInfo> {
  const jumpMap = new Map<number, JumpInfo>();
  for (const [from, to] of snakesAndLadders) {
    jumpMap.set(from, {
      from,
      to,
      type: to < from ? 'snake' : 'ladder',
    });
  }
  return jumpMap;
}

export function assertValidBoardSize(boardSize: number): number {
  if (
    !Number.isSafeInteger(boardSize) ||
    boardSize < MIN_BOARD_SIZE ||
    boardSize > MAX_BOARD_SIZE
  ) {
    throw new Error(
      `boardSize must be a safe integer between ${MIN_BOARD_SIZE} and ${MAX_BOARD_SIZE}, received ${boardSize}`
    );
  }
  const totalSquares = boardSize * boardSize;
  if (!Number.isSafeInteger(totalSquares)) {
    throw new Error(`boardSize ${boardSize} exceeds safe integer square count`);
  }
  return totalSquares;
}

export function getSquareIndex(
  row: number,
  col: number,
  boardSize: number
): number {
  assertValidBoardSize(boardSize);
  if (!Number.isInteger(row) || !Number.isInteger(col)) {
    throw new Error(`row and col must be integers, received row=${row}, col=${col}`);
  }
  if (row < 0 || row >= boardSize || col < 0 || col >= boardSize) {
    throw new Error(
      `Coordinates out of bounds for boardSize ${boardSize}: row=${row}, col=${col}`
    );
  }

  const rowFromBottom = boardSize - 1 - row;
  if (rowFromBottom % 2 === 0) {
    return rowFromBottom * boardSize + col + 1;
  }
  return rowFromBottom * boardSize + (boardSize - 1 - col) + 1;
}

export function getSquareCoordinates(
  square: number,
  boardSize: number
): { row: number; col: number } {
  const totalSquares = assertValidBoardSize(boardSize);
  if (!Number.isInteger(square) || square < 1 || square > totalSquares) {
    throw new Error(
      `Square must be an integer between 1 and ${totalSquares}, received ${square}`
    );
  }

  const zeroBased = square - 1;
  const rowFromBottom = Math.floor(zeroBased / boardSize);
  const offsetInRow = zeroBased % boardSize;
  const row = boardSize - 1 - rowFromBottom;
  const col =
    rowFromBottom % 2 === 0
      ? offsetInRow
      : boardSize - 1 - offsetInRow;

  return { row, col };
}

export function generateBoardCells(
  boardSize: number,
  jumpMap: ReadonlyMap<number, JumpInfo>
): BoardCell[] {
  assertValidBoardSize(boardSize);
  const cells: BoardCell[] = [];
  for (let row = 0; row < boardSize; row += 1) {
    for (let col = 0; col < boardSize; col += 1) {
      const index = getSquareIndex(row, col, boardSize);
      cells.push({
        index,
        row,
        col,
        jump: jumpMap.get(index) ?? null,
      });
    }
  }
  return cells;
}
