import { useMemo } from 'react';
import { setupGame, type ValidGameSetup } from '../application';
import type { GameConfig } from '../domain';
import { defaultGameConfig } from '../infrastructure/defaultConfig';
import { Board } from './components/Board';
import { MoveControls } from './components/MoveControls';
import { MoveHistory } from './components/MoveHistory';
import { PositionDisplay } from './components/PositionDisplay';
import { RulesDialog } from './components/RulesDialog';
import { useGameSession } from './hooks/useGameSession';
import { buildGameRules } from './presenters/rulesPresenter';

export interface AppProps {
  config?: GameConfig;
}

interface GameViewProps {
  setup: ValidGameSetup;
}

function GameView({ setup }: GameViewProps) {
  const session = useGameSession(setup);

  return (
    <>
      <Board
        cells={setup.cells}
        boardSize={setup.config.boardSize}
        currentPosition={session.position}
      />
      <PositionDisplay
        position={session.position}
        formattedPosition={session.formattedPosition}
        status={session.status}
        totalSquares={setup.config.totalSquares}
      />
      <MoveControls
        inputValue={session.diceInput}
        onInputChange={session.handleInputChange}
        onSubmit={session.handleSubmit}
        onReset={session.handleReset}
        errorMessage={session.inputError}
        statusMessage={session.statusMessage}
        statusType={session.statusType}
        disabled={session.status === 'won'}
        dice={setup.config.dice}
      />
      <MoveHistory entries={session.historyEntries} />
    </>
  );
}

export function App({ config = defaultGameConfig }: AppProps) {
  const setup = useMemo(() => setupGame(config), [config]);
  const rules = useMemo(
    () => (setup.valid ? buildGameRules(setup.config) : []),
    [setup]
  );

  return (
    <div className="app">
      <header className="app-header">
        <h1>Snake and Ladders</h1>
        {setup.valid && <RulesDialog rules={rules} />}
      </header>
      <main className="game-layout">
        {!setup.valid ? (
          <section className="config-error" role="alert" data-testid="config-error">
            <h2>Invalid Game Configuration</h2>
            <p>{setup.error}</p>
          </section>
        ) : (
          <GameView key={setup.configKey} setup={setup} />
        )}
      </main>
    </div>
  );
}

export default App;
