import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend,
} from 'recharts';

const ALGO_COLORS = {
  'PMODE':    '#6366f1',
  'HECO-PDE': '#22c55e',
  'MODE':     '#f59e0b',
  'NSGA-II':  '#ef4444',
};
const getColor = (name, idx) =>
  ALGO_COLORS[name] || ['#8b5cf6', '#06b6d4', '#ec4899', '#f43f5e'][idx % 4];

const METRIC_LABELS = {
  hypervolume:   'Hypervolume',
  igd:           'IGD (↓ better)',
  gd:            'GD',
  spread:        'Spread',
  n_pareto:      'Pareto Size',
  n_feasible:    'Feasible',
  avg_violation: 'Avg Violation',
};

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: 'var(--bg-card)', border: '1px solid var(--border-hi)', borderRadius: 8,
      padding: '10px 14px', fontSize: 11, boxShadow: 'var(--sh-md)',
      color: 'var(--text)',
    }}>
      <div style={{ color: 'var(--text-3)', marginBottom: 6, fontWeight: 700, textTransform: 'uppercase', fontSize: 9 }}>Gen {label}</div>
      {payload.map(p => (
        <div key={p.name} style={{ color: p.color, fontWeight: 700, marginBottom: 2 }}>
          {p.name}: {p.value != null
            ? (Math.abs(p.value) < 0.001 ? p.value.toExponential(3) : p.value.toFixed(4))
            : '—'}
        </div>
      ))}
    </div>
  );
}

function metricSeries(rows, metric, getGen, getValue) {
  const byGen = new Map();
  (rows || []).forEach(row => {
    const gen = Number(getGen(row));
    const value = getValue(row, metric);
    if (!Number.isFinite(gen) || value == null || !Number.isFinite(Number(value))) return;
    byGen.set(gen, { gen, value: Number(value) });
  });
  return Array.from(byGen.values()).sort((a, b) => a.gen - b.gen);
}

// Convergence tab: data = { alg: { generations: [{generation_number, hypervolume, igd, ...}] } }
export default function ConvergenceChart({ data, metric = 'hypervolume' }) {
  const algorithms = Object.keys(data || {});
  if (!algorithms.length) {
    return (
      <div style={{
        height: 260, display: 'flex', alignItems: 'center', justifyContent: 'center',
        color: 'var(--text-3)', fontSize: 12, fontStyle: 'italic',
        border: '1px solid var(--border)', borderRadius: 10, background: 'var(--bg-card)',
      }}>
        No convergence data yet
      </div>
    );
  }

  const maxGen = Math.max(...algorithms.map(alg => {
    const gens = data[alg]?.generations || [];
    return gens.length ? gens[gens.length - 1].generation_number : 0;
  }));

  const step = Math.max(1, Math.floor(maxGen / 120));
  const chartData = [];
  for (let g = 0; g <= maxGen; g += step) {
    const point = { gen: g };
    algorithms.forEach(alg => {
      const gens = data[alg]?.generations || [];
      if (!gens.length) return;
      const entry = gens.reduce((best, e) =>
        Math.abs(e.generation_number - g) < Math.abs(best.generation_number - g) ? e : best,
        gens[0]
      );
      point[alg] = entry?.[metric] ?? null;
    });
    chartData.push(point);
  }

  return (
    <div style={{ padding: '16px', background: 'var(--bg-card)', borderRadius: 10, border: '1px solid var(--border)' }}>
      <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-2)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 12 }}>
        {METRIC_LABELS[metric] || metric} — Convergence
      </div>
      <ResponsiveContainer width="100%" height={220}>
        <LineChart data={chartData} margin={{ top: 4, right: 8, bottom: 4, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border-sub)" vertical={false} />
          <XAxis dataKey="gen" tick={{ fill: 'var(--text-3)', fontSize: 10 }} axisLine={{ stroke: 'var(--border)' }}
            label={{ value: 'Generation', position: 'insideBottom', offset: -2, fill: 'var(--text-3)', fontSize: 10 }} />
          <YAxis tick={{ fill: 'var(--text-3)', fontSize: 10 }} width={56} axisLine={{ stroke: 'var(--border)' }}
            tickFormatter={v => v != null ? (Math.abs(v) < 0.001 ? v.toExponential(1) : v.toFixed(3)) : ''} />
          <Tooltip content={<CustomTooltip />} />
          <Legend wrapperStyle={{ fontSize: 11, paddingTop: 10, color: 'var(--text-2)' }} />
          {algorithms.map((alg, i) => (
            <Line key={alg} type="monotone" dataKey={alg}
              stroke={getColor(alg, i)} strokeWidth={2.5}
              dot={false} activeDot={{ r: 4, strokeWidth: 0 }} connectNulls />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

// Live charts (from WS history): history = [{gen, metrics: {hypervolume, igd, ...}}]
// X-axis: origin always at 0, right edge grows naturally as gens arrive.
export function LiveConvergenceChart({ history, algorithm, metric = 'hypervolume', height = 140, emptyMessage = 'Waiting for data…' }) {
  const color = getColor(algorithm, 0);

  const chartData = metricSeries(
    history,
    metric,
    h => h.gen,
    (h, key) => h.metrics?.[key],
  );

  if (!chartData.length) {
    return (
      <div style={{
        height, display: 'flex', alignItems: 'center', justifyContent: 'center',
        color: 'var(--text-3)', fontSize: 11, fontStyle: 'italic',
        background: 'var(--bg-deep)', borderRadius: 8, border: '1px solid var(--border-sub)',
      }}>
        {emptyMessage}
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={chartData} margin={{ top: 4, right: 6, bottom: 4, left: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border-sub)" vertical={false} />
        <XAxis
          dataKey="gen"
          type="number"
          domain={[0, 'auto']}
          tick={{ fill: 'var(--text-3)', fontSize: 9 }}
          axisLine={{ stroke: 'var(--border-sub)' }}
        />
        <YAxis tick={{ fill: 'var(--text-3)', fontSize: 9 }} width={50} axisLine={{ stroke: 'var(--border-sub)' }}
          tickFormatter={v => v != null ? (Math.abs(v) < 0.001 ? v.toExponential(1) : v.toFixed(3)) : ''} />
        <Tooltip content={<CustomTooltip />} />
        <Line
          type="monotone"
          dataKey="value"
          stroke={color}
          strokeWidth={3}
          strokeOpacity={1}
          strokeLinecap="round"
          strokeLinejoin="round"
          dot={{ r: 1.8, fill: color, strokeWidth: 0 }}
          activeDot={{ r: 4, strokeWidth: 0 }}
          connectNulls
          isAnimationActive={false}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

// From animation frames (completed runs): frames = [{generation, hypervolume, n_feasible}]
export function FramesConvergenceChart({ frames, metric = 'hypervolume', algorithm, height = 140 }) {
  const color = getColor(algorithm, 0);
  const chartData = metricSeries(
    frames,
    metric,
    f => f.generation,
    (f, key) => f[key],
  );

  if (!chartData.length) {
    return (
      <div style={{
        height, display: 'flex', alignItems: 'center', justifyContent: 'center',
        color: 'var(--text-3)', fontSize: 11, fontStyle: 'italic',
        background: 'var(--bg-deep)', borderRadius: 8, border: '1px solid var(--border-sub)',
      }}>
        No data
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={chartData} margin={{ top: 4, right: 6, bottom: 4, left: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border-sub)" vertical={false} />
        <XAxis dataKey="gen" tick={{ fill: 'var(--text-3)', fontSize: 9 }} axisLine={{ stroke: 'var(--border-sub)' }} />
        <YAxis tick={{ fill: 'var(--text-3)', fontSize: 9 }} width={50} axisLine={{ stroke: 'var(--border-sub)' }}
          tickFormatter={v => v != null ? (Math.abs(v) < 0.001 ? v.toExponential(1) : v.toFixed(3)) : ''} />
        <Tooltip content={<CustomTooltip />} />
        <Line
          type="monotone"
          dataKey="value"
          stroke={color}
          strokeWidth={3}
          strokeOpacity={1}
          strokeLinecap="round"
          strokeLinejoin="round"
          dot={{ r: 1.8, fill: color, strokeWidth: 0 }}
          activeDot={{ r: 4, strokeWidth: 0 }}
          connectNulls
          isAnimationActive={false}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
