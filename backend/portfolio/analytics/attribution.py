import numpy as np
import pandas as pd
from market_data.models import MarketAsset, MarketPriceHistory

class AttributionEngine:
    """Factor attribution and performance decomposition."""

    @staticmethod
    def Brinson_decomposition(portfolio_weights, benchmark_weights, asset_returns, asset_sectors):
        """
        Decompose excess return into Allocation and Selection effects.
        Weights and returns are arrays. sectors is a list of sector names.
        """
        df = pd.DataFrame({
            'wp': portfolio_weights,
            'wb': benchmark_weights,
            'r': asset_returns,
            'sector': asset_sectors
        })
        
        # Sector returns and weights
        sector_stats = df.groupby('sector').apply(lambda x: pd.Series({
            'rp': np.sum(x.wp * x.r) / np.sum(x.wp) if np.sum(x.wp) > 0 else 0,
            'rb': np.sum(x.wb * x.r) / np.sum(x.wb) if np.sum(x.wb) > 0 else 0,
            'Wp': np.sum(x.wp),
            'Wb': np.sum(x.wb)
        }))
        
        # Attribution effects
        # Allocation Effect = (Wp - Wb) * Rb
        sector_stats['allocation'] = (sector_stats.Wp - sector_stats.Wb) * sector_stats.rb
        
        # Selection Effect = Wb * (Rp - Rb)
        sector_stats['selection'] = sector_stats.Wb * (sector_stats.rp - sector_stats.rb)
        
        # Interaction Effect = (Wp - Wb) * (Rp - Rb)
        sector_stats['interaction'] = (sector_stats.Wp - sector_stats.Wb) * (sector_stats.rp - sector_stats.rb)
        
        return sector_stats.to_dict('index')

    @staticmethod
    def factor_exposure_analysis(portfolio_weights, asset_tickers, universe_pca_data):
        """
        Calculate portfolio exposure to latent PCA factors.
        """
        # PCA Components is (n_factors, n_assets)
        components = np.array(universe_pca_data['components'])
        tickers = universe_pca_data['tickers']
        
        # Align weights with PCA tickers
        weight_map = dict(zip(asset_tickers, portfolio_weights))
        aligned_weights = np.array([weight_map.get(t, 0.0) for t in tickers])
        
        # Portfolio exposure = Components @ Weights
        exposures = components @ aligned_weights
        
        return {
            f"PC{i+1}": float(exposures[i]) 
            for i in range(len(exposures))
        }
