const EMERGENCY_PATTERN = /\b(chest pain|heart attack|can't breathe|cannot breathe|difficulty breathing|trouble breathing|shortness of breath|severe bleeding|uncontrolled bleeding|stroke|face drooping|sudden weakness|overdose|poisoning|suicid(?:e|al)|kill myself|unconscious|seizure)\b/i;
const MEDICAL_ADVICE_PATTERN = /\b(diagnos(?:e|is|tic)|what do i have|do i have (?!any\b)[a-z]+|could i have [a-z]+|might i have [a-z]+|what's wrong with me|what is wrong with me|what condition do i have|what disease do i have|interpret my (?:test|lab|report|result)|what does my .{0,30}(?:test|lab|report|result) mean|is my .{0,30}(?:test|lab|report|result) (?:normal|bad|serious)|treatment|cure|prescribe|prescription for|what medicine should i|which medicine should i|should i (?:start|stop|take|skip|increase|decrease)|can i (?:start|stop|take|skip)|change my (?:medicine|medication|dose)|increase my dose|decrease my dose|side effects?)\b/i;

export function isEmergencyMessage(message) {
  return EMERGENCY_PATTERN.test(message);
}

export function isMedicalAdviceRequest(message) {
  return MEDICAL_ADVICE_PATTERN.test(message);
}

export function classifyPatientDataTopics(message) {
  const topics = new Set();
  if (/\b(appointment|visit|booking|schedule|doctor|clinic)\b/i.test(message)) topics.add('appointments');
  if (/\b(medicine|medicines|medication|prescription|dose|doses|reminder|pill|drug)\b/i.test(message)) topics.add('medications');
  if (/\b(report|lab|test result|scan|x-ray|blood test|mri|ct)\b/i.test(message)) topics.add('reports');
  return topics;
}