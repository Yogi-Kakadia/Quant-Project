import { createSlice } from '@reduxjs/toolkit';

const simulationSlice = createSlice({
  name: 'simulation',
  initialState: {
    // keyed by runId
    runs: {},
  },
  reducers: {
    initRun(state, action) {
      const { runId, algorithm, problem, maxGen, fresh = false } = action.payload;
      const existing = state.runs[runId];
      // On reconnect (not fresh), preserve existing history so charts don't lose data
      if (!fresh && existing) {
        existing.algorithm = algorithm;
        existing.maxGen = maxGen;
        existing.status = 'running';
        return;
      }
      state.runs[runId] = {
        runId,
        algorithm,
        problem,
        maxGen,
        status: 'running',
        currentGen: 0,
        progress: 0,
        paretoFront: [],
        population: [],
        metrics: {},
        pcaInfo: null,
        history: [],
        error: null,
      };
    },
    updateGeneration(state, action) {
      const { runId, generation, total, progress, paretoFront, metrics, pcaInfo } = action.payload;
      const run = state.runs[runId];
      if (!run) return;
      run.currentGen = generation;
      run.maxGen = total || run.maxGen;
      run.progress = progress;
      run.paretoFront = paretoFront || [];
      run.metrics = metrics || {};
      run.pcaInfo = pcaInfo || null;
      const existingIdx = run.history.findIndex(h => h.gen === generation);
      const point = {
        gen: generation,
        metrics: { ...metrics },
        paretoFront: paretoFront ? paretoFront.slice(0, 50) : [],
      };
      if (existingIdx >= 0) {
        run.history[existingIdx] = point;
      } else {
        run.history.push(point);
        run.history.sort((a, b) => a.gen - b.gen);
      }
    },
    completeRun(state, action) {
      const { runId, finalMetrics } = action.payload;
      const run = state.runs[runId];
      if (run) {
        run.status = 'completed';
        run.metrics = finalMetrics || run.metrics;
        run.progress = 100;
      }
    },
    failRun(state, action) {
      const { runId, error } = action.payload;
      const run = state.runs[runId];
      if (run) {
        run.status = 'failed';
        run.error = error;
      }
    },
    cancelRun(state, action) {
      const run = state.runs[action.payload];
      if (run) run.status = 'cancelled';
    },
    seedHistory(state, action) {
      const { runId, frames } = action.payload;
      const run = state.runs[runId];
      if (!run || !frames?.length) return;
      const merged = new Map(run.history.map(h => [h.gen, h]));
      frames.forEach(f => {
        merged.set(f.generation, {
        gen: f.generation,
        metrics: {
          hypervolume: f.hypervolume ?? null,
          igd: f.igd ?? null,
          igd_plus: f.igd_plus ?? null,
          gd: f.gd ?? null,
          spread: f.spread ?? null,
          n_pareto: f.n_pareto ?? null,
          n_feasible: f.n_feasible ?? null,
        },
          paretoFront: f.pareto_front ? f.pareto_front.slice(0, 50) : [],
        });
      });
      run.history = Array.from(merged.values()).sort((a, b) => a.gen - b.gen);
    },
    clearRun(state, action) {
      delete state.runs[action.payload];
    },
  },
});

export const {
  initRun, updateGeneration, completeRun, failRun, cancelRun, clearRun, seedHistory
} = simulationSlice.actions;

export default simulationSlice.reducer;
