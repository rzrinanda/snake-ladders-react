import { useEffect, useRef } from 'react';
import type { MoveRecord } from '../engine/types';

export interface MoveHistoryProps {
  history: readonly MoveRecord[];
}

export function MoveHistory({ history }: MoveHistoryProps) {
  const listRef = useRef<HTMLOListElement>(null);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [history.length]);

  return (
    <section className="move-history" aria-label="Move history">
      <h2>Move History</h2>
      {history.length === 0 ? (
        <p className="history-empty">No moves yet.</p>
      ) : (
        <ol ref={listRef} className="history-list">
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
