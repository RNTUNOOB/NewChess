import { ChessboardPanel } from './ChessboardPanel';
import { EvalBar } from './EvalBar';
import { TacticalVolatilityGraph } from './TacticalVolatilityGraph';
import { EngineLinesPanel } from './EngineLinesPanel';

export function BoardPanelWrapper() {
  return (
    <div
      id="app-root"
      style={{
        display: 'grid',
        gridTemplateColumns: '1fr 520px 380px',
        gridTemplateRows: '88px 1fr 240px',
        gridTemplateAreas: `
          "header header header"
          "evalbar board-panel engine-lines"
          "eval-graph eval-graph engine-lines"
        `,
        gap: '20px',
        minHeight: '100vh',
        minWidth: '100vw',
        padding: '24px',
        background: '#0A0D13',
        boxSizing: 'border-box',
      }}
    >
      <header
        style={{
          gridArea: 'header',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 18px',
          borderBottom: '1px solid #1f2937',
          color: '#e2e8f0',
        }}
      >
        <div>
          <div style={{ fontSize: '1rem', fontWeight: 600, letterSpacing: '0.04em' }}>Chess Trainer</div>
          <div style={{ color: '#94a3b8', fontSize: '0.85rem', marginTop: '4px' }}>
            Interactive analysis board with live engine and evaluation panels
          </div>
        </div>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <span style={{ color: '#94a3b8', fontSize: '0.85rem' }}>Stage 1 + Stage 2</span>
        </div>
      </header>

      <div
        id="eval-bar"
        style={{
          gridArea: 'evalbar',
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'center',
          paddingRight: '12px',
        }}
      >
        <EvalBar />
      </div>

      <div
        id="board-panel"
        style={{
          gridArea: 'board-panel',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <ChessboardPanel />
      </div>

      <div
        id="engine-lines"
        style={{
          gridArea: 'engine-lines',
          display: 'flex',
          flexDirection: 'column',
          gap: '20px',
        }}
      >
        <EngineLinesPanel />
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
