import type { AnnotatedSpan } from '../services/coordAnnotator';

interface CoordSpanProps {
  spans: AnnotatedSpan[];
}

export function CoordSpan({ spans }: CoordSpanProps) {
  return (
    <>
      {spans.map((s) =>
        s.segment.isCoord && s.segment.squares.length > 0 ? (
          <span
            key={s.key}
            data-coord="true"
            data-squares={s.segment.squares.join(',')}
            style={{
              color: '#60a5fa',
              fontWeight: 600,
              cursor: 'pointer',
              borderBottom: '1px dashed #60a5fa40',
            }}
          >
            {s.segment.text}
          </span>
        ) : (
          <span key={s.key}>{s.segment.text}</span>
        )
      )}
    </>
  );
}
