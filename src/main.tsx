import React from 'react';
import { createRoot } from 'react-dom/client';
import { useAppStore } from './store/appStore';
import { ChessboardPanel } from './components/ChessboardPanel';

const App = () => {
  return (
    <div style={{ width: '100vw', height: '100vh' }}>
      <ChessboardPanel />
    </div>
  );
};

const root = createRoot(document.getElementById('app')!);
root.render(<App />);
