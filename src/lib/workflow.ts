import { DONE_STATUSES, KAIZEN_FLOW, PROBLEM_FLOW, TRANSITIONS } from './constants';
import type { Profile, Status, Ticket, TicketType } from './types';

export function flowFor(type: TicketType): Status[] {
  return type === 'problem' ? PROBLEM_FLOW : KAIZEN_FLOW;
}

/** Проверка перехода по регламенту (та же логика, что и в триггере БД) */
export function canTransition(ticket: Ticket, to: Status, profile: Profile | null): boolean {
  if (!profile) return false;
  const allowed = TRANSITIONS.some(
    (t) => t.type === ticket.type && t.from === ticket.status && t.to === to && t.role === profile.role,
  );
  if (!allowed) return false;
  if (profile.role === 'staff' && ticket.assignee_id !== profile.id) return false;
  if (profile.role === 'user' && ticket.author_id !== profile.id) return false;
  return true;
}

export function isFinished(t: Ticket): boolean {
  return DONE_STATUSES.includes(t.status);
}

/** Выполнено/внедрено (в т.ч. затем закрыто) */
export function isCompleted(t: Ticket): boolean {
  return !!t.completed_at && t.status !== 'Отклонено';
}

/** Автоматический расчёт просрочки */
export function overdueMs(t: Ticket, now = Date.now()): number {
  if (!t.deadline || t.status === 'Отклонено') return 0;
  const dl = new Date(t.deadline).getTime();
  if (t.completed_at) return Math.max(0, new Date(t.completed_at).getTime() - dl);
  if (t.status === 'Закрыта') return 0;
  return Math.max(0, now - dl);
}

export function isOverdue(t: Ticket, now = Date.now()): boolean {
  return overdueMs(t, now) > 0;
}

/** Заявка ждёт действий исполнителя */
export function isStaffActive(t: Ticket): boolean {
  return [
    'Назначен исполнитель',
    'Принята в работу',
    'Одобрено',
    'Запланировано',
    'На этапе внедрения',
    'Возвращена на доработку',
  ].includes(t.status);
}

/** Заявка ждёт подтверждения автора */
export function awaitsConfirmation(t: Ticket): boolean {
  return t.status === 'Выполнена' || t.status === 'Внедрено';
}

/** Применение отметок времени при смене статуса (зеркало триггера БД — для демо-режима) */
export function applyStatusTimestamps(old: Ticket, next: Ticket, nowIso: string): Ticket {
  const t = { ...next };
  if (old.status === next.status) return t;
  if (old.status === 'Новая' && !t.first_reaction_at) t.first_reaction_at = nowIso;
  if (t.status === 'Назначен исполнитель' || t.status === 'Одобрено') t.assigned_at = nowIso;
  if ((t.status === 'Принята в работу' || t.status === 'На этапе внедрения') && !t.accepted_at) t.accepted_at = nowIso;
  if (t.status === 'Выполнена' || t.status === 'Внедрено') t.completed_at = nowIso;
  if (t.status === 'Возвращена на доработку') t.completed_at = null;
  if (t.status === 'Закрыта' || t.status === 'Отклонено') t.closed_at = nowIso;
  return t;
}

/** Кому отправить уведомление о смене статуса (зеркало триггера БД) */
export function notificationTargets(
  t: Ticket,
  actorId: string | null,
  admins: string[],
): { userId: string; assigneeTitle: boolean }[] {
  const out: { userId: string; assigneeTitle: boolean }[] = [];
  if (t.author_id !== actorId) out.push({ userId: t.author_id, assigneeTitle: false });
  if (t.assignee_id && t.assignee_id !== actorId && t.assignee_id !== t.author_id) {
    out.push({
      userId: t.assignee_id,
      assigneeTitle: t.status === 'Назначен исполнитель' || t.status === 'Одобрено',
    });
  }
  if (t.status === 'На проверке' || t.status === 'Возвращена на доработку' || t.status === 'Закрыта') {
    for (const a of admins) {
      if (a !== actorId && a !== t.author_id) out.push({ userId: a, assigneeTitle: false });
    }
  }
  return out;
}
