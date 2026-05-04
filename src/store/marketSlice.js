import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { marketAPI } from '../api/client';

export const fetchAssets = createAsyncThunk('market/fetchAssets', async () => {
  const response = await marketAPI.listAssets();
  return response.data;
});

export const fetchUniverses = createAsyncThunk('market/fetchUniverses', async () => {
  const response = await marketAPI.listUniverses();
  return response.data;
});

export const fetchUniverseDetail = createAsyncThunk('market/fetchUniverseDetail', async (id) => {
  const response = await marketAPI.getUniverse(id);
  const covResponse = await marketAPI.getLatestCovariance(id).catch(() => ({ data: null }));
  return { ...response.data, latest_covariance: covResponse.data };
});

export const processUniverseAnalytics = createAsyncThunk('market/processUniverseAnalytics', async (id) => {
  await marketAPI.processAnalytics(id);
  const response = await marketAPI.getUniverse(id);
  const covResponse = await marketAPI.getLatestCovariance(id).catch(() => ({ data: null }));
  return { ...response.data, latest_covariance: covResponse.data };
});

const marketSlice = createSlice({
  name: 'market',
  initialState: {
    assets: [],
    universes: [],
    currentUniverse: null,
    loading: false,
    error: null,
  },
  reducers: {
    setCurrentUniverse: (state, action) => {
      state.currentUniverse = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAssets.pending, (state) => { state.loading = true; })
      .addCase(fetchAssets.fulfilled, (state, action) => {
        state.loading = false;
        const p = action.payload;
        state.assets = Array.isArray(p) ? p : (p?.results ?? p?.assets ?? []);
      })
      .addCase(fetchAssets.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message;
      })
      .addCase(fetchUniverses.pending, (state) => { state.loading = true; })
      .addCase(fetchUniverses.fulfilled, (state, action) => {
        state.loading = false;
        const p = action.payload;
        state.universes = Array.isArray(p) ? p : (p?.results ?? p?.universes ?? []);
      })
      .addCase(fetchUniverses.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message;
      })
      .addCase(fetchUniverseDetail.fulfilled, (state, action) => {
        state.currentUniverse = action.payload;
      })
      .addCase(fetchUniverseDetail.rejected, (state) => {
        state.loading = false;
      })
      .addCase(processUniverseAnalytics.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(processUniverseAnalytics.fulfilled, (state, action) => {
        state.loading = false;
        state.currentUniverse = action.payload;
      })
      .addCase(processUniverseAnalytics.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message;
      });
  },
});

export const { setCurrentUniverse } = marketSlice.actions;
export default marketSlice.reducer;
