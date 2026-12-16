// Redux slice for doctors and specialties (shared by many pages).
import { createSlice, createAsyncThunk, createSelector } from '@reduxjs/toolkit';
import { doctorService } from '../../services/index.js';

export const fetchDoctors = createAsyncThunk('doctors/fetchAll', async (_, { rejectWithValue }) => {
  try {
    const res = await doctorService.list({});
    return res.data;
  } catch (error) {
    return rejectWithValue(error.message);
  }
}, {
  // do not refetch while a request is already running
  condition: (_, { getState }) => getState().doctors.status !== 'loading',
});

export const fetchSpecialties = createAsyncThunk('doctors/fetchSpecialties', async (_, { rejectWithValue }) => {
  try {
    return (await doctorService.specialties()).data;
  } catch (error) {
    return rejectWithValue(error.message);
  }
});

export const fetchDoctorById = createAsyncThunk('doctors/fetchOne', async (id, { rejectWithValue }) => {
  try {
    return (await doctorService.get(id)).data;
  } catch (error) {
    return rejectWithValue({ message: error.message, status: error.status });
  }
});

const initialState = {
  items: [],
  status: 'idle', // idle | loading | succeeded | failed
  error: null,
  specialties: [],
  specialtiesStatus: 'idle',
  selected: null,
  selectedStatus: 'idle',
  selectedError: null,
  lastFetched: null,
};

const doctorsSlice = createSlice({
  name: 'doctors',
  initialState,
  reducers: {
    clearSelectedDoctor(state) {
      state.selected = null;
      state.selectedStatus = 'idle';
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchDoctors.pending, (state) => { state.status = 'loading'; state.error = null; })
      .addCase(fetchDoctors.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.items = action.payload;
        state.lastFetched = Date.now();
      })
      .addCase(fetchDoctors.rejected, (state, action) => { state.status = 'failed'; state.error = action.payload || 'Could not load doctors'; })
      .addCase(fetchSpecialties.pending, (state) => { state.specialtiesStatus = 'loading'; })
      .addCase(fetchSpecialties.fulfilled, (state, action) => { state.specialtiesStatus = 'succeeded'; state.specialties = action.payload; })
      .addCase(fetchSpecialties.rejected, (state) => { state.specialtiesStatus = 'failed'; })
      .addCase(fetchDoctorById.pending, (state) => { state.selectedStatus = 'loading'; state.selectedError = null; })
      .addCase(fetchDoctorById.fulfilled, (state, action) => { state.selectedStatus = 'succeeded'; state.selected = action.payload; })
      .addCase(fetchDoctorById.rejected, (state, action) => { state.selectedStatus = 'failed'; state.selectedError = action.payload; });
  },
});

export const { clearSelectedDoctor } = doctorsSlice.actions;
export default doctorsSlice.reducer;

// ---------- Selectors ----------
export const selectDoctors = (state) => state.doctors.items;
export const selectDoctorsStatus = (state) => state.doctors.status;
export const selectSpecialties = (state) => state.doctors.specialties;
export const selectDoctorById = (state, id) => state.doctors.items.find((d) => d.id === id);

// Memoized: recomputed only when the doctor list changes
export const selectFeaturedDoctors = createSelector([selectDoctors], (doctors) =>
  [...doctors].sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount).slice(0, 4));
