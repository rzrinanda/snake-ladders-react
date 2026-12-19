export type OvershootPolicy = 'exact' | 'bounce' | 'clamp';

export interface DivisibilityRule {
  divisor: number;
  label: string;
}

export interface PositionFormatConfig {
  rules: readonly DivisibilityRule[];
  exactOverrides: Readonly<Record<string, string>>;
}

export interface DiceConfig {
  min: number;
  max: number;
}

export type DiceValidationResult =
  | { valid: true; value: number }
  | { valid: false; error: string };

export interface GameConfig {
  boardSize: number;
  startPosition: number;
  dice: DiceConfig;
  overshootPolicy: OvershootPolicy;
  allowChainedJumps: boolean;
  maxChainedJumps?: number;
  snakesAndLadders: readonly (readonly [number, number])[];
  positionFormat: PositionFormatConfig;
  gameRules?: readonly string[];
}

export interface ResolvedGameConfig {
  readonly boardSize: number;
  readonly totalSquares: number;
  readonly startPosition: number;
  readonly dice: Readonly<DiceConfig>;
  readonly overshootPolicy: OvershootPolicy;
  readonly allowChainedJumps: boolean;
  readonly maxChainedJumps: number;
  readonly snakesAndLadders: readonly (readonly [number, number])[];
  readonly positionFormat: {
    readonly rules: readonly DivisibilityRule[];
    readonly exactOverrides: Readonly<Record<string, string>>;
  };
  readonly gameRules: readonly string[];
}

export type JumpType = 'snake' | 'ladder';

export interface JumpInfo {
  from: number;
  to: number;
  type: JumpType;
}

export interface BoardCell {
  index: number;
  row: number;
  col: number;
  jump: JumpInfo | null;
}

export type MoveOutcome =
  | 'moved'
  | 'overshoot'
  | 'ladder'
  | 'snake'
  | 'won';

export interface MoveRecord {
  readonly turn: number;
  readonly roll: number;
  readonly from: number;
  readonly landedOn: number;
  readonly to: number;
  readonly bounced: boolean;
  readonly jumps: readonly JumpInfo[];
  readonly outcome: MoveOutcome;
}

export type GameStatus = 'playing' | 'won';

export interface GameState {
  readonly position: number;
  readonly status: GameStatus;
  readonly history: readonly MoveRecord[];
}

export type GameAction =
  | { type: 'MOVE'; roll: number }
  | { type: 'RESET' };
