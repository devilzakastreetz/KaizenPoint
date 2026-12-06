import { useEffect, useState } from 'react';
import { Lock, Unlink } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { backend } from '../lib/api';
import type { DeviceInfo } from '../lib/device';
import { cn, errorMessage, formatDate } from '../lib/utils';

/** Карточка «Приватный доступ»: к какому устройству привязана админ-панель */
export function AdminDeviceCard({ className }: { className?: string }) {
  const { signOut } = useAuth();
  const toast = useToast();
  const [device, setDevice] = useState<DeviceInfo | null>(null);

  useEffect(() => {
    backend.adminDeviceInfo?.().then(setDevice).catch(() => setDevice(null));
  }, []);

  async function unbind() {
    if (!backend.releaseAdminDevice) return;
    if (!confirm('Отвязать это устройство? Админ-панель станет доступна с того устройства, с которого администратор войдёт первым.')) return;
    try {
      await backend.releaseAdminDevice();
      toast('Устройство отвязано');
      await signOut();
    } catch (e) {
      toast(errorMessage(e));
    }
  }

  if (!device) return null;
  return (
    <div className={cn('rounded-xl border border-sky-100 bg-sky-50/60 px-3 py-2.5 text-xs', className)}>
      <p className="flex items-center gap-1.5 font-semibold text-sky-700">
        <Lock className="h-3.5 w-3.5" /> Приватный доступ
      </p>
      <p className="mt-0.5 text-slate-600">Админ-панель открывается только здесь: {device.device_label ?? 'это устройство'}</p>
      <p className="text-slate-400">привязано {formatDate(device.bound_at)}</p>
      <button onClick={() => void unbind()} className="mt-1.5 inline-flex items-center gap-1 font-medium text-pink-600 hover:underline">
        <Unlink className="h-3 w-3" /> Отвязать устройство
      </button>
    </div>
  );
}
