import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { experimentsAPI } from '../api/client';

export const fetchExperiments = createAsyncThunk(
  'experiments/fetchAll',
  async () => {
    const res = await experimentsAPI.list();
    return res.data.results || res.data;
  }
);

export const fetchExperiment = createAsyncThunk(
  'experiments/fetchOne',
  async (id) => {
    const res = await experimentsAPI.get(id);
    return res.data;
  }
);

export const createExperiment = createAsyncThunk(
  'experiments/create',
  async (data) => {
    const res = await experimentsAPI.create(data);
    return res.data;
  }
);

export const addRunToExperiment = createAsyncThunk(
  'experiments/addRun',
  async ({ experimentId, runData }) => {
    const res = await experimentsAPI.addRun(experimentId, runData);
    return { experimentId, run: res.data };
  }
);

export const deleteExperiment = createAsyncThunk(
  'experiments/delete',
  async (id) => {
    await experimentsAPI.delete(id);
    return id;
  }
);

const experimentsSlice = createSlice({
  name: 'experiments',
  initialState: {
    list: [],
    current: null,
    loading: false,
    error: null,
  },
  reducers: {
    updateRunStatus(state, action) {
      const { experimentId, runId, status, metrics } = action.payload;
      const exp = state.list.find(e => e.id === experimentId) || state.current;
      if (exp) {
        const run = exp.runs?.find(r => r.id === runId);
        if (run) {
          run.status = status;
          if (metrics) {
            run.final_hypervolume = metrics.hypervolume;
            run.final_igd = metrics.igd;
          }
        }
      }
    },
    clearCurrent(state) {
      state.current = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchExperiments.pending, (state) => { state.loading = true; })
      .addCase(fetchExperiments.fulfilled, (state, action) => {
        state.loading = false;
        state.list = Array.isArray(action.payload) ? action.payload : action.payload?.results ?? [];
      })
      .addCase(fetchExperiments.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message;
      })
      .addCase(fetchExperiment.pending, (state) => { state.loading = true; })
      .addCase(fetchExperiment.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message;
      })
      .addCase(fetchExperiment.fulfilled, (state, action) => {
        state.loading = false;
        state.current = action.payload;
        const idx = state.list.findIndex(e => e.id === action.payload.id);
        if (idx >= 0) state.list[idx] = action.payload;
        else state.list.push(action.payload);
      })
      .addCase(createExperiment.fulfilled, (state, action) => {
        state.list.unshift(action.payload);
        state.current = action.payload;
      })
      .addCase(addRunToExperiment.fulfilled, (state, action) => {
        const { experimentId, run } = action.payload;
        
        // Update in list
        const expInList = state.list.find(e => e.id === experimentId);
        if (expInList) {
          if (!expInList.runs) expInList.runs = [];
          expInList.runs.push(run);
        }
        
        // Update current if it matches
        if (state.current?.id === experimentId) {
          if (!state.current.runs) state.current.runs = [];
          state.current.runs.push(run);
        }
      })
      .addCase(deleteExperiment.fulfilled, (state, action) => {
        state.list = state.list.filter(e => e.id !== action.payload);
        if (state.current?.id === action.payload) state.current = null;
      });
  },
});

export const { updateRunStatus, clearCurrent } = experimentsSlice.actions;
export default experimentsSlice.reducer;
