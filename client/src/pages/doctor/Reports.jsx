import { useMemo, useState } from 'react';
import { useCareData } from '../../context/CareDataContext';
import Table from '../../components/Table';
import StatusBadge from '../../components/ui/StatusBadge';
import SearchBar from '../../components/ui/SearchBar';
import { formatDate } from '../../utils/formatDate';
import { filterByQuery } from '../../utils/searchFilter';

export default function DoctorReports() {
  const [search, setSearch] = useState('');
  const { reports: list, careLoading, careError } = useCareData();

  const filtered = useMemo(
    () => filterByQuery(list, search, (report) => [report.reportId, report.type, report.status, report.patientName, report.patientNumber].join(' ')),
    [list, search],
  );

  const columns = [
    { key: 'reportId', label: 'Report ID' },
    { key: 'patient', label: 'Patient', render: (r) => r.patientName },
    { key: 'type', label: 'Type' },
    { key: 'date', label: 'Date', render: (r) => formatDate(r.date) },
    { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  ];

  if (careLoading) return <p className="text-sm text-slate-500">Loading reports...</p>;
  if (careError) return <p role="alert" className="text-sm text-red-700">{careError}</p>;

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
