import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { fetchExperiments } from '../store/experimentsSlice';
import StatusBadge from '../components/Common/StatusBadge';

export default function Dashboard() {
  const dispatch = useDispatch();
  const { list: experiments, loading } = useSelector(s => s.experiments);

  useEffect(() => {
    dispatch(fetchExperiments());
  }, [dispatch]);

  const stats = {
    total: experiments.length,
    completed: experiments.filter(e => e.status === 'completed').length,
    running: experiments.filter(e => e.status === 'running').length,
    totalRuns: experiments.reduce((a, e) => a + (e.run_count || 0), 0),
  };

  return (
    <div style={{ padding: '2rem', maxWidth: 1100 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 800 }}>
            PCA-DE Optimization Lab
          </h1>
          <p style={{ margin: '6px 0 0', color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
            Multiobjective Differential Evolution Enhanced with PCA for Constrained Optimization
          </p>
        </div>
        <Link to="/experiments/new" className="btn btn-primary" style={{ textDecoration: 'none' }}>
          + New Experiment
        </Link>
      </div>

      {/* Stats Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1rem', marginBottom: '2rem' }}>
        {[
          { label: 'Experiments', value: stats.total, color: 'var(--accent)' },
          { label: 'Completed', value: stats.completed, color: '#22c55e' },
          { label: 'Running', value: stats.running, color: '#f59e0b' },
          { label: 'Total Runs', value: stats.totalRuns, color: '#8b5cf6' },
        ].map(s => (
          <div key={s.label} className="metric-card">
            <div className="metric-label">{s.label}</div>
            <div className="metric-value" style={{ color: s.color }}>{s.value}</div>
          </div>
        ))}
      </div>

      {/* Algorithm Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1rem', marginBottom: '2rem' }}>
        {[
          {
            name: 'PMODE',
            badge: 'PCA-Enhanced',
            desc: 'Dominance-based DE with PCA-projection operator. NSGA-II style selection.',
            color: '#6366f1',
          },
          {
            name: 'HECO-PDE',
            badge: '#1 CEC 2018',
            desc: 'Decomposition-based (MOEA/D) + PCA mutation + epsilon-constraint + external archive.',
            color: '#22c55e',
          },
          {
            name: 'MODE',
            badge: 'Baseline',
            desc: 'Standard MODE without PCA. Compare to measure PCA benefit.',
            color: '#f59e0b',
          },
          {
            name: 'NSGA-II',
            badge: 'Classic EA',
            desc: 'Reference algorithm — SBX crossover + polynomial mutation.',
            color: '#ef4444',
          },
        ].map(a => (
          <div key={a.name} className="card" style={{ borderLeft: `3px solid ${a.color}` }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
              <strong style={{ fontSize: '1rem' }}>{a.name}</strong>
              <span style={{
                background: `${a.color}22`,
                color: a.color,
                padding: '2px 8px',
                borderRadius: 4,
                fontSize: '0.7rem',
                fontWeight: 700,
              }}>{a.badge}</span>
            </div>
            <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>{a.desc}</p>
          </div>
        ))}
      </div>

      {/* Recent Experiments */}
      <h2 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '1rem' }}>Recent Experiments</h2>

      {loading ? (
        <div style={{ color: 'var(--text-secondary)', textAlign: 'center', padding: '3rem' }}>Loading...</div>
      ) : experiments.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
          <div style={{ fontSize: '2rem', marginBottom: 12 }}>🧪</div>
          <p style={{ color: 'var(--text-secondary)', margin: 0 }}>
            No experiments yet. <Link to="/experiments/new" style={{ color: 'var(--accent-hover)' }}>Create your first one</Link>.
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {experiments.slice(0, 8).map(exp => (
            <Link
              key={exp.id}
              to={`/experiments/${exp.id}`}
              style={{ textDecoration: 'none' }}
            >
              <div className="card" style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                cursor: 'pointer', transition: 'border-color 0.15s',
              }}
                onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--accent)'}
                onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}
              >
                <div>
                  <div style={{ fontWeight: 600, marginBottom: 4 }}>{exp.name}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    Problem: <strong style={{ color: 'var(--accent-hover)' }}>{exp.problem_name}</strong>
                    {' · '}{exp.run_count} run{exp.run_count !== 1 ? 's' : ''}
                    {' · '}{new Date(exp.created_at).toLocaleDateString()}
                  </div>
                </div>
                <StatusBadge status={exp.status} />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
