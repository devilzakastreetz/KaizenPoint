export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(' ');
}

const dateFmt = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
const dateTimeFmt = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
});
const longFmt = new Intl.DateTimeFormat('ru-RU', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

export function formatDate(iso: string | null | undefined): string {
  return iso ? dateFmt.format(new Date(iso)) : '—';
}

export function formatDateTime(iso: string | null | undefined): string {
  return iso ? dateTimeFmt.format(new Date(iso)) : '—';
}

export function formatLong(iso: string | null | undefined): string {
  if (!iso) return '—';
  const s = longFmt.format(new Date(iso));
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function formatDuration(ms: number): string {
  const abs = Math.abs(ms);
  const h = abs / 3_600_000;
  if (h < 1) return `${Math.max(1, Math.round(abs / 60_000))} мин`;
  if (h < 48) return `${Math.round(h)} ч`;
  return `${Math.round(h / 24)} дн`;
}

export function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  if (diff < 60_000) return 'только что';
  return `${formatDuration(diff)} назад`;
}

/** Строка «осталось / просрочено» для дедлайна */
export function deadlineLabel(deadline: string | null, doneAt?: string | null): { text: string; tone: 'ok' | 'warn' | 'bad' | 'none' } {
  if (!deadline) return { text: 'Без срока', tone: 'none' };
  const end = doneAt ? new Date(doneAt).getTime() : Date.now();
  const diff = new Date(deadline).getTime() - end;
  if (doneAt) {
    return diff >= 0
      ? { text: 'Выполнено в срок', tone: 'ok' }
      : { text: `Выполнено с просрочкой ${formatDuration(diff)}`, tone: 'bad' };
  }
  if (diff < 0) return { text: `Просрочено на ${formatDuration(diff)}`, tone: 'bad' };
  if (diff < 24 * 3_600_000) return { text: `Осталось ${formatDuration(diff)}`, tone: 'warn' };
  return { text: `Осталось ${formatDuration(diff)}`, tone: 'ok' };
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

export function pct(num: number, den: number): string {
  if (!den) return 'нет данных';
  return `${Math.round((num / den) * 100)}%`;
}

/** Значение для <input type="datetime-local"> */
export function toLocalInput(iso: string | null | undefined): string {
  const d = iso ? new Date(iso) : new Date(Date.now() + 3 * 24 * 3_600_000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Сжатие фото перед загрузкой (макс. сторона 1280 px, JPEG 0.8) */
export async function compressImage(file: File, maxSide = 1280, quality = 0.8): Promise<Blob> {
  if (!file.type.startsWith('image/') || file.type === 'image/gif') return file;
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error('Не удалось прочитать изображение'));
      i.src = url;
    });
    const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.width * scale);
    canvas.height = Math.round(img.height * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((resolve) =>
      canvas.toBlob((b) => resolve(b ?? file), 'image/jpeg', quality),
    );
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
}

export function errorMessage(e: unknown): string {
  if (e instanceof Error) return e.message;
  if (e && typeof e === 'object' && 'message' in e) return String((e as { message: unknown }).message);
  return String(e);
}

/** Путь к фото: демо-картинки (/demo/...) — относительно базового адреса сборки (Pages, file:// в Electron) */
export function photoUrl(src: string): string {
  return src.startsWith('/demo/') ? import.meta.env.BASE_URL + src.slice(1) : src;
}

/** Имя для обращения. ФИО хранится как «Фамилия Имя», поэтому имя — последнее слово. */
export function firstName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  return parts[parts.length - 1] ?? fullName;
}
