import { useState, useEffect } from 'react';
import { algorithmsAPI } from '../api/client';
import PageHeader from '../components/Common/PageHeader';

const PARAM_DESCRIPTIONS = {
  pop_size:      'Population size. Larger = better exploration, slower convergence.',
  max_gen:       'Maximum number of generations to run.',
  F:             'DE scaling factor F ∈ [0,1]. Controls mutation step size.',
  CR:            'Crossover probability CR ∈ [0,1]. Higher = more aggressive recombination.',
  pca_interval:  'Generations between PCA refits on the population.',
  pca_components:'Principal components to retain. 0 = auto (all significant).',
  n_neighbors:   'MOEA/D neighborhood size for subproblem updates.',
  archive_size:  'Max capacity of the external Pareto archive.',
  epsilon_0:     'Initial ε for relaxed feasibility (epsilon-constraint method).',
  seed:          'Random seed for reproducibility.',
};

const ALGO_DETAILS = {
  PMODE: {
    steps: [
      'Initialise population X of size N using Latin Hypercube Sampling',
      'Every pca_interval gens: fit PCA on decision matrix X (N × d)',
      'For each individual i: select r1, r2, r3 ≠ i uniformly at random',
      'Standard mutation: v_std = x_r1 + F · (x_r2 − x_r3)',
      'PCA projection: v_pca = μ + Vc·Vc^T·(v_std − μ)',
      'Blend: v = 0.5·v_std + 0.5·v_pca  (α = 0.5)',
      'Binomial crossover with CR → trial vector u',
      'NSGA-II selection: combine parents + offspring (2N), keep best N by rank + crowding',
    ],
  },
  'HECO-PDE': {
    steps: [
      'Generate N weight vectors λ uniformly distributed on the simplex',
      'Each weight vector defines one Tchebycheff scalarisation subproblem',
      'For subproblem i: find T nearest neighbours N(i) by Euclidean distance on λ',
      'Apply PCA-guided DE mutation using 3 parents from N(i)',
      'Epsilon-constraint feasibility: ε starts at ε₀, tightens to 0 over T generations',
      'Update neighbour solutions if offspring improves their scalarised fitness',
      'Insert feasible non-dominated offspring into external Pareto archive',
    ],
  },
};

function CategoryPill({ cat }) {
  const isPrimary = cat === 'PCA-DE Family';
  return (
    <span style={{
      fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 100,
      background: isPrimary ? 'var(--accent-bg)' : 'var(--bg)',
      color:      isPrimary ? 'var(--accent)'    : 'var(--text-3)',
      border: `1px solid ${isPrimary ? '#c7d2fe' : 'var(--border)'}`,
      textTransform: 'uppercase', letterSpacing: '0.06em',
    }}>
      {cat}
    </span>
  );
}

export default function Algorithms() {
  const [algorithms, setAlgorithms] = useState([]);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    algorithmsAPI.list()
      .then(r => {
        const list = r.data.algorithms || [];
        setAlgorithms(list);
        if (list.length) setSelected(list[0].name);
      })
      .catch(() => {});
  }, []);

  const alg = algorithms.find(a => a.name === selected) || algorithms[0];
  const detail = ALGO_DETAILS[alg?.name];

  return (
    <div>
      <PageHeader
        title="Algorithms"
        subtitle="All metaheuristics from the paper and reference baselines"
      />

      <div style={{ display: 'grid', gridTemplateColumns: '260px 1fr', gap: 20, alignItems: 'start' }}>

        {/* Left: algorithm list */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {algorithms.map(a => (
            <button
              key={a.name}
              onClick={() => setSelected(a.name)}
              style={{
                display: 'flex', flexDirection: 'column', gap: 6,
                padding: '12px 14px', borderRadius: 8, cursor: 'pointer', textAlign: 'left',
                background: selected === a.name ? 'var(--accent-bg)' : 'var(--surface)',
                border: `1px solid ${selected === a.name ? 'var(--accent)' : 'var(--border)'}`,
                transition: 'all 0.12s',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontWeight: 700, fontSize: 13, color: selected === a.name ? 'var(--accent)' : 'var(--text)' }}>
                  {a.name}
                </span>
                <CategoryPill cat={a.category} />
              </div>
              <span style={{ fontSize: 11, color: 'var(--text-3)', lineHeight: 1.5 }}>
                {a.description?.slice(0, 70)}…
              </span>
            </button>
          ))}
        </div>

        {/* Right: detail panel */}
        {alg ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

            {/* Header card */}
            <div className="card card-body">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
                <div>
                  <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: 'var(--text)' }}>{alg.name}</h2>
                  {alg.full_name && (
                    <div style={{ fontSize: 12, color: 'var(--text-3)', marginTop: 3 }}>{alg.full_name}</div>
                  )}
                </div>
                <CategoryPill cat={alg.category} />
              </div>
              <p style={{ margin: '0 0 12px', fontSize: 13, color: 'var(--text-2)', lineHeight: 1.7 }}>
                {alg.description}
              </p>
              {alg.paper && (
                <div style={{ paddingTop: 10, borderTop: '1px solid var(--border-sub)', fontSize: 11, color: 'var(--text-3)' }}>
                  <span style={{ fontWeight: 700, marginRight: 6 }}>Reference:</span>{alg.paper}
                </div>
              )}
            </div>

            {/* Algorithm steps */}
            {detail && (
              <div className="card card-body">
                <div className="section-title">How it works</div>
                <ol style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {detail.steps.map((step, i) => (
                    <li key={i} style={{ fontSize: 12, color: 'var(--text-2)', lineHeight: 1.6 }}>
                      {step}
                    </li>
                  ))}
                </ol>
              </div>
            )}

            {/* Parameters */}
            {alg.params && Object.keys(alg.params).length > 0 && (
              <div className="card card-body">
                <div className="section-title">Parameters</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {Object.entries(alg.params).map(([key, param]) => (
                    <div key={key} style={{ display: 'grid', gridTemplateColumns: '140px 90px 1fr', gap: 12, alignItems: 'center', padding: '9px 12px', background: 'var(--bg)', borderRadius: 6, border: '1px solid var(--border-sub)' }}>
                      <code style={{ fontWeight: 700, color: 'var(--accent)', fontSize: 12 }}>{key}</code>
                      <span style={{ fontSize: 11, color: 'var(--text-3)', fontWeight: 600 }}>
                        default: <span style={{ color: 'var(--text-2)' }}>{param.default ?? 'auto'}</span>
                        {param.min != null && <><br />[{param.min}, {param.max}]</>}
                      </span>
                      <span style={{ fontSize: 11, color: 'var(--text-2)', lineHeight: 1.5 }}>
                        {param.description || PARAM_DESCRIPTIONS[key] || ''}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="card">
            <div className="empty-state" style={{ height: 200 }}>
              <div className="empty-state-title">Loading algorithms…</div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
