const reportTransitions = {
  PROCESSING: ['UPLOADED'],
  UPLOADED: ['VERIFIED'],
  VERIFIED: ['AVAILABLE'],
  AVAILABLE: [],
};

const refillTransitions = {
  REQUESTED: ['APPROVED', 'REJECTED'],
  APPROVED: [],
  REJECTED: [],
  FULFILLED: [],
};

const deliveryTransitions = {
  MEDICINE: {
    REQUESTED: 'APPROVED',
    APPROVED: 'PREPARING',
    PREPARING: 'OUT_FOR_DELIVERY',
    OUT_FOR_DELIVERY: 'DELIVERED',
    DELIVERED: null,
  },
  REPORT: {
    REQUESTED: 'VERIFIED',
    VERIFIED: 'DISPATCHED',
    DISPATCHED: 'OUT_FOR_DELIVERY',
    OUT_FOR_DELIVERY: 'DELIVERED',
    DELIVERED: null,
  },
};

export function nextReportStatus(current, requested) {
  if (!reportTransitions[current]?.includes(requested)) {
    throw new Error(`Invalid report status transition: ${current} → ${requested}`);
  }
  return requested;
}

export function nextRefillStatus(current, requested) {
  if (!refillTransitions[current]?.includes(requested)) {
    throw new Error(`Invalid refill status transition: ${current} → ${requested}`);
  }
  return requested;
}

export function nextDeliveryStatus(type, current) {
  const next = deliveryTransitions[type]?.[current];
  if (!next) throw new Error(`Invalid ${type.toLowerCase()} delivery status transition from ${current}`);
  return next;
}

export function nextDoseStatus(current, requested) {
  if (current !== 'PENDING' || !['TAKEN', 'SKIPPED'].includes(requested)) {
    throw new Error(`Invalid dose status transition: ${current} → ${requested}`);
  }
  return requested;
}

export function nextPrescriptionStatus(current, requested) {
  if (current !== 'ACTIVE' || requested !== 'COMPLETED') {
    throw new Error(`Invalid prescription status transition: ${current} → ${requested}`);
  }
  return requested;
}
