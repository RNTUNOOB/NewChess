import { useState } from 'react';
import { createUser, loadUser } from '../services/userStorage';
import { useAppStore } from '../store/appStore';

interface UserLoginProps {
  onClose: () => void;
}

export function UserLogin({ onClose }: UserLoginProps) {
  const [username, setUsername] = useState('');
  const [error, setError] = useState('');
  const setCurrentUser = useAppStore((s) => s.setCurrentUser);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const name = username.trim();
    if (name.length < 2) {
      setError('Username must be at least 2 characters');
      return;
    }
    if (name.length > 20) {
      setError('Username must be 20 characters or less');
      return;
    }
    const user = createUser(name);
    setCurrentUser(user);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="bg-slate-800 border border-slate-700/60 rounded-2xl p-6 w-80 shadow-2xl">
        <h2 className="text-lg font-bold text-white mb-2">Welcome to NewChess</h2>
        <p className="text-xs text-slate-400 mb-5">Create your profile to track progress</p>
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <input
            type="text"
            value={username}
            onChange={(e) => { setUsername(e.target.value); setError(''); }}
            placeholder="Enter username"
            maxLength={20}
            autoFocus
            className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors"
          />
          {error && <p className="text-xs text-rose-400">{error}</p>}
          <div className="flex gap-2">
            <button
              type="submit"
              className="flex-1 text-sm px-3 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-500 transition-colors font-medium"
            >
              Get Started
            </button>
            <button
              type="button"
              onClick={onClose}
              className="text-sm px-3 py-2 rounded-lg border border-slate-600 text-slate-400 hover:bg-slate-700 transition-colors"
            >
              Skip
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
