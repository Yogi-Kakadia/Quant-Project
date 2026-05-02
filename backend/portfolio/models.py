import uuid
from django.db import models
from django.contrib.auth.models import User
from market_data.models import MarketUniverse
from experiments.models import Experiment, AlgorithmRun

class PortfolioProblem(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=255)
    description = models.TextField(null=True, blank=True)
    universe = models.ForeignKey(MarketUniverse, on_delete=models.CASCADE, related_name='portfolio_problems')
    problem_type = models.CharField(max_length=50)  # 'mean_variance', 'cvar', 'esg', 'cardinality', 'multi_period'
    objectives = models.JSONField()  # [{name: 'return', direction: 'max'}, {name: 'variance', direction: 'min'}]
    constraints = models.JSONField()  # [{type: 'budget', value: 1.0}, {type: 'long_only'}, ...]
    parameters = models.JSONField(default=dict, blank=True)  # {lookback: 252, alpha: 0.95, max_k: 30, ...}
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name

class PortfolioOptimizationRun(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    problem = models.ForeignKey(PortfolioProblem, on_delete=models.CASCADE, related_name='optimization_runs')
    experiment = models.ForeignKey(Experiment, on_delete=models.SET_NULL, null=True, blank=True)
    algorithm_run = models.ForeignKey(AlgorithmRun, on_delete=models.SET_NULL, null=True, blank=True)
    optimization_date = models.DateField()  # "as of" date for the optimization
    status = models.CharField(max_length=30, default='pending')
    pareto_solutions = models.JSONField(null=True, blank=True)  # [{weights: {AAPL: 0.1, ...}, metrics: {return: 0.12, ...}}]
    selected_solution_idx = models.IntegerField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    completed_at = models.DateTimeField(null=True, blank=True)

    def __str__(self):
        return f"{self.problem.name} - {self.optimization_date}"

class PortfolioHolding(models.Model):
    run = models.ForeignKey(PortfolioOptimizationRun, on_delete=models.CASCADE, related_name='holdings')
    ticker = models.CharField(max_length=20)
    weight = models.DecimalField(max_digits=10, decimal_places=6)
    solution_idx = models.IntegerField()  # which Pareto solution this belongs to
    metrics = models.JSONField(default=dict, blank=True)  # {expected_return, contribution_to_risk, ...}

class PortfolioBacktestResult(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    run = models.ForeignKey(PortfolioOptimizationRun, on_delete=models.CASCADE, related_name='backtest_results')
    solution_idx = models.IntegerField()
    start_date = models.DateField()
    end_date = models.DateField()
    rebalance_frequency = models.CharField(max_length=20, null=True, blank=True)
    
    # Performance metrics
    total_return = models.DecimalField(max_digits=12, decimal_places=6, null=True, blank=True)
    annualized_return = models.DecimalField(max_digits=12, decimal_places=6, null=True, blank=True)
    annualized_volatility = models.DecimalField(max_digits=12, decimal_places=6, null=True, blank=True)
    sharpe_ratio = models.DecimalField(max_digits=10, decimal_places=4, null=True, blank=True)
    sortino_ratio = models.DecimalField(max_digits=10, decimal_places=4, null=True, blank=True)
    max_drawdown = models.DecimalField(max_digits=10, decimal_places=4, null=True, blank=True)
    calmar_ratio = models.DecimalField(max_digits=10, decimal_places=4, null=True, blank=True)
    cvar_95 = models.DecimalField(max_digits=10, decimal_places=4, null=True, blank=True)
    
    # Time series
    nav_series = models.JSONField(null=True, blank=True)  # [{date, nav, drawdown}, ...]
    monthly_returns = models.JSONField(null=True, blank=True)  # [{year, month, return}, ...]
    factor_attribution = models.JSONField(null=True, blank=True)  # [{factor, contribution}, ...]
    created_at = models.DateTimeField(auto_now_add=True)
