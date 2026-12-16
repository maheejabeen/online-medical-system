// Appointment helpers: status labels, permitted actions and statistics.
import { todayKey } from './dates.js';

export const STATUS_META = {
  pending: { label: 'Pending', tone: 'warning' },
  confirmed: { label: 'Confirmed', tone: 'info' },
  completed: { label: 'Completed', tone: 'success' },
  cancelled: { label: 'Cancelled', tone: 'danger' },
  rejected: { label: 'Declined', tone: 'danger' },
};

export const ACTIVE_STATUSES = ['pending', 'confirmed'];

export const isActive = (appointment) => ACTIVE_STATUSES.includes(appointment.status);

export const isUpcoming = (appointment, today = todayKey()) => isActive(appointment) && appointment.date >= today;

export const isPast = (appointment, today = todayKey()) => !isUpcoming(appointment, today);

// Same rules as the backend (backend is still the final check)
export const TRANSITIONS = {
  patient: { pending: ['cancelled'], confirmed: ['cancelled'] },
  doctor: { pending: ['confirmed', 'rejected'], confirmed: ['completed', 'cancelled'] },
  admin: { pending: ['confirmed', 'cancelled'], confirmed: ['completed', 'cancelled'] },
};

export function allowedActions(role, appointment, today = todayKey()) {
  const next = TRANSITIONS[role]?.[appointment.status] ?? [];
  // A future appointment cannot be completed yet
  return next.filter((status) => !(status === 'completed' && appointment.date > today));
}

export const canReschedule = (appointment, today = todayKey()) => isActive(appointment) && appointment.date >= today;

export const canReview = (appointment) => appointment.status === 'completed' && !appointment.reviewed;

// Statistics computed from the data (no hard-coded numbers)
export function computeStats(appointments, today = todayKey()) {
  const byStatus = appointments.reduce((acc, a) => {
    acc[a.status] = (acc[a.status] || 0) + 1;
    return acc;
  }, {});
  const upcoming = appointments.filter((a) => isUpcoming(a, today));
  const doctorsSeen = new Set(appointments.filter((a) => a.status === 'completed').map((a) => a.doctorId));
  const totalSpent = appointments.filter((a) => a.status === 'completed').reduce((sum, a) => sum + (a.fee || 0), 0);
  return {
    total: appointments.length,
    upcoming: upcoming.length,
    pending: byStatus.pending || 0,
    confirmed: byStatus.confirmed || 0,
    completed: byStatus.completed || 0,
    cancelled: (byStatus.cancelled || 0) + (byStatus.rejected || 0),
    today: appointments.filter((a) => a.date === today && a.status !== 'cancelled' && a.status !== 'rejected').length,
    doctorsSeen: doctorsSeen.size,
    totalSpent,
    next: [...upcoming].sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`))[0] || null,
  };
}

// Group by status for the tab counters
export function countByStatus(appointments) {
  const counts = { all: appointments.length, upcoming: 0, pending: 0, confirmed: 0, completed: 0, cancelled: 0 };
  appointments.forEach((a) => {
    if (isUpcoming(a)) counts.upcoming += 1;
    if (a.status === 'rejected') counts.cancelled += 1;
    else counts[a.status] += 1;
  });
  return counts;
}

export function filterByTab(appointments, tab) {
  if (tab === 'all') return appointments;
  if (tab === 'upcoming') return appointments.filter((a) => isUpcoming(a));
  if (tab === 'cancelled') return appointments.filter((a) => ['cancelled', 'rejected'].includes(a.status));
  return appointments.filter((a) => a.status === tab);
}

export function searchAppointments(appointments, term) {
  const t = term.trim().toLowerCase();
  if (!t) return appointments;
  return appointments.filter((a) =>
    [a.reference, a.reason, a.doctor?.name, a.doctor?.specialty, a.patient?.name].some((v) => v?.toLowerCase().includes(t)));
}

export function sortAppointments(appointments, sort = 'date-desc') {
  const key = (a) => `${a.date}T${a.time}`;
  const list = [...appointments];
  if (sort === 'date-asc') return list.sort((a, b) => key(a).localeCompare(key(b)));
  if (sort === 'status') return list.sort((a, b) => a.status.localeCompare(b.status));
  return list.sort((a, b) => key(b).localeCompare(key(a)));
}

// Monthly counts for charts: [{label, value}]
export function monthlyCounts(appointments, months = 6) {
  const result = [];
  for (let i = months - 1; i >= 0; i -= 1) {
    const d = new Date();
    d.setDate(1);
    d.setMonth(d.getMonth() - i);
    const prefix = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    result.push({ label: d.toLocaleDateString('en-US', { month: 'short' }), value: appointments.filter((a) => a.date.startsWith(prefix)).length });
  }
  return result;
}
