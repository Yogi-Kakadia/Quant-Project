import numpy as np
from typing import List, Optional
from scipy.stats import cauchy
from .base import BaseOptimizer, Individual, AlgorithmConfig, GenerationSnapshot

class JADE(BaseOptimizer):
    """
    JADE: Adaptive Differential Evolution with Optional External Archive.
    Implemented as a multi-objective optimizer using NSGA-II selection.
    """

    def __init__(self, problem, config: AlgorithmConfig):
        super().__init__(problem, config)
        self.mu_f = 0.5
        self.mu_cr = 0.5
        self.p = 0.05 # p-best ratio
        self.c = 0.1  # adaptation constant
        self.archive_jade: List[Individual] = [] # JADE specific archive for mutation

    def run(self):
        self.population = self.initialize()
        
        while self.generation < self.config.max_gen:
            successful_f = []
            successful_cr = []
            
            # 1. Generate parameters for each individual
            cr_vals = self.rng.normal(self.mu_cr, 0.1, self.config.pop_size)
            cr_vals = np.clip(cr_vals, 0, 1)
            f_vals = cauchy.rvs(loc=self.mu_f, scale=0.1, size=self.config.pop_size, random_state=self.rng)
            f_vals = np.clip(f_vals, 0, 1)
            # Ensure f > 0
            f_vals[f_vals <= 0] = 0.1
            
            # 2. Mutation & Crossover
            offspring = []
            # Sort population to find p-best individuals
            sorted_pop = sorted(self.population, key=lambda x: x.rank)
            pbest_count = max(2, int(self.p * self.config.pop_size))
            pbest_inds = sorted_pop[:pbest_count]
            
            for i in range(self.config.pop_size):
                # current-to-pbest/1 mutation
                x_i = self.population[i].x
                x_best = self.rng.choice(pbest_inds).x
                
                # Select r1 from population
                r1 = self.rng.choice([ind for j, ind in enumerate(self.population) if j != i])
                # Select r2 from population + archive_jade
                union_p_a = self.population + self.archive_jade
                r2 = self.rng.choice([ind for j, ind in enumerate(union_p_a) if j != i and ind != r1])
                
                # Mutation
                v = x_i + f_vals[i] * (x_best - x_i) + f_vals[i] * (r1.x - r2.x)
                v = self._repair(v)
                
                # Binomial Crossover
                u = x_i.copy()
                j_rand = self.rng.integers(len(x_i))
                for j in range(len(x_i)):
                    if self.rng.random() < cr_vals[i] or j == j_rand:
                        u[j] = v[j]
                
                child = self._evaluate(u)
                
                # 3. Selection (Greedy for JADE, but we use NSGA-II style for MOO)
                # In standard JADE, it's 1-on-1. For MOO, we use the NSGA-II union approach
                # but we track success to update mu_f/mu_cr
                if child.dominates(self.population[i]):
                    successful_f.append(f_vals[i])
                    successful_cr.append(cr_vals[i])
                    # Add replaced parent to archive
                    self.archive_jade.append(self.population[i])
                    if len(self.archive_jade) > self.config.pop_size:
                        self.archive_jade.pop(self.rng.integers(len(self.archive_jade)))
                
                offspring.append(child)
            
            # 4. Environmental Selection (NSGA-II style)
            combined = self.population + offspring
            fronts = self.fast_nondominated_sort(combined)
            new_pop = []
            for front in fronts:
                self.crowding_distance_assignment(front)
                if len(new_pop) + len(front) <= self.config.pop_size:
                    new_pop.extend(front)
                else:
                    front.sort(key=lambda x: x.crowding_distance, reverse=True)
                    new_pop.extend(front[:self.config.pop_size - len(new_pop)])
                    break
            self.population = new_pop
            
            # 5. Update Adaptation Parameters
            if successful_f:
                # mu_cr = (1-c)*mu_cr + c*mean(S_cr)
                self.mu_cr = (1 - self.c) * self.mu_cr + self.c * np.mean(successful_cr)
                # mu_f = (1-c)*mu_f + c*mean_lehmer(S_f)
                lehmer_f = np.sum(np.square(successful_f)) / np.sum(successful_f)
                self.mu_f = (1 - self.c) * self.mu_f + self.c * lehmer_f
            
            # Record history
            metrics = {'n_pareto': len(self.get_pareto_front(self.population))}
            snap = self.snapshot("JADE", metrics)
            self.history.append(snap)
            yield snap
            
            self.generation += 1
