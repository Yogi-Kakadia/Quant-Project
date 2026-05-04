import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  ViewColumnsIcon,
  AdjustmentsHorizontalIcon,
  PresentationChartLineIcon,
  RocketLaunchIcon,
} from '@heroicons/react/20/solid';
import { fetchUniverses, fetchUniverseDetail } from '../store/marketSlice';
import { createAndOptimizePortfolio } from '../store/portfolioSlice';
import PageHeader from '../components/Common/PageHeader';

const ALGOS = ['HECO-PDE', 'PMODE', 'NSGA-II', 'MODE'];

const STEPS = [
  { id: 'universe',     label: 'Universe',    icon: ViewColumnsIcon },
  { id: 'constraints',  label: 'Objectives',  icon: AdjustmentsHorizontalIcon },
  { id: 'algorithm',    label: 'Algorithm',   icon: PresentationChartLineIcon },
];

export default function Portfolio() {
  const [activeStep, setActiveStep] = useState('universe');
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const { universes, currentUniverse } = useSelector(s => s.market);
  const { loading: optimizing, error: optimizeError } = useSelector(s => s.portfolio);
  const [objectives, setObjectives] = useState(['return', 'variance']);
  const [constraints, setConstraints] = useState(['budget', 'long_only', 'max_weight']);

  const [config, setConfig] = useState({
    algorithm: 'HECO-PDE',
    pop_size: 100,
    max_gen: 200,
  });

  useEffect(() => { dispatch(fetchUniverses()); }, [dispatch]);

  const handleLaunch = async () => {
    if (!currentUniverse) return;
    const objectivePayload = objectives.map(id => ({
      name: id,
      direction: id === 'return' || id === 'esg' ? 'max' : 'min',
      ...(id === 'cvar' ? { alpha: 0.05 } : {}),
    }));
    const constraintPayload = constraints.map(id => (
      id === 'budget' ? { type: 'budget', value: 1.0, tolerance: 0.05 }
      : id === 'max_weight' ? { type: 'max_weight', value: 0.2 }
      : { type: id }
    ));

    const resultAction = await dispatch(createAndOptimizePortfolio({
      universe: currentUniverse,
      objectives: objectivePayload,
      constraints: constraintPayload,
      algorithm: config.algorithm,
      config: { pop_size: config.pop_size, max_gen: config.max_gen },
    }));
    if (createAndOptimizePortfolio.fulfilled.match(resultAction)) {
      navigate(`/experiments/${resultAction.payload.experiment_id}`);
    }
  };

  const stepIndex = STEPS.findIndex(s => s.id === activeStep);

  return (
    <div>
      <PageHeader
        title="Portfolio Optimizer"
        subtitle="PCA-guided multiobjective asset allocation using real market data"
      />

      {/* Stepper */}
      <div className="stepper">
        {STEPS.map((s, i) => (
          <React.Fragment key={s.id}>
            <button
              className={`step-item${activeStep === s.id ? ' active' : stepIndex > i ? ' done' : ''}`}
              onClick={() => stepIndex > i && setActiveStep(s.id)}
            >
              <div className="step-num">{stepIndex > i ? '✓' : i + 1}</div>
              {s.label}
            </button>
            {i < STEPS.length - 1 && <div className="step-divider" />}
          </React.Fragment>
        ))}
      </div>

      <div className="fade-in">
        {activeStep === 'universe' && (
          <UniverseStep
            universes={universes}
            currentUniverse={currentUniverse}
            onSelect={id => dispatch(fetchUniverseDetail(id))}
            onNext={() => setActiveStep('constraints')}
          />
        )}
        {activeStep === 'constraints' && (
          <ObjectivesStep
            objectives={objectives}
            setObjectives={setObjectives}
            constraints={constraints}
            setConstraints={setConstraints}
            onNext={() => setActiveStep('algorithm')}
            onBack={() => setActiveStep('universe')}
          />
        )}
        {activeStep === 'algorithm' && (
          <AlgorithmStep
            config={config}
            setConfig={setConfig}
            onLaunch={handleLaunch}
            onBack={() => setActiveStep('constraints')}
            optimizing={optimizing}
            error={optimizeError}
            disabled={!currentUniverse || (currentUniverse.asset_count ?? 0) < 2}
          />
        )}
      </div>
    </div>
  );
}

function UniverseStep({ universes, currentUniverse, onSelect, onNext }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 240px', gap: 16, alignItems: 'start' }}>
      <div className="card card-body">
        <div className="section-title">Select a Universe</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 8 }}>
          {universes.length === 0 ? (
            <div style={{ gridColumn: '1/-1', padding: '32px 0', textAlign: 'center', color: 'var(--text-3)', fontSize: 12 }}>
              No universes found. Add market data first.
            </div>
          ) : universes.map(u => (
            <div
              key={u.id}
              onClick={() => onSelect(u.id)}
              className={`pick-card${currentUniverse?.id === u.id ? ' selected' : ''}`}
            >
              <div style={{ fontWeight: 700, fontSize: 13, color: currentUniverse?.id === u.id ? 'var(--accent)' : 'var(--text)', marginBottom: 4 }}>
                {u.name}
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-3)', fontWeight: 600 }}>
                {u.asset_count} assets
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="card card-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div className="section-label">Summary</div>
        <p style={{ fontSize: 12, color: 'var(--text-2)', lineHeight: 1.6, margin: 0 }}>
          {currentUniverse?.description || 'Select a universe to see details.'}
        </p>
        {currentUniverse && (
          <div style={{ fontSize: 11, color: 'var(--text-3)', lineHeight: 1.7 }}>
            <div><b style={{ color: 'var(--text-2)' }}>{currentUniverse.asset_count}</b> assets</div>
            <div><b style={{ color: 'var(--text-2)' }}>{currentUniverse.analytics_status?.assets_with_prices ?? 0}</b> with price history</div>
            <div>{currentUniverse.analytics_status?.has_covariance ? 'Risk matrix ready' : 'Risk matrix will be computed on launch'}</div>
          </div>
        )}
        <button disabled={!currentUniverse} onClick={onNext} className="btn btn-primary" style={{ marginTop: 8 }}>
          Configure Objectives →
        </button>
      </div>
    </div>
  );
}

const OBJECTIVES = [
  { id: 'return',   label: 'Maximize Return',   desc: 'Expected annual return' },
  { id: 'variance', label: 'Minimize Variance',  desc: 'Portfolio variance (risk)' },
  { id: 'cvar',     label: 'Minimize CVaR 95%',  desc: 'Conditional Value-at-Risk' },
  { id: 'esg',      label: 'Maximize ESG Score', desc: 'Sustainability score' },
];

const CONSTRAINTS = [
  { id: 'budget',    label: 'Full Investment',    desc: 'Σwᵢ = 1.0' },
  { id: 'long_only', label: 'Long-only Weights',  desc: 'wᵢ ≥ 0 for all i' },
  { id: 'max_weight',label: 'Max 20% Position',   desc: 'wᵢ ≤ 0.20 for all i' },
];

function ObjectivesStep({ objectives, setObjectives, constraints, setConstraints, onNext, onBack }) {
  const toggle = (arr, setArr, id) =>
    setArr(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
        <div className="card card-body">
          <div className="section-title">Objectives</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {OBJECTIVES.map(obj => (
              <ToggleRow
                key={obj.id}
                label={obj.label}
                desc={obj.desc}
                active={objectives.includes(obj.id)}
                onChange={() => toggle(objectives, setObjectives, obj.id)}
              />
            ))}
          </div>
        </div>
        <div className="card card-body">
          <div className="section-title">Constraints</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {CONSTRAINTS.map(c => (
              <ToggleRow
                key={c.id}
                label={c.label}
                desc={c.desc}
                active={constraints.includes(c.id)}
                onChange={() => toggle(constraints, setConstraints, c.id)}
              />
            ))}
          </div>
        </div>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        <button className="btn btn-secondary" onClick={onBack}>← Back</button>
        <button className="btn btn-primary btn-lg" disabled={objectives.length < 2} onClick={onNext}>
          Configure Algorithm →
        </button>
      </div>
    </div>
  );
}

function ToggleRow({ label, desc, active, onChange }) {
  return (
    <div
      onClick={onChange}
      style={{
        display: 'flex', alignItems: 'center', gap: 10, padding: '9px 12px',
        borderRadius: 6, border: '1px solid', cursor: 'pointer', transition: 'all 0.12s',
        borderColor: active ? 'var(--accent)' : 'var(--border)',
        background: active ? 'var(--accent-bg)' : 'var(--surface)',
      }}
    >
      <div style={{
        width: 16, height: 16, borderRadius: '50%', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: active ? 'var(--accent)' : 'var(--border)',
        color: 'white', fontSize: 9, fontWeight: 900,
      }}>
        {active ? '✓' : ''}
      </div>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 12, fontWeight: 600, color: active ? 'var(--accent)' : 'var(--text)' }}>{label}</div>
        <div style={{ fontSize: 10, color: 'var(--text-3)' }}>{desc}</div>
      </div>
    </div>
  );
}

function AlgorithmStep({ config, setConfig, onLaunch, onBack, optimizing, error, disabled }) {
  return (
    <div style={{ maxWidth: 460 }}>
      <div className="card card-body-lg" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div className="section-title">Algorithm Settings</div>

        <div>
          <label className="label">Metaheuristic</label>
          <select
            className="input"
            value={config.algorithm}
            onChange={e => setConfig(c => ({ ...c, algorithm: e.target.value }))}
          >
            {ALGOS.map(a => <option key={a}>{a}</option>)}
          </select>
        </div>

        <div className="form-row form-row-2">
          <div>
            <label className="label">Population Size</label>
            <input type="number" className="input" value={config.pop_size}
              onChange={e => setConfig(c => ({ ...c, pop_size: parseInt(e.target.value) || 100 }))} />
          </div>
          <div>
            <label className="label">Max Generations</label>
            <input type="number" className="input" value={config.max_gen}
              onChange={e => setConfig(c => ({ ...c, max_gen: parseInt(e.target.value) || 200 }))} />
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 8 }}>
          {error && (
            <div style={{ fontSize: 11, color: 'var(--error)', background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 6, padding: '8px 10px' }}>
              {error}
            </div>
          )}
          {disabled && (
            <div style={{ fontSize: 11, color: 'var(--text-3)', background: 'var(--bg)', border: '1px solid var(--border-sub)', borderRadius: 6, padding: '8px 10px' }}>
              Select a universe with at least two assets before running optimization.
            </div>
          )}
          <button className="btn btn-primary btn-lg" style={{ width: '100%', gap: 8 }} disabled={optimizing || disabled} onClick={onLaunch}>
            {optimizing
              ? <><div className="spinner spinner-sm" />Launching...</>
              : <><RocketLaunchIcon style={{ width: 16, height: 16 }} />Run Optimization</>
            }
          </button>
          <button className="btn btn-ghost" style={{ width: '100%' }} onClick={onBack}>← Back</button>
        </div>
      </div>
    </div>
  );
}
