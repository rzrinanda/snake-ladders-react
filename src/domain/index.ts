export type {
  BoardCell,
  DiceConfig,
  DiceValidationResult,
  DivisibilityRule,
  GameAction,
  GameConfig,
  GameState,
  GameStatus,
  JumpInfo,
  JumpType,
  MoveOutcome,
  MoveRecord,
  OvershootPolicy,
  PositionFormatConfig,
  ResolvedGameConfig,
} from './types';

export {
  MAX_BOARD_SIZE,
  MIN_BOARD_SIZE,
  assertValidBoardSize,
  buildJumpMap,
  generateBoardCells,
  getSquareCoordinates,
  getSquareIndex,
} from './board';

export {
  ALLOWED_OVERSHOOT_POLICIES,
  DEFAULT_MAX_CHAINED_JUMPS,
  DEFAULT_OVERSHOOT_POLICY,
  MIN_CHAINED_JUMPS,
  MIN_SINGLE_JUMP,
  parseRawGameConfig,
  resolveOvershootPolicy,
} from './config/parseConfig';

export { validateConfig } from './config/validateConfig';

export {
  CANONICAL_POSITIVE_INTEGER,
  validateDiceInput,
} from './mechanics/diceValidation';

export {
  resolveOvershoot,
  type OvershootResolution,
} from './mechanics/overshootPolicy';

export { formatPosition } from './mechanics/positionFormatter';

export {
  resolveJumps,
  type JumpResolution,
} from './mechanics/resolveJumps';

export { applyMove, createInitialState } from './game';
