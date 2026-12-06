import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Backend } from './types';
import type { AppNotification, Feedback, HistoryEntry, Profile, Ticket } from '../types';
import { compressImage } from '../utils';
import { deviceLabel, getDeviceId, type DeviceClaim, type DeviceInfo } from '../device';

function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(translate(res.error.message));
  return res.data;
}

function translate(msg: string): string {
  if (/Invalid login credentials/i.test(msg)) return 'Неверный email или пароль';
  if (/User already registered/i.test(msg)) return 'Пользователь с таким email уже зарегистрирован';
  if (/Password should be/i.test(msg)) return 'Пароль должен содержать минимум 6 символов';
  if (/Email not confirmed/i.test(msg)) return 'Email не подтверждён — проверьте почту';
  return msg;
}

export function createSupabaseBackend(url: string, anonKey: string): Backend {
  const deviceId = getDeviceId();
  const sb: SupabaseClient = createClient(url, anonKey, {
    auth: { persistSession: true, autoRefreshToken: true },
    realtime: { params: { eventsPerSecond: 10 } },
    // по этому заголовку сервер проверяет, с привязанного ли устройства работает админ
    global: { headers: { 'x-device-id': deviceId } },
  });

  async function loadProfile(id: string): Promise<Profile> {
    const res = await sb.from('profiles').select('*').eq('id', id).single();
    return check(res) as Profile;
  }

  return {
    mode: 'supabase',

    async getCurrentProfile() {
      const { data } = await sb.auth.getSession();
      const uid = data.session?.user.id;
      if (!uid) return null;
      try {
        return await loadProfile(uid);
      } catch {
        return null;
      }
    },

    async signIn(email, password) {
      const res = await sb.auth.signInWithPassword({ email: email.trim(), password });
      if (res.error) throw new Error(translate(res.error.message));
      return loadProfile(res.data.user.id);
    },

    async signUp(email, password, fullName, position) {
      const res = await sb.auth.signUp({
        email: email.trim(),
        password,
        options: { data: { full_name: fullName, position } },
      });
      if (res.error) throw new Error(translate(res.error.message));
      if (!res.data.session || !res.data.user) {
        throw new Error('Аккаунт создан. Подтвердите email по ссылке из письма и войдите.');
      }
      return loadProfile(res.data.user.id);
    },

    async signOut() {
      await sb.auth.signOut();
    },

    async fetchAll() {
      const [profiles, tickets, history, notifications, feedback] = await Promise.all([
        sb.from('profiles').select('*').order('full_name'),
        sb.from('tickets').select('*').order('created_at', { ascending: false }),
        sb.from('ticket_history').select('*').order('created_at', { ascending: true }),
        sb.from('notifications').select('*').order('created_at', { ascending: false }).limit(200),
        sb.from('feedback').select('*').order('created_at', { ascending: false }),
      ]);
      return {
        profiles: check(profiles) as Profile[],
        tickets: check(tickets) as Ticket[],
        history: check(history) as HistoryEntry[],
        notifications: check(notifications) as AppNotification[],
        feedback: check(feedback) as Feedback[],
      };
    },

    async createTicket(me, input) {
      const res = await sb
        .from('tickets')
        .insert({ ...input, author_id: me.id })
        .select('*')
        .single();
      return check(res) as Ticket;
    },

    async updateTicket(_me, id, patch) {
      const res = await sb.from('tickets').update(patch).eq('id', id).select('id');
      const rows = check(res) as { id: string }[];
      if (!rows.length) throw new Error('Нет прав на изменение этой заявки');
    },

    async addFeedback(me, ticketId, rating, comment) {
      const res = await sb
        .from('feedback')
        .insert({ ticket_id: ticketId, author_id: me.id, rating, comment: comment || null })
        .select('*')
        .single();
      return check(res) as Feedback;
    },

    async markNotificationsRead(_me, ids) {
      if (!ids.length) return;
      check(await sb.from('notifications').update({ is_read: true }).in('id', ids));
    },

    async updateProfile(_me, id, patch) {
      check(await sb.from('profiles').update(patch).eq('id', id));
    },

    async uploadPhoto(me, file) {
      const blob = await compressImage(file);
      const ext = blob.type === 'image/jpeg' ? 'jpg' : (file.name.split('.').pop() ?? 'jpg');
      const path = `${me.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const up = await sb.storage.from('photos').upload(path, blob, {
        contentType: blob.type || 'image/jpeg',
        upsert: false,
      });
      if (up.error) throw new Error(`Ошибка загрузки фото: ${up.error.message}`);
      return sb.storage.from('photos').getPublicUrl(path).data.publicUrl;
    },

    async claimAdminDevice() {
      const res = await sb.rpc('claim_admin_device', { p_device: deviceId, p_label: deviceLabel() });
      return check(res) as DeviceClaim;
    },

    async releaseAdminDevice() {
      const res = await sb.rpc('release_admin_device', { p_device: deviceId });
      return check(res) as boolean;
    },

    async adminDeviceInfo() {
      const res = await sb.rpc('admin_device_info');
      const rows = check(res) as DeviceInfo[];
      return rows[0] ?? null;
    },

    subscribe(me, onChange, onStatus) {
      const channel = sb.channel(`kaizen-${me.id}`);
      for (const table of ['tickets', 'ticket_history', 'notifications', 'feedback', 'profiles']) {
        channel.on('postgres_changes', { event: '*', schema: 'public', table }, () => onChange());
      }
      channel.subscribe((status) => onStatus?.(status === 'SUBSCRIBED'));
      return () => {
        void sb.removeChannel(channel);
      };
    },
  };
}
