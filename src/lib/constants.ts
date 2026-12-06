import type { Priority, Role, Status, TicketType } from './types';

export const APP_NAME = 'KaizenPoint';
export const UNIVERSITY = 'КазНУ им. аль-Фараби';

export const CATEGORIES = [
  'Учебный процесс',
  'Аудитории и оборудование',
  'IT и цифровые сервисы',
  'Инфраструктура и ремонт',
  'Кампус и благоустройство',
  'Безопасность',
  'Столовая и общежития',
] as const;

export const PROBLEM_FLOW: Status[] = [
  'Новая',
  'На рассмотрении',
  'Назначен исполнитель',
  'Принята в работу',
  'На проверке',
  'Выполнена',
  'Закрыта',
];

export const KAIZEN_FLOW: Status[] = [
  'Новая',
  'На рассмотрении',
  'Одобрено',
  'Запланировано',
  'На этапе внедрения',
  'На проверке',
  'Внедрено',
  'Закрыта',
];

export const ALL_STATUSES: Status[] = [
  'Новая',
  'На рассмотрении',
  'Назначен исполнитель',
  'Принята в работу',
  'Одобрено',
  'Отклонено',
  'Запланировано',
  'На этапе внедрения',
  'На проверке',
  'Выполнена',
  'Внедрено',
  'Закрыта',
  'Возвращена на доработку',
];

/** Статусы, в которых работа завершена (для расчёта просрочки) */
export const DONE_STATUSES: Status[] = ['Выполнена', 'Внедрено', 'Закрыта', 'Отклонено'];

/** Регламент переходов — зеркало таблицы public.workflow_transitions */
export const TRANSITIONS: { type: TicketType; from: Status; to: Status; role: Role }[] = [
  { type: 'problem', from: 'Новая', to: 'На рассмотрении', role: 'admin' },
  { type: 'problem', from: 'Новая', to: 'Назначен исполнитель', role: 'admin' },
  { type: 'problem', from: 'На рассмотрении', to: 'Назначен исполнитель', role: 'admin' },
  { type: 'problem', from: 'На проверке', to: 'Выполнена', role: 'admin' },
  { type: 'problem', from: 'На проверке', to: 'Возвращена на доработку', role: 'admin' },
  { type: 'problem', from: 'Возвращена на доработку', to: 'Назначен исполнитель', role: 'admin' },
  { type: 'problem', from: 'Выполнена', to: 'Закрыта', role: 'admin' },
  { type: 'problem', from: 'Назначен исполнитель', to: 'Принята в работу', role: 'staff' },
  { type: 'problem', from: 'Принята в работу', to: 'На проверке', role: 'staff' },
  { type: 'problem', from: 'Возвращена на доработку', to: 'Принята в работу', role: 'staff' },
  { type: 'problem', from: 'Возвращена на доработку', to: 'На проверке', role: 'staff' },
  { type: 'problem', from: 'Выполнена', to: 'Закрыта', role: 'user' },
  { type: 'problem', from: 'Выполнена', to: 'Возвращена на доработку', role: 'user' },
  { type: 'kaizen', from: 'Новая', to: 'На рассмотрении', role: 'admin' },
  { type: 'kaizen', from: 'Новая', to: 'Одобрено', role: 'admin' },
  { type: 'kaizen', from: 'Новая', to: 'Отклонено', role: 'admin' },
  { type: 'kaizen', from: 'На рассмотрении', to: 'Одобрено', role: 'admin' },
  { type: 'kaizen', from: 'На рассмотрении', to: 'Отклонено', role: 'admin' },
  { type: 'kaizen', from: 'Одобрено', to: 'Запланировано', role: 'admin' },
  { type: 'kaizen', from: 'На проверке', to: 'Внедрено', role: 'admin' },
  { type: 'kaizen', from: 'На проверке', to: 'Возвращена на доработку', role: 'admin' },
  { type: 'kaizen', from: 'Возвращена на доработку', to: 'Запланировано', role: 'admin' },
  { type: 'kaizen', from: 'Внедрено', to: 'Закрыта', role: 'admin' },
  { type: 'kaizen', from: 'Одобрено', to: 'Запланировано', role: 'staff' },
  { type: 'kaizen', from: 'Запланировано', to: 'На этапе внедрения', role: 'staff' },
  { type: 'kaizen', from: 'На этапе внедрения', to: 'На проверке', role: 'staff' },
  { type: 'kaizen', from: 'Возвращена на доработку', to: 'На этапе внедрения', role: 'staff' },
  { type: 'kaizen', from: 'Возвращена на доработку', to: 'На проверке', role: 'staff' },
  { type: 'kaizen', from: 'Внедрено', to: 'Закрыта', role: 'user' },
  { type: 'kaizen', from: 'Внедрено', to: 'Возвращена на доработку', role: 'user' },
];

export const STATUS_STYLE: Record<Status, string> = {
  'Новая': 'bg-sky-100 text-sky-700',
  'На рассмотрении': 'bg-indigo-50 text-indigo-600',
  'Назначен исполнитель': 'bg-violet-50 text-violet-600',
  'Принята в работу': 'bg-amber-50 text-amber-700',
  'Одобрено': 'bg-emerald-50 text-emerald-700',
  'Отклонено': 'bg-rose-100 text-rose-700',
  'Запланировано': 'bg-violet-50 text-violet-600',
  'На этапе внедрения': 'bg-amber-50 text-amber-700',
  'На проверке': 'bg-pink-100 text-pink-700',
  'Выполнена': 'bg-emerald-50 text-emerald-700',
  'Внедрено': 'bg-emerald-50 text-emerald-700',
  'Закрыта': 'bg-slate-100 text-slate-600',
  'Возвращена на доработку': 'bg-orange-100 text-orange-700',
};

export const PRIORITY_LABEL: Record<Priority, string> = {
  low: 'Низкий',
  medium: 'Средний',
  high: 'Высокий',
  critical: 'Критический',
};

export const PRIORITY_STYLE: Record<Priority, string> = {
  low: 'bg-slate-100 text-slate-600',
  medium: 'bg-sky-50 text-sky-700',
  high: 'bg-pink-100 text-pink-700',
  critical: 'bg-rose-600 text-white',
};

export const ROLE_LABEL: Record<Role, string> = {
  user: 'Пользователь',
  staff: 'Персонал',
  admin: 'Администратор',
};

export const ROLE_DESCRIPTION: Record<Role, string> = {
  user: 'Студент / Преподаватель',
  staff: 'Исполнитель / Техслужба / Хозотдел',
  admin: 'Руководство / Деканат / Диспетчер',
};

export const TYPE_LABEL: Record<TicketType, string> = {
  problem: 'Проблема',
  kaizen: 'Kaizen-предложение',
};

export const DEMO_PASSWORD = 'Kaizen2026!';

export const DEMO_ACCOUNTS: { role: Role; email: string; name: string; hint: string }[] = [
  { role: 'user', email: 'student@kaizenpoint.kz', name: 'Айгерим Нурланова', hint: 'Студентка 3 курса' },
  { role: 'staff', email: 'staff@kaizenpoint.kz', name: 'Ерлан Сейтказиев', hint: 'Техслужба' },
  { role: 'admin', email: 'admin@kaizenpoint.kz', name: 'Асель Ахметова', hint: 'Диспетчер деканата' },
];
