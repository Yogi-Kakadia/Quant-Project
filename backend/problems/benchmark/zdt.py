"""
ZDT Test Suite (Zitzler, Deb, Thiele 2000).
ZDT1-6: Classic 2-objective unconstrained benchmark problems.
All have known analytical Pareto fronts.
"""
import numpy as np
from .base import Problem


class ZDT1(Problem):
    """ZDT1: Convex Pareto front. n=30 variables."""
    name = 'ZDT1'
    description = 'ZDT1: Convex Pareto front. 30-variable, 2-objective.'
    n_variables = 30
    n_objectives = 2
    n_constraints = 0
    reference_point = [1.1, 1.1]

    @property
    def bounds(self):
        return np.zeros(self.n_variables), np.ones(self.n_variables)

    def objectives(self, x):
        f1 = x[0]
        g = 1 + 9 * np.sum(x[1:]) / (self.n_variables - 1)
        h = 1 - np.sqrt(f1 / g)
        f2 = g * h
        return np.array([f1, f2])

    def true_pareto_front(self, n_points=1000):
        x1 = np.linspace(0, 1, n_points)
        f2 = 1 - np.sqrt(x1)
        return np.column_stack([x1, f2])


class ZDT2(Problem):
    """ZDT2: Non-convex Pareto front. 30 variables."""
    name = 'ZDT2'
    description = 'ZDT2: Non-convex Pareto front. 30-variable, 2-objective.'
    n_variables = 30
    n_objectives = 2
    n_constraints = 0
    reference_point = [1.1, 1.1]

    @property
    def bounds(self):
        return np.zeros(self.n_variables), np.ones(self.n_variables)

    def objectives(self, x):
        f1 = x[0]
        g = 1 + 9 * np.sum(x[1:]) / (self.n_variables - 1)
        h = 1 - (f1 / g) ** 2
        f2 = g * h
        return np.array([f1, f2])

    def true_pareto_front(self, n_points=1000):
        x1 = np.linspace(0, 1, n_points)
        f2 = 1 - x1 ** 2
        return np.column_stack([x1, f2])


class ZDT3(Problem):
    """ZDT3: Disconnected Pareto front. 30 variables."""
    name = 'ZDT3'
    description = 'ZDT3: Disconnected Pareto front. 30-variable, 2-objective.'
    n_variables = 30
    n_objectives = 2
    n_constraints = 0
    reference_point = [1.1, 1.1]

    @property
    def bounds(self):
        return np.zeros(self.n_variables), np.ones(self.n_variables)

    def objectives(self, x):
        f1 = x[0]
        g = 1 + 9 * np.sum(x[1:]) / (self.n_variables - 1)
        h = 1 - np.sqrt(f1 / g) - (f1 / g) * np.sin(10 * np.pi * f1)
        f2 = g * h
        return np.array([f1, f2])

    def true_pareto_front(self, n_points=1000):
        x1 = np.linspace(0, 1, n_points)
        g = 1.0
        f2 = g * (1 - np.sqrt(x1 / g) - (x1 / g) * np.sin(10 * np.pi * x1))
        front = np.column_stack([x1, f2])
        # Keep only non-dominated points (Pareto-optimal segments)
        mask = front[:, 1] >= 0
        return front[mask]


class ZDT4(Problem):
    """ZDT4: Many local Pareto fronts (multimodal). 10 variables."""
    name = 'ZDT4'
    description = 'ZDT4: Multimodal, many local optima. 10-variable, 2-objective.'
    n_variables = 10
    n_objectives = 2
    n_constraints = 0
    reference_point = [1.1, 1.1]

    @property
    def bounds(self):
        lb = np.concatenate([[0], np.full(self.n_variables - 1, -5)])
        ub = np.concatenate([[1], np.full(self.n_variables - 1, 5)])
        return lb, ub

    def objectives(self, x):
        f1 = x[0]
        g = 1 + 10 * (self.n_variables - 1) + np.sum(
            x[1:] ** 2 - 10 * np.cos(4 * np.pi * x[1:])
        )
        h = 1 - np.sqrt(f1 / g)
        f2 = g * h
        return np.array([f1, f2])

    def true_pareto_front(self, n_points=1000):
        x1 = np.linspace(0, 1, n_points)
        f2 = 1 - np.sqrt(x1)
        return np.column_stack([x1, f2])


class ZDT5(Problem):
    """ZDT5: Binary/combinatorial. Approximated as continuous here."""
    name = 'ZDT5'
    description = 'ZDT5: Combinatorial problem (continuous approximation). 11 variables.'
    n_variables = 11
    n_objectives = 2
    n_constraints = 0
    reference_point = [11.0, 11.0]

    @property
    def bounds(self):
        return np.zeros(self.n_variables), np.ones(self.n_variables)

    def objectives(self, x):
        # Continuous approximation of ZDT5
        f1 = x[0]
        u = np.sum(x[1:])
        v = 2 + u if u < self.n_variables - 1 else 1.0
        g = np.sum(v if isinstance(v, float) else v)
        h = 1 / g if g > 0 else 0
        f2 = g * h
        return np.array([f1, f2])

    def true_pareto_front(self, n_points=1000):
        return None  # Complex for continuous approximation


class ZDT6(Problem):
    """ZDT6: Non-uniform density, concave Pareto front. 10 variables."""
    name = 'ZDT6'
    description = 'ZDT6: Non-uniform distribution, concave Pareto front. 10-variable.'
    n_variables = 10
    n_objectives = 2
    n_constraints = 0
    reference_point = [1.1, 1.1]

    @property
    def bounds(self):
        return np.zeros(self.n_variables), np.ones(self.n_variables)

    def objectives(self, x):
        f1 = 1 - np.exp(-4 * x[0]) * (np.sin(6 * np.pi * x[0])) ** 6
        g = 1 + 9 * (np.sum(x[1:]) / (self.n_variables - 1)) ** 0.25
        h = 1 - (f1 / g) ** 2
        f2 = g * h
        return np.array([f1, f2])

    def true_pareto_front(self, n_points=1000):
        f1 = np.linspace(0.280775, 1, n_points)
        f2 = 1 - f1 ** 2
        return np.column_stack([f1, f2])


ZDT_PROBLEMS = {
    'ZDT1': ZDT1,
    'ZDT2': ZDT2,
    'ZDT3': ZDT3,
    'ZDT4': ZDT4,
    'ZDT5': ZDT5,
    'ZDT6': ZDT6,
}
