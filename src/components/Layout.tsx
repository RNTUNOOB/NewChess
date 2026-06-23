import { useState, useEffect } from 'react';
import { ChessBoard } from './ChessBoard';
import { EvalBar } from './EvalBar';
import { DashboardSidebar } from './DashboardSidebar';
import { AICoachPanel } from './AICoachPanel';
import { Dashboard } from './Dashboard';
import { TrainingRoom } from './TrainingRoom';
import { UserLogin } from './UserLogin';
import { UserProfile } from './UserProfile';
import { GameReplayBar } from './GameReplayBar';
import { useAppStore } from '../store/appStore';
import { loadUser } from '../services/userStorage';

export function Layout() {
  const [view, setView] = useState<'play' | 'dashboard' | 'training'>('play');
  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);
  const [showLogin, setShowLogin] = useState(false);
  const replayMode = useAppStore((s) => s.replayMode);
  const currentUser = useAppStore((s) => s.currentUser);
  const setCurrentUser = useAppStore((s) => s.setCurrentUser);

  useEffect(() => {
    const saved = loadUser();
    if (saved) {
      setCurrentUser(saved);
    } else {
      setShowLogin(true);
    }
  }, [setCurrentUser]);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 1024px)');
    const handler = (e: MediaQueryListEvent | MediaQueryList) => {
      if (e.matches) {
        setLeftOpen(false);
        setRightOpen(false);
      }
    };
    handler(mq);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  if (view === 'dashboard') {
    return <Dashboard onBack={() => setView('play')} />;
  }

  if (view === 'training') {
    return <TrainingRoom onBack={() => setView('play')} />;
  }

  return (
    <div className="h-screen w-screen overflow-hidden bg-slate-900 text-slate-200 flex flex-col">
      {showLogin && <UserLogin onClose={() => setShowLogin(false)} />}

      <header className="flex items-center justify-between px-3 py-3 border-b border-slate-800/60 flex-shrink-0">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setLeftOpen((o) => !o)}
            className="text-xs px-2 py-1.5 rounded-lg border border-slate-600 text-slate-300 hover:bg-slate-700 transition-colors"
            title={leftOpen ? 'Hide sidebar' : 'Show sidebar'}
          >
            {leftOpen ? '◀' : '▶'}
          </button>
          <span className="text-lg font-bold tracking-tight text-white">♚ NewChess</span>
          {!currentUser && (
            <button
              onClick={() => setShowLogin(true)}
              className="text-xs px-2 py-1 rounded-lg border border-slate-600 text-slate-400 hover:bg-slate-700 transition-colors"
            >
              Sign In
            </button>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setView('training')}
            className="text-xs px-3 py-1.5 rounded-lg border border-slate-600 text-slate-300 hover:bg-slate-700 transition-colors"
          >
            🧠 Training
          </button>
          <button
            onClick={() => setView('dashboard')}
            className="text-xs px-3 py-1.5 rounded-lg border border-slate-600 text-slate-300 hover:bg-slate-700 transition-colors"
          >
            📊 History
          </button>
          <div className="w-px h-5 bg-slate-700" />
          <UserProfile />
          <button
            onClick={() => setRightOpen((o) => !o)}
            className="text-xs px-2 py-1.5 rounded-lg border border-slate-600 text-slate-300 hover:bg-slate-700 transition-colors"
            title={rightOpen ? 'Hide coach' : 'Show coach'}
          >
            {rightOpen ? '▶' : '◀'}
          </button>
        </div>
      </header>

      <div className="flex-1 flex gap-2 p-2 min-h-0 overflow-hidden">
        <div
          className="transition-all duration-300 ease-in-out overflow-hidden"
          style={{ width: leftOpen ? 280 : 0, minWidth: leftOpen ? 280 : 0 }}
        >
          <DashboardSidebar collapsed={!leftOpen} />
        </div>

        <div className="flex-1 flex flex-col items-center justify-center gap-2 min-w-0 min-h-0">
          <div className="flex-1 flex items-center justify-center gap-2 min-w-0 min-h-0 w-full">
            <div className="flex items-center justify-center flex-1 min-w-0 min-h-0">
              <ChessBoard />
            </div>
            <EvalBar />
          </div>
          {replayMode && <GameReplayBar />}
        </div>

        <div
          className="transition-all duration-300 ease-in-out overflow-hidden"
          style={{ width: rightOpen ? 340 : 0, minWidth: rightOpen ? 340 : 0 }}
        >
          <AICoachPanel collapsed={!rightOpen} />
        </div>
      </div>
    </div>
  );
}
