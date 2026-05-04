export default function StatusBadge({ status }) {
  if (!status) return null;
  const label = status.charAt(0).toUpperCase() + status.slice(1);
  const colorMap = {
    running:   '#f0f9ff',
    completed: '#ecfdf5',
    pending:   '#f8fafc',
    failed:    '#fef2f2',
    cancelled: '#f5f5f5',
    created:   '#f8fafc',
  };
  const textMap = {
    running:   '#0ea5e9',
    completed: '#10b981',
    pending:   '#64748b',
    failed:    '#ef4444',
    cancelled: '#737373',
    created:   '#64748b',
  };
  const borderMap = {
    running:   '#bae6fd',
    completed: '#a7f3d0',
    pending:   '#e2e8f0',
    failed:    '#fecaca',
    cancelled: '#e5e5e5',
    created:   '#e2e8f0',
  };

  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', padding: '1px 8px', borderRadius: 12,
      fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em',
      background: colorMap[status] || '#f8fafc',
      color: textMap[status] || '#64748b',
      border: `1px solid ${borderMap[status] || '#e2e8f0'}`,
    }}>
      {status === 'running' && (
        <span className="animate-pulse-dot" style={{
          width: 5, height: 5, borderRadius: '50%', background: '#0ea5e9', marginRight: 5
        }} />
      )}
      {label}
    </span>
  );
}
