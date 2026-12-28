import Card from './ui/Card';
import AppointmentStatusBadge from './AppointmentStatusBadge';
import Button from './ui/Button';
import { appointmentTypeLabel } from '../utils/appointmentUtils';
import { formatDate } from '../utils/formatDate';

export default function PendingAppointmentCard({
  appointment,
  patientName,
  patientId,
  department,
  onApprove,
  onReject,
}) {
  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs text-slate-400">{appointment.appointmentId}</p>
          <p className="font-semibold text-slate-900">{patientName}</p>
          <p className="text-sm text-slate-500">{patientId}</p>
        </div>
        <AppointmentStatusBadge status={appointment.status} />
      </div>
      <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
        <div><dt className="text-slate-500">Department</dt><dd>{department}</dd></div>
        <div><dt className="text-slate-500">Requested date</dt><dd>{formatDate(appointment.date)}</dd></div>
        <div><dt className="text-slate-500">Requested time</dt><dd>{appointment.timeLabel}</dd></div>
        <div><dt className="text-slate-500">Type</dt><dd>{appointmentTypeLabel(appointment.appointmentType)}</dd></div>
      </dl>
      {appointment.reason && <p className="mt-3 text-sm text-slate-600">Reason: {appointment.reason}</p>}
      <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
        <Button size="sm" onClick={onApprove}>Approve</Button>
        <Button size="sm" variant="danger" onClick={onReject}>Reject</Button>
      </div>
    </Card>
  );
}
