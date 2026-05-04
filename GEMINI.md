# GEMINI.md — Complete Project Blueprint & Action Plan
## PCA-DE Lab: Multiobjective Differential Evolution Enhanced with PCA
### Full-Stack Research Platform — Django + React + PostgreSQL + Redis + WebSockets

---

## Table of Contents

1. [Project Vision & Architecture Overview](#1-project-vision--architecture-overview)
2. [Core Research Paper Analysis — Manoj Thakur](#2-core-research-paper-analysis--manoj-thakur)
3. [Research Paper Library — 49 Papers](#3-research-paper-library--49-papers)
4. [Current System State — Full Audit](#4-current-system-state--full-audit)
5. [Backend Issues & Improvement Plan](#5-backend-issues--improvement-plan)
6. [Frontend Issues & UI/UX Improvement Plan](#6-frontend-issues--uiux-improvement-plan)
7. [Backend + Frontend Integration Plan](#7-backend--frontend-integration-plan)
8. [Database Schema — Full Design](#8-database-schema--full-design)
9. [Algorithm Implementation Roadmap](#9-algorithm-implementation-roadmap)
10. [Stock Market & Portfolio Optimization Module](#10-stock-market--portfolio-optimization-module)
11. [Phase-by-Phase Build Plan](#11-phase-by-phase-build-plan)
12. [UI/UX Design System](#12-uiux-design-system)

---

## 1. Project Vision & Architecture Overview

### What This Is

A **world-class research and simulation platform** implementing the PMODE/HECO-PDE paper (PCA-enhanced multiobjective differential evolution) with full extension into quantitative finance — portfolio optimization, risk management, factor investing, and algorithmic trading strategy selection.

The platform is simultaneously:
- A **scientific benchmarking lab** — run algorithms on 40+ benchmark problems with full statistical analysis
- A **financial optimization engine** — optimize real portfolios using multiobjective DE with PCA on real market data
- A **hyperspectral analysis tool** — band selection for remote sensing using MOO

### Technology Stack

```
Backend:
  Django 4.2 + Django REST Framework    → REST API
  Django Channels 4.1 + Daphne 4.1      → WebSocket streaming
  Celery 5.4 + Redis 5.1                → Async algorithm execution
  PostgreSQL (psycopg2)                 → Primary database
  NumPy / SciPy / scikit-learn          → Algorithm computation
  yfinance                              → Live market data

Frontend:
  React 19.2 + React Router 6.30        → SPA framework
  Redux Toolkit 2.11 + React-Redux 9.2  → State management
  Tailwind CSS 4.2                      → Styling
  Plotly.js 3.5 + Recharts 3.8          → Charts and visualizations
  Axios 1.15                            → HTTP client
  Framer Motion                         → Animations
  react-hot-toast                       → Notifications
```

### System Data Flow

```
User (Browser)
  ↓ HTTP POST /experiments/{id}/add_run/
Django REST API (views.py)
  ↓ Creates AlgorithmRun record → dispatches Celery task
Redis (Celery broker)
  ↓ Delivers task to worker
Celery Worker (algorithms/tasks.py)
  ↓ Instantiates Problem + Algorithm → runs generation loop
Algorithm Core (pca_de.py, nsga2.py, etc.)
  ↓ Yields GenerationSnapshot every generation
Celery Task (continued)
  ↓ Stores Generation in PostgreSQL (every N gens)
  ↓ Sends channel_layer.group_send() to Redis group
Django Channels (consumers/simulation.py)
  ↓ Broadcasts JSON to frontend WebSocket group
Frontend WebSocket Hook (useWebSocket.js)
  ↓ Dispatches Redux actions: updateGeneration / completeRun
Redux simulationSlice
  ↓ State updated → React re-renders
ExperimentDetail.js → RunCard → LiveParetoChart / ConvergenceChart
  ↓ Live visualization in browser
```

### Port Configuration

```
Backend API:      http://localhost:8002/api/
WebSocket:        ws://localhost:8002/ws/simulation/{run_id}/
Frontend Dev:     http://localhost:3000/
Redis:            redis://localhost:6379/0
PostgreSQL:       localhost:5432/pca_de_db
```

---

## 2. Core Research Paper Analysis — Manoj Thakur

### Primary Paper: PMODE / HECO-PDE

**Title:** "A Multiobjective Evolutionary Algorithm Based on Decomposition Enhanced by PCA for Constrained Optimization"
**Author:** Manoj Thakur et al.
**Focus:** PCA-guided differential evolution for constrained multiobjective optimization

---

### 2.1 Problem Statement

Classical multiobjective optimization seeks to find a set of solutions x that simultaneously minimize (or maximize) multiple conflicting objectives subject to constraints:

```
Minimize:    F(x) = [f₁(x), f₂(x), ..., fₘ(x)]
Subject to:  gⱼ(x) ≤ 0,  j = 1, ..., p
             hₖ(x) = 0,  k = 1, ..., q
             xᵢᴸ ≤ xᵢ ≤ xᵢᵁ
```

The **Pareto front** is the set of all non-dominated solutions — no objective can be improved without worsening another.

**Key challenges the paper addresses:**
1. **Premature convergence** — DE mutation can lose diversity early, getting stuck in local optima
2. **Constraint handling** — Most MOEAs struggle with highly constrained spaces (feasible region << search space)
3. **High-dimensional variable spaces** — Standard DE mutation ignores covariance structure, wastes evaluations
4. **Balancing convergence vs. diversity** — Fundamental tension in all MOEAs

---

### 2.2 Core Innovation: PCA-Guided Mutation

The paper's central contribution is the **PCA Projection Operator**:

```
Standard DE mutation:
  v = x_r1 + F * (x_r2 - x_r3)

PCA projection (every k generations):
  1. Compute population mean: μ = mean(X)
  2. Fit PCA on current population X (top-k components)
  3. PC matrix: U = [u₁, u₂, ..., uₖ]  (eigenvectors of covariance)
  4. Project mutation vector:
     v_pca = μ + U · Uᵀ · (v - μ)
  5. Blend standard and PCA:
     v_final = α · v_standard + (1-α) · v_pca   (default α = 0.5)
```

**Why it works:**
- PCA identifies the principal directions of variation in the current population
- Projecting mutation onto these directions keeps offspring in the "shape" of the current Pareto set
- As the population converges, PC directions align with the Pareto front geometry
- This reduces wasted function evaluations in directions perpendicular to the Pareto front

---

### 2.3 PMODE — Dominance-Based Variant

```
Algorithm: PMODE
Input: Problem, N (pop size), max_gen, F (scale factor), CR (crossover rate), 
       pca_interval k, n_components

Initialize:
  Population P = {x₁, ..., xₙ}  (uniform random in bounds)
  Evaluate all objectives and constraints

For gen = 1 to max_gen:
  If gen % k == 0:
    Refit PCA on P

  For each i = 1 to N:
    # Mutation
    Select r1, r2, r3 ∈ {1..N} \ {i}  (distinct)
    v = x_r1 + F * (x_r2 - x_r3)
    v_pca = PCA_project(v, population=P)
    v_final = 0.5*v + 0.5*v_pca
    Clip v_final to bounds

    # Crossover (binomial)
    For j = 1 to D:
      u[j] = v_final[j]  if rand() < CR or j == j_rand
            x_i[j]       otherwise

    # Evaluate trial
    Evaluate u: objectives f(u), constraints g(u)

  # Selection: NSGA-II non-dominated sort + crowding distance
  Combined = P ∪ offspring
  Fronts = fast_non_dominated_sort(Combined)
  P_new = []
  For front in Fronts:
    If |P_new| + |front| ≤ N:
      P_new += front
    Else:
      Sort front by crowding_distance (desc)
      P_new += front[:N - |P_new|]
      Break
  P = P_new

Output: P (final population), Pareto front
```

**Constraint handling (CDP — Constraint Dominance Principle):**
- Feasible solution always dominates infeasible
- Among infeasible: lower total constraint violation wins
- Among feasible: standard Pareto dominance

---

### 2.4 HECO-PDE — Decomposition-Based Variant

```
Algorithm: HECO-PDE
Input: Problem, N (subproblems), max_gen, F, CR, k, T (neighborhood size),
       archive_size A, ε₀ (initial epsilon), τ (tightening speed)

Initialize:
  Weight vectors: W = {w₁, ..., wₙ}  (uniform on simplex)
  Neighborhood: B(i) = T nearest weight vectors to wᵢ
  Population P = {x₁, ..., xₙ}
  Ideal point: z* = [min f₁, ..., min fₘ] across P
  External archive: EP = {}
  ε(0) = ε₀

For gen = 1 to max_gen:
  # Update epsilon (constraint relaxation schedule)
  ε(t) = ε₀ · (1 - t/T_max)^τ

  If gen % k == 0:
    Refit PCA on P

  For each i = 1 to N:
    # Select parents from neighborhood B(i)
    Select r1, r2, r3 from B(i)

    # PCA-guided DE mutation (same as PMODE)
    v = x_r1 + F * (x_r2 - x_r3)
    u = PCA_project_and_crossover(v, x_i, CR)

    # Evaluate
    f_u = objectives(u), g_u = constraints(u)
    violation_u = sum(max(0, g) for g in g_u)

    # Update ideal point
    z* = min(z*, f_u)  (element-wise)

    # Update neighbors
    For j in B(i) (random subset of T):
      If u improves Tchebycheff value of wⱼ (with epsilon constraint):
        P[j] = u

    # Update external archive
    Remove dominated solutions from EP
    If u is non-dominated w.r.t. EP AND feasible:
      Add u to EP
    If |EP| > A: Truncate using crowding distance

Output: EP (external archive of non-dominated feasible solutions)
```

**Tchebycheff aggregation:**
```
g_tch(x | w, z*) = max_{i=1..m} { wᵢ · |fᵢ(x) - z*ᵢ| }
```

**Epsilon update (constraint relaxation):**
```
ε(t) = ε₀ · (1 - t/T_max)^τ
- t=0: ε = ε₀ (loose constraints, good for exploration)
- t→T_max: ε → 0 (strict feasibility for final solutions)
```

---

### 2.5 Benchmark Problems Used in Paper

The paper validates PMODE and HECO-PDE on:

**Unconstrained (ZDT suite):**
- ZDT1: Convex Pareto front, linear first objective
- ZDT2: Non-convex Pareto front
- ZDT3: Disconnected Pareto front (5 segments)
- ZDT4: Multi-modal landscape (many local Pareto sets)
- ZDT6: Non-uniform distribution, concave front

**Constrained (CEC 2017 CMOP suite):**
- CMOP1–CMOP9: Various constraint complexities (small feasible region, tight equality constraints)
- DC-DTLZ variants: Scalable constrained problems

**Engineering problems:**
- Welded Beam Design: 4 variables, 2 objectives, 7 constraints
- Pressure Vessel Design: 4 variables, 2 objectives, 4 constraints
- Speed Reducer Design: 7 variables, 2 objectives, 11 constraints
- Car Side-Impact Problem: 7 variables, 3 objectives, 11 constraints

---

### 2.6 Performance Metrics Used

| Metric | Formula | What It Measures |
|--------|---------|-----------------|
| **Hypervolume (HV)** | Volume of objective space dominated by front + reference point | Overall quality (convergence + diversity) |
| **IGD** | Average distance from true Pareto set to approximation | How well true front is approximated |
| **GD** | Average distance from approximation to true Pareto set | Convergence quality |
| **Spread (Δ)** | Distribution uniformity along front | Diversity |
| **Spacing** | Variance of nearest-neighbor distances | Evenness |
| **C-Metric** | C(A,B) = fraction of B dominated by A | Relative algorithm comparison |

**Statistical testing:**
- Wilcoxon rank-sum test (p < 0.05) to determine significant differences
- 30 independent runs per algorithm per problem
- Mean ± std deviation reported

---

### 2.7 Key Results & Conclusions

1. **HECO-PDE > PMODE** on constrained problems (epsilon relaxation critical)
2. **PCA guidance accelerates convergence** by 15–30% in function evaluations
3. **External archive** in HECO-PDE maintains diversity better than NSGA-II selection
4. **MOEA/D-based decomposition** scales better to many-objective problems (3+ objectives)
5. **PCA components track Pareto geometry** — explained variance increases as algorithm converges
6. **Blind comparisons** (no PCA): PMODE significantly outperforms MODE (standard DE)
7. **Constraint hardness** scales with HECO-PDE advantage — tighter constraints → bigger HECO-PDE win

---

### 2.8 Extensions to Implement Beyond the Paper

1. **Adaptive PCA interval** — Auto-detect when population stagnates, trigger PCA refit
2. **Kernel PCA** — Non-linear dimensionality reduction for complex landscapes
3. **Many-objective extension** — Test on DTLZ1-7 with 5, 8, 10, 15 objectives
4. **Hybrid epsilon-CDP** — Switch from epsilon to CDP when ε reaches 0
5. **Surrogate-assisted PCA-DE** — Use Gaussian Process to predict expensive objectives
6. **Multi-population PCA-DE** — Run multiple sub-populations with different PCA intervals
7. **Portfolio problem** — Apply HECO-PDE to mean-variance-CVaR portfolio optimization

---

## 3. Research Paper Library — 49 Papers

### Category A: Multiobjective Optimization Foundations (8 papers)

**A1. NSGA-II** — Deb et al., 2002
- "A Fast and Elitist Multiobjective Genetic Algorithm: NSGA-II"
- Non-dominated sorting O(mN²), crowding distance, tournament selection
- Status: Implemented in `algorithms/core/base.py` (sorting) and `algorithms/core/nsga2.py`
- Enhance: Adaptive parameters, tournament size tuning

**A2. MOEA/D** — Zhang & Li, 2007
- "MOEA/D: A Multiobjective Evolutionary Algorithm Based on Decomposition"
- Tchebycheff, PBI, weighted sum scalarization
- Status: Logic embedded in HECO-PDE; standalone needed
- Implement: All three aggregation functions, different weight distributions

**A3. SPEA2** — Zitzler et al., 2001
- "SPEA2: Improving the Strength Pareto Evolutionary Algorithm"
- Strength-based fitness, k-NN density, archive truncation via minimum spanning tree
- Status: Skeleton in `algorithms/core/spea2.py` — variation operators missing
- To complete: `_variation()`, `_mating_selection()` methods

**A4. IBEA** — Zitzler & Künzli, 2004
- "Indicator-Based Selection in Multiobjective Search"
- Binary ε-indicator, hypervolume indicator
- Status: Not implemented; baseline comparison needed

**A5. SMS-EMOA** — Beume et al., 2007
- "SMS-EMOA: Multiobjective Selection Based on Dominated Hypervolume"
- Steady-state: at each step, remove individual with least HV contribution
- Status: Not implemented; important for HV-based benchmarking

**A6. MOEA/D-DE** — Li & Zhang, 2009
- Extends MOEA/D with DE operators instead of genetic operators
- Status: Effectively our HECO-PDE without PCA; implement standalone MODE

**A7. RVEA** — Cheng et al., 2016
- Reference Vector Guided Evolutionary Algorithm
- Status: Not implemented; good for many-objective

**A8. AGE-MOEA** — Panichella, 2019
- Adaptive Geometry Estimation MOEA
- Status: Not implemented

### Category B: Differential Evolution Variants (12 papers)

**B1. JADE** — Zhang & Sanderson, 2009
- "JADE: Adaptive Differential Evolution with Optional External Archive"
- Adaptive F and CR from Cauchy/Normal distributions, external archive
- Status: `algorithms/core/jade.py` exists but incomplete — MUST finish
- Critical: JADE is a key DE baseline

**B2. SaDE** — Qin et al., 2009
- Self-Adaptive DE: learns best strategy (DE/rand/1, DE/best/2, etc.)

**B3. CoDE** — Wang et al., 2011
- Composite DE: use three trial vector strategies simultaneously

**B4. SHADE** — Tanabe & Fukunaga, 2013
- "Success-History Based Adaptive DE"
- H historical memory slots for F and CR

**B5. L-SHADE** — Tanabe & Fukunaga, 2014
- Linear population size reduction + SHADE
- State-of-the-art on CEC benchmarks

**B6. iL-SHADE** — Molina et al., 2018
- Improved L-SHADE with restart strategy

**B7. MODE** — Standard multiobjective DE (no PCA, baseline)
- Status: Exists as `MODE` class in `pca_de.py`; need standalone implementation

**B8. GDE3** — Kukkonen & Lampinen, 2005
- Generalized DE: extends DE to multiobjective with constraint handling

**B9. DEMO** — Robic & Filipic, 2005
- Differential Evolution for Multiobjective Optimization

**B10–B12:** Additional adaptive DE variants for comprehensive comparison

### Category C: Constraint Handling (6 papers)

**C1. CDP** — Constraint Dominance Principle (Deb, 2000)
- Status: Implemented in `Individual` class — feasible always beats infeasible

**C2. Epsilon-Constraint** — Takahama & Sakai, 2006
- Status: Implemented in HECO-PDE with exponential decay schedule

**C3. SR-CDP** — Static/Dynamic Penalty with CDP
- Combine penalty with dominance

**C4. MOEA/D-CAUCHY** — Jan & Zhang, 2013
- Constraint handling via Cauchy penalty in MOEA/D

**C5. ToP** — Top-k feasibility ranking

**C6. CMODE** — Constrained MODE with ensemble strategies

### Category D: Benchmark Suites (6 papers)

**D1. ZDT** — Zitzler et al., 2000 — Status: Implemented

**D2. DTLZ** — Deb et al., 2002 — Status: Implemented

**D3. CEC 2017 CMOP** — Constrained MO benchmarks — Status: Implemented

**D4. WFG** — Walking Fish Group, Huband et al., 2006 — Status: Not implemented

**D5. MW** — Multi-objective problems with various constraint structures — Not implemented

**D6. DC-DTLZ** — Disconnect-constrained DTLZ — Not implemented

### Category E: Performance Metrics (5 papers)

**E1. Hypervolume** — Zitzler, 1998 — Status: 2D/3D exact, 4D+ Monte Carlo

**E2. IGD** — van Veldhuizen, 1999 — Status: Implemented

**E3. IGD+** — Ishibuchi et al., 2015 — Status: Not implemented (IGD+ is superior)

**E4. Performance Profiles** — Dolan & Moré, 2002 — Not implemented

**E5. Attainment Functions** — Not implemented

### Category F: Applications (12 papers)

**F1–F4.** Portfolio optimization, risk management
**F5–F8.** Hyperspectral band selection, remote sensing
**F9–F12.** Engineering design problems

---

## 4. Current System State — Full Audit

### 4.1 What Is Working

| Component | Status | Notes |
|-----------|--------|-------|
| PMODE algorithm | ✅ Working | Full implementation in pca_de.py |
| HECO-PDE algorithm | ✅ Working | Decomposition + PCA + epsilon |
| NSGA-II | ✅ Working | Full SBX + polynomial mutation |
| WebSocket streaming | ✅ Working | consumers/simulation.py + useWebSocket.js |
| Celery task dispatch | ✅ Working | run_algorithm_task in tasks.py |
| Experiment CRUD | ✅ Working | Full REST API |
| Generation storage | ✅ Working | Sampled ~50 gens per run |
| Hypervolume (2D) | ✅ Working | Exact algorithm |
| Hypervolume (3D) | ✅ Working | WFG-based |
| Hypervolume (4D+) | ✅ Working | Monte Carlo |
| Wilcoxon tests | ✅ Working | In analytics/statistics.py |
| ZDT1–6 problems | ✅ Working | With analytical Pareto fronts |
| DTLZ1–7 problems | ✅ Working | Scalable objectives |
| CEC 2017 problems | ✅ Working | Constrained suite |
| Engineering problems | ✅ Working | Welded beam, pressure vessel, etc. |
| Market data ingest | ✅ Working | yfinance + MarketAsset models |
| PCA covariance | ✅ Working | MarketCovarianceMatrix model |
| Redux state management | ✅ Working | 4 slices, well-structured |
| Axios API client | ✅ Working | All endpoints mapped |
| ExperimentDetail live view | ✅ Working | RunCard + WebSocket updates |
| Pareto front chart | ✅ Working | Plotly 2D/3D with format handling |

### 4.2 What Is Incomplete or Broken

| Component | Issue | Severity |
|-----------|-------|----------|
| JADE algorithm | Skeleton exists, operators not implemented | HIGH |
| SPEA2 algorithm | Missing `_variation()` and `_mating_selection()` | HIGH |
| Portfolio views.py | `n_runs` field used but doesn't exist on Experiment model | HIGH |
| Factor attribution | PortfolioBacktestResult field exists, no computation | MEDIUM |
| WFG / MW benchmarks | Not implemented but listed in roadmap | MEDIUM |
| IGD+ metric | Superior to IGD but not implemented | MEDIUM |
| Performance profiles | Statistical comparison plots not implemented | MEDIUM |
| Real hyperspectral data | Only synthetic data in data_loader.py | MEDIUM |
| JADE adaptive params | F and CR adaptation from history not implemented | HIGH |
| SPEA2 archive truncation | Archive truncation using MST not implemented | HIGH |
| Black-Litterman model | Mentioned in roadmap, not implemented | LOW |
| ESG objective | Portfolio model supports it, no data source | LOW |
| Multi-period portfolio | Constraint type exists, no solver | LOW |
| Convergence chart page | Missing dedicated convergence analysis page | MEDIUM |
| Statistical comparison UI | No violin/box plot comparison across runs | MEDIUM |
| Run history page | No way to view all historical runs globally | LOW |

### 4.3 Sync Audit: Backend ↔ Frontend

| API Endpoint | Backend | Frontend Client | Status |
|---|---|---|---|
| GET /experiments/ | ✅ | experimentsAPI.list() | ✅ Synced |
| POST /experiments/ | ✅ | experimentsAPI.create() | ✅ Synced |
| GET /experiments/:id/ | ✅ | experimentsAPI.get(id) | ✅ Synced |
| POST /experiments/:id/add_run/ | ✅ | experimentsAPI.addRun(id, data) | ✅ Synced |
| POST /experiments/:id/compare/ | ✅ | experimentsAPI.compare(id) | ✅ Synced |
| GET /experiments/:id/convergence_data/ | ✅ | experimentsAPI.convergenceData(id) | ✅ Synced |
| POST /experiments/runs/:id/cancel/ | ✅ | runsAPI.cancel(id) | ✅ Synced |
| GET /experiments/runs/:id/pareto_animation/ | ✅ | runsAPI.paretoAnimation(id) | ✅ Synced |
| GET /experiments/runs/:id/pca_analysis/ | ✅ | runsAPI.pcaAnalysis(id) | ✅ Synced |
| GET /problems/ | ✅ | problemsAPI.list() | ✅ Synced |
| GET /problems/:name/ | ✅ | problemsAPI.get(name) | ✅ Synced |
| POST /problems/:name/evaluate/ | ✅ | problemsAPI.evaluate(name, x) | ✅ Synced |
| GET /algorithms/ | ✅ | algorithmsAPI.list() | ✅ Synced |
| GET /algorithms/:name/ | ✅ | algorithmsAPI.get(name) | ✅ Synced |
| GET /market/assets/ | ✅ | marketAPI.listAssets() | ✅ Synced |
| POST /market/assets/:id/sync/ | ✅ | marketAPI.syncAsset(id) | ✅ Synced |
| GET /market/universes/ | ✅ | marketAPI.listUniverses() | ✅ Synced |
| GET /market/universes/:id/ | ✅ | marketAPI.getUniverse(id) | ✅ Synced |
| POST /market/universes/:id/process_analytics/ | ✅ | marketAPI.processAnalytics(id) | ✅ Synced |
| GET /market/universes/:id/latest_covariance/ | ✅ | marketAPI.getLatestCovariance(id) | ✅ Synced |
| GET /portfolio/problems/ | ✅ | portfolioAPI.listProblems() | ✅ Synced |
| POST /portfolio/problems/ | ✅ | portfolioAPI.createProblem(data) | ✅ Synced |
| POST /portfolio/problems/:id/optimize/ | ✅ (BUG) | portfolioAPI.optimize(id, config) | ⚠️ Bug |
| WS /ws/simulation/:id/ | ✅ | createWebSocket(runId) | ✅ Synced |

**Overall sync state: 22/23 endpoints synced. 1 bug in portfolio optimize.**

---

## 5. Backend Issues & Improvement Plan

### 5.1 Critical Bugs (Fix First)

#### BUG-001: Portfolio views.py — Invalid field `n_runs`

**File:** `backend/portfolio/views.py` ~line 32
**Issue:** Setting `n_runs` on Experiment model, which has no such field.
```python
# BUG: Experiment model has no n_runs field
experiment.n_runs = 1
experiment.save()
```
**Fix:** Remove the `n_runs` assignment entirely. The run count is derived from `experiment.runs.count()`.
```python
# CORRECT: just save without n_runs
experiment.save()
```

#### BUG-002: JADE algorithm incomplete

**File:** `backend/algorithms/core/jade.py`
**Issue:** `run()` method likely calls methods that don't have full implementations.
**Fix:** Complete JADE implementation per Zhang & Sanderson 2009:
```python
class JADE(BaseOptimizer):
    def __init__(self, config, problem):
        super().__init__(config, problem)
        self.mu_F = 0.5       # mean of Cauchy distribution for F
        self.mu_CR = 0.5      # mean of Normal distribution for CR
        self.archive = []     # external archive of replaced solutions
        self.c = 0.1          # learning rate for parameter adaptation

    def _adapt_parameters(self, S_F, S_CR):
        """Update mu_F and mu_CR using successful values."""
        if S_F:
            self.mu_F = (1 - self.c) * self.mu_F + self.c * (
                sum(f**2 for f in S_F) / sum(S_F)  # Lehmer mean
            )
        if S_CR:
            self.mu_CR = (1 - self.c) * self.mu_CR + self.c * (
                sum(S_CR) / len(S_CR)  # arithmetic mean
            )

    def _mutate(self, i, population, F):
        """DE/current-to-pbest/1 mutation."""
        n = len(population)
        # Select from top p% of population (p-best)
        p = max(2, int(0.05 * n))
        sorted_by_fitness = sorted(range(n), key=lambda k: population[k].rank)
        pbest_idx = sorted_by_fitness[np.random.randint(0, p)]
        x_pbest = population[pbest_idx]
        # Select r2 from population ∪ archive
        combined = population + self.archive
        r2 = np.random.choice([j for j in range(len(combined)) if j != i])
        r3 = np.random.choice([j for j in range(n) if j != i and j != pbest_idx])
        v = population[i].x + F * (x_pbest.x - population[i].x) + F * (population[r3].x - combined[r2].x)
        return np.clip(v, self.problem.bounds[:, 0], self.problem.bounds[:, 1])
```

#### BUG-003: SPEA2 incomplete — missing variation operators

**File:** `backend/algorithms/core/spea2.py`
**Issue:** `_variation()` and `_mating_selection()` referenced but not defined.
**Fix:** Implement per Zitzler 2001:
```python
def _mating_selection(self, archive, population):
    """Binary tournament selection from combined archive + population."""
    combined = archive + population
    selected = []
    for _ in range(len(population)):
        i, j = np.random.choice(len(combined), 2, replace=False)
        winner = combined[i] if combined[i].fitness < combined[j].fitness else combined[j]
        selected.append(winner)
    return selected

def _variation(self, parents):
    """SBX crossover + polynomial mutation."""
    offspring = []
    for i in range(0, len(parents) - 1, 2):
        c1, c2 = self._sbx_crossover(parents[i].x, parents[i+1].x)
        c1 = self._poly_mutation(c1)
        c2 = self._poly_mutation(c2)
        offspring.append(Individual(c1))
        offspring.append(Individual(c2))
    return offspring
```

---

### 5.2 Performance Issues

#### PERF-001: N+1 query problem in ExperimentSerializer

**File:** `backend/experiments/serializers.py` line 52
**Issue:** `runs = AlgorithmRunListSerializer(many=True, read_only=True)` — Django will issue N separate DB queries for each run's related data unless `prefetch_related` is used.
**Fix:** In `ExperimentViewSet.get_queryset()`:
```python
def get_queryset(self):
    return Experiment.objects.prefetch_related(
        'runs',
        'runs__generations',
    ).all()
```

#### PERF-002: Generation data over-fetching in API

**File:** `backend/experiments/serializers.py` line 17
**Issue:** `AlgorithmRunSerializer` includes ALL generations inline. For runs with 500+ generations, this returns megabytes of JSON on every experiment detail fetch.
**Fix:** Never inline generations in run serializer. Use separate endpoint `/runs/:id/generations/` or the existing `convergence_data` endpoint.
```python
# REMOVE generations field from AlgorithmRunSerializer
# Keep: AlgorithmRunListSerializer (already has no generations) ✓
# The convergence_data endpoint is the right way to get gen data
```

#### PERF-003: Hypervolume recalculated per generation without caching

**File:** `backend/algorithms/core/metrics.py`
**Issue:** HV computed fresh every generation even when reference point hasn't changed and population barely moved.
**Fix:** Cache reference point, only recompute when Pareto front changes by >1%.

#### PERF-004: PCA refitted too frequently on small populations

**File:** `backend/algorithms/core/pca_de.py`
**Issue:** PCA refit cost is O(n · d²) — on small populations (N=50) this is cheap, but on N=200+ with D=20+ variables, every 5 generations is expensive.
**Fix:** Make default `pca_interval` scale with population:
```python
pca_interval = max(5, int(np.sqrt(config.pop_size)))
```

---

### 5.3 Architectural Improvements

#### ARCH-001: Add missing database indexes

**File:** `backend/experiments/models.py`
```python
class Generation(models.Model):
    class Meta:
        indexes = [
            models.Index(fields=['run', 'generation_number']),  # ADD: most common query
            models.Index(fields=['run', '-generation_number']), # ADD: latest-first
        ]
```

#### ARCH-002: Add generation number to WebSocket messages

**File:** `backend/algorithms/tasks.py`
**Issue:** WebSocket messages include `generation` number but not `total_generations` (max_gen). Frontend has to infer max_gen from config.
**Fix:** Always include `max_gen` in the "generation" message:
```python
await channel_layer.group_send(group_name, {
    'type': 'simulation_update',
    'generation': gen_num,
    'max_gen': config['max_gen'],  # ADD THIS
    'progress': progress,
    ...
})
```

#### ARCH-003: Celery task error handling improvements

**File:** `backend/algorithms/tasks.py`
**Issue:** If the algorithm throws an unhandled exception mid-run, the `AlgorithmRun` status may be left as "running" forever.
**Fix:** Wrap the entire task in try/except/finally:
```python
@app.task(bind=True, name='algorithms.run_algorithm_task')
def run_algorithm_task(self, run_id, ...):
    try:
        # ... algorithm execution ...
    except Exception as e:
        run.status = 'failed'
        run.error_message = str(e)
        run.save(update_fields=['status', 'error_message'])
        # Send error via WebSocket
        channel_layer.group_send(group_name, {
            'type': 'simulation_update',
            'status': 'error',
            'error': str(e),
        })
        raise  # re-raise for Celery retry logic
    finally:
        # Always clean up the WebSocket group
        pass
```

#### ARCH-004: Add pagination to experiments list

**File:** `backend/experiments/views.py`
**Issue:** `ExperimentViewSet` returns all experiments without pagination. After 100+ experiments, this becomes slow.
**Fix:**
```python
class ExperimentViewSet(viewsets.ModelViewSet):
    pagination_class = PageNumberPagination  # ADD
    page_size = 20
```
Frontend marketSlice already handles paginated responses via `p?.results ?? p` pattern.

#### ARCH-005: Add CORS allow-list for production

**File:** `backend/pca_de/settings.py`
**Issue:** `CORS_ALLOW_ALL_ORIGINS = True` is fine for development but would be a security issue in production.
**Fix:** Add environment-based CORS:
```python
if DEBUG:
    CORS_ALLOW_ALL_ORIGINS = True
else:
    CORS_ALLOWED_ORIGINS = os.environ.get('CORS_ALLOWED_ORIGINS', '').split(',')
```

#### ARCH-006: Market data sync is synchronous in development

**File:** `backend/market_data/views.py`
**Issue:** `sync()` action dispatches Celery task but returns immediately. If Celery is not running (dev mode), sync silently does nothing.
**Fix:** Add fallback synchronous execution when Celery unavailable:
```python
try:
    task = sync_market_data_task.delay(asset.id)
except Exception:
    # Celery unavailable — run synchronously
    sync_market_data_task(asset.id)
```

---

### 5.4 Missing Backend Features

#### FEAT-001: Population diversity metrics

Add diversity tracking per generation:
```python
def compute_diversity(population):
    """Mean pairwise distance in objective space."""
    fronts = [ind.f for ind in population if ind.feasible]
    if len(fronts) < 2:
        return 0.0
    dists = []
    for i, a in enumerate(fronts):
        for b in fronts[i+1:]:
            dists.append(np.linalg.norm(np.array(a) - np.array(b)))
    return np.mean(dists)
```

#### FEAT-002: Reference point sensitivity analysis

For hypervolume to be meaningful, the reference point must be consistent across runs. Add:
```python
# Store and reuse reference point from problem definition
# ZDT/DTLZ problems have well-known reference points
# For unknown problems: use 1.1 * max objective across ALL runs in the experiment
```

#### FEAT-003: Statistical comparison endpoint improvements

`POST /experiments/:id/compare/` should return:
- Wilcoxon test matrix (already exists)
- Friedman test (global ranking)
- Performance profiles (not yet implemented)
- Effect size (Cohen's d) for each metric

#### FEAT-004: Run duplication / re-run with different config

`POST /experiments/runs/:id/duplicate/` — create a new run copying the algorithm + config from an existing run. Useful for hyperparameter sweeps.

#### FEAT-005: Experiment export

`GET /experiments/:id/export/` — Download full experiment as JSON or CSV (all generations + metrics) for offline analysis.

---

## 6. Frontend Issues & UI/UX Improvement Plan

### 6.1 Critical Bugs

#### FE-BUG-001: WebSocket connects for ALL runs regardless of status

**File:** `src/pages/ExperimentDetail.js` line 25
**Issue:** `useSimulationWebSocket(run.status === 'running' ? run.id : null)` — This conditional is correct but the hook still instantiates and may create WebSocket connections for completed runs when component remounts.
**Fix:** Add cleanup and ensure no WS opened for terminal statuses:
```javascript
const TERMINAL_STATUSES = ['completed', 'failed', 'cancelled'];
const wsRunId = TERMINAL_STATUSES.includes(run.status) ? null : run.id;
const { cancel } = useSimulationWebSocket(wsRunId);
```

#### FE-BUG-002: marketSlice missing error handling for fetchUniverses

**File:** `src/store/marketSlice.js` lines 46–48
**Issue:** `fetchUniverses.fulfilled` handles success but there's no `fetchUniverses.rejected` case. If the server is down, the universes array stays empty and the user sees no feedback.
```javascript
// ADD to extraReducers:
.addCase(fetchUniverses.rejected, (state, action) => {
  state.loading = false;
  state.error = action.error.message;
})
```

#### FE-BUG-003: LiveParetoChart gets empty array on pending runs

**File:** `src/pages/ExperimentDetail.js` line 58-60
**Issue:** `pareto` falls back to `run.final_pareto_front || []` — for a newly pending run, this is empty but the chart renders an empty state with no message.
**Fix:** Show "Waiting for first generation..." placeholder:
```javascript
{pareto.length === 0 && run.status === 'pending' && (
  <div className="chart-placeholder">Waiting to start...</div>
)}
{pareto.length === 0 && run.status === 'running' && (
  <div className="chart-placeholder">Running generation 0...</div>
)}
```

#### FE-BUG-004: ETA calculation breaks on page reload

**File:** `src/pages/ExperimentDetail.js` line 63-64
**Issue:** `live.startTime` is stored in Redux in-memory. On page reload, `startTime` is undefined → `elapsed = 0` → ETA never shows for in-progress runs.
**Fix:** Get `started_at` from the DB run object as fallback:
```javascript
const startTime = live.startTime || (run.started_at ? new Date(run.started_at).getTime() : null);
const elapsed = startTime ? (Date.now() - startTime) / 1000 : 0;
```

---

### 6.2 UI/UX Issues — High Priority

#### UX-001: No loading skeleton on ExperimentDetail

**Issue:** When loading an experiment, the page shows nothing until the full data arrives. With slow connections or many runs, this looks broken.
**Fix:** Add skeleton placeholders:
```jsx
function RunCardSkeleton() {
  return (
    <div className="card animate-pulse" style={{ height: 280 }}>
      <div className="h-4 bg-gray-200 rounded w-1/3 mb-3" />
      <div className="h-3 bg-gray-200 rounded w-full mb-2" />
      <div className="h-3 bg-gray-200 rounded w-2/3" />
    </div>
  );
}
```

#### UX-002: Progress bar not visible enough during runs

**Issue:** The progress bar in RunCard is thin and the green color is hard to see against dark backgrounds.
**Fix:** Make progress bar taller (8px), add percentage text, use gradient:
```css
.progress-bar {
  height: 8px;
  background: linear-gradient(90deg, var(--accent) 0%, #6ee7b7 100%);
  border-radius: 4px;
  transition: width 0.3s ease;
}
```

#### UX-003: No empty state for Experiments list

**Issue:** When no experiments exist, the page shows an empty table with no call-to-action.
**Fix:** Add illustrated empty state:
```jsx
{experiments.length === 0 && (
  <div className="empty-state">
    <BeakerIcon className="icon-xl" />
    <h3>No experiments yet</h3>
    <p>Create your first experiment to start benchmarking algorithms.</p>
    <Link to="/experiments/new" className="btn-primary">New Experiment</Link>
  </div>
)}
```

#### UX-004: Algorithm selection in NewExperiment has no parameter preview

**Issue:** In the 3-step wizard, after selecting an algorithm there's no preview of what parameters will be used or their defaults.
**Fix:** Show parameter summary card after selection:
```jsx
{selectedAlgorithms.includes(algo.name) && (
  <div className="param-preview">
    <div>Pop size: {algo.default_params.pop_size}</div>
    <div>Max gen: {algo.default_params.max_gen}</div>
    <div>F: {algo.default_params.F}</div>
    <div>CR: {algo.default_params.CR}</div>
  </div>
)}
```

#### UX-005: No feedback when cancelling a run

**Issue:** Clicking "Stop" fires the cancel WebSocket/API call but the UI doesn't change until the next poll (up to 1s delay).
**Fix:** Optimistically update the status badge to "cancelling..." immediately:
```javascript
const handleCancel = () => {
  setOptimisticStatus('cancelling');
  cancel();
};
```

#### UX-006: Charts are too small on mobile / small viewport

**Issue:** Plotly and Recharts render with fixed heights (300px) that overflow on small screens.
**Fix:** Make chart heights responsive:
```javascript
const chartHeight = window.innerWidth < 640 ? 200 : window.innerWidth < 1024 ? 260 : 320;
```

#### UX-007: No keyboard shortcuts for common actions

**Fix:** Add keyboard shortcuts:
- `N` → New experiment
- `R` → Refresh current page
- `Esc` → Close modals
- `1`–`9` → Switch between sidebar items

---

### 6.3 UI/UX Issues — Medium Priority

#### UX-008: Sidebar navigation has no active state highlighting for sub-routes

**Issue:** Visiting `/experiments/new` doesn't highlight "Experiments" in sidebar.
**Fix:** Use `useMatch` with parent path pattern:
```javascript
const isExperimentsActive = useMatch('/experiments/*');
```

#### UX-009: ParetoFrontChart doesn't indicate objective names

**Issue:** Chart axes are labeled "f₁" and "f₂" generically. Should show actual objective names from the problem definition.
**Fix:** Pass `objectiveNames` prop from problem data:
```jsx
<LiveParetoChart
  pareto={pareto}
  objectiveNames={problem?.objective_names || ['f₁', 'f₂']}
/>
```

#### UX-010: No comparison view for multiple runs in same experiment

**Issue:** When an experiment has 3 algorithms running, there's no side-by-side metric comparison table.
**Fix:** Add `ComparisonTable` component showing all runs in a sortable table:
```jsx
<ComparisonTable
  runs={experiment.runs.filter(r => r.status === 'completed')}
  metrics={['final_hypervolume', 'final_igd', 'final_spread']}
/>
```

#### UX-011: Convergence chart not accessible from ExperimentDetail

**Issue:** `convergence_data` endpoint exists but no chart in ExperimentDetail shows metric progression across ALL runs on one chart.
**Fix:** Add "Convergence Analysis" tab that shows hypervolume over generations for all completed runs overlaid:
```jsx
<ConvergenceChart
  data={convergenceData}  // [{run_id, algorithm, generations: [{gen, hv}]}]
  metric="hypervolume"
/>
```

#### UX-012: About page is static text — should have interactive demos

**Issue:** `/about` page shows text only with no visualizations or interactive elements.
**Fix:** Add:
- Animated PCA mutation visualization
- Side-by-side Pareto front animation (with PCA vs without)
- Paper citation with BibTeX copy button

#### UX-013: Dashboard stats don't refresh in real-time

**Issue:** Dashboard shows "3 running" but this number only updates on page load.
**Fix:** Use polling (5s interval) or WebSocket subscription to update counts:
```javascript
useEffect(() => {
  const interval = setInterval(() => dispatch(fetchExperiments()), 5000);
  return () => clearInterval(interval);
}, []);
```

#### UX-014: Algorithms page doesn't show algorithm availability status

**Issue:** JADE and SPEA2 are listed but incomplete. Users might try to run them and get errors.
**Fix:** Add "Beta" or "Experimental" badge to incomplete algorithms:
```jsx
{algo.status === 'experimental' && (
  <span className="badge-yellow">Experimental</span>
)}
```

---

### 6.4 UI/UX Refactoring Plan

#### REFACTOR-001: Introduce design tokens (CSS variables)

**Current state:** Mix of Tailwind classes and inline styles with hardcoded values.
**Target state:** All colors, spacing, and typography through CSS variables:
```css
:root {
  /* Colors */
  --bg:         #0f1117;
  --bg-card:    #1a1d27;
  --bg-hover:   #22263a;
  --border:     #2a2e3f;
  --border-sub: #1e2130;
  --text:       #e2e8f0;
  --text-2:     #94a3b8;
  --text-3:     #64748b;
  --accent:     #6366f1;
  --accent-2:   #818cf8;
  --success:    #22c55e;
  --warning:    #f59e0b;
  --error:      #ef4444;
  --info:       #3b82f6;

  /* Spacing */
  --space-xs:   4px;
  --space-sm:   8px;
  --space-md:   16px;
  --space-lg:   24px;
  --space-xl:   32px;

  /* Typography */
  --font-mono:  'JetBrains Mono', 'Fira Code', monospace;
  --font-sans:  'Inter', system-ui, sans-serif;
  --text-xs:    11px;
  --text-sm:    13px;
  --text-base:  14px;
  --text-lg:    16px;
  --text-xl:    20px;
}
```

#### REFACTOR-002: Standardize card component

**Current state:** Inline styles for cards in every page component.
**Target:** Single `<Card>` component:
```jsx
function Card({ title, actions, children, padding = 'md' }) {
  return (
    <div className={`card card-pad-${padding}`}>
      {(title || actions) && (
        <div className="card-header">
          {title && <h3 className="card-title">{title}</h3>}
          {actions && <div className="card-actions">{actions}</div>}
        </div>
      )}
      <div className="card-body">{children}</div>
    </div>
  );
}
```

#### REFACTOR-003: Standardize button variants

**Current state:** Inconsistent button styling across pages.
**Target:**
```jsx
// Variants: primary, secondary, ghost, danger, success
<Button variant="primary" size="sm" loading={isLoading}>
  Run Algorithm
</Button>
```

#### REFACTOR-004: Centralize error handling

**Current state:** Each page component handles API errors independently.
**Target:** Global error boundary + toast notifications:
```javascript
// In Redux slices, all rejected actions dispatch a global error toast
builder.addCase(fetchExperiment.rejected, (state, action) => {
  toast.error(`Failed to load experiment: ${action.error.message}`);
  state.loading = false;
});
```

#### REFACTOR-005: Add React.memo + useMemo for chart components

**Issue:** `LiveParetoChart` re-renders on every Redux state change even when `pareto` data hasn't changed.
```javascript
export const LiveParetoChart = React.memo(({ pareto, objectiveNames }) => {
  const data = useMemo(() => formatParetoData(pareto), [pareto]);
  // ...
}, (prev, next) => prev.pareto === next.pareto);
```

---

### 6.5 New Pages to Add

#### NEW-PAGE-001: Global Run History

Route: `/runs`
Shows all AlgorithmRuns across all experiments, sortable by date/algorithm/HV/status.

#### NEW-PAGE-002: Algorithm Benchmarking

Route: `/benchmark`
Predefined benchmark configurations (ZDT suite, DTLZ suite, CEC2017) with one-click execution:
- Select problem suite
- Select algorithms to compare
- Run all combinations simultaneously
- Auto-generate statistical comparison report

#### NEW-PAGE-003: Parameter Sensitivity

Route: `/sensitivity`
For a given problem + algorithm:
- Sweep F from 0.3 to 0.9 in 7 steps
- Sweep CR from 0.1 to 0.9 in 9 steps
- Show heatmap of final HV vs F × CR

#### NEW-PAGE-004: PCA Analysis Dashboard

Route: `/pca`
Deep dive into PCA behavior:
- Explained variance ratio over time (line chart)
- PC direction vectors visualized as arrows on population scatter
- Correlation between PCA interval and convergence speed

---

## 7. Backend + Frontend Integration Plan

### 7.1 How to Run the Full Stack

#### Prerequisites

```bash
# Install Python deps
cd backend
pip install -r requirements.txt

# Install Node deps
cd ..
npm install

# Start infrastructure
redis-server                          # Terminal 1
# Start PostgreSQL (system service or Docker)
createdb pca_de_db                    # If using PostgreSQL directly

# Run database migrations
cd backend
python manage.py migrate

# Populate initial data
python populate_market_data.py        # Seeds market assets + universes
```

#### Running (3 Terminals)

```bash
# Terminal 1: Django + Channels (ASGI)
cd backend
python manage.py runserver 0.0.0.0:8002

# Terminal 2: Celery worker
cd backend
celery -A pca_de worker -l info -c 4

# Terminal 3: React dev server
npm start                             # Starts on port 3000
```

#### Environment Variables

`.env` (project root, already exists):
```env
REACT_APP_API_URL=http://localhost:8002/api
REACT_APP_WS_URL=ws://localhost:8002
```

`backend/.env` (create if missing):
```env
DEBUG=True
SECRET_KEY=your-secret-key-here
DATABASE_URL=postgresql://postgres:password@localhost:5432/pca_de_db
REDIS_URL=redis://localhost:6379/0
CELERY_BROKER_URL=redis://localhost:6379/0
CELERY_RESULT_BACKEND=django-db
```

### 7.2 Docker Compose Setup (Recommended)

Create `docker-compose.yml` at project root:

```yaml
version: '3.9'

services:
  postgres:
    image: postgres:15
    environment:
      POSTGRES_DB: pca_de_db
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgres
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"

  backend:
    build: ./backend
    command: daphne -b 0.0.0.0 -p 8002 pca_de.asgi:application
    ports:
      - "8002:8002"
    environment:
      DATABASE_URL: postgresql://postgres:postgres@postgres:5432/pca_de_db
      REDIS_URL: redis://redis:6379/0
      CELERY_BROKER_URL: redis://redis:6379/0
      DEBUG: "True"
    depends_on:
      - postgres
      - redis
    volumes:
      - ./backend:/app

  celery:
    build: ./backend
    command: celery -A pca_de worker -l info -c 4
    environment:
      DATABASE_URL: postgresql://postgres:postgres@postgres:5432/pca_de_db
      REDIS_URL: redis://redis:6379/0
      CELERY_BROKER_URL: redis://redis:6379/0
    depends_on:
      - postgres
      - redis
    volumes:
      - ./backend:/app

  frontend:
    build: .
    ports:
      - "3000:3000"
    environment:
      REACT_APP_API_URL: http://localhost:8002/api
      REACT_APP_WS_URL: ws://localhost:8002
    depends_on:
      - backend

volumes:
  postgres_data:
```

Backend `Dockerfile`:
```dockerfile
FROM python:3.11-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
RUN python manage.py collectstatic --noinput
CMD ["daphne", "-b", "0.0.0.0", "-p", "8002", "pca_de.asgi:application"]
```

Frontend `Dockerfile`:
```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json .
RUN npm ci
COPY . .
CMD ["npm", "start"]
```

### 7.3 Integration Checklist

Before running, verify these are in sync:

**Step 1: Database models match serializers**
```bash
cd backend
python manage.py makemigrations
python manage.py migrate
```

**Step 2: Test WebSocket connection**
```javascript
// Browser console test
const ws = new WebSocket('ws://localhost:8002/ws/simulation/test-id/');
ws.onopen = () => console.log('✅ WebSocket connected');
ws.onmessage = (e) => console.log('📨 Message:', e.data);
ws.onerror = (e) => console.error('❌ Error:', e);
```

**Step 3: Test API connectivity**
```bash
curl http://localhost:8002/api/algorithms/
# Should return list of algorithms

curl http://localhost:8002/api/problems/
# Should return list of problems
```

**Step 4: Test Celery connectivity**
```bash
cd backend
python -c "
from algorithms.tasks import run_algorithm_task
result = run_algorithm_task.delay(999)
print('Task dispatched:', result.id)
"
```

**Step 5: Create a test experiment end-to-end**
```bash
# Create experiment
curl -X POST http://localhost:8002/api/experiments/ \
  -H "Content-Type: application/json" \
  -d '{"name":"Test","problem_name":"ZDT1","problem_config":{}}'

# Add a run (use returned experiment ID)
curl -X POST http://localhost:8002/api/experiments/1/add_run/ \
  -H "Content-Type: application/json" \
  -d '{"algorithm_name":"PMODE","config":{"pop_size":50,"max_gen":50}}'
```

### 7.4 Known Integration Issues to Fix

#### INT-001: ASGI vs WSGI mismatch

**Issue:** Running `python manage.py runserver` uses WSGI, which doesn't support WebSockets. Must use Daphne/Uvicorn for WebSocket support.
**Fix:** Always start backend with:
```bash
daphne -b 0.0.0.0 -p 8002 pca_de.asgi:application
```
Or use `channels.runserver` if installed:
```bash
python manage.py runserver 0.0.0.0:8002
# channels.runserver adds ASGI support when channels is in INSTALLED_APPS
```

#### INT-002: Redis channel layer must be configured for WebSockets to work

**File:** `backend/pca_de/settings.py`
**Required configuration:**
```python
CHANNEL_LAYERS = {
    'default': {
        'BACKEND': 'channels_redis.core.RedisChannelLayer',
        'CONFIG': {
            'hosts': [os.environ.get('REDIS_URL', 'redis://localhost:6379/0')],
        },
    },
}
```
If Redis is not running, WebSocket messages will silently fail.

#### INT-003: CORS must allow WebSocket origin

**Issue:** Browser may block WebSocket connection if CORS doesn't allow it.
**Fix:** Django Channels handles WS separately from CORS. Ensure `ALLOWED_HOSTS` includes localhost:
```python
ALLOWED_HOSTS = ['localhost', '127.0.0.1', '0.0.0.0']
```

#### INT-004: Frontend WebSocket URL must match backend port

**File:** `src/api/client.js`
```javascript
const WS_BASE = process.env.REACT_APP_WS_URL || 'ws://localhost:8002';
export const createWebSocket = (runId) =>
  new WebSocket(`${WS_BASE}/ws/simulation/${runId}/`);
```
Must match `backend/pca_de/asgi.py` routing.

#### INT-005: API URL trailing slash

Django REST Framework requires trailing slashes on endpoints. All Axios calls must include trailing slash:
```javascript
// CORRECT:
axios.get('/experiments/')
axios.post('/experiments/1/add_run/')

// WRONG (will 301 redirect, axios won't follow for POST):
axios.post('/experiments/1/add_run')
```
The existing `client.js` handles this correctly for known endpoints. Watch for any new endpoints.

---

## 8. Database Schema — Full Design

### Core Tables

```sql
-- Experiments
CREATE TABLE experiments_experiment (
    id SERIAL PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    description TEXT DEFAULT '',
    problem_name VARCHAR(100) NOT NULL,
    problem_config JSONB DEFAULT '{}',
    status VARCHAR(20) DEFAULT 'created',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Algorithm Runs
CREATE TABLE experiments_algorithmrun (
    id SERIAL PRIMARY KEY,
    experiment_id INT REFERENCES experiments_experiment(id) ON DELETE CASCADE,
    algorithm_name VARCHAR(100) NOT NULL,
    config JSONB DEFAULT '{}',
    status VARCHAR(20) DEFAULT 'pending',
    celery_task_id VARCHAR(255),
    final_hypervolume FLOAT,
    final_igd FLOAT,
    final_gd FLOAT,
    final_spread FLOAT,
    final_n_pareto INT,
    final_pareto_front JSONB,
    final_population JSONB,
    started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    error_message TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    INDEX idx_run_experiment (experiment_id),
    INDEX idx_run_status (status)
);

-- Generations (per-generation snapshots)
CREATE TABLE experiments_generation (
    id SERIAL PRIMARY KEY,
    run_id INT REFERENCES experiments_algorithmrun(id) ON DELETE CASCADE,
    generation_number INT NOT NULL,
    hypervolume FLOAT,
    igd FLOAT,
    gd FLOAT,
    spread FLOAT,
    spacing FLOAT,
    n_pareto INT,
    n_feasible INT,
    avg_violation FLOAT,
    pca_explained_variance JSONB,  -- [0.45, 0.22, 0.15, ...]
    pca_n_components INT,
    pareto_front JSONB,            -- Only stored every N gens
    population_sample JSONB,       -- Only stored every N gens
    timestamp TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (run_id, generation_number),
    INDEX idx_gen_run (run_id),
    INDEX idx_gen_run_num (run_id, generation_number)
);

-- Comparison Reports
CREATE TABLE experiments_comparisonreport (
    id SERIAL PRIMARY KEY,
    experiment_id INT REFERENCES experiments_experiment(id) ON DELETE CASCADE,
    name VARCHAR(200) DEFAULT 'Comparison',
    report_data JSONB,  -- {metric: {algo_a vs algo_b: {stat, pvalue, winner}}}
    created_at TIMESTAMPTZ DEFAULT NOW()
);
```

### Market Data Tables

```sql
CREATE TABLE market_data_marketasset (
    id SERIAL PRIMARY KEY,
    ticker VARCHAR(20) UNIQUE NOT NULL,
    name VARCHAR(200),
    sector VARCHAR(100),
    industry VARCHAR(200),
    market_cap BIGINT,
    country VARCHAR(50) DEFAULT 'US',
    is_active BOOL DEFAULT TRUE,
    last_synced_at TIMESTAMPTZ
);

CREATE TABLE market_data_marketpricehistory (
    id SERIAL PRIMARY KEY,
    asset_id INT REFERENCES market_data_marketasset(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    open FLOAT, high FLOAT, low FLOAT, close FLOAT, volume BIGINT,
    daily_return FLOAT,
    UNIQUE (asset_id, date),
    INDEX idx_price_asset_date (asset_id, date DESC)
);

CREATE TABLE market_data_marketuniverse (
    id SERIAL PRIMARY KEY,
    name VARCHAR(200) UNIQUE NOT NULL,
    description TEXT DEFAULT '',
    assets_m2m ...,  -- ManyToMany to MarketAsset
    lookback_days INT DEFAULT 252,
    rebalance_frequency VARCHAR(20) DEFAULT 'monthly',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE market_data_marketcovariancematrix (
    id SERIAL PRIMARY KEY,
    universe_id INT REFERENCES market_data_marketuniverse(id),
    method VARCHAR(20) DEFAULT 'sample',
    matrix_data JSONB,     -- {tickers: [...], matrix: [[...]]}
    pca_components JSONB,  -- {explained_variance_ratio: [...], components: [[...]]}
    computed_at TIMESTAMPTZ DEFAULT NOW(),
    INDEX idx_cov_universe_date (universe_id, computed_at DESC)
);
```

---

## 9. Algorithm Implementation Roadmap

### Phase 1: Fix Existing Algorithms (IMMEDIATE)

| Algorithm | File | Action |
|-----------|------|--------|
| JADE | `algorithms/core/jade.py` | Complete DE/current-to-pbest/1 + adaptive F/CR + archive |
| SPEA2 | `algorithms/core/spea2.py` | Add `_variation()` (SBX + poly mutation) + `_mating_selection()` |
| MODE | `algorithms/core/pca_de.py` | Extract as standalone class (already present, verify) |

### Phase 2: Add New Baselines (NEXT)

| Algorithm | Priority | Description |
|-----------|----------|-------------|
| GDE3 | HIGH | Generalized DE — multiobjective with constraints |
| MOEA/D standalone | HIGH | Separate from HECO-PDE, all 3 aggregations |
| SMS-EMOA | MEDIUM | HV contribution-based selection |
| IBEA | MEDIUM | ε-indicator + HV indicator variants |

### Phase 3: Advanced Algorithms

| Algorithm | Priority | Description |
|-----------|----------|-------------|
| RVEA | MEDIUM | Reference vector guided, good for many-objective |
| AGE-MOEA | LOW | Adaptive geometry estimation |
| HECO-PDE variants | HIGH | Different epsilon schedules, PCA blending factors |

### Parameter Defaults

```python
DEFAULT_PARAMS = {
    'PMODE':    {'pop_size': 100, 'max_gen': 200, 'F': 0.5, 'CR': 0.9,
                 'pca_interval': 5, 'pca_components': 5},
    'HECO-PDE': {'pop_size': 100, 'max_gen': 200, 'F': 0.5, 'CR': 0.9,
                 'pca_interval': 5, 'n_neighbors': 20, 'archive_size': 100,
                 'epsilon_0': 0.1},
    'NSGA-II':  {'pop_size': 100, 'max_gen': 200,
                 'eta_c': 20, 'eta_m': 20},
    'SPEA2':    {'pop_size': 100, 'max_gen': 200, 'archive_size': 100},
    'JADE':     {'pop_size': 100, 'max_gen': 200,
                 'mu_F': 0.5, 'mu_CR': 0.5, 'p': 0.05, 'c': 0.1},
    'MODE':     {'pop_size': 100, 'max_gen': 200, 'F': 0.5, 'CR': 0.9},
}
```

---

## 10. Stock Market & Portfolio Optimization Module

### 10.1 Data Pipeline

```
yfinance API
  ↓ fetch OHLCV + dividends (500 trading days)
MarketAsset + MarketPriceHistory
  ↓ compute daily_return = (close_t / close_{t-1}) - 1
MarketUniverse (group assets)
  ↓ compute covariance matrix (sample / Ledoit-Wolf / factor)
MarketCovarianceMatrix
  ↓ PCA decomposition → explained_variance, principal components
MarketFactorData (Fama-French factors: MKT, SMB, HML, MOM)
```

### 10.2 Portfolio Problem Definition

```python
class PortfolioOptimizationProblem(Problem):
    """
    Variables: w ∈ R^n  (portfolio weights, one per asset)
    
    Objectives (configurable):
      f₁(w) = -E[R] = -wᵀμ           (minimize negative return = maximize return)
      f₂(w) = wᵀΣw                   (minimize portfolio variance)
      f₃(w) = CVaR(w, α=0.05)        (minimize conditional value-at-risk)
      f₄(w) = ESG_score(w)           (maximize ESG score — if data available)
    
    Constraints:
      g₁: Σwᵢ = 1                    (budget constraint — equality)
      g₂: wᵢ ≥ 0  ∀i                (long-only — inequality)
      g₃: Σ I(wᵢ > 0) ≤ K           (cardinality — at most K holdings)
      g₄: wᵢ ≤ w_max  ∀i            (position size limit)
    """
```

### 10.3 Pareto Front Interpretation

The portfolio optimization Pareto front (return vs. variance) corresponds to the **efficient frontier** from Modern Portfolio Theory:
- **Leftmost point**: Minimum variance portfolio
- **Rightmost point**: Maximum return portfolio  
- **Each point on the front**: An optimal risk-return tradeoff
- **HECO-PDE advantage**: Can handle cardinality constraint (K holdings limit) which is NP-hard for classical optimizers

### 10.4 Supported Universes (pre-seeded)

| Universe | Assets | Description |
|----------|--------|-------------|
| S&P 500 Core | 50 | Large-cap US equities (core sectors) |
| Tech Giants | 20 | FAANG + semiconductor + cloud |
| ESG Leaders | 30 | High ESG-rated equities |
| Sector ETFs | 11 | One ETF per GICS sector |
| Global Markets | 25 | US + Europe + Asia ADRs |

---

## 11. Phase-by-Phase Build Plan

### Phase 1: Stabilization (Current — Fix Critical Bugs)

**Duration:** 1–2 days

1. Fix `portfolio/views.py` n_runs bug
2. Complete JADE algorithm implementation
3. Complete SPEA2 variation operators
4. Fix ExperimentDetail ETA calculation on reload
5. Add error handling for incomplete WebSocket connections
6. Fix fetchUniverses missing rejected case in marketSlice
7. Add database indexes to Generation model

**Deliverable:** App runs without errors end-to-end. All 6 algorithms functional.

### Phase 2: Core UX Polish (Next)

**Duration:** 2–3 days

1. Loading skeletons for all data-heavy pages
2. Empty state components for lists
3. Progress bar improvements
4. Toast notifications for all async operations
5. Add convergence chart tab to ExperimentDetail
6. Add comparison table for multiple runs
7. Algorithm badges (experimental/stable)
8. CSS design token standardization

**Deliverable:** Polished UI that feels responsive and complete.

### Phase 3: New Benchmark Features

**Duration:** 3–5 days

1. One-click benchmark suites (ZDT suite, DTLZ suite, CEC2017)
2. Parameter sensitivity heatmaps
3. IGD+ metric implementation
4. Performance profile plots (complementary CDF of performance ratios)
5. Experiment export (JSON/CSV download)
6. Run duplication endpoint + UI

**Deliverable:** Full benchmarking capability matching research paper quality.

### Phase 4: Portfolio & Market Integration

**Duration:** 3–5 days

1. Fix portfolio optimize endpoint
2. Complete Pareto-to-holdings mapping
3. Portfolio backtest implementation
4. Factor attribution computation
5. Efficient frontier visualization on portfolio Pareto front
6. Market data sync UI improvements (progress indicator)

**Deliverable:** Working portfolio optimization with live market data.

### Phase 5: Advanced Research Features

**Duration:** 1–2 weeks

1. Many-objective extension (DTLZ with 5–15 objectives)
2. Kernel PCA mutation variant
3. Surrogate-assisted PMODE (Gaussian Process metamodel)
4. Black-Litterman prior integration
5. Real hyperspectral datasets (Indian Pines, Pavia University)
6. Statistical significance dashboard (Friedman test + performance profiles)

**Deliverable:** Research-grade platform suitable for paper submission.

---

## 12. UI/UX Design System

### 12.1 Color Palette

```
Background layers:
  --bg-deep:   #080b12   (deepest — main background)
  --bg:        #0f1117   (base page background)
  --bg-card:   #1a1d27   (card surfaces)
  --bg-hover:  #22263a   (hover state)
  --bg-active: #2a2e42   (active/selected state)

Borders:
  --border:    #2a2e3f   (standard borders)
  --border-sub:#1e2130   (subtle inner borders)
  --border-hi: #3d4260   (highlighted borders)

Text:
  --text:      #e2e8f0   (primary — high contrast)
  --text-2:    #94a3b8   (secondary — labels)
  --text-3:    #64748b   (tertiary — placeholders)
  --text-inv:  #0f1117   (inverted — on accent)

Accent (Indigo — research/science feel):
  --accent:    #6366f1
  --accent-2:  #818cf8
  --accent-dim:#3730a3

Status colors:
  --success:   #22c55e
  --warning:   #f59e0b
  --error:     #ef4444
  --info:      #3b82f6
  --running:   #a78bfa  (purple for running — distinct from success)
```

### 12.2 Typography

```
Font stack:
  Body/UI:    Inter, system-ui, -apple-system, sans-serif
  Code/Data:  JetBrains Mono, Fira Code, Consolas, monospace
  Chart:      Inter (small sizes)

Scale:
  --text-xs:  11px / 1.4  (badges, meta info)
  --text-sm:  13px / 1.5  (secondary labels)
  --text-base:14px / 1.6  (body text)
  --text-lg:  16px / 1.5  (card titles)
  --text-xl:  20px / 1.4  (page section headers)
  --text-2xl: 24px / 1.3  (page titles)
  --text-3xl: 32px / 1.2  (hero text)

Weight:
  Regular:    400  (body)
  Medium:     500  (labels, nav)
  Semibold:   600  (card titles, metric values)
  Bold:       700  (algorithm names, key numbers)
```

### 12.3 Component Patterns

```
Card:
  background: var(--bg-card)
  border: 1px solid var(--border)
  border-radius: 10px
  padding: 16px
  box-shadow: 0 1px 3px rgba(0,0,0,0.4)

Badge (status):
  border-radius: 6px
  padding: 2px 8px
  font-size: 11px
  font-weight: 600
  
  pending:   background:#1e293b, color:#64748b
  running:   background:#2d1f5e, color:#a78bfa
  completed: background:#14532d, color:#4ade80
  failed:    background:#450a0a, color:#f87171
  cancelled: background:#1c1917, color:#78716c

Button:
  border-radius: 7px
  font-weight: 600
  font-size: 13px
  transition: all 0.15s
  
  primary: background:var(--accent), color:#fff
  secondary: background:var(--bg-hover), border:1px solid var(--border)
  ghost: background:transparent, hover:background:var(--bg-hover)
  danger: background:#7f1d1d, color:#fca5a5

Chart defaults (Plotly):
  paper_bgcolor: var(--bg-card)
  plot_bgcolor: rgba(0,0,0,0)
  font.color: var(--text-2)
  gridcolor: var(--border)
  colorway: ['#6366f1','#22c55e','#f59e0b','#3b82f6','#ec4899','#14b8a6']
```

### 12.4 Layout Grid

```
Sidebar: 220px (fixed left)
Main content: remaining width
Content max-width: 1400px
Content padding: 24px

Grid layouts:
  Dashboard stats: 4-col grid (1-col mobile, 2-col tablet)
  Run cards: 2-col grid (1-col mobile)
  Chart 2-col: 6+6 on ≥1024px, 12 on <1024px
  Algorithm cards: 3-col (1/2/3 at mobile/tablet/desktop)
```

### 12.5 Chart Configuration Standards

```javascript
// Plotly dark theme config
const PLOTLY_CONFIG = {
  responsive: true,
  displayModeBar: false,
};

const PLOTLY_LAYOUT = {
  paper_bgcolor: 'transparent',
  plot_bgcolor: 'transparent',
  font: { family: 'Inter', color: '#94a3b8', size: 11 },
  margin: { l: 44, r: 12, t: 28, b: 44 },
  xaxis: {
    gridcolor: '#2a2e3f',
    zerolinecolor: '#2a2e3f',
    tickfont: { size: 10, color: '#64748b' },
  },
  yaxis: {
    gridcolor: '#2a2e3f',
    zerolinecolor: '#2a2e3f',
    tickfont: { size: 10, color: '#64748b' },
  },
  colorway: ['#6366f1', '#22c55e', '#f59e0b', '#3b82f6', '#ec4899', '#14b8a6', '#f97316'],
};

// Recharts theme config
const RECHARTS_COLORS = ['#6366f1', '#22c55e', '#f59e0b', '#3b82f6', '#ec4899'];
```

---

## Appendix A: File Map

```
pca-de-project/
├── backend/
│   ├── algorithms/
│   │   ├── core/
│   │   │   ├── base.py          Individual, BaseOptimizer, AlgorithmConfig, GenerationSnapshot
│   │   │   ├── pca_de.py        PMODE, HECO-PDE, MODE, PCAProjector
│   │   │   ├── nsga2.py         NSGA2 (SBX + poly mutation)
│   │   │   ├── spea2.py         SPEA2 (INCOMPLETE — need _variation, _mating_selection)
│   │   │   ├── jade.py          JADE (INCOMPLETE — need adaptive F/CR, archive)
│   │   │   └── metrics.py       HV (2D/3D/MC), IGD, GD, Spread, Spacing, C-metric, Wilcoxon
│   │   ├── tasks.py             run_algorithm_task (Celery) — main execution loop
│   │   ├── views.py             Algorithm list/detail API
│   │   └── urls.py
│   ├── experiments/
│   │   ├── models.py            Experiment, AlgorithmRun, Generation, ComparisonReport
│   │   ├── serializers.py       DRF serializers for all models
│   │   ├── views.py             ExperimentViewSet, AlgorithmRunViewSet (CRUD + custom actions)
│   │   └── urls.py
│   ├── problems/
│   │   ├── benchmark/
│   │   │   ├── __init__.py      ALL_PROBLEMS registry, get_problem() factory
│   │   │   ├── zdt.py           ZDT1-6
│   │   │   ├── dtlz.py          DTLZ1-7
│   │   │   ├── cec2017.py       CEC2017 CMOP suite
│   │   │   └── engineering.py   WeldedBeam, PressureVessel, SpeedReducer, etc.
│   │   ├── views.py             Problem list/detail/evaluate API
│   │   └── urls.py
│   ├── market_data/
│   │   ├── models.py            MarketAsset, MarketPriceHistory, MarketUniverse, MarketCovarianceMatrix
│   │   ├── tasks.py             sync_market_data_task, process_universe_analytics_task
│   │   ├── views.py             MarketAssetViewSet, MarketUniverseViewSet
│   │   └── urls.py
│   ├── portfolio/
│   │   ├── models.py            PortfolioProblem, PortfolioOptimizationRun, PortfolioHolding, Backtest
│   │   ├── views.py             PortfolioProblemViewSet (BUG in optimize action)
│   │   └── urls.py
│   ├── hyperspectral/
│   │   ├── models.py            HyperspectralDataset, BandSelectionRun
│   │   ├── problem.py           BandSelectionProblem (MOO: minimize bands, maximize accuracy)
│   │   └── data_loader.py       Synthetic data generator (real datasets: TODO)
│   ├── consumers/
│   │   └── simulation.py        SimulationConsumer (WebSocket: connect, update, cancel)
│   ├── analytics/
│   │   └── statistics.py        Wilcoxon, Friedman (TODO), performance profiles (TODO)
│   └── pca_de/
│       ├── settings.py          Django settings (DB, Redis, Channels, Celery, CORS)
│       ├── celery.py            Celery app config
│       ├── asgi.py              ASGI routing (HTTP + WebSocket)
│       └── urls.py              Root URL patterns
│
├── src/
│   ├── App.js                   Router setup (11 routes)
│   ├── index.css                Global styles + CSS variables
│   ├── store/
│   │   ├── index.js             Redux store setup
│   │   ├── experimentsSlice.js  Experiment CRUD + status management
│   │   ├── simulationSlice.js   Live run state (populated by WebSocket)
│   │   ├── marketSlice.js       Market assets + universes
│   │   └── portfolioSlice.js    Portfolio problems + optimization results
│   ├── api/
│   │   └── client.js            Axios instance + all API helper functions
│   ├── hooks/
│   │   └── useWebSocket.js      useSimulationWebSocket — connect, relay, reconnect, cancel
│   ├── pages/
│   │   ├── Dashboard.js         Stats overview + recent experiments
│   │   ├── ExperimentsList.js   Paginated experiment list
│   │   ├── NewExperiment.js     3-step wizard: problem → algorithms → review
│   │   ├── ExperimentDetail.js  Live run monitoring (RunCard per algorithm)
│   │   ├── Problems.js          Problem browser + detail view
│   │   ├── Algorithms.js        Algorithm info cards
│   │   ├── Portfolio.js         Portfolio optimization wizard
│   │   ├── PortfolioAnalytics.js  Backtest + factor attribution
│   │   ├── MarketData.js        Asset browser + universe manager
│   │   ├── HyperspectralLab.js  Band selection optimization
│   │   └── About.js             Project overview + citations
│   └── components/
│       ├── Layout/
│       │   ├── Layout.js        Master layout (sidebar + nav + content)
│       │   └── Sidebar.js       Navigation menu
│       ├── Charts/
│       │   ├── ParetoFrontChart.js   LiveParetoChart (Plotly 2D/3D)
│       │   ├── ConvergenceChart.js   Multi-line metric convergence (Recharts)
│       │   ├── PCAChart.js           Scree plot of explained variance
│       │   ├── PerformanceCharts.js  Cross-run comparison
│       │   ├── StatisticalCharts.js  Violin/box plots
│       │   ├── CorrelationHeatmap.js Objective correlation matrix
│       │   └── ComparisonChart.js    Pairwise algorithm comparison
│       └── Common/
│           ├── StatusBadge.js   Colored status indicator
│           ├── MetricCard.js    Single metric display
│           └── PageHeader.js    Page title + subtitle + actions
│
├── GEMINI.md                    This document
├── CLAUDE.md                    AI assistant instructions
├── README.md                    Quick start guide
├── package.json                 Frontend deps (React 19, Plotly, Recharts, Redux Toolkit)
└── backend/requirements.txt     Backend deps (Django 4.2, Channels, Celery, NumPy/SciPy)
```

---

## Appendix B: Priority Action List

### Immediate (today)

- [ ] Fix `portfolio/views.py` — remove `n_runs` assignment
- [ ] Complete `jade.py` — DE/current-to-pbest/1 + adaptive F/CR
- [ ] Complete `spea2.py` — add `_variation()` + `_mating_selection()`
- [ ] Fix `ExperimentDetail.js` ETA bug (use `run.started_at` fallback)
- [ ] Fix `marketSlice.js` — add `fetchUniverses.rejected` case
- [ ] Create `docker-compose.yml` and Dockerfiles
- [ ] Create `backend/.env.example`

### This week

- [ ] Add loading skeletons to ExperimentDetail and ExperimentsList
- [ ] Add empty states to all list pages
- [ ] Add convergence analysis tab to ExperimentDetail
- [ ] Add comparison table for completed runs in same experiment
- [ ] Add database indexes to Generation model
- [ ] Add pagination to ExperimentViewSet
- [ ] Implement IGD+ metric in metrics.py
- [ ] Add React.memo to LiveParetoChart and PCAChart

### Next week

- [ ] Implement GDE3 algorithm
- [ ] Implement MOEA/D standalone (3 aggregations)
- [ ] Add one-click benchmark suite UI
- [ ] Implement performance profile plots
- [ ] Fix portfolio backtest factor attribution
- [ ] Add parameter sensitivity analysis page
- [ ] Add experiment export endpoint + download UI
- [ ] Add run duplication endpoint + UI button

### Month

- [ ] Many-objective problems (DTLZ with 5–15 objectives)
- [ ] WFG and MW benchmark suites
- [ ] Surrogate-assisted PMODE (GP metamodel)
- [ ] Real hyperspectral datasets
- [ ] Black-Litterman portfolio model
- [ ] Statistical significance dashboard (Friedman test)

---

*Last updated: 2026-05-03*
*Document version: 2.0 — Complete audit + action plan*

