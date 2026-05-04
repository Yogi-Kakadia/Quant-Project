import React from 'react';
import PlotBase from 'react-plotly.js';

class Plot extends PlotBase {
  componentWillUnmount() {
    try { super.componentWillUnmount(); } catch (_) {}
  }
}

export function CorrelationHeatmapPlot({ data, tickers }) {
  if (!data || !tickers) return null;

  const trace = {
    z: data,
    x: tickers,
    y: tickers,
    type: 'heatmap',
    colorscale: 'RdBu',
    zmin: -1,
    zmax: 1,
    hoverongaps: false,
    text: data.map(row => row.map(v => `Corr: ${v.toFixed(3)}`)),
    hoverinfo: 'x+y+text'
  };

  const layout = {
    autosize: true,
    paper_bgcolor: 'transparent',
    plot_bgcolor: 'transparent',
    margin: { l: 80, r: 20, t: 20, b: 80 },
    xaxis: { tickfont: { color: '#94a3b8', size: 10 }, gridcolor: '#334155' },
    yaxis: { tickfont: { color: '#94a3b8', size: 10 }, gridcolor: '#334155' },
  };

  return (
    <Plot
      data={[trace]}
      layout={layout}
      useResizeHandler={true}
      style={{ width: '100%', height: '100%' }}
      config={{ displayModeBar: false }}
    />
  );
}
