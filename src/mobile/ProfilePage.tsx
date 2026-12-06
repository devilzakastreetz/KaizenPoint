import { useState } from 'react';
import { LogOut, Save } from 'lucide-react';
import { useAuth, useMe } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { Avatar, Button, Field, StarRating, inputCls } from '../components/ui';
import { ROLE_DESCRIPTION, ROLE_LABEL } from '../lib/constants';
import { isCompleted } from '../lib/workflow';
import { AdminDeviceCard } from '../components/AdminDeviceCard';

export function ProfilePage() {
  const me = useMe();
  const { signOut, setProfile } = useAuth();
  const data = useData();
  const [name, setName] = useState(me.full_name);
  const [position, setPosition] = useState(me.position ?? '');
  const [busy, setBusy] = useState(false);

  const authored = data.tickets.filter((t) => t.author_id === me.id);
  const assigned = data.tickets.filter((t) => t.assignee_id === me.id);
  const ids = new Set(assigned.map((t) => t.id));
  const fb = data.feedback.filter((f) => ids.has(f.ticket_id));
  const avg = fb.length ? fb.reduce((s, f) => s + f.rating, 0) / fb.length : 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Avatar profile={me} size={64} />
        <div>
          <p className="text-xl font-semibold text-ink">{me.full_name}</p>
          <p className="text-sm text-slate-500">{ROLE_LABEL[me.role]} · {ROLE_DESCRIPTION[me.role]}</p>
          <p className="text-sm text-slate-400">{me.email}</p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 text-center">
        {me.role === 'staff' ? (
          <>
            <Stat value={assigned.length} label="задач" />
            <Stat value={assigned.filter(isCompleted).length} label="выполнено" />
            <div className="rounded-3xl bg-ice p-3">
              <p className="text-xl font-bold text-ink">{fb.length ? avg.toFixed(1) : '—'}</p>
              <div className="mt-1 flex justify-center"><StarRating value={Math.round(avg)} size={12} /></div>
            </div>
          </>
        ) : (
          <>
            <Stat value={authored.length} label="обращений" />
            <Stat value={authored.filter((t) => t.type === 'kaizen').length} label="Kaizen-идей" />
            <Stat value={authored.filter(isCompleted).length} label="решено" />
          </>
        )}
      </div>

      <div className="space-y-4">
        <Field label="ФИО" required>
          <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="Должность / курс">
          <input className={inputCls} value={position} onChange={(e) => setPosition(e.target.value)} />
        </Field>
        <Button
          className="w-full"
          loading={busy}
          disabled={!name.trim()}
          icon={<Save className="h-4 w-4" />}
          onClick={async () => {
            setBusy(true);
            const ok = await data.updateProfile(me.id, { full_name: name.trim(), position: position.trim() || null });
            setBusy(false);
            if (ok) setProfile({ ...me, full_name: name.trim(), position: position.trim() || null });
          }}
        >
          Сохранить
        </Button>
        {me.role === 'admin' && <AdminDeviceCard className="mb-3 rounded-2xl text-sm" />}
        <Button variant="danger" className="w-full" icon={<LogOut className="h-4 w-4" />} onClick={() => void signOut()}>
          Выйти из аккаунта
        </Button>
      </div>
    </div>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div className="rounded-3xl bg-ice p-3">
      <p className="text-xl font-bold text-ink">{value}</p>
      <p className="text-xs text-slate-500">{label}</p>
    </div>
  );
}
