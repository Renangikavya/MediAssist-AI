export const prescriptions = [
  {
    id: 'rx-1',
    prescriptionId: 'RX-2026-0042',
    patientId: 'pat-1',
    doctorId: 'doc-1',
    date: '2026-09-10',
    status: 'active',
    medicines: [
      { name: 'Medicine A', dosage: '500 mg', frequency: '2 times/day', timing: 'After breakfast and dinner', duration: '5 days', refillEligible: true, hospitalIssued: true },
      { name: 'Medicine B', dosage: '10 mg', frequency: '1 time/day', timing: 'After dinner', duration: '10 days', refillEligible: true, hospitalIssued: true },
      { name: 'Medicine C', dosage: '250 mg', frequency: '1 time/day', timing: 'After dinner', duration: '7 days', refillEligible: false, hospitalIssued: true },
    ],
  },
  {
    id: 'rx-2',
    prescriptionId: 'RX-2026-0031',
    patientId: 'pat-1',
    doctorId: 'doc-2',
    date: '2026-08-20',
    status: 'completed',
    medicines: [
      { name: 'Medicine D', dosage: '650 mg', frequency: 'As needed', timing: 'After meals', duration: '3 days', refillEligible: false, hospitalIssued: true },
    ],
  },
  {
    id: 'rx-3',
    prescriptionId: 'RX-2026-0055',
    patientId: 'pat-2',
    doctorId: 'doc-3',
    date: '2026-09-05',
    status: 'active',
    medicines: [
      { name: 'Medicine E', dosage: '5 mg', frequency: '1 time/day', timing: 'At bedtime', duration: '14 days', refillEligible: true, hospitalIssued: true },
    ],
  },
  {
    id: 'rx-4',
    prescriptionId: 'RX-2026-0048',
    patientId: 'pat-3',
    doctorId: 'doc-4',
    date: '2026-08-28',
    status: 'active',
    medicines: [
      { name: 'Medicine F', dosage: '400 mg', frequency: '2 times/day', timing: 'After meals', duration: '7 days', refillEligible: true, hospitalIssued: true },
    ],
  },
  {
    id: 'rx-5',
    prescriptionId: 'RX-2026-0038',
    patientId: 'pat-4',
    doctorId: 'doc-5',
    date: '2026-08-15',
    status: 'completed',
    medicines: [
      { name: 'Medicine G', dosage: '100 mg', frequency: '1 time/day', timing: 'Morning', duration: '5 days', refillEligible: false, hospitalIssued: true },
    ],
  },
];
