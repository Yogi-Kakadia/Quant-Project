"""
Base classes for all optimization algorithms.
Defines the interface that PMODE, HECO-PDE, NSGA-II and others implement.
"""
from dataclasses import dataclass, field
from typing import List, Optional, Callable
import numpy as np


@dataclass
class Individual:
    """Represents one solution in the population."""
    x: np.ndarray           # Decision variables
    f: np.ndarray           # Objective values
    g: np.ndarray           # Constraint violations (g <= 0 feasible)
    rank: int = 0
    crowding_distance: float = 0.0
    feasible: bool = True
    total_violation: float = 0.0

    def dominates(self, other: 'Individual') -> bool:
        """Pareto dominance. Constraints handled via CDP."""
        if self.feasible and not other.feasible:
            return True
        if not self.feasible and other.feasible:
            return False
        if not self.feasible and not other.feasible:
            return self.total_violation < other.total_violation
        # Both feasible: standard Pareto dominance
        return (np.all(self.f <= other.f) and np.any(self.f < other.f))


@dataclass
class AlgorithmConfig:
    """Hyperparameters shared by all DE-based algorithms."""
    pop_size: int = 100
    max_gen: int = 500
    F: float = 0.5              # DE scaling factor
    CR: float = 0.9             # DE crossover rate
    seed: Optional[int] = None
    pca_interval: int = 5       # Apply PCA every N generations
    pca_components: int = 0     # 0 = auto (use all, but project on top-k)
    archive_size: int = 100     # External archive for HECO-PDE
    # MOEA/D parameters
    n_neighbors: int = 10
    # Constraint handling
    epsilon_0: float = 1e-4     # Initial epsilon for epsilon-constraint


@dataclass
class GenerationSnapshot:
    """Data sent to frontend per generation via WebSocket."""
    generation: int
    population: List[dict]           # [{x, f, g, feasible, rank}]
    pareto_front: List[dict]         # Non-dominated feasible solutions
    metrics: dict                    # HV, IGD, GD, spread, etc.
    pca_info: Optional[dict] = None  # Eigenvalues, explained variance
    algorithm: str = ''


class BaseOptimizer:
    """Abstract base for all optimizers. Subclasses implement _run_generation."""

    def __init__(self, problem, config: AlgorithmConfig):
        self.problem = problem
        self.config = config
        self.rng = np.random.default_rng(config.seed)
        self.population: List[Individual] = []
        self.archive: List[Individual] = []
        self.generation = 0
        self.history: List[GenerationSnapshot] = []

    def initialize(self) -> List[Individual]:
        """Latin Hypercube Sampling initialization."""
        lb, ub = self.problem.bounds
        n, d = self.config.pop_size, len(lb)
        # LHS: stratified random sampling
        pop = np.zeros((n, d))
        for j in range(d):
            perm = self.rng.permutation(n)
            pop[:, j] = (perm + self.rng.random(n)) / n
            pop[:, j] = lb[j] + pop[:, j] * (ub[j] - lb[j])
        individuals = []
        for i in range(n):
            ind = self._evaluate(pop[i])
            individuals.append(ind)
        return individuals

    def _evaluate(self, x: np.ndarray) -> Individual:
        """Evaluate objectives and constraints for a decision vector."""
        x = np.clip(x, *self.problem.bounds)
        f = np.array(self.problem.objectives(x), dtype=float)
        g = np.array(self.problem.constraints(x), dtype=float)
        total_v = float(np.sum(np.maximum(g, 0.0)))
        feasible = total_v <= 1e-10
        return Individual(x=x.copy(), f=f, g=g, feasible=feasible,
                          total_violation=total_v)

    def _repair(self, x: np.ndarray) -> np.ndarray:
        """Clamp to bounds."""
        lb, ub = self.problem.bounds
        return np.clip(x, lb, ub)

    def fast_nondominated_sort(self, pop: List[Individual]) -> List[List[Individual]]:
        """
        NSGA-II fast non-dominated sort.
        Returns list of fronts (F1, F2, ...).
        Constraint dominance principle: feasible > infeasible.
        """
        n = len(pop)
        S = [[] for _ in range(n)]   # dominated set
        n_dom = [0] * n               # domination counter
        fronts = [[]]

        for p in range(n):
            for q in range(n):
                if p == q:
                    continue
                if pop[p].dominates(pop[q]):
                    S[p].append(q)
                elif pop[q].dominates(pop[p]):
                    n_dom[p] += 1
            if n_dom[p] == 0:
                pop[p].rank = 0
                fronts[0].append(p)

        i = 0
        while fronts[i]:
            next_front = []
            for p in fronts[i]:
                for q in S[p]:
                    n_dom[q] -= 1
                    if n_dom[q] == 0:
                        pop[q].rank = i + 1
                        next_front.append(q)
            i += 1
            fronts.append(next_front)

        fronts.pop()  # remove empty last front
        return [[pop[idx] for idx in front] for front in fronts]

    def crowding_distance_assignment(self, front: List[Individual]):
        """Assign crowding distances to all individuals in a front."""
        n = len(front)
        if n == 0:
            return
        n_obj = len(front[0].f)
        for ind in front:
            ind.crowding_distance = 0.0

        for m in range(n_obj):
            front.sort(key=lambda ind: ind.f[m])
            front[0].crowding_distance = float('inf')
            front[-1].crowding_distance = float('inf')
            fmin, fmax = front[0].f[m], front[-1].f[m]
            denom = fmax - fmin if fmax > fmin else 1e-10
            for i in range(1, n - 1):
                front[i].crowding_distance += (
                    (front[i + 1].f[m] - front[i - 1].f[m]) / denom
                )

    def crowded_comparison(self, a: Individual, b: Individual) -> int:
        """Returns 1 if a is better, -1 if b is better, 0 if equal."""
        if a.rank < b.rank:
            return 1
        if a.rank > b.rank:
            return -1
        if a.crowding_distance > b.crowding_distance:
            return 1
        if a.crowding_distance < b.crowding_distance:
            return -1
        return 0

    def get_pareto_front(self, pop: List[Individual]) -> List[Individual]:
        """Return feasible non-dominated solutions."""
        fronts = self.fast_nondominated_sort(pop)
        return [ind for ind in fronts[0] if ind.feasible] if fronts else []

    def snapshot(self, alg_name: str, metrics: dict,
                 pca_info: Optional[dict] = None) -> GenerationSnapshot:
        """Build a GenerationSnapshot from current population."""
        pareto = self.get_pareto_front(self.population)
        return GenerationSnapshot(
            generation=self.generation,
            population=[{
                'x': ind.x.tolist(),
                'f': ind.f.tolist(),
                'g': ind.g.tolist(),
                'feasible': ind.feasible,
                'rank': ind.rank,
                'total_violation': ind.total_violation,
            } for ind in self.population],
            pareto_front=[{
                'x': ind.x.tolist(),
                'f': ind.f.tolist(),
            } for ind in pareto],
            metrics=metrics,
            pca_info=pca_info,
            algorithm=alg_name,
        )
