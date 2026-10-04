export const medicineStock = [
  { id: 'med-1', name: 'Medicine A', stock: 25, status: 'available' },
  { id: 'med-2', name: 'Medicine B', stock: 0, status: 'out_of_stock' },
  { id: 'med-3', name: 'Medicine C', stock: 10, status: 'low_stock' },
  { id: 'med-4', name: 'Medicine D', stock: 40, status: 'available' },
  { id: 'med-5', name: 'Medicine E', stock: 18, status: 'available' },
  { id: 'med-6', name: 'Medicine F', stock: 5, status: 'low_stock' },
  { id: 'med-7', name: 'Medicine G', stock: 30, status: 'available' },
  { id: 'med-8', name: 'Medicine H', stock: 12, status: 'available' },
];

export const todaySchedule = [
  { id: 'sch-1', patientId: 'pat-1', time: '08:00', timeLabel: '08:00 AM', medicine: 'Medicine A', instruction: 'After breakfast', status: 'pending', prescriptionId: 'rx-1' },
  { id: 'sch-2', patientId: 'pat-1', time: '14:00', timeLabel: '02:00 PM', medicine: 'Medicine B', instruction: 'After lunch', status: 'pending', prescriptionId: 'rx-1' },
  { id: 'sch-3', patientId: 'pat-1', time: '20:00', timeLabel: '08:00 PM', medicine: 'Medicine C', instruction: 'After dinner', status: 'pending', prescriptionId: 'rx-1' },
  { id: 'sch-4', patientId: 'pat-2', time: '21:00', timeLabel: '09:00 PM', medicine: 'Medicine E', instruction: 'At bedtime', status: 'taken', prescriptionId: 'rx-3' },
];
