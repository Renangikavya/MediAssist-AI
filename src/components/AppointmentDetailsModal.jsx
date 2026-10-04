import Modal from './ui/Modal';
import AppointmentStatusBadge from './AppointmentStatusBadge';
import { appointmentTypeLabel } from '../utils/appointmentUtils';
import { formatDate } from '../utils/formatDate';

export default function AppointmentDetailsModal({ open, onClose, appointment, doctorName, department }) {
  if (!appointment) return null;

  return (
    <Modal open={open} onClose={onClose} title="Appointment details" size="md">
      <dl className="space-y-3 text-sm">
        <div className="flex justify-between gap-4">
          <dt className="text-slate-500">Appointment ID</dt>
          <dd className="font-medium">{appointment.appointmentId}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-slate-500">Doctor</dt>
          <dd>{doctorName || appointment.doctorName}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-slate-500">Department</dt>
          <dd>{department || appointment.department}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-slate-500">Date</dt>
          <dd>{formatDate(appointment.date)}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-slate-500">Time</dt>
          <dd>{appointment.timeLabel}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-slate-500">Type</dt>
          <dd>{appointmentTypeLabel(appointment.appointmentType)}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-slate-500">Status</dt>
          <dd><AppointmentStatusBadge status={appointment.status} /></dd>
        </div>
        {appointment.reason && (
          <div>
            <dt className="text-slate-500">Reason</dt>
            <dd className="mt-1">{appointment.reason}</dd>
          </div>
        )}
        {appointment.rejectionReason && (
          <div className="rounded-lg bg-red-50 p-3 text-red-800">
            <dt className="font-medium">Rejection reason</dt>
            <dd className="mt-1">{appointment.rejectionReason}</dd>
          </div>
        )}
      </dl>
    </Modal>
  );
}
