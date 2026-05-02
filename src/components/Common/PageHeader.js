import { Link } from 'react-router-dom';

/**
 * Consistent page header across all pages.
 *
 * @param {string}  title
 * @param {string}  subtitle
 * @param {Array}   breadcrumb  — [{ label, to? }]
 * @param {ReactNode} actions   — right-side buttons
 */
export default function PageHeader({ title, subtitle, breadcrumb, actions }) {
  return (
    <div className="page-header">
      {breadcrumb && breadcrumb.length > 0 && (
        <div className="breadcrumb">
          {breadcrumb.map((crumb, i) => (
            <span key={i} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              {i > 0 && <span className="breadcrumb-sep">/</span>}
              {crumb.to
                ? <Link to={crumb.to}>{crumb.label}</Link>
                : <span style={{ color: 'var(--text-2)' }}>{crumb.label}</span>
              }
            </span>
          ))}
        </div>
      )}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16 }}>
        <div>
          <h1 className="page-title">{title}</h1>
          {subtitle && <p className="page-subtitle">{subtitle}</p>}
        </div>
        {actions && <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>{actions}</div>}
      </div>
    </div>
  );
}
