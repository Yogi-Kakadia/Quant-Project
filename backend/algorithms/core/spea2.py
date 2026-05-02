import numpy as np
from typing import List, Optional
from .base import BaseOptimizer, Individual, AlgorithmConfig, GenerationSnapshot

class SPEA2(BaseOptimizer):
    """
    Strength Pareto Evolutionary Algorithm 2 (SPEA2).
    Uses strength-based fitness assignment and fine-grained density estimation.
    """

    def __init__(self, problem, config: AlgorithmConfig):
        super().__init__(problem, config)
        self.archive_size = config.archive_size
        self.k = int(np.sqrt(config.pop_size + self.archive_size))

    def run(self):
        self.population = self.initialize()
        self.archive = [] # Archive starts empty
        
        while self.generation < self.config.max_gen:
            # 1. Combine population and archive
            union = self.population + self.archive
            
            # 2. Fitness Assignment
            self._fitness_assignment(union)
            
            # 3. Environmental Selection (Archive Update)
            self.archive = self._environmental_selection(union)
            
            # 4. Mating Selection (Tournament)
            mating_pool = self._mating_selection(self.archive)
            
            # 5. Variation (Crossover + Mutation)
            self.population = self._variation(mating_pool)
            
            # Record history
            metrics = {'n_pareto': len(self.get_pareto_front(self.archive))}
            snap = self.snapshot("SPEA2", metrics)
            self.history.append(snap)
            yield snap
            
            self.generation += 1

    def _fitness_assignment(self, union: List[Individual]):
        n = len(union)
        
        # Strength S(i): number of individuals i dominates
        strength = np.zeros(n)
        for i in range(n):
            for j in range(n):
                if i != j and union[i].dominates(union[j]):
                    strength[i] += 1
        
        # Raw Fitness R(i): sum of strengths of individuals that dominate i
        raw_fitness = np.zeros(n)
        for i in range(n):
            for j in range(n):
                if i != j and union[j].dominates(union[i]):
                    raw_fitness[i] += strength[j]
        
        # Density Estimation D(i): based on k-th nearest neighbor
        # Calculate distance matrix in objective space
        objs = np.array([ind.f for ind in union])
        dist_matrix = np.linalg.norm(objs[:, np.newaxis] - objs[np.newaxis, :], axis=2)
        
        # Sort distances for each individual
        sorted_dists = np.sort(dist_matrix, axis=1)
        # D(i) = 1 / (d_k + 2) where d_k is distance to k-th nearest neighbor
        density = 1.0 / (sorted_dists[:, self.k] + 2.0)
        
        # Total Fitness F(i) = R(i) + D(i)
        # Note: In SPEA2, lower fitness is better (0 = non-dominated)
        for i in range(n):
            union[i].fitness = raw_fitness[i] + density[i]
            # Map fitness to rank for base class compatibility (lower rank is better)
            union[i].rank = int(raw_fitness[i])

    def _environmental_selection(self, union: List[Individual]) -> List[Individual]:
        # 1. Select all non-dominated individuals (fitness < 1)
        next_archive = [ind for ind in union if ind.fitness < 1.0]
        
        if len(next_archive) < self.archive_size:
            # 2. Fill with best remaining individuals
            union.sort(key=lambda x: x.fitness)
            remaining = [ind for ind in union if ind.fitness >= 1.0]
            next_archive += remaining[:(self.archive_size - len(next_archive))]
        elif len(next_archive) > self.archive_size:
            # 3. Truncate using nearest neighbor heuristic
            next_archive = self._truncate(next_archive)
            
        return next_archive

    def _truncate(self, archive: List[Individual]) -> List[Individual]:
        while len(archive) > self.archive_size:
            # Calculate distance matrix
            objs = np.array([ind.f for ind in archive])
            dist_matrix = np.linalg.norm(objs[:, np.newaxis] - objs[np.newaxis, :], axis=2)
            np.fill_diagonal(dist_matrix, np.inf)
            
            # Find individual with smallest k-th nearest neighbor distance
            # We check k=1, then k=2, etc. until a tie is broken
            to_remove = -1
            for k in range(1, len(archive)):
                sorted_dists = np.sort(dist_matrix, axis=1)
                min_dist = np.min(sorted_dists[:, k-1])
                indices = np.where(sorted_dists[:, k-1] == min_dist)[0]
                
                if len(indices) == 1:
                    to_remove = indices[0]
                    break
                # If tie, proceed to next k
            
            if to_remove == -1: to_remove = 0 # Fallback
            archive.pop(to_remove)
            
        return archive

    def _mating_selection(self, archive: List[Individual]) -> List[Individual]:
        pool = []
        for _ in range(self.config.pop_size):
            # Binary tournament selection
            candidates = self.rng.choice(archive, 2, replace=False)
            if candidates[0].fitness < candidates[1].fitness:
                pool.append(candidates[0])
            else:
                pool.append(candidates[1])
        return pool

    def _variation(self, pool: List[Individual]) -> List[Individual]:
        # Use standard DE variation for simplicity (or SBX/Polynomial Mutation)
        # Here we'll use a simple blend crossover + polynomial mutation
        new_pop = []
        for i in range(len(pool)):
            p1 = pool[i]
            p2 = pool[self.rng.integers(len(pool))]
            
            # Simulated Binary Crossover (SBX) or similar
            # For now, let's use a simple arithmetic crossover
            x_child = self.rng.random() * p1.x + (1 - self.rng.random()) * p2.x
            
            # Polynomial Mutation (simplified)
            if self.rng.random() < 0.1:
                x_child += self.rng.normal(0, 0.1, size=len(x_child))
                
            new_pop.append(self._evaluate(x_child))
        return new_pop
