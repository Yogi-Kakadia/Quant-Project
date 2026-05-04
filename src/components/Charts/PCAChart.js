import React from 'react';
import PlotBase from 'react-plotly.js';
import PlotErrorBoundary from './PlotErrorBoundary';

// Subclass to suppress the known Plotly D3 cleanup crash on unmount
class Plot extends PlotBase {
  componentWillUnmount() {
    try { super.componentWillUnmount(); } catch (_) {}
  }
}

export function PCAChart({ data, height = 180 }) {
  if (!data || !data.explained_variance || data.explained_variance.length === 0) {
    return (
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        height: height, color: '#64748b', fontSize: 12, fontStyle: 'italic',
        flexDirection: 'column', gap: 6,
        background: 'var(--bg-deep)',
      }}>
        <span>No PCA data</span>
        <span style={{ fontSize: 10, color: '#475569' }}>PCA is computed every few generations</span>
      </div>
    );
  }

  const ev = data.explained_variance;
  const cumulative = ev.reduce((acc, v, i) => {
    acc.push((acc[i - 1] || 0) + v * 100);
    return acc;
  }, []);

  const labels = ev.map((_, i) => `PC${i + 1}`);

  const plotData = [
    {
      x: labels,
      y: ev.map(v => +(v * 100).toFixed(2)),
      type: 'bar',
      name: 'Individual',
      marker: { color: '#38bdf8', opacity: 0.8, line: { color: '#0ea5e9', width: 1 } },
    },
    {
      x: labels,
      y: cumulative.map(v => +v.toFixed(2)),
      type: 'scatter',
      mode: 'lines+markers',
      name: 'Cumulative',
      yaxis: 'y2',
      line: { color: '#f59e0b', width: 2.5 },
      marker: { color: '#f59e0b', size: 6 },
    },
  ];

  const axisBase = {
    gridcolor: '#e2e8f0',
    zerolinecolor: '#e2e8f0',
    tickfont: { color: '#64748b', size: 10 },
    titlefont: { color: '#0c4a6e', size: 10 },
  };

  const layout = {
    height: height,
    autosize: true,
    paper_bgcolor: 'transparent',
    plot_bgcolor: 'transparent',
    margin: { l: 44, r: 44, t: 10, b: 40 },
    showlegend: false,
    xaxis: { ...axisBase },
    yaxis: { ...axisBase, title: 'Variance %', range: [0, Math.max(...ev) * 120] },
    yaxis2: {
      ...axisBase,
      title: 'Cumulative %',
      overlaying: 'y',
      side: 'right',
      range: [0, 105],
    },
  };

  return (
    <PlotErrorBoundary>
      <Plot
        data={plotData}
        layout={layout}
        useResizeHandler
        style={{ width: '100%', height }}
        config={{ displayModeBar: false, responsive: true }}
      />
    </PlotErrorBoundary>
  );
}

export default PCAChart;

export function PCAProjectionPlot({ data, height = 180 }) {
  if (!data || !data.projected_population || data.projected_population.length === 0) {
    return (
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        height: height, color: '#64748b', fontSize: 11, fontStyle: 'italic',
        background: 'var(--bg-deep)',
      }}>
        Population projection pending…
      </div>
    );
  }

  const points = data.projected_population;

  const traces = [
    {
      x: points.map(p => p.coords[0]),
      y: points.map(p => p.coords[1]),
      type: 'scatter',
      mode: 'markers',
      marker: {
        size: 5,
        color: points.map(p => p.feasible ? '#22c55e' : '#ef4444'),
        opacity: 0.75,
        line: { color: 'white', width: 0.5 },
      },
      name: 'Population',
      hoverinfo: 'none',
    }
  ];

  const axisBase = {
    gridcolor: '#e2e8f0',
    zerolinecolor: '#e2e8f0',
    showticklabels: false,
    titlefont: { color: '#64748b', size: 9 },
  };

  const layout = {
    height: height,
    autosize: true,
    paper_bgcolor: 'transparent',
    plot_bgcolor: 'transparent',
    margin: { l: 24, r: 10, t: 10, b: 24 },
    showlegend: false,
    xaxis: { ...axisBase, title: 'PC1' },
    yaxis: { ...axisBase, title: 'PC2' },
  };

  return (
    <PlotErrorBoundary>
      <Plot
        data={traces}
        layout={layout}
        useResizeHandler
        style={{ width: '100%', height }}
        config={{ displayModeBar: false, responsive: true }}
      />
    </PlotErrorBoundary>
  );
}

export function PCAExplainedVariance({ pcaInfo, height = 180 }) {
  const [view, setView] = React.useState('scree'); // 'scree' or 'projection'

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: height + 33, background: 'var(--bg-deep)' }}>
      <div style={{
        padding: '7px 12px',
        borderBottom: '1px solid var(--border-sub)',
        fontSize: 10, fontWeight: 700, color: '#94a3b8',
        textTransform: 'uppercase', letterSpacing: '0.08em',
        flexShrink: 0,
        background: 'var(--bg)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
      }}>
        <span>Population PCA {view === 'scree' ? 'Scree' : 'Projection'}</span>
        <div style={{ display: 'flex', gap: 4 }}>
          <button 
            onClick={() => setView('scree')}
            style={{ 
              background: view === 'scree' ? 'var(--accent)' : 'var(--bg-hover)',
              border: 'none', borderRadius: 4, padding: '1px 5px', fontSize: 9, color: 'white', cursor: 'pointer'
            }}
          >VAR</button>
          <button 
            onClick={() => setView('projection')}
            style={{ 
              background: view === 'projection' ? 'var(--accent)' : 'var(--bg-hover)',
              border: 'none', borderRadius: 4, padding: '1px 5px', fontSize: 9, color: 'white', cursor: 'pointer'
            }}
          >PROJ</button>
        </div>
      </div>
      <div style={{ flex: 1, minHeight: 0 }}>
        {view === 'scree' ? (
          <PCAChart
            data={{ explained_variance: pcaInfo?.explained_variance_ratio }}
            height={height}
          />
        ) : (
          <PCAProjectionPlot
            data={{ projected_population: pcaInfo?.projected_population }}
            height={height}
          />
        )}
      </div>
    </div>
  );
}
