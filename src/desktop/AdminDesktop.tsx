import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  BarChart3,
  Bell,
  ClipboardList,
  History,
  LayoutDashboard,
  Lightbulb,
  LogOut,
  MessageSquareHeart,
  Smartphone,
  Timer,
  Users,
  X,
} from 'lucide-react';
import { useAuth, useMe } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { backend } from '../lib/api';
import { APP_NAME, UNIVERSITY } from '../lib/constants';
import { cn, timeAgo } from '../lib/utils';
import { Avatar } from '../components/ui';
import { Logo } from '../components/Logo';
import { TicketDetail } from '../components/TicketDetail';
import {
  AnalyticsModule,
  AuditModule,
  ControlModule,
  DashboardModule,
  FeedbackModule,
  KaizenModule,
  ProblemsModule,
  StaffModule,
} from './modules';
import { isOverdue, isStaffActive } from '../lib/workflow';

type ModuleId = 'dashboard' | 'problems' | 'kaizen' | 'staff' | 'control' | 'feedback' | 'analytics' | 'audit';

export function AdminDesktop({ onMobile }: { onMobile: () => void }) {
  const me = useMe();
  const { signOut } = useAuth();
  const data = useData();
  const [mod, setMod] = useState<ModuleId>('dashboard');
  const [bell, setBell] = useState(false);
  const bellRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (bellRef.current && !bellRef.current.contains(e.target as Node)) setBell(false);
    };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  const counts: Partial<Record<ModuleId, number>> = {
    problems: data.tickets.filter((t) => t.type === 'problem' && t.status === 'Новая').length,
    kaizen: data.tickets.filter((t) => t.type === 'kaizen' && (t.status === 'Новая' || t.status === 'На рассмотрении')).length,
    control: data.tickets.filter((t) => isStaffActive(t) && isOverdue(t)).length,
  };

  const nav: { id: ModuleId; label: string; icon: ReactNode }[] = [
    { id: 'dashboard', label: 'Главная панель', icon: <LayoutDashboard /> },
    { id: 'problems', label: 'Управление заявками', icon: <ClipboardList /> },
    { id: 'kaizen', label: 'Kaizen-предложения', icon: <Lightbulb /> },
    { id: 'staff', label: 'Управление персоналом', icon: <Users /> },
    { id: 'control', label: 'Контроль исполнения', icon: <Timer /> },
    { id: 'feedback', label: 'Обратная связь', icon: <MessageSquareHeart /> },
    { id: 'analytics', label: 'Аналитика', icon: <BarChart3 /> },
    { id: 'audit', label: 'История операций', icon: <History /> },
  ];

  let page: ReactNode;
  switch (mod) {
    case 'dashboard': page = <DashboardModule go={(m) => setMod(m as ModuleId)} />; break;
    case 'problems': page = <ProblemsModule />; break;
    case 'kaizen': page = <KaizenModule />; break;
    case 'staff': page = <StaffModule />; break;
    case 'control': page = <ControlModule />; break;
    case 'feedback': page = <FeedbackModule />; break;
    case 'analytics': page = <AnalyticsModule />; break;
    case 'audit': page = <AuditModule />; break;
  }

  const open = data.openTicketId ? data.ticketById.get(data.openTicketId) : null;

  return (
    <div className="flex min-h-dvh bg-ice">
      {/* ------------------------------ Сайдбар ------------------------------ */}
      <aside className="sticky top-0 flex h-dvh w-[272px] shrink-0 flex-col border-r border-slate-200/70 bg-white px-4 py-5">
        <div className="flex items-center gap-3 px-2">
          <Logo size={40} />
          <div>
            <p className="font-bold leading-tight text-ink">{APP_NAME}</p>
            <p className="text-xs text-slate-400">{UNIVERSITY}</p>
          </div>
        </div>
        <nav className="mt-8 flex-1 space-y-1 overflow-y-auto">
          {nav.map((n, i) => (
            <button
              key={n.id}
              onClick={() => { setMod(n.id); data.openTicket(null); }}
              className={cn(
                'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition [&_svg]:h-[18px] [&_svg]:w-[18px]',
                mod === n.id ? 'bg-sky-50 text-sky-700' : 'text-slate-600 hover:bg-slate-50 hover:text-ink',
              )}
            >
              <span className={cn(mod === n.id ? 'text-sky-500' : 'text-slate-400')}>{n.icon}</span>
              <span className="flex-1">{i + 1}. {n.label}</span>
              {!!counts[n.id] && (
                <span className={cn('rounded-full px-2 py-0.5 text-xs font-semibold', n.id === 'control' ? 'bg-rose-100 text-rose-600' : 'bg-pink-100 text-pink-600')}>
                  {counts[n.id]}
                </span>
              )}
            </button>
          ))}
        </nav>
        <div className="space-y-2 border-t border-slate-100 pt-4">
          <button onClick={onMobile} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50">
            <Smartphone className="h-[18px] w-[18px] text-slate-400" /> Мобильный режим
          </button>
          <div className="flex items-center gap-3 rounded-xl bg-ice p-3">
            <Avatar profile={me} size={36} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-ink">{me.full_name}</p>
              <p className="truncate text-xs text-slate-400">{me.position ?? 'Администратор'}</p>
            </div>
            <button onClick={() => void signOut()} title="Выйти" className="rounded-lg p-1.5 text-slate-400 hover:bg-white hover:text-rose-500">
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* ------------------------------ Контент ------------------------------ */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-200/70 bg-white/80 px-8 backdrop-blur">
          <p className="text-sm text-slate-500">
            Компьютерная программа администратора · <span className="font-medium text-ink">{nav.find((n) => n.id === mod)?.label}</span>
          </p>
          <div className="flex items-center gap-3">
            <span className={cn('inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium', data.online ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700')}>
              <span className={cn('h-2 w-2 rounded-full', data.online ? 'animate-pulse bg-emerald-500' : 'bg-amber-500')} />
              {backend.mode === 'supabase' ? (data.online ? 'Supabase Realtime · онлайн' : 'Подключение…') : 'Демо-режим · синхронизация вкладок'}
            </span>
            <div className="relative" ref={bellRef}>
              <button onClick={() => setBell((b) => !b)} className="relative rounded-full p-2 text-slate-500 hover:bg-slate-100" aria-label="Уведомления">
                <Bell className="h-5 w-5" />
                {data.unread > 0 && (
                  <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-pink-500 px-1 text-[10px] font-bold text-white">{data.unread}</span>
                )}
              </button>
              {bell && (
                <div className="absolute right-0 top-12 w-96 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">
                  <div className="flex items-center justify-between px-3 py-2">
                    <p className="font-semibold text-ink">Уведомления</p>
                    {data.unread > 0 && (
                      <button className="text-xs font-medium text-sky-600" onClick={() => void data.markRead(data.notifications.filter((n) => !n.is_read).map((n) => n.id))}>
                        Прочитать все
                      </button>
                    )}
                  </div>
                  <ul className="max-h-96 overflow-y-auto">
                    {data.notifications.slice(0, 30).map((n) => (
                      <li key={n.id}>
                        <button
                          onClick={() => {
                            if (!n.is_read) void data.markRead([n.id]);
                            if (n.ticket_id) data.openTicket(n.ticket_id);
                            setBell(false);
                          }}
                          className={cn('flex w-full gap-2 rounded-xl px-3 py-2.5 text-left hover:bg-slate-50', !n.is_read && 'bg-sky-50/60')}
                        >
                          <span className={cn('mt-1.5 h-2 w-2 shrink-0 rounded-full', n.is_read ? 'bg-slate-200' : 'bg-pink-500')} />
                          <span className="min-w-0">
                            <span className="block text-sm font-medium text-ink">{n.title}</span>
                            <span className="block truncate text-xs text-slate-500">{n.body}</span>
                            <span className="text-[11px] text-slate-400">{timeAgo(n.created_at)}</span>
                          </span>
                        </button>
                      </li>
                    ))}
                    {!data.notifications.length && <li className="px-3 py-6 text-center text-sm text-slate-400">Нет уведомлений</li>}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </header>
        <main className="min-w-0 flex-1 p-8">{page}</main>
      </div>

      {/* --------------------------- Карточка заявки --------------------------- */}
      {open && (
        <>
          <div className="fixed inset-0 z-30 bg-ink/20" onClick={() => data.openTicket(null)} />
          <aside className="drawer-in fixed right-0 top-0 z-40 h-dvh w-full max-w-[560px] overflow-y-auto border-l border-slate-200 bg-white px-8 pt-6 shadow-2xl">
            <button onClick={() => data.openTicket(null)} className="absolute right-5 top-5 rounded-full p-2 text-slate-500 hover:bg-slate-100" aria-label="Закрыть">
              <X className="h-5 w-5" />
            </button>
            <TicketDetail ticket={open} />
          </aside>
        </>
      )}
    </div>
  );
}
