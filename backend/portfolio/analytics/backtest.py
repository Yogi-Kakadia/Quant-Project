import numpy as np
import pandas as pd
from ..models import PortfolioBacktestResult

class BacktestEngine:
    """Walk-forward backtest for an optimized portfolio."""

    def __init__(self, tickers, weights, historical_returns, start_date, end_date):
        self.tickers = tickers
        self.weights = np.array(weights)
        self.returns_df = historical_returns # DataFrame with tickers as columns
        self.start_date = start_date
        self.end_date = end_date

    def run(self):
        """Compute NAV series and performance metrics."""
        # Filter returns for the backtest period
        mask = (self.returns_df.index >= self.start_date) & (self.returns_df.index <= self.end_date)
        period_returns = self.returns_df.loc[mask]
        
        if period_returns.empty:
            return None
            
        # Daily portfolio returns: sum(w_i * r_i)
        port_returns = period_returns @ self.weights
        
        # NAV: cumulative product of (1 + r)
        nav_series = (1 + port_returns).cumprod()
        
        # Calculate Drawdown
        rolling_max = nav_series.cummax()
        drawdowns = (nav_series - rolling_max) / rolling_max
        
        # Performance Metrics
        total_return = nav_series.iloc[-1] - 1
        n_days = len(period_returns)
        annualized_return = (1 + total_return) ** (252 / n_days) - 1
        annualized_vol = port_returns.std() * np.sqrt(252)
        sharpe = annualized_return / annualized_vol if annualized_vol != 0 else 0
        max_dd = drawdowns.min()
        
        results = {
            'total_return': total_return,
            'annualized_return': annualized_return,
            'annualized_volatility': annualized_vol,
            'sharpe_ratio': sharpe,
            'max_drawdown': max_dd,
            'nav_series': [
                {'date': str(date), 'nav': float(nav), 'drawdown': float(dd)}
                for date, nav, dd in zip(nav_series.index, nav_series, drawdowns)
            ]
        }
        return results
