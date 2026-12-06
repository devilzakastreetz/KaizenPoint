import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { backend } from '../lib/api';
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from '../lib/constants';
import { IS_DESKTOP_APP } from '../lib/device';
import type { Profile, Role } from '../lib/types';

interface AuthValue {
  profile: Profile | null;
  loading: boolean;
  /** Почему сессия была завершена при входе (чужое устройство и т. п.) */
  authError: string | null;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, fullName: string, position: string) => Promise<void>;
  demoLogin: (role: Role) => Promise<void>;
  signOut: () => Promise<void>;
  setProfile: (p: Profile) => void;
}

const AuthCtx = createContext<AuthValue | null>(null);

export const DEVICE_DENIED =
  'Админ-панель привязана к другому устройству. Войти как администратор можно только с него — ' +
  'или отвяжите устройство в админ-панели на привязанном компьютере/смартфоне.';
export const DESKTOP_ADMIN_ONLY =
  'Приложение для компьютера — это админ-панель KaizenPoint. Пользователи и персонал работают в мобильном приложении.';

/**
 * Проверка доступа после входа:
 * — приложение для компьютера открывается только администратору;
 * — администратор работает только с одного привязанного устройства.
 */
async function admit(p: Profile): Promise<Profile> {
  if (IS_DESKTOP_APP && p.role !== 'admin') {
    await backend.signOut();
    throw new Error(DESKTOP_ADMIN_ONLY);
  }
  if (p.role === 'admin' && backend.claimAdminDevice) {
    const res = await backend.claimAdminDevice();
    if (res === 'denied') {
      await backend.signOut();
      throw new Error(DEVICE_DENIED);
    }
  }
  return p;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    backend
      .getCurrentProfile()
      .then(async (p) => (p ? admit(p) : null))
      .then(setProfile)
      .catch((e: unknown) => setAuthError(e instanceof Error ? e.message : String(e)))
      .finally(() => setLoading(false));
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    setAuthError(null);
    setProfile(await admit(await backend.signIn(email, password)));
  }, []);

  const signUp = useCallback(async (email: string, password: string, fullName: string, position: string) => {
    setAuthError(null);
    setProfile(await admit(await backend.signUp(email, password, fullName, position)));
  }, []);

  const demoLogin = useCallback(async (role: Role) => {
    const acc = DEMO_ACCOUNTS.find((a) => a.role === role)!;
    setAuthError(null);
    setProfile(await admit(await backend.signIn(acc.email, DEMO_PASSWORD)));
  }, []);

  const signOut = useCallback(async () => {
    await backend.signOut();
    setProfile(null);
  }, []);

  return (
    <AuthCtx.Provider value={{ profile, loading, authError, signIn, signUp, demoLogin, signOut, setProfile }}>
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
