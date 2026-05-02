import { NavLink } from 'react-router-dom';
import {
  Squares2X2Icon,
  BeakerIcon,
  PlusCircleIcon,
  ChartBarSquareIcon,
  CpuChipIcon,
  ChartPieIcon,
  PresentationChartLineIcon,
  GlobeAltIcon,
  Square3Stack3DIcon,
  InformationCircleIcon,
} from '@heroicons/react/20/solid';

const coreNav = [
  { to: '/',               label: 'Dashboard',   icon: Squares2X2Icon },
  { to: '/experiments/new',label: 'New Run',      icon: PlusCircleIcon },
  { to: '/experiments',    label: 'Experiments',  icon: BeakerIcon },
  { to: '/problems',       label: 'Problems',     icon: CpuChipIcon },
  { to: '/algorithms',     label: 'Algorithms',   icon: ChartBarSquareIcon },
];

const financeNav = [
  { to: '/portfolio',      label: 'Optimizer',    icon: ChartPieIcon },
  { to: '/analytics',      label: 'Analytics',    icon: PresentationChartLineIcon },
  { to: '/market',         label: 'Market Data',  icon: GlobeAltIcon },
  { to: '/hyperspectral',  label: 'Hyperspectral',icon: Square3Stack3DIcon },
];

const metaNav = [
  { to: '/about',          label: 'About',        icon: InformationCircleIcon },
];

function NavGroup({ label, items }) {
  return (
    <div className="sidebar-section">
      {label && <span className="sidebar-section-label">{label}</span>}
      {items.map(({ to, label: lbl, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          end={to === '/'}
          className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}
        >
          <Icon style={{ width: 15, height: 15 }} />
          {lbl}
        </NavLink>
      ))}
    </div>
  );
}

export default function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="sidebar-logo-row">
          <div className="sidebar-logo-icon">P·DE</div>
          <div>
            <div className="sidebar-logo-text">PCA-DE Lab</div>
          </div>
        </div>
        <div className="sidebar-logo-sub" style={{ marginTop: 6 }}>Research Platform</div>
      </div>

      <NavGroup items={coreNav} />
      <NavGroup label="Quant Finance" items={financeNav} />
      <NavGroup items={metaNav} />

      <div className="sidebar-footer">
        <div style={{ fontWeight: 700, color: 'var(--text-2)', marginBottom: 2 }}>
          Huang et al., 2019
        </div>
        PMODE · HECO-PDE
      </div>
    </aside>
  );
}
