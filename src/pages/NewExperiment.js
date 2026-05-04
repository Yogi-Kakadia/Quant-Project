import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { createExperiment, addRunToExperiment } from '../store/experimentsSlice';
import { problemsAPI } from '../api/client';
import {
  RocketLaunchIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  PlusIcon,
  TrashIcon,
} from '@heroicons/react/24/outline';
import PageHeader from '../components/Common/PageHeader';

const DEFAULT_CONFIGS = {
  'PMODE':    { pop_size: 100, max_gen: 200, F: 0.5, CR: 0.9, pca_interval: 5, pca_components: 0 },
  'HECO-PDE': { pop_size: 100, max_gen: 200, F: 0.5, CR: 0.9, pca_interval: 5, n_neighbors: 10, archive_size: 100, epsilon_0: 0.0001 },
  'MODE':     { pop_size: 100, max_gen: 200, F: 0.5, CR: 0.9 },
  'NSGA-II':  { pop_size: 100, max_gen: 200 },
  'SPEA2':    { pop_size: 100, max_gen: 200, archive_size: 100 },
  'JADE':     { pop_size: 100, max_gen: 200, p: 0.05, c: 0.1 },
};

const ALGOS = Object.keys(DEFAULT_CONFIGS);

export default function NewExperiment() {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const [problems, setProblems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1);

  const [form, setForm] = useState({ name: '', description: '', problem_name: '', problem_config: {} });
  const [runs, setRuns] = useState([
    { algorithm_name: 'PMODE', config: { ...DEFAULT_CONFIGS['PMODE'] } },
  ]);

  useEffect(() => {
    problemsAPI.list().then(r => setProblems(r.data.problems || []));
  }, []);

  const selectedProblem = problems.find(p => p.name === form.problem_name);
  const categories = [...new Set(problems.map(p => p.category))];

  const addRun = () => setRuns(prev => [...prev, { algorithm_name: 'HECO-PDE', config: { ...DEFAULT_CONFIGS['HECO-PDE'] } }]);
  const removeRun = i => setRuns(prev => prev.filter((_, idx) => idx !== i));

  const updateRunAlgorithm = (i, alg) =>
    setRuns(prev => prev.map((r, idx) => idx === i ? { algorithm_name: alg, config: { ...DEFAULT_CONFIGS[alg] } } : r));

  const updateRunConfig = (i, key, value) =>
    setRuns(prev => prev.map((r, idx) => idx === i ? { ...r, config: { ...r.config, [key]: parseFloat(value) || value } } : r));

  const handleSubmit = async () => {
    if (!form.name || !form.problem_name) return;
    setLoading(true);
    try {
      const result = await dispatch(createExperiment(form));
      const expId = result.payload.id;
      for (const run of runs) {
        await dispatch(addRunToExperiment({ experimentId: expId, runData: run }));
      }
      navigate(`/experiments/${expId}`);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const canProceed1 = form.name && form.problem_name;

  return (
    <div>
      <PageHeader
        title="New Experiment"
        subtitle="Configure a benchmark problem and select algorithms to compare"
        breadcrumb={[{ label: 'Experiments', to: '/experiments' }, { label: 'New' }]}
      />

      {/* Stepper */}
      <div className="stepper">
        {[
          { n: 1, label: 'Problem' },
          { n: 2, label: 'Algorithms' },
          { n: 3, label: 'Review' },
        ].map(({ n, label }, i) => (
          <React.Fragment key={n}>
            <button
              className={`step-item${step === n ? ' active' : step > n ? ' done' : ''}`}
              onClick={() => n < step && setStep(n)}
            >
              <div className="step-num">{step > n ? '✓' : n}</div>
              {label}
            </button>
            {i < 2 && <div className="step-divider" />}
          </React.Fragment>
        ))}
      </div>

      {/* ---- Step 1: Problem Selection ---- */}
      {step === 1 && (
        <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card card-body">
            <div className="form-row form-row-2" style={{ marginBottom: 0 }}>
              <div>
                <label className="label">Experiment Title</label>
                <input
                  className="input"
                  placeholder="e.g. ZDT Benchmark — PCA blend comparison"
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                />
              </div>
              <div>
                <label className="label">Notes</label>
                <input
                  className="input"
                  placeholder="Optional description..."
                  value={form.description}
                  onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                />
              </div>
            </div>
          </div>

          <div className="card card-body">
            <div className="section-title">Select Problem</div>
            {categories.map(cat => (
              <div key={cat} style={{ marginBottom: 20 }}>
                <div className="section-label">{cat}</div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 8 }}>
                  {problems.filter(p => p.category === cat).map(p => (
                    <div
                      key={p.name}
                      onClick={() => setForm(f => ({ ...f, problem_name: p.name }))}
                      className={`pick-card${form.problem_name === p.name ? ' selected' : ''}`}
                    >
                      <div style={{ fontWeight: 700, fontSize: 13, color: form.problem_name === p.name ? 'var(--accent)' : 'var(--text)', marginBottom: 4 }}>
                        {p.name}
                      </div>
                      <div style={{ fontSize: 10, color: 'var(--text-3)', fontWeight: 600 }}>
                        {p.n_variables}v · {p.n_objectives}obj
                        {p.n_constraints > 0 && ` · ${p.n_constraints}c`}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {selectedProblem && (
            <div className="card card-body" style={{ borderColor: 'var(--accent)', background: 'var(--accent-bg)' }}>
              <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--accent)', marginBottom: 4 }}>
                {selectedProblem.name}
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-2)', lineHeight: 1.6 }}>
                {selectedProblem.description}
              </div>
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: 4 }}>
            <button className="btn btn-primary btn-lg" onClick={() => setStep(2)} disabled={!canProceed1}>
              Configure Algorithms
              <ArrowRightIcon style={{ width: 15, height: 15 }} />
            </button>
          </div>
        </div>
      )}

      {/* ---- Step 2: Algorithm Config ---- */}
      {step === 2 && (
        <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {runs.map((run, i) => (
            <div className="card" key={i}>
              <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border-sub)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ width: 24, height: 24, borderRadius: '50%', background: 'var(--accent)', color: 'white', fontSize: 11, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {i + 1}
                  </div>
                  <span style={{ fontWeight: 700, fontSize: 13 }}>Algorithm Run #{i + 1}</span>
                </div>
                {runs.length > 1 && (
                  <button className="btn btn-danger btn-sm" onClick={() => removeRun(i)}>
                    <TrashIcon style={{ width: 12, height: 12 }} />
                    Remove
                  </button>
                )}
              </div>

              <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div>
                  <label className="label">Algorithm</label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
                    {ALGOS.map(a => (
                      <button
                        key={a}
                        onClick={() => updateRunAlgorithm(i, a)}
                        className={`algo-pill${run.algorithm_name === a ? ' selected' : ''}`}
                      >
                        {a}
                      </button>
                    ))}
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 10 }}>
                  {Object.entries(run.config).map(([key, val]) => (
                    <div key={key}>
                      <label className="label">{key.replace(/_/g, ' ')}</label>
                      <input
                        className="input"
                        type="number"
                        value={val ?? ''}
                        onChange={e => updateRunConfig(i, key, e.target.value)}
                        step={['F', 'CR', 'epsilon_0', 'p', 'c'].includes(key) ? 0.01 : 1}
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}

          <button
            className="btn btn-secondary"
            style={{ width: '100%', height: 40, border: '1.5px dashed var(--border)' }}
            onClick={addRun}
          >
            <PlusIcon style={{ width: 14, height: 14 }} />
            Add Algorithm for Comparison
          </button>

          <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 8 }}>
            <button className="btn btn-secondary" onClick={() => setStep(1)}>
              <ArrowLeftIcon style={{ width: 14, height: 14 }} />
              Back
            </button>
            <button className="btn btn-primary btn-lg" onClick={() => setStep(3)}>
              Review Summary
              <ArrowRightIcon style={{ width: 15, height: 15 }} />
            </button>
          </div>
        </div>
      )}

      {/* ---- Step 3: Review & Launch ---- */}
      {step === 3 && (
        <div className="fade-in" style={{ maxWidth: 520 }}>
          <div className="card card-body-lg">
            <div className="section-title">Review</div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginBottom: 24 }}>
              <ReviewRow label="Experiment" value={form.name} />
              <ReviewRow label="Problem" value={form.problem_name} accent />
              <ReviewRow label="Runs" value={`${runs.length} algorithm${runs.length !== 1 ? 's' : ''}`} />
              <div>
                <div className="section-label">Algorithms</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {runs.map((r, i) => (
                    <span key={i} style={{ fontSize: 11, fontWeight: 700, padding: '3px 10px', background: 'var(--accent-bg)', color: 'var(--accent)', borderRadius: 100 }}>
                      {r.algorithm_name}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <button className="btn btn-primary btn-lg" style={{ width: '100%', gap: 8 }} onClick={handleSubmit} disabled={loading}>
                {loading
                  ? <><div className="spinner spinner-sm" />Launching...</>
                  : <><RocketLaunchIcon style={{ width: 16, height: 16 }} />Launch Experiment</>
                }
              </button>
              <button className="btn btn-ghost" style={{ width: '100%' }} onClick={() => setStep(2)}>
                ← Back to configuration
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ReviewRow({ label, value, accent }) {
  return (
    <div>
      <div className="section-label">{label}</div>
      <div style={{ fontSize: 14, fontWeight: 700, color: accent ? 'var(--accent)' : 'var(--text)' }}>{value}</div>
    </div>
  );
}
