import { assertValidBoardSize } from './board';
import { resolveOvershoot } from './mechanics/overshootPolicy';
import { resolveJumps } from './mechanics/resolveJumps';
import type {
  GameConfig,
  GameState,
  JumpInfo,
  MoveOutcome,
  MoveRecord,
  ResolvedGameConfig,
} from './types';

export function createInitialState(config: Pick<GameConfig, 'startPosition'>): GameState {
  return {
    position: config.startPosition,
    status: 'playing',
    history: [],
  };
}

export function applyMove(
  state: GameState,
  roll: number,
  config: GameConfig | ResolvedGameConfig,
  jumpMap: ReadonlyMap<number, JumpInfo>
): GameState {
  if (state.status === 'won') {
    return state;
  }

  const { min, max } = config.dice;
  if (!Number.isInteger(roll) || roll < min || roll > max) {
    throw new Error(`Roll must be an integer between ${min} and ${max}, received ${roll}`);
  }

  const totalSquares = assertValidBoardSize(config.boardSize);
  const from = state.position;
  const turn = state.history.length + 1;
  const overshoot = resolveOvershoot(
    from,
    from + roll,
    totalSquares,
    config.overshootPolicy
  );

  if (overshoot.stayed) {
    const record: MoveRecord = {
      turn,
      roll,
      from,
      landedOn: from,
      to: from,
      bounced: false,
      jumps: [],
      outcome: 'overshoot',
    };
    return {
      position: from,
      status: 'playing',
      history: [...state.history, record],
    };
  }

  const { to, jumps } = resolveJumps(
    overshoot.landedOn,
    jumpMap,
    config.allowChainedJumps,
    config.maxChainedJumps
  );

  const lastJump = jumps.length > 0 ? jumps[jumps.length - 1] : null;
  const hasWon = to === totalSquares;
  let outcome: MoveOutcome = 'moved';
  if (hasWon) {
    outcome = 'won';
  } else if (lastJump) {
    outcome = lastJump.type;
  }

  const record: MoveRecord = {
    turn,
    roll,
    from,
    landedOn: overshoot.landedOn,
    to,
    bounced: overshoot.bounced,
    jumps,
    outcome,
  };

  return {
    position: to,
    status: hasWon ? 'won' : 'playing',
    history: [...state.history, record],
  };
}
