-- =====================================================================
--  KaizenPoint — цифровая система непрерывных улучшений (Kaizen)
--  КазНУ им. аль-Фараби · СРО № 4 «Менеджмент»
--
--  Полный скрипт: таблицы, справочник переходов статусов (регламент),
--  триггеры (номера, история, уведомления, валидация), RLS-политики,
--  Storage-бакет для фото, Realtime и демонстрационные данные.
--
--  Как выполнить: Supabase Dashboard → SQL Editor → New query →
--  вставить весь файл → Run. Повторный запуск пересоздаёт данные
--  в схеме public (демо-пользователи в auth не дублируются).
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------------
-- 0. Очистка (для повторного запуска)
-- ---------------------------------------------------------------------
drop trigger if exists on_auth_user_created on auth.users;
drop table if exists public.feedback cascade;
drop table if exists public.notifications cascade;
drop table if exists public.ticket_history cascade;
drop table if exists public.tickets cascade;
drop table if exists public.workflow_transitions cascade;
drop table if exists public.admin_devices cascade;
drop table if exists public.profiles cascade;
drop sequence if exists public.prb_seq;
drop sequence if exists public.kzn_seq;

-- ---------------------------------------------------------------------
-- 1. Таблицы
-- ---------------------------------------------------------------------
create table public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  full_name   text not null,
  email       text,
  role        text not null default 'user' check (role in ('user','staff','admin')),
  position    text,
  department  text,
  created_at  timestamptz not null default now()
);
comment on table public.profiles is 'Пользователи: user — студент/преподаватель, staff — исполнитель, admin — руководство/диспетчер';

create sequence public.prb_seq;
create sequence public.kzn_seq;

create table public.tickets (
  id                uuid primary key default gen_random_uuid(),
  number            text unique,
  type              text not null check (type in ('problem','kaizen')),
  title             text not null check (length(trim(title)) > 0),
  category          text not null,
  description       text not null check (length(trim(description)) > 0),
  location          text,
  solution          text,
  expected_effect   text,
  priority          text not null default 'medium' check (priority in ('low','medium','high','critical')),
  status            text not null default 'Новая' check (status in (
                      'Новая','На рассмотрении','Назначен исполнитель','Принята в работу',
                      'Одобрено','Отклонено','Запланировано','На этапе внедрения',
                      'На проверке','Выполнена','Внедрено','Закрыта','Возвращена на доработку')),
  author_id         uuid not null references public.profiles(id) on delete cascade,
  assignee_id       uuid references public.profiles(id) on delete set null,
  deadline          timestamptz,
  photo_before_url  text,
  photo_after_url   text,
  report_comment    text,
  delay_reason      text,
  feasibility       text,
  resources         text,
  risks             text,
  admin_comment     text,
  rejection_reason  text,
  return_reason     text,
  status_comment    text,
  is_repeat         boolean not null default false,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  first_reaction_at timestamptz,
  assigned_at       timestamptz,
  accepted_at       timestamptz,
  completed_at      timestamptz,
  closed_at         timestamptz,
  constraint problem_location_required check (type <> 'problem' or length(trim(coalesce(location,''))) > 0),
  constraint kaizen_fields_required    check (type <> 'kaizen' or (length(trim(coalesce(solution,''))) > 0 and length(trim(coalesce(expected_effect,''))) > 0)),
  constraint rejection_reason_required check (status <> 'Отклонено' or length(trim(coalesce(rejection_reason,''))) > 0)
);
create index tickets_author_idx   on public.tickets(author_id);
create index tickets_assignee_idx on public.tickets(assignee_id);
create index tickets_status_idx   on public.tickets(status);

create table public.ticket_history (
  id          bigint generated always as identity primary key,
  ticket_id   uuid not null references public.tickets(id) on delete cascade,
  actor_id    uuid references public.profiles(id) on delete set null,
  old_status  text,
  new_status  text not null,
  comment     text,
  created_at  timestamptz not null default now()
);
create index ticket_history_ticket_idx on public.ticket_history(ticket_id);

create table public.notifications (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references public.profiles(id) on delete cascade,
  ticket_id   uuid references public.tickets(id) on delete cascade,
  title       text not null,
  body        text,
  is_read     boolean not null default false,
  created_at  timestamptz not null default now()
);
create index notifications_user_idx on public.notifications(user_id, is_read);

create table public.feedback (
  id          bigint generated always as identity primary key,
  ticket_id   uuid not null references public.tickets(id) on delete cascade,
  author_id   uuid not null references public.profiles(id) on delete cascade,
  rating      int not null check (rating between 1 and 5),
  comment     text,
  created_at  timestamptz not null default now()
);

-- Регламент: разрешённые переходы статусов по ролям
create table public.workflow_transitions (
  type        text not null check (type in ('problem','kaizen')),
  from_status text not null,
  to_status   text not null,
  role        text not null check (role in ('user','staff','admin')),
  primary key (type, from_status, to_status, role)
);

insert into public.workflow_transitions (type, from_status, to_status, role) values
  -- Проблемы: администратор
  ('problem','Новая','На рассмотрении','admin'),
  ('problem','Новая','Назначен исполнитель','admin'),
  ('problem','На рассмотрении','Назначен исполнитель','admin'),
  ('problem','На проверке','Выполнена','admin'),
  ('problem','На проверке','Возвращена на доработку','admin'),
  ('problem','Возвращена на доработку','Назначен исполнитель','admin'),
  ('problem','Выполнена','Закрыта','admin'),
  -- Проблемы: исполнитель
  ('problem','Назначен исполнитель','Принята в работу','staff'),
  ('problem','Принята в работу','На проверке','staff'),
  ('problem','Возвращена на доработку','Принята в работу','staff'),
  ('problem','Возвращена на доработку','На проверке','staff'),
  -- Проблемы: автор
  ('problem','Выполнена','Закрыта','user'),
  ('problem','Выполнена','Возвращена на доработку','user'),
  -- Kaizen: администратор
  ('kaizen','Новая','На рассмотрении','admin'),
  ('kaizen','Новая','Одобрено','admin'),
  ('kaizen','Новая','Отклонено','admin'),
  ('kaizen','На рассмотрении','Одобрено','admin'),
  ('kaizen','На рассмотрении','Отклонено','admin'),
  ('kaizen','Одобрено','Запланировано','admin'),
  ('kaizen','На проверке','Внедрено','admin'),
  ('kaizen','На проверке','Возвращена на доработку','admin'),
  ('kaizen','Возвращена на доработку','Запланировано','admin'),
  ('kaizen','Внедрено','Закрыта','admin'),
  -- Kaizen: исполнитель
  ('kaizen','Одобрено','Запланировано','staff'),
  ('kaizen','Запланировано','На этапе внедрения','staff'),
  ('kaizen','На этапе внедрения','На проверке','staff'),
  ('kaizen','Возвращена на доработку','На этапе внедрения','staff'),
  ('kaizen','Возвращена на доработку','На проверке','staff'),
  -- Kaizen: автор
  ('kaizen','Внедрено','Закрыта','user'),
  ('kaizen','Внедрено','Возвращена на доработку','user');

-- ---------------------------------------------------------------------
-- 2. Вспомогательные функции
-- ---------------------------------------------------------------------
-- Приватная админ-панель: аккаунт администратора привязан к одному устройству.
-- Клиент отправляет заголовок x-device-id; права администратора действуют
-- только с привязанного устройства (компьютер ИЛИ смартфон).
create table if not exists public.admin_devices (
  user_id      uuid primary key references public.profiles(id) on delete cascade,
  device_id    text not null,
  device_label text,
  bound_at     timestamptz not null default now()
);
alter table public.admin_devices enable row level security;  -- политик нет: доступ только через функции ниже

create or replace function public.request_device() returns text
language sql stable set search_path = public as $$
  select nullif(coalesce(current_setting('request.headers', true), '')::json->>'x-device-id', '');
$$;

create or replace function public.admin_device_ok() returns boolean
language sql stable security definer set search_path = public as $$
  select case
    -- нет HTTP-заголовков (Realtime, SQL-консоль) — проверку выполняет следующий REST-запрос
    when coalesce(current_setting('request.headers', true), '') = '' then true
    else exists (select 1 from public.admin_devices d
                 where d.user_id = auth.uid() and d.device_id = public.request_device())
  end;
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select role = 'admin' from public.profiles where id = auth.uid()), false)
         and public.admin_device_ok();
$$;

-- Привязка: первое устройство, с которого вошёл админ, становится единственным.
-- Ответ: bound (привязано сейчас) | ok (это и есть привязанное) | denied | not_admin
create or replace function public.claim_admin_device(p_device text, p_label text default null)
returns text language plpgsql security definer set search_path = public as $$
declare cur text;
begin
  if not exists (select 1 from public.profiles where id = auth.uid() and role = 'admin') then
    return 'not_admin';
  end if;
  if coalesce(p_device, '') = '' or p_device is distinct from public.request_device() then
    return 'denied';
  end if;
  select device_id into cur from public.admin_devices where user_id = auth.uid();
  if cur is null then
    insert into public.admin_devices (user_id, device_id, device_label) values (auth.uid(), p_device, p_label);
    return 'bound';
  elsif cur = p_device then
    update public.admin_devices set device_label = coalesce(p_label, device_label) where user_id = auth.uid();
    return 'ok';
  end if;
  return 'denied';
end $$;

-- Отвязка возможна только с привязанного устройства
create or replace function public.release_admin_device(p_device text) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  delete from public.admin_devices
  where user_id = auth.uid() and device_id = p_device and p_device = public.request_device();
  return found;
end $$;

create or replace function public.admin_device_info() returns table(device_label text, bound_at timestamptz)
language sql stable security definer set search_path = public as $$
  select device_label, bound_at from public.admin_devices where user_id = auth.uid();
$$;

create or replace function public.is_seeding() returns boolean
language sql stable as $$
  select coalesce(current_setting('kaizen.seeding', true), '') = 'on';
$$;

-- Новый пользователь Auth → профиль (роль по умолчанию — user; роль меняет только админ)
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, email, role, position)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data->>'full_name',''), split_part(new.email,'@',1)),
    new.email,
    'user',
    nullif(new.raw_user_meta_data->>'position','')
  )
  on conflict (id) do nothing;
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Защита роли от самостоятельного изменения
create or replace function public.profiles_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    new.role := old.role;
  end if;
  return new;
end $$;

create trigger profiles_guard before update on public.profiles
  for each row execute function public.profiles_guard();

-- Рассылка уведомления
create or replace function public.notify(p_user uuid, p_ticket uuid, p_title text, p_body text)
returns void language sql security definer set search_path = public as $$
  insert into public.notifications (user_id, ticket_id, title, body)
  select p_user, p_ticket, p_title, p_body where p_user is not null;
$$;

-- ---------------------------------------------------------------------
-- 3. Триггеры заявок
-- ---------------------------------------------------------------------
-- 3.1 Перед вставкой: номер, статус «Новая», автор, признак повторного обращения
create or replace function public.tickets_before_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.number is null then
    if new.type = 'problem' then
      new.number := 'PRB-' || lpad(nextval('public.prb_seq')::text, 3, '0');
    else
      new.number := 'KZN-' || lpad(nextval('public.kzn_seq')::text, 3, '0');
    end if;
  end if;

  if public.is_seeding() then return new; end if;

  new.status      := 'Новая';
  new.assignee_id := null;
  new.deadline    := null;
  new.created_at  := now();
  new.updated_at  := now();
  if auth.uid() is not null then new.author_id := auth.uid(); end if;

  if new.type = 'problem' and coalesce(new.photo_before_url,'') = '' then
    raise exception 'Для заявки о проблеме обязательно фото';
  end if;

  -- Повторное обращение: та же категория и то же место за последние 90 дней
  if new.type = 'problem' and exists (
    select 1 from public.tickets t
    where t.type = 'problem'
      and t.category = new.category
      and lower(trim(t.location)) = lower(trim(new.location))
      and t.created_at > now() - interval '90 days'
  ) then
    new.is_repeat := true;
  end if;
  return new;
end $$;

create trigger tickets_before_insert before insert on public.tickets
  for each row execute function public.tickets_before_insert();

-- 3.2 После вставки: история + уведомление администраторам
create or replace function public.tickets_after_insert() returns trigger
language plpgsql security definer set search_path = public as $$
declare a record;
begin
  if public.is_seeding() then return new; end if;
  insert into public.ticket_history (ticket_id, actor_id, old_status, new_status, comment)
  values (new.id, new.author_id, null, new.status,
          case when new.type = 'problem' then 'Заявка о проблеме создана' else 'Kaizen-предложение подано' end);
  for a in select id from public.profiles where role = 'admin' and id <> new.author_id loop
    perform public.notify(a.id, new.id, '#' || new.number || ' · Новая', new.title);
  end loop;
  return new;
end $$;

create trigger tickets_after_insert after insert on public.tickets
  for each row execute function public.tickets_after_insert();

-- 3.3 Перед обновлением: регламент переходов, защита полей, отметки времени
create or replace function public.tickets_before_update() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  r   text;
begin
  new.updated_at := now();
  if public.is_seeding() then return new; end if;

  -- неизменяемые поля
  new.number     := old.number;
  new.type       := old.type;
  new.author_id  := old.author_id;
  new.created_at := old.created_at;

  if uid is not null then
    select role into r from public.profiles where id = uid;
    -- админ с непривязанного устройства действует как обычный пользователь
    if r = 'admin' and not public.admin_device_ok() then r := 'user'; end if;

    -- защита полей по ролям
    if r <> 'admin' then
      new.title := old.title; new.category := old.category; new.description := old.description;
      new.location := old.location; new.priority := old.priority;
      new.assignee_id := old.assignee_id; new.deadline := old.deadline;
      new.feasibility := old.feasibility; new.resources := old.resources; new.risks := old.risks;
      new.admin_comment := old.admin_comment; new.rejection_reason := old.rejection_reason;
      new.is_repeat := old.is_repeat; new.photo_before_url := old.photo_before_url;
    end if;
    if r = 'user' then
      new.report_comment := old.report_comment; new.photo_after_url := old.photo_after_url;
      new.delay_reason := old.delay_reason;
    end if;

    -- проверка перехода по регламенту
    if new.status is distinct from old.status then
      if not exists (
        select 1 from public.workflow_transitions w
        where w.type = old.type and w.from_status = old.status and w.to_status = new.status and w.role = r
      ) or (r = 'staff' and old.assignee_id is distinct from uid)
        or (r = 'user'  and old.author_id  is distinct from uid) then
        raise exception 'Недопустимый переход статуса «%» → «%» для роли %', old.status, new.status, r;
      end if;
    end if;
  end if;

  if new.status is distinct from old.status then
    if new.status = 'Возвращена на доработку' and coalesce(trim(new.return_reason),'') = '' then
      raise exception 'Укажите причину возврата на доработку';
    end if;
    if new.status in ('Назначен исполнитель','Одобрено') and new.assignee_id is null then
      raise exception 'Назначьте исполнителя';
    end if;
    if old.status = 'Новая' and new.first_reaction_at is null then new.first_reaction_at := now(); end if;
    if new.status in ('Назначен исполнитель','Одобрено') then new.assigned_at := now(); end if;
    if new.status in ('Принята в работу','На этапе внедрения') and new.accepted_at is null then new.accepted_at := now(); end if;
    if new.status in ('Выполнена','Внедрено') then new.completed_at := now(); end if;
    if new.status = 'Возвращена на доработку' then new.completed_at := null; end if;
    if new.status in ('Закрыта','Отклонено') then new.closed_at := now(); end if;
  end if;
  return new;
end $$;

create trigger tickets_before_update before update on public.tickets
  for each row execute function public.tickets_before_update();

-- 3.4 После обновления: история и уведомления участникам
create or replace function public.tickets_after_update() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  actor uuid := auth.uid();
  t     text;
  b     text;
  a     record;
begin
  if public.is_seeding() then return new; end if;

  -- смена исполнителя без смены статуса
  if new.assignee_id is distinct from old.assignee_id and new.status = old.status and new.assignee_id is not null then
    perform public.notify(new.assignee_id, new.id, 'Новая задача #' || new.number, new.title);
  end if;

  if new.status is not distinct from old.status then return new; end if;

  insert into public.ticket_history (ticket_id, actor_id, old_status, new_status, comment)
  values (new.id, actor, old.status, new.status, nullif(trim(coalesce(new.status_comment,'')),''));

  t := '#' || new.number || ' · ' || new.status;
  b := new.title || coalesce(' — ' || nullif(trim(new.status_comment),''), '');

  if new.author_id is distinct from actor then
    perform public.notify(new.author_id, new.id, t, b);
  end if;
  if new.assignee_id is not null and new.assignee_id is distinct from actor and new.assignee_id <> new.author_id then
    perform public.notify(new.assignee_id, new.id,
      case when new.status in ('Назначен исполнитель','Одобрено') then 'Новая задача #' || new.number else t end, b);
  end if;
  if new.status in ('На проверке','Возвращена на доработку','Закрыта') then
    for a in select id from public.profiles
             where role = 'admin' and id is distinct from actor and id <> new.author_id loop
      perform public.notify(a.id, new.id, t, b);
    end loop;
  end if;
  return new;
end $$;

create trigger tickets_after_update after update on public.tickets
  for each row execute function public.tickets_after_update();

-- Служебные функции нельзя вызывать напрямую через API (/rest/v1/rpc)
alter function public.is_seeding() set search_path = public;
revoke execute on function public.notify(uuid, uuid, text, text) from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.profiles_guard() from public, anon, authenticated;
revoke execute on function public.tickets_before_insert() from public, anon, authenticated;
revoke execute on function public.tickets_after_insert() from public, anon, authenticated;
revoke execute on function public.tickets_before_update() from public, anon, authenticated;
revoke execute on function public.tickets_after_update() from public, anon, authenticated;
revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;
revoke execute on function public.request_device() from public, anon;
revoke execute on function public.admin_device_ok() from public, anon;
revoke execute on function public.claim_admin_device(text, text) from public, anon;
revoke execute on function public.release_admin_device(text) from public, anon;
revoke execute on function public.admin_device_info() from public, anon;
grant execute on function public.request_device(), public.admin_device_ok(),public.claim_admin_device(text, text),
  public.release_admin_device(text), public.admin_device_info() to authenticated;

-- ---------------------------------------------------------------------
-- 4. RLS-политики
-- ---------------------------------------------------------------------
alter table public.profiles             enable row level security;
alter table public.tickets              enable row level security;
alter table public.ticket_history       enable row level security;
alter table public.notifications        enable row level security;
alter table public.feedback             enable row level security;
alter table public.workflow_transitions enable row level security;

-- profiles
create policy profiles_select on public.profiles for select to authenticated using (true);
create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid() or public.is_admin()) with check (id = auth.uid() or public.is_admin());

-- tickets: админ видит всё, автор — свои, исполнитель — назначенные
create policy tickets_select on public.tickets for select to authenticated
  using (public.is_admin() or author_id = auth.uid() or assignee_id = auth.uid());
create policy tickets_insert on public.tickets for insert to authenticated
  with check (author_id = auth.uid());
create policy tickets_update on public.tickets for update to authenticated
  using (public.is_admin() or author_id = auth.uid() or assignee_id = auth.uid());
create policy tickets_delete on public.tickets for delete to authenticated
  using (public.is_admin());

-- ticket_history: видна тем, кто видит заявку (запись — только триггерами)
create policy history_select on public.ticket_history for select to authenticated
  using (exists (select 1 from public.tickets t where t.id = ticket_id));

-- notifications: только свои
create policy notifications_select on public.notifications for select to authenticated using (user_id = auth.uid());
create policy notifications_update on public.notifications for update to authenticated using (user_id = auth.uid());
create policy notifications_delete on public.notifications for delete to authenticated using (user_id = auth.uid());

-- feedback: оценку ставит автор выполненной заявки
create policy feedback_select on public.feedback for select to authenticated
  using (public.is_admin() or author_id = auth.uid()
         or exists (select 1 from public.tickets t where t.id = ticket_id and t.assignee_id = auth.uid()));
create policy feedback_insert on public.feedback for insert to authenticated
  with check (author_id = auth.uid() and exists (
    select 1 from public.tickets t
    where t.id = ticket_id and t.author_id = auth.uid() and t.status in ('Выполнена','Внедрено')));

create policy transitions_select on public.workflow_transitions for select to authenticated using (true);

-- ---------------------------------------------------------------------
-- 5. Storage: бакет для фото «до» и «после»
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', true, 10485760, array['image/jpeg','image/png','image/webp','image/heic','image/gif'])
on conflict (id) do update set public = true;

drop policy if exists "kaizen_photos_read"   on storage.objects;
drop policy if exists "kaizen_photos_insert" on storage.objects;
drop policy if exists "kaizen_photos_delete" on storage.objects;
create policy "kaizen_photos_read"   on storage.objects for select using (bucket_id = 'photos');
create policy "kaizen_photos_insert" on storage.objects for insert to authenticated with check (bucket_id = 'photos');
create policy "kaizen_photos_delete" on storage.objects for delete to authenticated using (bucket_id = 'photos' and owner = auth.uid());

-- ---------------------------------------------------------------------
-- 6. Realtime
-- ---------------------------------------------------------------------
alter table public.tickets        replica identity full;
alter table public.notifications  replica identity full;
do $$
declare tbl text;
begin
  foreach tbl in array array['tickets','ticket_history','notifications','feedback','profiles'] loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', tbl);
    exception when duplicate_object then null;
    end;
  end loop;
end $$;

-- =====================================================================
-- 7. ДЕМОНСТРАЦИОННЫЕ ДАННЫЕ
--    Команда проекта: 1 администратор, 1 сотрудник (персонал), 2 пользователя.
--    Пароли в репозиторий не попадают: замените 'change-me-…' перед запуском
--    (или задайте пароли в Supabase → Authentication → Users).
-- =====================================================================
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
                        raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
                        confirmation_token, email_change, email_change_token_new, recovery_token)
select '00000000-0000-0000-0000-000000000000', u.id, 'authenticated', 'authenticated', u.email,
       extensions.crypt(u.pw, extensions.gen_salt('bf')), now(),
       '{"provider":"email","providers":["email"]}'::jsonb,
       jsonb_build_object('full_name', u.full_name), now(), now(), '', '', '', ''
from (values
  ('00000000-0000-4000-a000-000000000001'::uuid, 'sagynysh.rakhym@kaizenpoint.kz',  'Рахым Сағыныш',  'change-me-admin'),
  ('00000000-0000-4000-a000-000000000004'::uuid, 'akshalova.anelya@kaizenpoint.kz', 'Акшалова Анеля', 'change-me-staff'),
  ('00000000-0000-4000-a000-000000000002'::uuid, 'tolymkhan.assel@kaizenpoint.kz',  'Толымхан Асель', 'change-me-user1'),
  ('00000000-0000-4000-a000-000000000003'::uuid, 'pukayeva.alina@kaizenpoint.kz',   'Пукаева Алина',  'change-me-user2')
) as u(id, email, full_name, pw)
on conflict (id) do nothing;

insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
select gen_random_uuid(), u.id, u.id::text,
       jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true),
       'email', now(), now(), now()
from auth.users u
where u.id::text like '00000000-0000-4000-a000-00000000000%'
  and not exists (select 1 from auth.identities i where i.user_id = u.id and i.provider = 'email');

insert into public.profiles (id, full_name, email, role, position, department) values
  ('00000000-0000-4000-a000-000000000001', 'Рахым Сағыныш',  'sagynysh.rakhym@kaizenpoint.kz',  'admin', 'Диспетчер деканата',              'Деканат ВШЭБ'),
  ('00000000-0000-4000-a000-000000000004', 'Акшалова Анеля', 'akshalova.anelya@kaizenpoint.kz', 'staff', 'Инженер технической службы',      'Техслужба'),
  ('00000000-0000-4000-a000-000000000002', 'Толымхан Асель', 'tolymkhan.assel@kaizenpoint.kz',  'user',  'Студентка 3 курса, «Менеджмент»', 'ВШЭБ'),
  ('00000000-0000-4000-a000-000000000003', 'Пукаева Алина',  'pukayeva.alina@kaizenpoint.kz',   'user',  'Студентка 3 курса, «Маркетинг»',  'ВШЭБ')
on conflict (id) do update set full_name = excluded.full_name, email = excluded.email, role = excluded.role,
  position = excluded.position, department = excluded.department;

-- Демо-заявки вставляются без триггеров (история задаётся явно)
set kaizen.seeding = 'on';

with ids as (
  select '00000000-0000-4000-a000-000000000001'::uuid as adm,
         '00000000-0000-4000-a000-000000000002'::uuid as stu,
         '00000000-0000-4000-a000-000000000003'::uuid as tch,
         '00000000-0000-4000-a000-000000000004'::uuid as e1,
         '00000000-0000-4000-a000-000000000004'::uuid as e2,
         '00000000-0000-4000-a000-000000000004'::uuid as e3,
         '00000000-0000-4000-a000-000000000003'::uuid as stu2
)
insert into public.tickets (number, type, title, category, description, location, solution, expected_effect, priority, status,
  author_id, assignee_id, deadline, photo_before_url, photo_after_url, report_comment, delay_reason,
  feasibility, resources, risks, admin_comment, rejection_reason, return_reason, is_repeat,
  created_at, first_reaction_at, assigned_at, accepted_at, completed_at, closed_at)
select v.* from ids, lateral (values
  -- ПРОБЛЕМЫ ----------------------------------------------------------
  ('PRB-001','problem','Не работает проектор в аудитории 305','Аудитории и оборудование',
   'Проектор не включается: индикатор мигает красным, на экран ничего не выводится. Вторую неделю лекции идут без презентаций.',
   'ГУК, аудитория 305', 'Проверить лампу проектора или заменить проектор', null, 'high', 'Принята в работу',
   ids.stu, ids.e1, now() + interval '1 day', '/demo/projector-before.svg', null, null, 'Ожидаем поставку лампы со склада',
   null, null, null, null, null, null, true,
   now() - interval '2 days', now() - interval '47 hours', now() - interval '45 hours', now() - interval '28 hours', null::timestamptz, null::timestamptz),

  ('PRB-002','problem','Протекает потолок в коридоре библиотеки','Инфраструктура и ремонт',
   'После дождя с потолка капает вода прямо у читального зала, на полу лужа, рядом розетки.',
   'Библиотека им. аль-Фараби, 2 этаж', null, null, 'critical', 'Назначен исполнитель',
   ids.stu2, ids.e2, now() - interval '1 day', '/demo/leak-before.svg', null, null, null,
   null, null, null, null, null, null, false,
   now() - interval '4 days', now() - interval '94 hours', now() - interval '91 hours', null, null, null),

  ('PRB-003','problem','Нет Wi-Fi в читальном зале','IT и цифровые сервисы',
   'Сеть KazNU-WiFi видна, но не подключается: ошибка аутентификации у всех студентов.',
   'Библиотека, читальный зал № 1', null, null, 'medium', 'Закрыта',
   ids.stu, ids.e3, now() - interval '10 days', '/demo/wifi-before.svg', '/demo/wifi-after.svg',
   'Перезагружен контроллер точек доступа, обновлены сертификаты RADIUS.', null,
   null, null, null, null, null, null, false,
   now() - interval '12 days', now() - interval '287 hours', now() - interval '287 hours', now() - interval '286 hours', now() - interval '262 hours', now() - interval '240 hours'),

  ('PRB-004','problem','Сломанные стулья в аудитории 112','Аудитории и оборудование',
   'Шесть стульев со сломанными спинками, два шатаются — сидеть небезопасно.',
   'ГУК, аудитория 112', 'Заменить или отремонтировать стулья', null, 'medium', 'На проверке',
   ids.tch, ids.e2, now() + interval '2 days', '/demo/chairs-before.svg', '/demo/chairs-after.svg',
   'Заменены 6 стульев, 2 отремонтированы и закреплены.', null,
   null, null, null, null, null, null, false,
   now() - interval '3 days', now() - interval '68 hours', now() - interval '67 hours', now() - interval '48 hours', null, null),

  ('PRB-005','problem','Не работает кондиционер в аудитории 410','Аудитории и оборудование',
   'Кондиционер не включается с пульта, в аудитории +29 °C во время занятий.',
   'ГУК, аудитория 410', null, null, 'medium', 'Новая',
   ids.tch, null, null, '/demo/generic-before.svg', null, null, null,
   null, null, null, null, null, null, false,
   now() - interval '3 hours', null, null, null, null, null),

  ('PRB-006','problem','Скользкие ступени у главного входа','Безопасность',
   'Гранитные ступени покрываются льдом, утром двое студентов упали. Нет противоскользящих накладок.',
   'Главный вход ГУК', 'Положить резиновые противоскользящие накладки', null, 'high', 'На рассмотрении',
   ids.stu2, null, null, '/demo/generic-before.svg', null, null, null,
   null, null, null, null, null, null, false,
   now() - interval '1 day', now() - interval '22 hours', null, null, null, null),

  ('PRB-007','problem','Не обновляется расписание в Univer','IT и цифровые сервисы',
   'В системе Univer на неделю показывается старое расписание, переносы пар не отображаются.',
   'Портал Univer (онлайн)', null, null, 'high', 'Выполнена',
   ids.stu, ids.e3, now() - interval '3 days', '/demo/generic-before.svg', '/demo/generic-after.svg',
   'Исправлена синхронизация расписания с Univer, настроено автообновление каждые 15 минут.', null,
   null, null, null, null, null, null, false,
   now() - interval '6 days', now() - interval '143 hours', now() - interval '142 hours', now() - interval '141 hours', now() - interval '96 hours', null),

  ('PRB-008','problem','Мигает изображение проектора в аудитории 305','Аудитории и оборудование',
   'Изображение мигает и пропадает каждые несколько минут.',
   'ГУК, аудитория 305', null, null, 'medium', 'Закрыта',
   ids.tch, ids.e1, now() - interval '42 days', '/demo/projector-before.svg', '/demo/projector-after.svg',
   'Заменён VGA-кабель.', null,
   null, null, null, null, null, null, false,
   now() - interval '45 days', now() - interval '1077 hours', now() - interval '1074 hours', now() - interval '1056 hours', now() - interval '40 days', now() - interval '39 days'),

  ('PRB-009','problem','Не закрывается окно в аудитории 508','Инфраструктура и ремонт',
   'Створка окна не закрывается, в аудитории сквозняк и холодно.',
   'ГУК, аудитория 508', null, null, 'medium', 'Возвращена на доработку',
   ids.stu, ids.e2, now() + interval '1 day', '/demo/generic-before.svg', '/demo/generic-after.svg',
   'Отрегулирована фурнитура окна.', null,
   null, null, null, null, null, 'Окно по-прежнему не закрывается до конца, дует.', false,
   now() - interval '8 days', now() - interval '190 hours', now() - interval '188 hours', now() - interval '168 hours', null, null),

  ('PRB-010','problem','Не работает микрофон в актовом зале','Аудитории и оборудование',
   'Беспроводной микрофон на кафедре шипит и отключается, завтра в зале защита дипломов.',
   'Актовый зал ГУК', null, null, 'high', 'Назначен исполнитель',
   ids.tch, ids.e1, now() + interval '2 days', '/demo/generic-before.svg', null, null, null,
   null, null, null, null, null, null, false,
   now() - interval '1 day', now() - interval '23 hours', now() - interval '22 hours', null, null, null),

  -- KAIZEN-ПРЕДЛОЖЕНИЯ ------------------------------------------------
  ('KZN-001','kaizen','QR-коды с расписанием на дверях аудиторий','Учебный процесс',
   'Студенты тратят время на поиск свободных аудиторий и актуального расписания.',
   'ГУК, все этажи', 'Разместить на дверях аудиторий QR-коды, ведущие на актуальное расписание аудитории в Univer.',
   'Экономия 5–10 минут в день на студента, меньше опозданий и вопросов в деканат.', 'medium', 'На этапе внедрения',
   ids.stu, ids.e3, now() + interval '5 days', null, null, null, null,
   'Высокая: расписание уже есть в Univer, нужны только ссылки и наклейки.', 'Принтер, ламинированные наклейки (120 шт.), ~25 000 ₸, 2 рабочих дня IT-отдела.',
   'Порча наклеек; неактуальные ссылки при смене расписания.', 'Одобрено: пилот на 3 этаже ГУК, затем масштабирование.', null, null, false,
   now() - interval '10 days', now() - interval '235 hours', now() - interval '9 days', now() - interval '7 days', null, null),

  ('KZN-002','kaizen','Электронная очередь в деканат','Учебный процесс',
   'В дни сессии у деканата очередь 30–40 минут.',
   'Деканат ВШЭБ', 'Запись на приём через Telegram-бота с выбором временного слота.',
   'Сокращение ожидания до 5 минут, равномерная нагрузка на сотрудников.', 'medium', 'Новая',
   ids.tch, null, null, null, null, null, null,
   null, null, null, null, null, null, false,
   now() - interval '5 hours', null, null, null, null, null),

  ('KZN-003','kaizen','Станции зарядки телефонов в библиотеке','Кампус и благоустройство',
   'В читальных залах мало розеток, студенты занимают места у стен.',
   'Библиотека им. аль-Фараби', 'Установить 4 зарядные станции с USB-C/Lightning на столах.',
   'Комфорт для 200+ студентов в день, свободные проходы.', 'low', 'Запланировано',
   ids.stu2, ids.e2, now() + interval '14 days', null, null, null, null,
   'Средняя: нужна закупка оборудования.', 'Закупка 4 станций (~180 000 ₸), монтаж — Хозотдел.', 'Кража кабелей; нагрузка на электросеть.', 'Одобрено в рамках бюджета на благоустройство.', null, null, false,
   now() - interval '7 days', now() - interval '6 days', now() - interval '5 days', null, null, null),

  ('KZN-004','kaizen','Раздельный сбор отходов на кампусе','Кампус и благоустройство',
   'Весь мусор на кампусе выбрасывается в общие урны.',
   'Кампус КазНУ', 'Поставить контейнеры для пластика, бумаги и стекла у корпусов.',
   'До 30 % отходов на переработку, экологичный имидж университета.', 'medium', 'Закрыта',
   ids.stu2, ids.e2, now() - interval '12 days', null, '/demo/generic-after.svg', 'Установлено 12 контейнеров у 4 корпусов.', null,
   'Высокая.', 'Контейнеры от городского оператора бесплатно.', 'Неправильная сортировка в первые недели.', 'Одобрено.', null, null, false,
   now() - interval '30 days', now() - interval '29 days', now() - interval '28 days', now() - interval '26 days', now() - interval '10 days', now() - interval '8 days'),

  ('KZN-005','kaizen','Бесплатная парковка для студентов на территории','Кампус и благоустройство',
   'Студентам негде оставить машину.',
   'Кампус КазНУ', 'Выделить часть служебной парковки под студентов.',
   'Удобство для студентов-автомобилистов.', 'low', 'Отклонено',
   ids.stu2, null, null, null, null, null, null,
   'Низкая.', 'Нет свободных площадей.', 'Конфликт с пожарными проездами.', null,
   'Служебная парковка обеспечивает проезд спецтехники; свободных площадей нет. Рекомендуем использовать городскую парковку у ворот № 2.', null, false,
   now() - interval '15 days', now() - interval '14 days', null, null, null, now() - interval '13 days'),

  ('KZN-006','kaizen','Онлайн-бронирование переговорных комнат','IT и цифровые сервисы',
   'Студенческие команды не могут заранее забронировать комнату для проектной работы.',
   'Библиотека, 3 этаж', 'Календарь бронирования в Univer с QR-подтверждением.',
   'Прозрачная загрузка комнат, +40 % использования.', 'medium', 'На рассмотрении',
   ids.stu, null, null, null, null, null, null,
   null, null, null, null, null, null, false,
   now() - interval '2 days', now() - interval '42 hours', null, null, null, null),

  ('KZN-007','kaizen','Система 5S в учебной лаборатории','Учебный процесс',
   'В лаборатории беспорядок: инструменты лежат где попало, поиск занимает время.',
   'Лаборатория 214', 'Маркировка мест хранения, теневые доски для инструментов, чек-лист уборки.',
   'Время подготовки к занятию −50 %, безопасность.', 'medium', 'Внедрено',
   ids.stu, ids.e1, now() - interval '2 days', null, '/demo/generic-after.svg', 'Размечены стеллажи, установлены 2 теневые доски, введён чек-лист.', null,
   'Высокая.', 'Краска, маркировочная лента, 2 доски (~40 000 ₸).', 'Поддержание порядка со временем.', 'Одобрено как пилот 5S.', null, null, false,
   now() - interval '20 days', now() - interval '19 days', now() - interval '18 days', now() - interval '16 days', now() - interval '1 day', null)
) as v(number, type, title, category, description, location, solution, expected_effect, priority, status,
       author_id, assignee_id, deadline, photo_before_url, photo_after_url, report_comment, delay_reason,
       feasibility, resources, risks, admin_comment, rejection_reason, return_reason, is_repeat,
       created_at, first_reaction_at, assigned_at, accepted_at, completed_at, closed_at);

update public.tickets set updated_at = coalesce(closed_at, completed_at, accepted_at, assigned_at, first_reaction_at, created_at);

-- История статусов (аудит-лог) для демо-заявок
create or replace function pg_temp.h(num text, actor uuid, o text, n text, cmt text, at timestamptz) returns void
language sql as $$
  insert into public.ticket_history (ticket_id, actor_id, old_status, new_status, comment, created_at)
  select id, actor, o, n, cmt, at from public.tickets where number = num;
$$;

do $$
declare
  adm uuid := '00000000-0000-4000-a000-000000000001';
  stu uuid := '00000000-0000-4000-a000-000000000002';
  tch uuid := '00000000-0000-4000-a000-000000000003';
  e1  uuid := '00000000-0000-4000-a000-000000000004';
  e2  uuid := '00000000-0000-4000-a000-000000000004';
  e3  uuid := '00000000-0000-4000-a000-000000000004';
  s2  uuid := '00000000-0000-4000-a000-000000000003';
begin
  perform pg_temp.h('PRB-001', stu, null, 'Новая', 'Заявка о проблеме создана', now() - interval '2 days');
  perform pg_temp.h('PRB-001', adm, 'Новая', 'На рассмотрении', 'Приоритет: высокий', now() - interval '47 hours');
  perform pg_temp.h('PRB-001', adm, 'На рассмотрении', 'Назначен исполнитель', 'Исполнитель: Акшалова Анеля', now() - interval '45 hours');
  perform pg_temp.h('PRB-001', e1, 'Назначен исполнитель', 'Принята в работу', 'Диагностика: перегорела лампа', now() - interval '28 hours');

  perform pg_temp.h('PRB-002', s2, null, 'Новая', 'Заявка о проблеме создана', now() - interval '4 days');
  perform pg_temp.h('PRB-002', adm, 'Новая', 'На рассмотрении', 'Критично: рядом розетки', now() - interval '94 hours');
  perform pg_temp.h('PRB-002', adm, 'На рассмотрении', 'Назначен исполнитель', 'Исполнитель: Акшалова Анеля', now() - interval '91 hours');

  perform pg_temp.h('PRB-003', stu, null, 'Новая', 'Заявка о проблеме создана', now() - interval '12 days');
  perform pg_temp.h('PRB-003', adm, 'Новая', 'Назначен исполнитель', 'Исполнитель: Акшалова Анеля', now() - interval '287 hours');
  perform pg_temp.h('PRB-003', e3, 'Назначен исполнитель', 'Принята в работу', null, now() - interval '286 hours');
  perform pg_temp.h('PRB-003', e3, 'Принята в работу', 'На проверке', 'Перезагружен контроллер, обновлены сертификаты', now() - interval '264 hours');
  perform pg_temp.h('PRB-003', adm, 'На проверке', 'Выполнена', 'Отчёт принят', now() - interval '262 hours');
  perform pg_temp.h('PRB-003', stu, 'Выполнена', 'Закрыта', 'Оценка: 5/5', now() - interval '240 hours');

  perform pg_temp.h('PRB-004', tch, null, 'Новая', 'Заявка о проблеме создана', now() - interval '3 days');
  perform pg_temp.h('PRB-004', adm, 'Новая', 'На рассмотрении', null, now() - interval '68 hours');
  perform pg_temp.h('PRB-004', adm, 'На рассмотрении', 'Назначен исполнитель', 'Исполнитель: Акшалова Анеля', now() - interval '67 hours');
  perform pg_temp.h('PRB-004', e2, 'Назначен исполнитель', 'Принята в работу', null, now() - interval '48 hours');
  perform pg_temp.h('PRB-004', e2, 'Принята в работу', 'На проверке', 'Заменены 6 стульев, 2 отремонтированы', now() - interval '5 hours');

  perform pg_temp.h('PRB-005', tch, null, 'Новая', 'Заявка о проблеме создана', now() - interval '3 hours');

  perform pg_temp.h('PRB-006', s2, null, 'Новая', 'Заявка о проблеме создана', now() - interval '1 day');
  perform pg_temp.h('PRB-006', adm, 'Новая', 'На рассмотрении', 'Согласуем закупку накладок', now() - interval '22 hours');

  perform pg_temp.h('PRB-007', stu, null, 'Новая', 'Заявка о проблеме создана', now() - interval '6 days');
  perform pg_temp.h('PRB-007', adm, 'Новая', 'На рассмотрении', null, now() - interval '143 hours');
  perform pg_temp.h('PRB-007', adm, 'На рассмотрении', 'Назначен исполнитель', 'Исполнитель: Акшалова Анеля', now() - interval '142 hours');
  perform pg_temp.h('PRB-007', e3, 'Назначен исполнитель', 'Принята в работу', null, now() - interval '141 hours');
  perform pg_temp.h('PRB-007', e3, 'Принята в работу', 'На проверке', 'Исправлена синхронизация', now() - interval '100 hours');
  perform pg_temp.h('PRB-007', adm, 'На проверке', 'Выполнена', 'Отчёт принят, ждём подтверждения автора', now() - interval '96 hours');

  perform pg_temp.h('PRB-008', tch, null, 'Новая', 'Заявка о проблеме создана', now() - interval '45 days');
  perform pg_temp.h('PRB-008', adm, 'Новая', 'Назначен исполнитель', 'Исполнитель: Акшалова Анеля', now() - interval '1074 hours');
  perform pg_temp.h('PRB-008', e1, 'Назначен исполнитель', 'Принята в работу', null, now() - interval '1056 hours');
  perform pg_temp.h('PRB-008', e1, 'Принята в работу', 'На проверке', 'Заменён кабель', now() - interval '41 days');
  perform pg_temp.h('PRB-008', adm, 'На проверке', 'Выполнена', null, now() - interval '40 days');
  perform pg_temp.h('PRB-008', tch, 'Выполнена', 'Закрыта', 'Оценка: 3/5', now() - interval '39 days');

  perform pg_temp.h('PRB-009', stu, null, 'Новая', 'Заявка о проблеме создана', now() - interval '8 days');
  perform pg_temp.h('PRB-009', adm, 'Новая', 'На рассмотрении', null, now() - interval '190 hours');
  perform pg_temp.h('PRB-009', adm, 'На рассмотрении', 'Назначен исполнитель', 'Исполнитель: Акшалова Анеля', now() - interval '188 hours');
  perform pg_temp.h('PRB-009', e2, 'Назначен исполнитель', 'Принята в работу', null, now() - interval '168 hours');
  perform pg_temp.h('PRB-009', e2, 'Принята в работу', 'На проверке', 'Отрегулирована фурнитура', now() - interval '6 days');
  perform pg_temp.h('PRB-009', adm, 'На проверке', 'Выполнена', null, now() - interval '5 days');
  perform pg_temp.h('PRB-009', stu, 'Выполнена', 'Возвращена на доработку', 'Окно по-прежнему не закрывается до конца, дует.', now() - interval '4 days');

  perform pg_temp.h('PRB-010', tch, null, 'Новая', 'Заявка о проблеме создана', now() - interval '1 day');
  perform pg_temp.h('PRB-010', adm, 'Новая', 'Назначен исполнитель', 'Срочно: защита дипломов', now() - interval '22 hours');

  perform pg_temp.h('KZN-001', stu, null, 'Новая', 'Kaizen-предложение подано', now() - interval '10 days');
  perform pg_temp.h('KZN-001', adm, 'Новая', 'На рассмотрении', null, now() - interval '235 hours');
  perform pg_temp.h('KZN-001', adm, 'На рассмотрении', 'Одобрено', 'Пилот на 3 этаже ГУК', now() - interval '9 days');
  perform pg_temp.h('KZN-001', e3, 'Одобрено', 'Запланировано', 'План: печать и наклейка за 2 дня', now() - interval '8 days');
  perform pg_temp.h('KZN-001', e3, 'Запланировано', 'На этапе внедрения', null, now() - interval '7 days');

  perform pg_temp.h('KZN-002', tch, null, 'Новая', 'Kaizen-предложение подано', now() - interval '5 hours');

  perform pg_temp.h('KZN-003', s2, null, 'Новая', 'Kaizen-предложение подано', now() - interval '7 days');
  perform pg_temp.h('KZN-003', adm, 'Новая', 'На рассмотрении', null, now() - interval '6 days');
  perform pg_temp.h('KZN-003', adm, 'На рассмотрении', 'Одобрено', 'В рамках бюджета', now() - interval '5 days');
  perform pg_temp.h('KZN-003', e2, 'Одобрено', 'Запланировано', 'Закупка через 2 недели', now() - interval '4 days');

  perform pg_temp.h('KZN-004', s2, null, 'Новая', 'Kaizen-предложение подано', now() - interval '30 days');
  perform pg_temp.h('KZN-004', adm, 'Новая', 'Одобрено', null, now() - interval '28 days');
  perform pg_temp.h('KZN-004', e2, 'Одобрено', 'Запланировано', null, now() - interval '27 days');
  perform pg_temp.h('KZN-004', e2, 'Запланировано', 'На этапе внедрения', null, now() - interval '26 days');
  perform pg_temp.h('KZN-004', e2, 'На этапе внедрения', 'На проверке', 'Установлено 12 контейнеров', now() - interval '11 days');
  perform pg_temp.h('KZN-004', adm, 'На проверке', 'Внедрено', null, now() - interval '10 days');
  perform pg_temp.h('KZN-004', s2, 'Внедрено', 'Закрыта', 'Оценка: 5/5', now() - interval '8 days');

  perform pg_temp.h('KZN-005', s2, null, 'Новая', 'Kaizen-предложение подано', now() - interval '15 days');
  perform pg_temp.h('KZN-005', adm, 'Новая', 'На рассмотрении', null, now() - interval '14 days');
  perform pg_temp.h('KZN-005', adm, 'На рассмотрении', 'Отклонено', 'Нет свободных площадей, пожарные проезды', now() - interval '13 days');

  perform pg_temp.h('KZN-006', stu, null, 'Новая', 'Kaizen-предложение подано', now() - interval '2 days');
  perform pg_temp.h('KZN-006', adm, 'Новая', 'На рассмотрении', 'Оцениваем с IT-отделом', now() - interval '42 hours');

  perform pg_temp.h('KZN-007', stu, null, 'Новая', 'Kaizen-предложение подано', now() - interval '20 days');
  perform pg_temp.h('KZN-007', adm, 'Новая', 'На рассмотрении', null, now() - interval '19 days');
  perform pg_temp.h('KZN-007', adm, 'На рассмотрении', 'Одобрено', 'Пилот 5S', now() - interval '18 days');
  perform pg_temp.h('KZN-007', e1, 'Одобрено', 'Запланировано', null, now() - interval '17 days');
  perform pg_temp.h('KZN-007', e1, 'Запланировано', 'На этапе внедрения', null, now() - interval '16 days');
  perform pg_temp.h('KZN-007', e1, 'На этапе внедрения', 'На проверке', 'Размечены стеллажи, теневые доски', now() - interval '2 days');
  perform pg_temp.h('KZN-007', adm, 'На проверке', 'Внедрено', 'Отличный результат', now() - interval '1 day');

  -- Обратная связь
  insert into public.feedback (ticket_id, author_id, rating, comment, created_at)
  select id, stu, 5, 'Починили за сутки, всё работает. Спасибо!', now() - interval '240 hours' from public.tickets where number = 'PRB-003';
  insert into public.feedback (ticket_id, author_id, rating, comment, created_at)
  select id, tch, 3, 'Проблему решили, но долго — больше недели.', now() - interval '39 days' from public.tickets where number = 'PRB-008';
  insert into public.feedback (ticket_id, author_id, rating, comment, created_at)
  select id, s2, 5, 'Контейнеры стоят у всех корпусов, студенты пользуются.', now() - interval '8 days' from public.tickets where number = 'KZN-004';

  -- Уведомления
  insert into public.notifications (user_id, ticket_id, title, body, is_read, created_at)
  select x.u, t.id, x.title, t.title, x.r, x.at
  from (values
    (stu, 'PRB-007', '#PRB-007 · Выполнена', false, now() - interval '96 hours'),
    (stu, 'KZN-007', '#KZN-007 · Внедрено', false, now() - interval '1 day'),
    (stu, 'PRB-001', '#PRB-001 · Принята в работу', true, now() - interval '28 hours'),
    (stu, 'KZN-006', '#KZN-006 · На рассмотрении', true, now() - interval '42 hours'),
    (e1,  'PRB-010', 'Новая задача #PRB-010', false, now() - interval '22 hours'),
    (e2,  'PRB-009', '#PRB-009 · Возвращена на доработку', false, now() - interval '4 days'),
    (adm, 'PRB-005', '#PRB-005 · Новая', false, now() - interval '3 hours'),
    (adm, 'KZN-002', '#KZN-002 · Новая', false, now() - interval '5 hours'),
    (adm, 'PRB-004', '#PRB-004 · На проверке', false, now() - interval '5 hours'),
    (adm, 'PRB-009', '#PRB-009 · Возвращена на доработку', true, now() - interval '4 days')
  ) as x(u, num, title, r, at)
  join public.tickets t on t.number = x.num;
end $$;

reset kaizen.seeding;

select setval('public.prb_seq', 10);
select setval('public.kzn_seq', 7);

-- Готово. Аккаунты команды:
--   sagynysh.rakhym@kaizenpoint.kz  — Рахым Сағыныш, Администратор
--   akshalova.anelya@kaizenpoint.kz — Акшалова Анеля, Персонал
--   tolymkhan.assel@kaizenpoint.kz  — Толымхан Асель, Пользователь
--   pukayeva.alina@kaizenpoint.kz   — Пукаева Алина, Пользователь
-- Админ-панель привязывается к первому устройству, с которого войдёт администратор.
-- Сброс привязки: delete from public.admin_devices;
