import React from 'react';
import { createRoot } from 'react-dom/client';
import { useEngineWorker } from './hooks/useEngineWorker';
import { BoardPanelWrapper } from './components/BoardPanelWrapper';

const App = () => {
  useEngineWorker();

  return (
    <div style={{ width: '100vw', minHeight: '100vh', background: '#020617', color: '#ffffff' }}>
      <BoardPanelWrapper />
    </div>
  );
};

const root = createRoot(document.getElementById('app')!);
root.render(<App />);
