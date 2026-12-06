import { useMemo, useState, type ReactNode } from 'react';
import { ArrowDownUp, Clock, Repeat2, Search } from 'lucide-react';
import { useData } from '../context/DataContext';
import { ALL_STATUSES, CATEGORIES, PRIORITY_LABEL } from '../lib/constants';
import type { Priority, Status, Ticket } from '../lib/types';
import { cn, deadlineLabel, formatDateTime } from '../lib/utils';
import { isFinished } from '../lib/workflow';
import { Avatar, PriorityBadge, StatusBadge } from '../components/ui';

export const C = {
  sky: '#0EA5E9',
  skyLight: '#38BDF8',
  pink: '#EC4899',
  pinkLight: '#F472B6',
  ink: '#0F172A',
  grid: '#E2E8F0',
  muted: '#94A3B8',
};
export const PIE_COLORS = ['#0EA5E9', '#F472B6', '#38BDF8', '#EC4899', '#7DD3FC', '#F9A8D4', '#0284C7', '#DB2777', '#BAE6FD', '#FBCFE8', '#94A3B8', '#64748B', '#CBD5E1'];

export function KpiCard({ label, value, hint, accent, icon }: { label: string; value: ReactNode; hint?: string; accent?: 'sky' | 'pink'; icon?: ReactNode }) {
  const noData = value === 'нет данных';
  return (
    <div className="rounded-2xl border border-slate-200/70 bg-white p-4 shadow-sm shadow-slate-100" title={hint}>
      <div className="flex items-start justify-between gap-2">
        <p className="text-[13px] font-medium text-slate-500">{label}</p>
        {icon && (
          <span className={cn('flex h-8 w-8 items-center justify-center rounded-xl [&_svg]:h-4 [&_svg]:w-4', accent === 'pink' ? 'bg-pink-50 text-pink-500' : 'bg-sky-50 text-sky-500')}>
            {icon}
          </span>
        )}
      </div>
      <p className={cn('mt-2 font-bold tracking-tight', noData ? 'text-base text-slate-400' : 'text-[26px] text-ink')}>{value}</p>
      {hint && <p className="mt-1 text-xs leading-snug text-slate-400">{hint}</p>}
    </div>
  );
}

export function PageTitle({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

const selCls = 'h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-ink outline-none focus:border-sky-400';

type SortKey = 'created' | 'deadline' | 'priority';
const PRIO_ORDER: Record<Priority, number> = { critical: 0, high: 1, medium: 2, low: 3 };

/** Универсальная таблица заявок с фильтрами */
export function TicketTable({
  tickets,
  extraColumn,
  defaultStatus = '',
}: {
  tickets: Ticket[];
  extraColumn?: { title: string; render: (t: Ticket) => ReactNode };
  defaultStatus?: Status | '';
}) {
  const { profileById, openTicket, openTicketId } = useData();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState<Status | ''>(defaultStatus);
  const [category, setCategory] = useState('');
  const [priority, setPriority] = useState<Priority | ''>('');
  const [sort, setSort] = useState<SortKey>('created');

  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    const r = tickets.filter(
      (t) =>
        (!status || t.status === status) &&
        (!category || t.category === category) &&
        (!priority || t.priority === priority) &&
        (!s ||
          t.title.toLowerCase().includes(s) ||
          t.number.toLowerCase().includes(s) ||
          (t.location ?? '').toLowerCase().includes(s) ||
          (profileById.get(t.author_id)?.full_name ?? '').toLowerCase().includes(s)),
    );
    return r.sort((a, b) => {
      if (sort === 'deadline') return (a.deadline ?? '9').localeCompare(b.deadline ?? '9');
      if (sort === 'priority') return PRIO_ORDER[a.priority] - PRIO_ORDER[b.priority];
      return b.created_at.localeCompare(a.created_at);
    });
  }, [tickets, q, status, category, priority, sort, profileById]);

  const statuses = ALL_STATUSES.filter((s) => tickets.some((t) => t.status === s));

  return (
    <div className="rounded-2xl border border-slate-200/70 bg-white shadow-sm shadow-slate-100">
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 p-4">
        <div className="relative min-w-[220px] flex-1">
          <Search className="absolute left-3 top-2.5 h-5 w-5 text-slate-400" />
          <input className={cn(selCls, 'w-full pl-10')} placeholder="Поиск: номер, название, место, автор" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <select className={selCls} value={status} onChange={(e) => setStatus(e.target.value as Status | '')}>
          <option value="">Все статусы</option>
          {statuses.map((s) => <option key={s}>{s}</option>)}
        </select>
        <select className={selCls} value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">Все категории</option>
          {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
        <select className={selCls} value={priority} onChange={(e) => setPriority(e.target.value as Priority | '')}>
          <option value="">Любой приоритет</option>
          {(Object.keys(PRIORITY_LABEL) as Priority[]).map((p) => <option key={p} value={p}>{PRIORITY_LABEL[p]}</option>)}
        </select>
        <label className="inline-flex items-center gap-1.5 text-sm text-slate-500">
          <ArrowDownUp className="h-4 w-4" />
          <select className={selCls} value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
            <option value="created">Сначала новые</option>
            <option value="deadline">По дедлайну</option>
            <option value="priority">По приоритету</option>
          </select>
        </label>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[900px] text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wide text-slate-400">
              <th className="px-4 py-3 font-semibold">№</th>
              <th className="px-4 py-3 font-semibold">Заявка</th>
              <th className="px-4 py-3 font-semibold">Статус</th>
              <th className="px-4 py-3 font-semibold">Приоритет</th>
              <th className="px-4 py-3 font-semibold">Автор</th>
              <th className="px-4 py-3 font-semibold">Исполнитель</th>
              <th className="px-4 py-3 font-semibold">Срок</th>
              {extraColumn && <th className="px-4 py-3 font-semibold">{extraColumn.title}</th>}
            </tr>
          </thead>
          <tbody>
            {rows.map((t) => {
              const author = profileById.get(t.author_id);
              const assignee = t.assignee_id ? profileById.get(t.assignee_id) : null;
              const dl = deadlineLabel(t.deadline, t.completed_at);
              return (
                <tr
                  key={t.id}
                  onClick={() => openTicket(t.id)}
                  className={cn('cursor-pointer border-t border-slate-100 transition hover:bg-sky-50/40', openTicketId === t.id && 'bg-sky-50/70')}
                >
                  <td className="whitespace-nowrap px-4 py-3 font-semibold text-slate-500">#{t.number}</td>
                  <td className="max-w-[320px] px-4 py-3">
                    <p className="flex items-center gap-1.5 truncate font-semibold text-ink">
                      {t.is_repeat && <Repeat2 className="h-3.5 w-3.5 shrink-0 text-amber-500" aria-label="Повторное" />}
                      <span className="truncate">{t.title}</span>
                    </p>
                    <p className="truncate text-xs text-slate-400">{t.category}{t.location ? ` · ${t.location}` : ''} · {formatDateTime(t.created_at)}</p>
                  </td>
                  <td className="px-4 py-3"><StatusBadge status={t.status} /></td>
                  <td className="px-4 py-3"><PriorityBadge priority={t.priority} /></td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-600">{author?.full_name ?? '—'}</td>
                  <td className="whitespace-nowrap px-4 py-3">
                    {assignee ? (
                      <span className="inline-flex items-center gap-2 text-slate-700"><Avatar profile={assignee} size={22} />{assignee.full_name}</span>
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    {t.deadline ? (
                      <span className={cn('inline-flex items-center gap-1 text-xs font-medium',
                        isFinished(t) && dl.tone !== 'bad' ? 'text-slate-400' : dl.tone === 'bad' ? 'text-rose-600' : dl.tone === 'warn' ? 'text-amber-600' : 'text-emerald-600')}>
                        <Clock className="h-3.5 w-3.5" />{dl.text}
                      </span>
                    ) : (
                      <span className="text-xs text-slate-400">—</span>
                    )}
                  </td>
                  {extraColumn && <td className="px-4 py-3">{extraColumn.render(t)}</td>}
                </tr>
              );
            })}
            {!rows.length && (
              <tr>
                <td colSpan={8} className="px-4 py-12 text-center text-slate-400">Нет заявок по выбранным фильтрам</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="border-t border-slate-100 px-4 py-2.5 text-xs text-slate-400">Показано: {rows.length} из {tickets.length}</p>
    </div>
  );
}
