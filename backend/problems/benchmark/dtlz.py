"""
DTLZ Test Suite (Deb, Thiele, Laumanns, Zitzler 2005).
Scalable to any number of objectives.
DTLZ1-7: Standard benchmark problems.
"""
import numpy as np
from .base import Problem


class DTLZBase(Problem):
    """Base class for DTLZ problems. Scalable objectives and variables."""
    def __init__(self, n_objectives: int = 3, k: int = None):
        self.n_objectives = n_objectives
        self.k = k if k is not None else self._default_k()
        self.n_variables = n_objectives - 1 + self.k

    def _default_k(self):
        return 5  # Standard: k=5 for DTLZ1, k=10 for DTLZ2

    @property
    def bounds(self):
        return np.zeros(self.n_variables), np.ones(self.n_variables)


class DTLZ1(DTLZBase):
    """DTLZ1: Linear Pareto front. f1+f2+...+fM = 0.5"""
    name = 'DTLZ1'
    description = 'DTLZ1: Linear Pareto front. Scalable objectives.'
    n_constraints = 0

    def __init__(self, n_objectives=3, k=5):
        super().__init__(n_objectives, k)
        self.reference_point = [0.6] * n_objectives

    def objectives(self, x):
        M = self.n_objectives
        k = self.k
        x_m = x[M - 1:]  # last k variables
        g = 100 * (k + np.sum((x_m - 0.5) ** 2 - np.cos(20 * np.pi * (x_m - 0.5))))
        f = np.zeros(M)
        for i in range(M):
            fi = 0.5 * (1 + g)
            for j in range(M - 1 - i):
                fi *= x[j]
            if i > 0:
                fi *= (1 - x[M - 1 - i])
            f[i] = fi
        return f

    def true_pareto_front(self, n_points=1000):
        """Points on the hyperplane sum = 0.5"""
        M = self.n_objectives
        if M == 2:
            t = np.linspace(0, 0.5, n_points)
            return np.column_stack([t, 0.5 - t])
        elif M == 3:
            n = int(np.sqrt(n_points))
            t = np.linspace(0, 1, n)
            pts = []
            for a in t:
                for b in t:
                    if a + b <= 1:
                        c = 1 - a - b
                        pts.append([a * 0.5, b * 0.5, c * 0.5])
            return np.array(pts)
        return None


class DTLZ2(DTLZBase):
    """DTLZ2: Spherical Pareto front. sum of fi^2 = 1"""
    name = 'DTLZ2'
    description = 'DTLZ2: Spherical Pareto front. Scalable objectives.'
    n_constraints = 0

    def __init__(self, n_objectives=3, k=10):
        super().__init__(n_objectives, k)
        self.reference_point = [1.1] * n_objectives

    def objectives(self, x):
        M = self.n_objectives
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

    def true_pareto_front(self, n_points=1000):
        M = self.n_objectives
        if M == 2:
            t = np.linspace(0, np.pi / 2, n_points)
            return np.column_stack([np.cos(t), np.sin(t)])
        elif M == 3:
            n = int(np.sqrt(n_points))
            t1 = np.linspace(0, np.pi / 2, n)
            t2 = np.linspace(0, np.pi / 2, n)
            pts = []
            for a in t1:
                for b in t2:
                    pts.append([
                        np.cos(a) * np.cos(b),
                        np.cos(a) * np.sin(b),
                        np.sin(a),
                    ])
            return np.array(pts)
        return None


class DTLZ3(DTLZBase):
    """DTLZ3: Spherical PF, many local optima (like DTLZ1 difficulty + DTLZ2 shape)."""
    name = 'DTLZ3'
    description = 'DTLZ3: Spherical PF with many local optima. Scalable.'
    n_constraints = 0

    def __init__(self, n_objectives=3, k=10):
        super().__init__(n_objectives, k)
        self.reference_point = [1.1] * n_objectives

    def objectives(self, x):
        M = self.n_objectives
        x_m = x[M - 1:]
        g = 100 * (self.k + np.sum((x_m - 0.5) ** 2 - np.cos(20 * np.pi * (x_m - 0.5))))
        f = np.zeros(M)
        for i in range(M):
            fi = 1 + g
            for j in range(M - 1 - i):
                fi *= np.cos(x[j] * np.pi / 2)
            if i > 0:
                fi *= np.sin(x[M - 1 - i] * np.pi / 2)
            f[i] = fi
        return f


class DTLZ4(DTLZBase):
    """DTLZ4: Biased parameter. Non-uniform density on spherical PF."""
    name = 'DTLZ4'
    description = 'DTLZ4: Biased density, spherical Pareto front.'
    n_constraints = 0

    def __init__(self, n_objectives=3, k=10, alpha=100.0):
        super().__init__(n_objectives, k)
        self.alpha = alpha
        self.reference_point = [1.1] * n_objectives

    def objectives(self, x):
        M = self.n_objectives
        x_m = x[M - 1:]
        g = np.sum((x_m - 0.5) ** 2)
        f = np.zeros(M)
        x_alpha = x[:M - 1] ** self.alpha
        for i in range(M):
            fi = 1 + g
            for j in range(M - 1 - i):
                fi *= np.cos(x_alpha[j] * np.pi / 2)
            if i > 0:
                fi *= np.sin(x_alpha[M - 1 - i] * np.pi / 2)
            f[i] = fi
        return f


class DTLZ5(DTLZBase):
    """DTLZ5: Degenerate (1D Pareto front embedded in M-D space)."""
    name = 'DTLZ5'
    description = 'DTLZ5: Degenerate Pareto front. Tests dimension reduction.'
    n_constraints = 0

    def __init__(self, n_objectives=3, k=10):
        super().__init__(n_objectives, k)
        self.reference_point = [1.1] * n_objectives

    def objectives(self, x):
        M = self.n_objectives
        x_m = x[M - 1:]
        g = np.sum((x_m - 0.5) ** 2)
        theta = np.zeros(M - 1)
        theta[0] = x[0] * np.pi / 2
        for i in range(1, M - 1):
            theta[i] = np.pi / (4 * (1 + g)) * (1 + 2 * g * x[i])
        f = np.zeros(M)
        for i in range(M):
            fi = 1 + g
            for j in range(M - 1 - i):
                fi *= np.cos(theta[j])
            if i > 0:
                fi *= np.sin(theta[M - 1 - i])
            f[i] = fi
        return f


class DTLZ6(DTLZBase):
    """DTLZ6: Degenerate with harder g function."""
    name = 'DTLZ6'
    description = 'DTLZ6: Degenerate with harder g. Tests convergence.'
    n_constraints = 0

    def __init__(self, n_objectives=3, k=10):
        super().__init__(n_objectives, k)
        self.reference_point = [1.1] * n_objectives

    def objectives(self, x):
        M = self.n_objectives
        x_m = x[M - 1:]
        g = np.sum(x_m ** 0.1)
        theta = np.zeros(M - 1)
        theta[0] = x[0] * np.pi / 2
        for i in range(1, M - 1):
            theta[i] = np.pi / (4 * (1 + g)) * (1 + 2 * g * x[i])
        f = np.zeros(M)
        for i in range(M):
            fi = 1 + g
            for j in range(M - 1 - i):
                fi *= np.cos(theta[j])
            if i > 0:
                fi *= np.sin(theta[M - 1 - i])
            f[i] = fi
        return f


class DTLZ7(DTLZBase):
    """DTLZ7: Disconnected Pareto front. 2^(M-1) disconnected regions."""
    name = 'DTLZ7'
    description = 'DTLZ7: Disconnected Pareto front. 2^(M-1) regions.'
    n_constraints = 0

    def __init__(self, n_objectives=3, k=20):
        super().__init__(n_objectives, k)
        self.reference_point = [1.0] * (n_objectives - 1) + [2 * n_objectives]

    def objectives(self, x):
        M = self.n_objectives
        x_m = x[M - 1:]
        g = 1 + 9 * np.sum(x_m) / self.k
        f = np.zeros(M)
        f[:M - 1] = x[:M - 1]
        h = M - np.sum(
            f[:M - 1] / (1 + g) * (1 + np.sin(3 * np.pi * f[:M - 1]))
        )
        f[M - 1] = (1 + g) * h
        return f


DTLZ_PROBLEMS = {
    'DTLZ1': DTLZ1,
    'DTLZ2': DTLZ2,
    'DTLZ3': DTLZ3,
    'DTLZ4': DTLZ4,
    'DTLZ5': DTLZ5,
    'DTLZ6': DTLZ6,
    'DTLZ7': DTLZ7,
}
