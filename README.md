# Snake and Ladders

A single-player Snake and Ladders game built with React 19, TypeScript 5.8, Vite 6, and Vitest 3 using a Clean Architecture layout.

## Setup and Commands

Prerequisites: Node.js 18+ and npm.

```bash
npm install
npm run dev        # Start local Vite dev server
npm run typecheck  # Type-check src and tests with tsc --noEmit
npm run test:run   # Run Vitest unit and integration tests once
npm run build      # Type-check project references and build dist/
npm run preview    # Preview the production build locally
```

## Architecture

The project separates pure game rules, application orchestration, JSON configuration loading, and React UI into four layers with unique folder names across `src/` and `tests/`:

- `src/domain/`: Pure game types, serpentine board geometry, config parsing and validation, overshoot policy strategies, jump traversal, dice input validation, position formatting, and `applyMove`. Has zero React imports and zero infrastructure imports.
- `src/application/`: `setupGame`, `createGameplayConfigKey`, `gameReducer`, and state selectors (`getLastMove`, `getLastJump`, `getStatusType`, `getFormattedPosition`). Has zero React imports and depends only on `src/domain`.
- `src/infrastructure/`: Default JSON data (`gameConfig.json`) and loader (`defaultConfig.ts`) that parses raw JSON via `parseRawGameConfig`.
- `src/ui/`: React shell (`App.tsx`, `App.css`), pure text presenters (`moveMessagePresenter.ts`, `rulesPresenter.ts`), `useGameSession` hook, and presentational components.
- `src/main.tsx`: Composition root injecting `defaultGameConfig` into `App`.

Dependency direction points inward only: `ui` -> `application` -> `domain`, and `infrastructure` -> `domain`.

### Folder Structure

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
```

## Game Rules

- **Starting position**: Pawn starts off the board at square `0`. No cell is highlighted, and modulo word rules are not applied to `0`.
- **Serpentine board**: Default `10x10` grid in CSS Grid DOM order (`row 0` is top, `row boardSize - 1` is bottom). On `10x10`, square `1` is bottom-left, square `10` is bottom-right, square `11` is above `10`, square `91` is top-right, and square `100` is top-left.
- **Snakes and ladders**: Source cells show their destination square in green (ladder, `to > from`) or red (snake, `to < from`). Self-loops, duplicate sources, jumps starting on `totalSquares`, and chained jumps (when `allowChainedJumps` is `false`) or cyclic jump chains (when `allowChainedJumps` is `true`) are rejected at startup.
- **Manual dice input**: Accepts exact canonical positive integers within `[dice.min, dice.max]` after trimming whitespace. Rejects empty input, `0`, leading zeros (`03`), decimals (`2.5`), signs, scientific notation, and out-of-range values without mutating game state or clearing the input box.
- **Overshoot policy**: Defaults to `exact` (stay on current square without triggering jumps, still recorded in move history). Also supports `bounce` and `clamp` via configuration.
- **Win and reset**: Win detection compares numeric `position === totalSquares`. Winning locks input and Move, focuses Reset, and displays a win banner. Reset returns to `startPosition`, clears history/messages/input, and returns focus to the dice input.
- **Position formatting**:
  1. Non-integers throw an error.
  2. Values `<= 0` return `String(position)`.
  3. `exactOverrides` match first (default: `9 -> "huzz"`).
  4. Matching divisibility rules concatenate in order: `3: foo`, `4: baz`, `5: bar`, `7: jazz`, `9: huzz`.
  5. If no rule matches, return `String(position)`.

Verified default outputs: `0 -> 0`, `3 -> foo`, `4 -> baz`, `5 -> bar`, `7 -> jazz`, `9 -> huzz`, `12 -> foobaz`, `15 -> foobar`, `18 -> foohuzz`, `36 -> foobazhuzz`, `45 -> foobarhuzz`, `60 -> foobazbar`, `63 -> foojazzhuzz`, `84 -> foobazjazz`, `90 -> foobarhuzz`, `99 -> foohuzz`, `100 -> bazbar`.

## Configuration Schema

Default values live in `src/infrastructure/gameConfig.json`:

| Field                           | Type                                   | Default              | Constraints                                                                                                                   |
| ------------------------------- | -------------------------------------- | -------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `boardSize`                     | `number`                               | `10`                 | Safe integer between `2` and `50`                                                                                             |
| `startPosition`                 | `number`                               | `0`                  | Safe integer in `[0, boardSize^2 - 1]`                                                                                        |
| `dice`                          | `{ min: number; max: number }`         | `{ min: 1, max: 6 }` | Positive safe integers with `min <= max`                                                                                      |
| `overshootPolicy`               | `'exact' \| 'bounce' \| 'clamp'`       | `'exact'`            | Defaults to `'exact'` when omitted in raw JSON; invalid values throw                                                          |
| `allowChainedJumps`             | `boolean`                              | `false`              | Must be a boolean                                                                                                             |
| `maxChainedJumps`               | `number` (optional)                    | `2`                  | Safe integer `>= 2` when `allowChainedJumps` is `true`, `>= 1` otherwise                                                      |
| `snakesAndLadders`              | `[number, number][]`                   | 10 pairs             | Tuples of length 2 in `1..totalSquares`; no self-loops, duplicates, or jumps from `totalSquares`                              |
| `positionFormat.rules`          | `{ divisor: number; label: string }[]` | 5 rules              | `divisor >= 1` safe integer; non-empty `label`                                                                                |
| `positionFormat.exactOverrides` | `Record<string, string>`               | `{ "9": "huzz" }`    | Canonical positive integer string keys; non-empty string values                                                               |
| `gameRules`                     | `string[]` (optional)                  | 2 rules              | Non-empty strings; supports `{{startPosition}}`, `{{diceMin}}`, `{{diceMax}}`, `{{boardSize}}`, and `{{totalSquares}}` tokens |

Editing only `gameRules` updates the Rules dialog without resetting an active game because `gameRules` is excluded from `createGameplayConfigKey`.

## Clean Zip Packaging

To package a standalone archive excluding build artifacts, dependencies, and git history:

```bash
zip -r snake-ladder.zip . -x "node_modules/*" "dist/*" ".git/*" "*.tsbuildinfo" "*.DS_Store" "**/.DS_Store" "docs/*"
```

Verify the archive by extracting it to a new directory and running:

```bash
npm install && npm run typecheck && npm run test:run && npm run build
```

## Author

rzrinanda (`rzrinanda@gmail.com`)
