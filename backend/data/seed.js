// Builds the fictional demonstration data set.
// Dates are created relative to "today" so the dashboards always look current.
// ALL people, doctors and medical details here are fictional.
import { hashPassword } from '../src/middleware.js';
import { toDateKey, addDays, timeToMinutes, minutesToTime } from '../src/dates.js';

// Small seeded random generator so the data is the same every time.
function createRandom(seed) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const DEMO_PASSWORDS = {
  patient: 'Patient@123',
  doctor: 'Doctor@123',
  admin: 'Admin@123',
};

const SPECIALTIES = [
  ['General Medicine', 'Stethoscope', 'Everyday health concerns, check-ups and first consultations.'],
  ['Cardiology', 'HeartPulse', 'Care for the heart and blood vessels.'],
  ['Dermatology', 'Sparkles', 'Skin, hair and nail care.'],
  ['Pediatrics', 'Baby', 'Health care for babies, children and teenagers.'],
  ['Orthopedics', 'Bone', 'Bones, joints, muscles and sports injuries.'],
  ['Neurology', 'Brain', 'Brain, spine and nervous system care.'],
  ['Gynecology', 'Flower2', "Women's health and wellness."],
  ['ENT', 'Ear', 'Ear, nose and throat care.'],
  ['Ophthalmology', 'Eye', 'Eye health and vision care.'],
  ['Psychiatry', 'HeartHandshake', 'Mental health and emotional wellbeing.'],
  ['Dentistry', 'Smile', 'Teeth and oral health.'],
];

// [name, gender, specialty, years, fee, city, clinic, modes, languages, qualifications]
const DOCTORS = [
  ['Dr. Ananya Rao', 'female', 'Cardiology', 14, 800, 'Hyderabad', 'Sunrise Heart Clinic', ['in-person', 'video'], ['English', 'Telugu', 'Hindi'], ['MBBS', 'MD (General Medicine)', 'DM (Cardiology)']],
  ['Dr. Vikram Menon', 'male', 'General Medicine', 9, 400, 'Bengaluru', 'Greenleaf Family Clinic', ['in-person', 'video', 'phone'], ['English', 'Kannada', 'Malayalam'], ['MBBS', 'MD (Internal Medicine)']],
  ['Dr. Priya Sharma', 'female', 'Dermatology', 7, 600, 'Hyderabad', 'Clearskin Care Centre', ['in-person', 'video'], ['English', 'Hindi'], ['MBBS', 'MD (Dermatology)']],
  ['Dr. Rahul Verma', 'male', 'Orthopedics', 18, 900, 'Chennai', 'Motion Bone & Joint Centre', ['in-person'], ['English', 'Tamil', 'Hindi'], ['MBBS', 'MS (Orthopedics)']],
  ['Dr. Meera Iyer', 'female', 'Pediatrics', 11, 500, 'Chennai', 'Little Steps Children Clinic', ['in-person', 'video'], ['English', 'Tamil'], ['MBBS', 'MD (Pediatrics)']],
  ['Dr. Arjun Reddy', 'male', 'Neurology', 15, 1000, 'Vijayawada', 'Krishna Neuro Care', ['in-person', 'video'], ['English', 'Telugu'], ['MBBS', 'MD', 'DM (Neurology)']],
  ['Dr. Kavya Nair', 'female', 'Gynecology', 12, 700, 'Kochi', 'Lotus Women Wellness', ['in-person', 'video'], ['English', 'Malayalam'], ['MBBS', 'MS (Obstetrics & Gynecology)']],
  ['Dr. Sanjay Gupta', 'male', 'ENT', 20, 650, 'Delhi', 'ClearSound ENT Clinic', ['in-person'], ['English', 'Hindi', 'Punjabi'], ['MBBS', 'MS (ENT)']],
  ['Dr. Lakshmi Prasad', 'female', 'Ophthalmology', 8, 550, 'Visakhapatnam', 'BrightView Eye Centre', ['in-person', 'video'], ['English', 'Telugu'], ['MBBS', 'MS (Ophthalmology)']],
  ['Dr. Farhan Ali', 'male', 'Psychiatry', 10, 850, 'Hyderabad', 'Calm Minds Clinic', ['video', 'phone', 'in-person'], ['English', 'Hindi', 'Urdu'], ['MBBS', 'MD (Psychiatry)']],
  ['Dr. Sneha Kulkarni', 'female', 'Dentistry', 6, 450, 'Pune', 'Smile Studio Dental', ['in-person'], ['English', 'Marathi', 'Hindi'], ['BDS', 'MDS (Prosthodontics)']],
  ['Dr. Rohan Das', 'male', 'Cardiology', 22, 1200, 'Kolkata', 'Eastern Heart Institute', ['in-person', 'video'], ['English', 'Bengali', 'Hindi'], ['MBBS', 'MD', 'DM (Cardiology)']],
  ['Dr. Divya Krishnan', 'female', 'General Medicine', 4, 300, 'Guntur', 'Wellness First Clinic', ['in-person', 'video', 'phone'], ['English', 'Telugu', 'Tamil'], ['MBBS']],
  ['Dr. Aditya Joshi', 'male', 'Orthopedics', 9, 750, 'Mumbai', 'StrongSpine Clinic', ['in-person', 'video'], ['English', 'Hindi', 'Marathi'], ['MBBS', 'DNB (Orthopedics)']],
  ['Dr. Nisha Thomas', 'female', 'Pediatrics', 16, 650, 'Bengaluru', 'Happy Kids Health Centre', ['in-person', 'video'], ['English', 'Kannada', 'Malayalam'], ['MBBS', 'DCH', 'MD (Pediatrics)']],
  ['Dr. Karthik Subramanian', 'male', 'Dermatology', 13, 700, 'Chennai', 'DermaGlow Clinic', ['in-person', 'video'], ['English', 'Tamil'], ['MBBS', 'DVD', 'MD (Dermatology)']],
  ['Dr. Pooja Bansal', 'female', 'ENT', 5, 450, 'Jaipur', 'Pink City ENT Care', ['in-person', 'phone'], ['English', 'Hindi'], ['MBBS', 'DLO']],
];

// Doctor applications waiting for admin verification
const APPLICANTS = [
  ['Dr. Harish Chandra', 'male', 'Neurology', 7, 900, 'Hyderabad', 'NeuroPoint Clinic', ['in-person', 'video'], ['English', 'Telugu'], ['MBBS', 'MD (Neurology)']],
  ['Dr. Ritu Saxena', 'female', 'Ophthalmology', 3, 400, 'Lucknow', 'ClearEye Care', ['in-person'], ['English', 'Hindi'], ['MBBS', 'DO (Ophthalmology)']],
  ['Dr. Manoj Pillai', 'male', 'Psychiatry', 12, 1000, 'Trivandrum', 'MindSpace Wellness', ['video', 'phone'], ['English', 'Malayalam'], ['MBBS', 'MD (Psychiatry)']],
];

const PATIENTS = [
  ['Mahesh Kumar', 'male', '1994-03-12', 'Hyderabad', 'O+'],
  ['Sita Lakshmi', 'female', '1988-07-21', 'Vijayawada', 'A+'],
  ['Rakesh Patel', 'male', '1979-11-02', 'Ahmedabad', 'B+'],
  ['Fathima Begum', 'female', '1999-01-30', 'Hyderabad', 'AB+'],
  ['John Mathew', 'male', '1985-05-17', 'Kochi', 'O-'],
  ['Asha Reddy', 'female', '2001-09-09', 'Guntur', 'B-'],
  ['Imran Khan', 'male', '1972-12-25', 'Bengaluru', 'A-'],
  ['Deepa Venkatesh', 'female', '1991-04-14', 'Chennai', 'O+'],
];

const BIO_TEMPLATES = [
  (n, s, y) => `${n} is a ${s} specialist with ${y} years of experience. Known for a calm, patient-first approach and clear explanations.`,
  (n, s, y) => `With ${y} years in ${s}, ${n} focuses on preventive care, listening carefully and building long-term trust with patients.`,
  (n, s, y) => `${n} has ${y} years of experience in ${s} and believes good care starts with understanding each patient's daily life.`,
];

const SERVICES = {
  'General Medicine': ['General check-up', 'Fever and infection care', 'Lifestyle guidance', 'Health screening'],
  Cardiology: ['Heart check-up', 'ECG review', 'Blood pressure follow-up', 'Cardiac rehabilitation advice'],
  Dermatology: ['Acne care', 'Skin allergy consultation', 'Hair fall consultation', 'Cosmetic skin care'],
  Pediatrics: ['Child wellness visit', 'Vaccination schedule review', 'Growth monitoring', 'Newborn care'],
  Orthopedics: ['Joint pain consultation', 'Sports injury care', 'Back pain review', 'Post-surgery follow-up'],
  Neurology: ['Headache consultation', 'Nerve health review', 'Sleep concern consultation', 'Memory check-up'],
  Gynecology: ['Wellness check-up', 'Pregnancy consultation', 'Cycle health review', 'Menopause support'],
  ENT: ['Ear check-up', 'Sinus consultation', 'Throat care', 'Hearing assessment referral'],
  Ophthalmology: ['Eye check-up', 'Vision test', 'Dry eye consultation', 'Spectacle prescription review'],
  Psychiatry: ['Stress and anxiety consultation', 'Sleep wellbeing', 'Counselling referral', 'Follow-up sessions'],
  Dentistry: ['Dental check-up', 'Teeth cleaning', 'Tooth pain consultation', 'Smile care'],
};

const REASONS = [
  'Regular check-up', 'Follow-up visit', 'Mild headache for a few days', 'Skin rash on arm',
  'Knee pain while walking', 'Routine heart check-up', 'Child vaccination review', 'Trouble sleeping',
  'Ear discomfort', 'Eye strain from screen work', 'Tooth sensitivity', 'Annual wellness visit',
];

const REVIEW_TEXTS = [
  [5, 'Very patient and explained everything clearly. The booking was smooth.'],
  [5, 'Excellent consultation. I felt heard and the advice was easy to follow.'],
  [4, 'Good experience overall. Waiting time was a little long.'],
  [4, 'Friendly doctor and a clean clinic. Would visit again.'],
  [5, 'The video consultation worked perfectly and saved me a trip.'],
  [3, 'Consultation was fine, but it felt a bit rushed.'],
  [4, 'Clear explanation and helpful follow-up notes.'],
  [5, 'Very kind with my child. Highly recommended.'],
];

function defaultSchedule(rand) {
  const start = rand() > 0.5 ? '09:00' : '10:00';
  const end = rand() > 0.5 ? '17:00' : '18:00';
  const days = {};
  for (let d = 0; d < 7; d += 1) {
    const enabled = d >= 1 && d <= 5 ? true : d === 6 ? rand() > 0.4 : false;
    days[d] = { enabled, start, end: d === 6 ? '13:00' : end };
  }
  return { slotDuration: 30, breakStart: '13:00', breakEnd: '14:00', advanceBookingDays: 30, days };
}

// Return the list of "HH:MM" slots for a doctor on a weekday (ignores bookings)
function slotsForDay(schedule, weekday) {
  const day = schedule.days[weekday];
  if (!day?.enabled) return [];
  const slots = [];
  const bStart = timeToMinutes(schedule.breakStart);
  const bEnd = timeToMinutes(schedule.breakEnd);
  for (let m = timeToMinutes(day.start); m + schedule.slotDuration <= timeToMinutes(day.end); m += schedule.slotDuration) {
    if (m < bEnd && m + schedule.slotDuration > bStart) continue;
    slots.push(minutesToTime(m));
  }
  return slots;
}

export function buildSeedData() {
  const rand = createRandom(20261201);
  const pick = (arr) => arr[Math.floor(rand() * arr.length)];
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const iso = (d) => new Date(d).toISOString();
  const daysAgo = (n) => iso(addDays(today, -n));

  const db = {
    users: [], patients: [], doctors: [], specialties: [], appointments: [], reviews: [],
    notifications: [], medicalRecords: [], prescriptions: [], tickets: [], announcements: [],
    activity: [], contactMessages: [],
    settings: {
      platformName: 'Online Medical System',
      supportEmail: 'support@oms-demo.example',
      supportPhone: '+91 00000 00000 (demo)',
      allowRegistration: true,
      maintenanceMode: false,
      defaultSlotDuration: 30,
      emailNotifications: true,
      smsNotifications: false,
      sessionTimeoutMinutes: 60,
      require2FAForAdmins: false,
    },
  };

  // ---- Specialties ----
  SPECIALTIES.forEach(([name, icon, description], i) => {
    db.specialties.push({ id: `sp${i + 1}`, name, icon, description, active: true, createdAt: daysAgo(400 - i) });
  });

  // ---- Admin ----
  db.users.push({
    id: 'u_admin', name: 'Aarav Admin', email: 'admin@example.com', phone: '9000000001', role: 'admin',
    status: 'active', passwordHash: hashPassword(DEMO_PASSWORDS.admin), createdAt: daysAgo(420),
  });

  // ---- Doctors (approved) ----
  const allDoctors = [...DOCTORS.map((d) => [...d, 'approved']), ...APPLICANTS.map((d) => [...d, 'pending'])];
  allDoctors.forEach(([name, gender, specialty, years, fee, city, clinic, modes, languages, qualifications, verification], i) => {
    const id = `d${i + 1}`;
    const userId = `u_${id}`;
    const email = i === 0 ? 'doctor@example.com' : `${name.replace('Dr. ', '').toLowerCase().replace(/\s+/g, '.')}@oms-demo.example`;
    const joined = verification === 'pending' ? daysAgo(2 + i - DOCTORS.length) : daysAgo(380 - i * 18);
    db.users.push({
      id: userId, name, email, phone: `98${String(10000000 + i * 734521).slice(0, 8)}`, role: 'doctor',
      status: verification === 'pending' ? 'pending' : 'active',
      passwordHash: hashPassword(DEMO_PASSWORDS.doctor), createdAt: joined, doctorId: id,
    });
    db.doctors.push({
      id, userId, name, email, gender, specialty, experience: years, fee,
      qualifications, languages, consultationModes: modes,
      location: { city, clinic, address: `${10 + i}, Demo Health Street, ${city}` },
      bio: BIO_TEMPLATES[i % BIO_TEMPLATES.length](name, specialty, years),
      services: SERVICES[specialty],
      image: null,
      licenseNumber: `DEMO-LIC-${4100 + i}`,
      verificationStatus: verification,
      verificationNote: verification === 'pending' ? 'Application submitted, waiting for document review.' : '',
      active: verification === 'approved',
      schedule: defaultSchedule(rand),
      unavailable: [],
      createdAt: joined,
    });
  });

  // A holiday + a blocked slot for the main demo doctor
  const d1 = db.doctors[0];
  d1.unavailable.push(
    { id: 'ua1', date: toDateKey(addDays(today, 9)), type: 'holiday', startTime: null, endTime: null, reason: 'Medical conference (demo)' },
    { id: 'ua2', date: toDateKey(addDays(today, 3)), type: 'block', startTime: '15:00', endTime: '16:30', reason: 'Hospital rounds' },
  );

  // ---- Patients ----
  PATIENTS.forEach(([name, gender, dob, city, blood], i) => {
    const id = `p${i + 1}`;
    const userId = `u_${id}`;
    const email = i === 0 ? 'patient@example.com' : `${name.toLowerCase().replace(/\s+/g, '.')}@oms-demo.example`;
    const created = daysAgo(300 - i * 33);
    db.users.push({
      id: userId, name, email, phone: `97${String(20000000 + i * 913577).slice(0, 8)}`, role: 'patient',
      status: i === 6 ? 'inactive' : 'active', passwordHash: hashPassword(DEMO_PASSWORDS.patient), createdAt: created, patientId: id,
    });
    db.patients.push({
      id, userId, name, email, gender, dob, phone: db.users[db.users.length - 1].phone,
      address: `${20 + i}, Sample Colony, ${city}`, city, bloodGroup: blood,
      allergies: i === 0 ? ['Dust (demo)', 'Penicillin (demo)'] : i % 2 ? ['None reported'] : ['Pollen (demo)'],
      conditions: i === 0 ? ['Mild seasonal asthma (demo)'] : i % 3 === 0 ? ['High blood pressure (demo)'] : [],
      pastConditions: i === 0 ? ['Dengue fever, 2021 (demo)', 'Fractured wrist, 2016 (demo)'] : ['Chickenpox in childhood (demo)'],
      medications: i === 0 ? ['Inhaler as advised by doctor (demo)', 'Vitamin D3 supplement (demo)'] : [],
      emergencyContact: { name: i === 0 ? 'Lakshmi Kumar' : 'Family member (demo)', relation: i === 0 ? 'Mother' : 'Relative', phone: '9100000000' },
      createdAt: created,
    });
  });

  // ---- Appointments ----
  const used = new Set();
  const approvedDoctors = db.doctors.filter((d) => d.verificationStatus === 'approved');

  // Find a valid slot for a doctor near a day offset (forward search)
  function findSlot(doctor, offset, preferIndex) {
    for (let k = 0; k < 14; k += 1) {
      const step = offset >= 0 ? k : -k;
      const date = addDays(today, offset + step);
      const key = toDateKey(date);
      if (doctor.unavailable.some((u) => u.date === key && u.type === 'holiday')) continue;
      const slots = slotsForDay(doctor.schedule, date.getDay());
      if (!slots.length) continue;
      for (let s = 0; s < slots.length; s += 1) {
        const time = slots[(preferIndex + s) % slots.length];
        const uKey = `${doctor.id}|${key}|${time}`;
        const blocked = doctor.unavailable.some((u) => u.date === key && u.type === 'block'
          && timeToMinutes(time) < timeToMinutes(u.endTime) && timeToMinutes(time) + doctor.schedule.slotDuration > timeToMinutes(u.startTime));
        if (!used.has(uKey) && !blocked) {
          used.add(uKey);
          return { date: key, time };
        }
      }
    }
    return null;
  }

  // [patientIdx, doctorIdx, dayOffset, status, mode]
  const plan = [
    // Main demo patient (p1)
    [0, 0, -60, 'completed', 'in-person'], [0, 2, -42, 'completed', 'video'], [0, 1, -30, 'completed', 'phone'],
    [0, 4, -20, 'cancelled', 'in-person'], [0, 0, -12, 'completed', 'video'], [0, 9, -6, 'rejected', 'video'],
    [0, 0, 2, 'confirmed', 'in-person'], [0, 2, 5, 'pending', 'video'], [0, 5, 8, 'confirmed', 'in-person'], [0, 1, 12, 'pending', 'phone'],
    // Main demo doctor (d1)
    [1, 0, -75, 'completed', 'in-person'], [2, 0, -50, 'completed', 'video'], [3, 0, -35, 'completed', 'in-person'],
    [4, 0, -25, 'cancelled', 'video'], [5, 0, -15, 'completed', 'in-person'], [7, 0, -8, 'completed', 'video'],
    [1, 0, 0, 'confirmed', 'in-person'], [3, 0, 0, 'confirmed', 'video'], [2, 0, 0, 'pending', 'in-person'],
    [4, 0, 1, 'pending', 'video'], [5, 0, 4, 'confirmed', 'in-person'], [7, 0, 6, 'pending', 'in-person'], [6, 0, -3, 'completed', 'in-person'],
    // Other platform activity
    [1, 3, -40, 'completed', 'in-person'], [2, 5, -28, 'completed', 'video'], [3, 6, -18, 'completed', 'in-person'],
    [4, 7, -10, 'cancelled', 'in-person'], [5, 8, -5, 'completed', 'video'], [6, 10, -90, 'completed', 'in-person'],
    [7, 11, 3, 'confirmed', 'video'], [1, 12, 7, 'pending', 'phone'], [2, 13, 10, 'pending', 'in-person'],
    [3, 14, -100, 'completed', 'in-person'], [4, 15, -120, 'completed', 'video'], [5, 16, 14, 'pending', 'in-person'],
    [7, 9, -150, 'completed', 'video'],
  ];

  plan.forEach(([pi, di, offset, status, mode], idx) => {
    const patient = db.patients[pi];
    const doctor = approvedDoctors[di];
    const usableMode = doctor.consultationModes.includes(mode) ? mode : doctor.consultationModes[0];
    const slot = findSlot(doctor, offset, (idx * 3) % 8);
    if (!slot) return;
    const createdAt = iso(addDays(new Date(`${slot.date}T00:00:00`), -Math.min(10, Math.abs(offset) + 2)));
    const history = [{ status: 'pending', at: createdAt, by: 'patient', note: 'Appointment requested' }];
    if (['confirmed', 'completed'].includes(status)) history.push({ status: 'confirmed', at: createdAt, by: 'doctor', note: 'Confirmed by doctor' });
    if (status === 'completed') history.push({ status: 'completed', at: iso(new Date(`${slot.date}T${slot.time}:00`)), by: 'doctor', note: 'Consultation completed' });
    if (status === 'cancelled') history.push({ status: 'cancelled', at: createdAt, by: 'patient', note: 'Patient had a schedule conflict' });
    if (status === 'rejected') history.push({ status: 'rejected', at: createdAt, by: 'doctor', note: 'Doctor unavailable for this request' });
    db.appointments.push({
      id: `a${idx + 1}`,
      reference: `OMS-${(100000 + idx * 7919).toString(36).toUpperCase()}`,
      patientId: patient.id, doctorId: doctor.id,
      date: slot.date, time: slot.time, duration: doctor.schedule.slotDuration,
      mode: usableMode, reason: pick(REASONS), status,
      fee: doctor.fee,
      cancellationReason: status === 'cancelled' ? 'Schedule conflict' : status === 'rejected' ? 'Doctor unavailable for this request' : '',
      notes: status === 'completed' ? [{ id: `n${idx}`, text: 'Patient was comfortable. Advised rest and follow-up if needed. (Simulated note)', createdAt: iso(new Date(`${slot.date}T${slot.time}:00`)), updatedAt: null }] : [],
      history, createdAt, updatedAt: createdAt,
    });
  });

  // ---- Reviews (from completed appointments + earlier demo history) ----
  let reviewCount = 0;
  db.appointments.filter((a) => a.status === 'completed').forEach((a, i) => {
    if (a.patientId === 'p1' && i % 2 === 1) return; // leave some for the demo patient to write
    const [rating, comment] = REVIEW_TEXTS[i % REVIEW_TEXTS.length];
    reviewCount += 1;
    db.reviews.push({ id: `r${reviewCount}`, doctorId: a.doctorId, patientId: a.patientId, appointmentId: a.id, rating, comment, hidden: false, createdAt: iso(addDays(new Date(`${a.date}T12:00:00`), 1)) });
  });
  approvedDoctors.forEach((doc, di) => {
    const extra = 2 + Math.floor(rand() * 3);
    for (let k = 0; k < extra; k += 1) {
      const [rating, comment] = REVIEW_TEXTS[(di + k * 3) % REVIEW_TEXTS.length];
      reviewCount += 1;
      db.reviews.push({
        id: `r${reviewCount}`, doctorId: doc.id, patientId: db.patients[(di + k + 1) % db.patients.length].id,
        appointmentId: null, rating, comment, hidden: reviewCount === 7, createdAt: daysAgo(60 + di * 5 + k * 11),
      });
    }
  });

  // ---- Medical records & prescriptions (demo patient) ----
  const recordTypes = [
    ['Lab Report', 'Complete Blood Count', 'All values within the sample reference range (demo).', 'cbc-report-demo.pdf'],
    ['Imaging', 'Chest X-Ray', 'No unusual findings noted in this sample report (demo).', 'chest-xray-demo.pdf'],
    ['Lab Report', 'Vitamin D Test', 'Sample result shows a slightly low level (demo).', 'vitamin-d-demo.pdf'],
    ['Vaccination', 'Vaccination Record', 'Sample record of routine vaccinations (demo).', 'vaccination-record-demo.pdf'],
    ['Discharge Summary', 'Wrist Fracture Treatment', 'Sample summary of a past recovery (demo).', 'discharge-summary-demo.pdf'],
  ];
  recordTypes.forEach(([type, title, summary, fileName], i) => {
    db.medicalRecords.push({
      id: `mr${i + 1}`, patientId: 'p1', type, title, summary, fileName, fileSize: 120000 + i * 37000,
      doctorName: approvedDoctors[i % 3].name, date: toDateKey(addDays(today, -20 - i * 70)), uploadedBy: 'doctor', createdAt: daysAgo(20 + i * 70),
    });
  });
  db.appointments.filter((a) => a.patientId === 'p1' && a.status === 'completed').slice(0, 3).forEach((a, i) => {
    db.prescriptions.push({
      id: `rx${i + 1}`, patientId: 'p1', doctorId: a.doctorId, appointmentId: a.id, date: a.date,
      items: [
        [{ name: 'Sample Medicine A (demo)', dosage: 'As written by doctor', frequency: 'Twice a day', duration: '5 days' }],
        [{ name: 'Sample Skin Cream (demo)', dosage: 'Thin layer', frequency: 'Once at night', duration: '2 weeks' }, { name: 'Sample Moisturiser (demo)', dosage: '—', frequency: 'Daily', duration: '1 month' }],
        [{ name: 'Vitamin D3 (demo)', dosage: 'As written by doctor', frequency: 'Once a week', duration: '8 weeks' }],
      ][i],
      instructions: 'Demonstration record only. Follow the instructions given by your own doctor.',
    });
  });

  // ---- Notifications ----
  const note = (userId, type, title, message, days, read = false) =>
    db.notifications.push({ id: `nt${db.notifications.length + 1}`, userId, type, title, message, read, createdAt: daysAgo(days) });
  note('u_p1', 'appointment', 'Appointment confirmed', `${approvedDoctors[0].name} confirmed your appointment.`, 1);
  note('u_p1', 'reminder', 'Upcoming appointment reminder', 'You have an appointment in 2 days. Please arrive 10 minutes early.', 0);
  note('u_p1', 'cancellation', 'Appointment cancelled', 'Your Pediatrics appointment was cancelled.', 20, true);
  note('u_p1', 'doctor', 'Doctor profile updated', `${approvedDoctors[2].name} added new video consultation hours.`, 4, true);
  note('u_p1', 'system', 'Welcome to Online Medical System', 'This is a demonstration platform with fictional data.', 30, true);
  note('u_p1', 'reschedule', 'Appointment rejected', `${approvedDoctors[9].name} could not accept your request. Please choose another time.`, 6);
  note('u_d1', 'appointment', 'New appointment request', `${db.patients[2].name} requested an appointment today.`, 0);
  note('u_d1', 'appointment', 'New appointment request', `${db.patients[4].name} requested an appointment tomorrow.`, 1);
  note('u_d1', 'cancellation', 'Appointment cancelled', `${db.patients[4].name} cancelled an appointment.`, 25, true);
  note('u_d1', 'system', 'Profile verified', 'Your doctor profile is verified and visible to patients.', 200, true);
  note('u_admin', 'system', 'New doctor applications', `${APPLICANTS.length} doctor applications are waiting for review.`, 1);
  note('u_admin', 'support', 'New support ticket', 'A patient opened a ticket about rescheduling.', 2);

  // ---- Support tickets ----
  const tickets = [
    ['u_p1', 'Unable to reschedule appointment', 'appointments', 'open', 'medium', 'The reschedule button showed an error yesterday.', 2],
    ['u_p2', 'Question about video consultation', 'technical', 'in-progress', 'low', 'Which browser works best for video consultations?', 5],
    ['u_d1', 'Update clinic address', 'account', 'resolved', 'low', 'Please help me update my clinic address.', 15],
    ['u_p4', 'Refund for cancelled appointment', 'billing', 'open', 'high', 'How do refunds work in the demo?', 1],
    ['u_p1', 'Download medical record', 'records', 'closed', 'low', 'Could not find the download button.', 40],
  ];
  tickets.forEach(([userId, subject, category, status, priority, message, days], i) => {
    const user = db.users.find((u) => u.id === userId);
    db.tickets.push({
      id: `t${i + 1}`, number: `TKT-${1001 + i}`, userId, userName: user.name, role: user.role, subject, category, status, priority, message,
      responses: status === 'open' ? [] : [{ by: 'Support Team', role: 'admin', message: 'Thank you for reaching out. We have looked into this for you. (demo reply)', createdAt: daysAgo(days - 1) }],
      createdAt: daysAgo(days), updatedAt: daysAgo(Math.max(0, days - 1)),
    });
  });

  // ---- Announcements ----
  db.announcements.push(
    { id: 'an1', title: 'Video consultations now available', message: 'Many doctors now offer video consultations. Look for the video badge on doctor cards.', audience: 'all', published: true, createdAt: daysAgo(3) },
    { id: 'an2', title: 'Update your availability for December', message: 'Doctors: please review your December holidays and working hours.', audience: 'doctors', published: true, createdAt: daysAgo(5) },
    { id: 'an3', title: 'Scheduled maintenance (draft)', message: 'The demo platform will be read-only for one hour on Sunday.', audience: 'all', published: false, createdAt: daysAgo(1) },
  );

  // ---- Activity log ----
  const act = (userId, action, type, details, days) => {
    const user = db.users.find((u) => u.id === userId);
    db.activity.push({ id: `ac${db.activity.length + 1}`, userId, userName: user.name, role: user.role, action, type, details, createdAt: daysAgo(days) });
  };
  act('u_p1', 'Booked an appointment', 'appointment', `With ${approvedDoctors[2].name}`, 0);
  act('u_d1', 'Confirmed an appointment', 'appointment', `For ${db.patients[1].name}`, 1);
  act('u_admin', 'Approved doctor', 'verification', approvedDoctors[16].name, 2);
  act('u_p2', 'Registered an account', 'auth', 'New patient registration', 3);
  act('u_admin', 'Published announcement', 'announcement', 'Video consultations now available', 3);
  act('u_p4', 'Opened a support ticket', 'support', 'Refund for cancelled appointment', 1);
  act('u_d1', 'Updated schedule', 'schedule', 'Added hospital rounds block', 4);
  act('u_p1', 'Cancelled an appointment', 'appointment', 'Pediatrics consultation', 20);
  act('u_admin', 'Deactivated user', 'user', db.patients[6].name, 9);
  act('u_p3', 'Submitted a review', 'review', `For ${approvedDoctors[0].name}`, 12);

  return db;
}
