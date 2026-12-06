import { useEffect, useState, type ReactNode } from 'react';
import { Bell, ChevronRight, CircleHelp, ClipboardCheck, Lightbulb, ListChecks, Plus, Sparkles, Wrench } from 'lucide-react';
import { useMe } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { TicketCard } from '../components/TicketCard';
import { Empty, Modal } from '../components/ui';
import { KaizenInfo } from '../components/KaizenInfo';
import { cn } from '../lib/utils';
import { awaitsConfirmation, isFinished } from '../lib/workflow';
import { useMobile } from './MobileApp';

const SLIDES = [
  { title: 'Kaizen каждый день:', text: 'маленькие улучшения делают большой университет', icon: <Sparkles className="h-9 w-9" /> },
  { title: 'Проблема за 1 минуту:', text: 'фото, место — и заявка уже у диспетчера', icon: <Wrench className="h-9 w-9" /> },
  { title: 'Ваш голос важен:', text: 'оцените результат и помогите улучшить сервис', icon: <ClipboardCheck className="h-9 w-9" /> },
];

export function UserHome() {
  const me = useMe();
  const { tickets } = useData();
  const { hidden, setTab, startNew } = useMobile();
  const [slide, setSlide] = useState(1);
  const [info, setInfo] = useState(false);

  useEffect(() => {
    const id = setInterval(() => setSlide((s) => (s + 1) % SLIDES.length), 5000);
    return () => clearInterval(id);
  }, []);

  const mine = tickets.filter((t) => t.author_id === me.id);
  const active = mine.filter((t) => !isFinished(t));
  const toConfirm = mine.filter(awaitsConfirmation);
  const kaizenCount = mine.filter((t) => t.type === 'kaizen').length;

  return (
    <div className="space-y-7">
      {/* Сводка — аналог «Saldo em conta» */}
      <button onClick={() => setTab('mine')} className="flex w-full items-center justify-between text-left">
        <span>
          <span className="block text-[22px] font-semibold text-ink">Мои обращения</span>
          {hidden ? (
            <span className="mt-1 flex gap-1.5">{[0, 1, 2, 3].map((i) => <span key={i} className="h-5 w-5 rounded-full bg-ink" />)}</span>
          ) : (
            <span className="mt-1 block text-[15px] text-slate-500">
              <b className="text-2xl text-ink">{active.length}</b> в работе · {mine.length - active.length} завершено · {kaizenCount} Kaizen-идей
            </span>
          )}
        </span>
        <ChevronRight className="h-6 w-6 text-slate-400" />
      </button>

      <div className="flex gap-3">
        <button onClick={() => startNew('kaizen')} className="inline-flex h-12 items-center gap-2 rounded-full bg-ice px-5 font-medium text-ink ring-1 ring-slate-100">
          <Lightbulb className="h-5 w-5 text-pink-500" /> Kaizen-идея <Plus className="h-5 w-5" />
        </button>
        <button onClick={() => startNew('problem')} aria-label="Сообщить о проблеме" className="flex h-12 w-12 items-center justify-center rounded-full bg-ice ring-1 ring-slate-100">
          <Wrench className="h-5 w-5 text-sky-600" />
        </button>
      </div>

      {/* Быстрые действия — круглые кнопки */}
      <div className="no-scrollbar -mx-5 flex gap-4 overflow-x-auto px-5">
        <Quick icon={<Wrench />} label="Сообщить о проблеме" onClick={() => startNew('problem')} />
        <Quick icon={<Lightbulb />} label="Kaizen-идея" onClick={() => startNew('kaizen')} badge="Новое" />
        <Quick icon={<ListChecks />} label="Мои статусы" onClick={() => setTab('mine')} />
        <Quick icon={<Bell />} label="Уведомления" onClick={() => setTab('notifications')} />
        <Quick icon={<CircleHelp />} label="Как это работает" onClick={() => setInfo(true)} />
      </div>

      <button
        onClick={() => setTab('mine')}
        className="flex w-full items-center gap-4 rounded-3xl bg-ice px-5 py-5 text-left font-medium text-ink"
      >
        <ClipboardCheck className="h-6 w-6" strokeWidth={1.75} />
        <span className="flex-1">Ждут моей оценки</span>
        {toConfirm.length > 0 && (
          <span className="rounded-full bg-pink-500 px-2.5 py-0.5 text-sm font-semibold text-white">{toConfirm.length}</span>
        )}
      </button>

      {/* Карусель */}
      <div className="rounded-3xl bg-ice px-5 pb-4 pt-6">
        <div className="flex min-h-[64px] items-center gap-4">
          <p className="flex-1 text-[15px] leading-relaxed text-ink">
            <b>{SLIDES[slide].title}</b> {SLIDES[slide].text}
          </p>
          <span className="text-pink-400">{SLIDES[slide].icon}</span>
        </div>
        <div className="mt-4 flex justify-center gap-2">
          {SLIDES.map((_, i) => (
            <button key={i} onClick={() => setSlide(i)} aria-label={`Слайд ${i + 1}`}
              className={cn('h-2 w-2 rounded-full transition', i === slide ? 'bg-ink' : 'bg-slate-300')} />
          ))}
        </div>
      </div>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-[20px] font-semibold text-ink">Последние обращения</h3>
          <button onClick={() => setTab('mine')} className="text-sm font-medium text-sky-600">Все</button>
        </div>
        <div className="space-y-2.5">
          {mine.slice(0, 4).map((t) => <TicketCard key={t.id} ticket={t} />)}
          {!mine.length && (
            <Empty icon={<Sparkles className="h-6 w-6" />} title="Пока нет обращений" text="Сообщите о проблеме или предложите идею — это займёт минуту." />
          )}
        </div>
      </section>

      <Modal open={info} onClose={() => setInfo(false)} title="Как это работает">
        <KaizenInfo />
      </Modal>
    </div>
  );
}

function Quick({ icon, label, onClick, badge }: { icon: ReactNode; label: string; onClick: () => void; badge?: string }) {
  return (
    <button onClick={onClick} className="flex w-[84px] shrink-0 flex-col items-center gap-2 text-center">
      <span className="relative flex h-[76px] w-[76px] items-center justify-center rounded-full bg-ice text-ink transition hover:bg-slate-100 [&_svg]:h-7 [&_svg]:w-7 [&_svg]:stroke-[1.75]">
        {icon}
        {badge && (
          <span className="absolute -bottom-1.5 rounded-lg bg-pink-500 px-2 py-0.5 text-[11px] font-bold text-white">{badge}</span>
        )}
      </span>
      <span className="text-[13px] font-medium leading-tight text-ink">{label}</span>
    </button>
  );
}
