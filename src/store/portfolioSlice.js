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
      });
  },
});

export const { setCurrentRun } = portfolioSlice.actions;
export default portfolioSlice.reducer;
