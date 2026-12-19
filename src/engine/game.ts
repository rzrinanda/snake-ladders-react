import {
  DEFAULT_MAX_CHAINED_JUMPS,
  MIN_CHAINED_JUMPS,
  resolveOvershootPolicy,
} from './config';
import type {
  GameAction,
  GameConfig,
  GameState,
  JumpInfo,
  MoveOutcome,
  MoveRecord,
} from './types';

export function createInitialState(config: GameConfig): GameState {
  return {
    position: config.startPosition,
    status: 'playing',
    lastMessage: '',
    history: [],
  };
}

export function applyMove(
  state: GameState,
  roll: number,
  config: GameConfig,
  jumpMap: ReadonlyMap<number, JumpInfo>
): GameState {
  if (state.status === 'won') {
    return state;
  }

  const { min, max } = config.dice;
  if (!Number.isInteger(roll) || roll < min || roll > max) {
    throw new Error(`Roll must be an integer between ${min} and ${max}, received ${roll}`);
  }

  const overshootPolicy = resolveOvershootPolicy(config.overshootPolicy);

  const totalSquares = config.boardSize * config.boardSize;
  const from = state.position;
  const turn = state.history.length + 1;
  const rawTarget = from + roll;

  let landedOn = rawTarget;
  let bounced = false;

  if (rawTarget > totalSquares) {
    switch (overshootPolicy) {
      case 'exact': {
        const message = `Move exceeds ${totalSquares}, staying on square ${from}.`;
        const record: MoveRecord = {
          turn,
          roll,
          from,
          landedOn: from,
          to: from,
          jump: null,
          jumps: [],
          outcome: 'overshoot',
          message,
        };
        return {
          position: from,
          status: 'playing',
          lastMessage: message,
          history: [...state.history, record],
        };
      }
      case 'bounce':
        landedOn = Math.max(1, totalSquares - (rawTarget - totalSquares));
        bounced = true;
        break;
      case 'clamp':
        landedOn = totalSquares;
        break;
    }
  }

  let to = landedOn;
  const jumps: JumpInfo[] = [];

  if (config.allowChainedJumps) {
    const maxJumps = config.maxChainedJumps ?? DEFAULT_MAX_CHAINED_JUMPS;
    if (!Number.isSafeInteger(maxJumps) || maxJumps < MIN_CHAINED_JUMPS) {
      throw new Error(
        `maxChainedJumps must be a safe integer >= ${MIN_CHAINED_JUMPS} when allowChainedJumps is true, received ${maxJumps}`
      );
    }
    const visited = new Set<number>();
    while (jumps.length < maxJumps && jumpMap.has(to) && !visited.has(to)) {
      visited.add(to);
      const nextJump = jumpMap.get(to)!;
      jumps.push(nextJump);
      to = nextJump.to;
    }
  } else {
    const singleJump = jumpMap.get(landedOn) ?? null;
    if (singleJump) {
      jumps.push(singleJump);
      to = singleJump.to;
    }
  }

  const jump = jumps.length > 0 ? jumps[jumps.length - 1] : null;
  const hasWon = to === totalSquares;
  let outcome: MoveOutcome = 'moved';
  if (hasWon) {
    outcome = 'won';
  } else if (jump) {
    outcome = jump.type;
  }

  const parts: string[] = [];
  if (bounced) {
    parts.push(`Rolled ${roll} from ${from}, bounced back to ${landedOn}.`);
  } else {
    parts.push(`Rolled ${roll} from ${from} to ${landedOn}.`);
  }

  for (const hop of jumps) {
    const verb = hop.type === 'ladder' ? 'Climbed ladder' : 'Slid down snake';
    parts.push(`${verb} to ${hop.to}.`);
  }

  if (hasWon) {
    parts.push(`You reached square ${totalSquares} and won!`);
  }

  const message = parts.join(' ');
  const record: MoveRecord = {
    turn,
    roll,
    from,
    landedOn,
    to,
    jump,
    jumps,
    outcome,
    message,
  };

  return {
    position: to,
    status: hasWon ? 'won' : 'playing',
    lastMessage: message,
    history: [...state.history, record],
  };
}

export function gameReducer(
  state: GameState,
  action: GameAction,
  config: GameConfig,
  jumpMap: ReadonlyMap<number, JumpInfo>
): GameState {
  switch (action.type) {
    case 'MOVE':
      return applyMove(state, action.roll, config, jumpMap);
    case 'RESET':
      return createInitialState(config);
  }
}
