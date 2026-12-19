# Snake and Ladders React Engine - Project Plan and Locked Decisions

This file is the source of truth for the Snake and Ladders project. Use it to continue work in any future conversation without re-discussing decisions.

## Goal and Deliverable

Build a functional, single-player Snake and Ladders game engine on a 10x10 serpentine grid using React, Vite, and TypeScript.
The end result must be a standalone, runnable React project that can be zipped and shared cleanly without node_modules or dist.
Time budget: under 20 hours (15 hours planned, 5 hours buffer).

Commands once dependencies are installed:
- npm install
- npm run dev
- npm run test:run
- npm run typecheck
- npm run build

## Stack Choice

- Framework: React 19 with Vite 6 and TypeScript 5.8
- Testing: Vitest 3, jsdom, React Testing Library, @testing-library/jest-dom, @testing-library/user-event
- Styling: Plain CSS Grid (no UI assets required, focus on functionality)
- Rationale: Pure client-side game engine needs no SSR, routing, or backend overhead from Next.js.

## Locked Architecture and Configuration

All game rules and data live in a single typed configuration object outside domain logic and UI components. The codebase follows Clean Architecture with four layers and unique directory names across `src/` and `tests/`:

- `src/domain/`: Pure game entities, board math, config parsing/validation (`src/domain/config/`), game mechanics (`src/domain/mechanics/`), and `applyMove`. Zero React imports and zero JSON/infrastructure imports.
- `src/application/`: Session setup (`setupGame`), `gameReducer`, and state selectors (`getLastMove`, `getLastJump`, `getStatusType`, `getFormattedPosition`). Zero React imports; depends only on `src/domain`.
- `src/infrastructure/`: `gameConfig.json` default data and `defaultConfig.ts` loader bridging JSON into `parseRawGameConfig`.
- `src/ui/`: `App.tsx`, `App.css`, pure text presenters (`src/ui/presenters/`), `useGameSession` hook (`src/ui/hooks/`), and React components (`src/ui/components/`).
- `src/main.tsx`: Composition root injecting `defaultGameConfig` from `src/infrastructure/defaultConfig.ts` into `App`.
- `MoveRecord` stores structured move facts (`turn`, `roll`, `from`, `landedOn`, `to`, `bounced`, `jumps`, `outcome`) and `GameState` stores `{ position, status, history }`; display text is formatted by `src/ui/presenters/moveMessagePresenter.ts` and `src/ui/presenters/rulesPresenter.ts`.

```ts
export type OvershootPolicy = 'exact' | 'bounce' | 'clamp';

export interface DivisibilityRule {
  divisor: number;
  label: string;
}

export interface GameConfig {
  boardSize: number;
  startPosition: number;
  dice: {
    min: number;
    max: number;
  };
  overshootPolicy: OvershootPolicy;
  allowChainedJumps: boolean;
  maxChainedJumps?: number;
  snakesAndLadders: readonly (readonly [number, number])[];
  positionFormat: {
    rules: readonly DivisibilityRule[];
    exactOverrides: Readonly<Record<string, string>>;
  };
  gameRules?: readonly string[];
}
```

Default gameConfig.json values:
- boardSize: 10
- startPosition: 0
- dice: { min: 1, max: 6 }
- overshootPolicy: "exact"
- allowChainedJumps: false
- maxChainedJumps: 2
- snakesAndLadders: [[2, 38], [7, 14], [8, 31], [15, 26], [28, 84], [16, 6], [40, 11], [62, 19], [64, 60], [99, 80]]
- positionFormat.rules: [{ divisor: 3, label: "foo" }, { divisor: 4, label: "baz" }, { divisor: 5, label: "bar" }, { divisor: 7, label: "jazz" }, { divisor: 9, label: "huzz" }]
- positionFormat.exactOverrides: { "9": "huzz" }

## Locked Game Rules

1. Starting position
   - Pawn starts off board at position 0 before the first move.
   - No cell is highlighted at position 0.
   - Position display shows 0 (never apply modulo rules to 0).

2. Board generation and coordinate mapping
   - N x N serpentine grid in natural CSS Grid DOM order (top-left to bottom-right).
   - row 0 is the top visual row; row boardSize - 1 is the bottom visual row.
   - col 0 is the left visual column; col boardSize - 1 is the right visual column.
   - rowFromBottom = boardSize - 1 - row.
   - Even rowFromBottom fills left to right: rowFromBottom * boardSize + col + 1.
   - Odd rowFromBottom fills right to left: rowFromBottom * boardSize + (boardSize - 1 - col) + 1.
   - Verified 10x10 corners and transitions:
     - row 9, col 0 -> square 1 (bottom left)
     - row 9, col 9 -> square 10 (bottom right)
     - row 8, col 9 -> square 11
     - row 8, col 0 -> square 20
     - row 0, col 9 -> square 91 (top right)
     - row 0, col 0 -> square 100 (top left)
   - Provide O(1) reverse mapping getSquareCoordinates(square, boardSize).
   - Convert snakesAndLadders array to a Map once for O(1) lookup.
   - Note: Odd boardSize (e.g. 3x3) places the final square at top right automatically.

3. Snakes and ladders
   - Source cells show the destination index "to" in red text for snakes (to < from) and green text for ladders (to > from).
   - Validate config at startup:
     - boardSize must be a safe integer between 2 and 50 (MAX_BOARD_SIZE = 50).
     - startPosition must be a safe integer >= 0 and < totalSquares.
     - dice.min and dice.max must be positive safe integers with min <= max.
     - maxChainedJumps (when provided) must be a safe integer >= 1 (default 2).
     - Every jump [from, to] must have safe integer indices between 1 and totalSquares.
     - Reject self loops (from === to).
     - Reject duplicate source squares.
     - Reject jumps starting on totalSquares.
     - When allowChainedJumps is false, reject any jump whose destination is also another jump source.
     - When allowChainedJumps is true, reject cyclic jump chains.
   - When allowChainedJumps is false (default), at most one jump executes per move. When allowChainedJumps is true, at most maxChainedJumps (default 2) hops execute per move, every hop is recorded in MoveRecord.jumps, and each hop sentence is appended cleanly to the move message.

4. Dice input and validation
   - No random dice generator. Manual text box + Move button.
   - Pressing Enter inside the text box submits the move.
   - Trim leading and trailing whitespace before validation.
   - Accept only an exact single value matching config.dice.min through config.dice.max (for default 1 to 6, regex /^[1-6]$/ after trim).
   - Reject leading zeros (e.g. "03"), decimals ("2.5"), zero ("0"), values above max ("7"), negatives, letters, scientific notation ("1e1"), empty string, and whitespace only.
   - On invalid input: keep pawn position unchanged, do not add a move history entry, keep the user's text in the input box, and show an inline error message.
   - On valid input: clear the text box after the move completes.

5. Overshoot past totalSquares (100)
   - Default overshootPolicy is "exact".
   - If current position + roll > totalSquares, keep the pawn on its current square, do not trigger any jump, show a feedback message (e.g. "Move exceeds 100, staying on square 98"), and record the attempt in move history.
   - Engine also supports configurable "bounce" and "clamp" policies via GameConfig.

6. Win state and reset
   - Win detection compares numeric position === totalSquares (never the formatted string).
   - When won: lock further moves, disable Move button, display clear win message, keep Reset button enabled.
   - Reset returns pawn to config.startPosition (0), clears move history, clears status and error messages, clears input.

7. Position formatting rules
   - Evaluation order:
     1. Throw an Error if position is not an integer.
     2. If position <= 0, return String(position).
     3. Check exactOverrides first. Square 9 returns "huzz".
     4. Loop through rules in exact order: 3 "foo", 4 "baz", 5 "bar", 7 "jazz", 9 "huzz".
     5. Concatenate every matching label in order.
     6. If no rule matched, return String(position).
   - Verified key outputs across 0 to 100:
     - 0 -> 0
     - 1 -> 1
     - 2 -> 2
     - 3 -> foo
     - 4 -> baz
     - 5 -> bar
     - 6 -> foo
     - 7 -> jazz
     - 8 -> baz
     - 9 -> huzz (exact override)
     - 10 -> bar
     - 12 -> foobaz
     - 14 -> jazz
     - 15 -> foobar
     - 18 -> foohuzz
     - 20 -> bazbar
     - 21 -> foojazz
     - 27 -> foohuzz
     - 28 -> bazjazz
     - 35 -> barjazz
     - 36 -> foobazhuzz
     - 42 -> foojazz
     - 45 -> foobarhuzz
     - 54 -> foohuzz
     - 60 -> foobazbar
     - 63 -> foojazzhuzz
     - 70 -> barjazz
     - 72 -> foobazhuzz
     - 81 -> foohuzz
     - 84 -> foobazjazz
     - 90 -> foobarhuzz
     - 99 -> foohuzz
     - 100 -> bazbar

## Target Folder Structure

```text
docs/
  PROJECT_PLAN.md
src/
  domain/
    types.ts
    board.ts
    game.ts
    index.ts
    config/
      parseConfig.ts
      validateConfig.ts
    mechanics/
      overshootPolicy.ts
      resolveJumps.ts
      diceValidation.ts
      positionFormatter.ts
  application/
    setupGame.ts
    gameReducer.ts
    selectors.ts
    index.ts
  infrastructure/
    gameConfig.json
    defaultConfig.ts
  ui/
    App.tsx
    App.css
    presenters/
      moveMessagePresenter.ts
      rulesPresenter.ts
    hooks/
      useGameSession.ts
    components/
      Board.tsx
      Cell.tsx
      MoveControls.tsx
      PositionDisplay.tsx
      MoveHistory.tsx
      RulesDialog.tsx
  main.tsx
tests/
  setup.ts
  unit/
    board.test.ts
    config.test.ts
    formatter.test.ts
    game.test.ts
    validation.test.ts
    setupGame.test.ts
    selectors.test.ts
    presenters.test.ts
  integration/
    App.config.test.tsx
    App.rules.test.tsx
    App.test.tsx
README.md
```

## Sprint Plan (15 hours planned, 5 hours buffer)

### Sprint 1: Project setup and engine core (3.5 hours)
- Scaffold Vite React TypeScript project (base config files already created).
- Run npm install to install dependencies.
- Create src/config/gameConfig.json with default locked values.
- Implement src/engine/types.ts.
- Implement src/engine/config.ts with validateConfig.
- Implement src/engine/board.ts with buildJumpMap, getSquareIndex, getSquareCoordinates, generateBoardCells.
- Implement src/engine/formatter.ts reading rules and exactOverrides from config.
- Implement src/engine/validation.ts building exact dice validation from config.dice.min and config.dice.max.
- Implement src/engine/game.ts with createInitialState, applyMove, and gameReducer.
- Done criteria: Zero TypeScript errors, zero React imports inside src/engine.

### Sprint 2: Engine unit tests (3 hours)
- tests/config.test.ts: valid default JSON, invalid boardSize, invalid startPosition, invalid dice bounds, out-of-range jumps, non-integer jumps, self loops, duplicate sources, jump starting on totalSquares, chained jumps rejected when allowChainedJumps is false.
- tests/board.test.ts: 10x10 corners and row transitions, all 100 squares unique, forward/reverse round trip for 1..100, snake/ladder classification, odd board size 3x3.
- tests/formatter.test.ts: 0, exact override 9 -> huzz, 18 -> foohuzz, 36 -> foobazhuzz, 45 -> foobarhuzz, 60 -> foobazbar, 63 -> foojazzhuzz, 84 -> foobazjazz, 90 -> foobarhuzz, 99 -> foohuzz, 100 -> bazbar, non-integer throws, custom 3/5 subset.
- tests/validation.test.ts: exact 1..6, whitespace trimming, "03" rejected, empty, spaces, 0, 7, negatives, decimals, letters, scientific notation, custom dice range.
- tests/game.test.ts: start at 0, roll 2 -> ladder 2 to 38, normal move, snake 99 to 80, exact overshoot staying put, landing on 100 win lock, ignored moves after win, reset to 0, bounce and clamp policies.
- Done criteria: All engine unit tests pass with Vitest.

### Sprint 3: Functional React UI (3.5 hours) [Completed]
- Cell.tsx: square index, red snake destination, green ladder destination, pawn highlight and badge, data-square and data-active attributes, descriptive aria-label, wrapped in React.memo.
- Board.tsx: CSS Grid using config.boardSize and memoized cells inside a horizontal overflow safety wrapper.
- MoveControls.tsx: labeled text box (type="text"), Move button, Enter submit, inline error alert, status message styled green on ladder climb, red on snake slide, and blue by default, Reset button, clear input only on valid move, and keep focus on dice-input after Move submission.
- PositionDisplay.tsx: formatted position below the board, square metadata, plus win banner when status is won.
- MoveHistory.tsx: turn list with roll, start square, jump/overshoot note, and end square, plus empty state.
- RulesDialog.tsx: compact info-colored superscript "?" badge beside the title (with expanded tap area) opening an accessible native modal dialog with closedby="any", light-dismiss pointer fallback, visible Close button, and rules rendered from src/engine/rules.ts buildGameRules(config) (auto-generated starting position, dice range, overshoot/win policy, and optional chained-jumps rule plus config.gameRules entries supporting {{startPosition}}, {{diceMin}}, {{diceMax}}, {{boardSize}}, and {{totalSquares}} tokens).
- App.tsx: optional config prop defaulting to validated gameConfig.json, keyed GameView so gameplay config changes reset state cleanly without stale or out-of-bounds positions (while excluding gameRules from configKey so rule-text edits keep active games intact), and try/catch validation rendering a readable role="alert" error banner on invalid config instead of crashing.
- config.ts hardening: parseRawGameConfig handles empty snakesAndLadders and gameRules arrays without TypeScript never[] errors and preserves tuple lengths; validateConfig validates jump tuple length 2, exactOverrides keys and values, and optional gameRules non-empty string entries.
- App.css and main.tsx: minimal functional styling, clear borders, red/green jump and status colors, pawn highlight, config error banner, responsive modal dialog styles with overflow-wrap: break-word on rules-list, and mobile overflow safety.
- Regression tests: expanded tests/config.test.ts, tests/rules.test.ts, tests/App.config.test.tsx, and tests/App.rules.test.tsx.
- Done criteria: Playable in browser with zero console errors; verified with npm run typecheck, npm run test:run (9 test files, 68 tests passing), and npm run build.

### Sprint 4: Integration tests and QA (3 hours) [Completed]
- tests/App.test.tsx (12 integration tests): serpentine DOM order (100 top-left, 91 top-right, 1 bottom-left, 10 bottom-right), initial state 0 with no highlighted cell, valid move updates highlight and formatted display, multi-rule divisibility concatenation (foobaz, foobazjazz, bazbar), ladder climb 2 to 38 and snake slide 16 to 6 final-square consistency, invalid input rejection (03, 0, 7, 2.5, empty) preserving state and input text, Enter key submit with whitespace trimming, overshoot past 100 staying put without winning, exact win on 100 displaying bazbar with disabled input/Move and focus handoff to Reset, Reset returning to 0 and focusing input, custom config variations, rerender state reset, and invalid config alert banner.
- Engine regression tests expanded: tests/game.test.ts covers all 10 supplied snake/ladder transitions and single-jump enforcement when allowChainedJumps is false; tests/config.test.ts rejects non-boolean allowChainedJumps.
- RulesDialog edge-case tests expanded in tests/App.rules.test.tsx (8 tests total): non-zero startPosition and custom dice range, mid-game state preservation and re-opening, closedby="any" and aria-labelledby accessibility with outside-pointer light-dismiss fallback, and clean unmount on valid-to-invalid config switch.
- UI and QA fixes: MoveControls.tsx focus handoff to Reset on win and back to dice-input on Reset; Board.tsx and App.css --board-size min-width scaling, button focus-visible outlines, and bottom-right compact cell-pawn fixing 320px/375px mobile text overlap.
- Live browser QA verified: desktop 1280x800, mobile 375x667 and 320x568 with zero pawn overlap and zero page-level overflow, keyboard-only end-to-end flow, live gameConfig.json edit check (restored to locked defaults), and zero browser console errors.
- Done criteria: Verified with npm run typecheck, npm run test:run (9 test files, 83 tests passing), npm run build, and zero React imports inside src/engine.

### Sprint 5: Final checks and documentation (2 hours) [Completed]
- Refactored codebase to Clean Architecture (Option 3) with unique folder names (`src/domain`, `src/application`, `src/infrastructure`, `src/ui`, `tests/unit`, `tests/integration`), passing all regression tests and architecture boundary checks (11 test files, 95 tests passing).
- Run npm run typecheck, npm run test:run, and npm run build.
- Write README.md with setup, test, build, zip instructions, Clean Architecture overview, locked rules, config schema, and folder structure.
- Verify clean workspace ready to zip (excluding node_modules, dist, .git, and *.tsbuildinfo).

## Current Status

Completed in /Users/rzrinanda/Projects/Snake-Ladder:
- Base scaffold files and npm install
- Sprint 1: Project setup and pure engine core
- Sprint 2: Engine unit tests
- Sprint 3: Functional React UI, status jump colors, input focus retention, config resilience fixes, config-driven RulesDialog
- Sprint 4: Full UI integration tests, expanded engine and RulesDialog regression tests, keyboard focus handoff, mobile pawn overlap fix, QA finding fixes, and live browser QA
- Pre-Sprint 5 Clean Architecture refactor (Option 3): layered `src/domain`, `src/application`, `src/infrastructure`, and `src/ui` with unique directory names, pure `MoveRecord`/`GameState`, overshoot strategy map, `useGameSession` hook, pure `RulesDialog`, and `tests/unit` + `tests/integration` (11 files, 95 tests passing)
- Sprint 5: Final verification, `README.md`, updated `docs/PROJECT_PLAN.md`, and standalone clean zip verification

Pending:
- None
