import React, { useState, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate, Link } from 'react-router-dom';
import {
  PresentationChartLineIcon,
  ChartBarIcon,
  ArrowTrendingDownIcon,
  ChartPieIcon,
  RocketLaunchIcon,
} from '@heroicons/react/24/outline';
import { fetchExperiments } from '../store/experimentsSlice';
import PageHeader from '../components/Common/PageHeader';

function InfoCard({ label, value, sub, color }) {
  return (
    <div className="metric-card">
      <div className="metric-label">{label}</div>
      <div className="metric-value" style={color ? { color } : {}}>{value ?? '—'}</div>
      {sub && <div style={{ fontSize: 10, color: 'var(--text-3)', marginTop: 4 }}>{sub}</div>}
    </div>
  );
}

function FeatureCard({ icon: Icon, title, desc, accent }) {
  return (
    <div className="card" style={{ padding: '14px 16px', borderTop: `3px solid ${accent}` }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
        <Icon style={{ width: 15, height: 15, color: accent, flexShrink: 0 }} />
        <span style={{ fontWeight: 700, fontSize: 12, color: 'var(--text)' }}>{title}</span>
      </div>
      <p style={{ fontSize: 11, color: 'var(--text-2)', lineHeight: 1.55, margin: 0 }}>{desc}</p>
    </div>
  );
}

export default function PortfolioAnalytics() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { list: experiments } = useSelector(s => s.experiments);
  const [selectedExp, setSelectedExp] = useState(null);

  useEffect(() => { dispatch(fetchExperiments()); }, [dispatch]);

  const completedExps = experiments.filter(e => e.status === 'completed');
  const exp = selectedExp
    ? experiments.find(e => e.id === selectedExp)
    : completedExps[0] || null;

  const completedRuns = exp?.runs?.filter(r => r.status === 'completed') || [];
  const bestRun = completedRuns.reduce((best, r) => {
    if (!best) return r;
    return (r.final_hypervolume ?? 0) > (best.final_hypervolume ?? 0) ? r : best;
  }, null);

  return (
    <div>
      <PageHeader
        title="Portfolio Analytics"
        subtitle="Backtest performance, risk decomposition and Pareto-front analysis"
        actions={
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <select
              className="input"
              style={{ width: 260, fontSize: 12 }}
              value={selectedExp || ''}
              onChange={e => setSelectedExp(e.target.value || null)}
            >
              <option value="">{completedExps.length ? 'Latest completed experiment' : 'No completed experiments yet'}</option>
              {completedExps.map(e => (
                <option key={e.id} value={e.id}>{e.name}</option>
              ))}
            </select>
            <button className="btn btn-primary" onClick={() => navigate('/portfolio')}>
              <RocketLaunchIcon style={{ width: 13, height: 13 }} />
              New Run
            </button>
          </div>
        }
      />

      {exp ? (
        <>
          {/* Metrics from best run */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 20 }}>
            <InfoCard label="Best Hypervolume"  value={bestRun?.final_hypervolume?.toFixed(4)} color="#6366f1" sub={bestRun?.algorithm_name} />
            <InfoCard label="Best IGD"          value={bestRun?.final_igd?.toFixed(4)}         color="#22c55e" sub="lower is better" />
            <InfoCard label="Pareto Front Size" value={bestRun?.final_n_pareto}                color="#f59e0b" sub="non-dominated solutions" />
            <InfoCard label="Completed Runs"    value={completedRuns.length}                                  sub={`of ${exp.runs?.length ?? 0} total`} />
          </div>

          {/* Run summary table */}
          <div className="card" style={{ padding: 16, marginBottom: 14 }}>
            <div className="section-title" style={{ marginBottom: 10 }}>Run Results — {exp.name}</div>
            {completedRuns.length === 0 ? (
              <div style={{ color: 'var(--text-3)', fontSize: 12, padding: '20px 0', textAlign: 'center' }}>
                No completed runs in this experiment.
              </div>
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)' }}>
                    {['Algorithm', 'Hypervolume', 'IGD', 'Pareto Size', 'Duration', ''].map(h => (
                      <th key={h} style={{ textAlign: 'left', padding: '6px 10px', color: 'var(--text-3)', fontSize: 10, fontWeight: 700, textTransform: 'uppercase' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {completedRuns.map(r => (
                    <tr key={r.id} style={{ borderBottom: '1px solid var(--border-sub)' }}>
                      <td style={{ padding: '8px 10px', fontWeight: 700, color: 'var(--accent)' }}>{r.algorithm_name}</td>
                      <td style={{ padding: '8px 10px', fontVariantNumeric: 'tabular-nums' }}>{r.final_hypervolume?.toFixed(4) ?? '—'}</td>
                      <td style={{ padding: '8px 10px', fontVariantNumeric: 'tabular-nums' }}>{r.final_igd?.toFixed(4) ?? '—'}</td>
                      <td style={{ padding: '8px 10px' }}>{r.final_n_pareto ?? '—'}</td>
                      <td style={{ padding: '8px 10px', color: 'var(--text-3)' }}>{r.duration_seconds ? `${r.duration_seconds.toFixed(0)}s` : '—'}</td>
                      <td style={{ padding: '8px 10px' }}>
                        <Link to={`/experiments/${exp.id}`} style={{ fontSize: 11, color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 }}>
                          View →
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* View full experiment */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 14 }}>
            <Link to={`/experiments/${exp.id}`}>
              <button className="btn btn-secondary">Open Experiment Detail →</button>
            </Link>
          </div>
        </>
      ) : (
        <div className="card" style={{ padding: '40px 24px', textAlign: 'center', marginBottom: 20 }}>
          <PresentationChartLineIcon style={{ width: 36, height: 36, color: 'var(--text-3)', margin: '0 auto 12px' }} />
          <div style={{ fontWeight: 700, color: 'var(--text)', marginBottom: 6 }}>No completed experiments yet</div>
          <div style={{ fontSize: 12, color: 'var(--text-3)', marginBottom: 16 }}>
            Run a portfolio optimisation experiment first, then come back here to review results.
          </div>
          <button className="btn btn-primary" onClick={() => navigate('/portfolio')}>
            <RocketLaunchIcon style={{ width: 13, height: 13 }} />
            Go to Portfolio Optimizer
          </button>
        </div>
      )}

      {/* Feature overview */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 12 }}>
        <FeatureCard
          icon={PresentationChartLineIcon}
          title="Pareto-front Convergence"
          desc="Track how the non-dominated set evolves across generations — hypervolume, IGD, and GD metrics computed live."
          accent="#6366f1"
        />
        <FeatureCard
          icon={ChartPieIcon}
          title="Multi-objective Trade-offs"
          desc="Visualise the complete Pareto front of risk vs. return solutions — each point is an actionable portfolio allocation."
          accent="#22c55e"
        />
        <FeatureCard
          icon={ArrowTrendingDownIcon}
          title="Algorithm Benchmarking"
          desc="Compare PMODE, HECO-PDE, NSGA-II and MODE side-by-side using Wilcoxon rank-sum statistical tests."
          accent="#f59e0b"
        />
        <FeatureCard
          icon={ChartBarIcon}
          title="PCA Factor Compression"
          desc="PCA-DE algorithms compress the asset covariance structure to drive mutation — fewer evaluations, faster convergence."
          accent="#ef4444"
        />
      </div>
    </div>
  );
}
