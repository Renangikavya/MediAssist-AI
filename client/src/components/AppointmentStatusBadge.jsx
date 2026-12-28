import StatusBadge from './ui/StatusBadge';
import { statusBadgeVariant, statusDisplayLabel, normalizeStatus } from '../utils/appointmentUtils';

export default function AppointmentStatusBadge({ status }) {
  const normalized = normalizeStatus(status);
  const label =
    normalized === 'PENDING' ? 'Pending Approval' : statusDisplayLabel(normalized);
  return <StatusBadge status={statusBadgeVariant(normalized)} label={label} />;
}
