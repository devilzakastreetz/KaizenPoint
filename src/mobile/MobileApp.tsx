import { createContext, useContext, useState, type ReactNode } from 'react';
import {
  Bell,
  CircleHelp,
  ClipboardCheck,
  Eye,
  EyeOff,
  Home,
  Inbox,
  ListChecks,
  LogOut,
  Menu,
  Monitor,
  Plus,
  RefreshCw,
  User,
  UserRound,
  Wrench,
  ChevronRight,
  Layers,
} from 'lucide-react';
import { useAuth, useMe } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { APP_NAME, ROLE_DESCRIPTION, UNIVERSITY } from '../lib/constants';
import { backend } from '../lib/api';
import { cn, firstName } from '../lib/utils';
import { TicketSheet } from '../components/TicketDetail';
import { Modal } from '../components/ui';
import { UserHome } from './UserHome';
import { NewTicket } from './NewTicket';
import { MyTickets } from './MyTickets';
import { NotificationsPage } from './NotificationsPage';
import { ProfilePage } from './ProfilePage';
import { StaffTasks } from './StaffTasks';
import { AdminInbox, AdminReview, AdminAll } from './AdminMobile';
import { KaizenInfo } from '../components/KaizenInfo';

export type TabId = 'home' | 'mine' | 'new' | 'notifications' | 'profile' | 'tasks' | 'inbox' | 'review' | 'all';

interface MobileCtxValue {
  hidden: boolean;
  setTab: (t: TabId) => void;
  newType: 'problem' | 'kaizen';
  startNew: (type: 'problem' | 'kaizen') => void;
}
const MobileCtx = createContext<MobileCtxValue>({ hidden: false, setTab: () => {}, newType: 'problem', startNew: () => {} });
export const useMobile = () => useContext(MobileCtx);

interface Tab {
  id: TabId;
  label: string;
  icon: ReactNode;
}

export function MobileApp({ onDesktop }: { onDesktop?: () => void }) {
  const me = useMe();
  const { signOut } = useAuth();
  const data = useData();
  const [hidden, setHidden] = useState(false);
  const [menu, setMenu] = useState(false);
  const [help, setHelp] = useState(false);
  const [newType, setNewType] = useState<'problem' | 'kaizen'>('problem');

  const tabs: Tab[] =
    me.role === 'user'
      ? [
          { id: 'home', label: 'Главная', icon: <Home /> },
          { id: 'mine', label: 'Мои', icon: <ListChecks /> },
          { id: 'new', label: 'Подать', icon: <Plus /> },
          { id: 'notifications', label: 'Уведомления', icon: <Bell /> },
        ]
      : me.role === 'staff'
        ? [
            { id: 'tasks', label: 'Задачи', icon: <Wrench /> },
            { id: 'notifications', label: 'Уведомления', icon: <Bell /> },
            { id: 'profile', label: 'Профиль', icon: <User /> },
          ]
        : [
            { id: 'inbox', label: 'Входящие', icon: <Inbox /> },
            { id: 'review', label: 'Проверка', icon: <ClipboardCheck /> },
            { id: 'all', label: 'Все', icon: <Layers /> },
            { id: 'notifications', label: 'Уведомления', icon: <Bell /> },
          ];
  const [tab, setTab] = useState<TabId>(tabs[0].id);

  const startNew = (type: 'problem' | 'kaizen') => {
    setNewType(type);
    setTab('new');
  };

  let page: ReactNode;
  switch (tab) {
    case 'home': page = <UserHome />; break;
    case 'mine': page = <MyTickets />; break;
    case 'new': page = <NewTicket key={newType} initialType={newType} onDone={() => setTab('mine')} />; break;
    case 'notifications': page = <NotificationsPage />; break;
    case 'profile': page = <ProfilePage />; break;
    case 'tasks': page = <StaffTasks />; break;
    case 'inbox': page = <AdminInbox />; break;
    case 'review': page = <AdminReview />; break;
    case 'all': page = <AdminAll />; break;
  }

  return (
    <MobileCtx.Provider value={{ hidden, setTab, newType, startNew }}>
      <div className="min-h-dvh bg-slate-200/60 sm:py-6">
        <div className="relative mx-auto min-h-dvh max-w-[480px] overflow-hidden bg-white sm:min-h-[calc(100dvh-3rem)] sm:rounded-[36px] sm:shadow-2xl sm:shadow-slate-300">
          {/* ---------- Шапка (по мотивам референса) ---------- */}
          <header className="bg-gradient-to-br from-sky-500 via-sky-500 to-sky-400 px-6 pb-6 pt-[calc(env(safe-area-inset-top)+1.25rem)] text-white">
            <div className="flex items-center justify-between">
              <button onClick={() => setTab(me.role === 'user' ? 'home' : 'profile')} className="relative" aria-label="Профиль">
                <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white/20 ring-1 ring-white/30">
                  <UserRound className="h-7 w-7" strokeWidth={1.75} />
                </span>
                {data.unread > 0 && <span className="absolute right-0 top-0 h-3.5 w-3.5 rounded-full bg-pink-400 ring-2 ring-sky-500" />}
              </button>
              <div className="flex items-center gap-1">
                <IconBtn label={hidden ? 'Показать данные' : 'Скрыть данные'} onClick={() => setHidden((h) => !h)}>
                  {hidden ? <EyeOff /> : <Eye />}
                </IconBtn>
                <IconBtn label="Что такое Kaizen" onClick={() => setHelp(true)}><CircleHelp /></IconBtn>
                <IconBtn label="Меню" onClick={() => setMenu(true)}><Menu /></IconBtn>
              </div>
            </div>
            <button onClick={() => setTab('profile')} className="mt-5 flex w-full items-center justify-between text-left">
              <span>
                <span className="block text-xl font-semibold">Сәлем, {firstName(me.full_name)}!</span>
                <span className="mt-0.5 block text-sm text-white/85">{ROLE_DESCRIPTION[me.role]} · {UNIVERSITY}</span>
              </span>
              <ChevronRight className="h-6 w-6 text-white/80" />
            </button>
          </header>

          <main className="px-5 pb-32 pt-5">{page}</main>

          {/* ---------- Плавающая нижняя навигация ---------- */}
          <nav className="fixed inset-x-0 bottom-0 z-30 mx-auto flex max-w-[480px] justify-center px-6 pb-[calc(env(safe-area-inset-bottom)+0.9rem)]">
            <div className="flex items-center gap-1 rounded-full bg-white/95 p-1.5 shadow-[0_8px_30px_rgba(15,23,42,0.14)] ring-1 ring-slate-100 backdrop-blur">
              {tabs.map((t) => {
                const active = tab === t.id;
                return (
                  <button
                    key={t.id}
                    onClick={() => {
                      if (t.id === 'new') setNewType('problem');
                      setTab(t.id);
                    }}
                    aria-label={t.label}
                    className={cn(
                      'relative flex h-14 w-16 flex-col items-center justify-center rounded-full transition [&_svg]:h-6 [&_svg]:w-6',
                      active ? 'bg-pink-100 text-pink-600' : 'text-slate-500 hover:text-ink',
                    )}
                  >
                    {t.icon}
                    <span className="mt-0.5 text-[10px] font-medium">{t.label}</span>
                    {t.id === 'notifications' && data.unread > 0 && (
                      <span className="absolute right-2.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-pink-500 px-1 text-[10px] font-bold text-white">
                        {data.unread}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </nav>

          <TicketSheet />

          <Modal open={menu} onClose={() => setMenu(false)} title="Меню">
            <div className="space-y-2">
              <MenuItem icon={<User />} label="Мой профиль" onClick={() => { setTab('profile'); setMenu(false); }} />
              {onDesktop && (
                <MenuItem icon={<Monitor />} label="Открыть компьютерную программу" onClick={() => { setMenu(false); onDesktop(); }} />
              )}
              <MenuItem icon={<RefreshCw />} label="Обновить данные" onClick={() => { void data.refresh(); setMenu(false); }} />
              <MenuItem icon={<CircleHelp />} label="О системе Kaizen" onClick={() => { setHelp(true); setMenu(false); }} />
              <MenuItem icon={<LogOut />} label="Выйти" danger onClick={() => void signOut()} />
              <p className="pt-2 text-center text-xs text-slate-400">
                {APP_NAME} · {backend.mode === 'supabase' ? (data.online ? 'Realtime подключён' : 'Подключение…') : 'Демо-режим'}
              </p>
            </div>
          </Modal>
          <Modal open={help} onClose={() => setHelp(false)} title="Что такое Kaizen?">
            <KaizenInfo />
          </Modal>
        </div>
      </div>
    </MobileCtx.Provider>
  );
}

function IconBtn({ children, label, onClick }: { children: ReactNode; label: string; onClick: () => void }) {
  return (
    <button onClick={onClick} aria-label={label} title={label} className="rounded-full p-2.5 transition hover:bg-white/15 [&_svg]:h-7 [&_svg]:w-7">
      {children}
    </button>
  );
}

function MenuItem({ icon, label, onClick, danger }: { icon: ReactNode; label: string; onClick: () => void; danger?: boolean }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'flex w-full items-center gap-3 rounded-2xl bg-ice px-4 py-3.5 text-left font-medium transition hover:bg-slate-100 [&_svg]:h-5 [&_svg]:w-5',
        danger ? 'text-rose-600' : 'text-ink',
      )}
    >
      {icon}
      {label}
    </button>
  );
}
