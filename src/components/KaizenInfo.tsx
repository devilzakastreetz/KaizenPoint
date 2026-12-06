import { Lightbulb, RefreshCcw, Star, Wrench } from 'lucide-react';

const STEPS = [
  { icon: <Wrench className="h-5 w-5" />, title: 'Сообщите о проблеме', text: 'Сломанный проектор, протечка, сбой Wi-Fi — фото и место за минуту.' },
  { icon: <Lightbulb className="h-5 w-5" />, title: 'Предложите улучшение', text: 'Kaizen — это маленькие шаги к лучшему каждый день. Ваша идея может изменить кампус.' },
  { icon: <RefreshCcw className="h-5 w-5" />, title: 'Следите за статусом', text: 'Администрация назначает исполнителя и срок, вы видите каждый шаг в реальном времени.' },
  { icon: <Star className="h-5 w-5" />, title: 'Оцените результат', text: 'Подтвердите выполнение или верните на доработку — так замыкается цикл PDCA.' },
];

export function KaizenInfo() {
  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-600">
        <b className="text-ink">Kaizen (改善)</b> — японская философия непрерывных улучшений: вместо редких больших реформ —
        постоянные небольшие изменения, которые предлагает каждый участник. Цикл <b>Plan → Do → Check → Act</b> реализован
        в KaizenPoint через статусы заявок.
      </p>
      <ol className="space-y-3">
        {STEPS.map((s, i) => (
          <li key={i} className="flex gap-3 rounded-2xl bg-ice p-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-pink-500">{s.icon}</span>
            <span>
              <span className="block font-semibold text-ink">{s.title}</span>
              <span className="block text-sm text-slate-500">{s.text}</span>
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
