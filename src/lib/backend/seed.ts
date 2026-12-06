/**
 * Демонстрационные данные для локального демо-режима.
 * Совпадают с наполнением supabase/schema.sql.
 */
import type { AppNotification, Feedback, HistoryEntry, Priority, Profile, Snapshot, Status, Ticket, TicketType } from '../types';
import { applyStatusTimestamps } from '../workflow';

const P = (n: number) => `00000000-0000-4000-a000-00000000000${n}`;
export const IDS = { adm: P(1), stu: P(2), tch: P(3), e1: P(4), e2: P(5), e3: P(6), stu2: P(7) } as const;
type Key = keyof typeof IDS;

const H = 3_600_000;

export const SEED_PROFILES: Profile[] = [
  { id: IDS.adm, full_name: 'Асель Ахметова', email: 'admin@kaizenpoint.kz', role: 'admin', position: 'Диспетчер деканата', department: 'Деканат ВШЭБ', created_at: '' },
  { id: IDS.stu, full_name: 'Айгерим Нурланова', email: 'student@kaizenpoint.kz', role: 'user', position: 'Студентка 3 курса, «Менеджмент»', department: 'ВШЭБ', created_at: '' },
  { id: IDS.tch, full_name: 'Бауыржан Омаров', email: 'teacher@kaizenpoint.kz', role: 'user', position: 'Ст. преподаватель кафедры менеджмента', department: 'ВШЭБ', created_at: '' },
  { id: IDS.e1, full_name: 'Ерлан Сейтказиев', email: 'staff@kaizenpoint.kz', role: 'staff', position: 'Инженер аудио-видеооборудования', department: 'Техслужба', created_at: '' },
  { id: IDS.e2, full_name: 'Марат Жумабеков', email: 'hoz@kaizenpoint.kz', role: 'staff', position: 'Мастер хозяйственной части', department: 'Хозотдел', created_at: '' },
  { id: IDS.e3, full_name: 'Динара Касымова', email: 'it@kaizenpoint.kz', role: 'staff', position: 'Системный администратор', department: 'IT-отдел', created_at: '' },
  { id: IDS.stu2, full_name: 'Дамир Абенов', email: 'student2@kaizenpoint.kz', role: 'user', position: 'Студент 2 курса, «Финансы»', department: 'ВШЭБ', created_at: '' },
];

type Step = [Key, Status, number, string?];

interface SeedTicket {
  number: string;
  type: TicketType;
  title: string;
  category: string;
  description: string;
  location?: string;
  solution?: string;
  expected_effect?: string;
  priority: Priority;
  author: Key;
  assignee?: Key;
  deadlineH?: number;
  before?: string;
  after?: string;
  report?: string;
  delay?: string;
  feasibility?: string;
  resources?: string;
  risks?: string;
  admin_comment?: string;
  rejection?: string;
  return_reason?: string;
  is_repeat?: boolean;
  path: Step[];
  feedback?: [number, string];
}

const SEED: SeedTicket[] = [
  {
    number: 'PRB-001', type: 'problem', title: 'Не работает проектор в аудитории 305', category: 'Аудитории и оборудование',
    description: 'Проектор не включается: индикатор мигает красным, на экран ничего не выводится. Вторую неделю лекции идут без презентаций.',
    location: 'ГУК, аудитория 305', solution: 'Проверить лампу проектора или заменить проектор', priority: 'high',
    author: 'stu', assignee: 'e1', deadlineH: 24, before: '/demo/projector-before.svg', delay: 'Ожидаем поставку лампы со склада', is_repeat: true,
    path: [['stu', 'Новая', 48, 'Заявка о проблеме создана'], ['adm', 'На рассмотрении', 47, 'Приоритет: высокий'], ['adm', 'Назначен исполнитель', 45, 'Исполнитель: Ерлан Сейтказиев'], ['e1', 'Принята в работу', 28, 'Диагностика: перегорела лампа']],
  },
  {
    number: 'PRB-002', type: 'problem', title: 'Протекает потолок в коридоре библиотеки', category: 'Инфраструктура и ремонт',
    description: 'После дождя с потолка капает вода прямо у читального зала, на полу лужа, рядом розетки.',
    location: 'Библиотека им. аль-Фараби, 2 этаж', priority: 'critical', author: 'stu2', assignee: 'e2', deadlineH: -24, before: '/demo/leak-before.svg',
    path: [['stu2', 'Новая', 96, 'Заявка о проблеме создана'], ['adm', 'На рассмотрении', 94, 'Критично: рядом розетки'], ['adm', 'Назначен исполнитель', 91, 'Исполнитель: Марат Жумабеков']],
  },
  {
    number: 'PRB-003', type: 'problem', title: 'Нет Wi-Fi в читальном зале', category: 'IT и цифровые сервисы',
    description: 'Сеть KazNU-WiFi видна, но не подключается: ошибка аутентификации у всех студентов.',
    location: 'Библиотека, читальный зал № 1', priority: 'medium', author: 'stu', assignee: 'e3', deadlineH: -240,
    before: '/demo/wifi-before.svg', after: '/demo/wifi-after.svg', report: 'Перезагружен контроллер точек доступа, обновлены сертификаты RADIUS.',
    path: [['stu', 'Новая', 288, 'Заявка о проблеме создана'], ['adm', 'Назначен исполнитель', 287, 'Исполнитель: Динара Касымова'], ['e3', 'Принята в работу', 286], ['e3', 'На проверке', 264, 'Перезагружен контроллер, обновлены сертификаты'], ['adm', 'Выполнена', 262, 'Отчёт принят'], ['stu', 'Закрыта', 240, 'Оценка: 5/5']],
    feedback: [5, 'Починили за сутки, всё работает. Спасибо!'],
  },
  {
    number: 'PRB-004', type: 'problem', title: 'Сломанные стулья в аудитории 112', category: 'Аудитории и оборудование',
    description: 'Шесть стульев со сломанными спинками, два шатаются — сидеть небезопасно.',
    location: 'ГУК, аудитория 112', solution: 'Заменить или отремонтировать стулья', priority: 'medium', author: 'tch', assignee: 'e2', deadlineH: 48,
    before: '/demo/chairs-before.svg', after: '/demo/chairs-after.svg', report: 'Заменены 6 стульев, 2 отремонтированы и закреплены.',
    path: [['tch', 'Новая', 72, 'Заявка о проблеме создана'], ['adm', 'На рассмотрении', 68], ['adm', 'Назначен исполнитель', 67, 'Исполнитель: Марат Жумабеков'], ['e2', 'Принята в работу', 48], ['e2', 'На проверке', 5, 'Заменены 6 стульев, 2 отремонтированы']],
  },
  {
    number: 'PRB-005', type: 'problem', title: 'Не работает кондиционер в аудитории 410', category: 'Аудитории и оборудование',
    description: 'Кондиционер не включается с пульта, в аудитории +29 °C во время занятий.',
    location: 'ГУК, аудитория 410', priority: 'medium', author: 'tch', before: '/demo/generic-before.svg',
    path: [['tch', 'Новая', 3, 'Заявка о проблеме создана']],
  },
  {
    number: 'PRB-006', type: 'problem', title: 'Скользкие ступени у главного входа', category: 'Безопасность',
    description: 'Гранитные ступени покрываются льдом, утром двое студентов упали. Нет противоскользящих накладок.',
    location: 'Главный вход ГУК', solution: 'Положить резиновые противоскользящие накладки', priority: 'high', author: 'stu2', before: '/demo/generic-before.svg',
    path: [['stu2', 'Новая', 24, 'Заявка о проблеме создана'], ['adm', 'На рассмотрении', 22, 'Согласуем закупку накладок']],
  },
  {
    number: 'PRB-007', type: 'problem', title: 'Не обновляется расписание в Univer', category: 'IT и цифровые сервисы',
    description: 'В системе Univer на неделю показывается старое расписание, переносы пар не отображаются.',
    location: 'Портал Univer (онлайн)', priority: 'high', author: 'stu', assignee: 'e3', deadlineH: -72,
    before: '/demo/generic-before.svg', after: '/demo/generic-after.svg', report: 'Исправлена синхронизация расписания с Univer, настроено автообновление каждые 15 минут.',
    path: [['stu', 'Новая', 144, 'Заявка о проблеме создана'], ['adm', 'На рассмотрении', 143], ['adm', 'Назначен исполнитель', 142, 'Исполнитель: Динара Касымова'], ['e3', 'Принята в работу', 141], ['e3', 'На проверке', 100, 'Исправлена синхронизация'], ['adm', 'Выполнена', 96, 'Отчёт принят, ждём подтверждения автора']],
  },
  {
    number: 'PRB-008', type: 'problem', title: 'Мигает изображение проектора в аудитории 305', category: 'Аудитории и оборудование',
    description: 'Изображение мигает и пропадает каждые несколько минут.', location: 'ГУК, аудитория 305', priority: 'medium',
    author: 'tch', assignee: 'e1', deadlineH: -42 * 24, before: '/demo/projector-before.svg', after: '/demo/projector-after.svg', report: 'Заменён VGA-кабель.',
    path: [['tch', 'Новая', 45 * 24, 'Заявка о проблеме создана'], ['adm', 'Назначен исполнитель', 1074, 'Исполнитель: Ерлан Сейтказиев'], ['e1', 'Принята в работу', 1056], ['e1', 'На проверке', 41 * 24, 'Заменён кабель'], ['adm', 'Выполнена', 40 * 24], ['tch', 'Закрыта', 39 * 24, 'Оценка: 3/5']],
    feedback: [3, 'Проблему решили, но долго — больше недели.'],
  },
  {
    number: 'PRB-009', type: 'problem', title: 'Не закрывается окно в аудитории 508', category: 'Инфраструктура и ремонт',
    description: 'Створка окна не закрывается, в аудитории сквозняк и холодно.', location: 'ГУК, аудитория 508', priority: 'medium',
    author: 'stu', assignee: 'e2', deadlineH: 24, before: '/demo/generic-before.svg', after: '/demo/generic-after.svg', report: 'Отрегулирована фурнитура окна.',
    return_reason: 'Окно по-прежнему не закрывается до конца, дует.',
    path: [['stu', 'Новая', 192, 'Заявка о проблеме создана'], ['adm', 'На рассмотрении', 190], ['adm', 'Назначен исполнитель', 188, 'Исполнитель: Марат Жумабеков'], ['e2', 'Принята в работу', 168], ['e2', 'На проверке', 144, 'Отрегулирована фурнитура'], ['adm', 'Выполнена', 120], ['stu', 'Возвращена на доработку', 96, 'Окно по-прежнему не закрывается до конца, дует.']],
  },
  {
    number: 'PRB-010', type: 'problem', title: 'Не работает микрофон в актовом зале', category: 'Аудитории и оборудование',
    description: 'Беспроводной микрофон на кафедре шипит и отключается, завтра в зале защита дипломов.', location: 'Актовый зал ГУК',
    priority: 'high', author: 'tch', assignee: 'e1', deadlineH: 48, before: '/demo/generic-before.svg',
    path: [['tch', 'Новая', 24, 'Заявка о проблеме создана'], ['adm', 'Назначен исполнитель', 22, 'Срочно: защита дипломов']],
  },
  {
    number: 'KZN-001', type: 'kaizen', title: 'QR-коды с расписанием на дверях аудиторий', category: 'Учебный процесс',
    description: 'Студенты тратят время на поиск свободных аудиторий и актуального расписания.', location: 'ГУК, все этажи',
    solution: 'Разместить на дверях аудиторий QR-коды, ведущие на актуальное расписание аудитории в Univer.',
    expected_effect: 'Экономия 5–10 минут в день на студента, меньше опозданий и вопросов в деканат.', priority: 'medium',
    author: 'stu', assignee: 'e3', deadlineH: 120,
    feasibility: 'Высокая: расписание уже есть в Univer, нужны только ссылки и наклейки.', resources: 'Принтер, ламинированные наклейки (120 шт.), ~25 000 ₸, 2 рабочих дня IT-отдела.',
    risks: 'Порча наклеек; неактуальные ссылки при смене расписания.', admin_comment: 'Одобрено: пилот на 3 этаже ГУК, затем масштабирование.',
    path: [['stu', 'Новая', 240, 'Kaizen-предложение подано'], ['adm', 'На рассмотрении', 235], ['adm', 'Одобрено', 216, 'Пилот на 3 этаже ГУК'], ['e3', 'Запланировано', 192, 'План: печать и наклейка за 2 дня'], ['e3', 'На этапе внедрения', 168]],
  },
  {
    number: 'KZN-002', type: 'kaizen', title: 'Электронная очередь в деканат', category: 'Учебный процесс',
    description: 'В дни сессии у деканата очередь 30–40 минут.', location: 'Деканат ВШЭБ',
    solution: 'Запись на приём через Telegram-бота с выбором временного слота.', expected_effect: 'Сокращение ожидания до 5 минут, равномерная нагрузка на сотрудников.',
    priority: 'medium', author: 'tch', path: [['tch', 'Новая', 5, 'Kaizen-предложение подано']],
  },
  {
    number: 'KZN-003', type: 'kaizen', title: 'Станции зарядки телефонов в библиотеке', category: 'Кампус и благоустройство',
    description: 'В читальных залах мало розеток, студенты занимают места у стен.', location: 'Библиотека им. аль-Фараби',
    solution: 'Установить 4 зарядные станции с USB-C/Lightning на столах.', expected_effect: 'Комфорт для 200+ студентов в день, свободные проходы.',
    priority: 'low', author: 'stu2', assignee: 'e2', deadlineH: 14 * 24,
    feasibility: 'Средняя: нужна закупка оборудования.', resources: 'Закупка 4 станций (~180 000 ₸), монтаж — Хозотдел.', risks: 'Кража кабелей; нагрузка на электросеть.', admin_comment: 'Одобрено в рамках бюджета на благоустройство.',
    path: [['stu2', 'Новая', 168, 'Kaizen-предложение подано'], ['adm', 'На рассмотрении', 144], ['adm', 'Одобрено', 120, 'В рамках бюджета'], ['e2', 'Запланировано', 96, 'Закупка через 2 недели']],
  },
  {
    number: 'KZN-004', type: 'kaizen', title: 'Раздельный сбор отходов на кампусе', category: 'Кампус и благоустройство',
    description: 'Весь мусор на кампусе выбрасывается в общие урны.', location: 'Кампус КазНУ',
    solution: 'Поставить контейнеры для пластика, бумаги и стекла у корпусов.', expected_effect: 'До 30 % отходов на переработку, экологичный имидж университета.',
    priority: 'medium', author: 'stu2', assignee: 'e2', deadlineH: -12 * 24, after: '/demo/generic-after.svg', report: 'Установлено 12 контейнеров у 4 корпусов.',
    feasibility: 'Высокая.', resources: 'Контейнеры от городского оператора бесплатно.', risks: 'Неправильная сортировка в первые недели.', admin_comment: 'Одобрено.',
    path: [['stu2', 'Новая', 720, 'Kaizen-предложение подано'], ['adm', 'Одобрено', 672], ['e2', 'Запланировано', 648], ['e2', 'На этапе внедрения', 624], ['e2', 'На проверке', 264, 'Установлено 12 контейнеров'], ['adm', 'Внедрено', 240], ['stu2', 'Закрыта', 192, 'Оценка: 5/5']],
    feedback: [5, 'Контейнеры стоят у всех корпусов, студенты пользуются.'],
  },
  {
    number: 'KZN-005', type: 'kaizen', title: 'Бесплатная парковка для студентов на территории', category: 'Кампус и благоустройство',
    description: 'Студентам негде оставить машину.', location: 'Кампус КазНУ', solution: 'Выделить часть служебной парковки под студентов.',
    expected_effect: 'Удобство для студентов-автомобилистов.', priority: 'low', author: 'stu2',
    feasibility: 'Низкая.', resources: 'Нет свободных площадей.', risks: 'Конфликт с пожарными проездами.',
    rejection: 'Служебная парковка обеспечивает проезд спецтехники; свободных площадей нет. Рекомендуем использовать городскую парковку у ворот № 2.',
    path: [['stu2', 'Новая', 360, 'Kaizen-предложение подано'], ['adm', 'На рассмотрении', 336], ['adm', 'Отклонено', 312, 'Нет свободных площадей, пожарные проезды']],
  },
  {
    number: 'KZN-006', type: 'kaizen', title: 'Онлайн-бронирование переговорных комнат', category: 'IT и цифровые сервисы',
    description: 'Студенческие команды не могут заранее забронировать комнату для проектной работы.', location: 'Библиотека, 3 этаж',
    solution: 'Календарь бронирования в Univer с QR-подтверждением.', expected_effect: 'Прозрачная загрузка комнат, +40 % использования.',
    priority: 'medium', author: 'stu', path: [['stu', 'Новая', 48, 'Kaizen-предложение подано'], ['adm', 'На рассмотрении', 42, 'Оцениваем с IT-отделом']],
  },
  {
    number: 'KZN-007', type: 'kaizen', title: 'Система 5S в учебной лаборатории', category: 'Учебный процесс',
    description: 'В лаборатории беспорядок: инструменты лежат где попало, поиск занимает время.', location: 'Лаборатория 214',
    solution: 'Маркировка мест хранения, теневые доски для инструментов, чек-лист уборки.', expected_effect: 'Время подготовки к занятию −50 %, безопасность.',
    priority: 'medium', author: 'stu', assignee: 'e1', deadlineH: -48, after: '/demo/generic-after.svg', report: 'Размечены стеллажи, установлены 2 теневые доски, введён чек-лист.',
    feasibility: 'Высокая.', resources: 'Краска, маркировочная лента, 2 доски (~40 000 ₸).', risks: 'Поддержание порядка со временем.', admin_comment: 'Одобрено как пилот 5S.',
    path: [['stu', 'Новая', 480, 'Kaizen-предложение подано'], ['adm', 'На рассмотрении', 456], ['adm', 'Одобрено', 432, 'Пилот 5S'], ['e1', 'Запланировано', 408], ['e1', 'На этапе внедрения', 384], ['e1', 'На проверке', 48, 'Размечены стеллажи, теневые доски'], ['adm', 'Внедрено', 24, 'Отличный результат']],
  },
];

const SEED_NOTIFICATIONS: [Key, string, string, boolean, number][] = [
  ['stu', 'PRB-007', '#PRB-007 · Выполнена', false, 96],
  ['stu', 'KZN-007', '#KZN-007 · Внедрено', false, 24],
  ['stu', 'PRB-001', '#PRB-001 · Принята в работу', true, 28],
  ['stu', 'KZN-006', '#KZN-006 · На рассмотрении', true, 42],
  ['e1', 'PRB-010', 'Новая задача #PRB-010', false, 22],
  ['e2', 'PRB-009', '#PRB-009 · Возвращена на доработку', false, 96],
  ['adm', 'PRB-005', '#PRB-005 · Новая', false, 3],
  ['adm', 'KZN-002', '#KZN-002 · Новая', false, 5],
  ['adm', 'PRB-004', '#PRB-004 · На проверке', false, 5],
  ['adm', 'PRB-009', '#PRB-009 · Возвращена на доработку', true, 96],
];

export function buildSeed(): Snapshot & { seq: { prb: number; kzn: number; history: number; notification: number; feedback: number } } {
  const now = Date.now();
  const iso = (hAgo: number) => new Date(now - hAgo * H).toISOString();
  const tickets: Ticket[] = [];
  const history: HistoryEntry[] = [];
  const feedback: Feedback[] = [];
  const notifications: AppNotification[] = [];
  let hid = 1;

  SEED.forEach((s, idx) => {
    const id = `10000000-0000-4000-b000-${String(idx + 1).padStart(12, '0')}`;
    let t: Ticket = {
      id,
      number: s.number,
      type: s.type,
      title: s.title,
      category: s.category,
      description: s.description,
      location: s.location ?? null,
      solution: s.solution ?? null,
      expected_effect: s.expected_effect ?? null,
      priority: s.priority,
      status: 'Новая',
      author_id: IDS[s.author],
      assignee_id: s.assignee ? IDS[s.assignee] : null,
      deadline: s.deadlineH !== undefined ? new Date(now + s.deadlineH * H).toISOString() : null,
      photo_before_url: s.before ?? null,
      photo_after_url: s.after ?? null,
      report_comment: s.report ?? null,
      delay_reason: s.delay ?? null,
      feasibility: s.feasibility ?? null,
      resources: s.resources ?? null,
      risks: s.risks ?? null,
      admin_comment: s.admin_comment ?? null,
      rejection_reason: s.rejection ?? null,
      return_reason: s.return_reason ?? null,
      status_comment: null,
      is_repeat: !!s.is_repeat,
      created_at: iso(s.path[0][2]),
      updated_at: iso(s.path[0][2]),
      first_reaction_at: null,
      assigned_at: null,
      accepted_at: null,
      completed_at: null,
      closed_at: null,
    };
    let prev: Status | null = null;
    for (const [actor, status, hAgo, comment] of s.path) {
      const at = iso(hAgo);
      if (prev) t = applyStatusTimestamps(t, { ...t, status }, at);
      t.status = status;
      t.updated_at = at;
      history.push({ id: hid++, ticket_id: id, actor_id: IDS[actor], old_status: prev, new_status: status, comment: comment ?? null, created_at: at });
      prev = status;
    }
    tickets.push(t);
    if (s.feedback) {
      feedback.push({ id: feedback.length + 1, ticket_id: id, author_id: t.author_id, rating: s.feedback[0], comment: s.feedback[1], created_at: t.closed_at ?? t.updated_at });
    }
  });

  SEED_NOTIFICATIONS.forEach(([who, num, title, read, hAgo], i) => {
    const t = tickets.find((x) => x.number === num)!;
    notifications.push({ id: i + 1, user_id: IDS[who], ticket_id: t.id, title, body: t.title, is_read: read, created_at: iso(hAgo) });
  });

  const profiles = SEED_PROFILES.map((p) => ({ ...p, created_at: iso(24 * 60) }));
  tickets.sort((a, b) => b.created_at.localeCompare(a.created_at));

  return {
    profiles,
    tickets,
    history,
    notifications,
    feedback,
    seq: { prb: 10, kzn: 7, history: hid, notification: notifications.length + 1, feedback: feedback.length + 1 },
  };
}
