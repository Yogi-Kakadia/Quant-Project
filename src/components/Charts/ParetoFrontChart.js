import React from 'react';
import Plot from 'react-plotly.js';

export function ParetoFrontChart({ data, objectives }) {
  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-full text-slate-400 italic font-medium">
        Simulation active: Evolving Pareto front...
      </div>
    );
  }

  const nObjs = data[0].length;
  const is3D = nObjs === 3;

  const trace = {
    x: data.map(p => p[0]),
    y: data.map(p => p[1]),
    mode: 'markers',
    type: is3D ? 'scatter3d' : 'scatter',
    marker: {
      size: is3D ? 6 : 10,
      color: is3D ? data.map(p => p[2]) : '#4f46e5',
      colorscale: 'Viridis',
      opacity: 0.85,
      line: { color: 'white', width: 1 }
    },
    text: data.map((p, i) => `Solution ${i+1}<br>${objectives.map((obj, j) => `${obj}: ${p[j].toFixed(5)}`).join('<br>')}`),
    hoverinfo: 'text'
  };

  if (is3D) {
    trace.z = data.map(p => p[2]);
  }

  const layout = {
    autosize: true,
    paper_bgcolor: 'transparent',
    plot_bgcolor: 'transparent',
    margin: { l: 0, r: 0, t: 0, b: 0 },
    xaxis: { 
      title: objectives[0], 
      titlefont: { color: '#94a3b8', size: 10, weight: 'bold' }, 
      tickfont: { color: '#64748b', size: 10 }, 
      gridcolor: '#f1f5f9' 
    },
    yaxis: { 
      title: objectives[1], 
      titlefont: { color: '#94a3b8', size: 10, weight: 'bold' }, 
      tickfont: { color: '#64748b', size: 10 }, 
      gridcolor: '#f1f5f9' 
    },
    scene: is3D ? {
      xaxis: { title: objectives[0], backgroundcolor: '#f8fafc', gridcolor: '#e2e8f0', tickfont: { color: '#64748b' } },
      yaxis: { title: objectives[1], backgroundcolor: '#f8fafc', gridcolor: '#e2e8f0', tickfont: { color: '#64748b' } },
      zaxis: { title: objectives[2], backgroundcolor: '#f8fafc', gridcolor: '#e2e8f0', tickfont: { color: '#64748b' } },
    } : undefined
  };

  return (
    <div className="w-full h-full">
      <Plot
        data={[trace]}
        layout={layout}
        useResizeHandler={true}
        style={{ width: '100%', height: '100%' }}
        config={{ displayModeBar: true, responsive: true }}
      />
    </div>
  );
}

export default ParetoFrontChart;

export function LiveParetoChart({ paretoFront, algorithm, generation }) {
  const data = (paretoFront || []).map(p => p.f).filter(Boolean);
  const objectives = data.length > 0 ? data[0].map((_, i) => `f${i + 1}`) : ['f1', 'f2'];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{ padding: '8px 12px', borderBottom: '1px solid var(--border-sub)', fontSize: 10, fontWeight: 700, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
        Pareto Front · {algorithm} · Gen {generation}
      </div>
      <div style={{ flex: 1 }}>
        <ParetoFrontChart data={data} objectives={objectives} />
      </div>
    </div>
  );
}
