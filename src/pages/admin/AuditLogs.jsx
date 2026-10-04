import { auditLogs } from '../../data/auditLogs';
import Table from '../../components/Table';
import { formatDateTime } from '../../utils/formatDate';

export default function AuditLogs() {
  const columns = [
    { key: 'datetime', label: 'Date/Time', render: (r) => formatDateTime(r.datetime) },
    { key: 'user', label: 'User' },
    { key: 'role', label: 'Role' },
    { key: 'action', label: 'Action' },
    { key: 'resource', label: 'Resource' },
  ];

  return (
    <div>
      <h2 className="mb-6 text-2xl font-bold">Audit logs</h2>
      <Table columns={columns} data={auditLogs} />
    </div>
  );
}
