// Redux slice for appointments (patient, doctor and admin views use it).
import { createSlice, createAsyncThunk, createSelector } from '@reduxjs/toolkit';
import { appointmentService } from '../../services/index.js';
import { computeStats } from '../../utils/appointments.js';

// Helper: wrap a service call so errors become { message, errors }
const thunk = (type, fn) => createAsyncThunk(type, async (arg, { rejectWithValue }) => {
  try {
    return (await fn(arg)).data;
  } catch (error) {
    return rejectWithValue({ message: error.message, errors: error.errors, status: error.status });
  }
});

export const fetchAppointments = thunk('appointments/fetchAll', (params) => appointmentService.list(params));
export const fetchAppointment = thunk('appointments/fetchOne', (id) => appointmentService.get(id));
export const createAppointment = thunk('appointments/create', (data) => appointmentService.create(data));
export const rescheduleAppointment = thunk('appointments/reschedule', ({ id, ...data }) => appointmentService.reschedule(id, data));
export const changeAppointmentStatus = thunk('appointments/status', ({ id, status, reason }) => appointmentService.setStatus(id, status, reason));
export const addAppointmentNote = thunk('appointments/addNote', ({ id, text }) => appointmentService.addNote(id, text));
export const editAppointmentNote = thunk('appointments/editNote', ({ id, noteId, text }) => appointmentService.editNote(id, noteId, text));

const initialState = {
  items: [],
  status: 'idle',
  error: null,
  current: null,
  currentStatus: 'idle',
  currentError: null,
  saving: false,
};

// Replace an appointment in the list (or add it) — keeps list and details in sync
function upsert(state, appointment) {
  const index = state.items.findIndex((a) => a.id === appointment.id);
  if (index === -1) state.items.unshift(appointment);
  else state.items[index] = appointment;
  if (state.current?.id === appointment.id) state.current = appointment;
}

const appointmentsSlice = createSlice({
  name: 'appointments',
  initialState,
  reducers: {
    // after a review is written, mark the appointment without refetching
    markReviewed(state, action) {
      const item = state.items.find((a) => a.id === action.payload);
      if (item) item.reviewed = true;
      if (state.current?.id === action.payload) state.current.reviewed = true;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAppointments.pending, (state) => { state.status = 'loading'; state.error = null; })
      .addCase(fetchAppointments.fulfilled, (state, action) => { state.status = 'succeeded'; state.items = action.payload; })
      .addCase(fetchAppointments.rejected, (state, action) => { state.status = 'failed'; state.error = action.payload?.message; })
      .addCase(fetchAppointment.pending, (state) => { state.currentStatus = 'loading'; state.currentError = null; })
      .addCase(fetchAppointment.fulfilled, (state, action) => { state.currentStatus = 'succeeded'; state.current = action.payload; upsert(state, action.payload); })
      .addCase(fetchAppointment.rejected, (state, action) => { state.currentStatus = 'failed'; state.currentError = action.payload; });

    // All write operations share the same pending/fulfilled/rejected handling
    [createAppointment, rescheduleAppointment, changeAppointmentStatus, addAppointmentNote, editAppointmentNote].forEach((asyncThunk) => {
      builder
        .addCase(asyncThunk.pending, (state) => { state.saving = true; })
        .addCase(asyncThunk.fulfilled, (state, action) => { state.saving = false; upsert(state, action.payload); })
        .addCase(asyncThunk.rejected, (state) => { state.saving = false; });
    });
  },
});

export const { markReviewed } = appointmentsSlice.actions;
export default appointmentsSlice.reducer;

// ---------- Selectors ----------
export const selectAppointments = (state) => state.appointments.items;
export const selectAppointmentsStatus = (state) => state.appointments.status;
export const selectAppointmentStats = createSelector([selectAppointments], (items) => computeStats(items));
