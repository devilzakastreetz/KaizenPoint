import { useState } from 'react';
import { Inbox } from 'lucide-react';
import { useMe } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { TicketCard } from '../components/TicketCard';
import { Empty, Segmented } from '../components/ui';
import { awaitsConfirmation, isFinished } from '../lib/workflow';

type F = 'all' | 'active' | 'confirm' | 'kaizen' | 'done';

export function MyTickets() {
  const me = useMe();
  const { tickets } = useData();
  const [f, setF] = useState<F>('all');
  const mine = tickets.filter((t) => t.author_id === me.id);
  const filters: Record<F, (typeof mine)[number][]> = {
    all: mine,
    active: mine.filter((t) => !isFinished(t)),
    confirm: mine.filter(awaitsConfirmation),
    kaizen: mine.filter((t) => t.type === 'kaizen'),
    done: mine.filter((t) => t.status === 'Закрыта' || t.status === 'Отклонено'),
  };
  const list = filters[f];

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-[22px] font-semibold text-ink">Мои обращения и статусы</h2>
        <p className="text-sm text-slate-500">Статусы обновляются в реальном времени</p>
      </div>
      <Segmented
        value={f}
        onChange={setF}
        options={[
          { value: 'all', label: 'Все', count: filters.all.length },
          { value: 'active', label: 'В работе', count: filters.active.length },
          { value: 'confirm', label: 'Ждут оценки', count: filters.confirm.length },
          { value: 'kaizen', label: 'Kaizen', count: filters.kaizen.length },
          { value: 'done', label: 'Закрытые', count: filters.done.length },
        ]}
      />
      <div className="space-y-2.5">
        {list.map((t) => <TicketCard key={t.id} ticket={t} showDeadline />)}
        {!list.length && <Empty icon={<Inbox className="h-6 w-6" />} title="Здесь пока пусто" />}
      </div>
    </div>
  );
}
