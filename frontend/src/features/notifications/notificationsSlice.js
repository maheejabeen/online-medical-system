import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { notificationService } from '../../services/index.js';

export const fetchNotifications = createAsyncThunk('notifications/fetch', async (_, { rejectWithValue }) => {
  try {
    return await notificationService.list();
  } catch (error) {
    return rejectWithValue(error.message);
  }
});

export const markNotificationRead = createAsyncThunk('notifications/markRead', async (id) => {
  await notificationService.markRead(id);
  return id;
});

export const markAllNotificationsRead = createAsyncThunk('notifications/markAll', async () => {
  await notificationService.markAllRead();
});

export const deleteNotification = createAsyncThunk('notifications/delete', async (id) => {
  await notificationService.remove(id);
  return id;
});

const recount = (state) => { state.unread = state.items.filter((n) => !n.read).length; };

const notificationsSlice = createSlice({
  name: 'notifications',
  initialState: { items: [], unread: 0, status: 'idle', error: null },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchNotifications.pending, (state) => { if (state.status === 'idle') state.status = 'loading'; })
      .addCase(fetchNotifications.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.items = action.payload.data;
        state.unread = action.payload.meta.unread;
      })
      .addCase(fetchNotifications.rejected, (state, action) => { state.status = 'failed'; state.error = action.payload; })
      .addCase(markNotificationRead.fulfilled, (state, action) => {
        const item = state.items.find((n) => n.id === action.payload);
        if (item) item.read = true;
        recount(state);
      })
      .addCase(markAllNotificationsRead.fulfilled, (state) => {
        state.items.forEach((n) => { n.read = true; });
        state.unread = 0;
      })
      .addCase(deleteNotification.fulfilled, (state, action) => {
        state.items = state.items.filter((n) => n.id !== action.payload);
        recount(state);
      });
  },
});

export default notificationsSlice.reducer;
export const selectNotifications = (state) => state.notifications.items;
export const selectUnreadCount = (state) => state.notifications.unread;
