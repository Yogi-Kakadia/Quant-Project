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


NSGA2_REGISTRY = {'NSGA-II': NSGA2}
