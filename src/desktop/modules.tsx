import { useMemo, useState } from 'react';
import {
  AlarmClock,
  CheckCircle2,
  ClipboardCheck,
  Download,
  Gauge,
  Hourglass,
  Lightbulb,
  Repeat2,
  Smile,
  Star,
  Timer,
  Wrench,
} from 'lucide-react';
import { useMe } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { computeKpis, staffWorkload } from '../lib/analytics';
import { ROLE_LABEL } from '../lib/constants';
import type { Role, Ticket } from '../lib/types';
import { cn, deadlineLabel, firstName, formatDateTime, formatDuration, pct } from '../lib/utils';
import { isOverdue, isStaffActive, overdueMs } from '../lib/workflow';
import { Avatar, Panel, Segmented, StarRating, StatusBadge } from '../components/ui';
import { KpiCard, PageTitle, TicketTable } from './common';
import { CategoryChart, RatingChart, StatusPie, TrendChart, WorkloadChart } from './charts';

const KPI_ICONS = [<Wrench key="0" />, <Lightbulb key="1" />, <CheckCircle2 key="2" />, <Star key="3" />, <Timer key="4" />, <Hourglass key="5" />, <AlarmClock key="6" />, <Smile key="7" />, <Repeat2 key="8" />];

/* ============================ 1. Главная панель ============================ */
export function DashboardModule({ go }: { go: (m: string) => void }) {
  const me = useMe();
  const { tickets, feedback, profiles, openTicket } = useData();
  const kpis = computeKpis(tickets, feedback);
  const incoming = tickets.filter((t) => t.status === 'Новая' || t.status === 'На рассмотрении');
  const review = tickets.filter((t) => t.status === 'На проверке');
  const overdue = tickets.filter((t) => isStaffActive(t) && isOverdue(t));
  const workload = staffWorkload(profiles, tickets, feedback);

  return (
    <>
      <PageTitle title={`Добрый день, ${firstName(me.full_name)}!`} subtitle="Сводка системы непрерывных улучшений КазНУ им. аль-Фараби" />
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <KpiCard label="Новые и на рассмотрении" value={incoming.length} icon={<Wrench />} hint="Требуют решения администратора" />
        <KpiCard label="Отчёты на проверке" value={review.length} icon={<ClipboardCheck />} accent="pink" hint="Ожидают приёмки работ" />
        <KpiCard label="Просрочено сейчас" value={overdue.length} icon={<AlarmClock />} accent="pink" hint="Активные задачи с нарушенным сроком" />
        <KpiCard label={kpis[7].label} value={kpis[7].value} icon={<Smile />} hint={kpis[7].hint} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Panel title="Динамика обращений по неделям" className="xl:col-span-2">
          <TrendChart tickets={tickets} />
        </Panel>
        <Panel title="Требует внимания" action={<button onClick={() => go('control')} className="text-sm font-medium text-sky-600">Контроль →</button>}>
          <ul className="space-y-2">
            {[...overdue, ...review, ...incoming].slice(0, 7).map((t) => (
              <AttentionItem key={t.id} t={t} onClick={() => openTicket(t.id)} />
            ))}
            {!overdue.length && !review.length && !incoming.length && <p className="text-sm text-slate-400">Всё под контролем 🎉</p>}
          </ul>
        </Panel>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Panel title="По категориям" className="xl:col-span-2"><CategoryChart tickets={tickets} height={260} /></Panel>
        <Panel title="Загрузка персонала" action={<button onClick={() => go('staff')} className="text-sm font-medium text-sky-600">Все →</button>}>
          <ul className="space-y-3">
            {workload.map((w) => (
              <li key={w.profile.id} className="flex items-center gap-3">
                <Avatar profile={w.profile} size={34} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-ink">{w.profile.full_name}</p>
                  <div className="mt-1 h-1.5 rounded-full bg-slate-100">
                    <div className={cn('h-1.5 rounded-full', w.load >= 80 ? 'bg-pink-500' : 'bg-sky-400')} style={{ width: `${Math.max(4, w.load)}%` }} />
                  </div>
                </div>
                <span className="text-sm text-slate-500">{w.active} в работе</span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </>
  );
}

function AttentionItem({ t, onClick }: { t: Ticket; onClick: () => void }) {
  const od = isStaffActive(t) && isOverdue(t);
  return (
    <li>
      <button onClick={onClick} className="flex w-full items-center gap-3 rounded-xl p-2 text-left hover:bg-slate-50">
        <span className={cn('h-2 w-2 shrink-0 rounded-full', od ? 'bg-rose-500' : t.status === 'На проверке' ? 'bg-pink-400' : 'bg-sky-400')} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium text-ink">#{t.number} {t.title}</span>
          <span className="text-xs text-slate-400">{od ? `Просрочено на ${formatDuration(overdueMs(t))}` : t.status}</span>
        </span>
      </button>
    </li>
  );
}

/* ========================== 2. Управление заявками ========================= */
export function ProblemsModule() {
  const { tickets } = useData();
  const problems = tickets.filter((t) => t.type === 'problem');
  return (
    <>
      <PageTitle
        title="Управление заявками"
        subtitle="Проблемы: классификация, приоритеты, назначение исполнителя и дедлайна. Нажмите на строку, чтобы открыть карточку."
      />
      <div className="mb-5 grid grid-cols-2 gap-4 xl:grid-cols-4">
        <KpiCard label="Всего проблем" value={problems.length} icon={<Wrench />} />
        <KpiCard label="Новые" value={problems.filter((t) => t.status === 'Новая').length} icon={<Gauge />} />
        <KpiCard label="В работе" value={problems.filter(isStaffActive).length} icon={<Hourglass />} />
        <KpiCard label="Повторные" value={pct(problems.filter((t) => t.is_repeat).length, problems.length)} icon={<Repeat2 />} accent="pink" />
      </div>
      <TicketTable tickets={problems} />
    </>
  );
}

/* ========================= 3. Kaizen-предложения ========================== */
export function KaizenModule() {
  const { tickets } = useData();
  const kaizen = tickets.filter((t) => t.type === 'kaizen');
  const approved = kaizen.filter((t) => !['Новая', 'На рассмотрении', 'Отклонено'].includes(t.status));
  return (
    <>
      <PageTitle
        title="Kaizen-предложения"
        subtitle="Оценка целесообразности, ресурсов и рисков; одобрение с назначением исполнителя или мотивированное отклонение."
      />
      <div className="mb-5 grid grid-cols-2 gap-4 xl:grid-cols-4">
        <KpiCard label="Подано идей" value={kaizen.length} icon={<Lightbulb />} accent="pink" />
        <KpiCard label="Ожидают оценки" value={kaizen.filter((t) => ['Новая', 'На рассмотрении'].includes(t.status)).length} icon={<Gauge />} />
        <KpiCard label="Одобрено" value={pct(approved.length, kaizen.filter((t) => !['Новая', 'На рассмотрении'].includes(t.status)).length)} icon={<CheckCircle2 />} hint="Одобренные / рассмотренные" />
        <KpiCard label="Внедрено" value={pct(approved.filter((t) => !!t.completed_at).length, approved.length)} icon={<Star />} accent="pink" hint="Внедрённые / одобренные" />
      </div>
      <TicketTable
        tickets={kaizen}
        extraColumn={{
          title: 'Оценка',
          render: (t) =>
            t.feasibility ? (
              <span className="line-clamp-2 max-w-[220px] text-xs text-slate-500">{t.feasibility}</span>
            ) : (
              <span className="text-xs text-slate-300">не оценено</span>
            ),
        }}
      />
    </>
  );
}

/* ======================== 4. Управление персоналом ======================== */
export function StaffModule() {
  const me = useMe();
  const { profiles, tickets, feedback, updateProfile } = useData();
  const rows = staffWorkload(profiles, tickets, feedback);
  const [roleFilter, setRoleFilter] = useState<Role | 'all'>('all');
  const people = profiles.filter((p) => roleFilter === 'all' || p.role === roleFilter);

  return (
    <>
      <PageTitle title="Управление персоналом" subtitle="Исполнители, их загрузка и качество работы; управление ролями пользователей." />
      <div className="grid gap-6 xl:grid-cols-5">
        <Panel title="Загрузка исполнителей" className="xl:col-span-3">
          <WorkloadChart rows={rows} />
        </Panel>
        <Panel title="Сводка" className="xl:col-span-2">
          <div className="grid grid-cols-2 gap-3">
            <KpiCard label="Исполнителей" value={rows.length} />
            <KpiCard label="Задач в работе" value={rows.reduce((s, r) => s + r.active, 0)} />
            <KpiCard label="Просрочено" value={rows.reduce((s, r) => s + r.overdue, 0)} accent="pink" />
            <KpiCard label="Выполнено всего" value={rows.reduce((s, r) => s + r.done, 0)} />
          </div>
        </Panel>
      </div>

      <Panel title="Исполнители" className="mt-6">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wide text-slate-400">
              <th className="py-2 font-semibold">Сотрудник</th>
              <th className="py-2 font-semibold">Подразделение</th>
              <th className="py-2 font-semibold">В работе</th>
              <th className="py-2 font-semibold">На проверке</th>
              <th className="py-2 font-semibold">Просрочено</th>
              <th className="py-2 font-semibold">Выполнено</th>
              <th className="py-2 font-semibold">Ср. оценка</th>
              <th className="py-2 font-semibold">Загрузка</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.profile.id} className="border-t border-slate-100">
                <td className="py-3">
                  <span className="flex items-center gap-3">
                    <Avatar profile={r.profile} size={34} />
                    <span>
                      <span className="block font-semibold text-ink">{r.profile.full_name}</span>
                      <span className="text-xs text-slate-400">{r.profile.position}</span>
                    </span>
                  </span>
                </td>
                <td className="py-3 text-slate-600">{r.profile.department ?? '—'}</td>
                <td className="py-3 font-semibold text-ink">{r.active}</td>
                <td className="py-3 text-slate-600">{r.review}</td>
                <td className={cn('py-3', r.overdue ? 'font-semibold text-rose-600' : 'text-slate-600')}>{r.overdue}</td>
                <td className="py-3 text-slate-600">{r.done}</td>
                <td className="py-3">{r.avgRating !== null ? <span className="inline-flex items-center gap-1 font-medium"><Star className="h-4 w-4 fill-pink-400 text-pink-400" />{r.avgRating.toFixed(1)}</span> : <span className="text-slate-400">нет данных</span>}</td>
                <td className="w-40 py-3">
                  <div className="h-2 rounded-full bg-slate-100">
                    <div className={cn('h-2 rounded-full', r.load >= 80 ? 'bg-pink-500' : 'bg-sky-400')} style={{ width: `${Math.max(3, r.load)}%` }} />
                  </div>
                  <span className="text-xs text-slate-400">{r.load}%</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

      <Panel
        title="Пользователи и роли"
        className="mt-6"
        action={
          <Segmented
            value={roleFilter}
            onChange={setRoleFilter}
            options={[
              { value: 'all', label: 'Все' },
              { value: 'user', label: 'Пользователи' },
              { value: 'staff', label: 'Персонал' },
              { value: 'admin', label: 'Админы' },
            ]}
          />
        }
      >
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {people.map((p) => (
            <div key={p.id} className="flex items-center gap-3 rounded-2xl border border-slate-100 p-3">
              <Avatar profile={p} size={38} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-ink">{p.full_name}</p>
                <p className="truncate text-xs text-slate-400">{p.email}</p>
              </div>
              <select
                disabled={p.id === me.id}
                value={p.role}
                onChange={(e) => void updateProfile(p.id, { role: e.target.value as Role })}
                className="h-9 rounded-xl border border-slate-200 bg-white px-2 text-xs font-medium text-ink disabled:opacity-50"
              >
                {(Object.keys(ROLE_LABEL) as Role[]).map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
              </select>
            </div>
          ))}
        </div>
      </Panel>
    </>
  );
}

/* ========================= 5. Контроль исполнения ========================= */
export function ControlModule() {
  const { tickets, profileById, openTicket } = useData();
  const [f, setF] = useState<'active' | 'overdue' | 'all'>('active');
  const withDeadline = tickets.filter((t) => t.deadline && t.status !== 'Отклонено');
  const list = withDeadline
    .filter((t) => (f === 'all' ? true : f === 'overdue' ? isOverdue(t) : !t.completed_at && t.status !== 'Закрыта'))
    .sort((a, b) => a.deadline!.localeCompare(b.deadline!));
  const activeOverdue = withDeadline.filter((t) => isStaffActive(t) && isOverdue(t)).length;
  const lateDone = withDeadline.filter((t) => t.completed_at && isOverdue(t)).length;

  return (
    <>
      <PageTitle title="Контроль исполнения" subtitle="Мониторинг сроков с автоматическим расчётом просрочки (дедлайн vs фактическое время выполнения)." />
      <div className="mb-5 grid grid-cols-2 gap-4 xl:grid-cols-4">
        <KpiCard label="Задач со сроком" value={withDeadline.length} icon={<Timer />} />
        <KpiCard label="Просрочено сейчас" value={activeOverdue} icon={<AlarmClock />} accent="pink" />
        <KpiCard label="Выполнено с опозданием" value={lateDone} icon={<Hourglass />} accent="pink" />
        <KpiCard label="% просроченных" value={pct(withDeadline.filter((t) => isOverdue(t)).length, withDeadline.length)} icon={<Gauge />} />
      </div>
      <Panel
        title="Сроки исполнения"
        action={
          <Segmented
            value={f}
            onChange={setF}
            options={[
              { value: 'active', label: 'Активные' },
              { value: 'overdue', label: 'Просроченные' },
              { value: 'all', label: 'Все' },
            ]}
          />
        }
      >
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wide text-slate-400">
              <th className="py-2 font-semibold">Заявка</th>
              <th className="py-2 font-semibold">Статус</th>
              <th className="py-2 font-semibold">Исполнитель</th>
              <th className="py-2 font-semibold">Дедлайн</th>
              <th className="py-2 font-semibold">Прогресс срока</th>
              <th className="py-2 font-semibold">Просрочка</th>
              <th className="py-2 font-semibold">Причина задержки</th>
            </tr>
          </thead>
          <tbody>
            {list.map((t) => {
              const start = new Date(t.assigned_at ?? t.created_at).getTime();
              const end = new Date(t.deadline!).getTime();
              const cur = t.completed_at ? new Date(t.completed_at).getTime() : Date.now();
              const progress = Math.min(100, Math.max(0, ((cur - start) / Math.max(1, end - start)) * 100));
              const od = overdueMs(t);
              const dl = deadlineLabel(t.deadline, t.completed_at);
              return (
                <tr key={t.id} onClick={() => openTicket(t.id)} className="cursor-pointer border-t border-slate-100 hover:bg-sky-50/40">
                  <td className="max-w-[280px] py-3 pr-3">
                    <p className="truncate font-semibold text-ink">#{t.number} {t.title}</p>
                  </td>
                  <td className="py-3"><StatusBadge status={t.status} /></td>
                  <td className="whitespace-nowrap py-3 text-slate-600">{t.assignee_id ? profileById.get(t.assignee_id)?.full_name : '—'}</td>
                  <td className="whitespace-nowrap py-3 text-slate-600">{formatDateTime(t.deadline)}</td>
                  <td className="w-44 py-3 pr-3">
                    <div className="h-2 rounded-full bg-slate-100">
                      <div className={cn('h-2 rounded-full', od ? 'bg-rose-500' : progress > 75 ? 'bg-amber-400' : 'bg-sky-400')} style={{ width: `${od ? 100 : progress}%` }} />
                    </div>
                    <span className="text-xs text-slate-400">{dl.text}</span>
                  </td>
                  <td className={cn('whitespace-nowrap py-3 font-semibold', od ? 'text-rose-600' : 'text-emerald-600')}>{od ? formatDuration(od) : 'нет'}</td>
                  <td className="max-w-[200px] py-3 text-xs text-slate-500">{t.delay_reason ?? '—'}</td>
                </tr>
              );
            })}
            {!list.length && (
              <tr><td colSpan={7} className="py-10 text-center text-slate-400">Нет задач</td></tr>
            )}
          </tbody>
        </table>
      </Panel>
    </>
  );
}

/* =========================== 6. Обратная связь ============================ */
export function FeedbackModule() {
  const { feedback, ticketById, profileById, openTicket } = useData();
  const avg = feedback.length ? feedback.reduce((s, f) => s + f.rating, 0) / feedback.length : null;
  const [min, setMin] = useState<'all' | 'low' | 'high'>('all');
  const list = feedback.filter((f) => (min === 'all' ? true : min === 'low' ? f.rating <= 3 : f.rating >= 4));
  return (
    <>
      <PageTitle title="Обратная связь" subtitle="Оценки (1–5) и отзывы пользователей о выполненных заявках." />
      <div className="grid gap-6 xl:grid-cols-3">
        <Panel title="Средняя удовлетворённость">
          <div className="flex flex-col items-center py-4">
            <p className={cn('font-bold text-ink', avg === null ? 'text-xl text-slate-400' : 'text-5xl')}>{avg === null ? 'нет данных' : avg.toFixed(1)}</p>
            <div className="mt-2"><StarRating value={Math.round(avg ?? 0)} size={26} /></div>
            <p className="mt-2 text-sm text-slate-500">на основе {feedback.length} оценок</p>
          </div>
        </Panel>
        <Panel title="Распределение оценок" className="xl:col-span-2">
          <RatingChart feedback={feedback} />
        </Panel>
      </div>
      <Panel
        title="Отзывы"
        className="mt-6"
        action={
          <Segmented value={min} onChange={setMin} options={[{ value: 'all', label: 'Все' }, { value: 'high', label: '4–5 ★' }, { value: 'low', label: '1–3 ★' }]} />
        }
      >
        <div className="grid gap-3 md:grid-cols-2">
          {list.map((f) => {
            const t = ticketById.get(f.ticket_id);
            const a = profileById.get(f.author_id);
            const ex = t?.assignee_id ? profileById.get(t.assignee_id) : null;
            return (
              <button key={f.id} onClick={() => t && openTicket(t.id)} className="rounded-2xl border border-slate-100 p-4 text-left transition hover:border-sky-200">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-sm font-semibold text-ink"><Avatar profile={a} size={26} />{a?.full_name}</span>
                  <StarRating value={f.rating} size={16} />
                </div>
                <p className="mt-2 text-sm text-slate-700">{f.comment ? `«${f.comment}»` : <span className="text-slate-400">Без комментария</span>}</p>
                <p className="mt-2 text-xs text-slate-400">
                  {t ? `#${t.number} ${t.title}` : '—'} · исполнитель: {ex?.full_name ?? '—'} · {formatDateTime(f.created_at)}
                </p>
              </button>
            );
          })}
          {!list.length && <p className="text-sm text-slate-400">Отзывов нет</p>}
        </div>
      </Panel>
    </>
  );
}

/* ============================== 7. Аналитика ============================== */
export function AnalyticsModule() {
  const { tickets, feedback } = useData();
  const [type, setType] = useState<'all' | 'problem' | 'kaizen'>('all');
  const scoped = type === 'all' ? tickets : tickets.filter((t) => t.type === type);
  const scopedFb = feedback.filter((f) => scoped.some((t) => t.id === f.ticket_id));
  const kpis = computeKpis(scoped, scopedFb);

  return (
    <>
      <PageTitle
        title="Аналитика и KPI"
        subtitle="Показатели эффективности системы Kaizen. При нулевом знаменателе выводится «нет данных»."
        action={
          <Segmented value={type} onChange={setType} options={[{ value: 'all', label: 'Все' }, { value: 'problem', label: 'Проблемы' }, { value: 'kaizen', label: 'Kaizen' }]} />
        }
      />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 2xl:grid-cols-5">
        {kpis.map((k, i) => (
          <KpiCard key={k.label} label={k.label} value={k.value} hint={k.hint} icon={KPI_ICONS[i]} accent={i % 2 ? 'pink' : 'sky'} />
        ))}
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Panel title="Распределение по категориям"><CategoryChart tickets={scoped} /></Panel>
        <Panel title="Распределение по статусам"><StatusPie tickets={scoped} /></Panel>
        <Panel title="Динамика: подано и выполнено"><TrendChart tickets={scoped} /></Panel>
        <Panel title="Оценки пользователей"><RatingChart feedback={scopedFb} height={260} /></Panel>
      </div>
    </>
  );
}

/* =========================== 8. История операций ========================== */
export function AuditModule() {
  const { history, ticketById, profileById, openTicket } = useData();
  const [q, setQ] = useState('');
  const [actor, setActor] = useState('');
  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return [...history]
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .filter((h) => {
        const t = ticketById.get(h.ticket_id);
        return (
          (!actor || h.actor_id === actor) &&
          (!s || (t?.number.toLowerCase().includes(s) ?? false) || (t?.title.toLowerCase().includes(s) ?? false) || h.new_status.toLowerCase().includes(s))
        );
      });
  }, [history, q, actor, ticketById]);
  const actors = Array.from(new Set(history.map((h) => h.actor_id).filter((x): x is string => !!x)));

  function exportCsv() {
    const lines = [['Дата', 'Пользователь', 'Роль', 'Заявка', 'Было', 'Стало', 'Комментарий']];
    rows.forEach((h) => {
      const p = h.actor_id ? profileById.get(h.actor_id) : null;
      const t = ticketById.get(h.ticket_id);
      lines.push([new Date(h.created_at).toLocaleString('ru-RU'), p?.full_name ?? 'Система', p ? ROLE_LABEL[p.role] : '', t ? `#${t.number}` : '', h.old_status ?? '—', h.new_status, h.comment ?? '']);
    });
    const csv = '﻿' + lines.map((l) => l.map((c) => `"${c.replace(/"/g, '""')}"`).join(';')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = `kaizenpoint-audit-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  }

  return (
    <>
      <PageTitle
        title="История операций"
        subtitle="Полный аудит-лог: кто, когда и какой статус изменил."
        action={
          <button onClick={exportCsv} className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-ink hover:bg-slate-50">
            <Download className="h-4 w-4" /> Экспорт CSV
          </button>
        }
      />
      <Panel>
        <div className="mb-4 flex flex-wrap gap-2">
          <input className="h-10 min-w-[260px] flex-1 rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-sky-400" placeholder="Поиск: номер заявки, название, статус" value={q} onChange={(e) => setQ(e.target.value)} />
          <select className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm" value={actor} onChange={(e) => setActor(e.target.value)}>
            <option value="">Все пользователи</option>
            {actors.map((a) => <option key={a} value={a}>{profileById.get(a)?.full_name ?? a}</option>)}
          </select>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wide text-slate-400">
              <th className="py-2 font-semibold">Когда</th>
              <th className="py-2 font-semibold">Кто</th>
              <th className="py-2 font-semibold">Заявка</th>
              <th className="py-2 font-semibold">Изменение статуса</th>
              <th className="py-2 font-semibold">Комментарий</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((h) => {
              const p = h.actor_id ? profileById.get(h.actor_id) : null;
              const t = ticketById.get(h.ticket_id);
              return (
                <tr key={h.id} onClick={() => t && openTicket(t.id)} className="cursor-pointer border-t border-slate-100 hover:bg-sky-50/40">
                  <td className="whitespace-nowrap py-3 pr-4 text-slate-500">{formatDateTime(h.created_at)}</td>
                  <td className="whitespace-nowrap py-3 pr-4">
                    <span className="flex items-center gap-2">
                      <Avatar profile={p} size={24} />
                      <span>
                        <span className="block font-medium text-ink">{p?.full_name ?? 'Система'}</span>
                        <span className="text-xs text-slate-400">{p ? ROLE_LABEL[p.role] : ''}</span>
                      </span>
                    </span>
                  </td>
                  <td className="max-w-[240px] py-3 pr-4"><p className="truncate text-slate-700">#{t?.number} {t?.title}</p></td>
                  <td className="py-3 pr-4">
                    <span className="flex flex-wrap items-center gap-1.5">
                      {h.old_status ? <StatusBadge status={h.old_status} /> : <span className="text-xs text-slate-400">создание</span>}
                      <span className="text-slate-300">→</span>
                      <StatusBadge status={h.new_status} />
                    </span>
                  </td>
                  <td className="max-w-[260px] py-3 text-xs text-slate-500">{h.comment ?? '—'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!rows.length && <p className="py-10 text-center text-sm text-slate-400">Записей нет</p>}
      </Panel>
    </>
  );
}
