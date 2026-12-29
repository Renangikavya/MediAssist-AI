import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyPatientDataTopics, isEmergencyMessage, isMedicalAdviceRequest } from '../src/services/aiChatPolicy.js';

test('patient context is selected only for topics relevant to the message', () => {
  assert.deepEqual([...classifyPatientDataTopics('When is my next appointment?')], ['appointments']);
  assert.deepEqual([...classifyPatientDataTopics('When are my appointments?')], ['appointments']);
  assert.deepEqual([...classifyPatientDataTopics('What are my upcoming visits?')], ['appointments']);
  assert.deepEqual([...classifyPatientDataTopics('What medicines are on my prescription?')], ['medications']);
  assert.deepEqual([...classifyPatientDataTopics('Show my active prescriptions and reminders')], ['medications']);
  assert.deepEqual([...classifyPatientDataTopics('Do I have any MRI reports?')], ['reports']);
  assert.deepEqual([...classifyPatientDataTopics('Are my blood tests and scans ready?')], ['reports']);
  assert.deepEqual([...classifyPatientDataTopics('Tell me a joke')], []);
});

test('urgent symptom messages are identified and diagnosis/prescribing requests are blocked', () => {
  assert.equal(isEmergencyMessage('I have chest pain and trouble breathing'), true);
  assert.equal(isEmergencyMessage('I have chest pains and can’t breathe'), true);
  assert.equal(isEmergencyMessage('Having seizures right now'), true);
  assert.equal(isEmergencyMessage('When is my next appointment?'), false);
  assert.equal(isMedicalAdviceRequest('Do I have diabetes?'), true);
  assert.equal(isMedicalAdviceRequest('Do I have an infection?'), true);
  assert.equal(isMedicalAdviceRequest('Do I have a fever?'), true);
  assert.equal(isMedicalAdviceRequest('Do I have a prescription for antibiotics?'), true);
  assert.equal(isMedicalAdviceRequest('What’s wrong with me?'), true);
  assert.equal(isMedicalAdviceRequest('Do I have any pending appointment requests?'), false);
  assert.equal(isMedicalAdviceRequest('Do I have an appointment tomorrow?'), false);
  assert.equal(isMedicalAdviceRequest('Do I have a visit next week?'), false);
  assert.equal(isMedicalAdviceRequest('Do I have active prescriptions?'), false);
  assert.equal(isMedicalAdviceRequest('Do I have pending lab reports?'), false);
  assert.equal(isMedicalAdviceRequest('Do I have a follow-up?'), false);
  assert.equal(isMedicalAdviceRequest('Should I increase my dose?'), true);
  assert.equal(isMedicalAdviceRequest('When is my next appointment?'), false);
});