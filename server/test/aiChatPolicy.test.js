import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyPatientDataTopics, isEmergencyMessage, isMedicalAdviceRequest } from '../src/services/aiChatPolicy.js';

test('patient context is selected only for topics relevant to the message', () => {
  assert.deepEqual([...classifyPatientDataTopics('When is my next appointment?')], ['appointments']);
  assert.deepEqual([...classifyPatientDataTopics('What medicines are on my prescription?')], ['medications']);
  assert.deepEqual([...classifyPatientDataTopics('Do I have any MRI reports?')], ['reports']);
  assert.deepEqual([...classifyPatientDataTopics('Tell me a joke')], []);
});

test('urgent symptom messages are identified and diagnosis/prescribing requests are blocked', () => {
  assert.equal(isEmergencyMessage('I have chest pain and trouble breathing'), true);
  assert.equal(isEmergencyMessage('When is my next appointment?'), false);
  assert.equal(isMedicalAdviceRequest('Do I have diabetes?'), true);
  assert.equal(isMedicalAdviceRequest('Do I have any pending appointment requests?'), false);
  assert.equal(isMedicalAdviceRequest('Should I increase my dose?'), true);
  assert.equal(isMedicalAdviceRequest('When is my next appointment?'), false);
});