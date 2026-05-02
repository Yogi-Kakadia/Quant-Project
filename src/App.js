import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Provider } from 'react-redux';
import { store } from './store/index';
import Layout from './components/Layout/Layout';
import Dashboard from './pages/Dashboard';
import NewExperiment from './pages/NewExperiment';
import ExperimentsList from './pages/ExperimentsList';
import ExperimentDetail from './pages/ExperimentDetail';
import Problems from './pages/Problems';
import Algorithms from './pages/Algorithms';
import Portfolio from './pages/Portfolio';
import MarketData from './pages/MarketData';
import PortfolioAnalytics from './pages/PortfolioAnalytics';
import HyperspectralLab from './pages/HyperspectralLab';
import About from './pages/About';
import './App.css';

export default function App() {
  return (
    <Provider store={store}>
      <BrowserRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/experiments" element={<ExperimentsList />} />
            <Route path="/experiments/new" element={<NewExperiment />} />
            <Route path="/experiments/:id" element={<ExperimentDetail />} />
            <Route path="/problems" element={<Problems />} />
            <Route path="/algorithms" element={<Algorithms />} />
            <Route path="/portfolio" element={<Portfolio />} />
            <Route path="/market" element={<MarketData />} />
            <Route path="/analytics" element={<PortfolioAnalytics />} />
            <Route path="/hyperspectral" element={<HyperspectralLab />} />
            <Route path="/compare" element={<Navigate to="/experiments" replace />} />
            <Route path="/about" element={<About />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </Provider>
  );
}
