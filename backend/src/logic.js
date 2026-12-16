// Business rules shared by the routes.
import { list, findById, newId, now, save } from './db.js';
import { toDateKey, addDays, timeToMinutes, minutesToTime, overlaps } from './dates.js';

// ---------- Who is the logged-in user? ----------
export const doctorOf = (user) => list('doctors').find((d) => d.userId === user.id) || null;
export const patientOf = (user) => list('patients').find((p) => p.userId === user.id) || null;

// ---------- Doctors ----------
export const isListed = (doctor) => doctor.verificationStatus === 'approved' && doctor.active;

export function ratingOf(doctorId) {
  const reviews = list('reviews').filter((r) => r.doctorId === doctorId && !r.hidden);
  const avg = reviews.reduce((sum, r) => sum + r.rating, 0) / (reviews.length || 1);
  return { rating: Math.round(avg * 10) / 10, reviewCount: reviews.length };
}

// What patients may see about a doctor (hides license number and time-off list)
export function publicDoctor(doctor) {
  const { userId, licenseNumber, verificationNote, unavailable, ...rest } = doctor;
  return { ...rest, ...ratingOf(doctor.id), nextAvailable: nextFreeDate(doctor) };
}

// ---------- Time slots ----------
// Returns every slot of a doctor on a date, marked free or not, with a reason.
export function getSlots(doctor, date, ignoreAppointmentId = null) {
  const { schedule } = doctor;
  const day = new Date(`${date}T00:00:00`);
  const today = toDateKey();
  const empty = (message) => ({ date, slots: [], message });

  if (date < today) return empty('This date is in the past');
  if (date > toDateKey(addDays(new Date(), schedule.advanceBookingDays))) return empty(`Bookings open only ${schedule.advanceBookingDays} days ahead`);
  const hours = schedule.days[day.getDay()];
  if (!hours?.enabled) return empty('Doctor does not work on this day');
  const holiday = doctor.unavailable.find((u) => u.date === date && u.type === 'holiday');
  if (holiday) return empty(`Doctor is on leave: ${holiday.reason || 'Holiday'}`);

  const blocks = doctor.unavailable.filter((u) => u.date === date && u.type === 'block');
  const booked = new Set(list('appointments')
    .filter((a) => a.doctorId === doctor.id && a.date === date && ['pending', 'confirmed'].includes(a.status) && a.id !== ignoreAppointmentId)
    .map((a) => a.time));
  const nowMinutes = new Date().getHours() * 60 + new Date().getMinutes();
  const size = schedule.slotDuration;

  const slots = [];
  for (let m = timeToMinutes(hours.start); m + size <= timeToMinutes(hours.end); m += size) {
    if (schedule.breakStart && overlaps(m, m + size, timeToMinutes(schedule.breakStart), timeToMinutes(schedule.breakEnd))) continue;
    const time = minutesToTime(m);
    let reason = '';
    if (date === today && m <= nowMinutes) reason = 'Time has passed';
    else if (booked.has(time)) reason = 'Already booked';
    else if (blocks.some((b) => overlaps(m, m + size, timeToMinutes(b.startTime), timeToMinutes(b.endTime)))) reason = 'Doctor unavailable';
    slots.push({ time, available: !reason, reason });
  }
  return { date, slots, message: slots.some((s) => s.available) ? '' : 'No free slots on this date' };
}

// Returns an error message if the slot cannot be booked, otherwise ''
export function slotProblem(doctor, date, time, ignoreAppointmentId) {
  const { slots, message } = getSlots(doctor, date, ignoreAppointmentId);
  const slot = slots.find((s) => s.time === time);
  if (!slot) return message || "This time is outside the doctor's working hours";
  return slot.available ? '' : `This slot is not available (${slot.reason})`;
}

export function nextFreeDate(doctor) {
  for (let i = 0; i < 14; i += 1) {
    const date = toDateKey(addDays(new Date(), i));
    if (getSlots(doctor, date).slots.some((s) => s.available)) return date;
  }
  return null;
}

// ---------- Appointments ----------
// Allowed status changes for each role: { from: [to, ...] }
export const TRANSITIONS = {
  patient: { pending: ['cancelled'], confirmed: ['cancelled'] },
  doctor: { pending: ['confirmed', 'rejected'], confirmed: ['completed', 'cancelled'] },
  admin: { pending: ['confirmed', 'cancelled'], confirmed: ['completed', 'cancelled'] },
};

// Add short doctor + patient details so the frontend needs only one request
export function withPeople(a) {
  const doctor = findById('doctors', a.doctorId);
  const patient = findById('patients', a.patientId);
  return {
    ...a,
    doctor: doctor && { id: doctor.id, name: doctor.name, specialty: doctor.specialty, image: doctor.image, location: doctor.location },
    patient: patient && { id: patient.id, name: patient.name, gender: patient.gender, dob: patient.dob, phone: patient.phone, email: patient.email },
    reviewed: list('reviews').some((r) => r.appointmentId === a.id),
  };
}

// Patients see their own, doctors see theirs, admin sees all
export function appointmentsFor(user) {
  if (user.role === 'admin') return list('appointments');
  if (user.role === 'doctor') return list('appointments').filter((a) => a.doctorId === doctorOf(user)?.id);
  return list('appointments').filter((a) => a.patientId === patientOf(user)?.id);
}

export const canSee = (user, a) => appointmentsFor(user).includes(a);

// ---------- Notifications & activity log ----------
export function notify(userId, type, title, message) {
  if (!userId) return;
  list('notifications').unshift({ id: newId('nt'), userId, type, title, message, read: false, createdAt: now() });
  save();
}

export function notifyAdmins(type, title, message) {
  list('users').filter((u) => u.role === 'admin').forEach((u) => notify(u.id, type, title, message));
}

// Short action text only — never passwords or medical details
export function logActivity(user, action, type, details = '') {
  list('activity').unshift({ id: newId('ac'), userId: user.id, userName: user.name, role: user.role, action, type, details, createdAt: now() });
  save();
}

// ---------- Last N months, for charts ----------
export function lastMonths(count = 6) {
  return Array.from({ length: count }, (_, i) => {
    const d = new Date();
    d.setDate(1);
    d.setMonth(d.getMonth() - (count - 1 - i));
    return { key: toDateKey(d).slice(0, 7), label: d.toLocaleDateString('en-US', { month: 'short' }) };
  });
}

// Remove the password hash before sending a user
export const safeUser = ({ passwordHash, ...user }) => user;

// Admins manage accounts but do not receive health details
export const withoutHealth = ({ allergies, conditions, pastConditions, medications, bloodGroup, ...rest }) => rest;
