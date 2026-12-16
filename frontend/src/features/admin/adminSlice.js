import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { adminService } from '../../services/index.js';

export const fetchAdminDashboard = createAsyncThunk('admin/dashboard', async (_, { rejectWithValue }) => {
  try {
    return (await adminService.dashboard()).data;
  } catch (error) {
    return rejectWithValue(error.message);
  }
});

const adminSlice = createSlice({
  name: 'admin',
  initialState: { dashboard: null, status: 'idle', error: null },
  reducers: {
    // Called after admin actions that change counts (approve doctor etc.)
    invalidateDashboard(state) {
      state.status = 'idle';
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAdminDashboard.pending, (state) => { state.status = 'loading'; state.error = null; })
      .addCase(fetchAdminDashboard.fulfilled, (state, action) => { state.status = 'succeeded'; state.dashboard = action.payload; })
      .addCase(fetchAdminDashboard.rejected, (state, action) => { state.status = 'failed'; state.error = action.payload; });
  },
});

export const { invalidateDashboard } = adminSlice.actions;
export default adminSlice.reducer;
