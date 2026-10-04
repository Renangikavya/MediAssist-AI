import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { patients } from '../../data/patients';
import Table from '../../components/Table';
import Button from '../../components/ui/Button';
import SearchBar from '../../components/ui/SearchBar';
import { filterByQuery } from '../../utils/searchFilter';

export default function DoctorPatients() {
  const [search, setSearch] = useState('');
  const active = patients.filter((p) => p.status === 'active');

  const filtered = useMemo(
    () => filterByQuery(active, search, (p) => [p.patientId, p.name, p.phone, p.email].join(' ')),
    [active, search],
  );

  const columns = [
    { key: 'patientId', label: 'Patient ID' },
    { key: 'name', label: 'Name' },
    { key: 'phone', label: 'Phone' },
    {
      key: 'action',
      label: 'Action',
      render: (r) => (
        <Link to={`/doctor/patients/${r.id}`}>
          <Button size="sm">Open record</Button>
        </Link>
      ),
    },
  ];

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-2xl font-bold">Patients</h2>
        <SearchBar value={search} onChange={setSearch} placeholder="Search by name, ID, phone, email..." className="w-full max-w-sm" />
      </div>
      <Table columns={columns} data={filtered} emptyMessage="No patients match your search." />
    </div>
  );
}
