import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { PlusCircleIcon, BeakerIcon, TrashIcon, ArrowRightIcon } from '@heroicons/react/20/solid';
import { fetchExperiments, deleteExperiment } from '../store/experimentsSlice';
import StatusBadge from '../components/Common/StatusBadge';
import PageHeader from '../components/Common/PageHeader';

export default function ExperimentsList() {
  const dispatch = useDispatch();
  const { list, loading } = useSelector(s => s.experiments);

  useEffect(() => { dispatch(fetchExperiments()); }, [dispatch]);

  const handleDelete = async (e, id) => {
    e.preventDefault();
    e.stopPropagation();
    if (!window.confirm('Delete this experiment and all its runs?')) return;
    dispatch(deleteExperiment(id));
  };

  return (
    <div>
      <PageHeader
        title="Experiments"
        subtitle="All benchmark runs and algorithm comparisons"
        actions={
          <Link to="/experiments/new" className="btn btn-primary">
            <PlusCircleIcon style={{ width: 14, height: 14 }} />
            New Experiment
          </Link>
        }
      />

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '60px 0' }}>
          <div className="spinner" />
        </div>
      ) : list.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <BeakerIcon className="empty-state-icon" style={{ width: 32, height: 32 }} />
            <div className="empty-state-title">No experiments yet</div>
            <div className="empty-state-desc" style={{ marginBottom: 16 }}>
              Start by configuring a problem and selecting algorithms to compare.
            </div>
            <Link to="/experiments/new" className="btn btn-primary">
              Create First Experiment
            </Link>
          </div>
        </div>
      ) : (
        <div className="card">
          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Problem</th>
                <th>Algorithms</th>
                <th>Runs</th>
                <th>Created</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {list.map(exp => (
                <tr key={exp.id}>
                  <td>
                    <Link
                      to={`/experiments/${exp.id}`}
                      style={{ fontWeight: 600, color: 'var(--text)', textDecoration: 'none' }}
                    >
                      {exp.name}
                    </Link>
                    {exp.description && (
                      <div style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 2 }}>
                        {exp.description.slice(0, 70)}
                      </div>
                    )}
                  </td>
                  <td>
                    <span style={{ fontWeight: 600, color: 'var(--accent)', fontSize: 12 }}>
                      {exp.problem_name}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                      {(exp.runs || []).map(run => (
                        <span key={run.id} style={{
                          fontSize: 10, fontWeight: 700, padding: '2px 7px',
                          borderRadius: 100, background: 'var(--accent-bg)', color: 'var(--accent)',
                        }}>
                          {run.algorithm_name}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td style={{ color: 'var(--text-3)', fontSize: 12 }}>
                    {exp.run_count ?? (exp.runs?.length ?? 0)}
                  </td>
                  <td style={{ color: 'var(--text-3)', fontSize: 11, whiteSpace: 'nowrap' }}>
                    {new Date(exp.created_at).toLocaleDateString()}
                  </td>
                  <td><StatusBadge status={exp.status} /></td>
                  <td>
                    <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                      <Link to={`/experiments/${exp.id}`} className="btn btn-ghost btn-sm">
                        Open <ArrowRightIcon style={{ width: 11, height: 11 }} />
                      </Link>
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={e => handleDelete(e, exp.id)}
                      >
                        <TrashIcon style={{ width: 11, height: 11 }} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
