import type { SplitPaymentAllocation } from '@/types/order';

interface PendingSplitPayment {
  fingerprint: string;
  idempotencyKey: string;
}

const pendingSplitPaymentStorageKey = (orderId: string | number) =>
  `pendingPosSplitPayment:${encodeURIComponent(String(orderId))}`;

export const normalizeSplitPaymentOrderId = (orderId: string | number): number => {
  const parsedOrderId = typeof orderId === 'number' ? orderId : Number(orderId);
  if (!Number.isSafeInteger(parsedOrderId) || parsedOrderId <= 0) {
    throw new Error('The order ID must be a positive integer to record a split payment.');
  }
  return parsedOrderId;
};

const createIdempotencyKey = (): string => {
  const uniqueId = typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  return `pos-split-${uniqueId}`;
};

const fingerprintRequest = async (
  orderId: string | number,
  total: number,
  paymentOptionId: number | undefined,
  payments: SplitPaymentAllocation[],
): Promise<string> => {
  const request = JSON.stringify({ orderId: String(orderId), total, paymentOptionId, payments });
  if (!globalThis.crypto?.subtle) {
    throw new Error('Secure storage fingerprinting is unavailable. Please use a secure browser connection.');
  }

  const digest = await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(request));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
};

export const getOrCreatePendingSplitPaymentKey = async (
  orderId: string | number,
  total: number,
  paymentOptionId: number | undefined,
  payments: SplitPaymentAllocation[],
): Promise<string> => {
  const numericOrderId = normalizeSplitPaymentOrderId(orderId);
  const storageKey = pendingSplitPaymentStorageKey(numericOrderId);
  const fingerprint = await fingerprintRequest(numericOrderId, total, paymentOptionId, payments);
  const stored = localStorage.getItem(storageKey);

  if (stored) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(stored);
    } catch {
      throw new Error('The saved split-payment retry data is invalid. Refresh the order before trying again.');
    }
    if (!parsed || typeof parsed !== 'object') {
      throw new Error('The saved split-payment retry data is invalid. Refresh the order before trying again.');
    }
    const pending = parsed as Partial<PendingSplitPayment>;

    if (
      typeof pending.fingerprint !== 'string' ||
      typeof pending.idempotencyKey !== 'string' ||
      !pending.idempotencyKey
    ) {
      throw new Error('The saved split-payment retry data is invalid. Refresh the order before trying again.');
    }
    if (pending.fingerprint === fingerprint) return pending.idempotencyKey;
  }

  const idempotencyKey = createIdempotencyKey();
  localStorage.setItem(storageKey, JSON.stringify({ fingerprint, idempotencyKey }));
  return idempotencyKey;
};

export const clearPendingSplitPayment = (orderId: string | number, idempotencyKey: string): void => {
  const storageKey = pendingSplitPaymentStorageKey(orderId);
  const stored = localStorage.getItem(storageKey);
  if (!stored) return;

  try {
    const pending = JSON.parse(stored) as Partial<PendingSplitPayment>;
    if (pending.idempotencyKey === idempotencyKey) localStorage.removeItem(storageKey);
  } catch {
    throw new Error('The saved split-payment retry data is invalid and could not be cleared.');
  }
};

export const isSplitPaymentConfirmed = (
  response: unknown,
  idempotencyKey: string,
  payments: SplitPaymentAllocation[],
): boolean => {
  if (!response || typeof response !== 'object') return false;
  const root = response as Record<string, unknown>;
  const order = root.data && typeof root.data === 'object'
    ? root.data as Record<string, unknown>
    : root;

  if (
    order.payment_status !== 'Success' ||
    order.split_payment_key !== idempotencyKey ||
    !Array.isArray(order.split_payments) ||
    order.split_payments.length !== payments.length
  ) {
    return false;
  }

  return order.split_payments.every((allocation, index) => {
    if (!allocation || typeof allocation !== 'object') return false;
    const saved = allocation as Record<string, unknown>;
    const expected = payments[index];
    return saved.payer === expected.payer &&
      saved.amount === expected.amount &&
      saved.payment_method === 'Cash';
  });
};
