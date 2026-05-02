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
        state.assets = action.payload;
      })
      .addCase(fetchAssets.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message;
      })
      .addCase(fetchUniverses.fulfilled, (state, action) => {
        state.universes = action.payload;
      })
      .addCase(fetchUniverseDetail.fulfilled, (state, action) => {
        state.currentUniverse = action.payload;
      });
  },
});

export const { setCurrentUniverse } = marketSlice.actions;
export default marketSlice.reducer;
