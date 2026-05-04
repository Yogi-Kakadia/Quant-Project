import React from 'react';
import PlotBase from 'react-plotly.js';

class Plot extends PlotBase {
  componentWillUnmount() {
    try { super.componentWillUnmount(); } catch (_) {}
  }
}

export function PerformanceProfileChart({ data }) {
  if (!data || !data.tau_values) return null;

  const traces = data.algorithms.map(alg => ({
    x: data.tau_values,
    y: data.rho_values[alg],
    mode: 'lines',
    name: alg,
    line: { shape: 'hv', width: 2.5 }
  }));

  const layout = {
    autosize: true,
    paper_bgcolor: 'transparent',
    plot_bgcolor: 'transparent',
    margin: { l: 50, r: 20, t: 20, b: 50 },
    xaxis: { 
      title: 'Performance Ratio (τ)', 
      titlefont: { color: '#94a3b8' },
      tickfont: { color: '#64748b' },
      gridcolor: '#334155'
    },
    yaxis: { 
      title: 'Cumulative Prob (ρ)', 
      range: [0, 1.05],
      titlefont: { color: '#94a3b8' },
      tickfont: { color: '#64748b' },
      gridcolor: '#334155'
    },
    legend: { font: { color: '#94a3b8' } }
  };

  return (
    <Plot
      data={traces}
      layout={layout}
      useResizeHandler={true}
      style={{ width: '100%', height: '100%' }}
      config={{ displayModeBar: false }}
    />
  );
}
