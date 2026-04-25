export default function StatusBadge({ status }) {
  return (
    <span className={`badge badge-${status}`}>
      {status === 'running' && <span className="animate-pulse-dot" style={{ marginRight: 4 }}>●</span>}
      {status}
    </span>
  );
}
