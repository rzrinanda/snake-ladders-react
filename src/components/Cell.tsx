import { memo } from 'react';
import type { BoardCell } from '../engine/types';

export interface CellProps {
  cell: BoardCell;
  isActive: boolean;
}

function buildAriaLabel(cell: BoardCell, isActive: boolean): string {
  const parts = [`Square ${cell.index}`];
  if (cell.jump) {
    parts.push(`${cell.jump.type} to ${cell.jump.to}`);
  }
  if (isActive) {
    parts.push('current position');
  }
  return parts.join(', ');
}

function CellComponent({ cell, isActive }: CellProps) {
  const classNames = ['cell'];
  if (cell.jump) {
    classNames.push(`cell--${cell.jump.type}`);
  }
  if (isActive) {
    classNames.push('cell--active');
  }

  return (
    <div
      className={classNames.join(' ')}
      data-square={cell.index}
      data-active={isActive ? 'true' : 'false'}
      aria-current={isActive ? 'location' : undefined}
      aria-label={buildAriaLabel(cell, isActive)}
    >
      <span className="cell-index">{cell.index}</span>
      {cell.jump && (
        <span className={`cell-jump cell-jump--${cell.jump.type}`}>
          {cell.jump.to}
        </span>
      )}
      {isActive && (
        <span className="cell-pawn" aria-hidden="true">
          P
        </span>
      )}
    </div>
  );
}

export const Cell = memo(CellComponent);
