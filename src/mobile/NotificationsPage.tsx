import { BellOff, CheckCheck } from 'lucide-react';
import { useData } from '../context/DataContext';
import { Empty } from '../components/ui';
import { cn, timeAgo } from '../lib/utils';

export function NotificationsPage() {
  const { notifications, markRead, openTicket, unread } = useData();
  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h2 className="text-[22px] font-semibold text-ink">Уведомления</h2>
          <p className="text-sm text-slate-500">{unread ? `Непрочитанных: ${unread}` : 'Все прочитаны'}</p>
        </div>
        {unread > 0 && (
          <button
            onClick={() => void markRead(notifications.filter((n) => !n.is_read).map((n) => n.id))}
            className="inline-flex items-center gap-1.5 rounded-full bg-ice px-3 py-2 text-sm font-medium text-sky-600"
          >
            <CheckCheck className="h-4 w-4" /> Прочитать все
          </button>
        )}
      </div>
      <ul className="space-y-2">
        {notifications.map((n) => (
          <li key={n.id}>
            <button
              onClick={() => {
                if (!n.is_read) void markRead([n.id]);
                if (n.ticket_id) openTicket(n.ticket_id);
              }}
              className={cn('flex w-full gap-3 rounded-3xl p-4 text-left transition', n.is_read ? 'bg-white ring-1 ring-slate-100' : 'bg-sky-50')}
            >
              <span className={cn('mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full', n.is_read ? 'bg-slate-200' : 'bg-pink-500')} />
              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-ink">{n.title}</span>
                {n.body && <span className="mt-0.5 block text-sm text-slate-600">{n.body}</span>}
                <span className="mt-1 block text-xs text-slate-400">{timeAgo(n.created_at)}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {!notifications.length && <Empty icon={<BellOff className="h-6 w-6" />} title="Уведомлений нет" text="Здесь появятся изменения статусов ваших заявок." />}
    </div>
  );
}
