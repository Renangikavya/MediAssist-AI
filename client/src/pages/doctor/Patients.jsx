import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import Table from '../../components/Table';
import Button from '../../components/ui/Button';
import SearchBar from '../../components/ui/SearchBar';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import { filterByQuery } from '../../utils/searchFilter';

export default function DoctorPatients() {
  const [search, setSearch] = useState('');
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api.get('/doctors/me/patients')
      .then(({ data }) => {
        if (active) {
          setPatients(data.patients.map((patient) => ({
            id: patient.id,
            patientId: patient.patientNumber,
            name: patient.user.name,
            email: patient.user.email,
            phone: patient.phone,
            status: patient.status.toLowerCase(),
          })));
        }
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.error?.message || 'Unable to load your patients.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const activePatients = useMemo(() => patients.filter((patient) => patient.status === 'active'), [patients]);

  const filtered = useMemo(
    () => filterByQuery(activePatients, search, (patient) => [patient.patientId, patient.name, patient.phone, patient.email].join(' ')),
    [activePatients, search],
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

  if (loading) return <LoadingSpinner message="Loading your patients..." />;
  if (error) return <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>;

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
