import { useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { AuthProvider, useAuth } from './context/AuthContext';
import { DataProvider, useData } from './context/DataContext';
import { ToastProvider } from './context/ToastContext';
import { Login } from './pages/Login';
import { MobileApp } from './mobile/MobileApp';
import { AdminDesktop } from './desktop/AdminDesktop';
import { Logo } from './components/Logo';
import { Spinner } from './components/ui';
import { IS_DESKTOP_APP } from './lib/device';

const VIEW_KEY = 'kaizenpoint-view';

function initialView(): 'desktop' | 'mobile' {
  if (Capacitor.isNativePlatform()) return 'mobile';
  const saved = localStorage.getItem(VIEW_KEY);
  if (saved === 'desktop' || saved === 'mobile') return saved;
  return window.innerWidth >= 1024 ? 'desktop' : 'mobile';
}

function Splash() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-5 bg-white">
      <Logo size={64} />
      <Spinner />
    </div>
  );
}

function Workspace() {
  const { profile } = useAuth();
  const { loading } = useData();
  const [view, setView] = useState(initialView);
  const switchTo = (v: 'desktop' | 'mobile') => {
    localStorage.setItem(VIEW_KEY, v);
    setView(v);
  };

  if (loading) return <Splash />;
  // Приложение для компьютера — только админ-панель
  if (IS_DESKTOP_APP) return <AdminDesktop />;
  if (profile?.role === 'admin' && view === 'desktop') return <AdminDesktop onMobile={() => switchTo('mobile')} />;
  return <MobileApp onDesktop={profile?.role === 'admin' && !Capacitor.isNativePlatform() ? () => switchTo('desktop') : undefined} />;
}

function Gate() {
  const { profile, loading } = useAuth();
  if (loading) return <Splash />;
  if (!profile) return <Login />;
  return (
    <DataProvider key={profile.id}>
      <Workspace />
    </DataProvider>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <Gate />
      </AuthProvider>
    </ToastProvider>
  );
}
