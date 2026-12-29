const EMERGENCY_PATTERN = /\b(chest pains?|heart attack|can['’]t breathe|cannot breathe|difficulty breathing|trouble breathing|shortness of breath|severe bleeding|uncontrolled bleeding|stroke|face drooping|sudden weakness|overdose|poisoning|suicid(?:e|al)|kill myself|unconscious|seizures?)\b/i;
const RECORD_EXISTENCE_AHEAD = '(?:any\\b|(?:(?:a|an|my|some)\\s+)?(?:(?:upcoming|scheduled|pending|active|new|existing|next|follow[- ]?up)\\s+)?(?:appointments?|visits?|bookings?|schedules?|prescriptions?|medications?|medicines?|doses?|reminders?|reports?|labs?|lab reports?|test results?|blood tests?|scans?|x-rays?|mris?|cts?|follow[- ]?ups?)\\b)';
const MEDICAL_ADVICE_PATTERN = new RegExp(
  `\\b(diagnos(?:e|is|tic)|what do i have|do i have (?!${RECORD_EXISTENCE_AHEAD})[a-z]+|could i have [a-z]+|might i have [a-z]+|what['’]s wrong with me|what is wrong with me|what condition do i have|what disease do i have|interpret my (?:test|lab|report|result)|what does my .{0,30}(?:test|lab|report|result) mean|is my .{0,30}(?:test|lab|report|result) (?:normal|bad|serious)|treatment|cure|prescribe|prescription for|what medicine should i|which medicine should i|should i (?:start|stop|take|skip|increase|decrease)|can i (?:start|stop|take|skip)|change my (?:medicine|medication|dose)|increase my dose|decrease my dose|side effects?)\\b`,
  'i',
);

export function isEmergencyMessage(message) {
  return EMERGENCY_PATTERN.test(message);
}

export function isMedicalAdviceRequest(message) {
  return MEDICAL_ADVICE_PATTERN.test(message);
}

export function classifyPatientDataTopics(message) {
  const topics = new Set();
  if (/\b(appointments?|visits?|bookings?|schedules?|doctors?|clinics?)\b/i.test(message)) topics.add('appointments');
  if (/\b(medicines?|medications?|prescriptions?|doses?|reminders?|pills?|drugs?)\b/i.test(message)) topics.add('medications');
  if (/\b(reports?|labs?|test results?|scans?|x-rays?|blood tests?|mris?|cts?)\b/i.test(message)) topics.add('reports');
  return topics;
}