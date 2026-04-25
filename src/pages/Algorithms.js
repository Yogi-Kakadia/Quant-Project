import { useState, useEffect } from 'react';
import { algorithmsAPI } from '../api/client';

const PARAM_DESCRIPTIONS = {
  pop_size: 'Size of the population. Larger = better exploration, slower convergence.',
  max_gen: 'Maximum number of generations to run.',
  F: 'DE scaling factor F ∈ [0,1]. Controls mutation step size.',
  CR: 'Crossover probability CR ∈ [0,1]. Higher = more aggressive crossover.',
  pca_interval: 'How often (in generations) to refit PCA on the population.',
  pca_components: 'Number of principal components to retain. 0 = auto (all).',
  n_neighbors: 'Neighborhood size for MOEA/D subproblem updates.',
  archive_size: 'Max size of external Pareto archive.',
  epsilon_0: 'Initial epsilon for relaxed constraint feasibility (epsilon-constraint method).',
  seed: 'Random seed for reproducibility.',
};

export default function Algorithms() {
  const [algorithms, setAlgorithms] = useState([]);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    algorithmsAPI.list().then(r => setAlgorithms(r.data.algorithms || []));
  }, []);

  const selectedAlg = algorithms.find(a => a.name === selected) || algorithms[0];

  return (
    <div style={{ padding: '2rem', maxWidth: 1100 }}>
      <h1 style={{ margin: '0 0 0.5rem', fontSize: '1.4rem', fontWeight: 800 }}>Algorithms</h1>
      <p style={{ margin: '0 0 2rem', color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
        All algorithms implemented from the paper and reference baselines
      </p>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '1.5rem' }}>
        {/* List */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {algorithms.map(alg => (
            <button
              key={alg.name}
              onClick={() => setSelected(alg.name)}
              style={{
                background: selected === alg.name ? 'rgba(99,102,241,0.1)' : 'var(--bg-secondary)',
                border: `1px solid ${selected === alg.name ? 'var(--accent)' : 'var(--border)'}`,
                borderRadius: 10, padding: '1rem', cursor: 'pointer', textAlign: 'left',
                transition: 'all 0.15s', color: 'var(--text-primary)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <strong style={{ color: selected === alg.name ? 'var(--accent-hover)' : 'var(--text-primary)' }}>
                  {alg.name}
                </strong>
                <span style={{
                  fontSize: '0.7rem', fontWeight: 700,
                  background: alg.category === 'PCA-DE Family' ? 'rgba(99,102,241,0.2)' : 'rgba(148,163,184,0.15)',
                  color: alg.category === 'PCA-DE Family' ? '#818cf8' : '#94a3b8',
                  padding: '2px 7px', borderRadius: 4,
                }}>
                  {alg.category}
                </span>
              </div>
              <p style={{ margin: '6px 0 0', fontSize: '0.78rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                {alg.description?.slice(0, 90)}...
              </p>
            </button>
          ))}
        </div>

        {/* Detail */}
        {selectedAlg && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
                <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800 }}>{selectedAlg.name}</h2>
                <span style={{
                  background: selectedAlg.category === 'PCA-DE Family' ? 'rgba(99,102,241,0.2)' : 'rgba(148,163,184,0.15)',
                  color: selectedAlg.category === 'PCA-DE Family' ? '#818cf8' : '#94a3b8',
                  padding: '4px 10px', borderRadius: 6, fontSize: '0.8rem', fontWeight: 600,
                }}>
                  {selectedAlg.category}
                </span>
              </div>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: '0 0 0.75rem', lineHeight: 1.6 }}>
                {selectedAlg.full_name}
              </p>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-primary)', margin: '0 0 1rem', lineHeight: 1.6 }}>
                {selectedAlg.description}
              </p>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', borderTop: '1px solid var(--border)', paddingTop: '0.75rem' }}>
                📄 {selectedAlg.paper}
              </div>
            </div>

            {/* Algorithm-specific details */}
            {selectedAlg.name === 'PMODE' && (
              <div className="card">
                <h3 style={{ margin: '0 0 0.75rem', fontSize: '0.9rem', fontWeight: 700 }}>PCA-Projection Operator</h3>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.8 }}>
                  <p style={{ margin: '0 0 0.5rem' }}>Each generation (every <code style={{ background: 'var(--bg-primary)', padding: '1px 5px', borderRadius: 3 }}>pca_interval</code> gens):</p>
                  <ol style={{ margin: 0, paddingLeft: '1.5rem' }}>
                    <li>Fit PCA on population decision matrix X (n × d)</li>
                    <li>Extract top-k principal components (eigenvectors of cov(X))</li>
                    <li>For each individual i, select r1, r2, r3 ≠ i</li>
                    <li>Compute: <code style={{ background: 'var(--bg-primary)', padding: '1px 4px', borderRadius: 3 }}>v_std = x_r1 + F·(x_r2 - x_r3)</code></li>
                    <li>Project: <code style={{ background: 'var(--bg-primary)', padding: '1px 4px', borderRadius: 3 }}>v_pca = μ + Vc·Vc^T·(v_std - μ)</code></li>
                    <li>Blend: <code style={{ background: 'var(--bg-primary)', padding: '1px 4px', borderRadius: 3 }}>v = 0.5·v_std + 0.5·v_pca</code></li>
                    <li>Binomial crossover → trial vector → evaluate</li>
                    <li>NSGA-II selection (2N → N by rank + crowding distance)</li>
                  </ol>
                </div>
              </div>
            )}

            {selectedAlg.name === 'HECO-PDE' && (
              <div className="card">
                <h3 style={{ margin: '0 0 0.75rem', fontSize: '0.9rem', fontWeight: 700 }}>Decomposition + Epsilon-Constraint</h3>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.8 }}>
                  <ol style={{ margin: 0, paddingLeft: '1.5rem' }}>
                    <li>Generate N weight vectors λ uniformly on simplex</li>
                    <li>Each weight vector = one subproblem (Tchebycheff scalarization)</li>
                    <li>For subproblem i: find k nearest neighbors N(i)</li>
                    <li>PCA-guided DE mutation from 3 neighborhood parents</li>
                    <li>Epsilon-constraint: relax feasibility to ε₀, tighten over time to 0</li>
                    <li>Update neighbors if offspring improves scalarized fitness</li>
                    <li>Maintain external Pareto archive of feasible non-dominated solutions</li>
                  </ol>
                </div>
              </div>
            )}

            {/* Parameters */}
            <div className="card">
              <h3 style={{ margin: '0 0 1rem', fontSize: '0.9rem', fontWeight: 700 }}>Parameters</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {Object.entries(selectedAlg.params || {}).map(([key, param]) => (
                  <div key={key} style={{
                    background: 'var(--bg-primary)', borderRadius: 8, padding: '0.75rem',
                    border: '1px solid var(--border)',
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                      <code style={{ fontWeight: 700, color: 'var(--accent-hover)', fontSize: '0.85rem' }}>{key}</code>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                        default: <strong style={{ color: 'var(--text-primary)' }}>{param.default ?? 'None'}</strong>
                        {param.min != null && ` · range: [${param.min}, ${param.max}]`}
                      </span>
                    </div>
                    <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                      {param.description || PARAM_DESCRIPTIONS[key]}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
