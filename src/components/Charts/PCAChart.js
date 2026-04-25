import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, LineChart, Line, Legend } from 'recharts';

export function PCAExplainedVariance({ pcaInfo }) {
  if (!pcaInfo?.explained_variance_ratio) {
    return (
      <div className="card" style={{ height: 260 }}>
        <h3 style={{ margin: '0 0 12px', fontSize: '0.875rem', fontWeight: 600 }}>PCA Explained Variance</h3>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 200, color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
          PCA not applied (non-PCA algorithm or first generation)
        </div>
      </div>
    );
  }

  const evr = pcaInfo.explained_variance_ratio;
  const MAX_SHOW = 12;
  const cumulative = evr.reduce((acc, v, i) => {
    acc.push((acc[i - 1] || 0) + v);
    return acc;
  }, []);

  // Cap at MAX_SHOW bars; group the rest as "Others"
  let data;
  if (evr.length <= MAX_SHOW) {
    data = evr.map((v, i) => ({
      pc: `PC${i + 1}`,
      variance: +(v * 100).toFixed(2),
      cumulative: +(cumulative[i] * 100).toFixed(2),
    }));
  } else {
    data = evr.slice(0, MAX_SHOW).map((v, i) => ({
      pc: `PC${i + 1}`,
      variance: +(v * 100).toFixed(2),
      cumulative: +(cumulative[i] * 100).toFixed(2),
    }));
    const othersVar = evr.slice(MAX_SHOW).reduce((s, v) => s + v, 0);
    data.push({
      pc: `PC${MAX_SHOW + 1}+`,
      variance: +(othersVar * 100).toFixed(2),
      cumulative: +(cumulative[evr.length - 1] * 100).toFixed(2),
    });
  }

  const COLORS = ['#6366f1','#8b5cf6','#a78bfa','#7c3aed','#4f46e5','#3b82f6','#60a5fa','#2dd4bf','#34d399','#fbbf24','#f87171','#fb923c','#94a3b8'];

  return (
    <div className="card" style={{ height: 280 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <h3 style={{ margin: 0, fontSize: '0.875rem', fontWeight: 600 }}>PCA Explained Variance</h3>
        <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
          {pcaInfo.n_components} components · {(pcaInfo.total_variance_explained * 100).toFixed(1)}% total
          {evr.length > MAX_SHOW && ` (top ${MAX_SHOW} shown)`}
        </span>
      </div>
      <ResponsiveContainer width="100%" height={210}>
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
          <XAxis dataKey="pc" tick={{ fill: '#94a3b8', fontSize: evr.length > 10 ? 8 : 10 }} />
          <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} domain={[0, 100]}
            tickFormatter={v => `${v}%`} />
          <Tooltip formatter={(v, name) => [`${v}%`, name]} />
          <Legend wrapperStyle={{ fontSize: '0.8rem' }} />
          <Bar dataKey="variance" name="Explained Variance %" fill="#6366f1" fillOpacity={0.8} radius={[3, 3, 0, 0]}>
            {data.map((_, i) => (
              <Cell key={i} fill={COLORS[i % COLORS.length]} />
            ))}
          </Bar>
          <Bar dataKey="cumulative" name="Cumulative %" fill="none" stroke="#22c55e" strokeWidth={2} type="monotone" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function PCAVarianceHistory({ pcaData }) {
  if (!pcaData?.length) return null;

  const data = pcaData.map(d => ({
    gen: d.generation_number,
    pc1: d.pca_explained_variance?.[0] ? +(d.pca_explained_variance[0] * 100).toFixed(2) : null,
    pc2: d.pca_explained_variance?.[1] ? +(d.pca_explained_variance[1] * 100).toFixed(2) : null,
    total: d.pca_explained_variance
      ? +(d.pca_explained_variance.reduce((a, b) => a + b, 0) * 100).toFixed(2)
      : null,
  }));

  return (
    <div className="card" style={{ height: 280 }}>
      <h3 style={{ margin: '0 0 12px', fontSize: '0.875rem', fontWeight: 600 }}>
        PCA Variance Over Generations
      </h3>
      <ResponsiveContainer width="100%" height={210}>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
          <XAxis dataKey="gen" tick={{ fill: '#94a3b8', fontSize: 10 }}
            label={{ value: 'Generation', position: 'insideBottom', offset: -5, fill: '#94a3b8', fontSize: 10 }} />
          <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} domain={[0, 100]} tickFormatter={v => `${v}%`} />
          <Tooltip formatter={(v) => `${v}%`} />
          <Legend wrapperStyle={{ fontSize: '0.8rem' }} />
          <Line type="monotone" dataKey="pc1" name="PC1 variance" stroke="#6366f1" strokeWidth={2} dot={false} />
          <Line type="monotone" dataKey="pc2" name="PC2 variance" stroke="#22c55e" strokeWidth={2} dot={false} />
          <Line type="monotone" dataKey="total" name="Total explained" stroke="#f59e0b" strokeWidth={1.5} strokeDasharray="4 2" dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
