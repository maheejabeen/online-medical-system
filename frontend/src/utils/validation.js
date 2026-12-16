// Reusable form validation functions.
// Each validator returns an error message (string) or "" when valid.

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const PHONE_PATTERN = /^[0-9+\-\s]{10,15}$/;
export const STRONG_PASSWORD = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;

const isBlank = (value) => value === undefined || value === null || String(value).trim() === '';

export const required = (label = 'This field') => (value) =>
  (isBlank(value) || (Array.isArray(value) && value.length === 0) ? `${label} is required` : '');

export const email = () => (value) => (isBlank(value) || EMAIL_PATTERN.test(value) ? '' : 'Enter a valid email address');

export const phone = () => (value) => (isBlank(value) || PHONE_PATTERN.test(value) ? '' : 'Enter a valid phone number (10–15 digits)');

export const minLength = (n) => (value) => (isBlank(value) || String(value).trim().length >= n ? '' : `Must be at least ${n} characters`);

export const maxLength = (n) => (value) => (isBlank(value) || String(value).length <= n ? '' : `Must be at most ${n} characters`);

export const strongPassword = () => (value) =>
  (isBlank(value) || STRONG_PASSWORD.test(value) ? '' : 'Use 8+ characters with upper and lower case, a number and a symbol');

export const matches = (field, label = 'Fields') => (value, values) => (value === values[field] ? '' : `${label} do not match`);

export const numberRange = (min, max) => (value) => {
  if (isBlank(value)) return '';
  const n = Number(value);
  if (Number.isNaN(n)) return 'Enter a number';
  if (n < min) return `Must be at least ${min}`;
  if (n > max) return `Must be at most ${max}`;
  return '';
};

export const notPastDate = () => (value) => {
  if (isBlank(value)) return '';
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return new Date(`${value}T00:00:00`) < today ? 'Date cannot be in the past' : '';
};

export const notFutureDate = () => (value) => (isBlank(value) || new Date(value) <= new Date() ? '' : 'Date cannot be in the future');

export const timeAfter = (field, label = 'start time') => (value, values) =>
  (isBlank(value) || isBlank(values[field]) || value > values[field] ? '' : `Must be after ${label}`);

export const isChecked = (message) => (value) => (value === true ? '' : message);

// Runs a schema against form values: { field: [validator, ...] }
// Returns { field: 'first error' } for invalid fields only.
export function validateForm(values, schema) {
  const errors = {};
  for (const [field, validators] of Object.entries(schema)) {
    for (const validate of validators) {
      const message = validate(values[field], values);
      if (message) {
        errors[field] = message;
        break;
      }
    }
  }
  return errors;
}

export const hasErrors = (errors) => Object.keys(errors).length > 0;

// 0–4 score used by the password strength meter
export function passwordStrength(password = '') {
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;
  const labels = ['Too weak', 'Weak', 'Fair', 'Good', 'Strong'];
  return { score, label: labels[score] };
}

// Converts "a, b, c" text into a clean array (used for allergies, languages...)
export const toList = (text = '') =>
  [...new Set(String(text).split(',').map((s) => s.trim()).filter(Boolean))];
