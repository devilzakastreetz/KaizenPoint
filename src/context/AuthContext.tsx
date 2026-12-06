import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { backend } from '../lib/api';
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from '../lib/constants';
import type { Profile, Role } from '../lib/types';

interface AuthValue {
  profile: Profile | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, fullName: string, position: string) => Promise<void>;
  demoLogin: (role: Role) => Promise<void>;
  signOut: () => Promise<void>;
  setProfile: (p: Profile) => void;
}

const AuthCtx = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    backend
      .getCurrentProfile()
      .then(setProfile)
      .finally(() => setLoading(false));
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    setProfile(await backend.signIn(email, password));
  }, []);

  const signUp = useCallback(async (email: string, password: string, fullName: string, position: string) => {
    setProfile(await backend.signUp(email, password, fullName, position));
  }, []);

  const demoLogin = useCallback(async (role: Role) => {
    const acc = DEMO_ACCOUNTS.find((a) => a.role === role)!;
    setProfile(await backend.signIn(acc.email, DEMO_PASSWORD));
  }, []);

  const signOut = useCallback(async () => {
    await backend.signOut();
    setProfile(null);
  }, []);

  return (
    <AuthCtx.Provider value={{ profile, loading, signIn, signUp, demoLogin, signOut, setProfile }}>
      {children}
    </AuthCtx.Provider>
  );
}

export function useAuth() {
  const v = useContext(AuthCtx);
  if (!v) throw new Error('useAuth вне AuthProvider');
  return v;
}

/** Профиль гарантированно есть (используется внутри авторизованной зоны) */
export function useMe(): Profile {
  const { profile } = useAuth();
  if (!profile) throw new Error('Нет авторизации');
  return profile;
}
