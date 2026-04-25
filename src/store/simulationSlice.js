import { createSlice } from '@reduxjs/toolkit';

const simulationSlice = createSlice({
  name: 'simulation',
  initialState: {
    // keyed by runId
    runs: {},
  },
  reducers: {
    initRun(state, action) {
      const { runId, algorithm, problem, maxGen } = action.payload;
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
        history: [],   // {gen, metrics, paretoFront}
        error: null,
      };
    },
    updateGeneration(state, action) {
      const { runId, generation, total, progress, paretoFront, metrics, pcaInfo } = action.payload;
      const run = state.runs[runId];
      if (!run) return;
      run.currentGen = generation;
      run.progress = progress;
      run.paretoFront = paretoFront || [];
      run.metrics = metrics || {};
      run.pcaInfo = pcaInfo || null;
      // Store history snapshot every 10 gens
      if (generation % 10 === 0 || generation === total - 1) {
        run.history.push({
          gen: generation,
          metrics: { ...metrics },
          paretoFront: paretoFront ? paretoFront.slice(0, 200) : [],
        });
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
    clearRun(state, action) {
      delete state.runs[action.payload];
    },
  },
});

export const {
  initRun, updateGeneration, completeRun, failRun, cancelRun, clearRun
} = simulationSlice.actions;

export default simulationSlice.reducer;
