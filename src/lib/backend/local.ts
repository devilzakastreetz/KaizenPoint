/**
 * Локальный демо-режим: работает без ключей Supabase.
 * Данные хранятся в localStorage, синхронизация между вкладками — через BroadcastChannel
 * (эмуляция Supabase Realtime). Бизнес-логика повторяет триггеры БД.
 */
import type { Backend } from './types';
import type { Profile, Snapshot, Ticket } from '../types';
import { buildSeed } from './seed';
import { DEMO_PASSWORD } from '../constants';
import { applyStatusTimestamps, canTransition, notificationTargets } from '../workflow';
import { blobToDataUrl, compressImage } from '../utils';

const STORE_KEY = 'kaizenpoint-demo-v1';
const SESSION_KEY = 'kaizenpoint-demo-session';

type State = ReturnType<typeof buildSeed> & { passwords: Record<string, string> };

function load(): State {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) return JSON.parse(raw) as State;
  } catch {
    /* повреждённые данные — пересоздаём */
  }
  const s: State = { ...buildSeed(), passwords: {} };
  save(s);
  return s;
}

function save(s: State) {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(s));
  } catch {
    // переполнение localStorage (много фото) — удаляем самые старые фото-данные
    s.tickets.forEach((t) => {
      if (t.photo_after_url?.startsWith('data:') && t.status === 'Закрыта') t.photo_after_url = null;
    });
    localStorage.setItem(STORE_KEY, JSON.stringify(s));
  }
}

export function createLocalBackend(): Backend {
  const channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('kaizenpoint-demo') : null;
  const listeners = new Set<() => void>();

  function commit(s: State) {
    save(s);
    listeners.forEach((l) => l());
    channel?.postMessage('changed');
  }

  channel?.addEventListener('message', () => listeners.forEach((l) => l()));
  window.addEventListener('storage', (e) => {
    if (e.key === STORE_KEY) listeners.forEach((l) => l());
  });

  const delay = () => new Promise((r) => setTimeout(r, 120));

  function visible(s: State, me: Profile): Snapshot {
    const tickets =
      me.role === 'admin'
        ? s.tickets
        : s.tickets.filter((t) => t.author_id === me.id || t.assignee_id === me.id);
    const ids = new Set(tickets.map((t) => t.id));
    return {
      profiles: [...s.profiles].sort((a, b) => a.full_name.localeCompare(b.full_name, 'ru')),
      tickets: [...tickets].sort((a, b) => b.created_at.localeCompare(a.created_at)),
      history: s.history.filter((h) => ids.has(h.ticket_id)),
      notifications: s.notifications
        .filter((n) => n.user_id === me.id)
        .sort((a, b) => b.created_at.localeCompare(a.created_at)),
      feedback: s.feedback.filter((f) => me.role === 'admin' || ids.has(f.ticket_id)),
    };
  }

  function notify(s: State, userId: string, ticket: Ticket, title: string, body: string) {
    s.notifications.push({
      id: s.seq.notification++,
      user_id: userId,
      ticket_id: ticket.id,
      title,
      body,
      is_read: false,
      created_at: new Date().toISOString(),
    });
  }

  return {
    mode: 'demo',

    async getCurrentProfile() {
      const id = sessionStorage.getItem(SESSION_KEY);
      if (!id) return null;
      return load().profiles.find((p) => p.id === id) ?? null;
    },

    async signIn(email, password) {
      await delay();
      const s = load();
      const p = s.profiles.find((x) => x.email?.toLowerCase() === email.trim().toLowerCase());
      const expected = p?.email ? (s.passwords[p.email] ?? DEMO_PASSWORD) : null;
      if (!p || expected !== password) throw new Error('Неверный email или пароль');
      sessionStorage.setItem(SESSION_KEY, p.id);
      return p;
    },

    async signUp(email, password, fullName, position) {
      await delay();
      const s = load();
      const e = email.trim().toLowerCase();
      if (s.profiles.some((p) => p.email?.toLowerCase() === e)) throw new Error('Пользователь с таким email уже зарегистрирован');
      if (password.length < 6) throw new Error('Пароль должен содержать минимум 6 символов');
      const p: Profile = {
        id: crypto.randomUUID(),
        full_name: fullName.trim() || e.split('@')[0],
        email: e,
        role: 'user',
        position: position.trim() || null,
        department: null,
        created_at: new Date().toISOString(),
      };
      s.profiles.push(p);
      s.passwords[e] = password;
      commit(s);
      sessionStorage.setItem(SESSION_KEY, p.id);
      return p;
    },

    async signOut() {
      sessionStorage.removeItem(SESSION_KEY);
    },

    async fetchAll(me) {
      return visible(load(), me);
    },

    async createTicket(me, input) {
      await delay();
      const s = load();
      if (input.type === 'problem' && !input.photo_before_url) throw new Error('Для заявки о проблеме обязательно фото');
      const now = new Date().toISOString();
      const number =
        input.type === 'problem'
          ? `PRB-${String(++s.seq.prb).padStart(3, '0')}`
          : `KZN-${String(++s.seq.kzn).padStart(3, '0')}`;
      const loc = input.location?.trim().toLowerCase();
      const isRepeat =
        input.type === 'problem' &&
        !!loc &&
        s.tickets.some(
          (t) =>
            t.type === 'problem' &&
            t.category === input.category &&
            t.location?.trim().toLowerCase() === loc &&
            Date.now() - new Date(t.created_at).getTime() < 90 * 24 * 3_600_000,
        );
      const t: Ticket = {
        id: crypto.randomUUID(),
        number,
        type: input.type,
        title: input.title.trim(),
        category: input.category,
        description: input.description.trim(),
        location: input.location?.trim() || null,
        solution: input.solution?.trim() || null,
        expected_effect: input.expected_effect?.trim() || null,
        priority: 'medium',
        status: 'Новая',
        author_id: me.id,
        assignee_id: null,
        deadline: null,
        photo_before_url: input.photo_before_url ?? null,
        photo_after_url: null,
        report_comment: null,
        delay_reason: null,
        feasibility: null,
        resources: null,
        risks: null,
        admin_comment: null,
        rejection_reason: null,
        return_reason: null,
        status_comment: null,
        is_repeat: isRepeat,
        created_at: now,
        updated_at: now,
        first_reaction_at: null,
        assigned_at: null,
        accepted_at: null,
        completed_at: null,
        closed_at: null,
      };
      s.tickets.unshift(t);
      s.history.push({
        id: s.seq.history++,
        ticket_id: t.id,
        actor_id: me.id,
        old_status: null,
        new_status: 'Новая',
        comment: t.type === 'problem' ? 'Заявка о проблеме создана' : 'Kaizen-предложение подано',
        created_at: now,
      });
      s.profiles
        .filter((p) => p.role === 'admin' && p.id !== me.id)
        .forEach((a) => notify(s, a.id, t, `#${t.number} · Новая`, t.title));
      commit(s);
      return t;
    },

    async updateTicket(me, id, patch) {
      await delay();
      const s = load();
      const idx = s.tickets.findIndex((t) => t.id === id);
      if (idx < 0) throw new Error('Заявка не найдена');
      const old = s.tickets[idx];
      const canEdit = me.role === 'admin' || old.author_id === me.id || old.assignee_id === me.id;
      if (!canEdit) throw new Error('Нет прав на изменение этой заявки');

      // защита полей по ролям (как в триггере БД)
      const p: Record<string, unknown> = { ...patch };
      if (me.role !== 'admin') {
        for (const k of ['title', 'category', 'description', 'location', 'priority', 'assignee_id', 'deadline', 'feasibility', 'resources', 'risks', 'admin_comment', 'rejection_reason', 'is_repeat', 'photo_before_url']) delete p[k];
      }
      if (me.role === 'user') {
        for (const k of ['report_comment', 'photo_after_url', 'delay_reason']) delete p[k];
      }

      const now = new Date().toISOString();
      let next: Ticket = { ...old, ...(p as Partial<Ticket>), updated_at: now };

      if (next.status !== old.status) {
        if (!canTransition(old, next.status, me)) {
          throw new Error(`Недопустимый переход статуса «${old.status}» → «${next.status}»`);
        }
        if (next.status === 'Возвращена на доработку' && !next.return_reason?.trim()) throw new Error('Укажите причину возврата на доработку');
        if ((next.status === 'Назначен исполнитель' || next.status === 'Одобрено') && !next.assignee_id) throw new Error('Назначьте исполнителя');
        if (next.status === 'Отклонено' && !next.rejection_reason?.trim()) throw new Error('Укажите причину отклонения');
        next = applyStatusTimestamps(old, next, now);
      }
      s.tickets[idx] = next;

      if (next.assignee_id && next.assignee_id !== old.assignee_id && next.status === old.status) {
        notify(s, next.assignee_id, next, `Новая задача #${next.number}`, next.title);
      }
      if (next.status !== old.status) {
        const comment = next.status_comment?.trim() || null;
        s.history.push({ id: s.seq.history++, ticket_id: id, actor_id: me.id, old_status: old.status, new_status: next.status, comment, created_at: now });
        const title = `#${next.number} · ${next.status}`;
        const body = next.title + (comment ? ` — ${comment}` : '');
        const admins = s.profiles.filter((x) => x.role === 'admin').map((x) => x.id);
        for (const target of notificationTargets(next, me.id, admins)) {
          notify(s, target.userId, next, target.assigneeTitle ? `Новая задача #${next.number}` : title, body);
        }
      }
      commit(s);
    },

    async addFeedback(me, ticketId, rating, comment) {
      const s = load();
      const t = s.tickets.find((x) => x.id === ticketId);
      if (!t || t.author_id !== me.id || (t.status !== 'Выполнена' && t.status !== 'Внедрено')) {
        throw new Error('Оценить можно только выполненную заявку, автором которой вы являетесь');
      }
      const f = { id: s.seq.feedback++, ticket_id: ticketId, author_id: me.id, rating, comment: comment || null, created_at: new Date().toISOString() };
      s.feedback.unshift(f);
      commit(s);
      return f;
    },

    async markNotificationsRead(me, ids) {
      const s = load();
      const set = new Set(ids);
      s.notifications.forEach((n) => {
        if (n.user_id === me.id && set.has(n.id)) n.is_read = true;
      });
      commit(s);
    },

    async updateProfile(me, id, patch) {
      const s = load();
      const p = s.profiles.find((x) => x.id === id);
      if (!p) throw new Error('Профиль не найден');
      if (me.role !== 'admin' && me.id !== id) throw new Error('Нет прав');
      const { role, ...rest } = patch;
      Object.assign(p, rest);
      if (role && me.role === 'admin') p.role = role;
      commit(s);
    },

    async uploadPhoto(_me, file) {
      const blob = await compressImage(file, 900, 0.72);
      return blobToDataUrl(blob);
    },

    subscribe(_me, onChange, onStatus) {
      listeners.add(onChange);
      onStatus?.(true);
      return () => {
        listeners.delete(onChange);
      };
    },

    resetDemo() {
      localStorage.removeItem(STORE_KEY);
      const s: State = { ...buildSeed(), passwords: {} };
      commit(s);
    },
  };
}
