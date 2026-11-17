declare global {
  interface Window {
    Z500C?: {
      connect?: () => Promise<boolean> | boolean;
      disconnect?: () => Promise<boolean> | boolean;
      getStatus?: () => Promise<Z500CStatus> | Z500CStatus;
      getDeviceInfo?: () => Promise<Z500CStatus> | Z500CStatus;
      printReceipt?: (payload: Record<string, unknown>) => Promise<boolean> | boolean;
      openScanner?: (payload?: Record<string, unknown>) => Promise<string | null> | string | null;
      processPayment?: (payload: Record<string, unknown>) => Promise<Record<string, unknown>> | Record<string, unknown>;
    };
    Android?: Record<string, unknown>;
    android?: Record<string, unknown>;
    webkit?: {
      messageHandlers?: Record<string, {
        postMessage?: (payload: Record<string, unknown>) => void;
      }>;
    };
  }
}

export interface Z500CStatus {
  connected: boolean;
  ready: boolean;
  mode: 'native' | 'mock';
  deviceName?: string;
  serialNumber?: string;
  error?: string;
}

const asBridge = () => {
  if (typeof window === 'undefined') {
    return null;
  }

  const bridgeCandidates = [
    window.Z500C,
    window.Android,
    window.android,
    window.webkit?.messageHandlers?.Z500CBridge,
    window.webkit?.messageHandlers?.posBridge,
    window.webkit?.messageHandlers?.deviceBridge,
  ];

  return bridgeCandidates.find(Boolean) ?? null;
};

export const isZ500CBridgeAvailable = (): boolean => !!asBridge();

export const connectZ500C = async (): Promise<Z500CStatus> => {
  const bridge = asBridge();

  if (bridge && typeof (bridge as { connect?: () => unknown }).connect === 'function') {
    const connected = await (bridge as { connect: () => Promise<boolean> | boolean }).connect();
    return {
      connected: !!connected,
      ready: !!connected,
      mode: 'native',
      deviceName: 'Z500C',
    };
  }

  if (bridge && typeof (bridge as { getStatus?: () => unknown }).getStatus === 'function') {
    const status = await (bridge as { getStatus: () => Promise<Z500CStatus> | Z500CStatus }).getStatus();
    return {
      connected: !!status?.connected,
      ready: !!status?.ready,
      mode: 'native',
      deviceName: status?.deviceName ?? 'Z500C',
      serialNumber: status?.serialNumber,
      error: status?.error,
    };
  }

  return {
    connected: true,
    ready: true,
    mode: 'mock',
    deviceName: 'Z500C Demo Mode',
  };
};

export const getZ500CStatus = async (): Promise<Z500CStatus> => {
  const bridge = asBridge();

  if (bridge && typeof (bridge as { getStatus?: () => unknown }).getStatus === 'function') {
    const status = await (bridge as { getStatus: () => Promise<Z500CStatus> | Z500CStatus }).getStatus();
    return {
      connected: !!status?.connected,
      ready: !!status?.ready,
      mode: 'native',
      deviceName: status?.deviceName ?? 'Z500C',
      serialNumber: status?.serialNumber,
      error: status?.error,
    };
  }

  return {
    connected: true,
    ready: true,
    mode: 'mock',
    deviceName: 'Z500C Demo Mode',
  };
};

export const printZ500CReceipt = async (payload: Record<string, unknown> = {}): Promise<boolean> => {
  const bridge = asBridge();

  if (bridge && typeof (bridge as { printReceipt?: (value: Record<string, unknown>) => unknown }).printReceipt === 'function') {
    const result = await (bridge as { printReceipt: (value: Record<string, unknown>) => Promise<boolean> | boolean }).printReceipt(payload);
    return !!result;
  }

  console.info('Z500C SDK mock receipt print', payload);
  return true;
};

export const scanZ500CCode = async (payload: Record<string, unknown> = {}): Promise<string | null> => {
  const bridge = asBridge();

  if (bridge && typeof (bridge as { openScanner?: (value: Record<string, unknown>) => unknown }).openScanner === 'function') {
    const result = await (bridge as { openScanner: (value: Record<string, unknown>) => Promise<string | null> | string | null }).openScanner(payload);
    return typeof result === 'string' ? result : null;
  }

  console.info('Z500C SDK mock scanner opened', payload);
  return 'Z500C-MOCK-SCAN';
};

export const processZ500CPayment = async (payload: Record<string, unknown>): Promise<Record<string, unknown>> => {
  const bridge = asBridge();

  if (bridge && typeof (bridge as { processPayment?: (value: Record<string, unknown>) => unknown }).processPayment === 'function') {
    return await (bridge as { processPayment: (value: Record<string, unknown>) => Promise<Record<string, unknown>> | Record<string, unknown> }).processPayment(payload);
  }

  return {
    ok: true,
    transactionId: `Z500C-${Date.now()}`,
    status: 'Paid',
    message: 'Mock Z500C payment accepted in demo mode.',
  };
};

export const disconnectZ500C = async (): Promise<boolean> => {
  const bridge = asBridge();

  if (bridge && typeof (bridge as { disconnect?: () => unknown }).disconnect === 'function') {
    return !!(await (bridge as { disconnect: () => Promise<boolean> | boolean }).disconnect());
  }

  return true;
};
