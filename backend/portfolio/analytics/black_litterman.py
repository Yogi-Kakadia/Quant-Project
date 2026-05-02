import numpy as np
import pandas as pd
from django.db.models import Avg
from .models import MarketAsset, MarketPriceHistory

class BlackLittermanModel:
    """Implementation of the Black-Litterman model for expected returns."""

    @staticmethod
    def compute_prior_returns(weights, cov_matrix, risk_aversion=3.0):
        """
        Reverse-engineer equilibrium expected returns (PI).
        PI = delta * Cov * weights
        """
        return risk_aversion * (cov_matrix @ weights)

    @staticmethod
    def bl_expected_returns(prior_returns, cov_matrix, views, tau=0.05):
        """
        Bayesian update of prior returns with investor views.
        E[R] = [ (tau*Cov)^-1 + P'*Omega^-1*P ]^-1 * [ (tau*Cov)^-1 * PI + P'*Omega^-1 * Q ]
        """
        if not views:
            return prior_returns
            
        P = np.array([v['P'] for v in views]) # Selection matrix
        Q = np.array([v['Q'] for v in views]) # View returns
        
        # Omega: View uncertainty (diagonal for simplicity)
        omega = np.diag([v.get('confidence', tau) for v in views])
        
        term1 = np.linalg.inv(tau * cov_matrix)
        term2 = P.T @ np.linalg.inv(omega) @ P
        
        M = np.linalg.inv(term1 + term2)
        
        part1 = term1 @ prior_returns
        part2 = P.T @ np.linalg.inv(omega) @ Q
        
        er = M @ (part1 + part2)
        return er
