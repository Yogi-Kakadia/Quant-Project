import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { createExperiment, addRunToExperiment } from '../store/experimentsSlice';
import { problemsAPI } from '../api/client';

const DEFAULT_CONFIGS = {
  'PMODE': { pop_size: 100, max_gen: 200, F: 0.5, CR: 0.9, pca_interval: 5, pca_components: 0 },
  'HECO-PDE': { pop_size: 100, max_gen: 200, F: 0.5, CR: 0.9, pca_interval: 5, n_neighbors: 10, archive_size: 100, epsilon_0: 0.0001 },
  'MODE': { pop_size: 100, max_gen: 200, F: 0.5, CR: 0.9 },
  'NSGA-II': { pop_size: 100, max_gen: 200 },
};

export default function NewExperiment() {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const [problems, setProblems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1);

  const [form, setForm] = useState({
    name: '',
    description: '',
    problem_name: '',
    problem_config: {},
  });

  const [runs, setRuns] = useState([
    { algorithm_name: 'PMODE', config: { ...DEFAULT_CONFIGS['PMODE'] } },
  ]);

  useEffect(() => {
    problemsAPI.list().then(r => setProblems(r.data.problems || []));
  }, []);

  const selectedProblem = problems.find(p => p.name === form.problem_name);

  const addRun = () => {
    setRuns(prev => [...prev, {
      algorithm_name: 'HECO-PDE',
      config: { ...DEFAULT_CONFIGS['HECO-PDE'] },
    }]);
  };

  const removeRun = (i) => setRuns(prev => prev.filter((_, idx) => idx !== i));

  const updateRunAlgorithm = (i, alg) => {
    setRuns(prev => prev.map((r, idx) =>
      idx === i ? { algorithm_name: alg, config: { ...DEFAULT_CONFIGS[alg] } } : r
    ));
  };

  const updateRunConfig = (i, key, value) => {
    setRuns(prev => prev.map((r, idx) =>
      idx === i ? { ...r, config: { ...r.config, [key]: parseFloat(value) || value } } : r
    ));
  };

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

  const categories = [...new Set(problems.map(p => p.category))];

  return (
    <div style={{ padding: '2rem', maxWidth: 900 }}>
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 800 }}>New Experiment</h1>
        <p style={{ color: 'var(--text-secondary)', margin: '6px 0 0', fontSize: '0.875rem' }}>
          Configure a problem and run one or more algorithms for comparison
        </p>
      </div>

      {/* Step indicators */}
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '2rem' }}>
        {['Problem', 'Algorithms', 'Review'].map((s, i) => (
          <div
            key={s}
            onClick={() => step > i + 1 && setStep(i + 1)}
            style={{
              display: 'flex', alignItems: 'center', gap: 8,
              padding: '6px 16px', borderRadius: 8, cursor: step > i + 1 ? 'pointer' : 'default',
              background: step === i + 1 ? 'rgba(99,102,241,0.15)' : 'var(--bg-secondary)',
              border: `1px solid ${step === i + 1 ? 'var(--accent)' : 'var(--border)'}`,
              color: step === i + 1 ? 'var(--accent-hover)' : step > i + 1 ? '#22c55e' : 'var(--text-secondary)',
              fontSize: '0.875rem', fontWeight: step === i + 1 ? 600 : 400,
            }}
          >
            <span style={{
              width: 22, height: 22, borderRadius: '50%', display: 'flex',
              alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem',
              background: step === i + 1 ? 'var(--accent)' : step > i + 1 ? '#22c55e' : 'var(--border)',
              color: 'white',
            }}>
              {step > i + 1 ? '✓' : i + 1}
            </span>
            {s}
          </div>
        ))}
      </div>

      {/* Step 1: Problem */}
      {step === 1 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div className="card">
            <h2 style={{ margin: '0 0 1.25rem', fontSize: '1rem', fontWeight: 700 }}>Experiment Details</h2>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div>
                <label className="label">Experiment Name *</label>
                <input
                  className="input"
                  placeholder="e.g. ZDT1 algorithm comparison"
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                />
              </div>
              <div>
                <label className="label">Description</label>
                <input
                  className="input"
                  placeholder="Optional notes"
                  value={form.description}
                  onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                />
              </div>
            </div>
          </div>

          <div className="card">
            <h2 style={{ margin: '0 0 1.25rem', fontSize: '1rem', fontWeight: 700 }}>Select Problem</h2>
            {categories.map(cat => (
              <div key={cat} style={{ marginBottom: '1.25rem' }}>
                <h3 style={{ margin: '0 0 0.75rem', fontSize: '0.8rem', fontWeight: 700,
                  color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  {cat}
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '0.5rem' }}>
                  {problems.filter(p => p.category === cat).map(p => (
                    <button
                      key={p.name}
                      onClick={() => setForm(f => ({ ...f, problem_name: p.name }))}
                      style={{
                        background: form.problem_name === p.name ? 'rgba(99,102,241,0.15)' : 'var(--bg-primary)',
                        border: `1px solid ${form.problem_name === p.name ? 'var(--accent)' : 'var(--border)'}`,
                        borderRadius: 8, padding: '0.75rem', cursor: 'pointer', textAlign: 'left',
                        transition: 'all 0.15s', color: 'var(--text-primary)',
                      }}
                    >
                      <div style={{ fontWeight: 600, fontSize: '0.875rem', color: form.problem_name === p.name ? 'var(--accent-hover)' : 'var(--text-primary)' }}>
                        {p.name}
                      </div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                        {p.n_variables}D · {p.n_objectives} obj · {p.n_constraints} constr
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            ))}

            {selectedProblem && (
              <div style={{
                background: 'rgba(99,102,241,0.08)',
                border: '1px solid rgba(99,102,241,0.3)',
                borderRadius: 10,
                padding: '1rem',
                marginTop: '1rem',
              }}>
                <strong style={{ fontSize: '0.9rem', color: 'var(--accent-hover)' }}>
                  {selectedProblem.name}
                </strong>
                <p style={{ margin: '6px 0 0', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  {selectedProblem.description}
                </p>
                <div style={{ display: 'flex', gap: '1rem', marginTop: 8, fontSize: '0.8rem' }}>
                  <span>📐 {selectedProblem.n_variables} variables</span>
                  <span>🎯 {selectedProblem.n_objectives} objectives</span>
                  <span>⛓ {selectedProblem.n_constraints} constraints</span>
                  {selectedProblem.has_true_pareto && <span>✓ True PF known</span>}
                </div>
              </div>
            )}
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button
              className="btn btn-primary"
              onClick={() => setStep(2)}
              disabled={!form.name || !form.problem_name}
            >
              Next: Algorithms →
            </button>
          </div>
        </div>
      )}

      {/* Step 2: Algorithms */}
      {step === 2 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {runs.map((run, i) => (
            <div key={i} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <h3 style={{ margin: 0, fontSize: '0.9rem', fontWeight: 700 }}>Run #{i + 1}</h3>
                {runs.length > 1 && (
                  <button className="btn btn-danger" onClick={() => removeRun(i)} style={{ padding: '4px 10px', fontSize: '0.75rem' }}>
                    Remove
                  </button>
                )}
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label className="label">Algorithm</label>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  {['PMODE', 'HECO-PDE', 'MODE', 'NSGA-II'].map(a => (
                    <button
                      key={a}
                      onClick={() => updateRunAlgorithm(i, a)}
                      style={{
                        padding: '6px 14px', borderRadius: 6, cursor: 'pointer', fontSize: '0.85rem',
                        background: run.algorithm_name === a ? 'var(--accent)' : 'var(--bg-primary)',
                        color: 'white',
                        border: `1px solid ${run.algorithm_name === a ? 'var(--accent)' : 'var(--border)'}`,
                        fontWeight: run.algorithm_name === a ? 700 : 400,
                      }}
                    >
                      {a}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: '0.75rem' }}>
                {Object.entries(run.config).map(([key, val]) => (
                  <div key={key}>
                    <label className="label">{key.replace(/_/g, ' ')}</label>
                    <input
                      className="input"
                      type="number"
                      value={val ?? ''}
                      onChange={e => updateRunConfig(i, key, e.target.value)}
                      step={key === 'F' || key === 'CR' || key === 'epsilon_0' ? 0.01 : 1}
                    />
                  </div>
                ))}
              </div>
            </div>
          ))}

          <button className="btn btn-secondary" onClick={addRun} style={{ alignSelf: 'flex-start' }}>
            + Add Another Algorithm Run
          </button>

          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.5rem' }}>
            <button className="btn btn-secondary" onClick={() => setStep(1)}>← Back</button>
            <button className="btn btn-primary" onClick={() => setStep(3)}>Next: Review →</button>
          </div>
        </div>
      )}

      {/* Step 3: Review & Launch */}
      {step === 3 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div className="card">
            <h2 style={{ margin: '0 0 1rem', fontSize: '1rem', fontWeight: 700 }}>Review & Launch</h2>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
              <tbody>
                <tr>
                  <td style={{ padding: '6px 0', color: 'var(--text-secondary)', width: 140 }}>Experiment</td>
                  <td style={{ fontWeight: 600 }}>{form.name}</td>
                </tr>
                <tr>
                  <td style={{ padding: '6px 0', color: 'var(--text-secondary)' }}>Problem</td>
                  <td style={{ fontWeight: 600, color: 'var(--accent-hover)' }}>{form.problem_name}</td>
                </tr>
                <tr>
                  <td style={{ padding: '6px 0', color: 'var(--text-secondary)' }}>Algorithms</td>
                  <td>{runs.map(r => r.algorithm_name).join(', ')}</td>
                </tr>
                <tr>
                  <td style={{ padding: '6px 0', color: 'var(--text-secondary)' }}>Total runs</td>
                  <td>{runs.length}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'space-between' }}>
            <button className="btn btn-secondary" onClick={() => setStep(2)}>← Back</button>
            <button
              className="btn btn-primary"
              onClick={handleSubmit}
              disabled={loading}
              style={{ minWidth: 140 }}
            >
              {loading ? 'Launching...' : '🚀 Launch Experiment'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
