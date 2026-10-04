import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { patients } from '../../data/patients';
import { medicalRecords } from '../../data/medicalRecords';
import { prescriptions } from '../../data/prescriptions';
import { reports } from '../../data/reports';
import { doctors } from '../../data/doctors';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import { useToast } from '../../context/ToastContext';
import { formatDate } from '../../utils/formatDate';

const tabs = ['Overview', 'Medical History', 'Prescriptions', 'Reports'];

export default function PatientDetail() {
  const { patientId } = useParams();
  const patient = patients.find((p) => p.id === patientId) || patients[0];
  const { showToast } = useToast();
  const [tab, setTab] = useState('Overview');
  const [rxForm, setRxForm] = useState({
    medicine: '',
    dosage: '',
    frequency: '',
    timing: '',
    duration: '',
    instructions: '',
  });
  const [rxMeds, setRxMeds] = useState([]);
  const [showRxPreview, setShowRxPreview] = useState(false);

  const records = medicalRecords.filter((r) => r.patientId === patient.id);
  const rx = prescriptions.filter((p) => p.patientId === patient.id);
  const reps = reports.filter((r) => r.patientId === patient.id);

  const addMed = () => {
    if (!rxForm.medicine) return;
    setRxMeds([...rxMeds, { ...rxForm }]);
    setRxForm({ medicine: '', dosage: '', frequency: '', timing: '', duration: '', instructions: '' });
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">{patient.name}</h2>
        <p className="text-sm text-slate-500">{patient.patientId}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`rounded-lg px-4 py-2 text-sm font-medium ${tab === t ? 'bg-primary-600 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200'}`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'Overview' && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <h3 className="font-semibold">Quick actions</h3>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button size="sm" onClick={() => showToast('Consultation note saved (demo)', 'success')}>Add consultation</Button>
              <Button size="sm" variant="secondary" onClick={() => setTab('Prescriptions')}>Create prescription</Button>
              <Button size="sm" variant="secondary" onClick={() => showToast('Diagnostic test requested', 'success')}>Request diagnostic test</Button>
              <Button size="sm" variant="ghost" onClick={() => showToast('Follow-up date set', 'success')}>Set follow-up date</Button>
            </div>
          </Card>
          <Card>
            <p className="text-sm text-slate-600">Phone: {patient.phone}</p>
            <p className="text-sm text-slate-600">Email: {patient.email}</p>
          </Card>
        </div>
      )}

      {tab === 'Medical History' && (
        <ul className="space-y-3">
          {records.map((r) => (
            <Card key={r.id}>
              <p className="font-medium">{formatDate(r.date)} — {r.department}</p>
              <p className="text-sm text-slate-600">{doctors.find((d) => d.id === r.doctorId)?.name}</p>
              <p className="mt-2 text-sm">{r.notes}</p>
            </Card>
          ))}
        </ul>
      )}

      {tab === 'Prescriptions' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <h3 className="font-semibold">Existing prescriptions</h3>
            <ul className="mt-3 space-y-2 text-sm">
              {rx.map((p) => (
                <li key={p.id}>{p.prescriptionId} — {formatDate(p.date)}</li>
              ))}
            </ul>
          </Card>
          <Card>
            <h3 className="font-semibold">New prescription</h3>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <Input label="Medicine" value={rxForm.medicine} onChange={(e) => setRxForm({ ...rxForm, medicine: e.target.value })} />
              <Input label="Dosage" value={rxForm.dosage} onChange={(e) => setRxForm({ ...rxForm, dosage: e.target.value })} />
              <Input label="Frequency" value={rxForm.frequency} onChange={(e) => setRxForm({ ...rxForm, frequency: e.target.value })} />
              <Input label="Timing" value={rxForm.timing} onChange={(e) => setRxForm({ ...rxForm, timing: e.target.value })} />
              <Input label="Duration" value={rxForm.duration} onChange={(e) => setRxForm({ ...rxForm, duration: e.target.value })} />
              <Input label="Instructions" value={rxForm.instructions} onChange={(e) => setRxForm({ ...rxForm, instructions: e.target.value })} />
            </div>
            <Button className="mt-3" size="sm" variant="secondary" onClick={addMed}>Add Medicine</Button>
            {rxMeds.length > 0 && (
              <>
                <ul className="mt-4 text-sm">
                  {rxMeds.map((m, i) => (
                    <li key={i}>{m.medicine} — {m.dosage}, {m.frequency}</li>
                  ))}
                </ul>
                <Button className="mt-3" onClick={() => setShowRxPreview(true)}>Preview prescription</Button>
              </>
            )}
          </Card>
        </div>
      )}

      {tab === 'Reports' && (
        <ul className="space-y-3">
          {reps.map((r) => (
            <Card key={r.id}>
              <p className="font-medium">{r.type}</p>
              <p className="text-sm text-slate-500">{formatDate(r.date)} · {r.status}</p>
            </Card>
          ))}
        </ul>
      )}

      {showRxPreview && (
        <Card className="fixed bottom-4 right-4 z-50 max-w-md shadow-2xl">
          <h4 className="font-semibold">Prescription preview</h4>
          <pre className="mt-2 max-h-48 overflow-auto text-xs">{JSON.stringify(rxMeds, null, 2)}</pre>
          <div className="mt-3 flex gap-2">
            <Button size="sm" onClick={() => { setShowRxPreview(false); showToast('Prescription saved', 'success'); }}>Save</Button>
            <Button size="sm" variant="secondary" onClick={() => setShowRxPreview(false)}>Close</Button>
          </div>
        </Card>
      )}
    </div>
  );
}
