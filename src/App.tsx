import { useMemo, useReducer, useState } from 'react';
import { Board } from './components/Board';
import { MoveControls } from './components/MoveControls';
import { MoveHistory } from './components/MoveHistory';
import { PositionDisplay } from './components/PositionDisplay';
import { RulesDialog } from './components/RulesDialog';
import { buildJumpMap, generateBoardCells } from './engine/board';
import {
  DEFAULT_MAX_CHAINED_JUMPS,
  defaultGameConfig,
  resolveOvershootPolicy,
  validateConfig,
} from './engine/config';
import { formatPosition } from './engine/formatter';
import { createInitialState, gameReducer } from './engine/game';
import type { BoardCell, GameAction, GameConfig, GameState, JumpInfo } from './engine/types';
import { validateDiceInput } from './engine/validation';

export interface AppProps {
  config?: GameConfig;
}

type SetupResult =
  | {
      valid: true;
      totalSquares: number;
      jumpMap: ReadonlyMap<number, JumpInfo>;
      cells: readonly BoardCell[];
      configKey: string;
    }
  | {
      valid: false;
      error: string;
    };

interface GameViewProps {
  config: GameConfig;
  totalSquares: number;
  jumpMap: ReadonlyMap<number, JumpInfo>;
  cells: readonly BoardCell[];
}

function GameView({ config, totalSquares, jumpMap, cells }: GameViewProps) {
  const [state, dispatch] = useReducer(
    (currentState: GameState, action: GameAction) =>
      gameReducer(currentState, action, config, jumpMap),
    config,
    createInitialState
  );

  const [diceInput, setDiceInput] = useState('');
  const [inputError, setInputError] = useState('');

  const formattedPosition = formatPosition(
    state.position,
    config.positionFormat.rules,
    config.positionFormat.exactOverrides
  );
  const lastMove = state.history[state.history.length - 1] ?? null;
  const statusType = lastMove?.jump?.type ?? null;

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

    const validation = validateDiceInput(diceInput, config.dice);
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

  return (
    <>
      <Board
        cells={cells}
        boardSize={config.boardSize}
        currentPosition={state.position}
      />
      <PositionDisplay
        position={state.position}
        formattedPosition={formattedPosition}
        status={state.status}
        totalSquares={totalSquares}
      />
      <MoveControls
        inputValue={diceInput}
        onInputChange={handleInputChange}
        onSubmit={handleSubmit}
        onReset={handleReset}
        errorMessage={inputError}
        statusMessage={state.lastMessage}
        statusType={statusType}
        disabled={state.status === 'won'}
        dice={config.dice}
      />
      <MoveHistory history={state.history} />
    </>
  );
}

export function App({ config = defaultGameConfig }: AppProps) {
  const setup = useMemo<SetupResult>(() => {
    try {
      const validatedTotalSquares = validateConfig(config);
      const map = buildJumpMap(config.snakesAndLadders);
      const boardCells = generateBoardCells(config.boardSize, map);
      const configKey = JSON.stringify({
        boardSize: config.boardSize,
        startPosition: config.startPosition,
        dice: config.dice,
        overshootPolicy: resolveOvershootPolicy(config.overshootPolicy),
        allowChainedJumps: config.allowChainedJumps,
        maxChainedJumps: config.maxChainedJumps ?? DEFAULT_MAX_CHAINED_JUMPS,
        snakesAndLadders: config.snakesAndLadders,
        positionFormat: config.positionFormat,
      });
      return {
        valid: true,
        totalSquares: validatedTotalSquares,
        jumpMap: map,
        cells: boardCells,
        configKey,
      };
    } catch (error) {
      return {
        valid: false,
        error: error instanceof Error ? error.message : 'Invalid game configuration.',
      };
    }
  }, [config]);

  return (
    <div className="app">
      <header className="app-header">
        <h1>Snake and Ladders</h1>
        {setup.valid && <RulesDialog config={config} />}
      </header>
      <main className="game-layout">
        {!setup.valid ? (
          <section className="config-error" role="alert" data-testid="config-error">
            <h2>Invalid Game Configuration</h2>
            <p>{setup.error}</p>
          </section>
        ) : (
          <GameView
            key={setup.configKey}
            config={config}
            totalSquares={setup.totalSquares}
            jumpMap={setup.jumpMap}
            cells={setup.cells}
          />
        )}
      </main>
    </div>
  );
}

export default App;
