import test from 'node:test';
import assert from 'node:assert/strict';
import { env } from '../src/config/env.js';
import { requirePatientOwnership } from '../src/middleware/auth.js';
import { prisma } from '../src/lib/prisma.js';
import { createPatientChatReply } from '../src/services/aiChatService.js';

test('appointment context sent to the provider is scoped to the authenticated patient', async (t) => {
  const originalApiKey = env.openaiApiKey;
  const originalBaseUrl = env.openaiBaseUrl;
  const originalFetch = globalThis.fetch;
  const originalFindMany = prisma.appointment.findMany;
  let capturedRequest;

  t.after(() => {
    env.openaiApiKey = originalApiKey;
    env.openaiBaseUrl = originalBaseUrl;
    globalThis.fetch = originalFetch;
    prisma.appointment.findMany = originalFindMany;
  });

  env.openaiApiKey = 'test-key-not-a-real-credential';
  env.openaiBaseUrl = 'https://provider.test/v1';
  prisma.appointment.findMany = async (query) => {
    assert.equal(query.where.patientId, 'patient-a');
    return [{
      date: new Date('2027-01-03T00:00:00.000Z'),
      timeLabel: '9:30 AM',
      status: 'CONFIRMED',
      doctor: { user: { name: 'Dr. Scoped Provider' } },
      department: { name: 'Cardiology' },
    }];
  };
  globalThis.fetch = async (url, options) => {
    capturedRequest = { url, options };
    return {
      ok: true,
      status: 200,
      json: async () => ({ choices: [{ message: { content: 'Your appointment is confirmed for 9:30 AM.' } }] }),
    };
  };

  const reply = await createPatientChatReply({ patientId: 'patient-a', message: 'When is my next appointment?' });
  assert.equal(reply, 'Your appointment is confirmed for 9:30 AM.');
  assert.equal(capturedRequest.url, 'https://provider.test/v1/chat/completions');
  const request = JSON.parse(capturedRequest.options.body);
  const systemPrompt = request.messages.find((message) => message.role === 'system').content;
  assert.match(systemPrompt, /Dr\. Scoped Provider/);
  assert.match(systemPrompt, /2027-01-03/);
  assert.doesNotMatch(systemPrompt, /another patient|patient-b|other patient/);
});

test('emergency and diagnosis prompts are safely answered without contacting the provider', async (t) => {
  const originalApiKey = env.openaiApiKey;
  const originalFetch = globalThis.fetch;
  let providerCalls = 0;

  t.after(() => {
    env.openaiApiKey = originalApiKey;
    globalThis.fetch = originalFetch;
  });

  env.openaiApiKey = undefined;
  globalThis.fetch = async () => {
    providerCalls += 1;
    throw new Error('Provider must not be called for safety-policy replies');
  };

  const emergencyReply = await createPatientChatReply({
    patientId: 'patient-a',
    message: 'I have chest pain and trouble breathing',
  });
  assert.match(emergencyReply, /emergency/i);
  assert.match(emergencyReply, /local emergency number/i);

  const diagnosisReply = await createPatientChatReply({
    patientId: 'patient-a',
    message: 'Can you diagnose what condition I have?',
  });
  assert.match(diagnosisReply, /can’t diagnose/i);
  assert.match(diagnosisReply, /treating clinician/i);
  assert.equal(providerCalls, 0);
});

test('an appointment question fails closed when AI configuration is missing', async (t) => {
  const originalApiKey = env.openaiApiKey;
  t.after(() => { env.openaiApiKey = originalApiKey; });
  env.openaiApiKey = undefined;

  await assert.rejects(
    createPatientChatReply({ patientId: 'patient-a', message: 'When is my next appointment?' }),
    (error) => error.status === 503 && /not configured/i.test(error.message),
  );
});

test('a patient cannot pass another patient ID through the patient-ownership guard', async () => {
  let responseStatus;
  let responseBody;
  let nextCalled = false;
  const response = {
    status(status) {
      responseStatus = status;
      return this;
    },
    json(body) {
      responseBody = body;
      return this;
    },
  };

  await requirePatientOwnership()({
    auth: { role: 'PATIENT', patient: { id: 'patient-a' } },
    params: { patientId: 'patient-b' },
  }, response, () => { nextCalled = true; });

  assert.equal(responseStatus, 404);
  assert.deepEqual(responseBody, { error: { message: 'Patient not found' } });
  assert.equal(nextCalled, false);
});
