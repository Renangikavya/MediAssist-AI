import { Calendar, Clock, User } from 'lucide-react';
import Card from './ui/Card';
import AppointmentStatusBadge from './AppointmentStatusBadge';
import { appointmentTypeLabel } from '../utils/appointmentUtils';
import { formatDate } from '../utils/formatDate';

export default function AppointmentCard({ appointment, doctorName, department, actions }) {
  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-slate-400">{appointment.appointmentId}</p>
          <h3 className="mt-1 flex items-center gap-2 font-semibold text-slate-900">
            <User className="h-4 w-4 text-primary-600" />
            {doctorName}
          </h3>
          <p className="text-sm text-primary-700">{department}</p>
        </div>
        <AppointmentStatusBadge status={appointment.status} />
      </div>
      <div className="mt-4 flex flex-wrap gap-4 text-sm text-slate-600">
        <span className="flex items-center gap-1.5">
          <Calendar className="h-4 w-4" /> {formatDate(appointment.date)}
        </span>
        <span className="flex items-center gap-1.5">
          <Clock className="h-4 w-4" /> {appointment.timeLabel}
        </span>
      </div>
      {appointment.appointmentType && (
        <p className="mt-2 text-xs font-medium text-slate-600">{appointmentTypeLabel(appointment.appointmentType)}</p>
      )}
      {appointment.reason && <p className="mt-3 text-sm text-slate-500">Reason: {appointment.reason}</p>}
      {appointment.rejectionReason && (
        <p className="mt-2 text-sm text-red-600">Rejection: {appointment.rejectionReason}</p>
      )}
      {actions && <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4">{actions}</div>}
    </Card>
  );
}
