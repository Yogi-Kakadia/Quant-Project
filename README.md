# PCA-DE Lab

Multiobjective Differential Evolution enhanced with Principal Component Analysis, applied to quantitative portfolio optimization and hyperspectral band selection.

This was developed as a group project for **MA 546 - Introduction to Quantitative Finance**.

## Project Report

The full project report is available here:

- [Project_Report-MA546.pdf](docs/Project_Report-MA546.pdf)

## Group Contributors

- Yogi Kakadia - B24178
- Mohit Berwal - B24140
- Piyush Kumawat - B24346
- Dhruv Pal - B24481

## Overview

PCA-DE Lab is a full-stack research and simulation platform for benchmarking evolutionary multiobjective optimization algorithms and applying them to real-world optimization tasks.

The project studies whether PCA-guided mutation improves Differential Evolution by aligning search directions with the geometry of the evolving Pareto front. The platform implements classical and PCA-enhanced algorithms, tracks convergence metrics, streams live runs through WebSockets, and visualizes Pareto fronts and portfolio analytics in a React dashboard.

## Research Foundation

The implementation is based on:

- Huang et al., "Multiobjective Differential Evolution Enhanced with PCA for Constrained Optimization"
- Thakur et al., "Multiobjective Evolutionary Algorithm Based Wrapper Approach for Hyperspectral Band Selection"
- Markowitz mean-variance portfolio theory
- CVaR-based tail-risk optimization

## Key Features

### Algorithms

- PMODE: PCA-guided Multiobjective Differential Evolution
- HECO-PDE: PCA-guided decomposition-based DE with epsilon-constraint handling
- NSGA-II: dominance-based evolutionary baseline
- SPEA2: strength Pareto baseline
- JADE: adaptive Differential Evolution baseline
- MODE: standard multiobjective DE baseline

### Quantitative Finance Module

- Yahoo Finance data ingestion for a 10-stock technology universe
- Expected return and covariance estimation from historical returns
- Portfolio optimization for return, variance, and CVaR
- Long-only, fully-invested, cardinality-constrained portfolio construction
- Efficient frontier visualization and out-of-sample backtesting

### Hyperspectral Band Selection

- Wrapper-based band selection using classification accuracy and sparsity objectives
- Continuous relaxation of binary band-selection vectors
- Pareto-optimal trade-off analysis between accuracy and dimensionality reduction

### Full-Stack Platform

- Django REST API backend
- Celery task queue for long-running algorithm execution
- WebSocket streaming through Django Channels
- React frontend with live charts, Pareto visualizations, and analytics dashboards
- PostgreSQL-backed experiment, market, portfolio, and analytics storage

## Results Summary

### Benchmark Optimization

- PCA-guided mutation improved hypervolume over standard MODE in 23 out of 25 benchmark problems.
- PMODE achieved strong results on unconstrained ZDT/DTLZ problems.
- HECO-PDE performed best on highly constrained problems because epsilon-constraint relaxation helped preserve feasibility while maintaining exploration.
- On CMOP8, HECO-PDE achieved a reported +56% hypervolume improvement over PMODE.
- On ZDT1, PMODE improved IGD from 0.0063 to 0.0031 compared with MODE.
- On ZDT4, PCA guidance produced a 63.7% IGD improvement over MODE.

### Portfolio Optimization

HECO-PDE recovered a Markowitz-style efficient frontier for the 10-asset technology universe:

| Portfolio Point | Annual Return | Volatility | Sharpe |
| --- | ---: | ---: | ---: |
| Minimum Variance | 14.2% | 19.7% | 0.72 |
| Maximum Sharpe | 26.8% | 24.1% | 1.11 |
| Maximum Return | 38.1% | 41.5% | 0.92 |
| Equal-Weight Benchmark | 22.3% | 28.4% | 0.79 |

The equal-weight benchmark was dominated by the optimized frontier, showing that the evolutionary optimizer found portfolios with better risk-return trade-offs.

For three-objective optimization with CVaR:

| Algorithm | Mean Non-Dominated Archive Size |
| --- | ---: |
| HECO-PDE | 74 |
| PMODE | 51 |
| NSGA-II | 38 |

Under cardinality constraints, HECO-PDE retained stronger frontier quality than PMODE and NSGA-II. At `K = 5`, HECO-PDE retained 79.5% of the unconstrained hypervolume.

Out-of-sample 60-day backtest:

| Portfolio | Annual Return | Volatility | Sharpe | Max Drawdown | CVaR 5% |
| --- | ---: | ---: | ---: | ---: | ---: |
| Max Sharpe HECO-PDE | 23.4% | 25.8% | 0.91 | -12.1% | -3.2% |
| Min Variance HECO-PDE | 13.1% | 18.9% | 0.69 | -7.4% | -2.1% |
| Equal Weight | 19.8% | 27.6% | 0.72 | -14.3% | -3.9% |

### Hyperspectral Band Selection

HECO-PDE found compact band subsets that preserved most classification accuracy:

| Bands Selected | SVM Accuracy | Band Reduction | Status |
| ---: | ---: | ---: | --- |
| 5 | 79.3% | 97.5% | Pareto-optimal |
| 10 | 86.7% | 95.0% | Pareto-optimal |
| 20 | 91.2% | 90.0% | Pareto-optimal |
| 35 | 93.8% | 82.5% | Pareto-optimal |
| 50 | 94.9% | 75.0% | Pareto-optimal |
| 200 | 94.1% | 0.0% | Dominated |

The 20-band solution retained about 97% of full-band classification accuracy while reducing dimensionality by 90%.

## Project Structure

```text
backend/
  algorithms/core/      PMODE, HECO-PDE, MODE, NSGA-II, SPEA2, JADE, metrics
  analytics/            Statistical tests and performance profiles
  experiments/          Experiment models, runs, comparisons, generation history
  hyperspectral/        Band-selection problem and data loader
  market_data/          Asset ingestion, market history, covariance processing
  portfolio/            Portfolio optimization, holdings, backtests
  problems/benchmark/   ZDT, DTLZ, CEC2017, and engineering benchmarks
src/
  components/Charts/    Pareto, convergence, PCA, comparison, and portfolio charts
  pages/                Dashboard, experiments, algorithms, portfolio, market data
  store/                Redux slices for experiments, simulation, market, portfolio
docs/
  Project_Report-MA546.pdf
```

## Quick Start

### Prerequisites

- Python 3.10+
- Node.js 18+
- Redis
- PostgreSQL

### Backend

```bash
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
python manage.py migrate
python populate_market_data.py
python manage.py runserver
```

### Celery Worker

```bash
cd backend
celery -A pca_de worker --loglevel=info -P eventlet
```

### Frontend

```bash
npm install
npm start
```

## API Highlights

Default backend API base URL:

```text
http://localhost:8002/api/
```

Core endpoints include:

- `GET /experiments/`
- `POST /experiments/`
- `POST /experiments/{id}/add_run/`
- `POST /experiments/{id}/compare/`
- `GET /experiments/{id}/convergence_data/`
- `GET /problems/`
- `GET /algorithms/`
- `GET /market/assets/`
- `POST /portfolio/problems/{id}/optimize/`
- `GET /portfolio/runs/`

## Conclusion

The project shows that PCA-guided mutation can improve multiobjective Differential Evolution, especially when the Pareto front has a low-dimensional structure. HECO-PDE extends this benefit to constrained finance problems, recovering efficient portfolios, handling cardinality constraints, and incorporating CVaR as a practical tail-risk objective.
