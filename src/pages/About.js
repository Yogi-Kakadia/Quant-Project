import PageHeader from '../components/Common/PageHeader';

const CONTRIBUTIONS = [
  {
    icon: '◈', color: '#6366f1',
    title: 'PCA-Projection Operator',
    desc: 'A novel mutation operator that uses PCA of the current population to guide DE mutations. The mutation vector is projected onto the principal component subspace, ensuring search directions align with the population\'s main variation axes. Dramatically improves search efficiency in high-dimensional spaces.',
  },
  {
    icon: '⊕', color: '#22c55e',
    title: 'PMODE Algorithm',
    desc: 'PCA-enhanced Multi-Objective DE with dominance-based selection (NSGA-II style). The PCA operator is refitted every pca_interval generations and blended 50/50 with standard DE mutation. Handles constraints via the Constraint Dominance Principle.',
  },
  {
    icon: '★', color: '#f59e0b',
    title: 'HECO-PDE Algorithm',
    desc: 'Hybrid Evolutionary Constrained Optimization with PCA-DE. Decomposition-based (MOEA/D + Tchebycheff) combined with PCA mutation, external archive, and epsilon-constraint relaxation. Ranked #1 on all dimensions at IEEE CEC 2018.',
  },
  {
    icon: '∫', color: '#8b5cf6',
    title: 'Theoretical Analysis',
    desc: 'The paper shows PCA-projection effectively characterises fitness landscapes and guides search toward promising regions. MOEAs with PCA consistently outperform non-PCA counterparts; decomposition-based MOEAs are competitive with the best single-objective EAs for constrained optimisation.',
  },
];

const RESULTS = [
  ['HECO-PDE',      'Decomposition-based MOEA', '#1 on all dimensions', 'PCA + MOEA/D + ε-constraint'],
  ['PMODE',         'Dominance-based MOEA',     'Top-tier',             'PCA + NSGA-II style'],
  ['MODE (no PCA)', 'Dominance-based MOEA',     'Baseline',             'Standard DE, no PCA'],
  ['NSGA-II',       'Classic EA',               'Reference',            'SBX + polynomial mutation'],
];

const BENCHMARKS = [
  { name: 'ZDT Suite (ZDT1–6)',          desc: 'Classic 2-objective unconstrained problems. Convex, non-convex, disconnected, multimodal, and biased Pareto fronts.' },
  { name: 'DTLZ Suite (DTLZ1–7)',        desc: 'Scalable to any number of objectives (2–10+). Linear, spherical, degenerate, and disconnected fronts.' },
  { name: 'CEC 2017 Constrained (C1–C8)',desc: 'IEEE competition problems with nonlinear constraints. Used for PMODE/HECO-PDE evaluation.' },
  { name: 'Engineering Problems (5)',    desc: 'Welded Beam, Pressure Vessel, Speed Reducer, Bicycle Frame, 10-bar Truss. Real-world constraints.' },
];

export default function About() {
  return (
    <div>
      <PageHeader
        title="About the Paper"
        subtitle="Research reference, algorithms, and technical details"
      />

      <div style={{ display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 860 }}>

        {/* Citation */}
        <div className="card card-body">
          <div className="section-title">Citation</div>
          <div style={{
            background: 'var(--bg)', borderRadius: 7, padding: '12px 14px',
            fontFamily: 'monospace', fontSize: 12, lineHeight: 1.8,
            color: 'var(--text-2)', borderLeft: '3px solid var(--accent)',
          }}>
            Huang, W., Xu, T., Li, K., &amp; He, J. (2019).<br />
            <strong style={{ color: 'var(--text)' }}>
              "Multiobjective Differential Evolution Enhanced with Principle Component Analysis for Constrained Optimization."
            </strong><br />
            <em>Swarm and Evolutionary Computation</em>, Elsevier. &nbsp;·&nbsp; arXiv:1805.00272
          </div>
        </div>

        {/* Key Contributions */}
        <div className="card card-body">
          <div className="section-title">Key Contributions</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {CONTRIBUTIONS.map(item => (
              <div key={item.title} style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
                <div style={{
                  width: 34, height: 34, borderRadius: 8, flexShrink: 0,
                  background: `${item.color}22`, color: item.color,
                  display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.1rem',
                }}>
                  {item.icon}
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 13, color: item.color, marginBottom: 4 }}>{item.title}</div>
                  <p style={{ margin: 0, fontSize: 12, color: 'var(--text-2)', lineHeight: 1.65 }}>{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Competition Results */}
        <div className="card">
          <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border-sub)' }}>
            <span className="section-title" style={{ marginBottom: 0 }}>Competition Results — IEEE CEC 2018</span>
          </div>
          <table className="data-table">
            <thead>
              <tr>
                <th>Algorithm</th>
                <th>Type</th>
                <th>Ranking</th>
                <th>Notes</th>
              </tr>
            </thead>
            <tbody>
              {RESULTS.map(([alg, type, rank, notes]) => (
                <tr key={alg}>
                  <td style={{ fontWeight: 700, color: 'var(--accent)' }}>{alg}</td>
                  <td style={{ color: 'var(--text-2)' }}>{type}</td>
                  <td>
                    <span style={{ fontWeight: rank.includes('#1') ? 700 : 400, color: rank.includes('#1') ? 'var(--green)' : 'var(--text-2)' }}>
                      {rank}
                    </span>
                  </td>
                  <td style={{ color: 'var(--text-3)' }}>{notes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Benchmarks */}
        <div className="card card-body">
          <div className="section-title">Implemented Benchmark Suites</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            {BENCHMARKS.map(s => (
              <div key={s.name} style={{ background: 'var(--bg)', borderRadius: 7, padding: '10px 12px', border: '1px solid var(--border-sub)' }}>
                <div style={{ fontWeight: 700, fontSize: 12, color: 'var(--accent)', marginBottom: 4 }}>{s.name}</div>
                <p style={{ margin: 0, fontSize: 11, color: 'var(--text-2)', lineHeight: 1.55 }}>{s.desc}</p>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
