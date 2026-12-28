import { APPOINTMENT_TYPE, appointmentTypeLabel } from '../utils/appointmentUtils';

export default function AppointmentTypeSelector({ value, onChange }) {
  const options = [
    {
      type: APPOINTMENT_TYPE.NORMAL,
      title: appointmentTypeLabel(APPOINTMENT_TYPE.NORMAL),
      description: 'Instant confirmation when the slot is available.',
    },
    {
      type: APPOINTMENT_TYPE.SPECIAL,
      title: 'Special Appointment / Request',
      description: 'Requires approval from your doctor or hospital admin.',
    },
  ];

  return (
    <div className="space-y-3">
      {options.map((opt) => (
        <label
          key={opt.type}
          className={`flex cursor-pointer gap-3 rounded-xl border p-4 ${
            value === opt.type ? 'border-primary-500 bg-primary-50 ring-1 ring-primary-200' : 'border-slate-200'
          }`}
        >
          <input
            type="radio"
            name="appointmentType"
            checked={value === opt.type}
            onChange={() => onChange(opt.type)}
            className="mt-1"
          />
          <div>
            <p className="font-medium text-slate-900">{opt.title}</p>
            <p className="text-sm text-slate-600">{opt.description}</p>
          </div>
        </label>
      ))}
    </div>
  );
}
