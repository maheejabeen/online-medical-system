// API tests using Node's built-in test runner (node --test) and fetch.
import { test, before, after, describe } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../server.js';
import { loadDb } from '../src/db.js';
import { DEMO_PASSWORDS } from '../data/seed.js';

process.env.NODE_ENV = 'test';
let server;
let base;

async function call(method, path, { token, body } = {}) {
  const res = await fetch(`${base}/api${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, body: await res.json() };
}

async function login(email, password) {
  const { body } = await call('POST', '/auth/login', { body: { email, password } });
  return body.data.token;
}

const tokens = {};

before(async () => {
  await loadDb({ save: false }); // fresh in-memory demo data, no file writes
  server = createApp().listen(0);
  base = `http://127.0.0.1:${server.address().port}`;
  tokens.patient = await login('patient@example.com', DEMO_PASSWORDS.patient);
  tokens.doctor = await login('doctor@example.com', DEMO_PASSWORDS.doctor);
  tokens.admin = await login('admin@example.com', DEMO_PASSWORDS.admin);
});

after(() => server.close());

describe('Public endpoints', () => {
  test('health check works', async () => {
    const { status, body } = await call('GET', '/health');
    assert.equal(status, 200);
    assert.equal(body.success, true);
  });

  test('doctor list only shows approved doctors and supports filters', async () => {
    const all = await call('GET', '/doctors');
    assert.ok(all.body.data.length >= 12);
    assert.ok(all.body.data.every((d) => d.verificationStatus === 'approved'));
    const cardio = await call('GET', '/doctors?specialty=Cardiology');
    assert.ok(cardio.body.data.length > 0);
    assert.ok(cardio.body.data.every((d) => d.specialty === 'Cardiology'));
    const cheap = await call('GET', '/doctors?sort=fee-asc');
    const fees = cheap.body.data.map((d) => d.fee);
    assert.deepEqual(fees, [...fees].sort((a, b) => a - b));
  });

  test('public doctor data hides the license number', async () => {
    const { body } = await call('GET', '/doctors/d1');
    assert.equal(body.data.licenseNumber, undefined);
  });

  test('unknown doctor returns 404', async () => {
    const { status } = await call('GET', '/doctors/nope');
    assert.equal(status, 404);
  });
});

describe('Authentication & validation', () => {
  test('wrong password is rejected with 401', async () => {
    const { status } = await call('POST', '/auth/login', { body: { email: 'patient@example.com', password: 'wrong' } });
    assert.equal(status, 401);
  });

  test('registration validates fields', async () => {
    const { status, body } = await call('POST', '/auth/register', { body: { name: 'A', email: 'bad', phone: '1', password: 'weak', confirmPassword: 'x' } });
    assert.equal(status, 400);
    assert.ok(body.errors.email);
    assert.ok(body.errors.password);
    assert.ok(body.errors.acceptTerms);
  });

  test('registration strips HTML tags (sanitization)', async () => {
    const { status, body } = await call('POST', '/auth/register', {
      body: { name: '<b>New</b> Patient', email: 'new.patient@test.example', phone: '9876543210', password: 'Strong@123', confirmPassword: 'Strong@123', acceptTerms: true },
    });
    assert.equal(status, 201);
    assert.equal(body.data.user.name, 'New Patient');
    assert.equal(body.data.user.passwordHash, undefined);
  });

  test('protected route needs a token', async () => {
    const { status } = await call('GET', '/appointments');
    assert.equal(status, 401);
  });

  test('pending doctor cannot log in', async () => {
    const { status } = await call('POST', '/auth/login', { body: { email: 'harish.chandra@oms-demo.example', password: DEMO_PASSWORDS.doctor } });
    assert.equal(status, 403);
  });
});

describe('Role-based access', () => {
  test('patient cannot open admin routes', async () => {
    const { status } = await call('GET', '/admin/dashboard', { token: tokens.patient });
    assert.equal(status, 403);
  });
  test('doctor cannot book appointments', async () => {
    const { status } = await call('POST', '/appointments', { token: tokens.doctor, body: { doctorId: 'd2', date: '2030-01-01', time: '10:00', mode: 'video', reason: 'Testing role' } });
    assert.equal(status, 403);
  });
  test('admin cannot read medical records', async () => {
    const { status } = await call('GET', '/medical-records', { token: tokens.admin });
    assert.equal(status, 403);
  });
  test('patient only sees own appointments', async () => {
    const { body } = await call('GET', '/appointments?all=true', { token: tokens.patient });
    assert.ok(body.data.length > 0);
    assert.ok(body.data.every((a) => a.patientId === 'p1'));
  });
});

describe('Appointment booking workflow', () => {
  let slot;
  let appointmentId;

  test('finds a free slot from the availability endpoint', async () => {
    for (let i = 1; i < 14 && !slot; i += 1) {
      const d = new Date();
      d.setDate(d.getDate() + i);
      const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const { body } = await call('GET', `/doctors/d2/availability?date=${date}`);
      const free = body.data.slots.find((s) => s.available);
      if (free) slot = { date, time: free.time };
    }
    assert.ok(slot, 'expected at least one free slot');
  });

  test('patient books the slot', async () => {
    const { status, body } = await call('POST', '/appointments', { token: tokens.patient, body: { doctorId: 'd2', ...slot, mode: 'video', reason: 'Routine check-up' } });
    assert.equal(status, 201);
    assert.equal(body.data.status, 'pending');
    assert.match(body.data.reference, /^OMS-/);
    appointmentId = body.data.id;
  });

  test('the same slot cannot be booked twice (409)', async () => {
    const { status } = await call('POST', '/appointments', { token: tokens.patient, body: { doctorId: 'd2', ...slot, mode: 'video', reason: 'Routine check-up' } });
    assert.equal(status, 409);
  });

  test('past dates are rejected', async () => {
    const { status } = await call('POST', '/appointments', { token: tokens.patient, body: { doctorId: 'd2', date: '2020-01-01', time: '10:00', mode: 'video', reason: 'Past booking' } });
    assert.equal(status, 409);
  });

  test('patient cannot confirm their own appointment', async () => {
    const { status } = await call('PATCH', `/appointments/${appointmentId}/status`, { token: tokens.patient, body: { status: 'confirmed' } });
    assert.equal(status, 400);
  });

  test('patient can cancel', async () => {
    const { status, body } = await call('PATCH', `/appointments/${appointmentId}/status`, { token: tokens.patient, body: { status: 'cancelled', reason: 'Changed plans' } });
    assert.equal(status, 200);
    assert.equal(body.data.status, 'cancelled');
  });

  test('doctor must give a reason to reject', async () => {
    const { body } = await call('GET', '/appointments?status=pending&all=true', { token: tokens.doctor });
    const pending = body.data[0];
    const res = await call('PATCH', `/appointments/${pending.id}/status`, { token: tokens.doctor, body: { status: 'rejected' } });
    assert.equal(res.status, 400);
    const ok = await call('PATCH', `/appointments/${pending.id}/status`, { token: tokens.doctor, body: { status: 'confirmed' } });
    assert.equal(ok.status, 200);
  });
});

describe('Doctor schedule', () => {
  test('overlapping blocked slots are rejected', async () => {
    const d = new Date();
    d.setDate(d.getDate() + 20);
    const date = d.toISOString().slice(0, 10);
    const first = await call('POST', '/doctor/availability', { token: tokens.doctor, body: { date, type: 'block', startTime: '10:00', endTime: '11:00', reason: 'Meeting' } });
    assert.equal(first.status, 201);
    const second = await call('POST', '/doctor/availability', { token: tokens.doctor, body: { date, type: 'block', startTime: '10:30', endTime: '11:30', reason: 'Overlap' } });
    assert.equal(second.status, 409);
  });

  test('schedule end must be after start', async () => {
    const days = { 1: { enabled: true, start: '17:00', end: '09:00' } };
    const { status, body } = await call('PUT', '/doctor/schedule', { token: tokens.doctor, body: { slotDuration: 30, advanceBookingDays: 30, days } });
    assert.equal(status, 400);
    assert.ok(body.errors.day1);
  });
});

describe('Admin', () => {
  test('dashboard numbers match the data', async () => {
    const { body } = await call('GET', '/admin/dashboard', { token: tokens.admin });
    const sum = body.data.statusBreakdown.reduce((a, s) => a + s.value, 0);
    assert.equal(sum, body.data.totalAppointments);
  });

  test('specialty in use cannot be deleted', async () => {
    const { status } = await call('DELETE', '/admin/specialties/sp1', { token: tokens.admin });
    assert.equal(status, 409);
  });

  test('rejecting a doctor needs a reason', async () => {
    const { status } = await call('PATCH', '/admin/doctors/d18/verification', { token: tokens.admin, body: { status: 'rejected' } });
    assert.equal(status, 400);
    const ok = await call('PATCH', '/admin/doctors/d18/verification', { token: tokens.admin, body: { status: 'approved' } });
    assert.equal(ok.status, 200);
  });
});
