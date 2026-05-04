import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { BeakerIcon } from '@heroicons/react/20/solid';
import { problemsAPI } from '../api/client';
import { ParetoFrontChart } from '../components/Charts/ParetoFrontChart';
import PageHeader from '../components/Common/PageHeader';

function ConstraintTag({ n }) {
  return (
    <span style={{
      fontSize: 10, fontWeight: 700, padding: '2px 7px', borderRadius: 100,
      textTransform: 'uppercase', letterSpacing: '0.05em',
      background: n > 0 ? 'var(--red-bg)'   : 'var(--green-bg)',
      color:      n > 0 ? 'var(--red)'       : 'var(--green)',
    }}>
      {n > 0 ? `${n} constrained` : 'free'}
    </span>
  );
}

export default function Problems() {
  const [problems, setProblems]         = useState([]);
  const [categories, setCategories]     = useState({});
  const [selected, setSelected]         = useState(null);
  const [detail, setDetail]             = useState(null);
  const [activeCategory, setCategory]   = useState('All');
  const [evaluating, setEvaluating]     = useState(false);
  const [evalResult, setEvalResult]     = useState(null);
  const [evalInput, setEvalInput]       = useState('');

  useEffect(() => {
    problemsAPI.list()
      .then(r => {
        setProblems(r.data.problems || []);
        setCategories(r.data.categories || {});
      })
      .catch(() => {});
  }, []);

  const loadDetail = async (name) => {
    setSelected(name);
    setDetail(null);
    setEvalResult(null);
    const r = await problemsAPI.get(name);
    setDetail(r.data);
    const prob = problems.find(p => p.name === name);
    if (prob) {
      setEvalInput(
        Array(prob.n_variables).fill(0)
          .map((_, i) => +((prob.bounds.lower[i] + prob.bounds.upper[i]) / 2).toFixed(4))
          .join(', ')
      );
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
  const filtered = activeCategory === 'All' ? problems : problems.filter(p => p.category === activeCategory);

  return (
    <div>
      <PageHeader
        title="Benchmark Problems"
        subtitle={`${problems.length} problems across ZDT, DTLZ, CEC2017, and Engineering suites`}
      />

      {/* Category filter tabs */}
      <div className="tab-nav">
        {cats.map(cat => (
          <button
            key={cat}
            className={`tab-btn${activeCategory === cat ? ' active' : ''}`}
            onClick={() => setCategory(cat)}
          >
            {cat}
            {cat !== 'All' && (
              <span style={{ fontSize: 10, color: 'var(--text-3)', marginLeft: 4 }}>
                {categories[cat]?.length ?? 0}
              </span>
            )}
          </button>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '280px 1fr', gap: 16, alignItems: 'start' }}>

        {/* Problem list */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, maxHeight: '72vh', overflowY: 'auto', paddingRight: 2 }}>
          {filtered.map(p => (
            <button
              key={p.name}
              onClick={() => loadDetail(p.name)}
              style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                padding: '10px 12px', borderRadius: 7, cursor: 'pointer', textAlign: 'left',
                background: selected === p.name ? 'var(--accent-bg)' : 'var(--surface)',
                border: `1px solid ${selected === p.name ? 'var(--accent)' : 'var(--border)'}`,
                transition: 'all 0.12s',
              }}
            >
              <div>
                <div style={{ fontWeight: 700, fontSize: 13, color: selected === p.name ? 'var(--accent)' : 'var(--text)', marginBottom: 3 }}>
                  {p.name}
                </div>
                <div style={{ fontSize: 10, color: 'var(--text-3)', fontWeight: 600 }}>
                  {p.n_variables}v · {p.n_objectives} obj
                </div>
              </div>
              <ConstraintTag n={p.n_constraints} />
            </button>
          ))}
        </div>

        {/* Detail panel */}
        {!selected ? (
          <div className="card">
            <div className="empty-state" style={{ height: 300 }}>
              <BeakerIcon className="empty-state-icon" style={{ width: 28, height: 28 }} />
              <div className="empty-state-title">Select a problem</div>
              <div className="empty-state-desc">Click any problem on the left to view its definition, true Pareto front, and interactive evaluator.</div>
            </div>
          </div>
        ) : !detail ? (
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'center', padding: '80px 0' }}>
              <div className="spinner" />
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

            {/* Header */}
            <div className="card card-body">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                <div>
                  <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>{detail.name}</h2>
                  <div style={{ marginTop: 4 }}><ConstraintTag n={detail.n_constraints} /></div>
                </div>
                <Link to="/experiments/new" state={{ problem: detail.name }} className="btn btn-primary btn-sm">
                  Run Experiment →
                </Link>
              </div>

              <p style={{ fontSize: 12, color: 'var(--text-2)', lineHeight: 1.7, margin: '0 0 14px' }}>
                {detail.description}
              </p>

              {/* Stats */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                {[
                  { label: 'Variables',    val: detail.n_variables },
                  { label: 'Objectives',   val: detail.n_objectives },
                  { label: 'Constraints',  val: detail.n_constraints },
                ].map(m => (
                  <div key={m.label} className="metric-card" style={{ textAlign: 'center' }}>
                    <div className="metric-value" style={{ color: 'var(--accent)' }}>{m.val}</div>
                    <div className="metric-label">{m.label}</div>
                  </div>
                ))}
              </div>

              {/* Bounds preview */}
              <div style={{ marginTop: 12 }}>
                <div className="section-label">Variable Bounds (first 5)</div>
                <div style={{ background: 'var(--bg)', borderRadius: 6, padding: '8px 12px', fontFamily: 'monospace', fontSize: 11, color: 'var(--text-2)', border: '1px solid var(--border-sub)', display: 'flex', gap: 16, flexWrap: 'wrap' }}>
                  {detail.bounds.lower.slice(0, 5).map((lb, i) => (
                    <span key={i}>x{i+1}: [{lb}, {detail.bounds.upper[i]}]</span>
                  ))}
                  {detail.n_variables > 5 && <span style={{ color: 'var(--text-3)' }}>+{detail.n_variables - 5} more…</span>}
                </div>
              </div>
            </div>

            {/* True Pareto front */}
            {detail.true_pareto_front && (
              <div className="card" style={{ overflow: 'hidden' }}>
                <div style={{ padding: '10px 14px', borderBottom: '1px solid var(--border-sub)', fontSize: 10, fontWeight: 700, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                  True Pareto Front
                </div>
                <div style={{ height: 260 }}>
                  <ParetoFrontChart
                    data={detail.true_pareto_front}
                    objectives={detail.true_pareto_front[0]?.map((_, i) => `f${i+1}`) || ['f1', 'f2']}
                  />
                </div>
              </div>
            )}

            {/* Evaluator */}
            <div className="card card-body">
              <div className="section-title">Interactive Evaluator</div>
              <div style={{ marginBottom: 10 }}>
                <label className="label">Decision Variables (comma-separated)</label>
                <textarea
                  className="input"
                  style={{ height: 70, fontFamily: 'monospace', fontSize: 12, resize: 'vertical' }}
                  value={evalInput}
                  onChange={e => setEvalInput(e.target.value)}
                />
              </div>
              <button className="btn btn-primary" onClick={evaluate} disabled={evaluating}>
                {evaluating ? <><div className="spinner spinner-sm" />Evaluating…</> : 'Evaluate Solution'}
              </button>

              {evalResult && (
                <div style={{ marginTop: 12, padding: 12, borderRadius: 7, border: '1px solid var(--border)', background: 'var(--bg)' }}>
                  {evalResult.error ? (
                    <span style={{ color: 'var(--red)', fontSize: 12 }}>{evalResult.error}</span>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span className={`badge badge-${evalResult.feasible ? 'completed' : 'failed'}`}>
                          {evalResult.feasible ? 'Feasible' : 'Infeasible'}
                        </span>
                        {!evalResult.feasible && (
                          <span style={{ fontSize: 11, color: 'var(--red)' }}>
                            Violation: {evalResult.total_violation?.toFixed(6)}
                          </span>
                        )}
                      </div>
                      <div style={{ fontFamily: 'monospace', fontSize: 12, color: 'var(--text-2)', lineHeight: 1.8 }}>
                        <div>f = [{evalResult.f?.map(v => v.toFixed(6)).join(', ')}]</div>
                        {evalResult.g?.length > 0 && (
                          <div>g = [{evalResult.g.map(v => v.toFixed(6)).join(', ')}]</div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
