import { describe, it, expect } from 'vitest';
import { validateForm, required, email, phone, strongPassword, matches, notPastDate, timeAfter, passwordStrength, toList } from './validation.js';
import { filterDoctors, sortDoctors, uniqueSpecialties, buildDoctorMap, countActiveFilters, paginateList } from './doctorFilters.js';
import { allowedActions, computeStats, countByStatus, filterByTab, canReschedule, searchAppointments } from './appointments.js';
import { formatTime, formatCurrency, initials, ageFrom } from './format.js';
import { toDateKey, monthMatrix, addDays, buildIcs } from './dates.js';
import { toCSV } from './csv.js';
import { local, session } from './storage.js';

const doctors = [
  { id: 'd1', name: 'Dr. Ananya Rao', specialty: 'Cardiology', experience: 14, rating: 4.6, reviewCount: 8, fee: 800, consultationModes: ['in-person', 'video'], location: { city: 'Hyderabad', clinic: 'Sunrise' }, nextAvailable: '2030-01-03' },
  { id: 'd2', name: 'Dr. Vikram Menon', specialty: 'General Medicine', experience: 9, rating: 4.2, reviewCount: 5, fee: 400, consultationModes: ['phone'], location: { city: 'Bengaluru', clinic: 'Greenleaf' }, nextAvailable: '2030-01-01' },
  { id: 'd3', name: 'Dr. Rohan Das', specialty: 'Cardiology', experience: 22, rating: 4.9, reviewCount: 3, fee: 1200, consultationModes: ['video'], location: { city: 'Kolkata', clinic: 'Eastern' }, nextAvailable: null },
];

describe('validation', () => {
  const schema = {
    email: [required('Email'), email()],
    phone: [phone()],
    password: [required('Password'), strongPassword()],
    confirm: [matches('password', 'Passwords')],
  };

  it('returns the first error for each invalid field', () => {
    const errors = validateForm({ email: '', phone: '12', password: 'weak', confirm: 'x' }, schema);
    expect(errors).toEqual({
      email: 'Email is required',
      phone: expect.stringContaining('valid phone'),
      password: expect.stringContaining('8+ characters'),
      confirm: 'Passwords do not match',
    });
  });

  it('accepts valid values', () => {
    expect(validateForm({ email: 'a@b.co', phone: '9876543210', password: 'Strong@123', confirm: 'Strong@123' }, schema)).toEqual({});
  });

  it('checks dates and times', () => {
    expect(notPastDate()('2000-01-01')).toMatch(/past/);
    expect(notPastDate()(toDateKey(new Date()))).toBe('');
    expect(timeAfter('start')('09:00', { start: '10:00' })).toMatch(/after/);
    expect(timeAfter('start')('11:00', { start: '10:00' })).toBe('');
  });

  it('scores password strength from 0 to 4', () => {
    expect(passwordStrength('').score).toBe(0);
    expect(passwordStrength('abcdefgh').score).toBe(1);
    expect(passwordStrength('Strong@123').score).toBe(4);
  });

  it('turns comma text into a unique list (Set)', () => {
    expect(toList(' Dust, Pollen ,Dust,, ')).toEqual(['Dust', 'Pollen']);
  });
});

describe('doctor search, filter and sort', () => {
  it('searches by name, specialty or city (case-insensitive)', () => {
    expect(filterDoctors(doctors, { search: 'cardio' }).map((d) => d.id)).toEqual(['d1', 'd3']);
    expect(filterDoctors(doctors, { search: 'bengaluru' }).map((d) => d.id)).toEqual(['d2']);
  });

  it('combines filters', () => {
    expect(filterDoctors(doctors, { specialty: 'Cardiology', mode: 'video', maxFee: '1000' }).map((d) => d.id)).toEqual(['d1']);
    expect(filterDoctors(doctors, { minExperience: '15' }).map((d) => d.id)).toEqual(['d3']);
    expect(filterDoctors(doctors, { minRating: '4.5' })).toHaveLength(2);
  });

  it('sorts without changing the original array', () => {
    const copy = [...doctors];
    expect(sortDoctors(doctors, 'fee-asc').map((d) => d.fee)).toEqual([400, 800, 1200]);
    expect(sortDoctors(doctors, 'rating')[0].id).toBe('d3');
    expect(sortDoctors(doctors, 'availability').map((d) => d.id)).toEqual(['d2', 'd1', 'd3']);
    expect(doctors).toEqual(copy);
  });

  it('builds unique specialties (Set) and an id map (Map)', () => {
    expect(uniqueSpecialties(doctors)).toEqual(['Cardiology', 'General Medicine']);
    const map = buildDoctorMap(doctors);
    expect(map.get('d2').name).toBe('Dr. Vikram Menon');
  });

  it('counts active filters and paginates', () => {
    expect(countActiveFilters({ search: 'x', specialty: 'A', city: '', mode: 'video' })).toBe(2);
    const page = paginateList([1, 2, 3, 4, 5], 2, 2);
    expect(page).toEqual({ items: [3, 4], page: 2, totalPages: 3, total: 5 });
    expect(paginateList([1, 2], 99, 2).page).toBe(1);
  });
});

describe('appointment logic', () => {
  const today = '2030-05-10';
  const appts = [
    { id: 'a1', status: 'pending', date: '2030-05-12', time: '10:00', doctorId: 'd1', fee: 500, reason: 'Check-up', doctor: { name: 'Dr. A' } },
    { id: 'a2', status: 'confirmed', date: '2030-05-10', time: '09:00', doctorId: 'd1', fee: 500, reason: 'Follow-up', doctor: { name: 'Dr. A' } },
    { id: 'a3', status: 'completed', date: '2030-05-01', time: '11:00', doctorId: 'd2', fee: 300, reason: 'Fever', doctor: { name: 'Dr. B' } },
    { id: 'a4', status: 'rejected', date: '2030-05-03', time: '11:00', doctorId: 'd2', fee: 300, reason: 'Rash', doctor: { name: 'Dr. B' } },
  ];

  it('allows only permitted status changes for each role', () => {
    expect(allowedActions('patient', appts[0], today)).toEqual(['cancelled']);
    expect(allowedActions('doctor', appts[0], today)).toEqual(['confirmed', 'rejected']);
    expect(allowedActions('doctor', appts[1], today)).toEqual(['completed', 'cancelled']);
    expect(allowedActions('doctor', { ...appts[1], date: '2030-06-01' }, today)).toEqual(['cancelled']); // future cannot be completed
    expect(allowedActions('patient', appts[2], today)).toEqual([]);
  });

  it('computes statistics from the data', () => {
    const stats = computeStats(appts, today);
    expect(stats).toMatchObject({ total: 4, upcoming: 2, pending: 1, confirmed: 1, completed: 1, cancelled: 1, today: 1, doctorsSeen: 1, totalSpent: 300 });
    expect(stats.next.id).toBe('a2');
  });

  it('groups by tab and searches', () => {
    expect(countByStatus(appts).cancelled).toBe(1);
    expect(filterByTab(appts, 'cancelled').map((a) => a.id)).toEqual(['a4']);
    expect(searchAppointments(appts, 'dr. b').map((a) => a.id)).toEqual(['a3', 'a4']);
    expect(canReschedule(appts[2], today)).toBe(false);
    expect(canReschedule(appts[0], today)).toBe(true);
  });
});

describe('formatting, dates, CSV and storage', () => {
  it('formats values', () => {
    expect(formatTime('14:30')).toBe('2:30 PM');
    expect(formatTime('00:15')).toBe('12:15 AM');
    expect(formatCurrency(1200)).toContain('1,200');
    expect(initials('Dr. Ananya Rao')).toBe('AR');
    expect(ageFrom(`${new Date().getFullYear() - 30}-01-01`)).toBe(30);
  });

  it('builds a month grid with leading blanks', () => {
    const cells = monthMatrix(2026, 11); // December 2026 starts on Tuesday
    expect(cells.slice(0, 2)).toEqual([null, null]);
    expect(cells.filter(Boolean)).toHaveLength(31);
    expect(toDateKey(addDays(new Date(2026, 11, 31), 1))).toBe('2027-01-01');
  });

  it('creates a calendar file', () => {
    const ics = buildIcs({ title: 'Visit', date: '2030-01-01', time: '10:00' });
    expect(ics).toContain('BEGIN:VEVENT');
    expect(ics).toContain('SUMMARY:Visit');
  });

  it('escapes CSV values and blocks formula injection', () => {
    expect(toCSV([{ a: 'x,y', b: '=SUM(1)' }])).toBe('a,b\n"x,y",\'=SUM(1)');
  });

  it('stores JSON safely in local and session storage', () => {
    local.set('demo', { a: 1 });
    expect(local.get('demo')).toEqual({ a: 1 });
    expect(localStorage.getItem('oms:demo')).toBe('{"a":1}');
    session.set('draft', [1]);
    expect(session.get('draft')).toEqual([1]);
    localStorage.setItem('oms:broken', '{not json');
    expect(local.get('broken', 'fallback')).toBe('fallback');
  });
});
