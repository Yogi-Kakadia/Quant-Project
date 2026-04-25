import { useEffect, useState, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { fetchExperiment } from '../store/experimentsSlice';
import { experimentsAPI, problemsAPI } from '../api/client';
import { useSimulationWebSocket } from '../hooks/useWebSocket';
import { LiveParetoChart } from '../components/Charts/ParetoFrontChart';
import { LiveConvergenceChart } from '../components/Charts/ConvergenceChart';
import { PCAExplainedVariance } from '../components/Charts/PCAChart';
import StatusBadge from '../components/Common/StatusBadge';
import MetricCard from '../components/Common/MetricCard';

function formatETA(seconds) {
  if (!seconds || seconds <= 0) return null;
  if (seconds < 60) return `~${Math.round(seconds)}s left`;
  if (seconds < 3600) return `~${Math.floor(seconds / 60)}m ${Math.round(seconds % 60)}s left`;
  return `~${Math.floor(seconds / 3600)}h ${Math.floor((seconds % 3600) / 60)}m left`;
}

function ConfigBadge({ label, value }) {
  return (
    <span style={{
      display: 'inline-flex', flexDirection: 'column', alignItems: 'center',
      padding: '4px 10px', borderRadius: 8,
      background: 'var(--bg-secondary)', border: '1px solid var(--border)',
      fontSize: '0.7rem', lineHeight: 1.3,
    }}>
      <span style={{ color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>{label}</span>
      <span style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: '0.8rem' }}>{value}</span>
    </span>
  );
}

function RunMonitor({ run, problemName }) {
  const simState = useSelector(s => s.simulation.runs[run.id]);
  const { cancel } = useSimulationWebSocket(
    run.status === 'running' ? run.id : null
  );

  const [trueFront, setTrueFront] = useState(null);
  const startTimeRef = useRef(null);
  const [, forceUpdate] = useState(0);

  useEffect(() => {
    if (problemName) {
      problemsAPI.get(problemName).then(r => {
        if (r.data.true_pareto_front) setTrueFront(r.data.true_pareto_front);
      }).catch(() => {});
    }
  }, [problemName]);

  // tick every second while running to keep ETA fresh
  useEffect(() => {
    if (run.status !== 'running') return;
    const t = setInterval(() => forceUpdate(n => n + 1), 1000);
    return () => clearInterval(t);
  }, [run.status]);

  const live = simState || {};
  const metrics = live.metrics || {};
  const pareto = live.paretoFront || (run.final_pareto_front?.map(p => ({ f: p.f })) || []);
  const algorithm = run.algorithm_name;
  const isRunning = run.status === 'running';
  const progress = live.progress || 0;
  const cfg = run.config || {};

  // ETA calculation: use run.started_at from DB poll
  const eta = (() => {
    if (!isRunning || !live.currentGen || live.currentGen < 2) return null;
    const startedAt = run.started_at ? new Date(run.started_at).getTime() : null;
    if (!startedAt) return null;
    const elapsed = (Date.now() - startedAt) / 1000;
    const rate = elapsed / live.currentGen;
    const maxGen = live.maxGen || cfg.max_gen || 0;
    const remaining = maxGen - live.currentGen;
    return rate * remaining;
  })();

  // Config params to display
  const configParams = [
    { label: 'Pop', value: cfg.pop_size ?? 100 },
    { label: 'Gens', value: cfg.max_gen ?? 200 },
    { label: 'F', value: cfg.F ?? 0.5 },
    { label: 'CR', value: cfg.CR ?? 0.9 },
    { label: 'PCA', value: cfg.pca_components ? cfg.pca_components : 'Auto' },
    { label: 'Interval', value: `${cfg.pca_interval ?? 5}g` },
    ...(cfg.archive_size ? [{ label: 'Archive', value: cfg.archive_size }] : []),
    ...(cfg.seed != null ? [{ label: 'Seed', value: cfg.seed }] : []),
  ];

  return (
    <div style={{ marginBottom: '2rem' }}>
      {/* Header row */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <strong style={{ fontSize: '1rem' }}>{algorithm}</strong>
          <StatusBadge status={run.status} />
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          {isRunning && (
            <>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                Gen {live.currentGen || 0} / {live.maxGen || cfg.max_gen || '?'}
              </span>
              {eta && (
                <span style={{ fontSize: '0.75rem', color: '#f59e0b', fontWeight: 600 }}>
                  {formatETA(eta)}
                </span>
              )}
              <button className="btn btn-danger" onClick={cancel} style={{ padding: '4px 10px', fontSize: '0.75rem' }}>
                Cancel
              </button>
            </>
          )}
          {run.status === 'completed' && run.duration_seconds && (
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
              Completed in {run.duration_seconds.toFixed(1)}s
            </span>
          )}
        </div>
      </div>

      {/* Config params */}
      <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginBottom: '0.75rem' }}>
        {configParams.map(p => <ConfigBadge key={p.label} label={p.label} value={p.value} />)}
      </div>

      {isRunning && (
        <div style={{ marginBottom: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4, fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
            <span>Progress</span><span>{progress.toFixed(1)}%</span>
          </div>
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${progress}%` }} />
          </div>
        </div>
      )}

      {/* Metrics Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.75rem', marginBottom: '1rem' }}>
        <MetricCard label="Hypervolume" value={metrics.hypervolume ?? run.final_hypervolume} color="#6366f1" />
        <MetricCard label="IGD" value={metrics.igd ?? run.final_igd} color="#22c55e" />
        <MetricCard label="Pareto Solutions" value={metrics.n_pareto ?? run.final_n_pareto} color="#f59e0b" />
        <MetricCard label="Feasible" value={metrics.n_feasible} color="#8b5cf6" />
      </div>

      {/* Charts */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
        <LiveParetoChart
          paretoFront={pareto}
          algorithm={algorithm}
          generation={live.currentGen || 0}
          trueFront={trueFront}
        />
        <PCAExplainedVariance pcaInfo={live.pcaInfo} />
      </div>

      {/* Convergence History */}
      {live.history?.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
          {['hypervolume', 'igd'].map(m => (
            <LiveConvergenceChart key={m} history={live.history} algorithm={algorithm} metric={m} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function ExperimentDetail() {
  const { id } = useParams();
  const dispatch = useDispatch();
  const { current: experiment, loading } = useSelector(s => s.experiments);
  const [activeTab, setActiveTab] = useState('runs');
  const [convergenceData, setConvergenceData] = useState(null);
  const [comparing, setComparing] = useState(false);
  const [comparisonReport, setComparisonReport] = useState(null);
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState('');
  const nameInputRef = useRef(null);

  const startRename = () => {
    setNameInput(experiment.name);
    setEditingName(true);
    setTimeout(() => nameInputRef.current?.focus(), 0);
  };
  const saveRename = async () => {
    setEditingName(false);
    const trimmed = nameInput.trim();
    if (trimmed && trimmed !== experiment.name) {
      await experimentsAPI.update(id, { name: trimmed });
      dispatch(fetchExperiment(id));
    }
  };

  useEffect(() => {
    dispatch(fetchExperiment(id));
    const interval = setInterval(() => dispatch(fetchExperiment(id)), 10000);
    return () => clearInterval(interval);
  }, [id, dispatch]);

  const [convergenceLoading, setConvergenceLoading] = useState(false);

  const loadConvergence = async () => {
    if (convergenceData || convergenceLoading) { setActiveTab('convergence'); return; }
    setConvergenceLoading(true);
    setActiveTab('convergence');
    try {
      const res = await experimentsAPI.convergenceData(id);
      setConvergenceData(res.data);
    } finally {
      setConvergenceLoading(false);
    }
  };

  const runComparison = async () => {
    setComparing(true);
    try {
      const res = await experimentsAPI.compare(id);
      setComparisonReport(res.data);
      setActiveTab('comparison');
    } catch (e) {
      alert(e.response?.data?.error || 'Comparison failed');
    } finally {
      setComparing(false);
    }
  };

  if (loading || !experiment) {
    return (
      <div style={{ padding: '2rem', color: 'var(--text-secondary)', textAlign: 'center' }}>
        Loading experiment...
      </div>
    );
  }

  const completedRuns = experiment.runs?.filter(r => r.status === 'completed') || [];
  const tabs = ['runs', 'convergence', 'comparison'];

  return (
    <div style={{ padding: '2rem', maxWidth: 1100 }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '2rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: 0 }}>
            {editingName ? (
              <input
                ref={nameInputRef}
                value={nameInput}
                onChange={e => setNameInput(e.target.value)}
                onBlur={saveRename}
                onKeyDown={e => { if (e.key === 'Enter') saveRename(); if (e.key === 'Escape') setEditingName(false); }}
                style={{
                  fontSize: '1.4rem', fontWeight: 800, background: 'transparent',
                  border: 'none', borderBottom: '2px solid var(--accent)',
                  color: 'var(--text-primary)', outline: 'none', width: '100%', minWidth: 200,
                }}
              />
            ) : (
              <h1 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 800 }}>{experiment.name}</h1>
            )}
            <button
              onClick={startRename}
              title="Rename experiment"
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)', fontSize: '0.85rem', padding: '2px 4px', lineHeight: 1 }}
            >✏</button>
          </div>
          <div style={{ marginTop: 6, display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--accent-hover)', fontWeight: 600 }}>
              {experiment.problem_name}
            </span>
            <StatusBadge status={experiment.status} />
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
              {experiment.runs?.length || 0} runs · Created {new Date(experiment.created_at).toLocaleDateString()}
            </span>
          </div>
          {experiment.description && (
            <p style={{ margin: '8px 0 0', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              {experiment.description}
            </p>
          )}
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {completedRuns.length >= 2 && (
            <button className="btn btn-secondary" onClick={runComparison} disabled={comparing}>
              {comparing ? 'Comparing...' : '≈ Compare Algorithms'}
            </button>
          )}
          {completedRuns.length > 0 && (
            <button className="btn btn-secondary" onClick={loadConvergence}>
              📈 Convergence
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '0.5rem', borderBottom: '1px solid var(--border)', marginBottom: '1.5rem' }}>
        {tabs.map(tab => (
          <button
            key={tab}
            onClick={() => {
              if (tab === 'convergence') { loadConvergence(); }
              else setActiveTab(tab);
            }}
            style={{
              padding: '8px 16px',
              background: 'none',
              border: 'none',
              borderBottom: `2px solid ${activeTab === tab ? 'var(--accent)' : 'transparent'}`,
              color: activeTab === tab ? 'var(--accent-hover)' : 'var(--text-secondary)',
              cursor: 'pointer',
              fontWeight: activeTab === tab ? 600 : 400,
              fontSize: '0.875rem',
              textTransform: 'capitalize',
              marginBottom: -1,
              transition: 'all 0.15s',
            }}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Tab: Runs */}
      {activeTab === 'runs' && (
        <div>
          {(experiment.runs || []).map(run => (
            <div key={run.id} className="card" style={{ marginBottom: '1.5rem' }}>
              <RunMonitor run={run} problemName={experiment.problem_name} />
            </div>
          ))}
        </div>
      )}

      {/* Tab: Convergence */}
      {activeTab === 'convergence' && (
        convergenceLoading ? (
          <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-secondary)' }}>
            Loading convergence data…
          </div>
        ) : convergenceData ? (
          <div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              {['hypervolume', 'igd', 'gd', 'n_feasible'].map(metric => {
                const { default: Conv } = require('../components/Charts/ConvergenceChart');
                return <Conv key={metric} data={convergenceData} metric={metric} />;
              })}
            </div>
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-secondary)' }}>
            {completedRuns.length === 0
              ? 'No completed runs yet — convergence data will appear once a run finishes.'
              : 'Click the tab again or wait for data to load.'}
          </div>
        )
      )}

      {/* Tab: Comparison */}
      {activeTab === 'comparison' && (
        comparisonReport ? (
          <ComparisonReportView report={comparisonReport} />
        ) : (
          <div style={{ textAlign: 'center', padding: '3rem' }}>
            {completedRuns.length < 2 ? (
              <div style={{ color: 'var(--text-secondary)' }}>
                <div style={{ fontSize: '2rem', marginBottom: '0.75rem' }}>≈</div>
                <div style={{ fontWeight: 600, marginBottom: '0.5rem' }}>Not enough runs to compare</div>
                <div style={{ fontSize: '0.875rem' }}>
                  Add at least 2 completed algorithm runs to this experiment, then compare them side-by-side.
                </div>
              </div>
            ) : (
              <div>
                <div style={{ color: 'var(--text-secondary)', marginBottom: '1rem', fontSize: '0.875rem' }}>
                  {completedRuns.length} completed runs ready to compare.
                </div>
                <button className="btn btn-primary" onClick={runComparison} disabled={comparing}>
                  {comparing ? 'Running comparison…' : '≈ Compare Algorithms'}
                </button>
              </div>
            )}
          </div>
        )
      )}
    </div>
  );
}

function ComparisonReportView({ report }) {
  const { AlgorithmRadar, WilcoxonTable, MetricComparisonBar } = require('../components/Charts/ComparisonChart');
  const [selectedMetric, setSelectedMetric] = useState('hypervolume');
  const metrics = ['hypervolume', 'igd', 'gd', 'spread'];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
        <AlgorithmRadar data={report.report_data} />
        <div>
          <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
            {metrics.map(m => (
              <button
                key={m}
                onClick={() => setSelectedMetric(m)}
                className={`btn ${selectedMetric === m ? 'btn-primary' : 'btn-secondary'}`}
                style={{ padding: '4px 12px', fontSize: '0.8rem' }}
              >
                {m.toUpperCase()}
              </button>
            ))}
          </div>
          <MetricComparisonBar data={report.report_data} metric={selectedMetric} />
        </div>
      </div>
      <WilcoxonTable data={report.report_data} metric={selectedMetric} />
    </div>
  );
}
