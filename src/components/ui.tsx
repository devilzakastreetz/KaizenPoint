import { useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Camera, ImagePlus, Loader2, Star, X } from 'lucide-react';
import { PRIORITY_LABEL, PRIORITY_STYLE, STATUS_STYLE } from '../lib/constants';
import type { Priority, Profile, Status } from '../lib/types';
import { cn, initials } from '../lib/utils';

/* ---------------------------------- Button --------------------------------- */
type Variant = 'primary' | 'pink' | 'outline' | 'ghost' | 'soft' | 'danger';
const VARIANTS: Record<Variant, string> = {
  primary: 'bg-sky-500 text-white hover:bg-sky-600 active:bg-sky-700 shadow-sm shadow-sky-200',
  pink: 'bg-pink-500 text-white hover:bg-pink-600 active:bg-pink-700 shadow-sm shadow-pink-200',
  outline: 'border border-slate-200 bg-white text-ink hover:bg-slate-50',
  ghost: 'text-slate-600 hover:bg-slate-100',
  soft: 'bg-ice text-ink hover:bg-slate-100 ring-1 ring-slate-100',
  danger: 'bg-white text-rose-600 border border-rose-200 hover:bg-rose-50',
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading,
  icon,
  className,
  children,
  disabled,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  icon?: ReactNode;
}) {
  return (
    <button
      {...rest}
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50',
        size === 'sm' && 'h-9 px-3.5 text-sm',
        size === 'md' && 'h-11 px-5 text-sm',
        size === 'lg' && 'h-13 px-6 text-base',
        VARIANTS[variant],
        className,
      )}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : icon}
      {children}
    </button>
  );
}

/* ---------------------------------- Badges --------------------------------- */
export function StatusBadge({ status, className }: { status: Status; className?: string }) {
  return (
    <span className={cn('inline-flex items-center whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-semibold', STATUS_STYLE[status], className)}>
      {status}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  return (
    <span className={cn('inline-flex items-center whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-semibold', PRIORITY_STYLE[priority])}>
      {PRIORITY_LABEL[priority]}
    </span>
  );
}

export function Chip({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1 whitespace-nowrap rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600', className)}>
      {children}
    </span>
  );
}

/* ---------------------------------- Avatar --------------------------------- */
const AVATAR_COLORS = ['bg-sky-500', 'bg-pink-500', 'bg-violet-500', 'bg-emerald-500', 'bg-amber-500', 'bg-cyan-600', 'bg-rose-500'];
export function Avatar({ profile, size = 36, className }: { profile?: Profile | null; size?: number; className?: string }) {
  const name = profile?.full_name ?? '?';
  const idx = profile ? [...profile.id].reduce((s, c) => s + c.charCodeAt(0), 0) % AVATAR_COLORS.length : 0;
  return (
    <span
      className={cn('inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white', AVATAR_COLORS[idx], className)}
      style={{ width: size, height: size, fontSize: size * 0.38 }}
    >
      {initials(name)}
    </span>
  );
}

/* ----------------------------------- Card ---------------------------------- */
export function Card({ children, className, onClick }: { children: ReactNode; className?: string; onClick?: () => void }) {
  return (
    <div
      onClick={onClick}
      className={cn('rounded-3xl bg-ice p-4', onClick && 'cursor-pointer transition hover:bg-slate-100 active:scale-[0.99]', className)}
    >
      {children}
    </div>
  );
}

export function Panel({ title, action, children, className }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn('rounded-2xl border border-slate-200/70 bg-white p-5 shadow-sm shadow-slate-100', className)}>
      {(title || action) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          <h3 className="text-[15px] font-semibold text-ink">{title}</h3>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

/* ---------------------------------- Forms ---------------------------------- */
export const inputCls =
  'w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-[15px] text-ink placeholder:text-slate-400 outline-none transition focus:border-sky-400 focus:ring-4 focus:ring-sky-100';

export function Field({ label, required, hint, children }: { label: string; required?: boolean; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-slate-600">
        {label}
        {required ? <span className="text-pink-500"> *</span> : <span className="font-normal text-slate-400"> (необязательно)</span>}
      </span>
      {children}
      {hint && <span className="mt-1 block text-xs text-slate-400">{hint}</span>}
    </label>
  );
}

/* --------------------------------- Stars ----------------------------------- */
export function StarRating({ value, onChange, size = 32 }: { value: number; onChange?: (v: number) => void; size?: number }) {
  const [hover, setHover] = useState(0);
  const shown = hover || value;
  if (!onChange) {
    return (
      <span className="flex gap-1" aria-label={`Оценка ${value} из 5`}>
        {[1, 2, 3, 4, 5].map((i) => (
          <Star key={i} style={{ width: size, height: size }} className={i <= value ? 'fill-pink-400 text-pink-400' : 'fill-slate-100 text-slate-300'} />
        ))}
      </span>
    );
  }
  return (
    <div className="flex gap-1" onMouseLeave={() => setHover(0)}>
      {[1, 2, 3, 4, 5].map((i) => (
        <button
          key={i}
          type="button"
          onMouseEnter={() => setHover(i)}
          onClick={() => onChange(i)}
          className="transition hover:scale-110"
          aria-label={`${i} из 5`}
        >
          <Star
            style={{ width: size, height: size }}
            className={i <= shown ? 'fill-pink-400 text-pink-400' : 'fill-slate-100 text-slate-300'}
          />
        </button>
      ))}
    </div>
  );
}

/* -------------------------------- Photo input ------------------------------ */
export function PhotoInput({
  value,
  onUpload,
  required,
  label = 'Фото',
}: {
  value: string | null;
  onUpload: (file: File) => Promise<void>;
  required?: boolean;
  label?: string;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [clear, setClear] = useState(false);

  return (
    <Field label={label} required={required}>
      <input
        ref={ref}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          setBusy(true);
          setClear(false);
          try {
            await onUpload(f);
          } finally {
            setBusy(false);
            e.target.value = '';
          }
        }}
      />
      {value && !clear ? (
        <div className="relative overflow-hidden rounded-2xl border border-slate-200">
          <img src={value} alt="" className="h-48 w-full object-cover" />
          <button
            type="button"
            onClick={() => ref.current?.click()}
            className="absolute bottom-2 right-2 inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1.5 text-xs font-semibold text-ink shadow"
          >
            <Camera className="h-3.5 w-3.5" /> Заменить
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => ref.current?.click()}
          className="flex h-32 w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-sky-200 bg-sky-50/50 text-sm font-medium text-sky-600 transition hover:bg-sky-50"
        >
          {busy ? <Loader2 className="h-6 w-6 animate-spin" /> : <ImagePlus className="h-6 w-6" />}
          {busy ? 'Загрузка…' : 'Сделать фото или выбрать из галереи'}
        </button>
      )}
    </Field>
  );
}

/* ---------------------------------- Modal ---------------------------------- */
export function Modal({
  open,
  onClose,
  title,
  children,
  wide,
}: {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  children: ReactNode;
  wide?: boolean;
}) {
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 backdrop-blur-[2px] sm:items-center sm:p-6" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className={cn(
          'sheet-in max-h-[92vh] w-full overflow-y-auto rounded-t-[28px] bg-white p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-2xl sm:rounded-[28px]',
          wide ? 'sm:max-w-2xl' : 'sm:max-w-md',
        )}
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <h3 className="text-lg font-semibold text-ink">{title}</h3>
          <button onClick={onClose} className="rounded-full p-2 text-slate-500 hover:bg-slate-100" aria-label="Закрыть">
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

/* -------------------------------- Empty state ------------------------------ */
export function Empty({ icon, title, text }: { icon: ReactNode; title: string; text?: string }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-sky-50 text-sky-500">{icon}</div>
      <p className="font-semibold text-ink">{title}</p>
      {text && <p className="mt-1 max-w-xs text-sm text-slate-500">{text}</p>}
    </div>
  );
}

export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={cn('h-6 w-6 animate-spin text-sky-500', className)} />;
}

/* -------------------------------- Segmented -------------------------------- */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  className,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string; count?: number }[];
  className?: string;
}) {
  return (
    <div className={cn('no-scrollbar flex gap-2 overflow-x-auto', className)}>
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-medium transition',
            value === o.value ? 'bg-ink text-white' : 'bg-ice text-slate-600 hover:bg-slate-100',
          )}
        >
          {o.label}
          {o.count !== undefined && (
            <span className={cn('rounded-full px-1.5 text-xs', value === o.value ? 'bg-white/20' : 'bg-white text-slate-500')}>{o.count}</span>
          )}
        </button>
      ))}
    </div>
  );
}
