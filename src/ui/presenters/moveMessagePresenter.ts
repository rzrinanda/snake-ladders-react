import { getLastMove } from '../../application';
import type { GameState, MoveRecord } from '../../domain';

export function formatMoveMessage(record: MoveRecord, totalSquares: number): string {
  if (record.outcome === 'overshoot') {
    return `Move exceeds ${totalSquares}, staying on square ${record.from}.`;
  }

  const parts: string[] = [];
  if (record.bounced) {
    parts.push(`Rolled ${record.roll} from ${record.from}, bounced back to ${record.landedOn}.`);
  } else {
    parts.push(`Rolled ${record.roll} from ${record.from} to ${record.landedOn}.`);
  }

  for (const hop of record.jumps) {
    const verb = hop.type === 'ladder' ? 'Climbed ladder' : 'Slid down snake';
    parts.push(`${verb} to ${hop.to}.`);
  }

  if (record.outcome === 'won') {
    parts.push(`You reached square ${totalSquares} and won!`);
  }

  return parts.join(' ');
}

export function formatStatusMessage(state: GameState, totalSquares: number): string {
  const lastMove = getLastMove(state);
  if (!lastMove) {
    return '';
  }
  return formatMoveMessage(lastMove, totalSquares);
}
