import { useState, type FormEvent, type ReactNode } from 'react';
import { Apple, ArrowRight, Database, Download, GraduationCap, HardHat, Lock, Monitor, RotateCcw, ShieldCheck, Smartphone } from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { backend, isSupabaseConfigured } from '../lib/api';
import { APP_NAME, DEMO_ACCOUNTS, ROLE_DESCRIPTION, ROLE_LABEL, UNIVERSITY } from '../lib/constants';
import type { Role } from '../lib/types';
import { cn, errorMessage } from '../lib/utils';
import { Button, Field, inputCls } from '../components/ui';
import { Logo } from '../components/Logo';
import { IS_DESKTOP_APP } from '../lib/device';

const REPO = 'https://github.com/devilzakastreetz/KaizenPoint';
const DOWNLOADS = [
  { icon: <Monitor className="h-5 w-5" />, title: 'Компьютер (Windows)', note: 'Админ-панель', href: `${REPO}/releases/latest/download/KaizenPoint-Admin-Setup.exe` },
  { icon: <Smartphone className="h-5 w-5" />, title: 'Android', note: 'APK', href: `${REPO}/releases/latest/download/KaizenPoint.apk` },
  { icon: <Apple className="h-5 w-5" />, title: 'iPhone', note: 'Safari → «На экран Домой»', href: 'https://devilzakastreetz.github.io/KaizenPoint/' },
];

const ROLE_ICON: Record<Role, ReactNode> = {
  user: <GraduationCap className="h-6 w-6" />,
  staff: <HardHat className="h-6 w-6" />,
  admin: <ShieldCheck className="h-6 w-6" />,
};

export function Login() {
  const { signIn, signUp, demoLogin, authError } = useAuth();
  const toast = useToast();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [position, setPosition] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState(authError ?? '');
  const showDownloads = !IS_DESKTOP_APP && !Capacitor.isNativePlatform();

  async function run(key: string, fn: () => Promise<void>) {
    setBusy(key);
    setError('');
    try {
      await fn();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(null);
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    void run('form', () => (mode === 'login' ? signIn(email, password) : signUp(email, password, name, position)));
  }

  return (
    <div className="min-h-dvh bg-ice lg:grid lg:grid-cols-[1.05fr_1fr]">
      {/* Левая панель — презентационная (на ПК) */}
      <div className="relative hidden overflow-hidden bg-gradient-to-br from-sky-500 to-sky-400 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="flex items-center gap-3">
          <Logo size={48} />
          <div>
            <p className="text-xl font-bold">{APP_NAME}</p>
            <p className="text-sm text-white/80">{UNIVERSITY}</p>
          </div>
        </div>
        <div>
          <p className="text-[44px] font-bold leading-[1.1] tracking-tight">
            {IS_DESKTOP_APP ? <>Админ-панель<br />KaizenPoint</> : <>Маленькие улучшения —<br />большой университет.</>}
          </p>
          <p className="mt-5 max-w-md text-lg text-white/85">
            Цифровая система непрерывных улучшений Kaizen: проблемы и идеи студентов и преподавателей решаются прозрачно, в срок и с обратной связью.
          </p>
        </div>
        <div className="grid grid-cols-3 gap-3 text-sm">
          {['Plan · подача', 'Do · исполнение', 'Check · оценка'].map((s) => (
            <div key={s} className="rounded-2xl bg-white/15 p-4 backdrop-blur">{s}</div>
          ))}
        </div>
        <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-pink-400/30 blur-3xl" />
      </div>

      {/* Правая панель — вход */}
      <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-6 py-10">
        <div className="mb-8 flex items-center gap-3 lg:hidden">
          <Logo size={48} />
          <div>
            <p className="text-2xl font-bold text-ink">{APP_NAME}</p>
            <p className="text-sm text-slate-500">{UNIVERSITY}</p>
          </div>
        </div>

        {IS_DESKTOP_APP ? (
          <>
            <span className="mb-3 inline-flex w-fit items-center gap-1.5 rounded-full bg-pink-50 px-3 py-1 text-xs font-semibold text-pink-600">
              <Lock className="h-3.5 w-3.5" /> Приватная админ-панель
            </span>
            <h1 className="text-[28px] font-bold tracking-tight text-ink">Вход администратора</h1>
            <p className="mt-1 text-slate-500">Приложение для компьютера открывается только администратору и только на привязанном устройстве.</p>
          </>
        ) : isSupabaseConfigured ? (
          <>
            <h1 className="text-[28px] font-bold tracking-tight text-ink">Вход</h1>
            <p className="mt-1 text-slate-500">Используйте email и пароль, выданные администратором</p>
          </>
        ) : (
          <>
            <h1 className="text-[28px] font-bold tracking-tight text-ink">Быстрый вход</h1>
            <p className="mt-1 text-slate-500">Демо-доступ в 1 клик для защиты проекта</p>
          </>
        )}

        {!isSupabaseConfigured && (
        <>
        <div className="mt-6 space-y-3">
          {DEMO_ACCOUNTS.map((a) => (
            <button
              key={a.role}
              onClick={() => void run(a.role, () => demoLogin(a.role))}
              disabled={!!busy}
              className={cn(
                'group flex w-full items-center gap-4 rounded-3xl bg-white p-4 text-left ring-1 ring-slate-200/70 transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-sky-100 disabled:opacity-60',
              )}
            >
              <span
                className={cn(
                  'flex h-14 w-14 shrink-0 items-center justify-center rounded-full',
                  a.role === 'user' && 'bg-sky-50 text-sky-600',
                  a.role === 'staff' && 'bg-amber-50 text-amber-600',
                  a.role === 'admin' && 'bg-pink-50 text-pink-600',
                )}
              >
                {ROLE_ICON[a.role]}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-ink">{ROLE_LABEL[a.role]}</span>
                <span className="block text-sm text-slate-500">{ROLE_DESCRIPTION[a.role]}</span>
                <span className="block truncate text-xs text-slate-400">{a.name} · {a.hint}</span>
              </span>
              {busy === a.role ? (
                <span className="h-5 w-5 animate-spin rounded-full border-2 border-sky-500 border-t-transparent" />
              ) : (
                <ArrowRight className="h-5 w-5 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-sky-500" />
              )}
            </button>
          ))}
        </div>

        <div className="my-7 flex items-center gap-3 text-xs uppercase tracking-wider text-slate-400">
          <span className="h-px flex-1 bg-slate-200" /> или по email <span className="h-px flex-1 bg-slate-200" />
        </div>
        </>
        )}

        <form onSubmit={submit} className={cn('space-y-3', isSupabaseConfigured && 'mt-7')}>
          {mode === 'register' && (
            <>
              <Field label="ФИО" required>
                <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} required placeholder="Иванов Иван" />
              </Field>
              <Field label="Курс / должность">
                <input className={inputCls} value={position} onChange={(e) => setPosition(e.target.value)} placeholder="Студент 2 курса, ФИТ" />
              </Field>
            </>
          )}
          <Field label="Email" required>
            <input className={inputCls} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="name@kaznu.kz" />
          </Field>
          <Field label="Пароль" required>
            <input className={inputCls} type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} />
          </Field>
          {error && <p className="rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
          <Button type="submit" className="w-full" size="lg" loading={busy === 'form'}>
            {mode === 'login' ? 'Войти' : 'Зарегистрироваться'}
          </Button>
          {!IS_DESKTOP_APP && (
            <button type="button" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }} className="w-full text-center text-sm font-medium text-sky-600">
              {mode === 'login' ? 'Нет аккаунта? Регистрация' : 'Уже есть аккаунт? Войти'}
            </button>
          )}
        </form>

        {showDownloads && (
          <div className="mt-8">
            <p className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
              <Download className="h-3.5 w-3.5" /> Скачать приложение
            </p>
            <div className="grid grid-cols-3 gap-2">
              {DOWNLOADS.map((d) => (
                <a
                  key={d.title}
                  href={d.href}
                  target="_blank"
                  rel="noreferrer"
                  className="flex flex-col items-center gap-1.5 rounded-2xl bg-white p-3 text-center ring-1 ring-slate-200/70 transition hover:-translate-y-0.5 hover:shadow-md hover:shadow-sky-100"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-sky-50 text-sky-600">{d.icon}</span>
                  <span className="text-xs font-semibold text-ink">{d.title}</span>
                  <span className="text-[11px] leading-tight text-slate-400">{d.note}</span>
                </a>
              ))}
            </div>
          </div>
        )}

        <div className={cn('mt-8 flex items-start gap-2 rounded-2xl px-4 py-3 text-xs', isSupabaseConfigured ? 'bg-emerald-50 text-emerald-700' : 'bg-pink-50 text-pink-700')}>
          <Database className="mt-0.5 h-4 w-4 shrink-0" />
          <span className="flex-1">
            {isSupabaseConfigured
              ? 'Подключено к Supabase: Auth, Realtime, Storage.'
              : 'Демо-режим: данные хранятся в браузере и синхронизируются между вкладками. Чтобы подключить Supabase, заполните .env (см. README).'}
          </span>
          {backend.resetDemo && (
            <button
              type="button"
              title="Сбросить демо-данные"
              onClick={() => { backend.resetDemo?.(); toast('Демо-данные восстановлены'); }}
              className="inline-flex items-center gap-1 font-semibold underline-offset-2 hover:underline"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Сброс
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
