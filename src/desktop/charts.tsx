import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { categoryDistribution, ratingDistribution, statusDistribution, weeklyTrend, type StaffLoad } from '../lib/analytics';
import type { Feedback, Ticket } from '../lib/types';
import { C, PIE_COLORS } from './common';

const tooltipStyle = {
  contentStyle: { borderRadius: 12, border: '1px solid #E2E8F0', boxShadow: '0 8px 24px rgba(15,23,42,.08)', fontSize: 13 },
  cursor: { fill: 'rgba(14,165,233,0.06)' },
};

function NoData() {
  return <div className="flex h-full items-center justify-center text-sm text-slate-400">нет данных</div>;
}

export function CategoryChart({ tickets, height = 300 }: { tickets: Ticket[]; height?: number }) {
  const data = categoryDistribution(tickets);
  return (
    <div style={{ height }}>
      {data.length ? (
        <ResponsiveContainer>
          <BarChart data={data} layout="vertical" margin={{ left: 8, right: 16 }}>
            <CartesianGrid horizontal={false} stroke={C.grid} />
            <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12, fill: C.muted }} axisLine={false} tickLine={false} />
            <YAxis type="category" dataKey="short" width={140} tick={{ fontSize: 12, fill: C.ink }} axisLine={false} tickLine={false} />
            <Tooltip {...tooltipStyle} />
            <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
            <Bar dataKey="problems" name="Проблемы" stackId="a" fill={C.sky} radius={[0, 0, 0, 0]} />
            <Bar dataKey="kaizen" name="Kaizen" stackId="a" fill={C.pinkLight} radius={[0, 6, 6, 0]} />
          </BarChart>
        </ResponsiveContainer>
      ) : (
        <NoData />
      )}
    </div>
  );
}

export function StatusPie({ tickets, height = 300 }: { tickets: Ticket[]; height?: number }) {
  const data = statusDistribution(tickets);
  return (
    <div style={{ height }}>
      {data.length ? (
        <ResponsiveContainer>
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="name" innerRadius="52%" outerRadius="80%" paddingAngle={2} stroke="none">
              {data.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
            </Pie>
            <Tooltip {...tooltipStyle} />
            <Legend layout="vertical" align="right" verticalAlign="middle" iconType="circle" wrapperStyle={{ fontSize: 12 }} />
          </PieChart>
        </ResponsiveContainer>
      ) : (
        <NoData />
      )}
    </div>
  );
}

export function TrendChart({ tickets, height = 260 }: { tickets: Ticket[]; height?: number }) {
  const data = weeklyTrend(tickets);
  return (
    <div style={{ height }}>
      <ResponsiveContainer>
        <AreaChart data={data} margin={{ left: -16, right: 8, top: 8 }}>
          <defs>
            <linearGradient id="gSky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={C.sky} stopOpacity={0.3} />
              <stop offset="100%" stopColor={C.sky} stopOpacity={0} />
            </linearGradient>
            <linearGradient id="gPink" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={C.pink} stopOpacity={0.25} />
              <stop offset="100%" stopColor={C.pink} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke={C.grid} />
          <XAxis dataKey="week" tick={{ fontSize: 12, fill: C.muted }} axisLine={false} tickLine={false} />
          <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: C.muted }} axisLine={false} tickLine={false} />
          <Tooltip {...tooltipStyle} />
          <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
          <Area type="monotone" dataKey="created" name="Подано" stroke={C.sky} strokeWidth={2.5} fill="url(#gSky)" />
          <Area type="monotone" dataKey="completed" name="Выполнено" stroke={C.pink} strokeWidth={2.5} fill="url(#gPink)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function RatingChart({ feedback, height = 220 }: { feedback: Feedback[]; height?: number }) {
  const data = ratingDistribution(feedback);
  return (
    <div style={{ height }}>
      {feedback.length ? (
        <ResponsiveContainer>
          <BarChart data={data} layout="vertical" margin={{ left: -8, right: 16 }}>
            <XAxis type="number" allowDecimals={false} hide />
            <YAxis type="category" dataKey="rating" width={48} tick={{ fontSize: 13, fill: C.ink }} axisLine={false} tickLine={false} />
            <Tooltip {...tooltipStyle} />
            <Bar dataKey="count" name="Оценок" fill={C.pinkLight} radius={[0, 8, 8, 0]} barSize={18} />
          </BarChart>
        </ResponsiveContainer>
      ) : (
        <NoData />
      )}
    </div>
  );
}

export function WorkloadChart({ rows, height = 260 }: { rows: StaffLoad[]; height?: number }) {
  const data = rows.map((r) => ({ name: r.profile.full_name.split(' ')[0], active: r.active, review: r.review, done: r.done }));
  return (
    <div style={{ height }}>
      {data.length ? (
        <ResponsiveContainer>
          <BarChart data={data} margin={{ left: -16, right: 8 }}>
            <CartesianGrid vertical={false} stroke={C.grid} />
            <XAxis dataKey="name" tick={{ fontSize: 12, fill: C.ink }} axisLine={false} tickLine={false} />
            <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: C.muted }} axisLine={false} tickLine={false} />
            <Tooltip {...tooltipStyle} />
            <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
            <Bar dataKey="active" name="В работе" fill={C.sky} radius={[6, 6, 0, 0]} />
            <Bar dataKey="review" name="На проверке" fill={C.pinkLight} radius={[6, 6, 0, 0]} />
            <Bar dataKey="done" name="Выполнено" fill="#BAE6FD" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      ) : (
        <NoData />
      )}
    </div>
  );
}
