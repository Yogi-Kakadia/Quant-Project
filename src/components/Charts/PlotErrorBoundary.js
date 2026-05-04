import { Component } from 'react';

export default class PlotErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { crashed: false };
  }

  static getDerivedStateFromError() {
    return { crashed: true };
  }

  componentDidCatch(err) {
    // Suppress known Plotly d3 cleanup crash on unmount
    if (err?.message?.includes('selectAll') || err?.message?.includes('purge')) return;
    console.warn('PlotErrorBoundary caught:', err);
  }

  render() {
    if (this.state.crashed) {
      return (
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          height: '100%', minHeight: 80, color: '#64748b',
          fontSize: 11, fontStyle: 'italic', background: 'var(--bg-deep)',
        }}>
          Chart render error
        </div>
      );
    }
    return this.props.children;
  }
}
