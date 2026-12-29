import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '../../services/api';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Modal from '../../components/ui/Modal';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import {
  careErrorMessage,
  createDiagnosticReport,
  createFollowUp,
  createMedicalRecord,
  createPrescription,
} from '../../services/careService';
import { useToast } from '../../context/ToastContext';
import { formatDate } from '../../utils/formatDate';
import { dateKeyInKolkata } from '../../utils/date';

const tabs = ['Overview', 'Medical History', 'Prescriptions', 'Reports'];

function formatPrescriptionPreview(medicines) {
  return medicines.map((medicine, index) => [
    `${index + 1}. ${medicine.medicine}`,
    `   Dose: ${medicine.dosage || 'Not specified'}`,
    `   Frequency: ${medicine.frequency || 'Not specified'}`,
    `   Timing: ${medicine.timing || 'Not specified'}`,
    `   Duration: ${medicine.duration || 'Not specified'}`,
    ...(medicine.instructions ? [`   Instructions: ${medicine.instructions}`] : []),
  ].join('\n')).join('\n\n');
}

export default function PatientDetail() {
  const { patientId } = useParams();
  const { showToast } = useToast();
  const [patient, setPatient] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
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
  const [consultationOpen, setConsultationOpen] = useState(false);
  const [consultationNotes, setConsultationNotes] = useState('');
  const [diagnosticOpen, setDiagnosticOpen] = useState(false);
  const [diagnosticType, setDiagnosticType] = useState('Diagnostic Test');
  const [diagnosticSummary, setDiagnosticSummary] = useState('');
  const [followUpOpen, setFollowUpOpen] = useState(false);
  const [followUpDate, setFollowUpDate] = useState('');

  const reloadPatient = async () => {
    const { data } = await api.get(`/patients/${encodeURIComponent(patientId)}`);
    setPatient(data.patient);
  };

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api.get(`/patients/${encodeURIComponent(patientId)}`)
      .then(({ data }) => {
        if (active) setPatient(data.patient);
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.error?.message || 'Unable to load this patient record.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [patientId]);

  if (loading) return <LoadingSpinner message="Loading patient record..." />;
  if (error || !patient) {
    return (
      <Card>
        <p role="alert" className="text-sm text-red-700">{error || 'Patient not found.'}</p>
        <Link to="/doctor/patients" className="mt-4 inline-block text-sm font-medium text-primary-700 hover:underline">
          Back to your patients
        </Link>
      </Card>
    );
  }

  const records = patient.medicalRecords ?? [];
  const rx = patient.prescriptions ?? [];
  const reps = patient.reports ?? [];

  const addMed = () => {
    if (!rxForm.medicine) return;
    setRxMeds([...rxMeds, { ...rxForm }]);
    setRxForm({ medicine: '', dosage: '', frequency: '', timing: '', duration: '', instructions: '' });
  };

  const saveConsultation = async () => {
    try {
      await createMedicalRecord(patientId, { items: ['Consultation'], notes: consultationNotes.trim() });
      await reloadPatient();
      setConsultationOpen(false);
      setConsultationNotes('');
      showToast('Consultation note saved', 'success');
    } catch (requestError) {
      showToast(careErrorMessage(requestError, 'Unable to save consultation note'), 'error');
    }
  };

  const saveDiagnosticRequest = async () => {
    try {
      await createDiagnosticReport(patientId, {
        type: diagnosticType.trim(),
        summary: diagnosticSummary.trim() || `${diagnosticType.trim()} requested by the attending doctor.`,
      });
      await reloadPatient();
      setDiagnosticOpen(false);
      setDiagnosticSummary('');
      showToast('Diagnostic test requested', 'success');
    } catch (requestError) {
      showToast(careErrorMessage(requestError, 'Unable to request diagnostic test'), 'error');
    }
  };

  const saveFollowUp = async () => {
    try {
      await createFollowUp(patientId, { date: followUpDate });
      await reloadPatient();
      setFollowUpOpen(false);
      setFollowUpDate('');
      showToast('Follow-up date saved', 'success');
    } catch (requestError) {
      showToast(careErrorMessage(requestError, 'Unable to save follow-up date'), 'error');
    }
  };

  const savePrescription = async () => {
    try {
      await createPrescription(patientId, {
        medicines: rxMeds.map((medicine) => ({
          name: medicine.medicine,
          dosage: medicine.dosage,
          frequency: medicine.frequency,
          timing: medicine.timing,
          duration: medicine.duration,
          instructions: medicine.instructions,
          refillEligible: false,
          hospitalIssued: true,
        })),
      });
      await reloadPatient();
      setShowRxPreview(false);
      setRxMeds([]);
      showToast('Prescription saved', 'success');
    } catch (requestError) {
      showToast(careErrorMessage(requestError, 'Unable to save prescription'), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">{patient.user.name}</h2>
        <p className="text-sm text-slate-500">{patient.patientNumber}</p>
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
              <Button size="sm" onClick={() => setConsultationOpen(true)}>Add consultation</Button>
              <Button size="sm" variant="secondary" onClick={() => setTab('Prescriptions')}>Create prescription</Button>
              <Button size="sm" variant="secondary" onClick={() => setDiagnosticOpen(true)}>Request diagnostic test</Button>
              <Button size="sm" variant="ghost" onClick={() => setFollowUpOpen(true)}>Set follow-up date</Button>
            </div>
          </Card>
          <Card>
            <p className="text-sm text-slate-600">Phone: {patient.phone}</p>
            <p className="text-sm text-slate-600">Email: {patient.user.email}</p>
          </Card>
        </div>
      )}

      {tab === 'Medical History' && (
        <ul className="space-y-3">
          {records.map((r) => (
            <Card key={r.id}>
              <p className="font-medium">{formatDate(r.date)} — {r.department}</p>
              <p className="text-sm text-slate-600">{r.doctorName}</p>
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
          <pre className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap text-xs">{formatPrescriptionPreview(rxMeds)}</pre>
          <div className="mt-3 flex gap-2">
            <Button size="sm" onClick={savePrescription}>Save</Button>
            <Button size="sm" variant="secondary" onClick={() => setShowRxPreview(false)}>Close</Button>
          </div>
        </Card>
      )}

      <Modal open={consultationOpen} onClose={() => setConsultationOpen(false)} title="Add consultation note">
        <label className="block text-sm font-medium text-slate-700" htmlFor="consultation-notes">Clinical notes</label>
        <textarea id="consultation-notes" value={consultationNotes} onChange={(event) => setConsultationNotes(event.target.value)} rows={5} className="mt-2 w-full rounded-lg border border-slate-200 p-3 text-sm focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-100" />
        <Button className="mt-4" disabled={!consultationNotes.trim()} onClick={saveConsultation}>Save note</Button>
      </Modal>

      <Modal open={diagnosticOpen} onClose={() => setDiagnosticOpen(false)} title="Request diagnostic test">
        <div className="space-y-4">
          <Input label="Test type" value={diagnosticType} onChange={(event) => setDiagnosticType(event.target.value)} required />
          <Input label="Notes (optional)" value={diagnosticSummary} onChange={(event) => setDiagnosticSummary(event.target.value)} />
          <Button disabled={!diagnosticType.trim()} onClick={saveDiagnosticRequest}>Create report request</Button>
        </div>
      </Modal>

      <Modal open={followUpOpen} onClose={() => setFollowUpOpen(false)} title="Set follow-up date">
        <Input label="Follow-up date" type="date" min={dateKeyInKolkata()} value={followUpDate} onChange={(event) => setFollowUpDate(event.target.value)} required />
        <Button className="mt-4" disabled={!followUpDate} onClick={saveFollowUp}>Save follow-up</Button>
      </Modal>
    </div>
  );
}
