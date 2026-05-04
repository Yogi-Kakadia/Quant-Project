import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { portfolioAPI } from '../api/client';

export const fetchPortfolioProblems = createAsyncThunk('portfolio/fetchProblems', async () => {
  const response = await portfolioAPI.listProblems();
  return response.data;
});

export const fetchPortfolioRuns = createAsyncThunk('portfolio/fetchRuns', async () => {
  const response = await portfolioAPI.listRuns();
  return response.data;
});

export const optimizePortfolio = createAsyncThunk('portfolio/optimize', async ({ id, algorithm, config }) => {
  const response = await portfolioAPI.optimize(id, { algorithm, config });
  return response.data;
});

export const createAndOptimizePortfolio = createAsyncThunk(
  'portfolio/createAndOptimize',
  async ({ universe, objectives, constraints, algorithm, config }, { rejectWithValue }) => {
    try {
      const problemResponse = await portfolioAPI.createProblem({
        name: `${universe.name} Portfolio`,
        description: `Multi-objective allocation for ${universe.name}`,
        universe: universe.id,
        problem_type: 'multi_objective',
        objectives,
        constraints,
        parameters: {
          lookback_days: universe.lookback_days,
        },
      });
      const response = await portfolioAPI.optimize(problemResponse.data.id, { algorithm, config });
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || error.message);
    }
  }
);

const portfolioSlice = createSlice({
  name: 'portfolio',
  initialState: {
    problems: [],
    runs: [],
    currentRun: null,
    loading: false,
    error: null,
  },
  reducers: {
    setCurrentRun: (state, action) => {
      state.currentRun = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchPortfolioProblems.fulfilled, (state, action) => {
        state.problems = action.payload;
      })
      .addCase(fetchPortfolioRuns.fulfilled, (state, action) => {
        state.runs = action.payload;
      })
      .addCase(optimizePortfolio.pending, (state) => {
        state.loading = true;
      })
      .addCase(optimizePortfolio.fulfilled, (state) => {
        state.loading = false;
      })
      .addCase(optimizePortfolio.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message;
      })
      .addCase(createAndOptimizePortfolio.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createAndOptimizePortfolio.fulfilled, (state) => {
        state.loading = false;
      })
      .addCase(createAndOptimizePortfolio.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || action.error.message;
      });
  },
});

export const { setCurrentRun } = portfolioSlice.actions;
export default portfolioSlice.reducer;
