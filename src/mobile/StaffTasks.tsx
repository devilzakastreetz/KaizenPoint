import { useState, type ReactNode } from 'react';
import { AlarmClock, CheckCircle2, ClipboardList, Hammer } from 'lucide-react';
import { useMe } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { TicketCard } from '../components/TicketCard';
import { Empty, Segmented } from '../components/ui';
import { cn } from '../lib/utils';
import { isCompleted, isOverdue, isStaffActive } from '../lib/workflow';
import { useMobile } from './MobileApp';

type F = 'new' | 'work' | 'review' | 'done';

export function StaffTasks() {
  const me = useMe();
  const { tickets } = useData();
  const { hidden } = useMobile();
  const mine = tickets.filter((t) => t.assignee_id === me.id);
  const groups: Record<F, typeof mine> = {
    new: mine.filter((t) => ['Назначен исполнитель', 'Одобрено', 'Запланировано'].includes(t.status)),
    work: mine.filter((t) => ['Принята в работу', 'На этапе внедрения', 'Возвращена на доработку'].includes(t.status)),
    review: mine.filter((t) => t.status === 'На проверке'),
    done: mine.filter((t) => isCompleted(t)),
  };
  const [f, setF] = useState<F>(groups.new.length ? 'new' : 'work');
  const overdue = mine.filter((t) => isStaffActive(t) && isOverdue(t)).length;
  const byDeadline = [...groups[f]].sort((a, b) => (a.deadline ?? '9').localeCompare(b.deadline ?? '9'));

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-[22px] font-semibold text-ink">Кабинет исполнителя</h2>
        <p className="text-sm text-slate-500">{me.department} · {me.position}</p>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <Kpi icon={<ClipboardList />} value={groups.new.length} label="Новые" hidden={hidden} />
        <Kpi icon={<Hammer />} value={groups.work.length} label="В работе" hidden={hidden} />
        <Kpi icon={<AlarmClock />} value={overdue} label="Просрочено" hidden={hidden} tone={overdue ? 'bad' : undefined} />
      </div>

      <Segmented
        value={f}
        onChange={setF}
        options={[
          { value: 'new', label: 'Назначенные', count: groups.new.length },
          { value: 'work', label: 'В работе', count: groups.work.length },
          { value: 'review', label: 'На проверке', count: groups.review.length },
          { value: 'done', label: 'Выполненные', count: groups.done.length },
        ]}
      />

      <div className="space-y-2.5">
        {byDeadline.map((t) => <TicketCard key={t.id} ticket={t} showDeadline />)}
        {!byDeadline.length && <Empty icon={<CheckCircle2 className="h-6 w-6" />} title="Задач нет" text="Новые задачи появятся здесь сразу после назначения." />}
      </div>
    </div>
  );
}

function Kpi({ icon, value, label, hidden, tone }: { icon: ReactNode; value: number; label: string; hidden: boolean; tone?: 'bad' }) {
  return (
    <div className={cn('rounded-3xl p-4 [&_svg]:h-5 [&_svg]:w-5', tone === 'bad' ? 'bg-rose-50 text-rose-600' : 'bg-ice text-sky-600')}>
      {icon}
      <p className={cn('mt-2 text-2xl font-bold', tone === 'bad' ? 'text-rose-600' : 'text-ink')}>{hidden ? '••' : value}</p>
      <p className="text-xs text-slate-500">{label}</p>
    </div>
  );
}
