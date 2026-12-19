import { useEffect, useRef } from 'react';
import type { MoveHistoryEntry } from '../hooks/useGameSession';

export interface MoveHistoryProps {
  entries: readonly MoveHistoryEntry[];
}

export function MoveHistory({ entries }: MoveHistoryProps) {
  const listRef = useRef<HTMLOListElement>(null);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [entries.length]);

  return (
    <section className="move-history" aria-label="Move history">
      <h2>Move History</h2>
      {entries.length === 0 ? (
        <p className="history-empty">No moves yet.</p>
      ) : (
        <ol ref={listRef} className="history-list">
          {entries.map((entry) => (
            <li
              key={entry.turn}
              className={`history-item history-item--${entry.outcome}`}
            >
              Turn {entry.turn}: {entry.message}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
