import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend, RadarChart, Radar, PolarGrid,
  PolarAngleAxis, PolarRadiusAxis,
} from 'recharts';

const COLORS = {
  'PMODE': '#6366f1',
  'HECO-PDE': '#22c55e',
  'MODE': '#f59e0b',
  'NSGA-II': '#ef4444',
};
const getColor = (name, idx) => COLORS[name] || ['#8b5cf6', '#06b6d4', '#ec4899'][idx % 3];

export function MetricComparisonBar({ data, metric = 'hypervolume' }) {
  const algorithms = Object.keys(data?.metrics?.[metric] || {});
  const chartData = algorithms.map((alg, i) => ({
    algorithm: alg,
    mean: data.metrics[metric][alg]?.mean,
    std: data.metrics[metric][alg]?.std,
    final: data.metrics[metric][alg]?.final,
    color: getColor(alg, i),
  }));

  return (
    <div className="card" style={{ height: 300 }}>
      <h3 style={{ margin: '0 0 16px', fontSize: '0.875rem', fontWeight: 600 }}>
        {metric.toUpperCase()} Comparison
      </h3>
      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={chartData} layout="vertical">
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
          <XAxis type="number" tick={{ fill: '#94a3b8', fontSize: 11 }}
            tickFormatter={v => v?.toFixed(4)} />
          <YAxis dataKey="algorithm" type="category" width={80} tick={{ fill: '#94a3b8', fontSize: 11 }} />
          <Tooltip formatter={v => v?.toFixed(6)} />
          <Bar dataKey="mean" name="Mean" radius={[0, 4, 4, 0]}>
            {chartData.map((d, i) => (
              <Bar key={i} fill={d.color} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function AlgorithmRadar({ data }) {
  if (!data?.metrics) return null;

  const metrics = ['hypervolume', 'igd', 'gd', 'spread'];
  const algorithms = Object.keys(data.metrics.hypervolume || {});

  // Normalize each metric to 0-1 for radar display
  const normalized = {};
  metrics.forEach(m => {
    const vals = algorithms.map(a => data.metrics[m]?.[a]?.final || 0);
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const range = max - min || 1;
    algorithms.forEach(a => {
      if (!normalized[a]) normalized[a] = {};
      const raw = data.metrics[m]?.[a]?.final || 0;
      // For IGD/GD/spread, lower is better — invert
      const inverted = ['igd', 'gd', 'spread'].includes(m);
      normalized[a][m] = inverted
        ? 1 - (raw - min) / range
        : (raw - min) / range;
    });
  });

  const radarData = metrics.map(m => {
    const point = { metric: m.toUpperCase() };
    algorithms.forEach(a => { point[a] = +(normalized[a]?.[m] * 100).toFixed(1); });
    return point;
  });

  return (
    <div className="card" style={{ height: 340 }}>
      <h3 style={{ margin: '0 0 12px', fontSize: '0.875rem', fontWeight: 600 }}>
        Algorithm Profile Radar
      </h3>
      <p style={{ margin: '0 0 12px', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
        Normalized 0-100. Higher = better for all metrics (IGD/GD/spread inverted).
      </p>
      <ResponsiveContainer width="100%" height={250}>
        <RadarChart data={radarData} outerRadius="70%">
          <PolarGrid stroke="var(--border)" />
          <PolarAngleAxis dataKey="metric" tick={{ fill: '#94a3b8', fontSize: 11 }} />
          <PolarRadiusAxis domain={[0, 100]} tick={{ fill: '#94a3b8', fontSize: 9 }} />
          {algorithms.map((alg, i) => (
            <Radar
              key={alg}
              name={alg}
              dataKey={alg}
              stroke={getColor(alg, i)}
              fill={getColor(alg, i)}
              fillOpacity={0.15}
              strokeWidth={2}
            />
          ))}
          <Legend wrapperStyle={{ fontSize: '0.8rem' }} />
          <Tooltip />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function WilcoxonTable({ data, metric = 'hypervolume' }) {
  const tests = data?.pairwise_tests?.[metric];
  if (!tests) return null;

  return (
    <div className="card">
      <h3 style={{ margin: '0 0 12px', fontSize: '0.875rem', fontWeight: 600 }}>
        Wilcoxon Rank-Sum Test — {metric.toUpperCase()}
      </h3>
      <p style={{ margin: '0 0 12px', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
        Pairwise statistical significance tests (α = 0.05)
      </p>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
          <thead>
            <tr>
              <th style={{ textAlign: 'left', padding: '6px 8px', borderBottom: '1px solid var(--border)', color: 'var(--text-secondary)' }}>Comparison</th>
              <th style={{ textAlign: 'right', padding: '6px 8px', borderBottom: '1px solid var(--border)', color: 'var(--text-secondary)' }}>p-value</th>
              <th style={{ textAlign: 'center', padding: '6px 8px', borderBottom: '1px solid var(--border)', color: 'var(--text-secondary)' }}>Significant?</th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(tests).map(([key, result]) => (
              <tr key={key} style={{ borderBottom: '1px solid var(--border)' }}>
                <td style={{ padding: '6px 8px', fontFamily: 'monospace' }}>{key.replace(/_vs_/, ' vs ')}</td>
                <td style={{ padding: '6px 8px', textAlign: 'right', fontFamily: 'monospace' }}>
                  {result.p_value?.toFixed(6) ?? '—'}
                </td>
                <td style={{ padding: '6px 8px', textAlign: 'center' }}>
                  {result.significant == null ? '—' : (
                    <span style={{
                      color: result.significant ? '#22c55e' : '#94a3b8',
                      fontWeight: result.significant ? 700 : 400,
                    }}>
                      {result.significant ? '✓ Yes' : '✗ No'}
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
