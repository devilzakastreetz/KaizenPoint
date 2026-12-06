import { createLocalBackend } from './backend/local';
import { createSupabaseBackend } from './backend/supabase';
import type { Backend } from './backend/types';

const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim();
const key = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim();

export const isSupabaseConfigured = !!url && !!key && !url.includes('YOUR-PROJECT');

/**
 * Если ключи Supabase заданы в .env — работаем с облачной БД (Auth, Realtime, Storage).
 * Иначе — локальный демо-режим, чтобы прототип можно было показать без настройки.
 */
export const backend: Backend = isSupabaseConfigured ? createSupabaseBackend(url!, key!) : createLocalBackend();
