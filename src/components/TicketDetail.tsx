import { useState, type ReactNode } from 'react';
import { AlertTriangle, Check, Hourglass, Lightbulb, MapPin, Repeat2, TriangleAlert, Wrench, X, ZoomIn } from 'lucide-react';
import { useData } from '../context/DataContext';
import { TYPE_LABEL } from '../lib/constants';
import type { Ticket } from '../lib/types';
import { cn, deadlineLabel, formatDateTime, formatLong, photoUrl } from '../lib/utils';
import { flowFor } from '../lib/workflow';
import { TicketActions } from './TicketActions';
import { Avatar, Chip, PriorityBadge, StarRating, StatusBadge } from './ui';

export function TypeIcon({ type, className }: { type: Ticket['type']; className?: string }) {
  return type === 'problem' ? <Wrench className={className} /> : <Lightbulb className={className} />;
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="border-b border-slate-100 py-3.5 last:border-0">
      <p className="text-sm text-slate-500">{label}</p>
      <div className="mt-0.5 whitespace-pre-line text-[15px] font-medium text-ink">{children}</div>
    </div>
  );
}

function Progress({ t }: { t: Ticket }) {
  const flow = flowFor(t.type);
  const special = t.status === 'Возвращена на доработку' || t.status === 'Отклонено';
  const idx = flow.indexOf(t.status);
  return (
    <div>
      <div className="flex items-center gap-1">
        {flow.map((s, i) => (
          <div
            key={s}
            title={s}
            className={cn(
              'h-1.5 flex-1 rounded-full',
              special ? (t.status === 'Отклонено' && i < 3 ? 'bg-rose-300' : 'bg-slate-200') : i <= idx ? 'bg-gradient-to-r from-sky-400 to-pink-400' : 'bg-slate-200',
            )}
          />
        ))}
      </div>
      <p className="mt-1.5 text-xs text-slate-500">
        {special ? `Статус: ${t.status}` : `Этап ${idx + 1} из ${flow.length}: ${t.status}`}
      </p>
    </div>
  );
}

function Photo({ src, label }: { src: string; label: string }) {
  const [zoom, setZoom] = useState(false);
  return (
    <>
      <button onClick={() => setZoom(true)} className="group relative overflow-hidden rounded-2xl bg-slate-100 text-left">
        <img src={photoUrl(src)} alt={label} className="aspect-[4/3] w-full object-cover" />
        <span className="absolute left-2 top-2 rounded-full bg-white/90 px-2 py-0.5 text-xs font-semibold text-ink">{label}</span>
        <ZoomIn className="absolute bottom-2 right-2 h-5 w-5 text-white opacity-0 drop-shadow transition group-hover:opacity-100" />
      </button>
      {zoom && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/85 p-4" onClick={() => setZoom(false)}>
          <img src={photoUrl(src)} alt={label} className="max-h-full max-w-full rounded-xl" />
          <button className="absolute right-4 top-4 rounded-full bg-white/20 p-2 text-white" aria-label="Закрыть">
            <X className="h-6 w-6" />
          </button>
        </div>
      )}
    </>
  );
}

export function TicketDetail({ ticket: t, onClose }: { ticket: Ticket; onClose?: () => void }) {
  const { profileById, history, feedback } = useData();
  const author = profileById.get(t.author_id);
  const assignee = t.assignee_id ? profileById.get(t.assignee_id) : null;
  const events = history.filter((h) => h.ticket_id === t.id).sort((a, b) => a.created_at.localeCompare(b.created_at));
  const fb = feedback.filter((f) => f.ticket_id === t.id);
  const dl = deadlineLabel(t.deadline, t.completed_at);

  return (
    <div className="pb-6">
      {onClose && (
        <button onClick={onClose} className="-ml-2 mb-4 rounded-full p-2 text-slate-600 hover:bg-slate-100" aria-label="Закрыть">
          <X className="h-7 w-7" strokeWidth={1.75} />
        </button>
      )}

      <div className={cn('mb-5 flex h-20 w-20 items-center justify-center rounded-full', t.type === 'problem' ? 'bg-sky-50 text-sky-600' : 'bg-pink-50 text-pink-500')}>
        <TypeIcon type={t.type} className="h-8 w-8" />
      </div>

      <p className="mb-1 text-sm font-semibold tracking-wide text-slate-400">#{t.number}</p>
      <h2 className="text-[26px] font-bold leading-tight tracking-tight text-ink">{t.title}</h2>
      <p className="mt-3 text-[15px] text-slate-600">{formatLong(t.created_at)}</p>

      <div className="mt-4 flex flex-wrap gap-2">
        <StatusBadge status={t.status} className="px-2.5 py-1 text-sm" />
        <Chip className="px-2.5 py-1 text-sm">{TYPE_LABEL[t.type]}</Chip>
        <PriorityBadge priority={t.priority} />
        {t.is_repeat && (
          <Chip className="bg-amber-50 text-amber-700"><Repeat2 className="h-3 w-3" /> Повторное</Chip>
        )}
      </div>

      <div className="mt-5"><Progress t={t} /></div>

      {t.status === 'Отклонено' && t.rejection_reason && (
        <Callout tone="bad" icon={<TriangleAlert className="h-5 w-5" />} title="Причина отклонения">{t.rejection_reason}</Callout>
      )}
      {t.status === 'Возвращена на доработку' && t.return_reason && (
        <Callout tone="warn" icon={<AlertTriangle className="h-5 w-5" />} title="Возвращена на доработку">{t.return_reason}</Callout>
      )}
      {t.delay_reason && !['Закрыта', 'Выполнена', 'Внедрено'].includes(t.status) && (
        <Callout tone="warn" icon={<Hourglass className="h-5 w-5" />} title="Причина задержки">{t.delay_reason}</Callout>
      )}

      <div className="mt-6">
        <TicketActions ticket={t} />
      </div>

      {(t.photo_before_url || t.photo_after_url) && (
        <div className="mt-6 grid grid-cols-2 gap-3">
          {t.photo_before_url && <Photo src={t.photo_before_url} label="До" />}
          {t.photo_after_url && <Photo src={t.photo_after_url} label="После" />}
        </div>
      )}

      <div className="mt-4">
        <Row label="Описание">{t.description}</Row>
        {t.solution && <Row label={t.type === 'kaizen' ? 'Способ решения' : 'Предлагаемое решение'}>{t.solution}</Row>}
        {t.expected_effect && <Row label="Ожидаемый эффект">{t.expected_effect}</Row>}
        {t.location && (
          <Row label="Место / аудитория">
            <span className="inline-flex items-center gap-1.5"><MapPin className="h-4 w-4 text-pink-500" />{t.location}</span>
          </Row>
        )}
        <Row label="Категория">{t.category}</Row>
        <Row label="Автор">
          <span className="flex items-center gap-2">
            <Avatar profile={author} size={26} />
            {author?.full_name ?? '—'}
            <span className="text-sm font-normal text-slate-400">{author?.position}</span>
          </span>
        </Row>
        <Row label="Исполнитель">
          {assignee ? (
            <span className="flex items-center gap-2">
              <Avatar profile={assignee} size={26} />
              {assignee.full_name}
              <span className="text-sm font-normal text-slate-400">{assignee.department}</span>
            </span>
          ) : (
            <span className="text-slate-400">Не назначен</span>
          )}
        </Row>
        {t.deadline && (
          <Row label="Срок исполнения">
            {formatDateTime(t.deadline)}{' '}
            <span className={cn('ml-1 text-sm', dl.tone === 'bad' && 'text-rose-600', dl.tone === 'warn' && 'text-amber-600', dl.tone === 'ok' && 'text-emerald-600')}>
              · {dl.text}
            </span>
          </Row>
        )}
        {(t.feasibility || t.resources || t.risks || t.admin_comment) && (
          <div className="my-3 rounded-2xl bg-ice p-4">
            <p className="mb-2 text-sm font-semibold text-ink">Оценка администрации</p>
            <dl className="space-y-2 text-sm">
              {t.feasibility && <Def k="Целесообразность" v={t.feasibility} />}
              {t.resources && <Def k="Ресурсы" v={t.resources} />}
              {t.risks && <Def k="Риски" v={t.risks} />}
              {t.admin_comment && <Def k="Решение" v={t.admin_comment} />}
            </dl>
          </div>
        )}
        {t.report_comment && <Row label="Отчёт исполнителя">{t.report_comment}</Row>}
      </div>

      {fb.map((f) => (
        <div key={f.id} className="mt-3 rounded-2xl border border-pink-100 bg-pink-50/50 p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-ink">Оценка автора</p>
            <StarRating value={f.rating} size={18} />
          </div>
          {f.comment && <p className="mt-1.5 text-sm text-slate-600">«{f.comment}»</p>}
        </div>
      ))}

      <h3 className="mb-3 mt-7 text-lg font-semibold text-ink">История изменений</h3>
      <ol className="relative ml-2 border-l-2 border-slate-100">
        {events.map((h, i) => {
          const actor = h.actor_id ? profileById.get(h.actor_id) : null;
          const last = i === events.length - 1;
          return (
            <li key={h.id} className="mb-5 ml-5 last:mb-0">
              <span className={cn('absolute -left-[9px] flex h-4 w-4 items-center justify-center rounded-full ring-4 ring-white', last ? 'bg-pink-500' : 'bg-sky-400')}>
                {!last && <Check className="h-2.5 w-2.5 text-white" strokeWidth={3} />}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={h.new_status} />
                <span className="text-xs text-slate-400">{formatDateTime(h.created_at)}</span>
              </div>
              <p className="mt-1 text-sm text-slate-600">
                {actor?.full_name ?? 'Система'}
                {h.comment && <span className="text-slate-500"> — {h.comment}</span>}
              </p>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function Def({ k, v }: { k: string; v: string }) {
  return (
    <div>
      <dt className="text-slate-500">{k}</dt>
      <dd className="font-medium text-ink">{v}</dd>
    </div>
  );
}

function Callout({ tone, icon, title, children }: { tone: 'warn' | 'bad'; icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <div className={cn('mt-4 flex gap-3 rounded-2xl p-4', tone === 'bad' ? 'bg-rose-50 text-rose-800' : 'bg-amber-50 text-amber-900')}>
      <span className="mt-0.5 shrink-0">{icon}</span>
      <div>
        <p className="text-sm font-semibold">{title}</p>
        <p className="mt-0.5 text-sm">{children}</p>
      </div>
    </div>
  );
}

/** Полноэкранный лист с карточкой заявки (мобильный вид, как в референсе) */
export function TicketSheet() {
  const { openTicketId, openTicket, ticketById } = useData();
  const t = openTicketId ? ticketById.get(openTicketId) : null;
  if (!t) return null;
  return (
    <div className="fixed inset-0 z-40 flex justify-center bg-ink/40" onClick={() => openTicket(null)}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="sheet-in mt-[max(env(safe-area-inset-top),2.5rem)] w-full max-w-[480px] overflow-y-auto rounded-t-[28px] bg-white px-6 pt-5"
      >
        <TicketDetail ticket={t} onClose={() => openTicket(null)} />
      </div>
    </div>
  );
}
