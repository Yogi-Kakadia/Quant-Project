import React from 'react';
import Plot from 'react-plotly.js';

export function PCAChart({ data }) {
  if (!data || !data.explained_variance) {
    return (
      <div className="flex items-center justify-center h-full text-slate-400 italic font-medium">
        No PCA data available for this analysis.
      </div>
    );
  }

  const screePlotData = [
    {
      x: data.explained_variance.map((_, i) => `PC${i + 1}`),
      y: data.explained_variance.map(v => v * 100),
      type: 'bar',
      name: 'Individual',
      marker: { 
        color: '#4f46e5',
        opacity: 0.8,
        line: { color: '#4338ca', width: 1 }
      },
    },
    {
      x: data.explained_variance.map((_, i) => `PC${i + 1}`),
      y: data.explained_variance.reduce((acc, v, i) => {
        const prev = acc.length > 0 ? acc[acc.length - 1] : 0;
        acc.push(prev + v * 100);
        return acc;
      }, []),
      type: 'scatter',
      mode: 'lines+markers',
      name: 'Cumulative',
      line: { color: '#f59e0b', width: 3 },
      marker: { color: '#f59e0b', size: 8 },
    }
  ];

  const layout = {
    autosize: true,
    paper_bgcolor: 'transparent',
    plot_bgcolor: 'transparent',
    margin: { l: 50, r: 20, t: 20, b: 50 },
    showlegend: true,
    legend: { x: 1, xanchor: 'right', y: 1, font: { color: '#64748b', size: 10 } },
    xaxis: { 
      tickfont: { color: '#64748b', weight: 'bold' },
      gridcolor: '#f1f5f9'
    },
    yaxis: { 
      title: 'Explained Variance (%)',
      titlefont: { color: '#94a3b8', size: 10, weight: 'bold' },
      tickfont: { color: '#64748b', weight: 'bold' },
      gridcolor: '#f1f5f9',
      range: [0, 105]
    },
  };

  return (
    <div className="w-full h-full">
      <Plot
        data={screePlotData}
        layout={layout}
        useResizeHandler={true}
        style={{ width: '100%', height: '100%' }}
        config={{ displayModeBar: false }}
      />
    </div>
  );
}

export default PCAChart;

export function PCAExplainedVariance({ pcaInfo }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{ padding: '8px 12px', borderBottom: '1px solid var(--border-sub)', fontSize: 10, fontWeight: 700, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
        Population PCA Geometry
      </div>
      <div style={{ flex: 1 }}>
        <PCAChart data={{ explained_variance: pcaInfo?.explained_variance_ratio }} />
      </div>
    </div>
  );
}
