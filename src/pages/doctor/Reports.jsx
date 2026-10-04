import { useMemo, useState } from 'react';
import { reports } from '../../data/reports';
import { patients } from '../../data/patients';
import { useAuth } from '../../context/AuthContext';
import Table from '../../components/Table';
import StatusBadge from '../../components/ui/StatusBadge';
import SearchBar from '../../components/ui/SearchBar';
import { formatDate } from '../../utils/formatDate';
import { filterByQuery } from '../../utils/searchFilter';

export default function DoctorReports() {
  const { user } = useAuth();
  const doctorId = user?.doctorId || 'doc-1';
  const [search, setSearch] = useState('');
  const list = reports.filter((r) => r.doctorId === doctorId);

  const filtered = useMemo(
    () =>
      filterByQuery(list, search, (r) => {
        const patient = patients.find((x) => x.id === r.patientId);
        return [r.reportId, r.type, r.status, patient?.name, patient?.patientId].join(' ');
      }),
    [list, search],
  );

  const columns = [
    { key: 'reportId', label: 'Report ID' },
    { key: 'patient', label: 'Patient', render: (r) => patients.find((p) => p.id === r.patientId)?.name },
    { key: 'type', label: 'Type' },
    { key: 'date', label: 'Date', render: (r) => formatDate(r.date) },
    { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  ];

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-2xl font-bold">Reports</h2>
        <SearchBar value={search} onChange={setSearch} placeholder="Search by report ID, type, patient..." className="w-full max-w-sm" />
      </div>
      <Table columns={columns} data={filtered} emptyMessage="No reports match your search." />
    </div>
  );
}
