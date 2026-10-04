export const aiQuickActions = [
  'My next appointment',
  'Has my appointment been confirmed?',
  'Do I have any pending appointment requests?',
  'My medicines',
  'My prescription',
  'My reports',
  'Can you show my upcoming appointments?',
];

export const aiMockResponses = {
  'when is my next appointment': 'Your next appointment is with Dr. Priya Sharma (Cardiology) on 15 September 2026 at 10:30 AM. Appointment ID: APT-2026-00125.',
  'my next appointment': 'Your next appointment is with Dr. Priya Sharma on 15 September at 10:30 AM.',
  'my medicines': 'Today\'s schedule: Medicine A at 8:00 AM (after breakfast), Medicine B at 2:00 PM (after lunch), and Medicine C at 8:00 PM (after dinner). Reminders are based on your doctor\'s prescription.',
  'my prescription': 'Your active prescription from Dr. Priya Sharma (10 Sep 2026) includes Medicine A, Medicine B, and Medicine C. View the Prescriptions page for full dosage details.',
  'my reports': 'You have 2 reports available (Blood Test, X-Ray) and 1 report processing (MRI). I can help you navigate to them — I cannot interpret results as a diagnosis.',
  'my medical history': 'Recent visits: Cardiology on 10 Sep 2026 with Dr. Priya Sharma, and General Medicine on 20 Aug 2026 with Dr. Arun Kumar.',
  'medicine reminders': 'Reminders follow your prescribed schedule only. Mark doses as taken on the Medicines page. I cannot change or prescribe medicines.',
  default: 'Thank you for your question. Based on your MediAssist records, I can help with appointments, prescriptions, reports, and general hospital information. For medical decisions, please consult your doctor. How can I assist you?',
};

export const reportAiExplanation = 'This summary is for general understanding only. Lab values should be reviewed with your treating physician. MediAssist AI does not provide a medical diagnosis.';
