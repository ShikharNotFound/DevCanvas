import { useEffect, useRef } from 'react';

interface EventLogProps {
  events: string[];
}

export function EventLog({ events }: EventLogProps) {
  const listRef = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const list = listRef.current;
    if (list) {
      list.scrollTop = list.scrollHeight;
    }
  }, [events]);

  const displayEvents = events.length > 0 ? events : ['No events yet.'];

  return (
    <section
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '0.5rem',
        minHeight: 0,
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'baseline',
          justifyContent: 'space-between',
          gap: '0.5rem',
        }}
      >
        <h2
          style={{
            margin: 0,
            fontSize: '1rem',
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
            opacity: 0.8,
          }}
        >
          Event Log
        </h2>
        <span style={{ fontSize: '0.75rem', opacity: 0.6 }}>
          {events.length}
        </span>
      </div>

      <ol
        ref={listRef}
        style={{
          listStyle: 'none',
          margin: 0,
          padding: '0.75rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.35rem',
          overflowY: 'auto',
          maxHeight: '16rem',
          fontSize: '0.85rem',
          lineHeight: 1.4,
          borderRadius: '8px',
          background: 'rgba(0, 0, 0, 0.25)',
        }}
      >
        {displayEvents.map((event, index) => {
          const isNewest = index === displayEvents.length - 1;
          return (
            <li
              key={`${index}-${event}`}
              style={{
                padding: '0.25rem 0.5rem',
                borderRadius: '4px',
                background: isNewest ? 'rgba(255, 255, 255, 0.12)' : 'transparent',
                wordBreak: 'break-word',
              }}
            >
              {event}
            </li>
          );
        })}
      </ol>
    </section>
  );
}