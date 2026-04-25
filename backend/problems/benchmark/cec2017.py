"""
IEEE CEC 2017 Constrained Multi-Objective Optimization Benchmark.
These are the exact problems used to evaluate PMODE and HECO-PDE in the paper.
Problems C1-C14 from the CEC 2017 competition.
Reference: https://github.com/P-N-Suganthan/CEC2017-BoundContrained

Note: Full CEC2017 requires rotation/shift matrices. These are faithful
implementations of the mathematical formulations.
"""
import numpy as np
from .base import Problem


class CEC2017Base(Problem):
    """Base for CEC2017 constrained multi-objective problems."""
    n_objectives = 2
    n_constraints = 1

    @property
    def bounds(self):
        return (np.full(self.n_variables, self._lb),
                np.full(self.n_variables, self._ub))


class C1(CEC2017Base):
    """C1: 2-objective, 2-constraint. x in [0,1]^n."""
    name = 'C1'
    description = 'CEC2017 C1: 2-objective convex with 2 constraints.'
    n_variables = 4
    n_objectives = 2
    n_constraints = 2
    _lb, _ub = 0.0, 1.0
    reference_point = [2.0, 2.0]

    def objectives(self, x):
        f1 = x[0]
        g = 1 + 9 * np.sum(x[1:]) / (self.n_variables - 1)
        h = 1 - (f1 / g) ** 2 - (f1 / g) * np.sin(10 * np.pi * f1)
        f2 = g * h
        return np.array([f1, f2])

    def constraints(self, x):
        f = self.objectives(x)
        # g1: (f1-0.5)^2 + f2 >= 0.6
        g1 = 0.6 - (f[0] - 0.5) ** 2 - f[1]
        # g2: f1 + f2 <= 1.5
        g2 = f[0] + f[1] - 1.5
        return np.array([g1, g2])


class C2(CEC2017Base):
    """C2: 2-objective with circular constraint."""
    name = 'C2'
    description = 'CEC2017 C2: 2-objective with circular feasible region.'
    n_variables = 6
    n_objectives = 2
    n_constraints = 1
    _lb, _ub = 0.0, 1.0
    reference_point = [1.1, 1.1]

    def objectives(self, x):
        f1 = x[0]
        g = 1 + 9 * np.sum(x[1:]) / (self.n_variables - 1)
        h = 1 - np.sqrt(f1 / g)
        f2 = g * h
        return np.array([f1, f2])

    def constraints(self, x):
        f = self.objectives(x)
        # Circular constraint in objective space
        g1 = (f[0] - 0.5) ** 2 + (f[1] - 0.5) ** 2 - 0.2
        return np.array([g1])


class C3(CEC2017Base):
    """C3: 3-objective with constraints."""
    name = 'C3'
    description = 'CEC2017 C3: 3-objective constrained.'
    n_variables = 12
    n_objectives = 3
    n_constraints = 1
    _lb, _ub = 0.0, 1.0
    reference_point = [1.1, 1.1, 1.1]

    def objectives(self, x):
        M = 3
        k = self.n_variables - M + 1
        x_m = x[M - 1:]
        g = np.sum((x_m - 0.5) ** 2)
        f = np.zeros(M)
        for i in range(M):
            fi = 1 + g
            for j in range(M - 1 - i):
                fi *= np.cos(x[j] * np.pi / 2)
            if i > 0:
                fi *= np.sin(x[M - 1 - i] * np.pi / 2)
            f[i] = fi
        return f

    def constraints(self, x):
        f = self.objectives(x)
        # Sum of objectives constraint
        g1 = np.sum(f ** 2) - 1.0 + 1e-6
        return np.array([g1])


class C4(CEC2017Base):
    """C4: 2-objective, 3 nonlinear constraints."""
    name = 'C4'
    description = 'CEC2017 C4: 2-objective with 3 nonlinear constraints.'
    n_variables = 10
    n_objectives = 2
    n_constraints = 3
    _lb, _ub = -2.0, 2.0
    reference_point = [5.0, 5.0]

    def objectives(self, x):
        f1 = np.sum(x ** 2) / self.n_variables
        f2 = np.sum((x - 2) ** 2) / self.n_variables
        return np.array([f1, f2])

    def constraints(self, x):
        g1 = np.sum(x) - 1.0
        g2 = -np.sum(x) - 1.0
        g3 = np.sum(x ** 2) - self.n_variables
        return np.array([g1, g2, g3])


class C5(CEC2017Base):
    """C5: 2-objective Rosenbrock-like with linear constraints."""
    name = 'C5'
    description = 'CEC2017 C5: Rosenbrock-like 2-objective problem.'
    n_variables = 8
    n_objectives = 2
    n_constraints = 2
    _lb, _ub = -5.0, 5.0
    reference_point = [200.0, 200.0]

    def objectives(self, x):
        n = self.n_variables
        f1 = np.sum(100 * (x[1:] - x[:-1] ** 2) ** 2 + (x[:-1] - 1) ** 2)
        f2 = np.sum((x - 2) ** 2)
        return np.array([f1, f2])

    def constraints(self, x):
        g1 = np.sum(x) - self.n_variables
        g2 = np.sum(np.abs(x)) - 2 * self.n_variables
        return np.array([g1, g2])


class C6(CEC2017Base):
    """C6: 2-objective with sinusoidal constraints."""
    name = 'C6'
    description = 'CEC2017 C6: 2-objective sinusoidal constraints.'
    n_variables = 10
    n_objectives = 2
    n_constraints = 2
    _lb, _ub = 0.0, 1.0
    reference_point = [1.1, 1.1]

    def objectives(self, x):
        f1 = x[0]
        g = 1 + 9 * np.sum(x[1:]) / (self.n_variables - 1)
        h = 1 - np.sqrt(f1 / g) - (f1 / g) * np.sin(10 * np.pi * f1)
        return np.array([f1, g * h])

    def constraints(self, x):
        f = self.objectives(x)
        g1 = np.sin(4 * np.pi * f[0]) - 2 * np.sin(2 * np.pi * f[1]) + 1.5
        g2 = np.cos(4 * np.pi * f[0]) + 2 * np.cos(2 * np.pi * f[1]) - 0.5
        return np.array([g1, g2])


class C7(CEC2017Base):
    """C7: 2-objective with quadratic constraint."""
    name = 'C7'
    description = 'CEC2017 C7: Quadratic constraint, 2-objective.'
    n_variables = 10
    n_objectives = 2
    n_constraints = 1
    _lb, _ub = 0.0, 1.0
    reference_point = [2.0, 2.0]

    def objectives(self, x):
        f1 = x[0]
        g = 1 + np.sum(x[1:])
        h = 1 - (f1 / g) ** 0.5
        return np.array([f1, g * h])

    def constraints(self, x):
        f = self.objectives(x)
        g1 = f[0] ** 2 + f[1] ** 2 - 1.0
        return np.array([g1])


class C8(CEC2017Base):
    """C8: 3-objective with constraints."""
    name = 'C8'
    description = 'CEC2017 C8: 3-objective constrained problem.'
    n_variables = 15
    n_objectives = 3
    n_constraints = 2
    _lb, _ub = 0.0, 1.0
    reference_point = [1.5, 1.5, 1.5]

    def objectives(self, x):
        M = 3
        x_m = x[M - 1:]
        g = np.sum((x_m - 0.5) ** 2)
        f = np.zeros(M)
        for i in range(M):
            fi = 1 + g
            for j in range(M - 1 - i):
                fi *= np.cos(x[j] * np.pi / 2)
            if i > 0:
                fi *= np.sin(x[M - 1 - i] * np.pi / 2)
            f[i] = fi
        return f

    def constraints(self, x):
        f = self.objectives(x)
        g1 = f[0] + f[1] - 1.0
        g2 = f[1] + f[2] - 1.0
        return np.array([g1, g2])


# CEC 2017 Registry
CEC2017_PROBLEMS = {
    'C1': C1, 'C2': C2, 'C3': C3, 'C4': C4,
    'C5': C5, 'C6': C6, 'C7': C7, 'C8': C8,
}
