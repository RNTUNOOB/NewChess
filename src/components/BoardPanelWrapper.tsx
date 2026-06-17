import { ChessboardPanel } from './ChessboardPanel';
import { EvalBar } from './EvalBar';
import { TacticalVolatilityGraph } from './TacticalVolatilityGraph';
import { EngineLinesPanel } from './EngineLinesPanel';
import { OpeningPanel } from './OpeningPanel';
import { CoachChatbox } from './CoachChatbox';

export function BoardPanelWrapper() {
  return (
    <div
      id="app-root"
      style={{
        display: 'grid',
        gridTemplateColumns: 'auto 1fr minmax(300px, 380px)',
        gridTemplateRows: 'auto 1fr auto',
        gridTemplateAreas: `
          "header header header"
          "evalbar board-area right-col"
          "eval-graph eval-graph eval-graph"
        `,
        gap: '10px',
        height: '100vh',
        width: '100vw',
        padding: '8px',
        background: '#0A0D13',
        boxSizing: 'border-box',
        overflow: 'hidden',
        color: '#e2e8f0',
      }}
    >
      <header
        style={{
          gridArea: 'header',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '6px 14px',
          borderBottom: '1px solid #1f2937',
        }}
      >
        <div>
          <div style={{ fontSize: '0.95rem', fontWeight: 600, letterSpacing: '0.04em' }}>NewChess</div>
          <div style={{ color: '#64748b', fontSize: '0.75rem', marginTop: '1px' }}>
            Interactive analysis board
          </div>
        </div>
      </header>

      <div
        id="eval-bar"
        style={{
          gridArea: 'evalbar',
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'center',
        }}
      >
        <EvalBar />
      </div>

      <div
        id="board-area"
        style={{
          gridArea: 'board-area',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          minWidth: 0,
          minHeight: 0,
          overflow: 'hidden',
        }}
      >
        <ChessboardPanel />
      </div>

      <div
        id="right-col"
        style={{
          gridArea: 'right-col',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px',
          overflow: 'hidden',
          minHeight: 0,
        }}
      >
        <EngineLinesPanel />
        <OpeningPanel />
        <div style={{ flex: '1 1 auto', minHeight: 0, overflow: 'hidden' }}>
          <CoachChatbox />
        </div>
      </div>

      <div
        id="eval-graph"
        style={{
          gridArea: 'eval-graph',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <TacticalVolatilityGraph />
      </div>
    </div>
  );
}
