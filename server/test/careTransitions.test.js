import test from 'node:test';
import assert from 'node:assert/strict';
import {
  nextDeliveryStatus,
  nextDoseStatus,
  nextPrescriptionStatus,
  nextRefillStatus,
  nextReportStatus,
} from '../src/services/careTransitions.js';

test('dose status may only move from pending to taken or skipped', () => {
  assert.equal(nextDoseStatus('PENDING', 'TAKEN'), 'TAKEN');
  assert.equal(nextDoseStatus('PENDING', 'SKIPPED'), 'SKIPPED');
  assert.throws(() => nextDoseStatus('TAKEN', 'SKIPPED'));
  assert.throws(() => nextDoseStatus('SKIPPED', 'TAKEN'));
});

test('prescriptions can only transition from active to completed', () => {
  assert.equal(nextPrescriptionStatus('ACTIVE', 'COMPLETED'), 'COMPLETED');
  assert.throws(() => nextPrescriptionStatus('COMPLETED', 'ACTIVE'));
});

test('reports require upload, verification, then availability', () => {
  assert.equal(nextReportStatus('PROCESSING', 'UPLOADED'), 'UPLOADED');
  assert.equal(nextReportStatus('UPLOADED', 'VERIFIED'), 'VERIFIED');
  assert.equal(nextReportStatus('VERIFIED', 'AVAILABLE'), 'AVAILABLE');
  assert.throws(() => nextReportStatus('PROCESSING', 'AVAILABLE'));
  assert.throws(() => nextReportStatus('AVAILABLE', 'UPLOADED'));
});

test('refill requests may be approved or rejected only while requested', () => {
  assert.equal(nextRefillStatus('REQUESTED', 'APPROVED'), 'APPROVED');
  assert.equal(nextRefillStatus('REQUESTED', 'REJECTED'), 'REJECTED');
  assert.throws(() => nextRefillStatus('APPROVED', 'REJECTED'));
  assert.throws(() => nextRefillStatus('FULFILLED', 'APPROVED'));
});

test('medicine and report deliveries follow separate sequential transitions', () => {
  assert.equal(nextDeliveryStatus('MEDICINE', 'REQUESTED'), 'APPROVED');
  assert.equal(nextDeliveryStatus('MEDICINE', 'APPROVED'), 'PREPARING');
  assert.equal(nextDeliveryStatus('REPORT', 'REQUESTED'), 'VERIFIED');
  assert.equal(nextDeliveryStatus('REPORT', 'VERIFIED'), 'DISPATCHED');
  assert.throws(() => nextDeliveryStatus('REPORT', 'APPROVED'));
  assert.throws(() => nextDeliveryStatus('MEDICINE', 'VERIFIED'));
});
