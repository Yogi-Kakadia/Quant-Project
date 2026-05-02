export default function MetricCard({ label, value, unit = '', trend, color }) {
  const formatted =
    value == null ? '—'
    : typeof value === 'number'
      ? value < 0.001 ? value.toExponential(2)
      : value > 9999  ? value.toLocaleString('en-US', { maximumFractionDigits: 0 })
      : value.toFixed(4)
    : value;

  return (
    <div className="metric-card">
      <div className="metric-label">{label}</div>
      <div className="metric-value" style={color ? { color } : {}}>
        {formatted}
        {unit && <span style={{ fontSize: 11, color: 'var(--text-3)', marginLeft: 3, fontWeight: 500 }}>{unit}</span>}
      </div>
      {trend != null && (
        <div style={{
          fontSize: 10,
          marginTop: 4,
          fontWeight: 700,
          color: trend > 0 ? 'var(--green)' : 'var(--red)',
        }}>
          {trend > 0 ? '▲' : '▼'} {Math.abs(trend).toFixed(4)}
        </div>
      )}
    </div>
  );
}
