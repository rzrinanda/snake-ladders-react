import { resolveOvershootPolicy } from '../config/parseConfig';
import type { OvershootPolicy } from '../types';

export interface OvershootResolution {
  readonly landedOn: number;
  readonly stayed: boolean;
  readonly bounced: boolean;
}

type OvershootStrategy = (
  from: number,
  rawTarget: number,
  totalSquares: number
) => OvershootResolution;

const OVERSHOOT_STRATEGIES: Readonly<Record<OvershootPolicy, OvershootStrategy>> = {
  exact: (from) => ({
    landedOn: from,
    stayed: true,
    bounced: false,
  }),
  bounce: (_from, rawTarget, totalSquares) => ({
    landedOn: Math.max(1, totalSquares - (rawTarget - totalSquares)),
    stayed: false,
    bounced: true,
  }),
  clamp: (_from, _rawTarget, totalSquares) => ({
    landedOn: totalSquares,
    stayed: false,
    bounced: false,
  }),
};

export function resolveOvershoot(
  from: number,
  rawTarget: number,
  totalSquares: number,
  policy: OvershootPolicy
): OvershootResolution {
  if (rawTarget <= totalSquares) {
    return {
      landedOn: rawTarget,
      stayed: false,
      bounced: false,
    };
  }

  return OVERSHOOT_STRATEGIES[resolveOvershootPolicy(policy)](
    from,
    rawTarget,
    totalSquares
  );
}
