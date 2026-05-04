import React from 'react';
import {
  ComposedChart, Scatter, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend,
} from 'recharts';

function fmt(v) {
  if (v == null) return '';
  return typeof v === 'number' ? v.toFixed(4) : v;
}

function CustomTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const d = payload[0]?.payload;
  return (
    <div style={{
      background: 'var(--bg)',
      border: '1px solid var(--border)',
      borderRadius: 6,
      padding: '6px 10px',
      fontSize: 11,
      lineHeight: 1.6,
    }}>
      <div style={{ color: '#94a3b8', fontWeight: 700, marginBottom: 2 }}>{d?.name ?? 'Solution'}</div>
      <div>f₁: <b>{fmt(d?.x)}</b></div>
      <div>f₂: <b>{fmt(d?.y)}</b></div>
    </div>
  );
}

function toPoints(values) {
  return (values || [])
    .map((p, i) => {
      const arr = Array.isArray(p) ? p : p?.f;
      if (!arr || arr.length < 2) return null;
      const x = Number(arr[0]);
      const y = Number(arr[1]);
      if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
      return { x, y, name: `Sol ${i + 1}` };
    })
    .filter(Boolean);
}

function sortFront(points) {
  return [...points].sort((a, b) => (a.x - b.x) || (a.y - b.y));
}

export function ParetoFrontChart({ data, objectives, isCompleted, height = 200, trueFront = null }) {
  if (!data || data.length === 0) {
    return (
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        height, color: '#64748b', fontSize: 12, fontStyle: 'italic',
        background: 'var(--bg-deep)',
      }}>
        {isCompleted ? 'No Pareto front data.' : 'Waiting for first generation…'}
      </div>
    );
  }

  const algoPoints = toPoints(data);
  const algoLine = sortFront(algoPoints);
  const truePoints = sortFront(toPoints(trueFront));

  const obj0 = objectives?.[0] ?? 'f₁';
  const obj1 = objectives?.[1] ?? 'f₂';

  return (
    <ResponsiveContainer width="100%" height={height}>
      <ComposedChart margin={{ top: 10, right: 14, bottom: 32, left: 12 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
        <XAxis
          type="number"
          dataKey="x"
          name={obj0}
          label={{ value: obj0, position: 'insideBottom', offset: -18, fontSize: 10, fill: '#64748b' }}
          tick={{ fontSize: 10, fill: '#64748b' }}
          tickFormatter={v => v.toFixed(2)}
          domain={['auto', 'auto']}
        />
        <YAxis
          type="number"
          dataKey="y"
          name={obj1}
          label={{ value: obj1, angle: -90, position: 'insideLeft', dx: 14, fontSize: 10, fill: '#64748b' }}
          tick={{ fontSize: 10, fill: '#64748b' }}
          tickFormatter={v => v.toFixed(2)}
          domain={['auto', 'auto']}
          width={46}
        />
        <Tooltip content={<CustomTooltip />} cursor={{ strokeDasharray: '3 3' }} />
        {truePoints.length > 0 && (
          <Line
            name="True PF"
            data={truePoints}
            type="monotone"
            dataKey="y"
            stroke="#bae6fd"
            strokeWidth={7}
            dot={false}
            activeDot={false}
            isAnimationActive={false}
          />
        )}
        {algoLine.length > 1 && (
          <Line
            name="Pareto Front Curve"
            data={algoLine}
            type="linear"
            dataKey="y"
            stroke="#0ea5e9"
            strokeWidth={2}
            dot={false}
            activeDot={false}
            connectNulls
            isAnimationActive={false}
            legendType="none"
          />
        )}
        <Scatter
          name="Pareto Front"
          data={algoPoints}
          fill="#0ea5e9"
          opacity={0.9}
          r={4}
          isAnimationActive={false}
        />
        {truePoints.length > 0 && (
          <Legend
            wrapperStyle={{ fontSize: 10, paddingTop: 4 }}
            iconSize={8}
          />
        )}
      </ComposedChart>
    </ResponsiveContainer>
  );
}

export default ParetoFrontChart;

export function LiveParetoChart({ paretoFront, algorithm, generation, isCompleted, height = 200, trueFront = null }) {
  const raw = paretoFront || [];
  const data = raw.map(p => {
    if (Array.isArray(p)) return p;
    if (p && typeof p === 'object' && p.f) return p.f;
    return null;
  }).filter(Boolean);

  const objectives = data.length > 0 ? data[0].map((_, i) => `f${i + 1}`) : ['f₁', 'f₂'];
  const genLabel = isCompleted ? 'Final' : generation > 0 ? `Gen ${generation}` : '—';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: height + 33, background: 'var(--bg-deep)' }}>
      <div style={{
        padding: '7px 12px',
        borderBottom: '1px solid var(--border-sub)',
        fontSize: 10, fontWeight: 700, color: '#94a3b8',
        textTransform: 'uppercase', letterSpacing: '0.08em',
        flexShrink: 0,
        background: 'var(--bg)',
      }}>
        Pareto Front · {algorithm} · {genLabel}
        {data.length > 0 && (
          <span style={{ marginLeft: 8, color: '#818cf8', fontWeight: 700 }}>
            {data.length} pts
          </span>
        )}
      </div>
      <div style={{ flex: 1, minHeight: 0 }}>
        <ParetoFrontChart
          data={data}
          objectives={objectives}
          isCompleted={isCompleted}
          height={height}
          trueFront={trueFront}
        />
      </div>
    </div>
  );
}
