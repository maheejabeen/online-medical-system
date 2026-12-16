import { LegalPage } from './LegalPages.jsx';

const SECTIONS = [
  ['1. About this service', 'The Online Medical System is an educational demonstration. It is not a real healthcare provider.'],
  ['2. No medical advice', 'Nothing on this website is medical advice, diagnosis or treatment. Always speak to a qualified doctor about your health.'],
  ['3. Emergencies', 'Do not use this website in an emergency. Call your local emergency number (112 in India) or go to the nearest hospital.'],
  ['4. Accounts', ['Keep your password private.', 'Give correct information when you register.', 'Doctor accounts become active only after an administrator approves them.']],
  ['5. Appointments', ['A booking request stays "pending" until the doctor confirms it.', 'Patients can cancel or reschedule pending and confirmed appointments that are not in the past.', 'Doctors may decline a request with a reason.']],
  ['6. Reviews', 'Reviews must be honest and respectful. Administrators may hide or remove reviews that break these rules.'],
  ['7. Changes', 'These terms may change as the project develops.'],
];

export default function TermsPage() {
  return <LegalPage title="Terms and conditions" sections={SECTIONS} />;
}
