"""
NSGA-II: Non-dominated Sorting Genetic Algorithm II
Classic reference algorithm for comparison with PMODE/HECO-PDE.
Uses SBX crossover and polynomial mutation (standard EA operators).
"""
import numpy as np
from typing import List, Generator
from .base import Individual, AlgorithmConfig, BaseOptimizer, GenerationSnapshot
from .metrics import compute_hypervolume, compute_igd, compute_gd, compute_spread


class NSGA2(BaseOptimizer):
    """
    Classic NSGA-II implementation.
    Operators: SBX crossover + polynomial mutation.
    Used as comparison baseline against PMODE and HECO-PDE.
    """
    ALG_NAME = 'NSGA-II'

    def __init__(self, problem, config: AlgorithmConfig):
        super().__init__(problem, config)
        self.eta_c = 20.0   # SBX distribution index
        self.eta_m = 20.0   # Polynomial mutation distribution index

    def run(self, callback=None) -> Generator[GenerationSnapshot, None, None]:
        self.population = self.initialize()
        fronts = self.fast_nondominated_sort(self.population)
        for front in fronts:
            self.crowding_distance_assignment(front)

        for gen in range(self.config.max_gen):
            self.generation = gen
            offspring = self._make_offspring()
            combined = self.population + offspring
            fronts = self.fast_nondominated_sort(combined)
            for front in fronts:
                self.crowding_distance_assignment(front)
            self.population = self._select_next(fronts, self.config.pop_size)

            metrics = self._compute_metrics()
            snap = self.snapshot(self.ALG_NAME, metrics)
            self.history.append(snap)
            if callback:
                callback(snap)
            yield snap

    def _tournament_select(self) -> Individual:
        n = len(self.population)
        i, j = self.rng.integers(0, n, size=2)
        a, b = self.population[i], self.population[j]
        cmp = self.crowded_comparison(a, b)
        return a if cmp >= 0 else b

    def _sbx_crossover(self, p1: np.ndarray, p2: np.ndarray) -> tuple:
        lb, ub = self.problem.bounds
        d = len(p1)
        c1, c2 = p1.copy(), p2.copy()
        for k in range(d):
            if self.rng.random() <= 0.5:
                if abs(p2[k] - p1[k]) > 1e-14:
                    y1, y2 = min(p1[k], p2[k]), max(p1[k], p2[k])
                    beta_q = self._sbx_beta(y1, y2, lb[k], ub[k])
                    c1[k] = 0.5 * ((y1 + y2) - beta_q * (y2 - y1))
                    c2[k] = 0.5 * ((y1 + y2) + beta_q * (y2 - y1))
                    c1[k] = np.clip(c1[k], lb[k], ub[k])
                    c2[k] = np.clip(c2[k], lb[k], ub[k])
        return c1, c2

    def _sbx_beta(self, y1: float, y2: float, lb: float, ub: float) -> float:
        u = self.rng.random()
        beta = 1 + 2 * min(y1 - lb, ub - y2) / (y2 - y1 + 1e-14)
        alpha = 2 - beta ** (-(self.eta_c + 1))
        if u <= 1 / alpha:
            return (u * alpha) ** (1 / (self.eta_c + 1))
        return (1 / (2 - u * alpha)) ** (1 / (self.eta_c + 1))

    def _polynomial_mutation(self, x: np.ndarray) -> np.ndarray:
        lb, ub = self.problem.bounds
        d = len(x)
        x = x.copy()
        prob = 1.0 / d
        for k in range(d):
            if self.rng.random() < prob:
                u = self.rng.random()
                delta = ub[k] - lb[k]
                if u < 0.5:
                    delta_q = (2 * u) ** (1 / (self.eta_m + 1)) - 1
                else:
                    delta_q = 1 - (2 * (1 - u)) ** (1 / (self.eta_m + 1))
                x[k] = np.clip(x[k] + delta_q * delta, lb[k], ub[k])
        return x

    def _make_offspring(self) -> List[Individual]:
        n = self.config.pop_size
        offspring = []
        while len(offspring) < n:
            p1 = self._tournament_select()
            p2 = self._tournament_select()
            c1_x, c2_x = self._sbx_crossover(p1.x, p2.x)
            c1_x = self._polynomial_mutation(c1_x)
            c2_x = self._polynomial_mutation(c2_x)
            offspring.append(self._evaluate(c1_x))
            if len(offspring) < n:
                offspring.append(self._evaluate(c2_x))
        return offspring[:n]

    def _select_next(self, fronts, n):
        selected = []
        for front in fronts:
            if len(selected) + len(front) <= n:
                selected.extend(front)
            else:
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
            return {'hypervolume': 0.0, 'n_pareto': 0, 'n_feasible': 0}
        pf_arr = np.array([ind.f for ind in pareto])
        n_feasible = sum(1 for ind in self.population if ind.feasible)
        ref_point = getattr(self.problem, 'reference_point', None)
        hv = (compute_hypervolume(pf_arr, np.array(ref_point))
              if ref_point is not None else 0.0)
        true_pf = getattr(self.problem, 'true_pareto_front', lambda: None)()
        igd = compute_igd(pf_arr, true_pf) if true_pf is not None else None
        gd = compute_gd(pf_arr, true_pf) if true_pf is not None else None
        spread = compute_spread(pf_arr) if len(pf_arr) > 2 else None
        return {
            'hypervolume': float(hv),
            'n_pareto': len(pareto),
            'n_feasible': n_feasible,
            'avg_violation': float(np.mean([i.total_violation for i in self.population])),
            'igd': float(igd) if igd is not None else None,
            'gd': float(gd) if gd is not None else None,
            'spread': float(spread) if spread is not None else None,
        }


NSGA2_REGISTRY = {'NSGA-II': NSGA2}
