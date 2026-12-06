import { useState } from 'react';
import { CheckCircle2, Inbox, Search } from 'lucide-react';
import { useData } from '../context/DataContext';
import { TicketCard } from '../components/TicketCard';
import { Empty, Segmented, inputCls } from '../components/ui';
import { isOverdue, isStaffActive } from '../lib/workflow';
import { useMobile } from './MobileApp';

export function AdminInbox() {
  const { tickets } = useData();
  const { hidden } = useMobile();
  const [f, setF] = useState<'problem' | 'kaizen'>('problem');
  const incoming = tickets.filter((t) => t.type === f && (t.status === 'Новая' || t.status === 'На рассмотрении'));
  const newCount = tickets.filter((t) => t.status === 'Новая').length;
  const reviewCount = tickets.filter((t) => t.status === 'На проверке').length;
  const overdue = tickets.filter((t) => isStaffActive(t) && isOverdue(t)).length;

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-[22px] font-semibold text-ink">Входящие заявки</h2>
        <p className="text-sm text-slate-500">Рассмотрите, классифицируйте и назначьте исполнителя</p>
      </div>
      <div className="grid grid-cols-3 gap-2 text-center">
        <Mini value={hidden ? '••' : newCount} label="новых" />
        <Mini value={hidden ? '••' : reviewCount} label="на проверке" pink />
        <Mini value={hidden ? '••' : overdue} label="просрочено" />
      </div>
      <Segmented
        value={f}
        onChange={setF}
        options={[
          { value: 'problem', label: 'Проблемы', count: tickets.filter((t) => t.type === 'problem' && ['Новая', 'На рассмотрении'].includes(t.status)).length },
          { value: 'kaizen', label: 'Kaizen-инициативы', count: tickets.filter((t) => t.type === 'kaizen' && ['Новая', 'На рассмотрении'].includes(t.status)).length },
        ]}
      />
      <div className="space-y-2.5">
        {incoming.map((t) => <TicketCard key={t.id} ticket={t} />)}
        {!incoming.length && <Empty icon={<Inbox className="h-6 w-6" />} title="Входящих нет" text="Все заявки рассмотрены." />}
      </div>
    </div>
  );
}

export function AdminReview() {
  const { tickets } = useData();
  const list = tickets.filter((t) => t.status === 'На проверке');
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-[22px] font-semibold text-ink">Проверка отчётов</h2>
        <p className="text-sm text-slate-500">Примите работу или верните на доработку</p>
      </div>
      <div className="space-y-2.5">
        {list.map((t) => <TicketCard key={t.id} ticket={t} showDeadline />)}
        {!list.length && <Empty icon={<CheckCircle2 className="h-6 w-6" />} title="Нет отчётов на проверке" />}
      </div>
    </div>
  );
}

export function AdminAll() {
  const { tickets } = useData();
  const [q, setQ] = useState('');
  const s = q.trim().toLowerCase();
  const list = tickets.filter(
    (t) => !s || t.title.toLowerCase().includes(s) || t.number.toLowerCase().includes(s) || (t.location ?? '').toLowerCase().includes(s),
  );
  return (
    <div className="space-y-4">
      <h2 className="text-[22px] font-semibold text-ink">Все заявки</h2>
      <div className="relative">
        <Search className="absolute left-4 top-3.5 h-5 w-5 text-slate-400" />
        <input className={inputCls + ' pl-12'} placeholder="Поиск по номеру, названию, месту" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <div className="space-y-2.5">
        {list.map((t) => <TicketCard key={t.id} ticket={t} showDeadline />)}
      </div>
    </div>
  );
}

function Mini({ value, label, pink }: { value: number | string; label: string; pink?: boolean }) {
  return (
    <div className={pink ? 'rounded-3xl bg-pink-50 p-3' : 'rounded-3xl bg-ice p-3'}>
      <p className={pink ? 'text-2xl font-bold text-pink-600' : 'text-2xl font-bold text-ink'}>{value}</p>
      <p className="text-xs text-slate-500">{label}</p>
    </div>
  );
}
