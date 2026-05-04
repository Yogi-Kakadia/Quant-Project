import { useEffect, useState, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { ArrowPathIcon, StopCircleIcon, PlayIcon, ChartBarIcon, ScaleIcon } from '@heroicons/react/20/solid';
import { fetchExperiment, addRunToExperiment } from '../store/experimentsSlice';
import { useSimulationWebSocket } from '../hooks/useWebSocket';
import { runsAPI, experimentsAPI, problemsAPI } from '../api/client';
import { LiveParetoChart } from '../components/Charts/ParetoFrontChart';
import { seedHistory } from '../store/simulationSlice';
import { PCAExplainedVariance } from '../components/Charts/PCAChart';
import ConvergenceChart, { LiveConvergenceChart, FramesConvergenceChart } from '../components/Charts/ConvergenceChart';
import { AlgorithmRadar, MetricComparisonBar, WilcoxonTable } from '../components/Charts/ComparisonChart';
import StatusBadge from '../components/Common/StatusBadge';
import MetricCard from '../components/Common/MetricCard';
import PageHeader from '../components/Common/PageHeader';

const CHART_H = 210;
const CONV_H  = 130;

const ALGO_COLORS = {
  'PMODE':    '#6366f1',
  'HECO-PDE': '#22c55e',
  'MODE':     '#f59e0b',
  'NSGA-II':  '#ef4444',
};
const getAlgoColor = name => ALGO_COLORS[name] || '#6366f1';

function formatETA(seconds) {
  if (!seconds || seconds <= 0) return null;
  if (seconds < 60) return `~${Math.round(seconds)}s`;
  return `~${Math.floor(seconds / 60)}m ${Math.round(seconds % 60)}s`;
}

function ConfigBadge({ label, value }) {
  return (
    <span style={{
      display: 'inline-flex', flexDirection: 'column', alignItems: 'center',
      padding: '3px 9px', borderRadius: 7,
      background: 'var(--bg)', border: '1px solid var(--border-sub)',
      fontSize: 9, lineHeight: 1.4, minWidth: 40,
    }}>
      <span style={{ color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</span>
      <span style={{ color: 'var(--text)', fontWeight: 700, fontSize: 11 }}>{value}</span>
    </span>
  );
}

function SectionLabel({ children }) {
  return (
    <div style={{
      fontSize: 9, fontWeight: 700, color: '#94a3b8',
      textTransform: 'uppercase', letterSpacing: '0.09em', marginBottom: 6,
    }}>
      {children}
    </div>
  );
}

function RunCard({ run, experimentId, hasRunningRun, trueFront }) {
  const dispatch = useDispatch();
  const simState = useSelector(s => s.simulation.runs[run.id]);
  
  const TERMINAL_STATUSES = ['completed', 'failed', 'cancelled'];
  const wsRunId = TERMINAL_STATUSES.includes(run.status) ? null : run.id;
  const { cancel } = useSimulationWebSocket(wsRunId);

  const [, forceUpdate] = useState(0);
  const [rerunning, setRerunning] = useState(false);
  const [fetchedPca, setFetchedPca] = useState(null);
  const [fetchedPareto, setFetchedPareto] = useState(null);
  const [frames, setFrames] = useState(null);

  // Clock tick for live ETA
  useEffect(() => {
    if (run.status !== 'running') return;
    const t = setInterval(() => forceUpdate(n => n + 1), 1000);
    return () => clearInterval(t);
  }, [run.status]);

  // Fetch persisted snapshots for completed runs and reconnect/backfill for running runs
  useEffect(() => {
    if (!['running', 'completed'].includes(run.status)) return;

    runsAPI.pcaAnalysis(run.id)
      .then(r => {
        const items = r.data?.pca_data;
        if (items?.length > 0) {
          const last = items[items.length - 1];
          if (last.pca_explained_variance?.length > 0) {
            setFetchedPca({ explained_variance_ratio: last.pca_explained_variance });
          }
        }
      })
      .catch(() => {});

    runsAPI.paretoAnimation(run.id)
      .then(r => {
        const framesData = r.data?.frames || [];
        setFrames(framesData);
        if (framesData.length > 0) {
          dispatch(seedHistory({ runId: run.id, frames: framesData }));
        }
        if (!run.final_pareto_front?.length && framesData.length > 0) {
          const last = framesData[framesData.length - 1];
          setFetchedPareto(last.pareto_front || []);
        }
      })
      .catch(() => {});
  }, [dispatch, run.id, run.status, run.final_pareto_front]);

  const live    = simState || {};
  const metrics = live.metrics || {};
  const runStatus = live.status || run.status;
  const isRunning   = runStatus === 'running';
  const isCompleted = runStatus === 'completed';

  const pareto = (live.paretoFront && live.paretoFront.length > 0)
    ? live.paretoFront
    : (run.final_pareto_front && run.final_pareto_front.length > 0)
      ? run.final_pareto_front
      : (fetchedPareto || []);

  const pcaInfo = live.pcaInfo || fetchedPca;

  const maxGen     = live.maxGen || run.config?.max_gen || 200;
  const currentGen = live.currentGen || 0;
  const progress   = isCompleted ? 100 : currentGen ? (currentGen / maxGen) * 100 : 0;

  const startMs = live.startTime || (run.started_at ? new Date(run.started_at).getTime() : null);
  const elapsed = startMs ? (Date.now() - startMs) / 1000 : 0;
  const eta = isRunning && progress > 1 ? formatETA((elapsed / progress) * (100 - progress)) : null;

  const cfg = run.config || {};
  const configBadges = [
    { label: 'Pop',      value: cfg.pop_size ?? 100 },
    { label: 'Gens',     value: cfg.max_gen ?? 200 },
    { label: 'F',        value: cfg.F ?? 0.5 },
    { label: 'CR',       value: cfg.CR ?? 0.9 },
    { label: 'PCA int.', value: `${cfg.pca_interval ?? 5}g` },
    ...(cfg.pca_components ? [{ label: 'PC', value: cfg.pca_components }] : []),
    ...(cfg.archive_size ? [{ label: 'Archive', value: cfg.archive_size }] : []),
    ...(cfg.seed != null ? [{ label: 'Seed', value: cfg.seed }] : []),
  ];

  const accentColor = getAlgoColor(run.algorithm_name);

  const handleRerun = async () => {
    setRerunning(true);
    try {
      await dispatch(addRunToExperiment({
        experimentId,
        runData: { algorithm_name: run.algorithm_name, config: run.config || {} },
      }));
      dispatch(fetchExperiment(experimentId));
    } catch (e) {
      console.error(e);
    } finally {
      setRerunning(false);
    }
  };

  return (
    <div className="card" style={{ overflow: 'hidden', borderTop: `3px solid ${accentColor}` }}>

      {/* Header */}
      <div style={{
        padding: '10px 14px',
        borderBottom: '1px solid var(--border-sub)',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        background: 'var(--bg)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontWeight: 800, fontSize: 14, color: accentColor }}>{run.algorithm_name}</span>
          <StatusBadge status={runStatus} />
          {(isRunning || currentGen > 0) && (
            <span style={{ fontSize: 11, color: 'var(--text-2)', fontWeight: 600 }}>
              Gen {currentGen}/{maxGen}
              {eta && <span style={{ color: 'var(--text-2)', marginLeft: 6 }}>ETA {eta}</span>}
            </span>
          )}
          {isCompleted && run.duration_seconds && (
            <span style={{ fontSize: 11, color: 'var(--text-3)' }}>
              {run.duration_seconds.toFixed(1)}s
            </span>
          )}
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          {isRunning && (
            <button className="btn btn-danger btn-sm" onClick={cancel}>
              <StopCircleIcon style={{ width: 13, height: 13 }} /> Stop
            </button>
          )}
          {!isRunning && !hasRunningRun && (
            <button className="btn btn-secondary btn-sm" onClick={handleRerun} disabled={rerunning}>
              {rerunning ? <div className="spinner spinner-sm" /> : <ArrowPathIcon style={{ width: 13, height: 13 }} />}
              Re-run
            </button>
          )}
        </div>
      </div>

      {/* Progress bar */}
      {(isRunning || (isCompleted && progress === 100)) && (
        <div className="progress-bar" style={{ borderRadius: 0, height: 3 }}>
          <div className="progress-fill" style={{ width: `${progress}%`, background: accentColor }} />
        </div>
      )}

      <div style={{ padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 12 }}>

        {/* Config badges */}
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {configBadges.map(b => <ConfigBadge key={b.label} label={b.label} value={b.value} />)}
        </div>

        {/* Metrics */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
          <MetricCard label="Hypervolume" value={isRunning ? metrics.hypervolume : (metrics.hypervolume ?? run.final_hypervolume)} color="#6366f1" />
          <MetricCard label="IGD"         value={isRunning ? metrics.igd         : (metrics.igd ?? run.final_igd)}                 color="#22c55e" />
          <MetricCard label="Pareto Size" value={isRunning ? metrics.n_pareto    : (metrics.n_pareto ?? run.final_n_pareto)}       color="#f59e0b" />
          <MetricCard label="Feasible"    value={metrics.n_feasible}                                                               color="#8b5cf6" />
        </div>

        {/* Main charts: Pareto + PCA */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div style={{ border: '1px solid var(--border)', borderRadius: 8, overflow: 'hidden', background: 'var(--bg)' }}>
            <LiveParetoChart
              paretoFront={pareto}
              algorithm={run.algorithm_name}
              generation={currentGen}
              isCompleted={isCompleted}
              height={CHART_H}
              trueFront={trueFront}
            />
          </div>
          <div style={{ border: '1px solid var(--border)', borderRadius: 8, overflow: 'hidden', background: 'var(--bg)' }}>
            <PCAExplainedVariance pcaInfo={pcaInfo} height={CHART_H} />
          </div>
        </div>

        {/* Convergence charts */}
        {isRunning && live.history?.length > 0 && (
          <div>
            <SectionLabel>Live Convergence</SectionLabel>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10 }}>
              {[
                { key: 'hypervolume', label: 'Hypervolume ↑', color: '#6366f1' },
                { key: 'igd',         label: 'IGD ↓',          color: '#22c55e' },
                { key: 'n_pareto',    label: 'Pareto Size',     color: '#f59e0b' },
                { key: 'n_feasible',  label: 'Feasible Sol.',   color: '#8b5cf6' },
              ].map(({ key, label, color }) => {
                const val = metrics[key];
                const valStr = val != null
                  ? (typeof val === 'number'
                      ? (Number.isInteger(val) ? val : (Math.abs(val) < 0.001 ? val.toExponential(2) : val.toFixed(4)))
                      : String(val))
                  : '—';
                const noData = live.history.length > 3 && live.history.every(h => h.metrics?.[key] == null);
                return (
                  <div key={key}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 3 }}>
                      <span style={{ fontSize: 10, color, fontWeight: 700 }}>{label}</span>
                      <span style={{ fontSize: 12, color, fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>{valStr}</span>
                    </div>
                    <LiveConvergenceChart
                      history={live.history} algorithm={run.algorithm_name}
                      metric={key} height={CONV_H}
                      emptyMessage={noData ? 'No data for this problem' : 'Waiting for data…'}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {isCompleted && frames?.length > 0 && (
          <div>
            <SectionLabel>Convergence History</SectionLabel>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10 }}>
              {[
                { key: 'hypervolume', label: 'Hypervolume ↑', color: '#6366f1' },
                { key: 'igd',         label: 'IGD ↓',          color: '#22c55e' },
                { key: 'n_pareto',    label: 'Pareto Size',     color: '#f59e0b' },
                { key: 'n_feasible',  label: 'Feasible Sol.',   color: '#8b5cf6' },
              ].map(({ key, label, color }) => {
                const finalVal = run[`final_${key}`] ?? frames[frames.length - 1]?.[key];
                const valStr = finalVal != null
                  ? (typeof finalVal === 'number'
                      ? (Number.isInteger(finalVal) ? finalVal : (Math.abs(finalVal) < 0.001 ? finalVal.toExponential(2) : finalVal.toFixed(4)))
                      : String(finalVal))
                  : '—';
                return (
                  <div key={key}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 3 }}>
                      <span style={{ fontSize: 10, color, fontWeight: 700 }}>{label}</span>
                      <span style={{ fontSize: 12, color, fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>{valStr}</span>
                    </div>
                    <FramesConvergenceChart frames={frames} metric={key} algorithm={run.algorithm_name} height={CONV_H} />
                  </div>
                );
              })}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}

export default function ExperimentDetail() {
  const { id } = useParams();
  const dispatch = useDispatch();
  const { current: experiment, loading } = useSelector(s => s.experiments);

  const [tab, setTab]             = useState('runs');
  const [trueFront, setTrueFront] = useState(null);

  const [convData, setConvData]       = useState(null);
  const [convLoading, setConvLoading] = useState(false);

  const [comparing, setComparing]         = useState(false);
  const [compReport, setCompReport]       = useState(null);
  const [compMetric, setCompMetric]       = useState('hypervolume');

  // Poll experiment every 10s
  useEffect(() => {
    dispatch(fetchExperiment(id));
    const t = setInterval(() => dispatch(fetchExperiment(id)), 10000);
    return () => clearInterval(t);
  }, [id, dispatch]);

  // Fetch true Pareto front for the problem
  useEffect(() => {
    if (!experiment?.problem_name) return;
    problemsAPI.get(experiment.problem_name)
      .then(r => { if (r.data?.true_pareto_front) setTrueFront(r.data.true_pareto_front); })
      .catch(() => {});
  }, [experiment?.problem_name]);

  const loadConvergence = useCallback(async () => {
    setTab('convergence');
    if (convData || convLoading) return;
    setConvLoading(true);
    try {
      const res = await experimentsAPI.convergenceData(id);
      setConvData(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setConvLoading(false);
    }
  }, [id, convData, convLoading]);

  const runComparison = async () => {
    setComparing(true);
    try {
      const res = await experimentsAPI.compare(id);
      setCompReport(res.data);
      setTab('comparison');
    } catch (e) {
      alert(e.response?.data?.error || 'Comparison failed');
    } finally {
      setComparing(false);
    }
  };

  if (loading && !experiment) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 200 }}>
        <div className="spinner" />
      </div>
    );
  }
  if (!experiment) return null;

  const runs        = experiment.runs || [];
  const completed   = runs.filter(r => r.status === 'completed');
  const hasRunning  = runs.some(r => r.status === 'running');

  const tabs = [
    { key: 'runs',        label: `Runs (${runs.length})`,            icon: PlayIcon },
    { key: 'convergence', label: 'Convergence',                       icon: ChartBarIcon },
    { key: 'comparison',  label: `Compare (${completed.length})`,     icon: ScaleIcon },
  ];

  return (
    <div>
      <PageHeader
        title={experiment.name}
        subtitle={`${experiment.problem_name} · ${runs.length} run${runs.length !== 1 ? 's' : ''}`}
        breadcrumb={[{ label: 'Experiments', to: '/experiments' }, { label: experiment.name }]}
        actions={
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <StatusBadge status={hasRunning ? 'running' : experiment.status} />
            {completed.length >= 2 && (
              <button className="btn btn-secondary btn-sm" onClick={runComparison} disabled={comparing}>
                {comparing ? <><div className="spinner spinner-sm" />Comparing…</> : <><ScaleIcon style={{ width: 13, height: 13 }} />Compare</>}
              </button>
            )}
          </div>
        }
      />

      {/* Tab nav */}
      <div className="tab-nav" style={{ marginBottom: 16 }}>
        {tabs.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            className={`tab-btn${tab === key ? ' active' : ''}`}
            onClick={() => key === 'convergence' ? loadConvergence() : setTab(key)}
          >
            <Icon style={{ width: 12, height: 12, display: 'inline', marginRight: 4 }} />
            {label}
          </button>
        ))}
      </div>

      {/* Runs tab */}
      {tab === 'runs' && (
        runs.length === 0 ? (
          <div className="card">
            <div className="empty-state">
              <PlayIcon className="empty-state-icon" style={{ width: 28, height: 28 }} />
              <div className="empty-state-title">No runs yet</div>
              <div className="empty-state-desc">Runs will appear here once dispatched.</div>
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {runs.map(run => (
              <RunCard
                key={run.id}
                run={run}
                experimentId={id}
                hasRunningRun={hasRunning}
                trueFront={trueFront}
              />
            ))}
          </div>
        )
      )}

      {/* Convergence tab */}
      {tab === 'convergence' && (
        convLoading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '60px 0' }}>
            <div className="spinner" />
          </div>
        ) : convData && Object.keys(convData).length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button className="btn btn-secondary btn-sm" onClick={() => { setConvData(null); loadConvergence(); }}>
                <ArrowPathIcon style={{ width: 13, height: 13 }} /> Refresh Data
              </button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              {['hypervolume', 'igd', 'n_pareto', 'n_feasible'].map(m => (
                <ConvergenceChart key={m} data={convData} metric={m} />
              ))}
            </div>
          </div>
        ) : (
          <div className="card">
            <div className="empty-state" style={{ height: 200 }}>
              <ChartBarIcon className="empty-state-icon" style={{ width: 28, height: 28 }} />
              <div className="empty-state-title">No convergence data</div>
              <div className="empty-state-desc">Convergence data is stored per generation for completed runs.</div>
            </div>
          </div>
        )
      )}

      {/* Comparison tab */}
      {tab === 'comparison' && (
        compReport ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              <AlgorithmRadar data={compReport.report_data} />
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {['hypervolume', 'igd', 'gd', 'spread'].map(m => (
                    <button
                      key={m}
                      className={`btn btn-sm ${compMetric === m ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => setCompMetric(m)}
                    >
                      {m.toUpperCase()}
                    </button>
                  ))}
                </div>
                <MetricComparisonBar data={compReport.report_data} metric={compMetric} />
              </div>
            </div>
            <WilcoxonTable data={compReport.report_data} metric={compMetric} />
          </div>
        ) : completed.length < 2 ? (
          <div className="card">
            <div className="empty-state" style={{ height: 200 }}>
              <ScaleIcon className="empty-state-icon" style={{ width: 28, height: 28 }} />
              <div className="empty-state-title">Need ≥ 2 completed runs</div>
              <div className="empty-state-desc">Run at least two different algorithms to compare them head-to-head.</div>
            </div>
          </div>
        ) : (
          <div className="card">
            <div className="empty-state" style={{ height: 200 }}>
              <div className="empty-state-title">{completed.length} runs ready</div>
              <div className="empty-state-desc">Click Compare in the top-right to run statistical analysis.</div>
            </div>
          </div>
        )
      )}
    </div>
  );
}
