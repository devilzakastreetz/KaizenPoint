import { CATEGORIES } from './constants';
import type { Feedback, Profile, Ticket } from './types';
import { formatDuration } from './utils';
import { isCompleted, isOverdue, isStaffActive } from './workflow';

export interface Kpi {
  label: string;
  value: string;
  hint: string;
  /** null — нет данных (нулевой знаменатель) */
  raw: number | null;
}

const NO_DATA = 'нет данных';

function ratio(num: number, den: number): { value: string; raw: number | null } {
  if (!den) return { value: NO_DATA, raw: null };
  const r = (num / den) * 100;
  return { value: `${Math.round(r)}%`, raw: r };
}

function avgDuration(pairs: [string | null, string | null][]): { value: string; raw: number | null } {
  const ds = pairs
    .filter((p): p is [string, string] => !!p[0] && !!p[1])
    .map(([a, b]) => new Date(b).getTime() - new Date(a).getTime())
    .filter((d) => d >= 0);
  if (!ds.length) return { value: NO_DATA, raw: null };
  const avg = ds.reduce((s, d) => s + d, 0) / ds.length;
  return { value: formatDuration(avg), raw: avg / 3_600_000 };
}

export function computeKpis(tickets: Ticket[], feedback: Feedback[]) {
  const problems = tickets.filter((t) => t.type === 'problem');
  const kaizen = tickets.filter((t) => t.type === 'kaizen');
  const approvedKaizen = kaizen.filter((t) => !['Новая', 'На рассмотрении', 'Отклонено'].includes(t.status));
  const withDeadline = tickets.filter((t) => t.deadline && t.status !== 'Отклонено');

  const completedProblems = ratio(problems.filter(isCompleted).length, problems.length);
  const implemented = ratio(approvedKaizen.filter(isCompleted).length, approvedKaizen.length);
  const reaction = avgDuration(tickets.map((t) => [t.created_at, t.first_reaction_at]));
  const execution = avgDuration(tickets.map((t) => [t.assigned_at, t.completed_at]));
  const overdue = ratio(withDeadline.filter((t) => isOverdue(t)).length, withDeadline.length);
  const sat = feedback.length
    ? { value: `${(feedback.reduce((s, f) => s + f.rating, 0) / feedback.length).toFixed(1)} / 5`, raw: feedback.reduce((s, f) => s + f.rating, 0) / feedback.length }
    : { value: NO_DATA, raw: null };
  const repeat = ratio(problems.filter((t) => t.is_repeat).length, problems.length);

  const kpis: Kpi[] = [
    { label: 'Проблем всего', value: String(problems.length), raw: problems.length, hint: 'Зарегистрировано заявок о проблемах' },
    { label: 'Kaizen-инициатив', value: String(kaizen.length), raw: kaizen.length, hint: 'Подано предложений по улучшению' },
    { label: 'Выполнено проблем', ...completedProblems, hint: 'Выполненные / все заявки о проблемах' },
    { label: 'Внедрено Kaizen', ...implemented, hint: 'Внедрённые / одобренные предложения' },
    { label: 'Среднее время реакции', ...reaction, hint: 'От подачи до первого действия администратора' },
    { label: 'Среднее время исполнения', ...execution, hint: 'От назначения исполнителя до выполнения' },
    { label: 'Просроченных', ...overdue, hint: 'Нарушен дедлайн / все заявки со сроком' },
    { label: 'Удовлетворённость', ...sat, hint: 'Средняя оценка пользователей (1–5)' },
    { label: 'Повторные обращения', ...repeat, hint: 'Та же проблема в том же месте за 90 дней' },
  ];
  return kpis;
}

export function categoryDistribution(tickets: Ticket[]) {
  const cats = Array.from(new Set([...CATEGORIES, ...tickets.map((t) => t.category)]));
  return cats
    .map((c) => ({
      category: c,
      short: c.length > 16 ? `${c.slice(0, 15)}…` : c,
      problems: tickets.filter((t) => t.category === c && t.type === 'problem').length,
      kaizen: tickets.filter((t) => t.category === c && t.type === 'kaizen').length,
    }))
    .filter((r) => r.problems + r.kaizen > 0)
    .sort((a, b) => b.problems + b.kaizen - (a.problems + a.kaizen));
}

export function statusDistribution(tickets: Ticket[]) {
  const m = new Map<string, number>();
  tickets.forEach((t) => m.set(t.status, (m.get(t.status) ?? 0) + 1));
  return Array.from(m, ([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
}

/** Динамика по неделям: подано / выполнено */
export function weeklyTrend(tickets: Ticket[], weeks = 8) {
  const now = new Date();
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7) - (weeks - 1) * 7);
  const rows = Array.from({ length: weeks }, (_, i) => {
    const from = new Date(start.getTime() + i * 7 * 86_400_000);
    const to = new Date(from.getTime() + 7 * 86_400_000);
    const inRange = (iso: string | null) => !!iso && new Date(iso) >= from && new Date(iso) < to;
    return {
      week: from.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' }),
      created: tickets.filter((t) => inRange(t.created_at)).length,
      completed: tickets.filter((t) => inRange(t.completed_at)).length,
    };
  });
  return rows;
}

export function ratingDistribution(feedback: Feedback[]) {
  return [5, 4, 3, 2, 1].map((r) => ({ rating: `${r} ★`, count: feedback.filter((f) => f.rating === r).length }));
}

export interface StaffLoad {
  profile: Profile;
  active: number;
  review: number;
  overdue: number;
  done: number;
  avgRating: number | null;
  load: number;
}

export function staffWorkload(profiles: Profile[], tickets: Ticket[], feedback: Feedback[]): StaffLoad[] {
  return profiles
    .filter((p) => p.role === 'staff')
    .map((p) => {
      const mine = tickets.filter((t) => t.assignee_id === p.id);
      const active = mine.filter(isStaffActive).length;
      const review = mine.filter((t) => t.status === 'На проверке').length;
      const overdue = mine.filter((t) => isOverdue(t) && !t.completed_at && t.status !== 'Закрыта').length;
      const done = mine.filter(isCompleted).length;
      const ids = new Set(mine.map((t) => t.id));
      const fb = feedback.filter((f) => ids.has(f.ticket_id));
      return {
        profile: p,
        active,
        review,
        overdue,
        done,
        avgRating: fb.length ? fb.reduce((s, f) => s + f.rating, 0) / fb.length : null,
        load: Math.min(100, Math.round((active / 5) * 100)),
      };
    })
    .sort((a, b) => b.active - a.active);
}
