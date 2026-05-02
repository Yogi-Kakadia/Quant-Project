import { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  MagnifyingGlassIcon,
  TableCellsIcon,
  ArrowTrendingUpIcon,
  ChartPieIcon,
} from '@heroicons/react/20/solid';
import { fetchAssets, fetchUniverses, fetchUniverseDetail } from '../store/marketSlice';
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
  const filtered = assets.filter(a =>
    !search || a.ticker?.toLowerCase().includes(search.toLowerCase()) || a.name?.toLowerCase().includes(search.toLowerCase())
  );

  return (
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
              <th style={{ textAlign: 'right' }}>Exchange</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={4} style={{ textAlign: 'center', color: 'var(--text-3)', padding: '32px 0' }}>
                  {search ? 'No results for that query.' : 'No assets loaded.'}
                </td>
              </tr>
            ) : filtered.map(asset => (
              <tr key={asset.id}>
                <td style={{ fontWeight: 700, color: 'var(--accent)', fontFamily: 'monospace' }}>{asset.ticker}</td>
                <td style={{ fontWeight: 500 }}>{asset.name}</td>
                <td style={{ color: 'var(--text-3)' }}>{asset.sector}</td>
                <td style={{ textAlign: 'right', color: 'var(--text-2)' }}>{asset.exchange}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

function RiskMatrix({ universes, currentUniverse }) {
  const dispatch = useDispatch();
  const matrix = currentUniverse?.latest_covariance?.matrix_data;
  const correlationData = matrix?.values || null;

  return (
    <div>
      {!correlationData ? (
        <div className="card">
          <div className="empty-state">
            <TableCellsIcon className="empty-state-icon" style={{ width: 28, height: 28 }} />
            <div className="empty-state-title">No correlation data</div>
            <div className="empty-state-desc" style={{ marginBottom: 16 }}>Select a universe to compute the correlation matrix.</div>
            <select
              className="input"
              style={{ width: 260 }}
              onChange={e => e.target.value && dispatch(fetchUniverseDetail(e.target.value))}
            >
              <option value="">Select Universe...</option>
              {universes.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
            </select>
          </div>
        </div>
      ) : (
        <div className="card card-body">
          <div className="section-title">{currentUniverse.name} — Correlation Matrix</div>
          <div style={{ height: 460 }}>
            <CorrelationHeatmapPlot data={correlationData} tickers={matrix.tickers} />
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
