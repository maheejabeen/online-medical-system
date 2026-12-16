// All REST API routes, grouped by feature.
// Pattern for every route: check access → validate → change data → save → send JSON.
import { Router } from 'express';
import { db, list, findById, newId, now, save, resetDb } from './db.js';
import { auth, allow, validate, fail, hashPassword, checkPassword, createToken, revokeToken } from './middleware.js';
import {
  doctorOf, patientOf, isListed, publicDoctor, ratingOf, getSlots, slotProblem, TRANSITIONS, withPeople,
  appointmentsFor, canSee, notify, notifyAdmins, logActivity, lastMonths, safeUser, withoutHealth,
} from './logic.js';
import { toDateKey, addDays, timeToMinutes, overlaps } from './dates.js';

const router = Router();
const ok = (res, data, message, status = 200) => res.status(status).json({ success: true, message, data });
const has = (text, search) => String(text ?? '').toLowerCase().includes(String(search).toLowerCase());
const byNewest = (a, b) => b.createdAt.localeCompare(a.createdAt);

// =====================================================================
// PUBLIC
// =====================================================================
router.get('/health', (req, res) => ok(res, { uptime: Math.round(process.uptime()) }, 'API is running'));

router.get('/public/stats', (req, res) => {
  const doctors = list('doctors').filter(isListed);
  const ratings = doctors.map((d) => ratingOf(d.id).rating).filter(Boolean);
  ok(res, {
    doctors: doctors.length,
    specialties: list('specialties').filter((s) => s.active).length,
    completedConsultations: list('appointments').filter((a) => a.status === 'completed').length,
    cities: new Set(doctors.map((d) => d.location.city)).size,
    averageRating: Math.round((ratings.reduce((a, b) => a + b, 0) / (ratings.length || 1)) * 10) / 10,
  });
});

router.post('/contact', validate({ name: 'required|min:2|max:60', email: 'required|email', subject: 'required|min:3|max:100', message: 'required|min:10|max:1000' }), (req, res) => {
  list('contactMessages').unshift({ id: newId('cm'), ...req.body, createdAt: now() });
  notifyAdmins('support', 'New contact message', req.body.subject);
  ok(res, null, 'Thank you! Our team will reply within 1–2 working days (demo).', 201);
});

// =====================================================================
// AUTH
// =====================================================================
const findByEmail = (email) => list('users').find((u) => u.email === String(email).toLowerCase());

router.post('/auth/register', validate({
  name: 'required|min:2|max:60', email: 'required|email', phone: 'required|phone',
  password: 'required|password', confirmPassword: 'required|same:password', acceptTerms: 'accepted',
}), (req, res) => {
  const { name, email, phone, password } = req.body;
  if (!db.data.settings.allowRegistration) throw fail(403, 'New registrations are paused by the administrator');
  if (findByEmail(email)) throw fail(409, 'An account with this email already exists');
  const user = { id: newId('u'), name, email: email.toLowerCase(), phone, role: 'patient', status: 'active', passwordHash: hashPassword(password), createdAt: now() };
  const patient = {
    id: newId('p'), userId: user.id, name, email: user.email, phone, gender: '', dob: '', address: '', city: '', bloodGroup: 'Unknown',
    allergies: [], conditions: [], pastConditions: [], medications: [], emergencyContact: { name: '', relation: '', phone: '' }, createdAt: now(),
  };
  user.patientId = patient.id;
  list('users').unshift(user);
  list('patients').unshift(patient);
  save();
  notify(user.id, 'system', 'Welcome to Online Medical System', 'Your account is ready. This is a demonstration platform.');
  logActivity(user, 'Registered an account', 'auth');
  ok(res, { token: createToken(user), user: safeUser(user) }, 'Registration successful', 201);
});

// Doctors apply; they can log in only after an admin approves them
router.post('/auth/register-doctor', validate({
  name: 'required|min:2|max:60', email: 'required|email', phone: 'required|phone', password: 'required|password',
  specialty: 'required', experience: 'required|range:0,60', licenseNumber: 'required|min:4|max:30', city: 'required|max:40',
}), (req, res) => {
  const { name, email, phone, password, specialty, experience, licenseNumber, city } = req.body;
  if (findByEmail(email)) throw fail(409, 'An account with this email already exists');
  if (!list('specialties').some((s) => s.name === specialty)) throw fail(400, 'Choose a valid specialty');
  const user = { id: newId('u'), name: name.startsWith('Dr.') ? name : `Dr. ${name}`, email: email.toLowerCase(), phone, role: 'doctor', status: 'pending', passwordHash: hashPassword(password), createdAt: now() };
  const days = Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((d) => [d, { enabled: d >= 1 && d <= 5, start: '09:00', end: '17:00' }]));
  const doctor = {
    id: newId('d'), userId: user.id, name: user.name, email: user.email, gender: '', specialty, experience: Number(experience), fee: 500,
    qualifications: ['MBBS'], languages: ['English'], consultationModes: ['in-person'], services: [], bio: '', image: null,
    location: { city, clinic: 'To be updated', address: city }, licenseNumber, verificationStatus: 'pending',
    verificationNote: 'Waiting for review', active: false, unavailable: [], createdAt: now(),
    schedule: { slotDuration: db.data.settings.defaultSlotDuration, breakStart: '13:00', breakEnd: '14:00', advanceBookingDays: 30, days },
  };
  user.doctorId = doctor.id;
  list('users').unshift(user);
  list('doctors').push(doctor);
  save();
  notifyAdmins('system', 'New doctor application', `${user.name} (${specialty}) applied to join.`);
  ok(res, null, 'Application submitted. An administrator will review it.', 201);
});

router.post('/auth/login', validate({ email: 'required|email', password: 'required' }), (req, res) => {
  const user = findByEmail(req.body.email);
  // Same message for wrong email or wrong password (does not reveal which emails exist)
  if (!user || !checkPassword(req.body.password, user.passwordHash)) throw fail(401, 'Incorrect email or password');
  if (user.status === 'pending') throw fail(403, 'Your doctor application is still under review');
  if (user.status !== 'active') throw fail(403, 'This account is deactivated. Please contact support.');
  logActivity(user, 'Logged in', 'auth');
  ok(res, { token: createToken(user), user: safeUser(user) }, `Welcome back, ${user.name}`);
});

router.post('/auth/logout', auth, (req, res) => {
  revokeToken(req.token);
  ok(res, null, 'Logged out');
});

router.get('/auth/me', auth, (req, res) => ok(res, safeUser(req.user)));

router.put('/auth/me', auth, validate({ name: 'min:2|max:60', phone: 'phone' }), (req, res) => {
  if (req.body.name) req.user.name = req.body.name;
  if (req.body.phone) req.user.phone = req.body.phone;
  save();
  ok(res, safeUser(req.user), 'Account updated');
});

router.post('/auth/change-password', auth, validate({ currentPassword: 'required', newPassword: 'required|password' }), (req, res) => {
  if (!checkPassword(req.body.currentPassword, req.user.passwordHash)) throw fail(400, 'Current password is incorrect', { currentPassword: 'Current password is incorrect' });
  req.user.passwordHash = hashPassword(req.body.newPassword);
  save();
  ok(res, null, 'Password changed');
});

// =====================================================================
// DOCTORS (public)
// =====================================================================
router.get('/doctors', (req, res) => {
  const { search, specialty, city, mode, availableOn, sort = 'rating' } = req.query;
  let doctors = list('doctors').filter(isListed).map(publicDoctor);
  if (search) doctors = doctors.filter((d) => has(d.name, search) || has(d.specialty, search) || has(d.location.city, search));
  if (specialty) doctors = doctors.filter((d) => d.specialty === specialty);
  if (city) doctors = doctors.filter((d) => has(d.location.city, city));
  if (mode) doctors = doctors.filter((d) => d.consultationModes.includes(mode));
  if (availableOn) doctors = doctors.filter((d) => getSlots(findById('doctors', d.id), availableOn).slots.some((s) => s.available));
  const sorters = { rating: (a, b) => b.rating - a.rating, experience: (a, b) => b.experience - a.experience, 'fee-asc': (a, b) => a.fee - b.fee, name: (a, b) => a.name.localeCompare(b.name) };
  ok(res, doctors.sort(sorters[sort] || sorters.rating));
});

router.get('/doctors/specialties', (req, res) => {
  const doctors = list('doctors').filter(isListed);
  ok(res, list('specialties').filter((s) => s.active)
    .map((s) => ({ ...s, doctorCount: doctors.filter((d) => d.specialty === s.name).length }))
    .sort((a, b) => a.name.localeCompare(b.name)));
});

router.get('/doctors/:id', (req, res) => {
  const doctor = findById('doctors', req.params.id);
  if (!doctor || !isListed(doctor)) throw fail(404, 'Doctor not found');
  const reviews = list('reviews').filter((r) => r.doctorId === doctor.id && !r.hidden).sort(byNewest).map((r) => {
    const [first, last = ''] = (findById('patients', r.patientId)?.name || 'Patient').split(' ');
    return { ...r, patientName: last ? `${first} ${last[0]}.` : first }; // privacy: "Mahesh K."
  });
  ok(res, { ...publicDoctor(doctor), reviews });
});

router.get('/doctors/:id/availability', (req, res) => {
  const doctor = findById('doctors', req.params.id);
  if (!doctor || !isListed(doctor)) throw fail(404, 'Doctor not found');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(req.query.date || '')) throw fail(400, 'Query "date" (YYYY-MM-DD) is required');
  ok(res, {
    ...getSlots(doctor, req.query.date),
    workingDays: Object.entries(doctor.schedule.days).filter(([, d]) => d.enabled).map(([k]) => Number(k)),
    holidays: doctor.unavailable.filter((u) => u.type === 'holiday').map((u) => u.date),
    advanceBookingDays: doctor.schedule.advanceBookingDays,
  });
});

// Everything below needs a login
router.use(auth);

router.get('/announcements', (req, res) => {
  const audience = { patient: 'patients', doctor: 'doctors' }[req.user.role];
  ok(res, list('announcements').filter((a) => a.published && (a.audience === 'all' || a.audience === audience)).sort(byNewest));
});

// =====================================================================
// APPOINTMENTS
// =====================================================================
function loadAppointment(req) {
  const a = findById('appointments', req.params.id);
  if (!a || !canSee(req.user, a)) throw fail(404, 'Appointment not found');
  return a;
}
const userIdOfDoctor = (a) => findById('doctors', a.doctorId)?.userId;
const userIdOfPatient = (a) => findById('patients', a.patientId)?.userId;

// GET /appointments?status=&doctorId=&patientId=&from=&to=&search=
router.get('/appointments', (req, res) => {
  const { status, doctorId, patientId, from, to, search } = req.query;
  let items = appointmentsFor(req.user);
  if (status) items = items.filter((a) => a.status === status);
  if (doctorId) items = items.filter((a) => a.doctorId === doctorId);
  if (patientId) items = items.filter((a) => a.patientId === patientId);
  if (from) items = items.filter((a) => a.date >= from);
  if (to) items = items.filter((a) => a.date <= to);
  let result = items.map(withPeople);
  if (search) result = result.filter((a) => [a.reference, a.reason, a.doctor?.name, a.patient?.name].some((v) => has(v, search)));
  ok(res, result.sort((a, b) => `${b.date}${b.time}`.localeCompare(`${a.date}${a.time}`)));
});

router.get('/appointments/:id', (req, res) => ok(res, withPeople(loadAppointment(req))));

router.post('/appointments', allow('patient'), validate({
  doctorId: 'required', date: 'required|date', time: 'required|time', mode: 'required|in:in-person,video,phone', reason: 'required|min:5|max:300',
}), (req, res) => {
  const patient = patientOf(req.user);
  const { doctorId, date, time, mode, reason } = req.body;
  const doctor = findById('doctors', doctorId);
  if (!doctor || !isListed(doctor)) throw fail(404, 'Doctor not found');
  if (!doctor.consultationModes.includes(mode)) throw fail(400, `${doctor.name} does not offer ${mode} consultations`);
  const problem = slotProblem(doctor, date, time);
  if (problem) throw fail(409, problem);
  if (list('appointments').some((a) => a.patientId === patient.id && a.date === date && a.time === time && ['pending', 'confirmed'].includes(a.status))) {
    throw fail(409, 'You already have another appointment at this time');
  }
  const a = {
    id: newId('a'), reference: `OMS-${newId('x').slice(2, 8).toUpperCase()}`, patientId: patient.id, doctorId, date, time,
    duration: doctor.schedule.slotDuration, mode, reason, status: 'pending', fee: doctor.fee, cancellationReason: '', notes: [],
    history: [{ status: 'pending', at: now(), by: 'patient', note: 'Appointment requested' }], createdAt: now(),
  };
  list('appointments').unshift(a);
  save();
  notify(req.user.id, 'appointment', 'Booking request sent', `Your request with ${doctor.name} on ${date} at ${time} is waiting for confirmation.`);
  notify(doctor.userId, 'appointment', 'New appointment request', `${patient.name} requested ${date} at ${time}.`);
  logActivity(req.user, 'Booked an appointment', 'appointment', `With ${doctor.name}`);
  ok(res, withPeople(a), 'Appointment requested', 201);
});

// Reschedule (new date / time / type)
router.put('/appointments/:id', validate({ date: 'required|date', time: 'required|time', mode: 'in:in-person,video,phone', reason: 'max:300' }), (req, res) => {
  const a = loadAppointment(req);
  if (!['pending', 'confirmed'].includes(a.status)) throw fail(400, 'Only pending or confirmed appointments can be rescheduled');
  const doctor = findById('doctors', a.doctorId);
  const { date, time, mode = a.mode, reason } = req.body;
  if (!doctor.consultationModes.includes(mode)) throw fail(400, `This doctor does not offer ${mode} consultations`);
  const problem = slotProblem(doctor, date, time, a.id);
  if (problem) throw fail(409, problem);
  const old = `${a.date} ${a.time}`;
  // A patient's change needs the doctor to confirm again
  a.status = req.user.role === 'patient' ? 'pending' : req.user.role === 'doctor' ? 'confirmed' : a.status;
  Object.assign(a, { date, time, mode });
  a.history.push({ status: a.status, at: now(), by: req.user.role, note: `Rescheduled from ${old}${reason ? ` — ${reason}` : ''}` });
  save();
  const text = `${a.reference} moved from ${old} to ${date} ${time}.`;
  if (req.user.role !== 'patient') notify(userIdOfPatient(a), 'reschedule', 'Appointment rescheduled', text);
  if (req.user.role !== 'doctor') notify(userIdOfDoctor(a), 'reschedule', 'Appointment rescheduled', text);
  logActivity(req.user, 'Rescheduled an appointment', 'appointment', a.reference);
  ok(res, withPeople(a), 'Appointment rescheduled');
});

// Confirm / reject / cancel / complete — each role has its own allowed changes
router.patch('/appointments/:id/status', validate({ status: 'required|in:confirmed,rejected,cancelled,completed', reason: 'max:300' }), (req, res) => {
  const a = loadAppointment(req);
  const { status, reason = '' } = req.body;
  if (!TRANSITIONS[req.user.role][a.status]?.includes(status)) throw fail(400, `A ${req.user.role} cannot change "${a.status}" to "${status}"`);
  if (status === 'rejected' && reason.length < 5) throw fail(400, 'Please give a reason for declining', { reason: 'Reason is required (5+ characters)' });
  if (status === 'completed' && a.date > toDateKey()) throw fail(400, 'A future appointment cannot be completed');
  a.status = status;
  if (['cancelled', 'rejected'].includes(status)) a.cancellationReason = reason || 'No reason given';
  a.history.push({ status, at: now(), by: req.user.role, note: reason || `Marked as ${status}` });
  save();
  const text = `${a.reference} on ${a.date} at ${a.time} is now ${status}.${reason ? ` Reason: ${reason}` : ''}`;
  const type = status === 'cancelled' ? 'cancellation' : 'appointment';
  if (req.user.role !== 'patient') notify(userIdOfPatient(a), type, `Appointment ${status}`, text);
  if (req.user.role !== 'doctor') notify(userIdOfDoctor(a), type, `Appointment ${status}`, text);
  logActivity(req.user, `Marked appointment ${status}`, 'appointment', a.reference);
  ok(res, withPeople(a), `Appointment ${status}`);
});

router.delete('/appointments/:id', allow('admin'), (req, res) => {
  const index = list('appointments').findIndex((a) => a.id === req.params.id);
  if (index === -1) throw fail(404, 'Appointment not found');
  list('appointments').splice(index, 1);
  save();
  ok(res, null, 'Appointment deleted');
});

// Consultation notes (only the treating doctor)
router.post('/appointments/:id/notes', allow('doctor'), validate({ text: 'required|min:3|max:2000' }), (req, res) => {
  const a = loadAppointment(req);
  a.notes.push({ id: newId('n'), text: req.body.text, createdAt: now(), updatedAt: null });
  save();
  ok(res, withPeople(a), 'Note saved', 201);
});

router.put('/appointments/:id/notes/:noteId', allow('doctor'), validate({ text: 'required|min:3|max:2000' }), (req, res) => {
  const a = loadAppointment(req);
  const note = a.notes.find((n) => n.id === req.params.noteId);
  if (!note) throw fail(404, 'Note not found');
  Object.assign(note, { text: req.body.text, updatedAt: now() });
  save();
  ok(res, withPeople(a), 'Note updated');
});

// =====================================================================
// PATIENTS
// =====================================================================
function patientSummary(p) {
  const appts = list('appointments').filter((a) => a.patientId === p.id);
  const last = appts.filter((a) => a.status === 'completed').map((a) => a.date).sort().pop();
  return { ...p, status: findById('users', p.userId)?.status, appointmentCount: appts.length, lastVisit: last || null };
}

// Doctors see only patients who booked with them; admins see everyone (without health data)
router.get('/patients', allow('doctor', 'admin'), (req, res) => {
  const { search, status, gender } = req.query;
  let patients = list('patients');
  if (req.user.role === 'doctor') {
    const ids = new Set(appointmentsFor(req.user).map((a) => a.patientId));
    patients = patients.filter((p) => ids.has(p.id));
  }
  let result = patients.map(patientSummary);
  if (req.user.role === 'admin') result = result.map(withoutHealth);
  if (search) result = result.filter((p) => has(p.name, search) || has(p.email, search) || has(p.phone, search));
  if (status) result = result.filter((p) => p.status === status);
  if (gender) result = result.filter((p) => p.gender === gender);
  ok(res, result.sort((a, b) => (b.lastVisit || '').localeCompare(a.lastVisit || '')));
});

function loadPatient(req) {
  const patient = req.params.id === 'me' ? patientOf(req.user) : findById('patients', req.params.id);
  if (!patient) throw fail(404, 'Patient not found');
  const allowed = req.user.role === 'admin'
    || patientOf(req.user)?.id === patient.id
    || (req.user.role === 'doctor' && appointmentsFor(req.user).some((a) => a.patientId === patient.id));
  if (!allowed) throw fail(403, 'You cannot view this patient');
  return patient;
}

router.get('/patients/:id', (req, res) => {
  const patient = loadPatient(req);
  const appointments = appointmentsFor(req.user).filter((a) => a.patientId === patient.id).map(withPeople).sort((a, b) => b.date.localeCompare(a.date));
  const data = patientSummary(patient);
  ok(res, { ...(req.user.role === 'admin' ? withoutHealth(data) : data), appointments });
});

router.put('/patients/:id', allow('patient', 'admin'), validate({
  name: 'min:2|max:60', phone: 'phone', dob: 'date', gender: 'in:male,female,other,prefer-not-to-say',
  address: 'max:200', bloodGroup: 'in:A+,A-,B+,B-,AB+,AB-,O+,O-,Unknown',
}), (req, res) => {
  const patient = loadPatient(req);
  if (req.body.dob && req.body.dob > toDateKey()) throw fail(400, 'Date of birth cannot be in the future', { dob: 'Date of birth cannot be in the future' });
  const fields = ['name', 'phone', 'dob', 'gender', 'address', 'city', 'bloodGroup', 'allergies', 'conditions', 'pastConditions', 'medications', 'emergencyContact'];
  fields.forEach((f) => { if (req.body[f] !== undefined) patient[f] = req.body[f]; });
  const user = findById('users', patient.userId); // keep the login account in sync
  if (req.body.name) user.name = req.body.name;
  if (req.body.phone) user.phone = req.body.phone;
  save();
  logActivity(req.user, 'Updated patient profile', 'profile');
  ok(res, patientSummary(patient), 'Profile saved');
});

// =====================================================================
// DOCTOR PORTAL (logged-in doctor)
// =====================================================================
const myDoctor = (req) => doctorOf(req.user);

router.get('/doctor/profile', allow('doctor'), (req, res) => {
  const d = myDoctor(req);
  ok(res, { ...publicDoctor(d), licenseNumber: d.licenseNumber, phone: req.user.phone });
});

router.put('/doctor/profile', allow('doctor'), validate({ name: 'min:2|max:60', experience: 'range:0,60', fee: 'range:0,100000', bio: 'max:1000', phone: 'phone' }), (req, res) => {
  const d = myDoctor(req);
  ['name', 'gender', 'bio', 'languages', 'qualifications', 'services', 'location'].forEach((f) => { if (req.body[f] !== undefined) d[f] = req.body[f]; });
  if (req.body.experience !== undefined) d.experience = Number(req.body.experience);
  if (req.body.fee !== undefined) d.fee = Number(req.body.fee);
  if (req.body.consultationModes) {
    if (!req.body.consultationModes.length) throw fail(400, 'Choose at least one consultation type');
    d.consultationModes = req.body.consultationModes;
  }
  if (req.body.name) req.user.name = req.body.name;
  if (req.body.phone) req.user.phone = req.body.phone;
  save();
  ok(res, publicDoctor(d), 'Profile saved');
});

router.get('/doctor/schedule', allow('doctor'), (req, res) => {
  const d = myDoctor(req);
  ok(res, { schedule: d.schedule, unavailable: [...d.unavailable].sort((a, b) => a.date.localeCompare(b.date)) });
});

router.put('/doctor/schedule', allow('doctor'), validate({ slotDuration: 'required|in:15,20,30,45,60', advanceBookingDays: 'required|range:1,90', breakStart: 'time', breakEnd: 'time' }), (req, res) => {
  const { slotDuration, breakStart, breakEnd, advanceBookingDays, days = {} } = req.body;
  const errors = {};
  if (Boolean(breakStart) !== Boolean(breakEnd)) errors.breakEnd = 'Give both break times, or neither';
  else if (breakStart && breakEnd <= breakStart) errors.breakEnd = 'Break end must be after break start';
  const enabled = Object.entries(days).filter(([, day]) => day.enabled);
  if (!enabled.length) errors.days = 'Enable at least one working day';
  enabled.forEach(([key, day]) => {
    if (!day.start || !day.end || day.end <= day.start) errors[`day${key}`] = 'End time must be after start time';
    else if (timeToMinutes(day.end) - timeToMinutes(day.start) < Number(slotDuration)) errors[`day${key}`] = 'Shorter than one slot';
  });
  if (Object.keys(errors).length) throw fail(400, 'Please fix the schedule', errors);
  const d = myDoctor(req);
  d.schedule = { slotDuration: Number(slotDuration), breakStart: breakStart || null, breakEnd: breakEnd || null, advanceBookingDays: Number(advanceBookingDays), days };
  save();
  logActivity(req.user, 'Updated weekly schedule', 'schedule');
  ok(res, { schedule: d.schedule, unavailable: d.unavailable }, 'Schedule saved');
});

// Holidays and blocked hours — overlapping blocks are not allowed
const timeOffRules = validate({ date: 'required|date', type: 'required|in:holiday,block', startTime: 'time', endTime: 'time', reason: 'max:120' });

function checkTimeOff(doctor, { date, type, startTime, endTime }, ignoreId) {
  if (date < toDateKey()) throw fail(400, 'Date cannot be in the past', { date: 'Date cannot be in the past' });
  const sameDay = doctor.unavailable.filter((u) => u.date === date && u.id !== ignoreId);
  if (sameDay.some((u) => u.type === 'holiday')) throw fail(409, 'This date is already a holiday');
  if (type === 'holiday') return;
  if (!startTime || !endTime || endTime <= startTime) throw fail(400, 'End time must be after start time', { endTime: 'End time must be after start time' });
  const clash = sameDay.find((u) => overlaps(timeToMinutes(startTime), timeToMinutes(endTime), timeToMinutes(u.startTime), timeToMinutes(u.endTime)));
  if (clash) throw fail(409, `Overlaps with an existing block (${clash.startTime}–${clash.endTime})`);
}

function saveTimeOff(req, res, item, created) {
  const affected = list('appointments').filter((a) => a.doctorId === myDoctor(req).id && a.date === item.date && ['pending', 'confirmed'].includes(a.status)
    && (item.type === 'holiday' || overlaps(timeToMinutes(a.time), timeToMinutes(a.time) + a.duration, timeToMinutes(item.startTime), timeToMinutes(item.endTime))));
  save();
  logActivity(req.user, item.type === 'holiday' ? 'Saved a holiday' : 'Saved a blocked time', 'schedule', item.date);
  res.status(created ? 201 : 200).json({
    success: true, data: item, affectedAppointments: affected.map((a) => a.reference),
    message: affected.length ? `Saved. ${affected.length} existing appointment(s) fall in this time — please reschedule them.` : 'Saved',
  });
}

router.post('/doctor/availability', allow('doctor'), timeOffRules, (req, res) => {
  const d = myDoctor(req);
  checkTimeOff(d, req.body);
  const { date, type, startTime, endTime, reason = '' } = req.body;
  const item = { id: newId('ua'), date, type, startTime: type === 'block' ? startTime : null, endTime: type === 'block' ? endTime : null, reason };
  d.unavailable.push(item);
  saveTimeOff(req, res, item, true);
});

router.put('/doctor/availability/:id', allow('doctor'), timeOffRules, (req, res) => {
  const d = myDoctor(req);
  const item = d.unavailable.find((u) => u.id === req.params.id);
  if (!item) throw fail(404, 'Time off not found');
  checkTimeOff(d, req.body, item.id);
  const { date, type, startTime, endTime, reason = '' } = req.body;
  Object.assign(item, { date, type, startTime: type === 'block' ? startTime : null, endTime: type === 'block' ? endTime : null, reason });
  saveTimeOff(req, res, item, false);
});

router.delete('/doctor/availability/:id', allow('doctor'), (req, res) => {
  const d = myDoctor(req);
  d.unavailable = d.unavailable.filter((u) => u.id !== req.params.id);
  save();
  ok(res, null, 'Removed');
});

// Numbers for the doctor dashboard and analytics
router.get('/doctor/stats', allow('doctor'), (req, res) => {
  const d = myDoctor(req);
  const appts = appointmentsFor(req.user);
  const count = (...statuses) => appts.filter((a) => statuses.includes(a.status)).length;
  const today = toDateKey();
  const finished = count('completed', 'cancelled', 'rejected');
  const reviews = list('reviews').filter((r) => r.doctorId === d.id && !r.hidden);
  ok(res, {
    ...ratingOf(d.id),
    total: appts.length,
    upcoming: appts.filter((a) => a.date >= today && ['pending', 'confirmed'].includes(a.status)).length,
    pending: count('pending'),
    completed: count('completed'),
    cancelled: count('cancelled', 'rejected'),
    cancellationRate: finished ? Math.round((count('cancelled', 'rejected') / finished) * 100) : 0,
    totalPatients: new Set(appts.map((a) => a.patientId)).size,
    week: Array.from({ length: 7 }, (_, i) => {
      const day = addDays(new Date(), i - 6);
      const key = toDateKey(day);
      return { label: day.toLocaleDateString('en-US', { weekday: 'short' }), value: appts.filter((a) => a.date === key && a.status !== 'rejected').length };
    }),
    months: lastMonths().map(({ key, label }) => {
      const inMonth = appts.filter((a) => a.date.startsWith(key));
      return { label, total: inMonth.length, completed: inMonth.filter((a) => a.status === 'completed').length, cancelled: inMonth.filter((a) => ['cancelled', 'rejected'].includes(a.status)).length };
    }),
    modes: ['in-person', 'video', 'phone'].map((m) => ({ label: m, value: appts.filter((a) => a.mode === m).length })),
    ratingBreakdown: [5, 4, 3, 2, 1].map((star) => ({ label: `${star}★`, value: reviews.filter((r) => r.rating === star).length })),
  });
});

// =====================================================================
// MEDICAL RECORDS & PRESCRIPTIONS
// =====================================================================
// Patient: own records. Doctor: only their own patients (?patientId=). Admin: never.
function recordPatientId(req) {
  if (req.user.role === 'patient') return patientOf(req.user).id;
  if (req.user.role === 'doctor' && appointmentsFor(req.user).some((a) => a.patientId === req.query.patientId)) return req.query.patientId;
  throw fail(403, 'You cannot open these medical records');
}

router.get('/medical-records', (req, res) => {
  const patientId = recordPatientId(req);
  ok(res, list('medicalRecords').filter((r) => r.patientId === patientId).sort((a, b) => b.date.localeCompare(a.date)));
});

// Demo upload: only the file name and size are stored, never the file
router.post('/medical-records', allow('patient'), validate({
  title: 'required|min:3|max:80', type: 'required|in:Lab Report,Imaging,Discharge Summary,Vaccination,Other', fileName: 'required|max:120', date: 'date',
}), (req, res) => {
  if (!/\.(pdf|jpe?g|png)$/i.test(req.body.fileName)) throw fail(400, 'Only PDF, JPG or PNG files are allowed', { fileName: 'Only PDF, JPG or PNG files' });
  const record = {
    id: newId('mr'), patientId: patientOf(req.user).id, title: req.body.title, type: req.body.type, fileName: req.body.fileName,
    fileSize: Number(req.body.fileSize) || 0, date: req.body.date || toDateKey(), doctorName: '—', uploadedBy: 'patient',
    summary: 'Uploaded by patient (demo — the file itself is not stored).', createdAt: now(),
  };
  list('medicalRecords').unshift(record);
  save();
  ok(res, record, 'Record added (demo upload)', 201);
});

router.delete('/medical-records/:id', allow('patient'), (req, res) => {
  const record = findById('medicalRecords', req.params.id);
  if (!record || record.patientId !== patientOf(req.user).id || record.uploadedBy !== 'patient') throw fail(404, 'Record not found');
  db.data.medicalRecords = list('medicalRecords').filter((r) => r.id !== record.id);
  save();
  ok(res, null, 'Record deleted');
});

router.get('/prescriptions', (req, res) => {
  const patientId = recordPatientId(req);
  ok(res, list('prescriptions').filter((p) => p.patientId === patientId).map((p) => {
    const d = findById('doctors', p.doctorId);
    return { ...p, doctor: d && { id: d.id, name: d.name, specialty: d.specialty } };
  }).sort((a, b) => b.date.localeCompare(a.date)));
});

// =====================================================================
// REVIEWS
// =====================================================================
const withNames = (r) => ({ ...r, patientName: findById('patients', r.patientId)?.name || 'Patient', doctorName: findById('doctors', r.doctorId)?.name || 'Doctor' });

router.get('/reviews', (req, res) => {
  const { rating, visibility, search } = req.query;
  let reviews = list('reviews');
  if (req.user.role === 'patient') reviews = reviews.filter((r) => r.patientId === patientOf(req.user).id);
  if (req.user.role === 'doctor') reviews = reviews.filter((r) => r.doctorId === doctorOf(req.user).id && !r.hidden);
  if (rating) reviews = reviews.filter((r) => r.rating === Number(rating));
  if (visibility) reviews = reviews.filter((r) => r.hidden === (visibility === 'hidden'));
  let result = reviews.map(withNames);
  if (search) result = result.filter((r) => has(r.comment, search) || has(r.patientName, search) || has(r.doctorName, search));
  ok(res, result.sort(byNewest));
});

router.post('/reviews', allow('patient'), validate({ appointmentId: 'required', rating: 'required|range:1,5', comment: 'required|min:10|max:500' }), (req, res) => {
  const a = findById('appointments', req.body.appointmentId);
  if (!a || a.patientId !== patientOf(req.user).id) throw fail(404, 'Appointment not found');
  if (a.status !== 'completed') throw fail(400, 'You can review only completed consultations');
  if (list('reviews').some((r) => r.appointmentId === a.id)) throw fail(409, 'You already reviewed this consultation');
  const review = { id: newId('r'), doctorId: a.doctorId, patientId: a.patientId, appointmentId: a.id, rating: Number(req.body.rating), comment: req.body.comment, hidden: false, createdAt: now() };
  list('reviews').unshift(review);
  save();
  notify(userIdOfDoctor(a), 'review', 'New patient review', `You received a ${review.rating}-star review.`);
  ok(res, withNames(review), 'Thank you for your review', 201);
});

// Patient edits own review; admin can only hide / unhide
router.put('/reviews/:id', validate({ rating: 'range:1,5', comment: 'min:10|max:500' }), (req, res) => {
  const review = findById('reviews', req.params.id);
  if (!review) throw fail(404, 'Review not found');
  if (req.user.role === 'admin') {
    review.hidden = Boolean(req.body.hidden);
  } else if (patientOf(req.user)?.id === review.patientId) {
    if (req.body.rating) review.rating = Number(req.body.rating);
    if (req.body.comment) review.comment = req.body.comment;
    review.updatedAt = now();
  } else {
    throw fail(403, 'You can edit only your own reviews');
  }
  save();
  ok(res, withNames(review), req.user.role === 'admin' ? (review.hidden ? 'Review hidden' : 'Review visible again') : 'Review updated');
});

router.delete('/reviews/:id', allow('patient', 'admin'), (req, res) => {
  const review = findById('reviews', req.params.id);
  if (!review || (req.user.role === 'patient' && review.patientId !== patientOf(req.user).id)) throw fail(404, 'Review not found');
  db.data.reviews = list('reviews').filter((r) => r.id !== review.id);
  save();
  ok(res, null, 'Review deleted');
});

// =====================================================================
// NOTIFICATIONS
// =====================================================================
const myNotifications = (req) => list('notifications').filter((n) => n.userId === req.user.id);

router.get('/notifications', (req, res) => {
  const items = myNotifications(req).sort(byNewest);
  res.json({ success: true, data: items, meta: { unread: items.filter((n) => !n.read).length } });
});

router.patch('/notifications/read-all', (req, res) => {
  myNotifications(req).forEach((n) => { n.read = true; });
  save();
  ok(res, null, 'All notifications marked as read');
});

router.patch('/notifications/:id/read', (req, res) => {
  const n = myNotifications(req).find((x) => x.id === req.params.id);
  if (!n) throw fail(404, 'Notification not found');
  n.read = true;
  save();
  ok(res, n);
});

router.delete('/notifications/:id', (req, res) => {
  db.data.notifications = list('notifications').filter((n) => !(n.id === req.params.id && n.userId === req.user.id));
  save();
  ok(res, null, 'Notification deleted');
});

// =====================================================================
// SUPPORT TICKETS
// =====================================================================
router.get('/support/tickets', (req, res) => {
  const { status, priority, search } = req.query;
  let tickets = list('tickets');
  if (req.user.role !== 'admin') tickets = tickets.filter((t) => t.userId === req.user.id);
  if (status && status !== 'all') tickets = tickets.filter((t) => t.status === status);
  if (priority) tickets = tickets.filter((t) => t.priority === priority);
  if (search) tickets = tickets.filter((t) => has(t.subject, search) || has(t.number, search) || has(t.userName, search));
  ok(res, [...tickets].sort(byNewest));
});

router.post('/support/tickets', validate({
  subject: 'required|min:5|max:100', category: 'required|in:appointments,technical,account,billing,records,other', priority: 'in:low,medium,high', message: 'required|min:10|max:1000',
}), (req, res) => {
  const { subject, category, priority = 'medium', message } = req.body;
  const ticket = {
    id: newId('t'), number: `TKT-${1001 + list('tickets').length}`, userId: req.user.id, userName: req.user.name, role: req.user.role,
    subject, category, priority, message, status: 'open', responses: [], createdAt: now(), updatedAt: now(),
  };
  list('tickets').unshift(ticket);
  save();
  notifyAdmins('support', 'New support ticket', `${ticket.number}: ${subject}`);
  ok(res, ticket, `Ticket ${ticket.number} created`, 201);
});

// Admin: change status and reply. Owner: reply or close.
router.patch('/support/tickets/:id', validate({ status: 'in:open,in-progress,resolved,closed', response: 'max:1000' }), (req, res) => {
  const t = findById('tickets', req.params.id);
  if (!t || (req.user.role !== 'admin' && t.userId !== req.user.id)) throw fail(404, 'Ticket not found');
  const { status, response } = req.body;
  if (req.user.role !== 'admin' && status && status !== 'closed') throw fail(403, 'You can only close your own ticket');
  if (response) t.responses.push({ by: req.user.role === 'admin' ? 'Support Team' : req.user.name, role: req.user.role, message: response, createdAt: now() });
  if (status) t.status = status;
  t.updatedAt = now();
  save();
  if (req.user.role === 'admin') notify(t.userId, 'support', `Update on ${t.number}`, response ? 'Support replied to your ticket.' : `Status changed to ${status}.`);
  ok(res, t, 'Ticket updated');
});

// =====================================================================
// ADMIN
// =====================================================================
const admin = Router();
admin.use(allow('admin'));

admin.get('/dashboard', (req, res) => {
  const users = list('users');
  const appts = list('appointments');
  const count = (status) => appts.filter((a) => a.status === status).length;
  const bySpecialty = {};
  appts.forEach((a) => {
    const name = findById('doctors', a.doctorId)?.specialty || 'Other';
    bySpecialty[name] = (bySpecialty[name] || 0) + 1;
  });
  ok(res, {
    totalUsers: users.length,
    totalPatients: users.filter((u) => u.role === 'patient').length,
    totalDoctors: list('doctors').filter((d) => d.verificationStatus === 'approved').length,
    pendingApprovals: list('doctors').filter((d) => d.verificationStatus === 'pending').length,
    totalAppointments: appts.length,
    pendingAppointments: count('pending'),
    confirmedAppointments: count('confirmed'),
    completedAppointments: count('completed'),
    cancelledAppointments: count('cancelled') + count('rejected'),
    openTickets: list('tickets').filter((t) => ['open', 'in-progress'].includes(t.status)).length,
    monthly: lastMonths().map(({ key, label }) => ({
      label, total: appts.filter((a) => a.date.startsWith(key)).length, completed: appts.filter((a) => a.date.startsWith(key) && a.status === 'completed').length,
    })),
    userGrowth: lastMonths().map(({ key, label }) => ({
      label,
      patients: users.filter((u) => u.role === 'patient' && u.createdAt.slice(0, 7) <= key).length,
      doctors: users.filter((u) => u.role === 'doctor' && u.status !== 'pending' && u.createdAt.slice(0, 7) <= key).length,
    })),
    specialtyDistribution: Object.entries(bySpecialty).map(([label, value]) => ({ label, value })),
    statusBreakdown: ['pending', 'confirmed', 'completed', 'cancelled', 'rejected'].map((s) => ({ label: s, value: count(s) })),
    recentActivity: list('activity').slice(0, 8),
  });
});

// ---- Users ----
admin.get('/users', (req, res) => {
  const { search, role, status } = req.query;
  let users = list('users').map(safeUser);
  if (search) users = users.filter((u) => has(u.name, search) || has(u.email, search));
  if (role) users = users.filter((u) => u.role === role);
  if (status) users = users.filter((u) => u.status === status);
  ok(res, users.sort(byNewest));
});

admin.post('/users', validate({ name: 'required|min:2|max:60', email: 'required|email', phone: 'required|phone', role: 'required|in:patient,admin', password: 'required|password' }), (req, res) => {
  const { name, email, phone, role, password } = req.body;
  if (findByEmail(email)) throw fail(409, 'Email already in use');
  const user = { id: newId('u'), name, email: email.toLowerCase(), phone, role, status: 'active', passwordHash: hashPassword(password), createdAt: now() };
  if (role === 'patient') {
    user.patientId = newId('p');
    list('patients').unshift({ id: user.patientId, userId: user.id, name, email: user.email, phone, gender: '', dob: '', address: '', city: '', bloodGroup: 'Unknown', allergies: [], conditions: [], pastConditions: [], medications: [], emergencyContact: { name: '', relation: '', phone: '' }, createdAt: now() });
  }
  list('users').unshift(user);
  save();
  logActivity(req.user, 'Created user', 'user', name);
  ok(res, safeUser(user), 'User created', 201);
});

admin.put('/users/:id', validate({ name: 'min:2|max:60', phone: 'phone', status: 'in:active,inactive' }), (req, res) => {
  const user = findById('users', req.params.id);
  if (!user) throw fail(404, 'User not found');
  if (user.id === req.user.id && req.body.status === 'inactive') throw fail(400, 'You cannot deactivate your own account');
  if (user.status === 'pending' && req.body.status) throw fail(400, 'Use Doctor Verification for pending applications');
  ['name', 'phone', 'status'].forEach((f) => { if (req.body[f]) user[f] = req.body[f]; });
  // keep linked profiles in sync
  const profile = findById('patients', user.patientId) || findById('doctors', user.doctorId);
  if (profile && req.body.name) profile.name = req.body.name;
  if (user.doctorId && req.body.status) findById('doctors', user.doctorId).active = req.body.status === 'active';
  save();
  logActivity(req.user, req.body.status ? `Set user ${req.body.status}` : 'Edited user', 'user', user.name);
  ok(res, safeUser(user), 'User updated');
});

admin.delete('/users/:id', (req, res) => {
  const user = findById('users', req.params.id);
  if (!user) throw fail(404, 'User not found');
  if (user.id === req.user.id) throw fail(400, 'You cannot delete your own account');
  if (list('appointments').some((a) => a.patientId === user.patientId || a.doctorId === user.doctorId)) {
    throw fail(409, 'This user has appointment history. Deactivate the account instead.');
  }
  db.data.users = list('users').filter((u) => u.id !== user.id);
  db.data.patients = list('patients').filter((p) => p.userId !== user.id);
  db.data.doctors = list('doctors').filter((d) => d.userId !== user.id);
  save();
  logActivity(req.user, 'Deleted user', 'user', user.name);
  ok(res, null, 'User deleted');
});

// ---- Doctors ----
admin.get('/doctors', (req, res) => {
  const { search, specialty, status, verification } = req.query;
  let doctors = list('doctors').map((d) => ({
    ...d, ...ratingOf(d.id), workingDays: Object.values(d.schedule.days).filter((x) => x.enabled).length,
  }));
  if (search) doctors = doctors.filter((d) => has(d.name, search) || has(d.email, search) || has(d.location.city, search));
  if (specialty) doctors = doctors.filter((d) => d.specialty === specialty);
  if (status) doctors = doctors.filter((d) => d.active === (status === 'active'));
  if (verification) doctors = doctors.filter((d) => d.verificationStatus === verification);
  ok(res, doctors.sort((a, b) => a.name.localeCompare(b.name)));
});

admin.put('/doctors/:id', validate({ name: 'min:2|max:60', experience: 'range:0,60', fee: 'range:0,100000' }), (req, res) => {
  const d = findById('doctors', req.params.id);
  if (!d) throw fail(404, 'Doctor not found');
  if (req.body.active === true && d.verificationStatus !== 'approved') throw fail(400, 'Only approved doctors can be activated');
  if (req.body.specialty && !list('specialties').some((s) => s.name === req.body.specialty)) throw fail(400, 'Unknown specialty');
  ['name', 'specialty'].forEach((f) => { if (req.body[f]) d[f] = req.body[f]; });
  if (req.body.experience !== undefined) d.experience = Number(req.body.experience);
  if (req.body.fee !== undefined) d.fee = Number(req.body.fee);
  const user = findById('users', d.userId);
  if (req.body.name) user.name = req.body.name;
  if (typeof req.body.active === 'boolean') {
    d.active = req.body.active;
    user.status = req.body.active ? 'active' : 'inactive';
  }
  save();
  logActivity(req.user, 'Edited doctor', 'doctor', d.name);
  ok(res, d, 'Doctor updated');
});

admin.patch('/doctors/:id/verification', validate({ status: 'required|in:approved,rejected', reason: 'max:300' }), (req, res) => {
  const d = findById('doctors', req.params.id);
  if (!d) throw fail(404, 'Doctor not found');
  if (d.verificationStatus !== 'pending') throw fail(400, `This application is already ${d.verificationStatus}`);
  const { status, reason = '' } = req.body;
  if (status === 'rejected' && reason.length < 5) throw fail(400, 'Give a rejection reason (5+ characters)', { reason: 'Reason is required' });
  const approved = status === 'approved';
  Object.assign(d, { verificationStatus: status, active: approved, verificationNote: approved ? `Approved on ${toDateKey()}` : `Rejected: ${reason}` });
  findById('users', d.userId).status = approved ? 'active' : 'inactive';
  save();
  notify(d.userId, 'system', approved ? 'Application approved' : 'Application rejected', approved ? 'Your profile is now visible to patients.' : `Reason: ${reason}`);
  logActivity(req.user, approved ? 'Approved doctor' : 'Rejected doctor', 'verification', d.name);
  ok(res, d, approved ? `${d.name} approved` : `${d.name} rejected`);
});

// ---- Reports (rows for a table + CSV export) ----
admin.get('/reports', (req, res) => {
  const { type = 'appointments', from = '', to = '9999' } = req.query;
  const inRange = (date) => date >= from && date <= to;
  let rows;
  if (type === 'appointments') {
    rows = list('appointments').filter((a) => inRange(a.date)).map(withPeople).map((a) => ({
      reference: a.reference, date: a.date, time: a.time, patient: a.patient?.name, doctor: a.doctor?.name, specialty: a.doctor?.specialty, mode: a.mode, status: a.status, fee: a.fee,
    }));
  } else if (type === 'users') {
    rows = list('users').filter((u) => inRange(u.createdAt.slice(0, 10))).map((u) => ({ name: u.name, email: u.email, role: u.role, status: u.status, joined: u.createdAt.slice(0, 10) }));
  } else {
    rows = list('doctors').map((d) => {
      const appts = list('appointments').filter((a) => a.doctorId === d.id && inRange(a.date));
      return { name: d.name, specialty: d.specialty, city: d.location.city, verification: d.verificationStatus, appointments: appts.length, completed: appts.filter((a) => a.status === 'completed').length, rating: ratingOf(d.id).rating };
    });
  }
  ok(res, { type, rows, generatedAt: now() });
});

// ---- Specialties ----
admin.get('/specialties', (req, res) => {
  ok(res, list('specialties').map((s) => ({ ...s, doctorCount: list('doctors').filter((d) => d.specialty === s.name).length })).sort((a, b) => a.name.localeCompare(b.name)));
});

const specialtyRules = validate({ name: 'required|min:2|max:40', description: 'required|min:10|max:200' });

admin.post('/specialties', specialtyRules, (req, res) => {
  const { name, description, icon = 'Stethoscope', active = true } = req.body;
  if (list('specialties').some((s) => s.name.toLowerCase() === name.toLowerCase())) throw fail(409, 'This specialty already exists');
  const item = { id: newId('sp'), name, description, icon, active, createdAt: now() };
  list('specialties').push(item);
  save();
  ok(res, item, 'Specialty created', 201);
});

admin.put('/specialties/:id', specialtyRules, (req, res) => {
  const s = findById('specialties', req.params.id);
  if (!s) throw fail(404, 'Specialty not found');
  const { name, description, icon, active } = req.body;
  if (name !== s.name) list('doctors').filter((d) => d.specialty === s.name).forEach((d) => { d.specialty = name; }); // rename on doctors too
  Object.assign(s, { name, description, icon: icon || s.icon, active: active !== false });
  save();
  ok(res, s, 'Specialty updated');
});

admin.delete('/specialties/:id', (req, res) => {
  const s = findById('specialties', req.params.id);
  if (!s) throw fail(404, 'Specialty not found');
  const used = list('doctors').filter((d) => d.specialty === s.name).length;
  if (used) throw fail(409, `${used} doctor(s) use this specialty. Mark it inactive instead.`);
  db.data.specialties = list('specialties').filter((x) => x.id !== s.id);
  save();
  ok(res, null, 'Specialty deleted');
});

// ---- Announcements (publishing sends a notification to the audience) ----
function broadcast(item) {
  const roles = { all: ['patient', 'doctor'], patients: ['patient'], doctors: ['doctor'] }[item.audience];
  list('users').filter((u) => roles.includes(u.role) && u.status === 'active').forEach((u) => notify(u.id, 'announcement', item.title, item.message));
}

admin.get('/announcements', (req, res) => ok(res, [...list('announcements')].sort(byNewest)));

admin.post('/announcements', validate({ title: 'required|min:5|max:100', message: 'required|min:10|max:500', audience: 'required|in:all,patients,doctors' }), (req, res) => {
  const { title, message, audience, published = false } = req.body;
  const item = { id: newId('an'), title, message, audience, published, createdAt: now() };
  list('announcements').unshift(item);
  if (published) broadcast(item);
  save();
  ok(res, item, published ? 'Announcement published' : 'Draft saved', 201);
});

admin.put('/announcements/:id', validate({ title: 'min:5|max:100', message: 'min:10|max:500', audience: 'in:all,patients,doctors' }), (req, res) => {
  const item = findById('announcements', req.params.id);
  if (!item) throw fail(404, 'Announcement not found');
  const wasPublished = item.published;
  ['title', 'message', 'audience'].forEach((f) => { if (req.body[f]) item[f] = req.body[f]; });
  if (typeof req.body.published === 'boolean') item.published = req.body.published;
  if (!wasPublished && item.published) broadcast(item);
  save();
  ok(res, item, 'Announcement updated');
});

admin.delete('/announcements/:id', (req, res) => {
  db.data.announcements = list('announcements').filter((a) => a.id !== req.params.id);
  save();
  ok(res, null, 'Announcement deleted');
});

// ---- Audit log ----
admin.get('/activity', (req, res) => {
  const { type, role, from, search } = req.query;
  let items = list('activity');
  if (type) items = items.filter((a) => a.type === type);
  if (role) items = items.filter((a) => a.role === role);
  if (from) items = items.filter((a) => a.createdAt.slice(0, 10) >= from);
  if (search) items = items.filter((a) => has(a.userName, search) || has(a.action, search) || has(a.details, search));
  res.json({ success: true, data: [...items].sort(byNewest), types: [...new Set(list('activity').map((a) => a.type))].sort() });
});

// ---- Settings & demo reset ----
admin.get('/settings', (req, res) => ok(res, db.data.settings));

admin.put('/settings', validate({ platformName: 'min:3|max:60', supportEmail: 'email', sessionTimeoutMinutes: 'range:5,480' }), (req, res) => {
  const s = db.data.settings;
  Object.keys(s).forEach((key) => { if (req.body[key] !== undefined) s[key] = typeof s[key] === 'number' ? Number(req.body[key]) : req.body[key]; });
  save();
  logActivity(req.user, 'Updated platform settings', 'settings');
  ok(res, s, 'Settings saved');
});

admin.post('/reset-demo', async (req, res) => {
  await resetDb();
  ok(res, null, 'Demo data has been reset. Please log in again.');
});

router.use('/admin', admin);

export default router;
