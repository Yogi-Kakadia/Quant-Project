"""Base class for all benchmark optimization problems."""
import numpy as np
from typing import Tuple, Optional, List
from abc import ABC, abstractmethod


class Problem(ABC):
    """Abstract base for all benchmark problems."""

    name: str = ''
    description: str = ''
    n_variables: int = 0
    n_objectives: int = 2
    n_constraints: int = 0
    reference_point: Optional[List[float]] = None

    @property
    @abstractmethod
    def bounds(self) -> Tuple[np.ndarray, np.ndarray]:
        """Returns (lower_bounds, upper_bounds) as numpy arrays."""

    @abstractmethod
    def objectives(self, x: np.ndarray) -> np.ndarray:
        """Compute objective values. Returns array of shape (n_objectives,)."""

    def constraints(self, x: np.ndarray) -> np.ndarray:
        """
        Compute constraint violations. Returns array of shape (n_constraints,).
        Convention: g_i(x) <= 0 is feasible.
        Unconstrained problems return empty array.
        """
        return np.array([])

    def true_pareto_front(self, n_points: int = 1000) -> Optional[np.ndarray]:
        """Analytical Pareto front (if known). Returns (n_points, n_objectives)."""
        return None

    def reference_pareto_front(self, n_points: int = 1000) -> Optional[np.ndarray]:
        """
        Metric reference front used when an analytical true front is unavailable.
        Domain problems can override this with a cached empirical approximation.
        """
        return self.true_pareto_front(n_points)

    def to_dict(self) -> dict:
        return {
            'name': self.name,
            'description': self.description,
            'n_variables': self.n_variables,
            'n_objectives': self.n_objectives,
            'n_constraints': self.n_constraints,
            'bounds': {
                'lower': self.bounds[0].tolist(),
                'upper': self.bounds[1].tolist(),
            },
            'reference_point': self.reference_point,
        }
