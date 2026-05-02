# GEMINI.md — Complete Project Blueprint
## Multiobjective Differential Evolution Enhanced with PCA for Constrained Optimization
### Applied to Quantitative Finance & Real-World Stock Market

---

## Table of Contents

1. [Project Vision & Goals](#1-project-vision--goals)
2. [Core Research Paper Analysis](#2-core-research-paper-analysis)
3. [Research Paper Library — 49 Papers to Implement](#3-research-paper-library--49-papers-to-implement)
4. [Quantitative Finance Integration](#4-quantitative-finance-integration)
5. [Complete Feature Roadmap](#5-complete-feature-roadmap)
6. [Backend Architecture Plan](#6-backend-architecture-plan)
7. [Database Schema — Full Design](#7-database-schema--full-design)
8. [Frontend Feature Plan](#8-frontend-feature-plan)
9. [Algorithm Implementation Roadmap](#9-algorithm-implementation-roadmap)
10. [Stock Market & Portfolio Optimization Module](#10-stock-market--portfolio-optimization-module)
11. [Phase-by-Phase Build Plan](#11-phase-by-phase-build-plan)
12. [UI/UX Design System](#12-uiux-design-system)

---

## 1. Project Vision & Goals

### What This Project Is

A **world-class research and simulation platform** that implements the PMODE/HECO-PDE paper (PCA-enhanced multiobjective differential evolution) and extends it deeply into **quantitative finance** — specifically portfolio optimization, risk management, factor investing, and algorithmic trading strategy selection.

The platform is both:
- A **scientific benchmarking lab** — run algorithms against 40+ benchmark problems with full statistical analysis
- A **financial optimization engine** — optimize real portfolios using multiobjective DE with PCA on real market data

### Core Goals

1. **Implement the paper faithfully** — PMODE, HECO-PDE, MODE with all variants and configurations
2. **Extend beyond the paper** — implement 15+ additional algorithms from related papers for comparison
3. **Connect to stock markets** — portfolio optimization, factor models, trading strategies as real-world optimization problems
4. **Build the best UI** — interactive simulations, 3D Pareto fronts, real-time streaming, full parameter control
5. **Full statistical rigor** — Wilcoxon tests, Friedman rankings, performance profiles, all standard metrics
6. **Production-grade backend** — Django + PostgreSQL + Redis + Celery + WebSocket streaming

---

## 2. Core Research Paper Analysis

### Paper: "A Multiobjective Evolutionary Algorithm Based on Decomposition Enhanced by PCA for Constrained Optimization"
*Also referred to as PMODE / HECO-PDE*

### Key Algorithms in the Paper

#### PMODE — PCA Multi-Objective Differential Evolution
- **Core idea**: Use PCA on the current population to identify the main directions of variation, then guide DE mutation along those principal components
- **PCA operator**: Every `k` generations, fit PCA on population. Mutation vector is projected onto PC subspace: `v' = μ + PC · (v - μ)`
- **Blend factor**: `v_final = α·v_standard + (1-α)·v_pca` (default α=0.5)
- **Selection**: NSGA-II style — non-dominated sorting + crowding distance
- **Constraint handling**: Constraint Dominance Principle (CDP)
- **Key insight**: PCA captures the landscape geometry, making mutation more efficient

#### HECO-PDE — Hybrid Evolutionary Constrained PDE
- **Core idea**: Decompose the problem into N scalar subproblems using weight vectors (MOEA/D style)
- **Scalarization**: Tchebycheff: `min max_i { λ_i · |f_i(x) - z*_i| }`
- **PCA mutation**: Applied within neighborhood (N nearest weight vectors)
- **Epsilon-constraint method**: Constraint threshold ε starts at ε₀ (loose) and tightens to 0
- **External archive**: Maintains feasible non-dominated solutions throughout
- **Epsilon update rule**: `ε(t) = ε₀ · (1 - t/T)^τ` where τ controls tightening speed

#### MOEA/D — Multi-Objective Evolutionary Algorithm Based on Decomposition
- Foundation algorithm that HECO-PDE extends
- Weight vector generation, neighborhood structure, Tchebycheff aggregation
- T nearest neighbors for genetic operations

### What the Paper Proves
1. PCA guidance significantly improves convergence speed (fewer function evaluations to reach same quality)
2. PCA helps escape local optima in constrained problems
3. HECO-PDE outperforms PMODE on highly constrained problems
4. Both outperform NSGA-II, MOEA/D, and MODE on most benchmark suites
5. PCA components track the actual Pareto front geometry

---

## 3. Research Paper Library — 49 Papers to Implement

### Category A: Multiobjective Optimization Foundations (8 papers)

**A1. NSGA-II** — Deb et al., 2002
- "A Fast and Elitist Multiobjective Genetic Algorithm: NSGA-II"
- Non-dominated sorting, crowding distance, tournament selection
- *Status*: Already implemented — enhance with adaptive parameters

**A2. MOEA/D** — Zhang & Li, 2007
- "MOEA/D: A Multiobjective Evolutionary Algorithm Based on Decomposition"
- Tchebycheff, PBI, weighted sum scalarization variants
- Implement all three aggregation functions and compare

**A3. SPEA2** — Zitzler et al., 2001
- "SPEA2: Improving the Strength Pareto Evolutionary Algorithm"
- Strength-based fitness, fine-grained fitness, archive truncation
- *To implement*: Add as baseline comparison algorithm

**A4. IBEA** — Zitzler & Künzli, 2004
- "Indicator-Based Selection in Multiobjective Search"
- Hypervolume indicator and epsilon indicator as selection criteria
- *To implement*: Hypervolume-based selection is theoretically superior

**A5. SMS-EMOA** — Beume et al., 2007
- "SMS-EMOA: Multiobjective Selection Based on Dominated Hypervolume"
- Steady-state algorithm with exact hypervolume contribution removal
- *To implement*: Ideal for 2-3 objective portfolio problems

**A6. GDE3** — Kukkonen & Lampinen, 2005
- "GDE3: The Third Evolution Step of Generalized Differential Evolution"
- Generalized DE for multiobjective + constrained problems
- *To implement*: Extends MODE to handle constraints and multiple objectives

**A7. MOPSO** — Coello et al., 2004
- "Handling Multiple Objectives with Particle Swarm Optimization"
- Archive-based PSO for multiobjective problems
- *To implement*: Provides different search dynamics than DE for comparison

**A8. Hypervolume Indicator** — Zitzler et al., 2007
- "The Hypervolume Indicator Revisited"
- WFG algorithm for exact hypervolume computation in any dimension
- *To implement*: Replace Monte Carlo with exact WFG for 3D+ problems

---

### Category B: Differential Evolution Variants (10 papers)

**B1. Original DE** — Storn & Price, 1997
- "Differential Evolution — A Simple and Efficient Heuristic"
- DE/rand/1/bin, DE/best/1/bin, DE/rand/2/bin variants
- *To implement*: Full variant library (7 classic DE strategies)

**B2. SaDE** — Qin et al., 2009
- "Differential Evolution Algorithm with Strategy Adaptation"
- Adaptive selection of DE strategies based on success history
- *To implement*: Use SaDE inside PMODE for adaptive mutation

**B3. JADE** — Zhang & Sanderson, 2009
- "JADE: Adaptive Differential Evolution with Optional External Archive"
- Cauchy distribution for F, normal distribution for CR, external archive
- *To implement*: JADE's adaptive parameters significantly improve performance

**B4. CoBiDE** — Wang et al., 2016
- "Covariance Matrix Adaptation for Crossover in Differential Evolution"
- Covariance-based mutation using population covariance matrix
- *Note*: This is closely related to our PCA approach — implement and compare

**B5. SHADE** — Tanabe & Fukunaga, 2013
- "Success-History Based Parameter Adaptation for Differential Evolution"
- Historical memory of successful F and CR values
- *To implement*: SHADE often outperforms JADE — add as benchmark

**B6. L-SHADE** — Tanabe & Fukunaga, 2014
- "Improving the Search Performance of SHADE Using Linear Population Size Reduction"
- Adds population size reduction to SHADE
- *To implement*: L-SHADE won CEC2014 — important benchmark

**B7. iDE** — Epitropakis et al., 2011
- "Enhancing Differential Evolution Utilizing Proximity-Based Mutation Operators"
- Spatial proximity for selecting mutation base vectors
- *To implement*: Topology-aware mutation relevant to portfolio problems

**B8. EPSDE** — Mallipeddi et al., 2011
- "Differential Evolution Algorithm with Ensemble of Parameters and Mutation Strategies"
- Pool of F, CR values and mutation strategies, select based on reward
- *To implement*: Ensemble approach for robustness

**B9. DE with Neighborhood** — Das et al., 2011
- "Differential Evolution Using a Neighborhood-Based Mutation Operator"
- Ring topology for mutation partner selection
- *To implement*: Neighborhood structure relevant to MOEA/D integration

**B10. jDE** — Brest et al., 2006
- "Self-Adapting Control Parameters in Differential Evolution"
- Individual-level F and CR adaptation
- *To implement*: Simple but effective self-adaptation

---

### Category C: Constrained Optimization Methods (8 papers)

**C1. Constraint Dominance Principle (CDP)** — Deb, 2000
- "An Efficient Constraint Handling Method for Genetic Algorithms"
- Feasible > infeasible, infeasible ranked by violation
- *Status*: Already implemented in PMODE — extend to handle soft constraints

**C2. Epsilon-Constraint Method** — Takahama & Sakai, 2006
- "Constrained Optimization by the ε Constrained Differential Evolution"
- Dynamic ε threshold relaxes constraints progressively
- *Status*: Implemented in HECO-PDE — add more ε update schedules

**C3. Stochastic Ranking** — Runarsson & Yao, 2000
- "Stochastic Ranking for Constrained Evolutionary Optimization"
- Probabilistic comparison: P(compare by objective) = Pf
- *To implement*: Often competitive with CDP on engineering problems

**C4. Superiority of Feasible Solutions** — Deb, 2000
- Applied penalty functions for constraints
- *To implement*: As simple baseline for constraint handling comparison

**C5. Bi-Objective Constraint Handling** — Fan et al., 2019
- Treat constraint violation as a separate objective
- *To implement*: Natural fit for multiobjective framework

**C6. Adaptive Penalty** — Coello, 2002
- "Theoretical and Numerical Constraint-Handling Techniques"
- Dynamic penalty coefficients that adapt during evolution
- *To implement*: For portfolio problems with dynamic constraint bounds

**C7. Ensemble Constraint Handling** — Wang et al., 2018
- Multiple constraint handling techniques, select best per problem
- *To implement*: For robustness on diverse financial constraint types

**C8. Tournament Selection with Constraints** — Mezura-Montes & Coello, 2011
- Comprehensive survey of constraint handling — implement top 5 methods
- Reference paper for evaluating which method works best on portfolio problems

---

### Category D: PCA and Dimensionality Reduction in Optimization (6 papers)

**D1. PCA-DE (Our Core Paper)**
- PCA-guided mutation as described above
- *Status*: Implemented — extend with incremental PCA, kernel PCA

**D2. CMA-ES** — Hansen & Ostermeier, 2001
- "Completely Derandomized Self-Adaptation in Evolution Strategies"
- Full covariance matrix adaptation (PCA is a special case)
- *To implement*: CMA-ES as gold standard for comparison — shows benefit/cost of full covariance

**D3. MO-CMA-ES** — Igel et al., 2007
- "Covariance Matrix Adaptation for Multi-Objective Optimization"
- Extends CMA-ES to multiobjective problems
- *To implement*: Shows how covariance adaptation generalizes to MOO

**D4. PCA for Portfolio Optimization** — Jolliffe, 2002
- Principal Components in Finance: factor models, risk decomposition
- *To implement*: Use PCA on stock return covariance matrix as problem structure

**D5. Manifold Learning in Optimization** — Shir et al., 2010
- "Enhancing DE using Manifold Learned Mutation"
- Uses Isomap/LLE instead of linear PCA for nonlinear manifolds
- *To implement*: Kernel PCA and Isomap variants for PMODE

**D6. Incremental PCA** — Ross et al., 2008
- "Incremental Learning for Robust Visual Tracking"
- Online PCA update without full recomputation
- *To implement*: Streaming PCA for real-time portfolio rebalancing

---

### Category E: Performance Metrics & Statistical Analysis (5 papers)

**E1. Hypervolume Indicator** — Zitzler, 1999
- "Evolutionary Algorithms for Multiobjective Optimization: Methods and Applications"
- *Status*: Implemented (2D exact, 3D WFG, Monte Carlo) — add exact WFG for all dims

**E2. IGD and IGD+** — Ishibuchi et al., 2015
- "Modified Distance Calculation in Generational Distance and Inverted Generational Distance"
- IGD+ is weakly Pareto compliant, unlike standard IGD
- *To implement*: Add IGD+ as primary metric (better theoretical properties)

**E3. Performance Profiles** — Dolan & More, 2002
- "Benchmarking Optimization Software with Performance Profiles"
- Cumulative distribution of performance ratios across problem instances
- *To implement*: Standard tool in operations research for fair comparison

**E4. Friedman Test & Holm Correction** — García et al., 2010
- "Advanced Nonparametric Tests for Multiple Comparisons in the Design of Experiments"
- Multi-algorithm ranking with post-hoc correction
- *To implement*: More rigorous than pairwise Wilcoxon for many algorithms

**E5. EAF — Empirical Attainment Function** — López-Ibáñez et al., 2010
- "The Hypervolume Indicator: Problems and Algorithms"
- Stochastic characterization of algorithm behavior across runs
- *To implement*: EAF plots for visualizing algorithm variability

---

### Category F: Quantitative Finance & Portfolio Optimization (12 papers)

**F1. Markowitz Mean-Variance** — Markowitz, 1952
- "Portfolio Selection"
- Minimize variance, maximize expected return — the original multiobjective problem
- *To implement*: Classic MV frontier computed by PMODE/HECO-PDE vs analytical solution

**F2. Cardinality-Constrained Portfolio** — Chang et al., 2000
- "Heuristics for Cardinality Constrained Portfolio Optimisation"
- NP-hard constraint: hold at most K assets
- *To implement*: Perfect for our constrained MOO framework — penalty for K+1 assets

**F3. Black-Litterman Model** — Black & Litterman, 1992
- "Global Portfolio Optimization"
- Bayesian update of market equilibrium returns with investor views
- *To implement*: Use BL returns as the expected return input for portfolio optimization

**F4. CVaR Portfolio Optimization** — Rockafellar & Uryasev, 2000
- "Optimization of Conditional Value-at-Risk"
- CVaR is a coherent risk measure, linear program for historical CVaR
- *To implement*: Minimize CVaR as one objective alongside return

**F5. Multi-Objective Portfolio** — Steuer et al., 2005
- "Multiple Criteria Decision Making Combined with Finance"
- 3+ objective portfolio: return, variance, skewness, kurtosis, CVaR, liquidity
- *To implement*: 4-objective portfolio as DTLZ-equivalent real-world problem

**F6. Factor Models (CAPM, Fama-French)** — Fama & French, 1993
- "Common Risk Factors in the Returns on Stocks and Bonds"
- PCA on factor loadings aligns naturally with our PCA mutation operator
- *To implement*: Factor-based expected return estimation + risk decomposition

**F7. PCA for Stock Returns** — Connor & Korajczyk, 1988
- "Risk and Return in an Equilibrium APT"
- Statistical factors from PCA of return covariance matrix
- *To implement*: Pre-process market data with PCA, use factors as problem structure

**F8. Momentum Strategy** — Jegadeesh & Titman, 1993
- "Returns to Buying Winners and Selling Losers"
- Momentum signal for expected return estimation
- *To implement*: Momentum + mean-reversion combined objective portfolio

**F9. Maximum Sharpe Ratio Portfolio** — Sharpe, 1994
- "The Sharpe Ratio"
- Tangency portfolio on efficient frontier
- *To implement*: As single-objective DE benchmark, verify PMODE finds it on Pareto front

**F10. ESG/Sustainable Portfolio** — Pedersen et al., 2021
- "Responsible Investing: The ESG-Efficient Frontier"
- 3-objective: return, risk, ESG score
- *To implement*: Add ESG as third objective using simulated ESG scores

**F11. Rebalancing & Transaction Costs** — Perold, 1988
- "The Implementation Shortfall: Paper Versus Reality"
- Multi-period portfolio with transaction cost penalty constraints
- *To implement*: Dynamic portfolio rebalancing problem for HECO-PDE

**F12. Robust Portfolio Optimization** — Fabozzi et al., 2007
- "Robust Portfolio Optimization and Management"
- Worst-case optimization under uncertainty in returns/covariance
- *To implement*: Minimax portfolio as constrained multiobjective problem

---

## 4. Quantitative Finance Integration

### Why This Paper is Perfect for Finance

1. **Portfolio optimization is inherently multiobjective**: Return vs Risk vs Liquidity vs ESG
2. **Financial data has strong PCA structure**: Stock returns are driven by 3-5 latent factors
3. **PCA mutation will naturally capture factor structure**: The algorithm will discover Fama-French factors endogenously
4. **Constraints are everywhere in finance**: Sector limits, position limits, turnover constraints, regulatory requirements
5. **Real Pareto fronts matter**: The efficient frontier is the Pareto front of return-vs-risk

### The Stock Market Connection

#### Portfolio as a Multiobjective Optimization Problem

```
Variables: x = [x₁, x₂, ..., xₙ]  (weights in n assets, Σxᵢ = 1)

Objectives (minimize all):
  f₁(x) = -E[r]·x              (negative return — maximize return)
  f₂(x) = x'·Σ·x               (portfolio variance — minimize risk)
  f₃(x) = -Sharpe(x)            (negative Sharpe ratio)
  f₄(x) = CVaR(x, 95%)          (tail risk)
  f₅(x) = Turnover(x, x_prev)   (transaction costs)

Constraints:
  g₁: Σxᵢ = 1                   (full investment)
  g₂: xᵢ ≥ 0 ∀i               (long-only, or allow shorts)
  g₃: xᵢ ≤ 0.20 ∀i            (max 20% single position)
  g₄: Σᵢ∈sector xᵢ ≤ 0.35     (max 35% per sector)
  g₅: |{i: xᵢ > 0}| ≤ K       (cardinality constraint — NP-hard)
  g₆: βₚ ∈ [0.8, 1.2]          (market beta constraint)
  g₇: Turnover ≤ 0.10          (max 10% monthly turnover)
```

#### Why PCA is Especially Powerful Here

Stock returns covariance matrix has strong PCA structure:
- PC1 ≈ Market factor (CAPM beta)
- PC2 ≈ Size factor (Fama-French SMB)
- PC3 ≈ Value factor (Fama-French HML)
- PC4 ≈ Momentum factor
- PC5-10 ≈ Industry factors

When PMODE/HECO-PDE applies PCA to the portfolio weight population, it discovers these factor directions and mutates efficiently along them — essentially doing Fama-French factor tilting automatically!

### Real Data Integration Plan

#### Data Sources
- **Yahoo Finance** (via `yfinance`): Free historical OHLCV data for S&P 500 stocks
- **FRED API**: Risk-free rate, macroeconomic factors (GDP, inflation, VIX)
- **Alpha Vantage**: Real-time quotes, fundamentals (with free API key)
- **Quandl/Nasdaq Data Link**: Professional datasets (optional)

#### Market Data Pipeline
```
Raw OHLCV → Returns Calculation → Covariance Estimation → PCA Decomposition
     ↓
Expected Returns (Historical / Black-Litterman / Factor Model)
     ↓
Portfolio Optimization Problem Instance
     ↓
PMODE / HECO-PDE Run
     ↓
Pareto-Optimal Portfolios → Visualization → Selection
```

---

## 5. Complete Feature Roadmap

### Phase 1: Core Platform (Current State + Extensions)
- [x] PMODE, HECO-PDE, MODE, NSGA-II algorithms
- [x] ZDT, DTLZ, Engineering benchmark problems
- [x] Real-time WebSocket streaming
- [x] Experiment management (CRUD)
- [x] Performance metrics (HV, IGD, GD, Spread)
- [x] Algorithm comparison with Wilcoxon tests
- [x] PostgreSQL + Redis + Celery backend
- [ ] **Missing**: CEC2017 full implementation
- [ ] **Missing**: 3D Pareto front visualization
- [ ] **Missing**: Algorithm animation/replay mode

### Phase 2: Algorithm Library Expansion
- [ ] SPEA2, IBEA, SMS-EMOA, GDE3, MOPSO
- [ ] JADE, SHADE, L-SHADE, SaDE, EPSDE, jDE, CoBiDE
- [ ] MO-CMA-ES (covariance matrix adaptation)
- [ ] Kernel PCA and Isomap mutation variants
- [ ] All 7 DE mutation strategies (rand/1, best/1, rand/2, best/2, current-to-best/1, current-to-rand/1, rand-to-best/1)
- [ ] 5 constraint handling methods comparison
- [ ] IGD+, Performance Profiles, Friedman ranking, EAF

### Phase 3: Financial Module
- [ ] Market data ingestion pipeline (yfinance)
- [ ] Portfolio optimization problem class
- [ ] Cardinality-constrained portfolio
- [ ] CVaR / VaR objectives
- [ ] ESG objective
- [ ] Multi-period rebalancing problem
- [ ] Black-Litterman return estimator
- [ ] Factor model (PCA factors + Fama-French)
- [ ] Efficient frontier visualization
- [ ] Portfolio analytics dashboard
- [ ] Backtesting engine

### Phase 4: Advanced Features
- [ ] Interactive Pareto front exploration (click a point → see portfolio details)
- [ ] What-if analysis (move the risk/return slider)
- [ ] Parallel algorithm race (run all algorithms simultaneously, watch in real-time)
- [ ] Algorithm tournament mode (bracket-style competition)
- [ ] 3D/4D Pareto front visualization (Three.js or Plotly 3D)
- [ ] PCA evolution animation (watch PCs change during optimization)
- [ ] Export to Excel/PDF/LaTeX
- [ ] Jupyter notebook integration
- [ ] API key generation for programmatic access

### Phase 5: Quantitative Research Tools
- [ ] Backtest portfolios on selected Pareto front solutions
- [ ] Walk-forward optimization with rolling window
- [ ] Monte Carlo simulation of portfolio returns
- [ ] Stress testing (2008 crisis, 2020 crash scenarios)
- [ ] Factor attribution analysis
- [ ] Portfolio rebalancing calendar
- [ ] Transaction cost modeling
- [ ] Sharpe ratio surface visualization

---

## 6. Backend Architecture Plan

### Django App Structure (Extended)

```
backend/
├── pca_de/                     # Django project config
│   ├── settings.py
│   ├── settings_prod.py        # Production settings
│   ├── urls.py
│   ├── asgi.py                 # Channels WebSocket
│   └── celery.py
│
├── experiments/                # Core experiment management (exists)
├── algorithms/                 # Algorithm implementations (exists)
├── problems/                   # Benchmark problems (exists)
│
├── market_data/                # NEW: Financial data module
│   ├── models.py               # Asset, PriceHistory, FactorData, MarketUniverse
│   ├── fetchers/
│   │   ├── yahoo.py            # yfinance wrapper
│   │   ├── fred.py             # FRED macro data
│   │   └── alpha_vantage.py    # Real-time quotes
│   ├── processors/
│   │   ├── returns.py          # Return calculation, rolling windows
│   │   ├── covariance.py       # Covariance estimation (sample, shrinkage, DCC-GARCH)
│   │   ├── factors.py          # PCA factors, Fama-French, momentum
│   │   └── risk_metrics.py     # VaR, CVaR, drawdown
│   ├── tasks.py                # Celery tasks: daily data updates
│   ├── views.py                # API endpoints for market data
│   └── serializers.py
│
├── portfolio/                  # NEW: Portfolio optimization module
│   ├── models.py               # PortfolioUniverse, PortfolioConstraint, OptimizationRun, BacktestResult
│   ├── problems/
│   │   ├── base.py             # PortfolioOptimizationProblem base class
│   │   ├── mean_variance.py    # Classic MV optimization
│   │   ├── cardinality.py      # Cardinality-constrained
│   │   ├── cvar_portfolio.py   # CVaR minimization
│   │   ├── esg_portfolio.py    # ESG 3-objective
│   │   ├── multi_period.py     # Dynamic rebalancing
│   │   └── robust.py          # Robust/minimax portfolio
│   ├── analytics/
│   │   ├── performance.py      # Sharpe, Sortino, Calmar, Max Drawdown
│   │   ├── attribution.py      # Factor attribution, Brinson decomposition
│   │   └── backtest.py         # Walk-forward backtest engine
│   ├── tasks.py                # Celery: backtest, optimization run
│   ├── views.py                # Portfolio API endpoints
│   └── serializers.py
│
├── analytics/                  # NEW: Statistical analysis module
│   ├── metrics/
│   │   ├── hypervolume.py      # WFG algorithm (exact any-dim)
│   │   ├── igd_plus.py         # IGD+ (Pareto-compliant)
│   │   ├── eaf.py              # Empirical Attainment Function
│   │   └── performance_profile.py  # Dolan-More profiles
│   ├── statistics/
│   │   ├── wilcoxon.py         # Pairwise Wilcoxon tests
│   │   ├── friedman.py         # Friedman + Holm post-hoc
│   │   └── bootstrap.py        # Bootstrap confidence intervals
│   └── reports/
│       ├── latex_export.py     # Generate LaTeX tables
│       └── excel_export.py     # Excel report with charts
│
├── users/                      # NEW: User management
│   ├── models.py               # User profile, API keys
│   ├── views.py                # Auth, profile, API key management
│   └── serializers.py
│
└── notifications/              # NEW: Alert system
    ├── models.py               # NotificationRule, Alert
    ├── tasks.py                # Check conditions, send alerts
    └── channels.py             # WebSocket notifications
```

### API Endpoints — Complete Plan

```
# Core Optimization
GET/POST    /api/experiments/
GET/PUT/DEL /api/experiments/{id}/
POST        /api/experiments/{id}/add_run/
GET         /api/experiments/{id}/compare/
GET         /api/experiments/{id}/convergence_data/
POST        /api/experiments/{id}/export/

GET         /api/algorithms/
GET         /api/algorithms/{name}/
GET         /api/algorithms/{name}/variants/

GET         /api/problems/
GET         /api/problems/{name}/
POST        /api/problems/{name}/evaluate/
GET         /api/problems/{name}/true_pareto_front/

# Market Data
GET         /api/market/assets/
GET         /api/market/assets/{ticker}/
GET         /api/market/assets/{ticker}/history/
POST        /api/market/universes/          (create stock universe)
GET         /api/market/universes/
GET         /api/market/universes/{id}/correlation_matrix/
GET         /api/market/universes/{id}/pca_factors/
POST        /api/market/universes/{id}/refresh/

# Portfolio Optimization
POST        /api/portfolio/problems/
GET         /api/portfolio/problems/
GET         /api/portfolio/problems/{id}/
POST        /api/portfolio/optimize/        (launch optimization)
GET         /api/portfolio/runs/
GET         /api/portfolio/runs/{id}/
GET         /api/portfolio/runs/{id}/pareto_solutions/
POST        /api/portfolio/runs/{id}/backtest/
GET         /api/portfolio/runs/{id}/analytics/

# Analytics
GET         /api/analytics/experiments/{id}/performance_profile/
GET         /api/analytics/experiments/{id}/eaf/
GET         /api/analytics/experiments/{id}/friedman_ranking/
POST        /api/analytics/export/latex/
POST        /api/analytics/export/excel/

# User
POST        /api/auth/register/
POST        /api/auth/login/
POST        /api/auth/logout/
GET         /api/user/profile/
POST        /api/user/api_keys/

# WebSocket
ws://       /ws/runs/{run_id}/              (live generation updates)
ws://       /ws/portfolio/{run_id}/         (live portfolio optimization)
ws://       /ws/market/                     (real-time market data feed)
ws://       /ws/notifications/              (alerts and system notifications)
```

---

## 7. Database Schema — Full Design

### PostgreSQL Tables

```sql
-- ============================================
-- MARKET DATA TABLES
-- ============================================

CREATE TABLE market_asset (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ticker VARCHAR(20) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    sector VARCHAR(100),
    industry VARCHAR(100),
    market_cap BIGINT,
    country VARCHAR(50),
    currency VARCHAR(10) DEFAULT 'USD',
    exchange VARCHAR(50),
    is_active BOOLEAN DEFAULT true,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE market_price_history (
    id BIGSERIAL PRIMARY KEY,
    asset_id UUID REFERENCES market_asset(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    open DECIMAL(18,6),
    high DECIMAL(18,6),
    low DECIMAL(18,6),
    close DECIMAL(18,6) NOT NULL,
    adjusted_close DECIMAL(18,6),
    volume BIGINT,
    daily_return DECIMAL(12,8),
    UNIQUE(asset_id, date)
);
CREATE INDEX ON market_price_history(asset_id, date DESC);
CREATE INDEX ON market_price_history(date);

CREATE TABLE market_universe (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    asset_ids UUID[] NOT NULL,    -- array of asset IDs
    lookback_days INTEGER DEFAULT 252,  -- 1 year
    rebalance_frequency VARCHAR(20) DEFAULT 'monthly',
    created_by_id INTEGER REFERENCES auth_user(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE market_factor_data (
    id BIGSERIAL PRIMARY KEY,
    universe_id UUID REFERENCES market_universe(id),
    date DATE NOT NULL,
    factor_name VARCHAR(50) NOT NULL,  -- 'MKT', 'SMB', 'HML', 'MOM', 'PC1', etc.
    factor_value DECIMAL(12,8),
    UNIQUE(universe_id, date, factor_name)
);

CREATE TABLE market_covariance_matrix (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    universe_id UUID REFERENCES market_universe(id),
    estimation_date DATE NOT NULL,
    method VARCHAR(50) DEFAULT 'sample',  -- 'sample', 'shrinkage', 'factor'
    matrix_data JSONB NOT NULL,    -- {tickers: [], values: [[...]]}
    pca_components JSONB,          -- {explained_variance: [], components: [[]]}
    condition_number DECIMAL(15,4),
    UNIQUE(universe_id, estimation_date, method)
);

-- ============================================
-- PORTFOLIO OPTIMIZATION TABLES
-- ============================================

CREATE TABLE portfolio_problem (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    universe_id UUID REFERENCES market_universe(id),
    problem_type VARCHAR(50) NOT NULL,  -- 'mean_variance', 'cvar', 'esg', 'cardinality', 'multi_period'
    objectives JSONB NOT NULL,          -- [{name: 'return', direction: 'max'}, {name: 'variance', direction: 'min'}]
    constraints JSONB NOT NULL,         -- [{type: 'budget', value: 1.0}, {type: 'long_only'}, ...]
    parameters JSONB DEFAULT '{}',      -- {lookback: 252, alpha: 0.95, max_k: 30, ...}
    created_by_id INTEGER REFERENCES auth_user(id),
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE portfolio_optimization_run (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    problem_id UUID REFERENCES portfolio_problem(id),
    experiment_id UUID REFERENCES experiments_experiment(id),  -- link to algorithm run
    algorithm_run_id UUID REFERENCES experiments_algorithmrun(id),
    optimization_date DATE NOT NULL,     -- "as of" date for the optimization
    status VARCHAR(30) DEFAULT 'pending',
    pareto_solutions JSONB,             -- [{weights: {AAPL: 0.1, ...}, metrics: {return: 0.12, ...}}]
    selected_solution_idx INTEGER,       -- user-selected solution from Pareto front
    created_at TIMESTAMP DEFAULT NOW(),
    completed_at TIMESTAMP
);

CREATE TABLE portfolio_holding (
    id BIGSERIAL PRIMARY KEY,
    run_id UUID REFERENCES portfolio_optimization_run(id),
    ticker VARCHAR(20) NOT NULL,
    weight DECIMAL(10,6) NOT NULL,
    solution_idx INTEGER NOT NULL,  -- which Pareto solution this belongs to
    metrics JSONB DEFAULT '{}'     -- {expected_return, contribution_to_risk, ...}
);

CREATE TABLE portfolio_backtest_result (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    run_id UUID REFERENCES portfolio_optimization_run(id),
    solution_idx INTEGER NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    rebalance_frequency VARCHAR(20),
    -- Performance metrics
    total_return DECIMAL(12,6),
    annualized_return DECIMAL(12,6),
    annualized_volatility DECIMAL(12,6),
    sharpe_ratio DECIMAL(10,4),
    sortino_ratio DECIMAL(10,4),
    max_drawdown DECIMAL(10,4),
    calmar_ratio DECIMAL(10,4),
    cvar_95 DECIMAL(10,4),
    -- Time series
    nav_series JSONB,              -- [{date, nav, drawdown}, ...]
    monthly_returns JSONB,         -- [{year, month, return}, ...]
    factor_attribution JSONB,      -- [{factor, contribution}, ...]
    created_at TIMESTAMP DEFAULT NOW()
);

-- ============================================
-- ALGORITHM ANALYTICS TABLES
-- ============================================

CREATE TABLE analytics_performance_profile (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    experiment_id UUID REFERENCES experiments_experiment(id),
    metric_name VARCHAR(50),
    profile_data JSONB NOT NULL,   -- {algorithms: [], tau_values: [], rho_values: {alg: []}}
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE analytics_eaf_result (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    algorithm_run_ids UUID[] NOT NULL,
    attainment_levels INTEGER[] DEFAULT '{10, 25, 50, 75, 90}',
    eaf_data JSONB NOT NULL,        -- {level: [{f1, f2}, ...]}
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE analytics_friedman_ranking (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    experiment_ids UUID[] NOT NULL,
    metric_name VARCHAR(50) NOT NULL,
    rankings JSONB NOT NULL,        -- {algorithm: {rank, avg_rank, p_value}}
    friedman_statistic DECIMAL(10,4),
    p_value DECIMAL(10,6),
    post_hoc_results JSONB,         -- Holm-corrected pairwise comparisons
    created_at TIMESTAMP DEFAULT NOW()
);

-- ============================================
-- USER & NOTIFICATION TABLES
-- ============================================

CREATE TABLE user_profile (
    id SERIAL PRIMARY KEY,
    user_id INTEGER UNIQUE REFERENCES auth_user(id),
    bio TEXT,
    organization VARCHAR(255),
    website VARCHAR(255),
    preferences JSONB DEFAULT '{}'
);

CREATE TABLE user_api_key (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id INTEGER REFERENCES auth_user(id),
    name VARCHAR(100) NOT NULL,
    key_hash VARCHAR(64) UNIQUE NOT NULL,
    prefix VARCHAR(10) NOT NULL,   -- first 8 chars for display
    permissions JSONB DEFAULT '{"read": true, "write": false}',
    last_used_at TIMESTAMP,
    expires_at TIMESTAMP,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE notification_rule (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id INTEGER REFERENCES auth_user(id),
    name VARCHAR(100),
    condition_type VARCHAR(50),    -- 'run_completed', 'hv_threshold', 'error'
    condition_params JSONB,
    is_active BOOLEAN DEFAULT true
);
```

---

## 8. Frontend Feature Plan

### Pages & Components

#### 1. Dashboard (Enhanced)
- Live activity feed (WebSocket)
- Algorithm leaderboard across all experiments
- Recent experiments timeline
- Quick-start buttons (popular problem presets)
- System health monitor (Celery workers, queue depth)

#### 2. Algorithm Lab
- Side-by-side comparison of any algorithms
- Parameter space exploration (grid search)
- Live race mode — run all algorithms simultaneously on same problem
- Algorithm animation — replay convergence step by step
- PCA evolution visualization — watch eigenvectors change

#### 3. Benchmark Problems
- Interactive problem browser with mathematical definition
- True Pareto front visualizer (2D/3D)
- Constraint surface visualizer
- Problem difficulty analysis (landscape plots)
- Evaluate custom solutions interactively

#### 4. Portfolio Optimizer (NEW)
- Stock universe builder (search/add stocks)
- Constraint configuration panel (all constraint types)
- Objective selector (mix and match)
- Launch optimization → watch Pareto front grow in real-time
- Interactive efficient frontier (hover to see portfolio details)
- Click any Pareto point → show portfolio breakdown (pie chart)
- Compare portfolios side-by-side
- Backtest selected portfolio

#### 5. Market Data (NEW)
- Stock search and data browser
- Correlation matrix heatmap
- Return distribution plots (histogram, Q-Q plot)
- PCA factor visualization (how many factors explain variance?)
- Rolling correlation explorer
- Sector exposure analysis

#### 6. Portfolio Analytics (NEW)
- Backtest performance dashboard
- Equity curve (NAV over time)
- Drawdown chart
- Monthly returns calendar heatmap
- Factor attribution waterfall chart
- Rolling Sharpe ratio
- Risk decomposition (pie chart by risk factor)

#### 7. Statistical Analysis (NEW)
- Performance profile plots (Dolan-More)
- Empirical Attainment Function (EAF) plots
- Friedman ranking tables with Holm correction
- Convergence comparison (all algorithms on one plot)
- Export to LaTeX/Excel/PDF

#### 8. Algorithm Comparison (Enhanced)
- Multi-algorithm radar chart (existing)
- Add: Box plots for metric distributions across runs
- Add: Convergence speed comparison (generations to X% of final HV)
- Add: Statistical significance matrix heatmap
- Add: Best-worst-median run selection

### 3D Visualization Plan (Three.js / Plotly)
- 3D Pareto front for 3-objective problems
- Rotate, zoom, select points interactively
- Color by crowding distance, feasibility, or any metric
- Animate the front evolving across generations
- Project onto any 2-objective subspace

### UI/UX Design System

#### Colors
- Primary: `#6366f1` (Indigo) — main actions
- Secondary: `#8b5cf6` (Violet) — secondary actions
- Accent: `#06b6d4` (Cyan) — data highlights
- Success: `#10b981` (Emerald) — completed, feasible
- Warning: `#f59e0b` (Amber) — running, partial
- Danger: `#ef4444` (Red) — failed, infeasible
- Background: `#0f0f23` (Dark navy) — main background
- Surface: `#1a1a2e` (Dark blue-gray) — card backgrounds
- Border: `#2d2d44` — subtle borders

#### Typography
- Display: `Inter` (headings)
- Monospace: `JetBrains Mono` (code, metrics, data tables)

#### Layout
- Fixed sidebar (collapsible)
- Sticky header with live status indicator
- Responsive grid for cards
- Resizable split panels for comparison views
- Full-screen mode for visualizations

#### Charts (Recharts + Plotly)
- Recharts: 2D line/scatter/bar/radar (existing)
- Add Plotly.js: 3D scatter, surface plots, animated scatter
- D3.js: Custom Pareto front brush selection, chord diagrams for correlation

---

## 9. Algorithm Implementation Roadmap

### Algorithm Parameter Standardization

All algorithms expose these standard parameters:
```python
{
    "pop_size": int,          # Population size
    "max_gen": int,           # Max generations
    "seed": int,              # Random seed for reproducibility
    "n_runs": int,            # Independent runs for statistics
    # Algorithm-specific below...
}
```

### PMODE Extended Configurations
```python
{
    "F": float,               # DE scale factor (0.1-1.0)
    "CR": float,              # Crossover rate (0-1)
    "mutation_strategy": str, # rand/1, best/1, current-to-best/1, etc.
    "pca_interval": int,      # PCA refit every k generations
    "pca_components": int,    # Number of PCs to use (0=auto)
    "pca_blend": float,       # α: 0=pure PCA, 1=pure standard
    "pca_type": str,          # linear, kernel, incremental
    "kernel": str,            # RBF, poly (for kernel PCA)
    "initialization": str,    # latin_hypercube, random, opposition
    "constraint_method": str, # cdp, epsilon, stochastic_ranking, penalty
}
```

### HECO-PDE Extended Configurations
```python
{
    "n_weight_vectors": int,  # N (= pop size for decomposition)
    "n_neighbors": int,       # T nearest weight vectors
    "scalarization": str,     # tchebycheff, pbi, weighted_sum
    "pbi_theta": float,       # PBI penalty parameter
    "archive_size": int,      # External archive capacity
    "epsilon_0": float,       # Initial constraint threshold
    "epsilon_schedule": str,  # linear, exponential, polynomial
    "tau": float,             # ε tightening speed exponent
    "delta": float,           # Probability of global vs neighborhood DE
}
```

### New Algorithm Implementations

#### SPEA2
```python
class SPEA2(BaseOptimizer):
    """Strength Pareto Evolutionary Algorithm 2"""
    def _fitness_assignment(self):
        # Strength: number of solutions it dominates
        # Fitness: own strength + sum of strengths of dominators
        # + k-th nearest neighbor density estimate
    def _archive_truncation(self):
        # Remove solution with smallest kNN distance until archive_size
```

#### IBEA (Hypervolume-based)
```python
class IBEA(BaseOptimizer):
    """Indicator-Based Evolutionary Algorithm"""
    def _hypervolume_indicator(self, i, j):
        # I_hv(i, j) = HV(A ∪ {j}) - HV(A)  for binary indicator
    def _fitness(self, i):
        return sum(-exp(-I(j,i)/κ) for j in population if j != i)
    def _selection(self):
        # Remove individual with minimum fitness (most dominated)
```

#### JADE
```python
class JADE(BaseOptimizer):
    """Adaptive DE with Cauchy F and Normal CR"""
    def _adapt_parameters(self):
        # F ~ Cauchy(μF, 0.1), clip to (0, 1]
        # CR ~ Normal(μCR, 0.1), clip to [0, 1]
    def _update_memory(self, successful_F, successful_CR):
        # μF = (1-c)*μF + c*mean_L(S_F)  (Lehmer mean)
        # μCR = (1-c)*μCR + c*mean(S_CR)
```

---

## 10. Stock Market & Portfolio Optimization Module

### Data Pipeline Implementation

#### Step 1: Universe Builder
```python
class MarketUniverse:
    def __init__(self, tickers: List[str], lookback_days: int = 252):
        self.tickers = tickers
        self.prices = self._fetch_prices()        # yfinance
        self.returns = self._compute_returns()     # log returns
        self.cov_matrix = self._estimate_covariance()  # shrinkage estimator
        self.expected_returns = self._estimate_returns()  # multiple methods
        self.pca = self._fit_pca()                # factor structure

    def _estimate_covariance(self):
        # Ledoit-Wolf shrinkage for better conditioning
        from sklearn.covariance import LedoitWolf
        return LedoitWolf().fit(self.returns).covariance_

    def _estimate_returns(self, method='historical'):
        if method == 'historical':
            return self.returns.mean() * 252
        elif method == 'black_litterman':
            return self._black_litterman_returns()
        elif method == 'factor':
            return self._factor_model_returns()
```

#### Step 2: Portfolio Problem Class
```python
class PortfolioOptimizationProblem(BaseProblem):
    """
    Multi-objective portfolio optimization.
    
    Variables: n_assets portfolio weights, Σwᵢ = 1
    Objectives: configurable (return, variance, CVaR, ESG, turnover)
    Constraints: budget, long-only, position limits, sector limits, cardinality
    """
    def __init__(self, universe: MarketUniverse, objectives, constraints, params):
        n = len(universe.tickers)
        super().__init__(
            n_variables=n,
            n_objectives=len(objectives),
            n_constraints=len(constraints),
            bounds=[(0.0, 1.0)] * n  # or (-0.3, 0.5) for long/short
        )
        self.universe = universe
        self.objectives = objectives
        self.constraints_config = constraints

    def evaluate(self, x: np.ndarray) -> Tuple[np.ndarray, np.ndarray]:
        # Project onto simplex: normalize weights
        w = np.maximum(x, 0)
        w = w / w.sum()

        objs = []
        for obj in self.objectives:
            if obj['name'] == 'return':
                objs.append(-w @ self.universe.expected_returns)  # minimize negative
            elif obj['name'] == 'variance':
                objs.append(w @ self.universe.cov_matrix @ w)
            elif obj['name'] == 'cvar':
                objs.append(self._compute_cvar(w, alpha=obj.get('alpha', 0.05)))
            elif obj['name'] == 'esg':
                objs.append(-w @ self.universe.esg_scores)
            elif obj['name'] == 'turnover':
                objs.append(np.sum(np.abs(w - self.prev_weights)))

        constrs = []
        for c in self.constraints_config:
            if c['type'] == 'budget':
                constrs.append(abs(w.sum() - 1.0))  # should be 0
            elif c['type'] == 'max_weight':
                constrs.append(max(0, w.max() - c['value']))
            elif c['type'] == 'sector':
                sector_weights = [w[self.universe.sector_idx[s]] for s in c['sectors']]
                constrs.append(max(0, sum(sector_weights) - c['max']))
            elif c['type'] == 'cardinality':
                k = np.sum(w > 1e-4)
                constrs.append(max(0, k - c['max_k']))
            elif c['type'] == 'beta':
                portfolio_beta = w @ self.universe.betas
                constrs.append(max(0, abs(portfolio_beta - 1.0) - c['tolerance']))

        return np.array(objs), np.array(constrs)

    def _compute_cvar(self, w, alpha=0.05):
        # Historical CVaR
        portfolio_returns = self.universe.returns @ w
        var = np.percentile(portfolio_returns, alpha * 100)
        return -portfolio_returns[portfolio_returns <= var].mean()
```

#### Step 3: Backtest Engine
```python
class BacktestEngine:
    """Walk-forward backtest with portfolio rebalancing"""
    def __init__(self, universe, weights, rebalance='monthly', start_date=None, end_date=None):
        pass

    def run(self) -> BacktestResult:
        nav = 1.0
        holdings = np.zeros(len(self.universe.tickers))
        results = []

        for period_start, period_end in self._rebalance_periods():
            # Rebalance: apply weights, compute transaction costs
            target = self.weights
            turnover = np.sum(np.abs(target - holdings))
            transaction_cost = turnover * self.cost_bps / 10000

            # Compute period return
            period_returns = self.universe.get_returns(period_start, period_end)
            portfolio_return = (holdings * period_returns).sum()
            nav *= (1 + portfolio_return - transaction_cost)

            results.append({'date': period_end, 'nav': nav, 'return': portfolio_return})
            holdings = target

        return BacktestResult(results)
```

### Frontend Portfolio Pages

#### Portfolio Universe Builder
```
[Search stocks] → [Add to universe] → [Set lookback period]
        ↓
[Correlation matrix heatmap]  [PCA factor chart]
        ↓
[Return distribution histograms]  [Rolling volatility]
        ↓
[Save universe] → [Create optimization problem]
```

#### Portfolio Optimization Setup
```
Step 1: Select Universe
Step 2: Choose Objectives
  ☑ Maximize Return (Expected Annual)
  ☑ Minimize Variance (Portfolio Risk)
  ☐ Minimize CVaR (95%)
  ☐ Maximize ESG Score
  ☐ Minimize Turnover
Step 3: Set Constraints
  Budget:     Σwᵢ = 1.0          [required]
  Long-only:  wᵢ ≥ 0              [toggle]
  Max weight: wᵢ ≤ [20]%          [slider]
  Cardinality: |{i: wᵢ>0}| ≤ [30] [slider]
  Sector limit: Tech ≤ [35]%       [per sector]
Step 4: Algorithm Settings
  Algorithm: [HECO-PDE ▼]
  Population: [100]   Generations: [500]
  [Launch Optimization]
```

#### Efficient Frontier View
```
[Interactive scatter plot: x=Risk, y=Return]
  - Each point = one Pareto solution
  - Hover: show portfolio composition
  - Click: pin portfolio → show details panel
  - Brush select: compare multiple portfolios
  - Overlay: analytical MV frontier (benchmark)
  - Color by: Sharpe ratio / CVaR / ESG / # assets

[Selected Portfolio Panel]
  Asset allocation pie chart
  Sector breakdown bar chart
  Factor exposure radar chart
  Key metrics: Sharpe, Max DD, CVaR, Turnover
  [Backtest this portfolio] button
```

---

## 11. Phase-by-Phase Build Plan

### Phase 1 (Current → Week 2): Foundation Fixes
- Fix any existing bugs in PMODE/HECO-PDE
- Add 3D Pareto front visualization (Plotly.js)
- Add animation/replay mode for convergence
- Complete CEC2017 constrained problems
- Add IGD+ metric
- Performance profile plots

### Phase 2 (Week 2-4): Algorithm Library
- Implement SPEA2, IBEA, SMS-EMOA
- Implement JADE, SHADE, L-SHADE, CoBiDE
- Implement MO-CMA-ES
- All 7 DE mutation strategies
- All 5 constraint handling methods
- Friedman ranking with Holm correction
- EAF computation and plotting

### Phase 3 (Week 4-6): Market Data Module
- Django `market_data` app
- yfinance data fetcher + Celery task for daily updates
- Returns, covariance, PCA factor computation
- Market data API endpoints
- Frontend: Stock search, universe builder
- Frontend: Correlation matrix, PCA factor charts

### Phase 4 (Week 6-8): Portfolio Optimization
- Django `portfolio` app
- All portfolio problem types (MV, CVaR, ESG, cardinality, multi-period)
- Integration with existing algorithm runner
- Backtest engine
- Portfolio API endpoints
- Frontend: Portfolio setup wizard
- Frontend: Efficient frontier interactive chart
- Frontend: Portfolio analytics dashboard

### Phase 5 (Week 8-10): Advanced Features
- 4D Pareto front visualization (color as 4th dimension)
- Algorithm tournament mode
- Parallel algorithm race
- PCA evolution animation
- LaTeX/Excel export
- Walk-forward optimization
- Factor attribution analysis

### Phase 6 (Week 10-12): Polish & Production
- User authentication
- API keys
- Notification system
- Performance optimization (query caching, DB indexes)
- Production deployment config (Docker, Nginx, Gunicorn)
- Documentation and tutorial mode

---

## 12. UI/UX Design System

### Component Library

#### Cards
```css
.card {
    background: #1a1a2e;
    border: 1px solid #2d2d44;
    border-radius: 12px;
    padding: 24px;
    box-shadow: 0 4px 24px rgba(0,0,0,0.3);
}
.card-header {
    display: flex;
    align-items: center;
    margin-bottom: 16px;
    font-family: 'JetBrains Mono', monospace;
    color: #94a3b8;
    font-size: 11px;
    letter-spacing: 0.1em;
    text-transform: uppercase;
}
```

#### Live Metrics Display
- Animated number transitions (framer-motion spring)
- Sparklines for trending metrics
- Color-coded badges: green (improving), red (degrading)
- Pulse animation for running state

#### Algorithm Race Mode
- Split screen: all algorithms running simultaneously
- Real-time Pareto fronts updating in parallel panels
- Winner announcement with confetti on completion
- Final ranking table with statistical significance

#### Dark Theme Data Tables
- Zebra striping with `#1e1e35` / `#1a1a2e`
- Sticky headers
- Sortable columns with animated sort indicators
- Inline sparklines for trend data
- Export button (CSV, Excel, JSON)

### Keyboard Shortcuts
```
Ctrl+N       New experiment
Ctrl+R       Run selected algorithm
Ctrl+Enter   Launch optimization
Space        Play/pause animation
←/→          Step through generations
F            Toggle fullscreen visualization
C            Toggle comparison mode
Esc          Close modal / cancel
```

### Mobile Responsiveness
- Dashboard: single-column card stack
- Charts: horizontal scroll container
- Tables: column hiding on small screens
- Sidebar: bottom tab bar on mobile
- Touch-friendly: larger hit targets, swipe gestures

---

## Summary: What Makes This Project World-Class

1. **Scientific rigor** — implements every algorithm from the paper correctly, with full statistical validation
2. **Novel extension** — PCA mutation applied to portfolio weight space is genuinely novel research
3. **Real market data** — connects theory to practice with actual stock market problems
4. **Best-in-class UI** — real-time streaming, 3D visualization, interactive Pareto exploration
5. **Comprehensive algorithm library** — 15+ algorithms from 49 papers, all comparable on same benchmark
6. **Production backend** — Django + PostgreSQL + Redis + Celery, ready for real use
7. **Full statistical analysis** — Friedman, Wilcoxon, EAF, Performance Profiles — everything a researcher needs
8. **Financial analytics** — Backtest, factor attribution, CVaR, Sharpe — everything a quant needs

---

*Last updated: 2026-05-03*
*Project: PCA-DE Multiobjective Optimization for Quantitative Finance*
