import {
  ScatterChart, Scatter, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend,
} from 'recharts';

const COLORS = ['#6366f1', '#22c55e', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];

const CustomTooltip = ({ active, payload }) => {
  if (!active || !payload?.length) return null;
  const d = payload[0]?.payload;
  return (
    <div style={{
      background: 'var(--bg-secondary)',
      border: '1px solid var(--border)',
      borderRadius: 8,
      padding: '8px 12px',
      fontSize: '0.8rem',
    }}>
      <div style={{ color: 'var(--text-secondary)', marginBottom: 4 }}>Solution</div>
      <div>f₁ = <strong>{d?.f1?.toFixed(5)}</strong></div>
      <div>f₂ = <strong>{d?.f2?.toFixed(5)}</strong></div>
      {d?.f3 != null && <div>f₃ = <strong>{d.f3?.toFixed(5)}</strong></div>}
    </div>
  );
};

export function ParetoFrontChart({ datasets, title = 'Pareto Front', trueFront = null }) {
  return (
    <div className="card" style={{ height: 380 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h3 style={{ margin: 0, fontSize: '0.9rem', fontWeight: 600 }}>{title}</h3>
        <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
          {datasets.reduce((a, d) => a + (d.data?.length || 0), 0)} solutions
        </span>
      </div>
      <ResponsiveContainer width="100%" height={300}>
        <ScatterChart>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
          <XAxis
            dataKey="f1"
            type="number"
            name="f₁"
            label={{ value: 'f₁', position: 'insideBottom', offset: -5, fill: '#94a3b8', fontSize: 12 }}
            tick={{ fill: '#94a3b8', fontSize: 11 }}
          />
          <YAxis
            dataKey="f2"
            type="number"
            name="f₂"
            label={{ value: 'f₂', angle: -90, position: 'insideLeft', fill: '#94a3b8', fontSize: 12 }}
            tick={{ fill: '#94a3b8', fontSize: 11 }}
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend wrapperStyle={{ fontSize: '0.8rem' }} />

          {trueFront && (
            <Scatter
              name="True PF"
              data={trueFront.map(p => ({ f1: p[0], f2: p[1] }))}
              fill="none"
              stroke="#64748b"
              strokeWidth={1.5}
              line={{ stroke: '#64748b', strokeDasharray: '4 2' }}
              shape={<></>}
            />
          )}

          {datasets.map((ds, i) => (
            <Scatter
              key={ds.name}
              name={ds.name}
              data={(ds.data || []).map(p => ({
                f1: p.f?.[0] ?? p[0],
                f2: p.f?.[1] ?? p[1],
                f3: p.f?.[2],
              }))}
              fill={COLORS[i % COLORS.length]}
              fillOpacity={0.8}
              r={4}
            />
          ))}
        </ScatterChart>
      </ResponsiveContainer>
    </div>
  );
}

export function LiveParetoChart({ paretoFront, algorithm, generation, trueFront }) {
  const data = (paretoFront || []).map(p => ({
    f1: p.f?.[0] ?? p[0],
    f2: p.f?.[1] ?? p[1],
  }));

  return (
    <div className="card" style={{ height: 380 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h3 style={{ margin: 0, fontSize: '0.9rem', fontWeight: 600 }}>
          Live Pareto Front — {algorithm}
        </h3>
        <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
          Gen {generation} · {data.length} solutions
        </span>
      </div>
      <ResponsiveContainer width="100%" height={300}>
        <ScatterChart>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
          <XAxis dataKey="f1" type="number" name="f₁"
            label={{ value: 'f₁', position: 'insideBottom', offset: -5, fill: '#94a3b8', fontSize: 12 }}
            tick={{ fill: '#94a3b8', fontSize: 11 }} />
          <YAxis dataKey="f2" type="number" name="f₂"
            label={{ value: 'f₂', angle: -90, position: 'insideLeft', fill: '#94a3b8', fontSize: 12 }}
            tick={{ fill: '#94a3b8', fontSize: 11 }} />
          <Tooltip content={<CustomTooltip />} />
          <Legend wrapperStyle={{ fontSize: '0.8rem' }} />
          {trueFront && (
            <Scatter
              name="True PF"
              data={trueFront.slice(0, 200).map(p => ({ f1: p[0], f2: p[1] }))}
              fill="none"
              stroke="#475569"
              strokeWidth={1}
              line
              shape={<></>}
            />
          )}
          <Scatter name={algorithm} data={data} fill="#6366f1" fillOpacity={0.85} r={4} />
        </ScatterChart>
      </ResponsiveContainer>
    </div>
  );
}
