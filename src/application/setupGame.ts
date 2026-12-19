import {
  buildJumpMap,
  generateBoardCells,
  validateConfig,
  type BoardCell,
  type GameConfig,
  type JumpInfo,
  type ResolvedGameConfig,
} from '../domain';

export interface ValidGameSetup {
  readonly valid: true;
  readonly config: ResolvedGameConfig;
  readonly jumpMap: ReadonlyMap<number, JumpInfo>;
  readonly cells: readonly BoardCell[];
  readonly configKey: string;
}

export interface InvalidGameSetup {
  readonly valid: false;
  readonly error: string;
}

export type GameSetupResult = ValidGameSetup | InvalidGameSetup;

export function createGameplayConfigKey(config: ResolvedGameConfig): string {
  return JSON.stringify({
    boardSize: config.boardSize,
    startPosition: config.startPosition,
    dice: config.dice,
    overshootPolicy: config.overshootPolicy,
    allowChainedJumps: config.allowChainedJumps,
    maxChainedJumps: config.maxChainedJumps,
    snakesAndLadders: config.snakesAndLadders,
    positionFormat: config.positionFormat,
  });
}

export function setupGame(config: GameConfig): GameSetupResult {
  try {
    const resolved = validateConfig(config);
    const jumpMap = buildJumpMap(resolved.snakesAndLadders);
    const cells = generateBoardCells(resolved.boardSize, jumpMap);
    const configKey = createGameplayConfigKey(resolved);
    return {
      valid: true,
      config: resolved,
      jumpMap,
      cells,
      configKey,
    };
  } catch (error) {
    return {
      valid: false,
      error: error instanceof Error ? error.message : 'Invalid game configuration.',
    };
  }
}
