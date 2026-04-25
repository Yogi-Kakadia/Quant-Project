# PCA-DE Lab — Setup Guide

## Project Overview
Full-stack implementation of:
**"Multiobjective Differential Evolution Enhanced with Principle Component Analysis for Constrained Optimization"**
(Huang et al., 2019, Swarm and Evolutionary Computation)

### Features
- PMODE and HECO-PDE algorithms (paper's main contributions)
- MODE (baseline, no PCA) and NSGA-II (classic EA reference)
- 25+ benchmark problems: ZDT1-6, DTLZ1-7, CEC2017 C1-C8, 5 engineering problems
- Real-time algorithm monitoring via WebSocket
- Live Pareto front animation, convergence charts, PCA variance plots
- Statistical comparison: Wilcoxon rank-sum tests, radar charts, C-metric
- Solution evaluator for any problem

---

## Prerequisites
- Python 3.10+
- Node.js 18+
- PostgreSQL 14+
- Redis 7+ (for Celery task queue and WebSocket channel layer)

---

## 1. Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv
# Windows:
venv\Scripts\activate
# Linux/Mac:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt
```

### 2. Database Setup

```bash
# Option A: Use psql to run the setup script
psql -U postgres -f setup_db.sql

# Option B: Create manually
# In psql: CREATE DATABASE pca_de_db;
```

### 3. Configure Environment

Copy `.env.example` to `.env` and update:
```
DB_NAME=pca_de_db
DB_USER=postgres          # your postgres username
DB_PASSWORD=your_password
DB_HOST=localhost
DB_PORT=5432
REDIS_URL=redis://localhost:6379/0
```

### 4. Run Migrations

```bash
cd backend
python manage.py migrate
python manage.py createsuperuser  # optional
```

### 5. Start Services

Open **4 separate terminals**:

**Terminal 1 — Django (ASGI/WebSocket via Daphne):**
```bash
cd backend
daphne -b 0.0.0.0 -p 8000 pca_de.asgi:application
```

**Terminal 2 — Celery Worker (algorithm execution):**
```bash
cd backend
celery -A pca_de worker --loglevel=info --concurrency=4
```

**Terminal 3 — Redis (if not running as service):**
```bash
redis-server
```

**Terminal 4 — React Frontend:**
```bash
# In project root
npm start
```

Open http://localhost:3000

---

## Architecture

```
pca-de-project/
├── backend/                    # Django backend
│   ├── algorithms/
│   │   ├── core/
│   │   │   ├── base.py         # Individual, AlgorithmConfig, BaseOptimizer
│   │   │   ├── pca_de.py       # PMODE, HECO-PDE, MODE algorithms
│   │   │   ├── nsga2.py        # NSGA-II reference algorithm
│   │   │   └── metrics.py      # HV, IGD, GD, spread, Wilcoxon tests
│   │   ├── tasks.py            # Celery async execution + WebSocket streaming
│   │   └── views.py            # Algorithm info REST API
│   ├── problems/
│   │   └── benchmark/
│   │       ├── zdt.py          # ZDT1-6
│   │       ├── dtlz.py         # DTLZ1-7 (scalable objectives)
│   │       ├── cec2017.py      # CEC 2017 constrained C1-C8
│   │       └── engineering.py  # Welded beam, pressure vessel, etc.
│   ├── experiments/
│   │   ├── models.py           # Experiment, AlgorithmRun, Generation
│   │   ├── views.py            # Full REST API + comparison endpoint
│   │   └── serializers.py
│   ├── consumers/
│   │   └── simulation.py       # WebSocket consumer (real-time streaming)
│   └── pca_de/
│       ├── settings.py         # PostgreSQL, Redis, Channels, Celery
│       └── asgi.py             # ASGI routing (HTTP + WebSocket)
└── src/                        # React frontend
    ├── store/                  # Redux: experiments + simulation state
    ├── api/                    # Axios API clients + WebSocket factory
    ├── hooks/                  # useSimulationWebSocket
    ├── components/
    │   ├── Charts/             # Pareto front, convergence, PCA, comparison
    │   └── Layout/             # Sidebar, Layout
    └── pages/                  # Dashboard, NewExperiment, ExperimentDetail,
                                # Problems, Algorithms, About
```

## REST API Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/experiments/ | List all experiments |
| POST | /api/experiments/ | Create experiment |
| GET | /api/experiments/{id}/ | Get experiment detail |
| POST | /api/experiments/{id}/add_run/ | Add algorithm run and start it |
| POST | /api/experiments/{id}/compare/ | Run statistical comparison |
| GET | /api/experiments/{id}/convergence_data/ | Per-gen metric history |
| GET | /api/experiments/runs/{id}/pareto_animation/ | Pareto frame-by-frame |
| GET | /api/experiments/runs/{id}/pca_analysis/ | PCA variance history |
| GET | /api/problems/ | List all benchmark problems |
| POST | /api/problems/{name}/evaluate/ | Evaluate a single solution |
| GET | /api/algorithms/ | List algorithms with parameter docs |

## WebSocket API

Connect to: `ws://localhost:8000/ws/simulation/<run_id>/`

Messages received:
- `{type: "started", algorithm, problem, max_gen}`
- `{type: "generation", generation, total, progress, pareto_front, metrics, pca_info}`
- `{type: "completed", final_metrics}`
- `{type: "error", error}`

Send cancel: `{type: "cancel"}`
