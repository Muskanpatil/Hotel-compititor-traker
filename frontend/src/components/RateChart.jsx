import { LineChart, Line, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer, CartesianGrid } from 'recharts';

const COLORS = ['#2563eb', '#16a34a', '#dc2626', '#9333ea', '#ea580c', '#0891b2'];

export default function RateChart({ rows }) {
  const byDate = new Map();
  const competitors = new Set();
  for (const r of rows) {
    competitors.add(r.competitor_name);
    if (!byDate.has(r.check_in)) byDate.set(r.check_in, { check_in: r.check_in });
    byDate.get(r.check_in)[r.competitor_name] = r.price != null ? Number(r.price) : null;
  }
  const data = [...byDate.values()].sort((a, b) => a.check_in.localeCompare(b.check_in));
  const names = [...competitors];

  return (
    <ResponsiveContainer width="100%" height={320}>
      <LineChart data={data} margin={{ top: 16, right: 16, left: 0, bottom: 0 }}>
        <CartesianGrid stroke="#f1f3f5" />
        <XAxis dataKey="check_in" fontSize={12} />
        <YAxis fontSize={12} />
        <Tooltip />
        <Legend />
        {names.map((n, i) => (
          <Line
            key={n} type="monotone" dataKey={n}
            stroke={COLORS[i % COLORS.length]}
            connectNulls dot={false} strokeWidth={2}
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}
