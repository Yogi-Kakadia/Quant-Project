import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend, RadarChart, Radar, PolarGrid,
  PolarAngleAxis, PolarRadiusAxis, Cell,
} from 'recharts';

const COLORS = {
  'PMODE':    '#6366f1',
  'HECO-PDE': '#22c55e',
  'MODE':     '#f59e0b',
  'NSGA-II':  '#ef4444',
};
const getColor = (name, idx) =>
  COLORS[name] || ['#8b5cf6', '#06b6d4', '#ec4899', '#f43f5e'][idx % 4];

export function MetricComparisonBar({ data, metric = 'hypervolume' }) {
  const algorithms = Object.keys(data?.metrics?.[metric] || {});
  if (!algorithms.length) return null;

  const chartData = algorithms.map((alg, i) => ({
    algorithm: alg,
    value: data.metrics[metric][alg]?.final ?? data.metrics[metric][alg]?.mean ?? 0,
    color: getColor(alg, i),
  }));

  return (
    <div style={{ padding: '14px 16px', background: 'white', borderRadius: 8, border: '1px solid #e2e8f0', height: 260 }}>
      <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 10 }}>
        {metric.toUpperCase()} — Final Values
      </div>
      <ResponsiveContainer width="100%" height={200}>
        <BarChart data={chartData} layout="vertical" margin={{ top: 4, right: 16, left: 0, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
          <XAxis type="number" tick={{ fill: '#94a3b8', fontSize: 10 }}
            tickFormatter={v => Math.abs(v) < 0.001 ? v.toExponential(1) : v.toFixed(3)} />
          <YAxis dataKey="algorithm" type="category" width={80} tick={{ fill: '#475569', fontSize: 11, fontWeight: 600 }} />
          <Tooltip formatter={v => v?.toFixed(6)} contentStyle={{ fontSize: 11, borderRadius: 6 }} />
          <Bar dataKey="value" name="Final" radius={[0, 4, 4, 0]}>
            {chartData.map((d, i) => <Cell key={i} fill={d.color} />)}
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
  if (!algorithms.length) return null;

  const normalized = {};
  metrics.forEach(m => {
    const vals = algorithms.map(a => data.metrics[m]?.[a]?.final || 0);
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const range = max - min || 1;
    algorithms.forEach(a => {
      if (!normalized[a]) normalized[a] = {};
      const raw = data.metrics[m]?.[a]?.final || 0;
      const inverted = ['igd', 'gd', 'spread'].includes(m);
      normalized[a][m] = inverted ? 1 - (raw - min) / range : (raw - min) / range;
    });
  });

  const radarData = metrics.map(m => {
    const point = { metric: m.toUpperCase() };
    algorithms.forEach(a => { point[a] = +(normalized[a]?.[m] * 100).toFixed(1); });
    return point;
  });

  return (
    <div style={{ padding: '14px 16px', background: 'white', borderRadius: 8, border: '1px solid #e2e8f0', height: 320 }}>
      <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 4 }}>
        Algorithm Profile Radar
      </div>
      <div style={{ fontSize: 10, color: '#94a3b8', marginBottom: 8 }}>
        Normalized 0–100. Higher = better for all axes (IGD/GD/spread inverted).
      </div>
      <ResponsiveContainer width="100%" height={240}>
        <RadarChart data={radarData} outerRadius="70%">
          <PolarGrid stroke="#e2e8f0" />
          <PolarAngleAxis dataKey="metric" tick={{ fill: '#64748b', fontSize: 11, fontWeight: 600 }} />
          <PolarRadiusAxis domain={[0, 100]} tick={{ fill: '#94a3b8', fontSize: 9 }} />
          {algorithms.map((alg, i) => (
            <Radar key={alg} name={alg} dataKey={alg}
              stroke={getColor(alg, i)} fill={getColor(alg, i)}
              fillOpacity={0.15} strokeWidth={2} />
          ))}
          <Legend wrapperStyle={{ fontSize: 11 }} />
          <Tooltip contentStyle={{ fontSize: 11, borderRadius: 6 }} />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function WilcoxonTable({ data, metric = 'hypervolume' }) {
  const tests = data?.pairwise_tests?.[metric];
  if (!tests) return null;

  return (
    <div style={{ padding: '14px 16px', background: 'white', borderRadius: 8, border: '1px solid #e2e8f0' }}>
      <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 4 }}>
        Wilcoxon Rank-Sum — {metric.toUpperCase()}
      </div>
      <div style={{ fontSize: 10, color: '#94a3b8', marginBottom: 10 }}>
        Pairwise statistical significance tests (α = 0.05)
      </div>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
          <thead>
            <tr>
              {['Comparison', 'p-value', 'Significant?'].map(h => (
                <th key={h} style={{
                  textAlign: h === 'Significant?' ? 'center' : h === 'p-value' ? 'right' : 'left',
                  padding: '6px 8px', borderBottom: '1px solid #e2e8f0',
                  color: '#64748b', fontSize: 11, fontWeight: 600,
                }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Object.entries(tests).map(([key, result]) => (
              <tr key={key} style={{ borderBottom: '1px solid #f8fafc' }}>
                <td style={{ padding: '6px 8px', fontFamily: 'monospace', fontSize: 11, color: '#334155' }}>
                  {key.replace(/_vs_/, ' vs ')}
                </td>
                <td style={{ padding: '6px 8px', textAlign: 'right', fontFamily: 'monospace', fontSize: 11 }}>
                  {result.p_value?.toFixed(6) ?? '—'}
                </td>
                <td style={{ padding: '6px 8px', textAlign: 'center' }}>
                  {result.significant == null ? '—' : (
                    <span style={{ color: result.significant ? '#22c55e' : '#94a3b8', fontWeight: result.significant ? 700 : 400 }}>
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
