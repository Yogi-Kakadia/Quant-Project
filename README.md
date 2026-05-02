# PCA-DE Lab: Multiobjective Optimization Framework
### Applied to Quantitative Finance & Hyperspectral Remote Sensing

A world-class research and simulation platform that implements advanced PCA-enhanced evolutionary algorithms (PMODE/HECO-PDE) and applies them to complex real-world problems.

---

## 🌟 Key Features

### 1. Advanced Algorithm Library
- **PMODE & HECO-PDE:** State-of-the-art PCA-guided Differential Evolution.
- **SPEA2 & JADE:** Strength Pareto and Adaptive DE for scientific benchmarking.
- **NSGA-II & MODE:** Classic reference baselines.

### 2. Quantitative Finance Module
- **End-to-End Pipeline:** Automated `yfinance` data ingestion.
- **Portfolio Optimization:** Markowitz Mean-Variance, CVaR (Tail Risk), and Black-Litterman models.
- **Analytics:** Performance attribution (Brinson), Factor exposure, and Equity Curve backtesting.

### 3. Hyperspectral Research Lab (Thakur Extension)
- **Wrapper Approach:** Automated Band Selection using SVM/KNN classifiers.
- **Spectral Visualization:** Interactive spectral signature plots and subset selection.
- **Dual Objectives:** Optimize for accuracy vs. subset sparsity.

### 4. Interactive 3D Visualizations
- **3D Pareto Fronts:** Rotate and explore the efficient frontier in real-time.
- **PCA Scree Plots:** Visualize the population geometry and explained variance.
- **WebSocket Streaming:** Watch algorithms evolve frame-by-frame.

---

## 🚀 Quick Start Guide

### 1. Prerequisites
- **Python 3.10+**
- **Node.js 18+**
- **Redis Server** (required for async tasks and WebSockets)
- **PostgreSQL** (standard Django setup)

### 2. Backend Setup
```bash
cd backend
python -m venv venv
# Windows: venv\Scripts\activate | Linux: source venv/bin/activate
pip install -r requirements.txt
python manage.py migrate
```

### 3. Initializing Research Data
Run the following script to populate real stock data (Tech Giants) and initialize the hyperspectral surrogate:
```bash
python populate_market_data.py
```

### 4. Running the Platform
You need **three terminal windows** open:

**Terminal 1: Django API & WebSockets**
```bash
python manage.py runserver
```

**Terminal 2: Celery Worker (Evaluation Engine)**
```bash
# Windows:
celery -A pca_de worker --loglevel=info -P eventlet
# Linux:
celery -A pca_de worker --loglevel=info
```

**Terminal 3: React Frontend**
```bash
npm install
npm start
```

---

## 🔬 Research Context
This project is based on the research paper:
> *“Multiobjective Differential Evolution Enhanced with Principle Component Analysis for Constrained Optimization”* (Huang et al., 2019)

And extended with the methodology from Dr. Manoj Thakur's work:
> *“Multiobjective evolutionary algorithm based wrapper approach for hyperspectral band selection”*

---

## 📂 Project Structure
- `/backend/algorithms`: Core optimization logic (PMODE, SPEA2, etc.)
- `/backend/market_data`: Financial data fetchers and PCA processors.
- `/backend/hyperspectral`: Wrapper-based band selection engine.
- `/src/pages`: Interactive React dashboards and research labs.
- `/src/components/Charts`: Advanced Plotly.js and Recharts visualizations.
