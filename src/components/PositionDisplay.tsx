import type { GameStatus } from '../engine/types';

export interface PositionDisplayProps {
  position: number;
  formattedPosition: string;
  status: GameStatus;
  totalSquares: number;
}

export function PositionDisplay({
  position,
  formattedPosition,
  status,
  totalSquares,
}: PositionDisplayProps) {
  return (
    <section className="position-display" aria-live="polite">
      <p className="position-label">
        Current position:
        <span data-testid="formatted-position" className="position-value">
          {formattedPosition}
        </span>
      </p>
      <p className="position-meta">
        Square {position} of {totalSquares}
      </p>
      {status === 'won' && (
        <div className="win-banner" role="status" data-testid="win-banner">
          You won! Reached square {totalSquares} ({formattedPosition}).
        </div>
      )}
    </section>
  );
}
