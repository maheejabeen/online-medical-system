// Shows only the actions a role is allowed to take on an appointment,
// and opens the matching modal. Used in lists and detail pages.
import { useState } from 'react';
import { CalendarClock, XCircle, Check, Star, CheckCheck, Ban } from 'lucide-react';
import { Button } from '../ui/index.js';
import { StatusChangeModal, RescheduleModal, ReviewModal } from '../modals/AppointmentModals.jsx';
import { allowedActions, canReschedule, canReview } from '../../utils/appointments.js';
import { useDispatch } from 'react-redux';
import { useDoctors } from '../../hooks/index.js';
import { markReviewed } from '../../features/appointments/appointmentsSlice.js';

export function AppointmentActions({ appointment, role, size = 'sm', onChanged }) {
  const [modal, setModal] = useState(null); // 'reschedule' | 'review' | status string
  const dispatch = useDispatch();
  const { doctors } = useDoctors();
  const next = allowedActions(role, appointment);
  const doctorModes = doctors.find((d) => d.id === appointment.doctorId)?.consultationModes;

  const buttons = [];
  if (next.includes('confirmed')) buttons.push(<Button key="c" size={size} variant="success" icon={Check} onClick={() => setModal('confirmed')}>Confirm</Button>);
  if (next.includes('completed')) buttons.push(<Button key="d" size={size} variant="success" icon={CheckCheck} onClick={() => setModal('completed')}>Complete</Button>);
  if (canReschedule(appointment)) buttons.push(<Button key="r" size={size} variant="secondary" icon={CalendarClock} onClick={() => setModal('reschedule')}>Reschedule</Button>);
  if (next.includes('rejected')) buttons.push(<Button key="j" size={size} variant="ghost" icon={Ban} onClick={() => setModal('rejected')}>Decline</Button>);
  if (next.includes('cancelled')) buttons.push(<Button key="x" size={size} variant="ghost" icon={XCircle} onClick={() => setModal('cancelled')}>Cancel</Button>);
  if (role === 'patient' && canReview(appointment)) buttons.push(<Button key="v" size={size} variant="secondary" icon={Star} onClick={() => setModal('review')}>Review</Button>);

  const close = () => setModal(null);
  const isStatus = modal && !['reschedule', 'review'].includes(modal);

  return (
    <>
      {buttons}
      {isStatus && <StatusChangeModal open appointment={appointment} status={modal} onClose={close} onDone={onChanged} />}
      {modal === 'reschedule' && <RescheduleModal open appointment={appointment} doctorModes={doctorModes} onClose={close} onDone={onChanged} />}
      {modal === 'review' && <ReviewModal open appointment={appointment} onClose={close} onSaved={() => { dispatch(markReviewed(appointment.id)); onChanged?.({ ...appointment, reviewed: true }); }} />}
    </>
  );
}
