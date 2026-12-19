import { DEFAULT_MAX_CHAINED_JUMPS, MIN_CHAINED_JUMPS } from '../config/parseConfig';
import type { JumpInfo } from '../types';

export interface JumpResolution {
  readonly to: number;
  readonly jumps: readonly JumpInfo[];
}

export function resolveJumps(
  landedOn: number,
  jumpMap: ReadonlyMap<number, JumpInfo>,
  allowChainedJumps: boolean,
  maxChainedJumps?: number
): JumpResolution {
  let to = landedOn;
  const jumps: JumpInfo[] = [];

  if (allowChainedJumps) {
    const maxJumps = maxChainedJumps ?? DEFAULT_MAX_CHAINED_JUMPS;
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

  return { to, jumps };
}
