import { Capacitor } from '@capacitor/core';

/** Сборка для компьютера (Electron) — это только админ-панель */
export const IS_DESKTOP_APP = import.meta.env.MODE === 'electron';

const DEVICE_KEY = 'kaizenpoint-device-id';

/** Постоянный идентификатор этого устройства (хранится локально) */
export function getDeviceId(): string {
  let id = localStorage.getItem(DEVICE_KEY);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(DEVICE_KEY, id);
  }
  return id;
}

/** Человекочитаемое название устройства для админ-панели */
export function deviceLabel(): string {
  if (IS_DESKTOP_APP) return 'Компьютер · приложение KaizenPoint Admin';
  if (Capacitor.isNativePlatform()) {
    return Capacitor.getPlatform() === 'ios' ? 'Смартфон · iPhone (приложение)' : 'Смартфон · Android (приложение)';
  }
  const ua = navigator.userAgent;
  const os = /iPhone|iPad/.test(ua)
    ? 'iPhone'
    : /Android/.test(ua)
      ? 'Android'
      : /Windows/.test(ua)
        ? 'Windows'
        : /Mac OS/.test(ua)
          ? 'macOS'
          : /Linux/.test(ua)
            ? 'Linux'
            : 'устройство';
  const mobile = /iPhone|Android.+Mobile/.test(ua);
  return `${mobile ? 'Смартфон' : 'Компьютер'} · ${os} (браузер)`;
}

export type DeviceClaim = 'bound' | 'ok' | 'denied' | 'not_admin';

export interface DeviceInfo {
  device_label: string | null;
  bound_at: string;
}
