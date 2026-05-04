export default function MetricCard({ label, value, unit = '', trend, color }) {
  const formatted =
    value == null ? '—'
    : typeof value === 'number'
      ? !isFinite(value)         ? '∞'
      : Number.isInteger(value)  ? value.toLocaleString('en-US')
      : value > 0 && value < 0.0001 ? value.toExponential(3)
      : value > 9999             ? value.toLocaleString('en-US', { maximumFractionDigits: 0 })
      : value.toFixed(4)
    : value;

  return (
    <div className="metric-card" style={{ borderLeft: color ? `3px solid ${color}` : '1px solid var(--border)' }}>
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
          color: trend > 0 ? 'var(--success)' : 'var(--error)',
        }}>
          {trend > 0 ? '▲' : '▼'} {Math.abs(trend).toFixed(4)}
        </div>
      )}
    </div>
  );
}
