"""
PMODE: PCA-enhanced Multi-Objective Differential Evolution
HECO-PDE: Hybrid Evolutionary Constrained Optimization with PCA-DE

Based on:
  Huang, W., Xu, T., Li, K., He, J. (2019)
  "Multiobjective Differential Evolution Enhanced with Principle Component
  Analysis for Constrained Optimization"
  Swarm and Evolutionary Computation, Elsevier.

Key innovation: PCA-projection operator
  1. Apply PCA to current population X
  2. Extract principal components (eigenvectors of covariance matrix)
  3. Mutant vector v' is projected onto the top-k PC subspace, then
     added back: ensures mutation aligns with population's main variation axes
  4. This guides search along promising directions and reduces redundant
     exploration in low-variance dimensions
"""
import numpy as np
from sklearn.decomposition import PCA
from typing import List, Optional, Tuple, Generator
from .base import Individual, AlgorithmConfig, BaseOptimizer, GenerationSnapshot
from .metrics import compute_hypervolume, compute_igd, compute_gd, compute_spread


# ---------------------------------------------------------------------------
# PCA Projection Operator
# ---------------------------------------------------------------------------

class PCAProjector:
    """
    Maintains a fitted PCA on the current population and provides
    the PCA-projection mutation operator.
    """
    def __init__(self, n_components: Optional[int] = None):
        self.n_components = n_components
        self.pca: Optional[PCA] = None
        self.mean_: Optional[np.ndarray] = None
        self.components_: Optional[np.ndarray] = None
        self.explained_variance_ratio_: Optional[np.ndarray] = None

    def fit(self, population: List[Individual]):
        """Fit PCA on the decision variable matrix of the population."""
        X = np.array([ind.x for ind in population])
        n, d = X.shape
        k = self.n_components if self.n_components else min(n - 1, d)
        k = max(1, k)
        self.pca = PCA(n_components=k)
        self.pca.fit(X)
        self.mean_ = self.pca.mean_
        self.components_ = self.pca.components_   # shape (k, d)
        self.explained_variance_ratio_ = self.pca.explained_variance_ratio_

    def project(self, v: np.ndarray) -> np.ndarray:
        """
        Project mutation vector v onto PCA subspace.
        v' = mean + PC_subspace * (v - mean)
        This aligns the mutation with population's principal directions.
        """
        if self.components_ is None:
            return v
        diff = v - self.mean_
        # Project onto PC subspace and reconstruct
        coords = self.components_ @ diff              # (k,)
        projected = self.mean_ + self.components_.T @ coords  # (d,)
        return projected

    def pca_guided_mutation(self, x_r1: np.ndarray, x_r2: np.ndarray,
                             x_r3: np.ndarray, F: float,
                             rng: np.random.Generator) -> np.ndarray:
        """
        PCA-enhanced DE/rand/1 mutation:
          v_standard = x_r1 + F * (x_r2 - x_r3)
          v_pca      = project(v_standard)
          v_final    = blend of v_standard and v_pca (equal weight here)
        """
        v_standard = x_r1 + F * (x_r2 - x_r3)
        if self.components_ is None:
            return v_standard
        v_pca = self.project(v_standard)
        # Blend: 50% standard DE, 50% PCA-projected
        alpha = 0.5
        return alpha * v_standard + (1 - alpha) * v_pca

    def get_info(self) -> dict:
        if self.pca is None:
            return {}
        return {
            'explained_variance_ratio': self.explained_variance_ratio_.tolist(),
            'n_components': int(self.components_.shape[0]),
            'total_variance_explained': float(self.explained_variance_ratio_.sum()),
            'components_shape': list(self.components_.shape),
        }


# ---------------------------------------------------------------------------
# PMODE: PCA Multi-Objective Differential Evolution
# Dominance-based selection (NSGA-II style)
# ---------------------------------------------------------------------------

class PMODE(BaseOptimizer):
    """
    PMODE: PCA-enhanced Multi-Objective DE with NSGA-II selection.

    Per-generation steps:
      1. For each individual i:
         a. Select 3 distinct random indices r1, r2, r3 != i
         b. Mutant: v = PCA_mutation(x_r1, x_r2, x_r3, F)
         c. Trial:  u = binomial_crossover(x_i, v, CR)
         d. Repair: clip u to bounds
         e. Evaluate u
      2. Combine parent + offspring (2N pool)
      3. NSGA-II non-dominated sort + crowding distance
      4. Select top N by (rank, crowding_distance)
      5. Every pca_interval generations: refit PCA on selected population
    """
    ALG_NAME = 'PMODE'

    def __init__(self, problem, config: AlgorithmConfig):
        super().__init__(problem, config)
        self.projector = PCAProjector(config.pca_components or None)

    def run(self, callback=None) -> Generator[GenerationSnapshot, None, None]:
        self.population = self.initialize()
        self.projector.fit(self.population)

        for gen in range(self.config.max_gen):
            self.generation = gen

            # Refit PCA periodically
            if gen % self.config.pca_interval == 0:
                self.projector.fit(self.population)

            offspring = self._generate_offspring()
            combined = self.population + offspring
            fronts = self.fast_nondominated_sort(combined)
            for front in fronts:
                self.crowding_distance_assignment(front)

            # Select next generation
            self.population = self._select_next(fronts, self.config.pop_size)

            metrics = self._compute_metrics()
            pca_info = self.projector.get_info()
            snap = self.snapshot(self.ALG_NAME, metrics, pca_info)
            self.history.append(snap)

            if callback:
                callback(snap)
            yield snap

    def _generate_offspring(self) -> List[Individual]:
        pop = self.population
        n = len(pop)
        offspring = []
        for i in range(n):
            # Tournament selection for r1, r2, r3
            idxs = list(range(n))
            idxs.remove(i)
            r1, r2, r3 = self.rng.choice(idxs, size=3, replace=False)

            if self.projector.components_ is not None:
                v = self.projector.pca_guided_mutation(
                    pop[r1].x, pop[r2].x, pop[r3].x,
                    self.config.F, self.rng
                )
            else:
                v = pop[r1].x + self.config.F * (pop[r2].x - pop[r3].x)

            u = self._binomial_crossover(pop[i].x, v)
            u = self._repair(u)
            offspring.append(self._evaluate(u))
        return offspring

    def _binomial_crossover(self, x: np.ndarray, v: np.ndarray) -> np.ndarray:
        d = len(x)
        mask = self.rng.random(d) < self.config.CR
        jrand = self.rng.integers(0, d)
        mask[jrand] = True
        return np.where(mask, v, x)

    def _select_next(self, fronts: List[List[Individual]],
                     n: int) -> List[Individual]:
        selected = []
        for front in fronts:
            if len(selected) + len(front) <= n:
                selected.extend(front)
            else:
                # Fill remaining slots by crowding distance (descending)
                remaining = n - len(selected)
                front_sorted = sorted(front,
                                      key=lambda ind: ind.crowding_distance,
                                      reverse=True)
                selected.extend(front_sorted[:remaining])
                break
        return selected

    def _compute_metrics(self) -> dict:
        pareto = self.get_pareto_front(self.population)
        if not pareto:
            return {'hypervolume': 0.0, 'n_pareto': 0,
                    'n_feasible': 0, 'avg_violation': 0.0}
        pf_arr = np.array([ind.f for ind in pareto])
        n_feasible = sum(1 for ind in self.population if ind.feasible)
        violations = [ind.total_violation for ind in self.population
                      if not ind.feasible]
        avg_viol = float(np.mean(violations)) if violations else 0.0

        ref_point = None
        if hasattr(self.problem, 'reference_point'):
            ref_point = np.array(self.problem.reference_point)

        hv = compute_hypervolume(pf_arr, ref_point) if ref_point is not None else 0.0

        true_pf = None
        if hasattr(self.problem, 'true_pareto_front'):
            true_pf = self.problem.true_pareto_front()

        igd = compute_igd(pf_arr, true_pf) if true_pf is not None else None
        gd = compute_gd(pf_arr, true_pf) if true_pf is not None else None
        spread = compute_spread(pf_arr) if len(pf_arr) > 2 else None

        return {
            'hypervolume': float(hv),
            'n_pareto': len(pareto),
            'n_feasible': n_feasible,
            'avg_violation': avg_viol,
            'igd': float(igd) if igd is not None else None,
            'gd': float(gd) if gd is not None else None,
            'spread': float(spread) if spread is not None else None,
        }


# ---------------------------------------------------------------------------
# HECO-PDE: Hybrid Evolutionary Constrained Optimization with PCA-DE
# Decomposition-based (MOEA/D style) — ranked #1 at CEC 2018
# ---------------------------------------------------------------------------

class HECPDE(BaseOptimizer):
    """
    HECO-PDE: Decomposes objective space using weight vectors (Tchebycheff
    scalarization), maintains a population of N subproblems, uses PCA-enhanced
    DE mutation, external archive, and epsilon-constraint handling.

    Steps per generation:
      1. Every pca_interval gens: refit PCA
      2. For each subproblem i:
         a. Select parents from neighborhood N(i)
         b. PCA-guided DE mutation + crossover
         c. Evaluate offspring
         d. Update neighbors if offspring improves their scalarized value
         e. Update external archive (Pareto non-dominated solutions)
      3. Epsilon update schedule for constraint relaxation
    """
    ALG_NAME = 'HECO-PDE'

    def __init__(self, problem, config: AlgorithmConfig):
        super().__init__(problem, config)
        self.projector = PCAProjector(config.pca_components or None)
        self.n_obj = problem.n_objectives
        self.weight_vectors = self._generate_weight_vectors()
        self.neighbors = self._compute_neighbors()
        self.ideal_point = np.full(self.n_obj, np.inf)
        self.epsilon = config.epsilon_0
        self.gen_count = 0

    def _generate_weight_vectors(self) -> np.ndarray:
        """Uniform weight vectors using Das & Dennis method."""
        n = self.config.pop_size
        m = self.n_obj
        if m == 2:
            lambdas = np.linspace(0, 1, n)
            W = np.column_stack([lambdas, 1 - lambdas])
        elif m == 3:
            # Approximate uniform distribution on simplex
            W = self._simplex_lattice(n, m)
        else:
            W = self.rng.dirichlet(np.ones(m), size=n)
        W = W / (W.sum(axis=1, keepdims=True) + 1e-10)
        return W

    def _simplex_lattice(self, n: int, m: int) -> np.ndarray:
        """Generate approximately n weight vectors on m-simplex."""
        H = max(1, int(round((n * np.math.factorial(m - 1)) ** (1 / (m - 1)) - 1)))
        vectors = []
        def recurse(remaining, depth, current):
            if depth == m - 1:
                vectors.append(current + [remaining / H])
                return
            for k in range(remaining + 1):
                recurse(remaining - k, depth + 1, current + [k / H])
        recurse(H, 0, [])
        W = np.array(vectors)
        # Subsample or pad to exactly n
        if len(W) > n:
            idx = np.linspace(0, len(W) - 1, n, dtype=int)
            W = W[idx]
        elif len(W) < n:
            extra = self.rng.dirichlet(np.ones(m), size=n - len(W))
            W = np.vstack([W, extra])
        return W

    def _compute_neighbors(self) -> List[List[int]]:
        """For each weight vector find k nearest neighbors by Euclidean distance."""
        W = self.weight_vectors
        n, k = len(W), min(self.config.n_neighbors, len(W))
        neighbors = []
        for i in range(n):
            dists = np.linalg.norm(W - W[i], axis=1)
            neighbors.append(list(np.argsort(dists)[1:k + 1]))
        return neighbors

    def _tchebycheff(self, f: np.ndarray, w: np.ndarray) -> float:
        """Tchebycheff scalarization: max_j { w_j * |f_j - z*_j| }"""
        return float(np.max(w * np.abs(f - self.ideal_point)))

    def _update_ideal(self, ind: Individual):
        self.ideal_point = np.minimum(self.ideal_point, ind.f)

    def _update_archive(self, ind: Individual):
        """Maintain non-dominated external archive of feasible solutions."""
        if not ind.feasible:
            return
        to_remove = []
        for i, arch_ind in enumerate(self.archive):
            if arch_ind.dominates(ind):
                return
            if ind.dominates(arch_ind):
                to_remove.append(i)
        for i in reversed(to_remove):
            self.archive.pop(i)
        self.archive.append(ind)
        # Trim archive if over capacity
        if len(self.archive) > self.config.archive_size:
            self._trim_archive()

    def _trim_archive(self):
        """Remove most crowded archive member to maintain size."""
        self.crowding_distance_assignment(self.archive)
        self.archive.sort(key=lambda ind: ind.crowding_distance)
        self.archive.pop(0)

    def _epsilon_update(self):
        """Gradually tighten epsilon constraint relaxation."""
        tc = 0.05 * self.config.max_gen  # 5% of generations
        if self.gen_count < tc:
            ratio = self.gen_count / tc
            self.epsilon = self.config.epsilon_0 * (1 - ratio) ** 2
        else:
            self.epsilon = 0.0

    def _is_epsilon_feasible(self, ind: Individual) -> bool:
        return ind.total_violation <= self.epsilon

    def run(self, callback=None) -> Generator[GenerationSnapshot, None, None]:
        self.population = self.initialize()
        for ind in self.population:
            self._update_ideal(ind)
            self._update_archive(ind)
        self.projector.fit(self.population)

        for gen in range(self.config.max_gen):
            self.generation = gen
            self.gen_count = gen
            self._epsilon_update()

            if gen % self.config.pca_interval == 0:
                self.projector.fit(self.population)

            for i in range(len(self.population)):
                # Select parents from neighborhood
                nbrs = self.neighbors[i]
                parents_idx = self.rng.choice(nbrs, size=min(3, len(nbrs)),
                                               replace=False)
                p1, p2, p3 = (self.population[j] for j in parents_idx[:3])

                # PCA-guided mutation
                if self.projector.components_ is not None:
                    v = self.projector.pca_guided_mutation(
                        p1.x, p2.x, p3.x, self.config.F, self.rng)
                else:
                    v = p1.x + self.config.F * (p2.x - p3.x)

                u = self._binomial_crossover(self.population[i].x, v)
                u = self._repair(u)
                offspring = self._evaluate(u)
                self._update_ideal(offspring)
                self._update_archive(offspring)

                # Update neighborhood
                for j in nbrs:
                    w_j = self.weight_vectors[j]
                    if (self._tchebycheff(offspring.f, w_j) <=
                            self._tchebycheff(self.population[j].f, w_j) and
                            self._is_epsilon_feasible(offspring)):
                        self.population[j] = offspring

            metrics = self._compute_metrics()
            pca_info = self.projector.get_info()
            snap = self.snapshot(self.ALG_NAME, metrics, pca_info)
            snap.pareto_front = [{'x': a.x.tolist(), 'f': a.f.tolist()}
                                  for a in self.archive]
            self.history.append(snap)
            if callback:
                callback(snap)
            yield snap

    def _binomial_crossover(self, x: np.ndarray, v: np.ndarray) -> np.ndarray:
        d = len(x)
        mask = self.rng.random(d) < self.config.CR
        jrand = self.rng.integers(0, d)
        mask[jrand] = True
        return np.where(mask, v, x)

    def _compute_metrics(self) -> dict:
        pareto = [ind for ind in self.archive if ind.feasible]
        if not pareto:
            pareto = self.get_pareto_front(self.population)
        n_feasible = sum(1 for ind in self.population if ind.feasible)
        violations = [ind.total_violation for ind in self.population
                      if not ind.feasible]
        avg_viol = float(np.mean(violations)) if violations else 0.0

        pf_arr = np.array([ind.f for ind in pareto]) if pareto else np.array([])
        ref_point = getattr(self.problem, 'reference_point', None)
        hv = (compute_hypervolume(pf_arr, np.array(ref_point))
              if ref_point is not None and len(pf_arr) > 0 else 0.0)

        true_pf = None
        if hasattr(self.problem, 'true_pareto_front'):
            true_pf = self.problem.true_pareto_front()

        igd = compute_igd(pf_arr, true_pf) if true_pf is not None and len(pf_arr) > 0 else None
        gd = compute_gd(pf_arr, true_pf) if true_pf is not None and len(pf_arr) > 0 else None
        spread = compute_spread(pf_arr) if len(pf_arr) > 2 else None

        return {
            'hypervolume': float(hv),
            'n_pareto': len(pareto),
            'n_feasible': n_feasible,
            'avg_violation': avg_viol,
            'epsilon': float(self.epsilon),
            'igd': float(igd) if igd is not None else None,
            'gd': float(gd) if gd is not None else None,
            'spread': float(spread) if spread is not None else None,
        }


# ---------------------------------------------------------------------------
# Standard MODE (without PCA) — baseline for comparison
# ---------------------------------------------------------------------------

class MODE(PMODE):
    """Standard Multi-Objective Differential Evolution (no PCA).
    Uses plain DE/rand/1 mutation. Serves as the baseline comparison."""
    ALG_NAME = 'MODE'

    def _generate_offspring(self) -> List[Individual]:
        pop = self.population
        n = len(pop)
        offspring = []
        for i in range(n):
            idxs = list(range(n))
            idxs.remove(i)
            r1, r2, r3 = self.rng.choice(idxs, size=3, replace=False)
            # Standard DE/rand/1 — NO PCA
            v = pop[r1].x + self.config.F * (pop[r2].x - pop[r3].x)
            u = self._binomial_crossover(pop[i].x, v)
            u = self._repair(u)
            offspring.append(self._evaluate(u))
        return offspring


# ---------------------------------------------------------------------------
# Registry
# ---------------------------------------------------------------------------

ALGORITHM_REGISTRY = {
    'PMODE': PMODE,
    'HECO-PDE': HECPDE,
    'MODE': MODE,
}


def get_algorithm(name: str, problem, config: AlgorithmConfig):
    if name not in ALGORITHM_REGISTRY:
        raise ValueError(f"Unknown algorithm: {name}. "
                         f"Available: {list(ALGORITHM_REGISTRY.keys())}")
    return ALGORITHM_REGISTRY[name](problem, config)
