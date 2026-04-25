import { NavLink } from 'react-router-dom';

const nav = [
  { to: '/', label: 'Dashboard', icon: '⊞' },
  { to: '/experiments/new', label: 'New Experiment', icon: '+' },
  { to: '/experiments', label: 'All Experiments', icon: '≡' },
  { to: '/problems', label: 'Problems', icon: '⚙' },
  { to: '/algorithms', label: 'Algorithms', icon: '◈' },
  { to: '/compare', label: 'Compare', icon: '≈' },
  { to: '/about', label: 'About / Paper', icon: 'ℹ' },
];

export default function Sidebar() {
  return (
    <aside style={{
      width: 220,
      minHeight: '100vh',
      background: 'var(--bg-secondary)',
      borderRight: '1px solid var(--border)',
      display: 'flex',
      flexDirection: 'column',
      padding: '1.5rem 0',
      flexShrink: 0,
    }}>
      {/* Logo */}
      <div style={{ padding: '0 1.25rem 1.5rem' }}>
        <div style={{
          fontWeight: 800, fontSize: '1rem', color: 'var(--text-primary)',
          letterSpacing: '-0.02em',
        }}>
          <span style={{ color: 'var(--accent)' }}>PCA</span>-DE Lab
        </div>
        <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', marginTop: 2 }}>
          Multiobjective Optimizer
        </div>
      </div>

      {/* Navigation */}
      <nav style={{ flex: 1 }}>
        {nav.map(({ to, label, icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            style={({ isActive }) => ({
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              padding: '0.6rem 1.25rem',
              color: isActive ? 'var(--accent-hover)' : 'var(--text-secondary)',
              background: isActive ? 'rgba(99,102,241,0.1)' : 'transparent',
              borderLeft: isActive ? '2px solid var(--accent)' : '2px solid transparent',
              textDecoration: 'none',
              fontSize: '0.875rem',
              fontWeight: isActive ? 600 : 400,
              transition: 'all 0.15s',
            })}
          >
            <span style={{ fontSize: '1rem', width: 20, textAlign: 'center' }}>{icon}</span>
            {label}
          </NavLink>
        ))}
      </nav>

      {/* Footer */}
      <div style={{ padding: '1rem 1.25rem', fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
        Based on Huang et al. (2019)<br />
        Swarm and Evolutionary Computation
      </div>
    </aside>
  );
}
