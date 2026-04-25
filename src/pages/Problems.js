import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { problemsAPI } from '../api/client';
import { ParetoFrontChart } from '../components/Charts/ParetoFrontChart';

export default function Problems() {
  const [problems, setProblems] = useState([]);
  const [categories, setCategories] = useState({});
  const [selected, setSelected] = useState(null);
  const [selectedDetail, setSelectedDetail] = useState(null);
  const [activeCategory, setActiveCategory] = useState('All');
  const [evaluating, setEvaluating] = useState(false);
  const [evalResult, setEvalResult] = useState(null);
  const [evalInput, setEvalInput] = useState('');

  useEffect(() => {
    problemsAPI.list().then(r => {
      setProblems(r.data.problems || []);
      setCategories(r.data.categories || {});
    });
  }, []);

  const loadDetail = async (name) => {
    setSelected(name);
    setSelectedDetail(null);
    const r = await problemsAPI.get(name);
    setSelectedDetail(r.data);
    const prob = problems.find(p => p.name === name);
    if (prob) {
      setEvalInput(Array(prob.n_variables).fill(0).map((_, i) => {
        const lb = prob.bounds.lower[i];
        const ub = prob.bounds.upper[i];
        return +((lb + ub) / 2).toFixed(4);
      }).join(', '));
    }
  };

  const evaluate = async () => {
    if (!selected) return;
    setEvaluating(true);
    try {
      const x = evalInput.split(',').map(Number);
      const r = await problemsAPI.evaluate(selected, x);
      setEvalResult(r.data);
    } catch (e) {
      setEvalResult({ error: e.response?.data?.error || 'Evaluation failed' });
    } finally {
      setEvaluating(false);
    }
  };

  const cats = ['All', ...Object.keys(categories)];
  const filtered = activeCategory === 'All'
    ? problems
    : problems.filter(p => p.category === activeCategory);

  return (
    <div style={{ padding: '2rem', maxWidth: 1200 }}>
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 800 }}>Benchmark Problems</h1>
        <p style={{ color: 'var(--text-secondary)', margin: '6px 0 0', fontSize: '0.875rem' }}>
          {problems.length} problems across ZDT, DTLZ, CEC2017 constrained, and engineering suites
        </p>
      </div>

      {/* Category Filter */}
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
        {cats.map(cat => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={`btn ${activeCategory === cat ? 'btn-primary' : 'btn-secondary'}`}
            style={{ padding: '4px 14px', fontSize: '0.8rem' }}
          >
            {cat}
            {cat !== 'All' && (
              <span style={{ marginLeft: 6, opacity: 0.7 }}>
                ({categories[cat]?.length || 0})
              </span>
            )}
          </button>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', gap: '1.5rem' }}>
        {/* Problem List */}
        <div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', maxHeight: '75vh', overflowY: 'auto' }}>
            {filtered.map(p => (
              <button
                key={p.name}
                onClick={() => loadDetail(p.name)}
                style={{
                  background: selected === p.name ? 'rgba(99,102,241,0.1)' : 'var(--bg-secondary)',
                  border: `1px solid ${selected === p.name ? 'var(--accent)' : 'var(--border)'}`,
                  borderRadius: 8, padding: '0.875rem 1rem', cursor: 'pointer', textAlign: 'left',
                  transition: 'all 0.15s', color: 'var(--text-primary)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <strong style={{ fontSize: '0.9rem', color: selected === p.name ? 'var(--accent-hover)' : 'var(--text-primary)' }}>
                      {p.name}
                    </strong>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                      {p.n_variables}D · {p.n_objectives} obj · {p.n_constraints} constr
                    </div>
                  </div>
                  <span style={{
                    fontSize: '0.7rem',
                    background: p.n_constraints > 0 ? 'rgba(239,68,68,0.15)' : 'rgba(34,197,94,0.15)',
                    color: p.n_constraints > 0 ? '#fca5a5' : '#86efac',
                    padding: '2px 7px', borderRadius: 4,
                  }}>
                    {p.n_constraints > 0 ? 'constrained' : 'unconstrained'}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Problem Detail */}
        <div>
          {!selected && (
            <div className="card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 400, color: 'var(--text-secondary)' }}>
              ← Select a problem to view details
            </div>
          )}

          {selected && selectedDetail && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
                  <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700 }}>{selectedDetail.name}</h2>
                  <Link
                    to="/experiments/new"
                    state={{ problem: selectedDetail.name }}
                    className="btn btn-primary"
                    style={{ padding: '6px 12px', fontSize: '0.8rem', textDecoration: 'none' }}
                  >
                    + Run Experiment
                  </Link>
                </div>
                <p style={{ margin: '0 0 1rem', fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                  {selectedDetail.description}
                </p>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem' }}>
                  {[
                    { label: 'Variables', value: selectedDetail.n_variables },
                    { label: 'Objectives', value: selectedDetail.n_objectives },
                    { label: 'Constraints', value: selectedDetail.n_constraints },
                  ].map(m => (
                    <div key={m.label} style={{
                      background: 'var(--bg-primary)', border: '1px solid var(--border)',
                      borderRadius: 8, padding: '0.75rem', textAlign: 'center',
                    }}>
                      <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--accent)' }}>{m.value}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{m.label}</div>
                    </div>
                  ))}
                </div>

                {/* Bounds */}
                <div style={{ marginTop: '1rem' }}>
                  <label className="label">Variable Bounds</label>
                  <div style={{ background: 'var(--bg-primary)', borderRadius: 6, padding: '8px 12px', fontSize: '0.8rem', fontFamily: 'monospace', color: 'var(--text-secondary)' }}>
                    {selectedDetail.bounds.lower.slice(0, 5).map((lb, i) => (
                      <span key={i} style={{ marginRight: 16 }}>
                        x{i + 1}: [{lb}, {selectedDetail.bounds.upper[i]}]
                      </span>
                    ))}
                    {selectedDetail.n_variables > 5 && <span>... +{selectedDetail.n_variables - 5} more</span>}
                  </div>
                </div>
              </div>

              {/* True Pareto Front */}
              {selectedDetail.true_pareto_front && (
                <ParetoFrontChart
                  datasets={[{ name: 'True Pareto Front', data: selectedDetail.true_pareto_front.map(p => ({ f: p })) }]}
                  title={`${selectedDetail.name} — True Pareto Front`}
                />
              )}

              {/* Solution Evaluator */}
              <div className="card">
                <h3 style={{ margin: '0 0 1rem', fontSize: '0.9rem', fontWeight: 700 }}>
                  Interactive Solution Evaluator
                </h3>
                <label className="label">Decision Variables (comma-separated)</label>
                <textarea
                  className="input"
                  rows={3}
                  value={evalInput}
                  onChange={e => setEvalInput(e.target.value)}
                  style={{ fontFamily: 'monospace', fontSize: '0.8rem', resize: 'vertical' }}
                />
                <button
                  className="btn btn-primary"
                  onClick={evaluate}
                  disabled={evaluating}
                  style={{ marginTop: '0.75rem' }}
                >
                  {evaluating ? 'Evaluating...' : 'Evaluate Solution'}
                </button>

                {evalResult && (
                  <div style={{
                    marginTop: '1rem',
                    background: 'var(--bg-primary)',
                    borderRadius: 8, padding: '1rem',
                    border: `1px solid ${evalResult.error ? 'var(--error)' : evalResult.feasible ? '#22c55e44' : '#ef444444'}`,
                  }}>
                    {evalResult.error ? (
                      <span style={{ color: '#fca5a5' }}>{evalResult.error}</span>
                    ) : (
                      <>
                        <div style={{ marginBottom: 8 }}>
                          <span className={`badge badge-${evalResult.feasible ? 'completed' : 'failed'}`}>
                            {evalResult.feasible ? 'Feasible' : 'Infeasible'}
                          </span>
                          {!evalResult.feasible && (
                            <span style={{ marginLeft: 8, fontSize: '0.8rem', color: '#fca5a5' }}>
                              Violation: {evalResult.total_violation.toFixed(6)}
                            </span>
                          )}
                        </div>
                        <div style={{ fontFamily: 'monospace', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                          <div>Objectives: [{evalResult.f.map(v => v.toFixed(6)).join(', ')}]</div>
                          {evalResult.g?.length > 0 && (
                            <div>Constraints: [{evalResult.g.map(v => v.toFixed(6)).join(', ')}]</div>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
