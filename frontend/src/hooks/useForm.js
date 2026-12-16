// useForm: controlled form state + validation + submit handling.
// Prevents duplicate submissions and shows backend field errors.
import { useCallback, useRef, useState } from 'react';
import { validateForm } from '../utils/validation.js';

export function useForm(initialValues, schema = {}) {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const submittingRef = useRef(false);

  const validateField = useCallback((name, nextValues) => {
    if (!schema[name]) return '';
    return validateForm(nextValues, { [name]: schema[name] })[name] || '';
  }, [schema]);

  // Refs mirror the latest state so handlers never read stale values
  const valuesRef = useRef(initialValues);
  const touchedRef = useRef({});

  const updateValues = useCallback((next) => {
    valuesRef.current = next;
    setValues(next);
  }, []);

  // Works for text inputs, selects, checkboxes and radios
  const handleChange = useCallback((event) => {
    const { name, type, value, checked } = event.target;
    const next = { ...valuesRef.current, [name]: type === 'checkbox' ? checked : value };
    updateValues(next);
    // re-validate while typing only after the field was touched
    if (touchedRef.current[name]) setErrors((e) => ({ ...e, [name]: validateField(name, next) }));
  }, [validateField, updateValues]);

  const setField = useCallback((name, value) => {
    updateValues({ ...valuesRef.current, [name]: value });
    setErrors((e) => ({ ...e, [name]: '' }));
  }, [updateValues]);

  const handleBlur = useCallback((event) => {
    const { name } = event.target;
    touchedRef.current = { ...touchedRef.current, [name]: true };
    setTouched(touchedRef.current);
    setErrors((e) => ({ ...e, [name]: validateField(name, valuesRef.current) }));
  }, [validateField]);

  const handleSubmit = useCallback((onSubmit) => async (event) => {
    event?.preventDefault();
    if (submittingRef.current) return; // block double clicks
    const current = valuesRef.current;
    const found = validateForm(current, schema);
    setErrors(found);
    touchedRef.current = Object.fromEntries(Object.keys(schema).map((k) => [k, true]));
    setTouched(touchedRef.current);
    setFormError('');
    if (Object.keys(found).length) {
      // focus the first invalid field (DOM API)
      const first = Object.keys(found)[0];
      document.querySelector(`[name="${first}"]`)?.focus();
      return;
    }
    submittingRef.current = true;
    setSubmitting(true);
    try {
      await onSubmit(current);
    } catch (error) {
      if (error?.errors) setErrors((e) => ({ ...e, ...error.errors }));
      setFormError(error?.message || 'Something went wrong');
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }, [schema]);

  const reset = useCallback((next = initialValues) => {
    updateValues(next);
    touchedRef.current = {};
    setErrors({});
    setTouched({});
    setFormError('');
  }, [initialValues, updateValues]);

  // Props for <FormField>/<Input>: value, onChange, onBlur, error
  const field = (name) => ({
    name,
    value: values[name] ?? '',
    onChange: handleChange,
    onBlur: handleBlur,
    error: errors[name],
  });

  return { values, errors, touched, submitting, formError, setFormError, handleChange, handleBlur, handleSubmit, setField, setValues: updateValues, setErrors, reset, field };
}
