import { useEffect, useState } from 'react';
import Table from '../../components/Table';
import { formatDateTime } from '../../utils/formatDate';
import { fetchAdminAuditLogs } from '../../services/adminService';

export default function AuditLogs() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchAdminAuditLogs()
      .then(setLogs)
      .catch((requestError) => setError(requestError.response?.data?.error?.message || 'Unable to load audit logs'))
      .finally(() => setLoading(false));
  }, []);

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
      {loading && <p role="status" className="mb-3 text-sm text-slate-500">Loading audit logs...</p>}
      {error && <p role="alert" className="mb-3 text-sm text-red-700">{error}</p>}
      {!loading && !error && <Table columns={columns} data={logs} />}
    </div>
  );
}
