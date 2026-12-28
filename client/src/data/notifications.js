export const notifications = [
  { id: 'n-1', userId: 'pat-1', role: 'patient', title: 'Appointment reminder', message: 'You have an upcoming appointment with Dr. Priya Sharma. Check Appointments for the latest date and time.', type: 'appointment', read: false, date: '2026-09-17T08:00:00' },
  { id: 'n-2', userId: 'pat-1', role: 'patient', title: 'Medicine reminder', message: 'Time to take Medicine A — after breakfast.', type: 'medicine', read: false, date: '2026-09-18T08:00:00' },
  { id: 'n-3', userId: 'pat-1', role: 'patient', title: 'Report available', message: 'Your Blood Test report is now available to view.', type: 'report', read: true, date: '2026-09-12T14:30:00' },
  { id: 'n-4', userId: 'pat-1', role: 'patient', title: 'Prescription updated', message: 'Dr. Priya Sharma updated your active prescription.', type: 'prescription', read: false, date: '2026-09-10T11:00:00' },
  { id: 'n-5', userId: 'pat-1', role: 'patient', title: 'Medicine refill approved', message: 'Your refill request for Medicine A has been approved.', type: 'refill', read: true, date: '2026-09-11T09:15:00' },
  { id: 'n-6', userId: 'pat-1', role: 'patient', title: 'Report delivery update', message: 'Your X-Ray report delivery is out for delivery.', type: 'delivery', read: false, date: '2026-09-13T16:00:00' },
  { id: 'n-7', userId: 'pat-1', role: 'patient', title: 'Follow-up reminder', message: 'Schedule a follow-up visit after your cardiology consultation.', type: 'followup', read: false, date: '2026-09-14T10:00:00' },
  { id: 'n-8', userId: 'pat-2', role: 'patient', title: 'Appointment reminder', message: 'You have an upcoming Neurology appointment. Check Appointments for the latest date and time.', type: 'appointment', read: false, date: '2026-09-17T09:00:00' },
  { id: 'n-9', userId: 'admin', role: 'admin', title: 'Report review reminder', message: 'Review reports with pending statuses in the Reports module.', type: 'admin', read: false, date: '2026-09-18T07:30:00' },
  { id: 'n-10', userId: 'doc-1', role: 'doctor', title: 'Appointment schedule', message: 'Review your current appointment schedule in the Appointments module.', type: 'doctor', read: false, date: '2026-09-18T07:00:00' },
];
