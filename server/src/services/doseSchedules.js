import { randomUUID } from 'node:crypto';

function parseFrequency(value) {
  if (typeof value !== 'string') return null;
  const frequency = value.trim().toLowerCase().replace(/\s+/g, ' ');
  const named = { 'once daily': 1, 'once a day': 1, 'twice daily': 2, 'twice a day': 2, 'thrice daily': 3, 'thrice a day': 3 };
  if (named[frequency]) return named[frequency];
  const match = frequency.match(/^(\d{1,2})\s*(?:x|times?)\s*(?:\/\s*day|per day|a day)$/);
  if (!match) return null;
  const count = Number(match[1]);
  return count > 0 && count <= 24 ? count : null;
}

function parseTimes(value) {
  if (typeof value !== 'string') return null;
  const matches = [...value.matchAll(/(\d{1,2}):(\d{2})(?:\s*(AM|PM))?/gi)];
  const times = matches.map(([, hourText, minuteText, meridiem]) => {
    let hour = Number(hourText);
    const minute = Number(minuteText);
    if (minute > 59) return null;
    if (meridiem) {
      if (hour < 1 || hour > 12) return null;
      hour = (hour % 12) + (meridiem.toUpperCase() === 'PM' ? 12 : 0);
    } else if (hour > 23) {
      return null;
    }
    return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
  });
  if (!times.length || times.some((time) => time === null) || new Set(times).size !== times.length) return null;
  return times.sort();
}

function parseDurationDays(value) {
  if (typeof value !== 'string') return null;
  const match = value.trim().match(/^(\d+)\s+days?$/i);
  if (!match) return null;
  const days = Number(match[1]);
  return days > 0 && days <= 3660 ? days : null;
}

function timeLabel(time) {
  const [hour, minute] = time.split(':').map(Number);
  const period = hour < 12 ? 'AM' : 'PM';
  return `${String(hour % 12 || 12).padStart(2, '0')}:${String(minute).padStart(2, '0')} ${period}`;
}

function asUtcDate(value) {
  if (value instanceof Date) {
    return new Date(Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate()));
  }
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const date = new Date(`${value}T00:00:00.000Z`);
    if (!Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value) return date;
  }
  return null;
}

export function buildDoseSchedules({ prescriptionId, patientId, prescriptionDate, medicines }) {
  const startDate = asUtcDate(prescriptionDate);
  if (!startDate || !Array.isArray(medicines)) return [];

  const schedules = [];
  for (const medicine of medicines) {
    const frequency = parseFrequency(medicine.frequency);
    const times = parseTimes(medicine.timing);
    const durationDays = parseDurationDays(medicine.duration);
    if (!frequency || !times || times.length !== frequency || !durationDays) continue;

    for (let day = 0; day < durationDays; day += 1) {
      const scheduleDate = new Date(startDate);
      scheduleDate.setUTCDate(scheduleDate.getUTCDate() + day);
      for (const time of times) {
        schedules.push({
          id: `dose-${randomUUID()}`,
          patientId,
          prescriptionId,
          prescriptionMedicineId: medicine.id,
          medicineStockId: medicine.medicineStockId,
          time,
          timeLabel: timeLabel(time),
          instruction: medicine.instructions?.trim() || medicine.timing,
          status: 'PENDING',
          scheduleDate,
        });
      }
    }
  }
  return schedules;
}