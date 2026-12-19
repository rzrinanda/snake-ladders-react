import { useEffect, useId, useRef, type MouseEvent } from 'react';
import type { GameConfig } from '../engine/types';

export interface RulesDialogProps {
  config: GameConfig;
  totalSquares: number;
}

function getWinningRule(totalSquares: number, overshootPolicy: GameConfig['overshootPolicy']): string {
  if (overshootPolicy === 'bounce') {
    return `Reach square ${totalSquares} to win. If your roll goes past ${totalSquares}, your pawn bounces back by the extra spaces.`;
  }
  if (overshootPolicy === 'clamp') {
    return `Reach square ${totalSquares} to win. Any roll past ${totalSquares} lands directly on square ${totalSquares}.`;
  }
  return `You must land on square ${totalSquares} with an exact roll to win. If your roll goes past ${totalSquares}, your pawn stays on its current square.`;
}

export function RulesDialog({ config, totalSquares }: RulesDialogProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);

  function handleOpen() {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }
    if (typeof dialog.showModal === 'function') {
      if (!dialog.open) {
        dialog.showModal();
      }
      return;
    }
    dialog.setAttribute('open', '');
  }

  function handleCloseFallback(event: MouseEvent<HTMLButtonElement>) {
    const dialog = dialogRef.current;
    if (!dialog || typeof dialog.close === 'function') {
      return;
    }
    event.preventDefault();
    dialog.removeAttribute('open');
  }

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }
    if (typeof HTMLDialogElement === 'undefined' || 'closedBy' in HTMLDialogElement.prototype) {
      return;
    }

    const isOutside = (event: PointerEvent) => {
      const rect = dialog.getBoundingClientRect();
      return (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      );
    };

    let pressedOutside = false;
    const handlePointerDown = (event: PointerEvent) => {
      pressedOutside = isOutside(event);
    };
    const handlePointerUp = (event: PointerEvent) => {
      if (pressedOutside && isOutside(event)) {
        if (typeof dialog.close === 'function') {
          if (dialog.open) {
            dialog.close();
          }
        } else {
          dialog.removeAttribute('open');
        }
      }
      pressedOutside = false;
    };

    dialog.addEventListener('pointerdown', handlePointerDown);
    dialog.addEventListener('pointerup', handlePointerUp);
    return () => {
      dialog.removeEventListener('pointerdown', handlePointerDown);
      dialog.removeEventListener('pointerup', handlePointerUp);
    };
  }, []);

  const startingRule =
    config.startPosition === 0
      ? 'Your pawn starts off the board at square 0 before your first move.'
      : `Your pawn starts on square ${config.startPosition}.`;

  const winningRule = getWinningRule(totalSquares, config.overshootPolicy);

  return (
    <>
      <button
        type="button"
        className="rules-trigger"
        aria-label="Game rules"
        title="Game rules"
        onClick={handleOpen}
      >
        ?
      </button>
      <dialog
        ref={dialogRef}
        className="rules-dialog"
        aria-labelledby={titleId}
        {...({ closedby: 'any' } as Record<string, string>)}
      >
        <h1 id={titleId} className="rules-dialog-title">
          Game Rules
        </h1>
        <ul className="rules-list">
          <li>{startingRule}</li>
          <li>
            Enter a whole number from {config.dice.min} to {config.dice.max}, then click Move or
            press Enter.
          </li>
          <li>
            Landing on a square with a green number climbs up to that square. Landing on a square
            with a red number slides down to that square.
          </li>
          <li>{winningRule}</li>
          <li>
            Your current position appears below the board using the configured word rules. Click
            Reset at any time to restart at square {config.startPosition}.
          </li>
        </ul>
        <form method="dialog" className="rules-dialog-actions">
          <button
            type="submit"
            className="rules-close-button"
            autoFocus
            onClick={handleCloseFallback}
          >
            Close
          </button>
        </form>
      </dialog>
    </>
  );
}
