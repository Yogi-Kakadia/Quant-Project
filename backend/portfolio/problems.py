import numpy as np
import pandas as pd
from problems.benchmark.base import Problem
from market_data.models import MarketUniverse, MarketCovarianceMatrix, MarketAsset, MarketPriceHistory

class PortfolioOptimizationProblem(Problem):
    """
    Multi-objective portfolio optimization problem.
    Variables: x is an array of weights for each asset in the universe.
    """

    def __init__(self, universe, objectives_config, constraints_config, params=None):
        self.universe = universe
        self.objectives_config = objectives_config
        self.constraints_config = constraints_config
        self.params = params or {}
        
        self.tickers = list(universe.assets.values_list('ticker', flat=True))
        self.n_variables = len(self.tickers)
        self.n_objectives = len(objectives_config)
        self.n_constraints = len(constraints_config)
        
        # Load data
        self._load_market_data()
        
        self.name = f"Portfolio Optimization: {universe.name}"
        self.description = f"Portfolio optimization with {self.n_variables} assets."

    def _load_market_data(self):
        """Pre-load covariance and returns to speed up evaluation."""
        # 1. Get latest covariance matrix
        cov_obj = MarketCovarianceMatrix.objects.filter(universe=self.universe).order_by('-estimation_date').first()
        if not cov_obj:
            raise ValueError(f"No covariance matrix found for universe {self.universe.name}")
        
        # Ensure ticker alignment
        self.cov_matrix = np.array(cov_obj.matrix_data['values'])
        
        # 2. Get expected returns (simple historical mean for now)
        # We'll calculate it from MarketPriceHistory
        exp_returns = []
        for ticker in self.tickers:
            asset = MarketAsset.objects.get(ticker=ticker)
            prices = MarketPriceHistory.objects.filter(asset=asset).order_by('-date')[:self.universe.lookback_days]
            returns = [float(p.daily_return) for p in prices if p.daily_return is not None]
            exp_returns.append(np.mean(returns) * 252 if returns else 0) # Annualized
            
        self.expected_returns = np.array(exp_returns)
        
        # 3. Load historical returns for CVaR calculation
        returns_list = []
        for ticker in self.tickers:
            asset = MarketAsset.objects.get(ticker=ticker)
            prices = MarketPriceHistory.objects.filter(asset=asset).order_by('-date')[:self.universe.lookback_days]
            r = [float(p.daily_return) for p in prices if p.daily_return is not None]
            returns_list.append(r)
            
        # Pad with zeros to handle missing data if necessary, then transpose
        max_len = max(len(r) for r in returns_list)
        padded_returns = [r + [0]*(max_len - len(r)) for r in returns_list]
        self.historical_returns = np.array(padded_returns).T # (days, assets)

    @property
    def bounds(self) -> tuple:
        # Standard long-only: [0, 1] for each weight
        # Note: Sum to 1 is a constraint, not a bound.
        lower = np.zeros(self.n_variables)
        upper = np.ones(self.n_variables)
        return lower, upper

    def objectives(self, x: np.ndarray) -> np.ndarray:
        # Normalize x to sum to 1 (budget constraint usually handled via mutation or projection)
        w = x / np.sum(x) if np.sum(x) > 0 else x
        
        objs = []
        for obj in self.objectives_config:
            name = obj['name']
            if name == 'return':
                # Maximize return -> Minimize negative return
                objs.append(-(w @ self.expected_returns))
            elif name == 'variance':
                # Minimize variance
                objs.append(w @ self.cov_matrix @ w)
            elif name == 'cvar':
                # Minimize Conditional Value at Risk
                alpha = obj.get('alpha', 0.05)
                portfolio_returns = self.historical_returns @ w
                var = np.percentile(portfolio_returns, alpha * 100)
                cvar = -np.mean(portfolio_returns[portfolio_returns <= var])
                objs.append(cvar)
            else:
                objs.append(0.0)
                
        return np.array(objs)

    def constraints(self, x: np.ndarray) -> np.ndarray:
        # Convention: g(x) <= 0 is feasible
        constrs = []
        
        budget_sum = np.sum(x)
        w = x / budget_sum if budget_sum > 0 else x
        
        for c in self.constraints_config:
            ctype = c['type']
            if ctype == 'budget':
                # Objectives evaluate normalized weights, so any positive vector can
                # be interpreted as fully invested after normalization.
                constrs.append(0.0 if budget_sum > 0 else 1.0)
            elif ctype == 'max_weight':
                # w_i <= max_v  -> w_i - max_v <= 0
                max_v = c['value']
                constrs.append(np.max(w) - max_v)
            elif ctype == 'cardinality':
                # count(w_i > 0) <= K -> count - K <= 0
                max_k = c['value']
                k = np.sum(w > 1e-4)
                constrs.append(float(k - max_k))
            else:
                pass
                
        return np.array(constrs)
