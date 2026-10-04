import { useMemo, useState } from 'react';
import { prescriptions } from '../../data/prescriptions';
import { patients } from '../../data/patients';
import { doctors } from '../../data/doctors';
import { useAuth } from '../../context/AuthContext';
import Table from '../../components/Table';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import StatusBadge from '../../components/ui/StatusBadge';
import SearchBar from '../../components/ui/SearchBar';
import { formatDate } from '../../utils/formatDate';
import { filterByQuery } from '../../utils/searchFilter';

export default function DoctorPrescriptions() {
  const { user } = useAuth();
  const doctorId = user?.doctorId || 'doc-1';
  const [selected, setSelected] = useState(null);
  const [search, setSearch] = useState('');
  const list = prescriptions.filter((p) => p.doctorId === doctorId);

  const filtered = useMemo(
    () =>
      filterByQuery(list, search, (p) => {
        const patient = patients.find((x) => x.id === p.patientId);
        return [p.prescriptionId, p.status, patient?.name, patient?.patientId].join(' ');
      }),
    [list, search],
  );

  const columns = [
    { key: 'prescriptionId', label: 'ID' },
    { key: 'patient', label: 'Patient', render: (r) => patients.find((p) => p.id === r.patientId)?.name },
    { key: 'date', label: 'Date', render: (r) => formatDate(r.date) },
    { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status === 'active' ? 'success' : 'neutral'} label={r.status} /> },
    {
      key: 'action',
      label: 'Action',
      render: (r) => (
        <Button size="sm" variant="secondary" onClick={() => setSelected(r)}>
          View prescription
        </Button>
      ),
    },
  ];

  const patient = selected ? patients.find((p) => p.id === selected.patientId) : null;
  const doctor = selected ? doctors.find((d) => d.id === selected.doctorId) : null;

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-2xl font-bold">Prescriptions</h2>
        <SearchBar value={search} onChange={setSearch} placeholder="Search by prescription ID, patient..." className="w-full max-w-sm" />
      </div>
      <Table columns={columns} data={filtered} emptyMessage="No prescriptions match your search." />

      <Modal
        open={!!selected}
        onClose={() => setSelected(null)}
        title={selected ? `Prescription ${selected.prescriptionId}` : 'Prescription details'}
        size="lg"
      >
        {selected && (
          <div className="space-y-5 text-sm">
            <div className="grid gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-2">
              <div>
                <p className="text-xs font-medium uppercase text-slate-400">Patient</p>
                <p className="font-semibold text-slate-900">{patient?.name}</p>
                <p className="text-slate-500">{patient?.patientId}</p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase text-slate-400">Prescribing doctor</p>
                <p className="font-semibold text-slate-900">{doctor?.name}</p>
                <p className="text-slate-500">{doctor?.department}</p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase text-slate-400">Date</p>
                <p className="text-slate-800">{formatDate(selected.date)}</p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase text-slate-400">Status</p>
                <StatusBadge status={selected.status === 'active' ? 'success' : 'neutral'} label={selected.status} />
              </div>
            </div>

            <div>
              <h3 className="mb-3 font-semibold text-slate-900">Medicines</h3>
              <ul className="space-y-3">
                {selected.medicines.map((med) => (
                  <li key={`${med.name}-${med.dosage}`} className="rounded-xl border border-slate-100 p-4">
                    <p className="font-medium text-slate-900">{med.name}</p>
                    <dl className="mt-2 grid gap-1 text-slate-600 sm:grid-cols-2">
                      <div><dt className="inline text-slate-500">Dosage: </dt><dd className="inline">{med.dosage}</dd></div>
                      <div><dt className="inline text-slate-500">Frequency: </dt><dd className="inline">{med.frequency}</dd></div>
                      <div><dt className="inline text-slate-500">Timing: </dt><dd className="inline">{med.timing}</dd></div>
                      <div><dt className="inline text-slate-500">Duration: </dt><dd className="inline">{med.duration}</dd></div>
                    </dl>
                    {med.instructions && <p className="mt-2 text-slate-500">Instructions: {med.instructions}</p>}
                    {med.hospitalIssued && (
                      <p className="mt-2 text-xs text-emerald-700">
                        Hospital-issued prescription
                        {med.refillEligible ? ' · Refill eligible' : ''}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
