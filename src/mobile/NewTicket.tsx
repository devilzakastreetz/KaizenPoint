import { useState } from 'react';
import { Lightbulb, Send, Wrench } from 'lucide-react';
import { useData } from '../context/DataContext';
import { CATEGORIES } from '../lib/constants';
import type { TicketType } from '../lib/types';
import { cn } from '../lib/utils';
import { Button, Field, PhotoInput, inputCls } from '../components/ui';

export function NewTicket({ initialType, onDone }: { initialType: TicketType; onDone: () => void }) {
  const data = useData();
  const [type, setType] = useState<TicketType>(initialType);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [solution, setSolution] = useState('');
  const [effect, setEffect] = useState('');
  const [photo, setPhoto] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [touched, setTouched] = useState(false);

  const isProblem = type === 'problem';
  const missing: string[] = [];
  if (!title.trim()) missing.push('название');
  if (!category) missing.push('категорию');
  if (!description.trim()) missing.push('описание');
  if (isProblem) {
    if (!location.trim()) missing.push('место/аудиторию');
    if (!photo) missing.push('фото');
  } else {
    if (!solution.trim()) missing.push('способ решения');
    if (!effect.trim()) missing.push('ожидаемый эффект');
  }

  async function submit() {
    setTouched(true);
    if (missing.length) return;
    setBusy(true);
    const t = await data.createTicket({
      type,
      title,
      category,
      description,
      location: location || null,
      solution: solution || null,
      expected_effect: effect || null,
      photo_before_url: photo,
    });
    setBusy(false);
    if (t) {
      data.openTicket(t.id);
      onDone();
    }
  }

  return (
    <div className="space-y-5">
      <h2 className="text-[22px] font-semibold text-ink">Новое обращение</h2>
      <div className="grid grid-cols-2 gap-2 rounded-full bg-ice p-1.5">
        {([
          ['problem', 'Проблема', <Wrench key="w" className="h-4 w-4" />],
          ['kaizen', 'Kaizen-идея', <Lightbulb key="l" className="h-4 w-4" />],
        ] as const).map(([v, label, icon]) => (
          <button
            key={v}
            onClick={() => setType(v)}
            className={cn(
              'inline-flex h-11 items-center justify-center gap-2 rounded-full text-sm font-semibold transition',
              type === v ? (v === 'problem' ? 'bg-sky-500 text-white shadow' : 'bg-pink-500 text-white shadow') : 'text-slate-500',
            )}
          >
            {icon} {label}
          </button>
        ))}
      </div>
      <p className="text-sm text-slate-500">
        {isProblem
          ? 'Сообщите о неисправности или неудобстве: диспетчер назначит исполнителя и срок.'
          : 'Предложите небольшое улучшение учебного процесса или кампуса — в духе Kaizen.'}
      </p>

      <Field label="Название" required>
        <input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120}
          placeholder={isProblem ? 'Например: Не работает проектор в 305' : 'Например: QR-коды с расписанием на дверях'} />
      </Field>
      <Field label="Категория" required>
        <select className={inputCls} value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">— выберите категорию —</option>
          {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
      </Field>
      <Field label="Описание" required>
        <textarea className={inputCls} rows={4} value={description} onChange={(e) => setDescription(e.target.value)}
          placeholder={isProblem ? 'Что случилось, как давно, кому мешает' : 'Какую проблему решает идея'} />
      </Field>
      <Field label="Место / аудитория" required={isProblem}>
        <input className={inputCls} value={location} onChange={(e) => setLocation(e.target.value)} placeholder="ГУК, аудитория 305" />
      </Field>
      {isProblem ? (
        <>
          <PhotoInput label="Фото проблемы" required value={photo} onUpload={async (f) => { const u = await data.uploadPhoto(f); if (u) setPhoto(u); }} />
          <Field label="Предлагаемый способ решения">
            <textarea className={inputCls} rows={2} value={solution} onChange={(e) => setSolution(e.target.value)} placeholder="Если знаете, как исправить" />
          </Field>
        </>
      ) : (
        <>
          <Field label="Способ решения" required>
            <textarea className={inputCls} rows={3} value={solution} onChange={(e) => setSolution(e.target.value)} placeholder="Что именно предлагаете сделать" />
          </Field>
          <Field label="Ожидаемый эффект" required>
            <textarea className={inputCls} rows={2} value={effect} onChange={(e) => setEffect(e.target.value)} placeholder="Экономия времени, денег, рост удобства…" />
          </Field>
          <PhotoInput label="Фото" value={photo} onUpload={async (f) => { const u = await data.uploadPhoto(f); if (u) setPhoto(u); }} />
        </>
      )}

      {touched && missing.length > 0 && (
        <p className="rounded-2xl bg-pink-50 px-4 py-3 text-sm text-pink-700">Заполните: {missing.join(', ')}.</p>
      )}

      <Button variant={isProblem ? 'primary' : 'pink'} size="lg" className="w-full" loading={busy} icon={<Send className="h-5 w-5" />} onClick={submit}>
        Отправить {isProblem ? 'заявку' : 'предложение'}
      </Button>
    </div>
  );
}
