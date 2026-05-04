import { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  MagnifyingGlassIcon,
  TableCellsIcon,
  ArrowTrendingUpIcon,
  ChartPieIcon,
} from '@heroicons/react/20/solid';
import { fetchAssets, fetchUniverses, fetchUniverseDetail, processUniverseAnalytics } from '../store/marketSlice';
import { CorrelationHeatmapPlot } from '../components/Charts/CorrelationHeatmap';
import { PCAChart } from '../components/Charts/PCAChart';
import PageHeader from '../components/Common/PageHeader';

const TABS = [
  { id: 'browser',     label: 'Assets',    icon: MagnifyingGlassIcon },
  { id: 'correlation', label: 'Risk Matrix',icon: TableCellsIcon },
  { id: 'pca',         label: 'PCA Factors',icon: ArrowTrendingUpIcon },
  { id: 'sectors',     label: 'Sectors',   icon: ChartPieIcon },
];

export default function MarketData() {
  const [activeTab, setActiveTab] = useState('browser');
  const [search, setSearch] = useState('');
  const dispatch = useDispatch();
  const { assets, universes, currentUniverse, loading } = useSelector(s => s.market);

  useEffect(() => {
    dispatch(fetchAssets());
    dispatch(fetchUniverses());
  }, [dispatch]);

  return (
    <div>
      <PageHeader
        title="Market Intelligence"
        subtitle="Financial data, correlation structure, and latent factor analysis"
      />

      <div className="tab-nav">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            className={`tab-btn${activeTab === id ? ' active' : ''}`}
            onClick={() => setActiveTab(id)}
          >
            <Icon style={{ width: 14, height: 14 }} />
            {label}
          </button>
        ))}
      </div>

      <div className="fade-in">
        {activeTab === 'browser'     && <AssetBrowser assets={assets} loading={loading} search={search} setSearch={setSearch} />}
        {activeTab === 'correlation' && <RiskMatrix    universes={universes} currentUniverse={currentUniverse} />}
        {activeTab === 'pca'         && <FactorView    currentUniverse={currentUniverse} />}
        {activeTab === 'sectors'     && <SectorView    assets={assets} />}
      </div>
    </div>
  );
}

function AssetBrowser({ assets, loading, search, setSearch }) {
  const [selectedId, setSelectedId] = useState(null);
  const filtered = assets.filter(a =>
    !search || a.ticker?.toLowerCase().includes(search.toLowerCase()) || a.name?.toLowerCase().includes(search.toLowerCase())
  );
  const selected = assets.find(a => a.id === selectedId) || filtered[0] || null;

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.35fr) minmax(320px, 0.65fr)', gap: 14, alignItems: 'start' }}>
      <div className="card">
        <div style={{ padding: '12px 14px', borderBottom: '1px solid var(--border-sub)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span className="section-title" style={{ marginBottom: 0 }}>Security Universe</span>
          <div style={{ position: 'relative' }}>
            <input
              className="input"
              style={{ width: 220, paddingLeft: 30 }}
              placeholder="Search ticker or name..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
            <MagnifyingGlassIcon style={{ width: 13, height: 13, position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-3)', pointerEvents: 'none' }} />
          </div>
        </div>

        {loading ? (
          <div style={{ padding: '48px 0', display: 'flex', justifyContent: 'center' }}>
            <div className="spinner" />
          </div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Ticker</th>
                <th>Company</th>
                <th>Sector</th>
                <th style={{ textAlign: 'right' }}>Price</th>
                <th style={{ textAlign: 'right' }}>1D</th>
                <th style={{ textAlign: 'right' }}>20D</th>
                <th style={{ textAlign: 'right' }}>Vol</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', color: 'var(--text-3)', padding: '32px 0' }}>
                    {search ? 'No results for that query.' : 'No assets loaded.'}
                  </td>
                </tr>
              ) : filtered.map(asset => (
                <tr
                  key={asset.id}
                  onClick={() => setSelectedId(asset.id)}
                  style={{ cursor: 'pointer', background: selected?.id === asset.id ? 'var(--accent-bg)' : undefined }}
                >
                  <td style={{ fontWeight: 700, color: 'var(--accent)', fontFamily: 'monospace' }}>{asset.ticker}</td>
                  <td style={{ fontWeight: 500 }}>{asset.name}</td>
                  <td style={{ color: 'var(--text-3)' }}>{asset.sector || '—'}</td>
                  <td style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{money(asset.latest_price)}</td>
                  <td style={{ textAlign: 'right' }}><ReturnBadge value={asset.return_1d} /></td>
                  <td style={{ textAlign: 'right' }}><ReturnBadge value={asset.return_20d} /></td>
                  <td style={{ textAlign: 'right', color: 'var(--text-2)', fontVariantNumeric: 'tabular-nums' }}>{pct(asset.volatility_20d)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <AssetDetail asset={selected} />
    </div>
  );
}

function AssetDetail({ asset }) {
  if (!asset) {
    return (
      <div className="card card-body">
        <div className="empty-state" style={{ height: 220 }}>
          <MagnifyingGlassIcon className="empty-state-icon" style={{ width: 28, height: 28 }} />
          <div className="empty-state-title">No asset selected</div>
        </div>
      </div>
    );
  }

  return (
    <div className="card card-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div>
        <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--text)' }}>{asset.ticker}</div>
        <div style={{ fontSize: 12, color: 'var(--text-2)', lineHeight: 1.5 }}>{asset.name}</div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        <MiniMetric label="Price" value={money(asset.latest_price)} />
        <MiniMetric label="Latest" value={asset.latest_date || '—'} />
        <MiniMetric label="1D Return" value={<ReturnBadge value={asset.return_1d} />} />
        <MiniMetric label="20D Vol" value={pct(asset.volatility_20d)} />
      </div>
      <MiniPriceChart points={asset.price_points || []} />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: 11, color: 'var(--text-2)' }}>
        <div><span className="section-label">Sector</span>{asset.sector || '—'}</div>
        <div><span className="section-label">Exchange</span>{asset.exchange || '—'}</div>
        <div><span className="section-label">Currency</span>{asset.currency || '—'}</div>
        <div><span className="section-label">History</span>{asset.history_count ?? 0} rows</div>
      </div>
    </div>
  );
}

function MiniMetric({ label, value }) {
  return (
    <div style={{ border: '1px solid var(--border-sub)', borderRadius: 6, padding: '8px 10px', background: 'var(--bg)' }}>
      <div className="section-label" style={{ marginBottom: 3 }}>{label}</div>
      <div style={{ fontSize: 13, fontWeight: 800, color: 'var(--text)', minHeight: 18 }}>{value}</div>
    </div>
  );
}

function MiniPriceChart({ points }) {
  const values = points.map(p => p.close).filter(v => Number.isFinite(v));
  if (values.length < 2) {
    return <div style={{ height: 120, border: '1px solid var(--border-sub)', borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-3)', fontSize: 11 }}>No price series</div>;
  }
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const path = values.map((v, i) => {
    const x = (i / (values.length - 1)) * 300;
    const y = 95 - ((v - min) / span) * 80;
    return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(' ');

  return (
    <svg viewBox="0 0 300 110" style={{ width: '100%', height: 130, border: '1px solid var(--border-sub)', borderRadius: 6, background: 'var(--bg)' }}>
      <path d={path} fill="none" stroke="var(--accent)" strokeWidth="2.5" />
      <text x="8" y="18" fill="#64748b" fontSize="10">90D close</text>
      <text x="8" y="102" fill="#64748b" fontSize="10">{money(min)}</text>
      <text x="245" y="18" fill="#64748b" fontSize="10">{money(max)}</text>
    </svg>
  );
}

function ReturnBadge({ value }) {
  if (value == null) return <span style={{ color: 'var(--text-3)' }}>—</span>;
  const positive = value >= 0;
  return (
    <span style={{ color: positive ? 'var(--success)' : 'var(--error)', fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>
      {positive ? '+' : ''}{(value * 100).toFixed(2)}%
    </span>
  );
}

function money(value) {
  return value == null ? '—' : `$${Number(value).toFixed(2)}`;
}

function pct(value) {
  return value == null ? '—' : `${(Number(value) * 100).toFixed(1)}%`;
}

function RiskMatrix({ universes, currentUniverse }) {
  const dispatch = useDispatch();
  const matrix = currentUniverse?.latest_covariance?.matrix_data;
  const correlationData = matrix?.correlation_values || matrix?.values || null;
  const [selectedUniverseId, setSelectedUniverseId] = useState(currentUniverse?.id || '');

  useEffect(() => {
    if (currentUniverse?.id) setSelectedUniverseId(currentUniverse.id);
  }, [currentUniverse?.id]);

  const selectUniverse = id => {
    setSelectedUniverseId(id);
    if (id) dispatch(fetchUniverseDetail(id));
  };

  return (
    <div>
      <div className="card card-body" style={{ marginBottom: 12, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <div>
          <div className="section-title" style={{ marginBottom: 3 }}>Risk Matrix</div>
          <div style={{ fontSize: 11, color: 'var(--text-3)' }}>Return correlations and PCA-ready covariance analytics.</div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <select className="input" style={{ width: 260 }} value={selectedUniverseId} onChange={e => selectUniverse(e.target.value)}>
            <option value="">Select Universe...</option>
            {universes.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
          </select>
          <button className="btn btn-secondary" disabled={!selectedUniverseId} onClick={() => dispatch(processUniverseAnalytics(selectedUniverseId))}>
            Compute
          </button>
        </div>
      </div>

      {!correlationData ? (
        <div className="card">
          <div className="empty-state" style={{ height: 230 }}>
            <TableCellsIcon className="empty-state-icon" style={{ width: 28, height: 28 }} />
            <div className="empty-state-title">No correlation data</div>
            <div className="empty-state-desc" style={{ marginBottom: 16 }}>
              {selectedUniverseId ? 'Click Compute to estimate covariance and correlations.' : 'Select a universe first.'}
            </div>
          </div>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 240px', gap: 14, alignItems: 'start' }}>
          <div className="card card-body">
            <div className="section-title">{currentUniverse.name} — Correlation Matrix</div>
            <div style={{ height: 460 }}>
              <CorrelationHeatmapPlot data={correlationData} tickers={matrix.tickers} />
            </div>
          </div>
          <div className="card card-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <MiniMetric label="Assets" value={matrix.tickers?.length ?? 0} />
            <MiniMetric label="Method" value={currentUniverse.latest_covariance?.method || '—'} />
            <MiniMetric label="Condition" value={Number(currentUniverse.latest_covariance?.condition_number || 0).toFixed(2)} />
            <MiniMetric label="Estimated" value={currentUniverse.latest_covariance?.estimation_date || '—'} />
          </div>
        </div>
      )}
    </div>
  );
}

function FactorView({ currentUniverse }) {
  const pca = currentUniverse?.latest_covariance?.pca_components;

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 200px', gap: 14, alignItems: 'start' }}>
      <div className="card card-body">
        <div className="section-title">PCA Variance Decomposition</div>
        {pca ? (
          <div style={{ height: 340 }}>
            <PCAChart data={pca} />
          </div>
        ) : (
          <div className="empty-state" style={{ height: 280 }}>
            <ArrowTrendingUpIcon className="empty-state-icon" style={{ width: 28, height: 28 }} />
            <div className="empty-state-title">No PCA data</div>
            <div className="empty-state-desc">Select a universe with computed covariance first.</div>
          </div>
        )}
      </div>

      <div className="card card-body">
        <div className="section-label">Principal Components</div>
        {pca?.explained_variance ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {pca.explained_variance.slice(0, 8).map((ev, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid var(--border-sub)' }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-2)' }}>PC{i + 1}</span>
                <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--accent)' }}>{(ev * 100).toFixed(1)}%</span>
              </div>
            ))}
          </div>
        ) : (
          <div style={{ fontSize: 11, color: 'var(--text-3)', textAlign: 'center', padding: '20px 0' }}>—</div>
        )}
      </div>
    </div>
  );
}

function SectorView({ assets }) {
  const sectors = {};
  assets.forEach(a => {
    const s = a.sector || 'Unknown';
    sectors[s] = (sectors[s] || 0) + 1;
  });
  const total = assets.length;

  return (
    <div className="card card-body">
      <div className="section-title">Sector Distribution</div>
      {total === 0 ? (
        <div className="empty-state" style={{ height: 200 }}>
          <ChartPieIcon className="empty-state-icon" style={{ width: 28, height: 28 }} />
          <div className="empty-state-title">No assets loaded</div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxWidth: 500 }}>
          {Object.entries(sectors).sort((a, b) => b[1] - a[1]).map(([sector, count]) => (
            <div key={sector}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
                <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-2)' }}>{sector}</span>
                <span style={{ fontSize: 11, color: 'var(--text-3)' }}>{count} ({((count / total) * 100).toFixed(1)}%)</span>
              </div>
              <div className="progress-bar">
                <div className="progress-fill" style={{ width: `${(count / total) * 100}%` }} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
