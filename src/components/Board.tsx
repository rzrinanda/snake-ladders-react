import type { CSSProperties } from 'react';
import type { BoardCell } from '../engine/types';
import { Cell } from './Cell';

export interface BoardProps {
  cells: readonly BoardCell[];
  boardSize: number;
  currentPosition: number;
}

export function Board({ cells, boardSize, currentPosition }: BoardProps) {
  const gridStyle = {
    gridTemplateColumns: `repeat(${boardSize}, minmax(0, 1fr))`,
    '--board-size': boardSize,
  } as CSSProperties;

  return (
    <section className="board-section" aria-label="Snake and Ladders board">
      <div className="board-scroll">
        <div className="board-grid" style={gridStyle}>
          {cells.map((cell) => (
            <Cell
              key={cell.index}
              cell={cell}
              isActive={currentPosition === cell.index}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
