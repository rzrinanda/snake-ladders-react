import { useEffect, useId, useRef, type MouseEvent } from 'react';
import { buildGameRules } from '../engine/rules';
import type { GameConfig } from '../engine/types';

export interface RulesDialogProps {
  config: GameConfig;
}

export function RulesDialog({ config }: RulesDialogProps) {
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

  const rules = buildGameRules(config);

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
        <h2 id={titleId} className="rules-dialog-title">
          Game Rules
        </h2>
        <ul className="rules-list">
          {rules.map((rule, index) => (
            <li key={`${index}-${rule}`}>{rule}</li>
          ))}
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
