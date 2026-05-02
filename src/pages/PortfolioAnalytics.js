import {
  PresentationChartLineIcon,
  ChartBarIcon,
  ArrowTrendingDownIcon,
  CalendarDaysIcon,
  ChartPieIcon,
} from '@heroicons/react/24/outline';
import PageHeader from '../components/Common/PageHeader';

const PLACEHOLDER_METRICS = [
  { label: 'Annualized Return', value: '14.2%',  sub: '+1.2% vs benchmark', positive: true },
  { label: 'Annualized Vol',    value: '12.5%',  sub: '−0.5% vs benchmark', positive: true },
  { label: 'Sharpe Ratio',      value: '1.14',   sub: 'Annualized', positive: null },
  { label: 'Max Drawdown',      value: '−18.4%', sub: 'Oct 2022', positive: false },
];

export default function PortfolioAnalytics() {
  return (
    <div>
      <PageHeader
        title="Portfolio Analytics"
        subtitle="Backtest performance, risk decomposition, and factor attribution"
        actions={
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <select className="input" style={{ width: 220 }}>
              <option value="">Select a run...</option>
              <option>Run #102 — S&P 500 Max Sharpe</option>
              <option>Run #101 — Tech Min CVaR</option>
            </select>
            <button className="btn btn-primary">Run Backtest</button>
          </div>
        }
      />

      {/* Metrics */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 20 }}>
        {PLACEHOLDER_METRICS.map(m => (
          <div key={m.label} className="metric-card">
            <div className="metric-label">{m.label}</div>
            <div className="metric-value" style={m.positive === false ? { color: 'var(--red)' } : m.positive ? { color: 'var(--green)' } : {}}>
              {m.value}
            </div>
            <div style={{ fontSize: 10, color: 'var(--text-3)', marginTop: 4 }}>{m.sub}</div>
          </div>
        ))}
      </div>

      {/* Charts grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 14, marginBottom: 14 }}>
        <ChartShell icon={PresentationChartLineIcon} title="Equity Curve (NAV)" height={320} />
        <ChartShell icon={ChartPieIcon} title="Risk Decomposition" height={320} />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 14, marginBottom: 14 }}>
        <ChartShell icon={ArrowTrendingDownIcon} title="Drawdown" height={220} />
        <ChartShell icon={ChartBarIcon} title="Factor Attribution" height={220} />
      </div>

      <ChartShell icon={CalendarDaysIcon} title="Monthly Returns Heatmap" height={240} />
    </div>
  );
}

function ChartShell({ icon: Icon, title, height }) {
  return (
    <div className="card" style={{ padding: 16 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
        <Icon style={{ width: 16, height: 16, color: 'var(--accent)', flexShrink: 0 }} />
        <span className="section-title" style={{ marginBottom: 0 }}>{title}</span>
      </div>
      <div style={{
        height,
        border: '1.5px dashed var(--border)',
        borderRadius: 8,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'var(--text-3)',
        fontSize: 12,
      }}>
        Chart coming soon
      </div>
    </div>
  );
}
