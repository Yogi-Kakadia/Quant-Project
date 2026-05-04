import numpy as np
import pandas as pd
from sklearn.covariance import LedoitWolf
from sklearn.decomposition import PCA
from .models import MarketAsset, MarketPriceHistory, MarketCovarianceMatrix

class FinancialProcessor:
    """Utilities for financial calculations."""

    @staticmethod
    def get_returns_matrix(asset_tickers, lookback_days=252):
        """Build a DataFrame of daily returns for a list of tickers."""
        assets = MarketAsset.objects.filter(ticker__in=asset_tickers)
        
        returns_data = {}
        for asset in assets:
            prices = MarketPriceHistory.objects.filter(
                asset=asset
            ).order_by('-date')[:lookback_days]
            
            # Convert to series {date: return}
            returns_data[asset.ticker] = {p.date: float(p.daily_return) for p in prices if p.daily_return is not None}
            
        df = pd.DataFrame(returns_data).sort_index()
        return df.dropna()

    @staticmethod
    def estimate_covariance(returns_df, method='shrinkage'):
        """Estimate the covariance matrix of returns."""
        if method == 'sample':
            cov = returns_df.cov()
        elif method == 'shrinkage':
            # Ledoit-Wolf shrinkage for better conditioning
            lw = LedoitWolf()
            lw.fit(returns_df)
            cov = pd.DataFrame(lw.covariance_, index=returns_df.columns, columns=returns_df.columns)
        else:
            raise ValueError(f"Unknown covariance method: {method}")
            
        return cov

    @staticmethod
    def perform_pca(cov_matrix, n_components=None):
        """Perform PCA on the covariance matrix."""
        if n_components is None:
            n_components = min(len(cov_matrix.columns), 10)
            
        pca = PCA(n_components=n_components)
        pca.fit(cov_matrix)
        
        result = {
            'explained_variance': pca.explained_variance_ratio_.tolist(),
            'components': pca.components_.tolist(),
            'eigenvalues': pca.explained_variance_.tolist(),
            'tickers': cov_matrix.columns.tolist()
        }
        return result

    @classmethod
    def process_universe(cls, universe, method='shrinkage'):
        """Process a MarketUniverse to compute covariance and PCA."""
        tickers = list(universe.assets.values_list('ticker', flat=True))
        returns_df = cls.get_returns_matrix(tickers, lookback_days=universe.lookback_days)
        
        if returns_df.empty:
            return None
            
        cov_matrix = cls.estimate_covariance(returns_df, method=method)
        corr_matrix = returns_df.corr()
        pca_data = cls.perform_pca(cov_matrix)
        
        # Save to DB
        cov_obj, _ = MarketCovarianceMatrix.objects.update_or_create(
            universe=universe,
            estimation_date=pd.Timestamp.now().date(),
            method=method,
            defaults={
                'matrix_data': {
                    'tickers': cov_matrix.columns.tolist(),
                    'values': cov_matrix.values.tolist(),
                    'correlation_values': corr_matrix.loc[
                        cov_matrix.columns, cov_matrix.columns
                    ].values.tolist(),
                },
                'pca_components': pca_data,
                'condition_number': float(np.linalg.cond(cov_matrix.values)),
            },
        )
        
        return cov_obj
