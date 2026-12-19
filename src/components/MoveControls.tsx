import { useEffect, useRef, type FormEvent } from 'react';
import type { DiceConfig, JumpType } from '../engine/types';

export interface MoveControlsProps {
  inputValue: string;
  onInputChange: (value: string) => void;
  onSubmit: () => void;
  onReset: () => void;
  errorMessage: string;
  statusMessage: string;
  statusType?: JumpType | null;
  disabled: boolean;
  dice: DiceConfig;
}

export function MoveControls({
  inputValue,
  onInputChange,
  onSubmit,
  onReset,
  errorMessage,
  statusMessage,
  statusType = null,
  disabled,
  dice,
}: MoveControlsProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const resetButtonRef = useRef<HTMLButtonElement>(null);
  const prevDisabledRef = useRef(disabled);
  const statusClassName = statusType
    ? `control-status control-status--${statusType}`
    : 'control-status';

  useEffect(() => {
    const wasDisabled = prevDisabledRef.current;
    prevDisabledRef.current = disabled;

    if (!wasDisabled && disabled) {
      resetButtonRef.current?.focus();
    } else if (wasDisabled && !disabled) {
      inputRef.current?.focus();
    }
  }, [disabled]);

  function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit();
    if (!disabled) {
      inputRef.current?.focus();
    }
  }

  function handleResetClick() {
    onReset();
    if (!disabled) {
      inputRef.current?.focus();
    }
  }

  return (
    <form className="move-controls" onSubmit={handleFormSubmit} noValidate>
      <div className="controls-row">
        <label htmlFor="dice-input">
          Dice roll ({dice.min}-{dice.max})
        </label>
        <input
          ref={inputRef}
          id="dice-input"
          name="dice"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          value={inputValue}
          onChange={(event) => onInputChange(event.target.value)}
          disabled={disabled}
          aria-invalid={errorMessage ? 'true' : 'false'}
          aria-describedby={errorMessage ? 'dice-error' : undefined}
        />
        <button type="submit" disabled={disabled}>
          Move
        </button>
        <button ref={resetButtonRef} type="button" onClick={handleResetClick}>
          Reset
        </button>
      </div>
      {errorMessage && (
        <p id="dice-error" role="alert" className="control-error">
          {errorMessage}
        </p>
      )}
      {statusMessage && (
        <p role="status" aria-live="polite" className={statusClassName}>
          {statusMessage}
        </p>
      )}
    </form>
  );
}
