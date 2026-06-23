import './tailwind.css';
import { createRoot } from 'react-dom/client';
import { useEngineWorker } from './hooks/useEngineWorker';
import { useOpeningMatcher } from './hooks/useOpeningMatcher';
import { useCognitiveAggregator } from './hooks/useCognitiveAggregator';
import { useRAG } from './hooks/useRAG';
import { useBotPlayer } from './hooks/useBotPlayer';
import { Layout } from './components/Layout';

const App = () => {
  useEngineWorker();
  useOpeningMatcher();
  useCognitiveAggregator();
  useRAG();
  useBotPlayer();

  return <Layout />;
};

const root = createRoot(document.getElementById('app')!);
root.render(<App />);
