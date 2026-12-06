import { useState, type ReactNode } from 'react';
import {
  CalendarClock,
  CheckCheck,
  ClipboardCheck,
  Hourglass,
  PlayCircle,
  RotateCcw,
  Search,
  Send,
  ThumbsDown,
  ThumbsUp,
  UserPlus,
  CalendarCheck,
  Lock,
} from 'lucide-react';
import { useMe } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { CATEGORIES, PRIORITY_LABEL } from '../lib/constants';
import type { Priority, Ticket } from '../lib/types';
import { cn, toLocalInput } from '../lib/utils';
import { isStaffActive } from '../lib/workflow';
import { Button, Field, PhotoInput, StarRating, inputCls } from './ui';

type Mode = null | 'assign' | 'approve' | 'reject' | 'return' | 'report' | 'delay' | 'rate';

export function TicketActions({ ticket: t }: { ticket: Ticket }) {
  const me = useMe();
  const data = useData();
  const [mode, setMode] = useState<Mode>(null);
  const [busy, setBusy] = useState(false);

  const isProblem = t.type === 'problem';
  const isAdmin = me.role === 'admin';
  const isAssignee = me.role === 'staff' && t.assignee_id === me.id;
  const isAuthor = t.author_id === me.id;

  async function go(fn: () => Promise<boolean>) {
    setBusy(true);
    const ok = await fn();
    setBusy(false);
    if (ok) setMode(null);
  }

  const buttons: ReactNode[] = [];
  const btn = (key: string, node: ReactNode) => buttons.push(<span key={key}>{node}</span>);

  // ------------------------------- Администратор -------------------------------
  if (isAdmin) {
    if (t.status === 'Новая') {
      btn('review', (
        <Button variant="soft" icon={<Search className="h-4 w-4" />} loading={busy && mode === null}
          onClick={() => go(() => data.changeStatus(t, 'На рассмотрении', {}, 'Взято на рассмотрение'))}>
          Взять на рассмотрение
        </Button>
      ));
    }
    if (isProblem && ['Новая', 'На рассмотрении', 'Возвращена на доработку'].includes(t.status)) {
      btn('assign', (
        <Button icon={<UserPlus className="h-4 w-4" />} onClick={() => setMode('assign')}>
          {t.status === 'Возвращена на доработку' ? 'Переназначить исполнителя' : 'Назначить исполнителя'}
        </Button>
      ));
    }
    if (!isProblem && ['Новая', 'На рассмотрении'].includes(t.status)) {
      btn('approve', <Button variant="pink" icon={<ThumbsUp className="h-4 w-4" />} onClick={() => setMode('approve')}>Оценить и одобрить</Button>);
      btn('reject', <Button variant="danger" icon={<ThumbsDown className="h-4 w-4" />} onClick={() => setMode('reject')}>Отклонить</Button>);
    }
    if (!isProblem && ['Одобрено', 'Возвращена на доработку'].includes(t.status)) {
      btn('plan', (
        <Button icon={<CalendarCheck className="h-4 w-4" />} loading={busy}
          onClick={() => go(() => data.changeStatus(t, 'Запланировано', {}, 'Внедрение запланировано администратором'))}>
          Запланировать внедрение
        </Button>
      ));
    }
    if (t.status === 'На проверке') {
      btn('accept', (
        <Button variant="pink" icon={<CheckCheck className="h-4 w-4" />} loading={busy && mode === null}
          onClick={() => go(() => data.changeStatus(t, isProblem ? 'Выполнена' : 'Внедрено', {}, 'Отчёт принят'))}>
          Принять отчёт
        </Button>
      ));
      btn('return', <Button variant="danger" icon={<RotateCcw className="h-4 w-4" />} onClick={() => setMode('return')}>Вернуть на доработку</Button>);
    }
    if ((t.status === 'Выполнена' || t.status === 'Внедрено') && !isAuthor) {
      btn('close', (
        <Button variant="outline" icon={<Lock className="h-4 w-4" />} loading={busy}
          onClick={() => go(() => data.changeStatus(t, 'Закрыта', {}, 'Закрыта администратором'))}>
          Закрыть без оценки автора
        </Button>
      ));
    }
  }

  // --------------------------------- Исполнитель --------------------------------
  if (isAssignee) {
    if (t.status === 'Назначен исполнитель') {
      btn('take', (
        <Button variant="pink" icon={<PlayCircle className="h-4 w-4" />} loading={busy && mode === null}
          onClick={() => go(() => data.changeStatus(t, 'Принята в работу', {}, 'Исполнитель приступил к работе'))}>
          Принять в работу
        </Button>
      ));
    }
    if (t.status === 'Одобрено') {
      btn('plan', (
        <Button variant="pink" icon={<CalendarCheck className="h-4 w-4" />} loading={busy && mode === null}
          onClick={() => go(() => data.changeStatus(t, 'Запланировано', {}, 'Внедрение запланировано'))}>
          Запланировать внедрение
        </Button>
      ));
    }
    if (t.status === 'Запланировано') {
      btn('start', (
        <Button variant="pink" icon={<PlayCircle className="h-4 w-4" />} loading={busy && mode === null}
          onClick={() => go(() => data.changeStatus(t, 'На этапе внедрения', {}, 'Начато внедрение'))}>
          Начать внедрение
        </Button>
      ));
    }
    if (t.status === 'Возвращена на доработку') {
      btn('retake', (
        <Button variant="soft" icon={<PlayCircle className="h-4 w-4" />} loading={busy && mode === null}
          onClick={() => go(() => data.changeStatus(t, isProblem ? 'Принята в работу' : 'На этапе внедрения', {}, 'Повторно принято в работу'))}>
          Взять на доработку
        </Button>
      ));
    }
    if (['Принята в работу', 'На этапе внедрения', 'Возвращена на доработку'].includes(t.status)) {
      btn('report', <Button variant="pink" icon={<Send className="h-4 w-4" />} onClick={() => setMode('report')}>Отправить отчёт</Button>);
    }
    if (isStaffActive(t)) {
      btn('delay', <Button variant="outline" icon={<Hourglass className="h-4 w-4" />} onClick={() => setMode('delay')}>Причина задержки</Button>);
    }
  }

  // ------------------------------------ Автор -----------------------------------
  if (isAuthor && (t.status === 'Выполнена' || t.status === 'Внедрено')) {
    btn('rate', <Button variant="pink" icon={<ClipboardCheck className="h-4 w-4" />} onClick={() => setMode('rate')}>Подтвердить и оценить</Button>);
    btn('ret', <Button variant="danger" icon={<RotateCcw className="h-4 w-4" />} onClick={() => setMode('return')}>Вернуть на доработку</Button>);
  }

  if (!buttons.length) {
    return <p className="rounded-2xl bg-ice px-4 py-3 text-sm text-slate-500">{waitingHint(t)}</p>;
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">{buttons}</div>
      {mode === 'assign' && <AssignForm t={t} busy={busy} onCancel={() => setMode(null)} onSubmit={go} />}
      {mode === 'approve' && <ApproveForm t={t} busy={busy} onCancel={() => setMode(null)} onSubmit={go} />}
      {mode === 'reject' && <RejectForm t={t} busy={busy} onCancel={() => setMode(null)} onSubmit={go} />}
      {mode === 'return' && <ReturnForm t={t} busy={busy} onCancel={() => setMode(null)} onSubmit={go} />}
      {mode === 'report' && <ReportForm t={t} busy={busy} onCancel={() => setMode(null)} onSubmit={go} />}
      {mode === 'delay' && <DelayForm t={t} busy={busy} onCancel={() => setMode(null)} onSubmit={go} />}
      {mode === 'rate' && <RateForm t={t} busy={busy} onCancel={() => setMode(null)} onSubmit={go} />}
    </div>
  );
}

function waitingHint(t: Ticket): string {
  switch (t.status) {
    case 'Новая':
    case 'На рассмотрении':
      return 'Заявка ожидает рассмотрения администратором.';
    case 'Назначен исполнитель':
    case 'Одобрено':
    case 'Запланировано':
      return 'Ожидается, что исполнитель примет задачу в работу.';
    case 'Принята в работу':
    case 'На этапе внедрения':
    case 'Возвращена на доработку':
      return 'Исполнитель работает над задачей.';
    case 'На проверке':
      return 'Отчёт исполнителя на проверке у администратора.';
    case 'Выполнена':
    case 'Внедрено':
      return 'Ожидается подтверждение и оценка автора.';
    case 'Отклонено':
      return 'Предложение отклонено. Причина указана выше.';
    case 'Закрыта':
      return 'Заявка закрыта. Спасибо за участие в улучшении университета!';
  }
}

/* ================================== Формы ================================== */
interface FormProps {
  t: Ticket;
  busy: boolean;
  onCancel: () => void;
  onSubmit: (fn: () => Promise<boolean>) => Promise<void>;
}

function FormBox({ title, children, onCancel, busy, submitText, onSubmit, disabled, tone = 'primary' }: {
  title: string;
  children: ReactNode;
  onCancel: () => void;
  busy: boolean;
  submitText: string;
  onSubmit: () => void;
  disabled?: boolean;
  tone?: 'primary' | 'pink' | 'danger';
}) {
  return (
    <div className="space-y-4 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
      <p className="font-semibold text-ink">{title}</p>
      {children}
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onCancel} type="button">Отмена</Button>
        <Button variant={tone === 'danger' ? 'danger' : tone} loading={busy} disabled={disabled} onClick={onSubmit}>
          {submitText}
        </Button>
      </div>
    </div>
  );
}

function StaffSelect({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const { profiles, tickets } = useData();
  const staff = profiles.filter((p) => p.role === 'staff');
  return (
    <select className={inputCls} value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">— выберите исполнителя —</option>
      {staff.map((p) => {
        const load = tickets.filter((x) => x.assignee_id === p.id && isStaffActive(x)).length;
        return (
          <option key={p.id} value={p.id}>
            {p.full_name} · {p.department ?? 'Персонал'} · в работе: {load}
          </option>
        );
      })}
    </select>
  );
}

function PrioritySelect({ value, onChange }: { value: Priority; onChange: (v: Priority) => void }) {
  return (
    <select className={inputCls} value={value} onChange={(e) => onChange(e.target.value as Priority)}>
      {(Object.keys(PRIORITY_LABEL) as Priority[]).map((p) => (
        <option key={p} value={p}>{PRIORITY_LABEL[p]}</option>
      ))}
    </select>
  );
}

function AssignForm({ t, busy, onCancel, onSubmit }: FormProps) {
  const data = useData();
  const [category, setCategory] = useState(t.category);
  const [priority, setPriority] = useState<Priority>(t.priority);
  const [assignee, setAssignee] = useState(t.assignee_id ?? '');
  const [deadline, setDeadline] = useState(toLocalInput(t.deadline));
  const [comment, setComment] = useState('');
  const name = data.profileById.get(assignee)?.full_name;
  return (
    <FormBox
      title="Классификация и назначение"
      busy={busy}
      onCancel={onCancel}
      submitText="Назначить"
      disabled={!assignee || !deadline}
      onSubmit={() =>
        onSubmit(() =>
          data.changeStatus(
            t,
            'Назначен исполнитель',
            { category, priority, assignee_id: assignee, deadline: new Date(deadline).toISOString() },
            comment || `Исполнитель: ${name ?? '—'}`,
          ),
        )
      }
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Категория" required>
          <select className={inputCls} value={category} onChange={(e) => setCategory(e.target.value)}>
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </Field>
        <Field label="Приоритет" required>
          <PrioritySelect value={priority} onChange={setPriority} />
        </Field>
      </div>
      <Field label="Исполнитель" required>
        <StaffSelect value={assignee} onChange={setAssignee} />
      </Field>
      <Field label="Дедлайн" required>
        <input type="datetime-local" className={inputCls} value={deadline} onChange={(e) => setDeadline(e.target.value)} />
      </Field>
      <Field label="Комментарий для исполнителя">
        <input className={inputCls} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Например: срочно, до начала пар" />
      </Field>
    </FormBox>
  );
}

function ApproveForm({ t, busy, onCancel, onSubmit }: FormProps) {
  const data = useData();
  const [feasibility, setFeasibility] = useState(t.feasibility ?? '');
  const [resources, setResources] = useState(t.resources ?? '');
  const [risks, setRisks] = useState(t.risks ?? '');
  const [comment, setComment] = useState(t.admin_comment ?? '');
  const [priority, setPriority] = useState<Priority>(t.priority);
  const [assignee, setAssignee] = useState(t.assignee_id ?? '');
  const [deadline, setDeadline] = useState(toLocalInput(t.deadline ?? new Date(Date.now() + 14 * 86_400_000).toISOString()));
  const ok = feasibility.trim() && resources.trim() && risks.trim() && assignee && deadline;
  return (
    <FormBox
      title="Оценка Kaizen-предложения и одобрение"
      tone="pink"
      busy={busy}
      onCancel={onCancel}
      submitText="Одобрить и назначить"
      disabled={!ok}
      onSubmit={() =>
        onSubmit(() =>
          data.changeStatus(
            t,
            'Одобрено',
            {
              feasibility, resources, risks, priority,
              admin_comment: comment || null,
              assignee_id: assignee,
              deadline: new Date(deadline).toISOString(),
            },
            comment || 'Предложение одобрено',
          ),
        )
      }
    >
      <Field label="Целесообразность" required>
        <textarea className={inputCls} rows={2} value={feasibility} onChange={(e) => setFeasibility(e.target.value)} placeholder="Насколько предложение полезно и реализуемо" />
      </Field>
      <Field label="Необходимые ресурсы" required>
        <textarea className={inputCls} rows={2} value={resources} onChange={(e) => setResources(e.target.value)} placeholder="Бюджет, материалы, люди, время" />
      </Field>
      <Field label="Риски" required>
        <textarea className={inputCls} rows={2} value={risks} onChange={(e) => setRisks(e.target.value)} placeholder="Что может пойти не так" />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Исполнитель" required><StaffSelect value={assignee} onChange={setAssignee} /></Field>
        <Field label="Срок внедрения" required>
          <input type="datetime-local" className={inputCls} value={deadline} onChange={(e) => setDeadline(e.target.value)} />
        </Field>
      </div>
      <Field label="Приоритет" required><PrioritySelect value={priority} onChange={setPriority} /></Field>
      <Field label="Решение / комментарий администратора">
        <input className={inputCls} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Например: пилот на одном этаже" />
      </Field>
    </FormBox>
  );
}

function RejectForm({ t, busy, onCancel, onSubmit }: FormProps) {
  const data = useData();
  const [reason, setReason] = useState('');
  const [feasibility, setFeasibility] = useState(t.feasibility ?? '');
  const [resources, setResources] = useState(t.resources ?? '');
  const [risks, setRisks] = useState(t.risks ?? '');
  return (
    <FormBox
      title="Мотивированное отклонение"
      tone="danger"
      busy={busy}
      onCancel={onCancel}
      submitText="Отклонить"
      disabled={reason.trim().length < 10}
      onSubmit={() =>
        onSubmit(() =>
          data.changeStatus(
            t,
            'Отклонено',
            { rejection_reason: reason.trim(), feasibility: feasibility || null, resources: resources || null, risks: risks || null },
            reason.trim(),
          ),
        )
      }
    >
      <Field label="Причина отклонения" required hint="Минимум 10 символов — автор увидит этот комментарий">
        <textarea className={inputCls} rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Почему предложение не может быть реализовано" />
      </Field>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Целесообразность"><input className={inputCls} value={feasibility} onChange={(e) => setFeasibility(e.target.value)} /></Field>
        <Field label="Ресурсы"><input className={inputCls} value={resources} onChange={(e) => setResources(e.target.value)} /></Field>
        <Field label="Риски"><input className={inputCls} value={risks} onChange={(e) => setRisks(e.target.value)} /></Field>
      </div>
    </FormBox>
  );
}

function ReturnForm({ t, busy, onCancel, onSubmit }: FormProps) {
  const data = useData();
  const [reason, setReason] = useState('');
  return (
    <FormBox
      title="Вернуть на доработку"
      tone="danger"
      busy={busy}
      onCancel={onCancel}
      submitText="Вернуть"
      disabled={reason.trim().length < 5}
      onSubmit={() => onSubmit(() => data.changeStatus(t, 'Возвращена на доработку', { return_reason: reason.trim() }, reason.trim()))}
    >
      <Field label="Причина возврата" required>
        <textarea className={inputCls} rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Что именно не сделано или сделано не так" />
      </Field>
    </FormBox>
  );
}

function ReportForm({ t, busy, onCancel, onSubmit }: FormProps) {
  const data = useData();
  const [comment, setComment] = useState(t.status === 'Возвращена на доработку' ? '' : (t.report_comment ?? ''));
  const [photo, setPhoto] = useState<string | null>(null);
  const needPhoto = t.type === 'problem';
  return (
    <FormBox
      title="Отчёт об исполнении"
      tone="pink"
      busy={busy}
      onCancel={onCancel}
      submitText="Отправить на проверку"
      disabled={comment.trim().length < 5 || (needPhoto && !photo)}
      onSubmit={() =>
        onSubmit(() =>
          data.changeStatus(t, 'На проверке', { report_comment: comment.trim(), photo_after_url: photo ?? t.photo_after_url }, comment.trim()),
        )
      }
    >
      <Field label="Что сделано" required>
        <textarea className={inputCls} rows={3} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Опишите выполненные работы" />
      </Field>
      <PhotoInput
        label="Фото «после»"
        required={needPhoto}
        value={photo}
        onUpload={async (f) => {
          const url = await data.uploadPhoto(f);
          if (url) setPhoto(url);
        }}
      />
    </FormBox>
  );
}

function DelayForm({ t, busy, onCancel, onSubmit }: FormProps) {
  const data = useData();
  const [reason, setReason] = useState(t.delay_reason ?? '');
  return (
    <FormBox
      title="Причина задержки"
      busy={busy}
      onCancel={onCancel}
      submitText="Сохранить"
      disabled={reason.trim().length < 3}
      onSubmit={() => onSubmit(() => data.patchTicket(t, { delay_reason: reason.trim() }, 'Причина задержки сохранена'))}
    >
      <Field label="Почему задача задерживается" required>
        <textarea className={inputCls} rows={2} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Например: ожидаем поставку запчастей" />
      </Field>
    </FormBox>
  );
}

function RateForm({ t, busy, onCancel, onSubmit }: FormProps) {
  const data = useData();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const labels = ['', 'Очень плохо', 'Плохо', 'Нормально', 'Хорошо', 'Отлично'];
  return (
    <FormBox
      title="Оцените результат"
      tone="pink"
      busy={busy}
      onCancel={onCancel}
      submitText="Подтвердить выполнение"
      disabled={!rating}
      onSubmit={() => onSubmit(() => data.rateAndClose(t, rating, comment.trim()))}
    >
      <div className="flex flex-col items-center gap-2 py-2">
        <StarRating value={rating} onChange={setRating} size={38} />
        <span className={cn('text-sm font-medium', rating ? 'text-pink-600' : 'text-slate-400')}>
          {rating ? labels[rating] : 'Нажмите на звезду'}
        </span>
      </div>
      <Field label="Комментарий">
        <textarea className={inputCls} rows={2} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Что понравилось, что можно улучшить" />
      </Field>
      <p className="flex items-center gap-1.5 text-xs text-slate-400">
        <CalendarClock className="h-3.5 w-3.5" /> После подтверждения заявка будет закрыта
      </p>
    </FormBox>
  );
}
