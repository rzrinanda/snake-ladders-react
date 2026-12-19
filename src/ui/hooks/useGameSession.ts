import { useMemo, useReducer, useState } from 'react';
import {
  gameReducer,
  getFormattedPosition,
  getStatusType,
  type ValidGameSetup,
} from '../../application';
import {
  createInitialState,
  validateDiceInput,
  type GameAction,
  type GameState,
  type MoveOutcome,
} from '../../domain';
import {
  formatMoveMessage,
  formatStatusMessage,
} from '../presenters/moveMessagePresenter';

export interface MoveHistoryEntry {
  readonly turn: number;
  readonly outcome: MoveOutcome;
  readonly message: string;
}

export function useGameSession(setup: ValidGameSetup) {
  const [state, dispatch] = useReducer(
    (currentState: GameState, action: GameAction) =>
      gameReducer(currentState, action, setup.config, setup.jumpMap),
    setup.config,
    createInitialState
  );

  const [diceInput, setDiceInput] = useState('');
  const [inputError, setInputError] = useState('');

  const { totalSquares } = setup.config;
  const formattedPosition = getFormattedPosition(state, setup.config);
  const statusType = getStatusType(state);
  const statusMessage = formatStatusMessage(state, totalSquares);

  const historyEntries = useMemo<readonly MoveHistoryEntry[]>(
    () =>
      state.history.map((record) => ({
        turn: record.turn,
        outcome: record.outcome,
        message: formatMoveMessage(record, totalSquares),
      })),
    [state.history, totalSquares]
  );

  function handleInputChange(value: string) {
    setDiceInput(value);
    if (inputError) {
      setInputError('');
    }
  }

  function handleSubmit() {
    if (state.status === 'won') {
      return;
    }

    const validation = validateDiceInput(diceInput, setup.config.dice);
    if (!validation.valid) {
      setInputError(validation.error);
      return;
    }

    setInputError('');
    setDiceInput('');
    dispatch({ type: 'MOVE', roll: validation.value });
  }

  function handleReset() {
    setDiceInput('');
    setInputError('');
    dispatch({ type: 'RESET' });
  }

  return {
    position: state.position,
    status: state.status,
    formattedPosition,
    statusMessage,
    statusType,
    historyEntries,
    diceInput,
    inputError,
    handleInputChange,
    handleSubmit,
    handleReset,
  };
}
