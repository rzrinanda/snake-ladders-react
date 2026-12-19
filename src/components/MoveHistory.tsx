import type { MoveRecord } from '../engine/types';

export interface MoveHistoryProps {
  history: readonly MoveRecord[];
}

export function MoveHistory({ history }: MoveHistoryProps) {
  return (
    <section className="move-history" aria-label="Move history">
      <h2>Move History</h2>
      {history.length === 0 ? (
        <p className="history-empty">No moves yet.</p>
      ) : (
        <ol className="history-list">
          {history.map((record) => (
            <li
              key={record.turn}
              className={`history-item history-item--${record.outcome}`}
            >
              Turn {record.turn}: {record.message}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
