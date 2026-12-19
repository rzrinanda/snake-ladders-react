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
  turn: number;
  roll: number;
  from: number;
  landedOn: number;
  to: number;
  jump: JumpInfo | null;
  jumps: readonly JumpInfo[];
  outcome: MoveOutcome;
  message: string;
}

export type GameStatus = 'playing' | 'won';

export interface GameState {
  position: number;
  status: GameStatus;
  lastMessage: string;
  history: MoveRecord[];
}

export type GameAction =
  | { type: 'MOVE'; roll: number }
  | { type: 'RESET' };
