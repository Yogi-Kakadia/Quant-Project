import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend,
} from 'recharts';

const COLORS = {
  'PMODE': '#6366f1',
  'HECO-PDE': '#22c55e',
  'MODE': '#f59e0b',
  'NSGA-II': '#ef4444',
};
const getColor = (name, idx) => COLORS[name] || ['#8b5cf6','#06b6d4','#ec4899'][idx % 3];

const MetricTooltip = ({ active, payload, label, metric }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: 'var(--bg-secondary)',
      border: '1px solid var(--border)',
      borderRadius: 8,
      padding: '8px 12px',
      fontSize: '0.8rem',
    }}>
      <div style={{ color: 'var(--text-secondary)', marginBottom: 4 }}>Gen {label}</div>
      {payload.map(p => (
        <div key={p.name} style={{ color: p.color }}>
          {p.name}: {p.value?.toFixed(6) ?? '—'}
        </div>
      ))}
    </div>
  );
};

export default function ConvergenceChart({ data, metric = 'hypervolume', title }) {
  const metricLabels = {
    hypervolume: 'Hypervolume',
    igd: 'IGD (lower = better)',
    gd: 'GD',
    spread: 'Spread',
    n_pareto: 'Pareto Front Size',
    n_feasible: 'Feasible Solutions',
    avg_violation: 'Avg. Constraint Violation',
  };

  const algorithms = Object.keys(data || {});
  if (!algorithms.length) {
    return (
      <div className="card" style={{ height: 320, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <span style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>No convergence data yet</span>
      </div>
    );
  }

  // Merge all generation series by gen number
  const maxGen = Math.max(...algorithms.map(alg => {
    const gens = data[alg]?.generations || [];
    return gens.length ? gens[gens.length - 1].generation_number : 0;
  }));

  const chartData = [];
  for (let g = 0; g <= maxGen; g += Math.max(1, Math.floor(maxGen / 100))) {
    const point = { gen: g };
    algorithms.forEach(alg => {
      const gens = data[alg]?.generations || [];
      const entry = gens.find(e => e.generation_number === g)
        || gens.reduce((closest, e) =>
          Math.abs(e.generation_number - g) < Math.abs(closest.generation_number - g) ? e : closest,
          gens[0]
        );
      point[alg] = entry?.[metric];
    });
    chartData.push(point);
  }

  return (
    <div className="card" style={{ height: 320 }}>
      <h3 style={{ margin: '0 0 16px', fontSize: '0.9rem', fontWeight: 600 }}>
        {title || metricLabels[metric] || metric} Convergence
      </h3>
      <ResponsiveContainer width="100%" height={240}>
        <LineChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
          <XAxis dataKey="gen" tick={{ fill: '#94a3b8', fontSize: 11 }}
            label={{ value: 'Generation', position: 'insideBottom', offset: -5, fill: '#94a3b8', fontSize: 11 }} />
          <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} width={70}
            tickFormatter={v => v != null ? (Math.abs(v) < 0.001 ? v.toExponential(1) : v.toFixed(3)) : ''} />
          <Tooltip content={<MetricTooltip metric={metric} />} />
          <Legend wrapperStyle={{ fontSize: '0.8rem', paddingTop: 8 }} />
          {algorithms.map((alg, i) => (
            <Line
              key={alg}
              type="monotone"
              dataKey={alg}
              stroke={getColor(alg, i)}
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4 }}
              connectNulls
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function LiveConvergenceChart({ history, algorithm, metric = 'hypervolume' }) {
  const data = (history || []).map(h => ({
    gen: h.gen,
    value: h.metrics?.[metric],
  }));

  return (
    <div className="card" style={{ height: 260 }}>
      <h3 style={{ margin: '0 0 12px', fontSize: '0.875rem', fontWeight: 600 }}>
        {metric.toUpperCase()} — Live
      </h3>
      <ResponsiveContainer width="100%" height={195}>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
          <XAxis dataKey="gen" tick={{ fill: '#94a3b8', fontSize: 10 }} />
          <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} width={60}
            tickFormatter={v => v != null ? v.toFixed(3) : ''} />
          <Tooltip formatter={(v) => v?.toFixed(6)} labelFormatter={l => `Gen ${l}`} />
          <Line
            type="monotone"
            dataKey="value"
            name={algorithm}
            stroke="#6366f1"
            strokeWidth={2}
            dot={false}
            connectNulls
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
