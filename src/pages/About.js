export default function About() {
  return (
    <div style={{ padding: '2rem', maxWidth: 900 }}>
      <h1 style={{ margin: '0 0 0.5rem', fontSize: '1.4rem', fontWeight: 800 }}>About the Paper</h1>
      <p style={{ color: 'var(--text-secondary)', margin: '0 0 2rem', fontSize: '0.875rem' }}>
        Research reference and technical details
      </p>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        {/* Citation */}
        <div className="card">
          <h2 style={{ margin: '0 0 1rem', fontSize: '1rem', fontWeight: 700 }}>Citation</h2>
          <div style={{
            background: 'var(--bg-primary)', borderRadius: 8, padding: '1rem',
            fontFamily: 'monospace', fontSize: '0.82rem', lineHeight: 1.7,
            color: 'var(--text-secondary)', borderLeft: '3px solid var(--accent)',
          }}>
            Huang, W., Xu, T., Li, K., & He, J. (2019).<br />
            <strong style={{ color: 'var(--text-primary)' }}>
              "Multiobjective Differential Evolution Enhanced with Principle Component Analysis
              for Constrained Optimization."
            </strong><br />
            <em>Swarm and Evolutionary Computation</em>, Elsevier.<br />
            arXiv:1805.00272
          </div>
        </div>

        {/* Key Contributions */}
        <div className="card">
          <h2 style={{ margin: '0 0 1rem', fontSize: '1rem', fontWeight: 700 }}>Key Contributions</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {[
              {
                title: 'PCA-Projection Operator',
                icon: '◈',
                color: '#6366f1',
                desc: 'A novel mutation operator that uses PCA of the current population to guide DE mutations. The mutation vector is projected onto the principal component subspace, ensuring search directions align with the population\'s main variation axes. This dramatically improves search efficiency in high-dimensional spaces.',
              },
              {
                title: 'PMODE Algorithm',
                icon: '⊕',
                color: '#22c55e',
                desc: 'PCA-enhanced Multi-Objective DE with dominance-based selection (NSGA-II style). The PCA operator is refitted every pca_interval generations and blended 50/50 with standard DE mutation. Handles constraints via the Constraint Dominance Principle.',
              },
              {
                title: 'HECO-PDE Algorithm',
                icon: '★',
                color: '#f59e0b',
                desc: 'Hybrid Evolutionary Constrained Optimization with PCA-DE. Decomposition-based (MOEA/D with Tchebycheff scalarization) combined with PCA mutation, external archive, and epsilon-constraint relaxation. Ranked #1 on all dimensions at IEEE CEC 2018.',
              },
              {
                title: 'Theoretical Analysis',
                icon: '∫',
                color: '#8b5cf6',
                desc: 'The paper shows that PCA-projection effectively characterizes fitness landscapes and guides search toward promising regions. MOEAs with PCA consistently outperform their non-PCA counterparts, and decomposition-based MOEAs are competitive with best single-objective EAs for constrained optimization.',
              },
            ].map(item => (
              <div key={item.title} style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
                <div style={{
                  width: 36, height: 36, borderRadius: 8, flexShrink: 0,
                  background: `${item.color}22`, color: item.color,
                  display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem',
                }}>
                  {item.icon}
                </div>
                <div>
                  <strong style={{ fontSize: '0.9rem', color: item.color }}>{item.title}</strong>
                  <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                    {item.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Benchmark Results */}
        <div className="card">
          <h2 style={{ margin: '0 0 1rem', fontSize: '1rem', fontWeight: 700 }}>Competition Results (IEEE CEC 2018)</h2>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
              <thead>
                <tr>
                  {['Algorithm', 'Type', 'Ranking', 'Notes'].map(h => (
                    <th key={h} style={{ textAlign: 'left', padding: '8px 12px', borderBottom: '2px solid var(--border)', color: 'var(--text-secondary)', fontWeight: 600 }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[
                  ['HECO-PDE', 'Decomposition-based MOEA', '#1 on all dimensions', 'PCA + MOEA/D + ε-constraint'],
                  ['PMODE', 'Dominance-based MOEA', 'Top-tier', 'PCA + NSGA-II style'],
                  ['MODE (no PCA)', 'Dominance-based MOEA', 'Baseline', 'Standard DE, no PCA'],
                  ['NSGA-II', 'Classic EA', 'Reference', 'SBX + polynomial mutation'],
                ].map(([alg, type, rank, notes], i) => (
                  <tr key={i} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '8px 12px', fontWeight: 700, color: 'var(--accent-hover)' }}>{alg}</td>
                    <td style={{ padding: '8px 12px', color: 'var(--text-secondary)' }}>{type}</td>
                    <td style={{ padding: '8px 12px' }}>
                      <span style={{
                        color: rank.includes('#1') ? '#22c55e' : 'var(--text-primary)',
                        fontWeight: rank.includes('#1') ? 700 : 400,
                      }}>{rank}</span>
                    </td>
                    <td style={{ padding: '8px 12px', color: 'var(--text-secondary)' }}>{notes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Benchmark Suites */}
        <div className="card">
          <h2 style={{ margin: '0 0 1rem', fontSize: '1rem', fontWeight: 700 }}>Implemented Benchmarks</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1rem' }}>
            {[
              { name: 'ZDT Suite (ZDT1–6)', desc: 'Classic 2-objective unconstrained problems. Convex, non-convex, disconnected, multimodal, and biased Pareto fronts.' },
              { name: 'DTLZ Suite (DTLZ1–7)', desc: 'Scalable to any number of objectives (2–10+). Linear, spherical, degenerate, and disconnected fronts.' },
              { name: 'CEC 2017 Constrained (C1–C8)', desc: 'IEEE competition problems with nonlinear constraints. Used for PMODE/HECO-PDE evaluation.' },
              { name: 'Engineering Problems (5)', desc: 'Welded Beam, Pressure Vessel, Speed Reducer, Bicycle Frame, 10-bar Truss. Real-world constraints.' },
            ].map(s => (
              <div key={s.name} style={{ background: 'var(--bg-primary)', borderRadius: 8, padding: '0.875rem', border: '1px solid var(--border)' }}>
                <strong style={{ fontSize: '0.85rem', color: 'var(--accent-hover)' }}>{s.name}</strong>
                <p style={{ margin: '4px 0 0', fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
