import { useState } from 'react';
import { useAppStore } from '../store/appStore';
import { clearUser, loadUser } from '../services/userStorage';
import { getStats } from '../services/gameStorage';
import { getBlunderStats } from '../services/blunderStorage';

export function UserProfile() {
  const [open, setOpen] = useState(false);
  const currentUser = useAppStore((s) => s.currentUser);
  const setCurrentUser = useAppStore((s) => s.setCurrentUser);

  if (!currentUser) return null;

  const stats = getStats();
  const blunderStats = getBlunderStats();

  const handleLogout = () => {
    clearUser();
    setCurrentUser(null);
    setOpen(false);
  };

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="text-xs px-3 py-1.5 rounded-lg border border-slate-600 text-slate-300 hover:bg-slate-700 transition-colors flex items-center gap-1.5"
      >
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
        {currentUser.username}
        <span className="text-slate-500 ml-0.5">▾</span>
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-full mt-2 z-50 bg-slate-800 border border-slate-700/60 rounded-2xl p-4 w-64 shadow-2xl">
            <div className="flex items-center gap-3 mb-3 pb-3 border-b border-slate-700/60">
              <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-sm font-bold text-white">
                {currentUser.username[0].toUpperCase()}
              </div>
              <div>
                <div className="text-sm font-semibold text-white">{currentUser.username}</div>
                <div className="text-[10px] text-slate-400">Rating: {currentUser.rating}</div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 mb-3">
              <div className="text-center bg-slate-900/50 rounded-xl p-2">
                <div className="text-sm font-bold text-white">{stats.total}</div>
                <div className="text-[9px] text-slate-500 uppercase">Games</div>
              </div>
              <div className="text-center bg-slate-900/50 rounded-xl p-2">
                <div className="text-sm font-bold text-white">{stats.wins}</div>
                <div className="text-[9px] text-slate-500 uppercase">Wins</div>
              </div>
              <div className="text-center bg-slate-900/50 rounded-xl p-2">
                <div className="text-sm font-bold text-white">{blunderStats.total}</div>
                <div className="text-[9px] text-slate-500 uppercase">Blunders</div>
              </div>
            </div>

            <button
              onClick={handleLogout}
              className="w-full text-xs px-3 py-1.5 rounded-lg border border-slate-600 text-slate-400 hover:bg-slate-700 transition-colors"
            >
              Sign Out
            </button>
          </div>
        </>
      )}
    </div>
  );
}
