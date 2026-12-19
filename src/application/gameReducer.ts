import {
  applyMove,
  createInitialState,
  type GameAction,
  type GameConfig,
  type GameState,
  type JumpInfo,
  type ResolvedGameConfig,
} from '../domain';

export function gameReducer(
  state: GameState,
  action: GameAction,
  config: GameConfig | ResolvedGameConfig,
  jumpMap: ReadonlyMap<number, JumpInfo>
): GameState {
  switch (action.type) {
    case 'MOVE':
      return applyMove(state, action.roll, config, jumpMap);
    case 'RESET':
      return createInitialState(config);
  }
}
