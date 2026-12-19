import {
  formatPosition,
  type GameState,
  type JumpInfo,
  type JumpType,
  type MoveRecord,
  type ResolvedGameConfig,
} from '../domain';

export function getLastMove(state: GameState): MoveRecord | null {
  return state.history.length > 0 ? state.history[state.history.length - 1] : null;
}

export function getLastJump(record: MoveRecord | null): JumpInfo | null {
  if (!record || record.jumps.length === 0) {
    return null;
  }
  return record.jumps[record.jumps.length - 1];
}

export function getStatusType(state: GameState): JumpType | null {
  return getLastJump(getLastMove(state))?.type ?? null;
}

export function getFormattedPosition(
  state: GameState,
  config: Pick<ResolvedGameConfig, 'positionFormat'>
): string {
  return formatPosition(
    state.position,
    config.positionFormat.rules,
    config.positionFormat.exactOverrides
  );
}
