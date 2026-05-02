import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import {
  BeakerIcon,
  PlusCircleIcon,
  ArrowRightIcon,
  ChartPieIcon,
  Square3Stack3DIcon,
} from '@heroicons/react/20/solid';
import { fetchExperiments } from '../store/experimentsSlice';
import StatusBadge from '../components/Common/StatusBadge';
import PageHeader from '../components/Common/PageHeader';

export default function Dashboard() {
  const dispatch = useDispatch();
  const { list: experiments, loading } = useSelector(s => s.experiments);

  useEffect(() => { dispatch(fetchExperiments()); }, [dispatch]);

  const stats = {
    total:     experiments.length,
    completed: experiments.filter(e => e.status === 'completed').length,
    running:   experiments.filter(e => e.status === 'running').length,
    runs:      experiments.reduce((a, e) => a + (e.run_count || 0), 0),
  };

  return (
    <div>
      <PageHeader
        title="Research Dashboard"
        subtitle="PCA-guided multiobjective differential evolution platform"
        actions={
          <Link to="/experiments/new" className="btn btn-primary">
            <PlusCircleIcon style={{ width: 14, height: 14 }} />
            New Experiment
          </Link>
        }
      />

      {/* Stats Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 28 }}>
        <StatCard label="Total Experiments" value={stats.total} accent />
        <StatCard label="Completed" value={stats.completed} />
        <StatCard label="Running" value={stats.running} />
        <StatCard label="Algorithm Runs" value={stats.runs} />
      </div>

      {/* Main 2-col layout */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 240px', gap: 20, alignItems: 'start' }}>

        {/* Recent Experiments Table */}
        <div className="card">
          <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--border-sub)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span className="section-title" style={{ marginBottom: 0 }}>Recent Experiments</span>
            <Link to="/experiments" style={{ fontSize: 11, color: 'var(--accent)', fontWeight: 600 }}>
              View all →
            </Link>
          </div>

          {loading ? (
            <div style={{ padding: '48px 0', display: 'flex', justifyContent: 'center' }}>
              <div className="spinner" />
            </div>
          ) : experiments.length === 0 ? (
            <div className="empty-state">
              <BeakerIcon className="empty-state-icon" style={{ width: 32, height: 32 }} />
              <div className="empty-state-title">No experiments yet</div>
              <div className="empty-state-desc">Create your first experiment to get started.</div>
            </div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Problem</th>
                  <th>Runs</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {experiments.slice(0, 10).map(exp => (
                  <tr key={exp.id}>
                    <td>
                      <span style={{ fontWeight: 600, color: 'var(--text)' }}>{exp.name}</span>
                    </td>
                    <td style={{ color: 'var(--text-2)' }}>{exp.problem_name}</td>
                    <td style={{ color: 'var(--text-3)' }}>{exp.run_count || 0}</td>
                    <td><StatusBadge status={exp.status} /></td>
                    <td style={{ textAlign: 'right' }}>
                      <Link to={`/experiments/${exp.id}`} className="btn btn-ghost btn-sm">
                        Open <ArrowRightIcon style={{ width: 12, height: 12 }} />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Right Panel */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="section-label">Quick Access</div>

          <QuickCard
            icon={<ChartPieIcon style={{ width: 16, height: 16 }} />}
            label="Portfolio Optimizer"
            desc="Run PCA-guided portfolio optimization on real market data"
            to="/portfolio"
            color="var(--accent)"
          />
          <QuickCard
            icon={<Square3Stack3DIcon style={{ width: 16, height: 16 }} />}
            label="Hyperspectral Lab"
            desc="Multiobjective imaging analysis and classification"
            to="/hyperspectral"
            color="var(--green)"
          />
          <QuickCard
            icon={<BeakerIcon style={{ width: 16, height: 16 }} />}
            label="New Benchmark Run"
            desc="Test PMODE or HECO-PDE on ZDT, DTLZ, or CEC2017"
            to="/experiments/new"
            color="var(--amber)"
          />
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, accent }) {
  return (
    <div className="stat-card">
      <div className="stat-value" style={accent ? { color: 'var(--accent)' } : {}}>
        {value}
      </div>
      <div className="stat-label">{label}</div>
    </div>
  );
}

function QuickCard({ icon, label, desc, to, color }) {
  return (
    <Link to={to} style={{ textDecoration: 'none' }}>
      <div
        className="card"
        style={{ padding: 14, cursor: 'pointer', transition: 'border-color 0.15s' }}
        onMouseEnter={e => e.currentTarget.style.borderColor = color}
        onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
          <span style={{ color }}>{icon}</span>
          <span style={{ fontWeight: 700, fontSize: 13, color: 'var(--text)' }}>{label}</span>
        </div>
        <p style={{ fontSize: 11, color: 'var(--text-3)', margin: 0, lineHeight: 1.5 }}>{desc}</p>
      </div>
    </Link>
  );
}
