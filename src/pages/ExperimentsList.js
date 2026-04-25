import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { fetchExperiments, deleteExperiment } from '../store/experimentsSlice';
import StatusBadge from '../components/Common/StatusBadge';

export default function ExperimentsList() {
  const dispatch = useDispatch();
  const { list, loading } = useSelector(s => s.experiments);

  useEffect(() => {
    dispatch(fetchExperiments());
  }, [dispatch]);

  const handleDelete = async (e, id) => {
    e.preventDefault();
    if (!window.confirm('Delete this experiment and all its runs?')) return;
    dispatch(deleteExperiment(id));
  };

  return (
    <div style={{ padding: '2rem', maxWidth: 1000 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <h1 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 800 }}>All Experiments</h1>
        <Link to="/experiments/new" className="btn btn-primary" style={{ textDecoration: 'none' }}>
          + New Experiment
        </Link>
      </div>

      {loading && (
        <div style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '3rem' }}>Loading...</div>
      )}

      {!loading && list.length === 0 && (
        <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
          <div style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>🧬</div>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '1rem' }}>
            No experiments yet. Start by configuring a problem and algorithm.
          </p>
          <Link to="/experiments/new" className="btn btn-primary" style={{ textDecoration: 'none' }}>
            Create First Experiment
          </Link>
        </div>
      )}

      {!loading && list.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {list.map(exp => (
            <div key={exp.id} className="card" style={{
              display: 'grid',
              gridTemplateColumns: '1fr auto auto',
              gap: '1rem',
              alignItems: 'center',
            }}>
              <Link to={`/experiments/${exp.id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                <div style={{ fontWeight: 600, marginBottom: 4 }}>{exp.name}</div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: 4 }}>
                  <span style={{ color: 'var(--accent-hover)', fontWeight: 600 }}>{exp.problem_name}</span>
                  {' · '}{exp.run_count} run{exp.run_count !== 1 ? 's' : ''}
                  {exp.description && ` · ${exp.description.slice(0, 60)}`}
                </div>
                {/* Per-run config summary */}
                {exp.runs?.length > 0 && (
                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: 4 }}>
                    {exp.runs.map(run => {
                      const c = run.config || {};
                      return (
                        <span key={run.id} style={{
                          fontSize: '0.7rem', padding: '2px 7px', borderRadius: 10,
                          background: 'var(--bg-secondary)', border: '1px solid var(--border)',
                          color: 'var(--text-secondary)',
                        }}>
                          <span style={{ color: 'var(--accent-hover)', fontWeight: 600 }}>{run.algorithm_name}</span>
                          {' '}pop={c.pop_size ?? 100} gen={c.max_gen ?? 200} F={c.F ?? 0.5} CR={c.CR ?? 0.9}
                          {c.pca_components ? ` PCA=${c.pca_components}` : ' PCA=Auto'}
                        </span>
                      );
                    })}
                  </div>
                )}
                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                  {new Date(exp.created_at).toLocaleString()}
                </div>
              </Link>
              <StatusBadge status={exp.status} />
              <button
                className="btn btn-secondary"
                onClick={e => handleDelete(e, exp.id)}
                style={{ padding: '4px 10px', fontSize: '0.75rem' }}
              >
                Delete
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
