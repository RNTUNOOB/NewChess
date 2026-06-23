export interface UserProfile {
  id: string;
  username: string;
  rating: number;
  createdAt: string;
  gamesPlayed: number;
  puzzlesSolved: number;
}

const USER_KEY = 'chess_trainer_user';

export function loadUser(): UserProfile | null {
  try {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as UserProfile;
  } catch {
    return null;
  }
}

export function saveUser(user: UserProfile): void {
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearUser(): void {
  localStorage.removeItem(USER_KEY);
}

export function createUser(username: string): UserProfile {
  const user: UserProfile = {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 8),
    username,
    rating: 1200,
    createdAt: new Date().toISOString(),
    gamesPlayed: 0,
    puzzlesSolved: 0,
  };
  saveUser(user);
  return user;
}

export function updateUserStats(user: UserProfile, delta: Partial<Pick<UserProfile, 'gamesPlayed' | 'puzzlesSolved' | 'rating'>>): UserProfile {
  const updated = { ...user, ...delta };
  saveUser(updated);
  return updated;
}
