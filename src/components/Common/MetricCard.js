export default function MetricCard({ label, value, unit = '', trend, color = 'var(--accent)' }) {
  const formatted = value == null
    ? '—'
    : typeof value === 'number'
      ? value < 0.001 ? value.toExponential(3)
      : value > 10000 ? value.toFixed(0)
      : value.toFixed(4)
    : value;

  return (
    <div className="metric-card">
      <div className="metric-label">{label}</div>
      <div className="metric-value" style={{ color }}>
        {formatted}
        {unit && <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginLeft: 4 }}>{unit}</span>}
      </div>
      {trend != null && (
        <div style={{ fontSize: '0.75rem', color: trend > 0 ? '#22c55e' : '#ef4444', marginTop: 4 }}>
          {trend > 0 ? '▲' : '▼'} {Math.abs(trend).toFixed(4)}
        </div>
      )}
    </div>
  );
}
