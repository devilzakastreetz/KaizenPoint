import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { backend } from '../lib/api';
import type { NewTicketInput, Profile, Snapshot, Status, Ticket, TicketPatch } from '../lib/types';
import { errorMessage } from '../lib/utils';
import { useMe } from './AuthContext';
import { useToast } from './ToastContext';

const EMPTY: Snapshot = { profiles: [], tickets: [], history: [], notifications: [], feedback: [] };

interface DataValue extends Snapshot {
  loading: boolean;
  online: boolean;
  lastSync: Date | null;
  profileById: Map<string, Profile>;
  ticketById: Map<string, Ticket>;
  unread: number;
  openTicketId: string | null;
  openTicket: (id: string | null) => void;
  refresh: () => Promise<void>;
  createTicket: (input: NewTicketInput) => Promise<Ticket | null>;
  changeStatus: (t: Ticket, to: Status, patch?: TicketPatch, comment?: string, okText?: string) => Promise<boolean>;
  patchTicket: (t: Ticket, patch: TicketPatch, okText?: string) => Promise<boolean>;
  rateAndClose: (t: Ticket, rating: number, comment: string) => Promise<boolean>;
  markRead: (ids: number[]) => Promise<void>;
  uploadPhoto: (file: File) => Promise<string | null>;
  updateProfile: (id: string, patch: Partial<Pick<Profile, 'full_name' | 'position' | 'department' | 'role'>>) => Promise<boolean>;
}

const DataCtx = createContext<DataValue | null>(null);

export function DataProvider({ children }: { children: ReactNode }) {
  const me = useMe();
  const toast = useToast();
  const [snap, setSnap] = useState<Snapshot>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [online, setOnline] = useState(false);
  const [lastSync, setLastSync] = useState<Date | null>(null);
  const [openTicketId, setOpenTicketId] = useState<string | null>(null);
  const seenNotifs = useRef<Set<number> | null>(null);
  const timer = useRef<number | undefined>(undefined);

  const refresh = useCallback(async () => {
    try {
      const s = await backend.fetchAll(me);
      // всплывающее уведомление о новых событиях в реальном времени
      if (seenNotifs.current) {
        const fresh = s.notifications.filter((n) => !n.is_read && !seenNotifs.current!.has(n.id));
        if (fresh.length) toast(fresh[0].title + (fresh.length > 1 ? ` и ещё ${fresh.length - 1}` : ''), 'info');
      }
      seenNotifs.current = new Set(s.notifications.map((n) => n.id));
      setSnap(s);
      setLastSync(new Date());
    } catch (e) {
      toast(`Ошибка загрузки данных: ${errorMessage(e)}`, 'error');
    } finally {
      setLoading(false);
    }
  }, [me, toast]);

  useEffect(() => {
    void refresh();
    const unsub = backend.subscribe(
      me,
      () => {
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => void refresh(), 250);
      },
      setOnline,
    );
    return () => {
      unsub();
      window.clearTimeout(timer.current);
    };
  }, [me, refresh]);

  const run = useCallback(
    async <T,>(fn: () => Promise<T>, okText?: string): Promise<T | null> => {
      try {
        const r = await fn();
        if (okText) toast(okText);
        await refresh();
        return r;
      } catch (e) {
        toast(errorMessage(e), 'error');
        return null;
      }
    },
    [refresh, toast],
  );

  const value = useMemo<DataValue>(() => {
    const profileById = new Map(snap.profiles.map((p) => [p.id, p]));
    const ticketById = new Map(snap.tickets.map((t) => [t.id, t]));
    return {
      ...snap,
      loading,
      online,
      lastSync,
      profileById,
      ticketById,
      unread: snap.notifications.filter((n) => !n.is_read).length,
      openTicketId,
      openTicket: setOpenTicketId,
      refresh,
      createTicket: (input) => run(() => backend.createTicket(me, input)),
      changeStatus: async (t, to, patch = {}, comment, okText) =>
        (await run(
          () => backend.updateTicket(me, t.id, { ...patch, status: to, status_comment: comment?.trim() || null }),
          okText ?? `#${t.number}: статус «${to}»`,
        )) !== null,
      patchTicket: async (t, patch, okText) =>
        (await run(() => backend.updateTicket(me, t.id, patch), okText ?? 'Изменения сохранены')) !== null,
      rateAndClose: async (t, rating, comment) =>
        (await run(async () => {
          await backend.addFeedback(me, t.id, rating, comment);
          await backend.updateTicket(me, t.id, { status: 'Закрыта', status_comment: `Оценка: ${rating}/5${comment ? ` — ${comment}` : ''}` });
        }, 'Спасибо за оценку! Заявка закрыта')) !== null,
      markRead: async (ids) => {
        if (!ids.length) return;
        await run(() => backend.markNotificationsRead(me, ids));
      },
      uploadPhoto: (file) => run(() => backend.uploadPhoto(me, file)),
      updateProfile: async (id, patch) => (await run(() => backend.updateProfile(me, id, patch), 'Профиль обновлён')) !== null,
    };
  }, [snap, loading, online, lastSync, openTicketId, refresh, run, me]);

  return <DataCtx.Provider value={value}>{children}</DataCtx.Provider>;
}

export function useData() {
  const v = useContext(DataCtx);
  if (!v) throw new Error('useData вне DataProvider');
  return v;
}
