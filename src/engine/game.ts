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

  const totalSquares = config.boardSize * config.boardSize;
  const from = state.position;
  const turn = state.history.length + 1;
  const rawTarget = from + roll;

  let landedOn = rawTarget;
  let bounced = false;

  if (rawTarget > totalSquares) {
    if (config.overshootPolicy === 'exact') {
      const message = `Move exceeds ${totalSquares}, staying on square ${from}.`;
      const record: MoveRecord = {
        turn,
        roll,
        from,
        landedOn: from,
        to: from,
        jump: null,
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

    if (config.overshootPolicy === 'bounce') {
      landedOn = Math.max(1, totalSquares - (rawTarget - totalSquares));
      bounced = true;
    } else if (config.overshootPolicy === 'clamp') {
      landedOn = totalSquares;
    } else {
      throw new Error(`Invalid overshootPolicy: ${String(config.overshootPolicy)}`);
    }
  }

  let to = landedOn;
  let jump: JumpInfo | null = null;

  if (config.allowChainedJumps) {
    const visited = new Set<number>();
    while (jumpMap.has(to) && !visited.has(to)) {
      visited.add(to);
      const nextJump = jumpMap.get(to)!;
      jump = nextJump;
      to = nextJump.to;
    }
  } else {
    const singleJump = jumpMap.get(landedOn) ?? null;
    if (singleJump) {
      jump = singleJump;
      to = singleJump.to;
    }
  }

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

  if (jump) {
    const verb = jump.type === 'ladder' ? 'Climbed ladder' : 'Slid down snake';
    parts.push(`${verb} to ${to}.`);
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
