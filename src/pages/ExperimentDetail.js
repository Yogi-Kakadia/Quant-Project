import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  ArrowPathIcon,
  StopCircleIcon,
  PlayIcon,
} from '@heroicons/react/20/solid';
import { fetchExperiment, addRunToExperiment } from '../store/experimentsSlice';
import { useSimulationWebSocket } from '../hooks/useWebSocket';
import { LiveParetoChart } from '../components/Charts/ParetoFrontChart';
import { PCAExplainedVariance } from '../components/Charts/PCAChart';
import StatusBadge from '../components/Common/StatusBadge';
import MetricCard from '../components/Common/MetricCard';
import PageHeader from '../components/Common/PageHeader';

function formatETA(seconds) {
  if (!seconds || seconds <= 0) return null;
  return seconds < 60 ? `~${Math.round(seconds)}s` : `~${Math.floor(seconds / 60)}m ${Math.round(seconds % 60)}s`;
}

function RunCard({ run, problemName, experimentId, hasRunningRun }) {
  const dispatch = useDispatch();
  const simState = useSelector(s => s.simulation.runs[run.id]);
  const { cancel } = useSimulationWebSocket(run.status === 'running' ? run.id : null);

  const [, forceUpdate] = useState(0);
  const [rerunning, setRerunning] = useState(false);

  useEffect(() => {
    if (run.status !== 'running') return;
    const t = setInterval(() => forceUpdate(n => n + 1), 1000);
    return () => clearInterval(t);
  }, [run.status]);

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

  const live = simState || {};
  const metrics = live.metrics || {};
  const pareto = live.paretoFront || (run.final_pareto_front?.map(p => ({ f: p.f })) || []);
  const isRunning = run.status === 'running';

  const progress = live.currentGen && live.maxGen ? (live.currentGen / live.maxGen) * 100 : 0;
  const elapsed = live.startTime ? (Date.now() - live.startTime) / 1000 : 0;
  const eta = progress > 1 ? formatETA((elapsed / progress) * (100 - progress)) : null;

  return (
    <div className="card" style={{ overflow: 'hidden' }}>
      {/* Run Header */}
      <div style={{ padding: '10px 14px', borderBottom: '1px solid var(--border-sub)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'var(--bg)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontWeight: 700, fontSize: 13 }}>{run.algorithm_name}</span>
          <StatusBadge status={run.status} />
          {isRunning && live.currentGen && (
            <span style={{ fontSize: 11, color: 'var(--accent)', fontWeight: 600 }}>
              Gen {live.currentGen} / {live.maxGen}
              {eta && <span style={{ color: 'var(--text-3)', marginLeft: 6 }}>ETA {eta}</span>}
            </span>
          )}
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          {isRunning && (
            <button className="btn btn-danger btn-sm" onClick={cancel}>
              <StopCircleIcon style={{ width: 13, height: 13 }} />
              Stop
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

      {/* Progress bar when running */}
      {isRunning && (
        <div className="progress-bar" style={{ borderRadius: 0, height: 2 }}>
          <div className="progress-fill" style={{ width: `${progress}%` }} />
        </div>
      )}

      {/* Metrics row */}
      <div style={{ padding: '12px 14px', display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
        <MetricCard label="Hypervolume" value={metrics.hypervolume ?? run.final_hypervolume} />
        <MetricCard label="IGD" value={metrics.igd ?? run.final_igd} />
        <MetricCard label="Pareto Size" value={metrics.n_pareto ?? run.final_n_pareto} />
        <MetricCard label="Feasible" value={metrics.n_feasible} />
      </div>

      {/* Charts */}
      <div style={{ padding: '0 14px 14px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <div style={{ height: 240, border: '1px solid var(--border)', borderRadius: 8, overflow: 'hidden', background: 'white' }}>
          <LiveParetoChart paretoFront={pareto} algorithm={run.algorithm_name} generation={live.currentGen || 0} />
        </div>
        <div style={{ height: 240, border: '1px solid var(--border)', borderRadius: 8, overflow: 'hidden', background: 'white' }}>
          <PCAExplainedVariance pcaInfo={live.pcaInfo} />
        </div>
      </div>
    </div>
  );
}

export default function ExperimentDetail() {
  const { id } = useParams();
  const dispatch = useDispatch();
  const { current: experiment, loading } = useSelector(s => s.experiments);

  useEffect(() => {
    dispatch(fetchExperiment(id));
    const interval = setInterval(() => dispatch(fetchExperiment(id)), 10000);
    return () => clearInterval(interval);
  }, [id, dispatch]);

  if (loading && !experiment) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 200 }}>
        <div className="spinner" />
      </div>
    );
  }

  if (!experiment) return null;

  const hasRunningRun = experiment.runs?.some(r => r.status === 'running') || false;
  const runs = experiment.runs || [];

  return (
    <div>
      <PageHeader
        title={experiment.name}
        subtitle={`${experiment.problem_name} · ${runs.length} run${runs.length !== 1 ? 's' : ''}`}
        breadcrumb={[{ label: 'Experiments', to: '/experiments' }, { label: experiment.name }]}
        actions={<StatusBadge status={hasRunningRun ? 'running' : experiment.status} />}
      />

      {runs.length === 0 ? (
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
              problemName={experiment.problem_name}
              experimentId={id}
              hasRunningRun={hasRunningRun}
            />
          ))}
        </div>
      )}
    </div>
  );
}
