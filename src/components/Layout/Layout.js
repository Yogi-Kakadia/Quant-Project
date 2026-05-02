import Sidebar from './Sidebar';

export default function Layout({ children }) {
  return (
    <div className="layout">
      <Sidebar />
      <main className="main-area">
        <div className="page">
          {children}
        </div>
      </main>
    </div>
  );
}
