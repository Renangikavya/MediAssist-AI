import { Download, Eye, RefreshCw } from 'lucide-react';
import Card from './ui/Card';
import Button from './ui/Button';
import StatusBadge from './ui/StatusBadge';
import { formatDate } from '../utils/formatDate';

export default function PrescriptionCard({ prescription, doctorName, onView, onDownload, onRefill }) {
  const hasEligibleRefill = prescription.medicines.some((m) => m.refillEligible && m.hospitalIssued);
  const hasActiveRefill = prescription.medicines.some((medicine) => ['requested', 'approved'].includes(medicine.refillStatus));

  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-xs text-slate-400">{prescription.prescriptionId}</p>
          <h3 className="font-semibold text-slate-900">Dr. {doctorName?.replace('Dr. ', '') || doctorName}</h3>
          <p className="text-sm text-slate-500">{formatDate(prescription.date)}</p>
        </div>
        <StatusBadge status={prescription.status === 'active' ? 'success' : 'neutral'} label={prescription.status} />
      </div>
      <ul className="mt-4 space-y-3">
        {prescription.medicines.map((med) => (
          <li key={med.name} className="rounded-xl bg-slate-50 p-3 text-sm">
            <p className="font-medium text-slate-800">{med.name}</p>
            <p className="text-slate-600">
              {med.dosage} · {med.frequency} · {med.timing}
            </p>
            <p className="text-slate-500">Duration: {med.duration}</p>
            {med.refillEligible && med.hospitalIssued && (
              <p className="mt-1 text-xs text-emerald-700">Eligible for hospital prescription refill</p>
            )}
          </li>
        ))}
      </ul>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button variant="secondary" size="sm" onClick={onView}>
          <Eye className="h-4 w-4" /> View Prescription
        </Button>
        <Button variant="ghost" size="sm" onClick={onDownload}>
          <Download className="h-4 w-4" /> Download
        </Button>
        <Button size="sm" disabled={!hasEligibleRefill || hasActiveRefill} onClick={onRefill} title={!hasEligibleRefill ? 'Refill only for eligible hospital prescriptions' : ''}>
          <RefreshCw className="h-4 w-4" /> {hasActiveRefill ? 'Refill Requested' : 'Request Refill'}
        </Button>
      </div>
      {!hasEligibleRefill && (
        <p className="mt-2 text-xs text-slate-500">Refill is available only for medicines on valid hospital prescriptions marked eligible.</p>
      )}
    </Card>
  );
}
