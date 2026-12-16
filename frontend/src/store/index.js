// Redux store: combines the feature slices.
// UI-only state (modals, form inputs) stays in components with useState.
import { configureStore, combineReducers } from '@reduxjs/toolkit';
import doctorsReducer from '../features/doctors/doctorsSlice.js';
import appointmentsReducer from '../features/appointments/appointmentsSlice.js';
import notificationsReducer from '../features/notifications/notificationsSlice.js';
import adminReducer from '../features/admin/adminSlice.js';
import { resetStore } from './actions.js';

const appReducer = combineReducers({
  doctors: doctorsReducer,
  appointments: appointmentsReducer,
  notifications: notificationsReducer,
  admin: adminReducer,
});

// On logout, clear user-specific data but keep the public doctor list
const rootReducer = (state, action) => {
  if (action.type === resetStore.type) {
    return appReducer({ doctors: state?.doctors }, action);
  }
  return appReducer(state, action);
};

export function createAppStore(preloadedState) {
  return configureStore({ reducer: rootReducer, preloadedState });
}

export const store = createAppStore();
