import { describe, it, expect, vi } from 'vitest';
import { createAppStore } from '../store/index.js';
import { resetStore } from '../store/actions.js';
import { appointmentService, notificationService, doctorService } from '../services/index.js';
import { fetchAppointments, changeAppointmentStatus, createAppointment, markReviewed, selectAppointmentStats } from './appointments/appointmentsSlice.js';
import { fetchNotifications, markNotificationRead } from './notifications/notificationsSlice.js';
import { fetchDoctors, selectFeaturedDoctors } from './doctors/doctorsSlice.js';

const appt = (id, status, date = '2099-01-01') => ({ id, status, date, time: '10:00', doctorId: 'd1', fee: 100, reviewed: false });

describe('appointments slice', () => {
  it('handles loading → success', async () => {
    const store = createAppStore();
    let resolve;
    vi.spyOn(appointmentService, 'list').mockReturnValue(new Promise((r) => { resolve = r; }));
    const promise = store.dispatch(fetchAppointments());
    expect(store.getState().appointments.status).toBe('loading');
    resolve({ data: [appt('a1', 'pending'), appt('a2', 'completed', '2000-01-01')] });
    await promise;
    expect(store.getState().appointments.status).toBe('succeeded');
    expect(selectAppointmentStats(store.getState())).toMatchObject({ total: 2, pending: 1, completed: 1 });
  });

  it('stores the error message on failure', async () => {
    const store = createAppStore();
    vi.spyOn(appointmentService, 'list').mockRejectedValue(new Error('Server down'));
    await store.dispatch(fetchAppointments());
    expect(store.getState().appointments).toMatchObject({ status: 'failed', error: 'Server down' });
  });

  it('updates the list after a status change (upsert)', async () => {
    const store = createAppStore();
    vi.spyOn(appointmentService, 'list').mockResolvedValue({ data: [appt('a1', 'pending')] });
    await store.dispatch(fetchAppointments());
    vi.spyOn(appointmentService, 'setStatus').mockResolvedValue({ data: appt('a1', 'cancelled') });
    await store.dispatch(changeAppointmentStatus({ id: 'a1', status: 'cancelled' }));
    expect(store.getState().appointments.items[0].status).toBe('cancelled');
  });

  it('adds a newly created appointment and returns field errors on failure', async () => {
    const store = createAppStore();
    vi.spyOn(appointmentService, 'create').mockResolvedValueOnce({ data: appt('new', 'pending') });
    await store.dispatch(createAppointment({}));
    expect(store.getState().appointments.items[0].id).toBe('new');

    vi.spyOn(appointmentService, 'create').mockRejectedValueOnce(Object.assign(new Error('Slot taken'), { status: 409 }));
    const result = await store.dispatch(createAppointment({}));
    expect(result.payload).toMatchObject({ message: 'Slot taken', status: 409 });
    expect(store.getState().appointments.saving).toBe(false);
  });

  it('marks an appointment as reviewed', async () => {
    const store = createAppStore();
    vi.spyOn(appointmentService, 'list').mockResolvedValue({ data: [appt('a1', 'completed')] });
    await store.dispatch(fetchAppointments());
    store.dispatch(markReviewed('a1'));
    expect(store.getState().appointments.items[0].reviewed).toBe(true);
  });
});

describe('notifications slice', () => {
  it('counts unread and marks one as read', async () => {
    const store = createAppStore();
    vi.spyOn(notificationService, 'list').mockResolvedValue({ data: [{ id: 'n1', read: false }, { id: 'n2', read: false }], meta: { unread: 2 } });
    vi.spyOn(notificationService, 'markRead').mockResolvedValue({});
    await store.dispatch(fetchNotifications());
    await store.dispatch(markNotificationRead('n1'));
    expect(store.getState().notifications.unread).toBe(1);
  });
});

describe('logout reset', () => {
  it('clears user data but keeps the public doctor list', async () => {
    const store = createAppStore();
    vi.spyOn(doctorService, 'list').mockResolvedValue({ data: [{ id: 'd1', rating: 4, reviewCount: 1 }, { id: 'd2', rating: 5, reviewCount: 1 }] });
    vi.spyOn(appointmentService, 'list').mockResolvedValue({ data: [appt('a1', 'pending')] });
    await store.dispatch(fetchDoctors());
    await store.dispatch(fetchAppointments());
    expect(selectFeaturedDoctors(store.getState())[0].id).toBe('d2');
    store.dispatch(resetStore());
    expect(store.getState().appointments.items).toEqual([]);
    expect(store.getState().doctors.items).toHaveLength(2);
  });
});
