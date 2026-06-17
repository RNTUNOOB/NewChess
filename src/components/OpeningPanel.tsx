import { useAppStore } from '../store/appStore';

export function OpeningPanel() {
  const { openingName, openingEco, openingDepth, blindSpots, cognitiveTags, moveHistory } = useAppStore((s) => ({
    openingName: s.openingName,
    openingEco: s.openingEco,
    openingDepth: s.openingDepth,
    blindSpots: s.blindSpots,
    cognitiveTags: s.cognitiveTags,
    moveHistory: s.moveHistory,
  }));

  const hasOpening = openingName !== null;
  const hasCognitive = blindSpots.length > 0 || cognitiveTags.length > 0;
  const noMovesYet = moveHistory.length === 0;

  return (
    <section
      style={{
        background: '#0f172a',
        border: '1px solid #334155',
        borderRadius: '24px',
        padding: '18px',
      }}
    >
      <div style={{ color: '#cbd5e1', fontSize: '0.95rem', marginBottom: '12px' }}>
        Opening
      </div>

      {hasOpening ? (
        <div style={{ display: 'grid', gap: '8px' }}>
          <div style={{ color: '#fff', fontSize: '1rem', fontWeight: 600 }}>
            {openingName}
          </div>
          <div style={{ display: 'flex', gap: '16px', color: '#94a3b8', fontSize: '0.85rem' }}>
            {openingEco && <span>ECO {openingEco}</span>}
            <span>Depth {openingDepth} ply</span>
          </div>
        </div>
      ) : (
        <div style={{ color: '#64748b', fontSize: '0.9rem' }}>
          {noMovesYet ? 'Play moves to detect opening' : 'No opening matched'}
        </div>
      )}

      {hasCognitive && (
        <>
          <div
            style={{
              marginTop: '16px',
              paddingTop: '12px',
              borderTop: '1px solid #1e293b',
              color: '#cbd5e1',
              fontSize: '0.95rem',
              marginBottom: '8px',
            }}
          >
            Cognitive Profile
          </div>

          {cognitiveTags.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '8px' }}>
              {cognitiveTags.map((tag, i) => (
                <span
                  key={i}
                  style={{
                    background: '#1e293b',
                    color: '#94a3b8',
                    fontSize: '0.75rem',
                    padding: '2px 10px',
                    borderRadius: '999px',
                    border: '1px solid #334155',
                  }}
                >
                  {tag}
                </span>
              ))}
            </div>
          )}

          {blindSpots.length > 0 && (
            <div style={{ color: '#94a3b8', fontSize: '0.8rem' }}>
              {blindSpots.length} blind spot(s) tracked
            </div>
          )}
        </>
      )}
    </section>
  );
}
