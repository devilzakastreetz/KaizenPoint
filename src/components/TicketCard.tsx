import { ChevronRight, Clock, MapPin } from 'lucide-react';
import { useData } from '../context/DataContext';
import type { Ticket } from '../lib/types';
import { cn, deadlineLabel, timeAgo } from '../lib/utils';
import { isFinished } from '../lib/workflow';
import { TypeIcon } from './TicketDetail';
import { StatusBadge } from './ui';

export function TicketCard({ ticket: t, showDeadline }: { ticket: Ticket; showDeadline?: boolean }) {
  const { openTicket } = useData();
  const dl = deadlineLabel(t.deadline, t.completed_at);
  return (
    <button
      onClick={() => openTicket(t.id)}
      className="flex w-full items-center gap-3 rounded-3xl bg-ice p-4 text-left transition hover:bg-slate-100 active:scale-[0.99]"
    >
      <span className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-full', t.type === 'problem' ? 'bg-white text-sky-600' : 'bg-white text-pink-500')}>
        <TypeIcon type={t.type} className="h-5 w-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2 text-xs text-slate-400">
          <span className="font-semibold">#{t.number}</span>
          <span>· {timeAgo(t.created_at)}</span>
        </span>
        <span className="mt-0.5 block truncate text-[15px] font-semibold text-ink">{t.title}</span>
        <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
          <StatusBadge status={t.status} />
          {t.location && (
            <span className="inline-flex max-w-[160px] items-center gap-1 truncate text-xs text-slate-500">
              <MapPin className="h-3 w-3 shrink-0" />
              <span className="truncate">{t.location}</span>
            </span>
          )}
        </span>
        {showDeadline && t.deadline && !isFinished(t) && (
          <span
            className={cn(
              'mt-1.5 inline-flex items-center gap-1 text-xs font-medium',
              dl.tone === 'bad' && 'text-rose-600',
              dl.tone === 'warn' && 'text-amber-600',
              dl.tone === 'ok' && 'text-emerald-600',
            )}
          >
            <Clock className="h-3 w-3" /> {dl.text}
          </span>
        )}
      </span>
      <ChevronRight className="h-5 w-5 shrink-0 text-slate-300" />
    </button>
  );
}
