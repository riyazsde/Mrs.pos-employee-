import React, { useEffect, useState } from 'react';
import {
  connectZ500C,
  disconnectZ500C,
  getZ500CStatus,
  printZ500CReceipt,
  processZ500CPayment,
  scanZ500CCode,
  type Z500CStatus,
} from '@/services/z500cSdk';
import { useTranslation } from 'react-i18next';

const Payments: React.FC = () => {
  const { t } = useTranslation();
  const [status, setStatus] = useState<Z500CStatus>({
    connected: false,
    ready: false,
    mode: 'mock',
  });
  const [loading, setLoading] = useState(false);
  const [transactionId, setTransactionId] = useState<string>('');
  const [scanCode, setScanCode] = useState<string>('');
  const [message, setMessage] = useState(t("Waiting for device connection."));

  const syncStatus = async () => {
    const nextStatus = await getZ500CStatus();
    setStatus(nextStatus);
  };

  useEffect(() => {
    void syncStatus();
  }, []);

  const handleConnect = async () => {
    setLoading(true);
    try {
      const nextStatus = await connectZ500C();
      setStatus(nextStatus);
      setMessage(nextStatus.connected ? t("Z500C device ready.") : t("Device could not be reached."));
    } finally {
      setLoading(false);
    }
  };

  const handleDisconnect = async () => {
    setLoading(true);
    try {
      const disconnected = await disconnectZ500C();
      if (disconnected) {
        setStatus({ connected: false, ready: false, mode: 'mock' });
        setMessage(t("Z500C connection closed."));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleScan = async () => {
    setLoading(true);
    try {
      const scannedValue = await scanZ500CCode({ mode: 'continuous' });
      setScanCode(scannedValue ?? 'No scan result');
      setMessage(t("Scanner completed successfully."));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : t("Scanner failed."));
    } finally {
      setLoading(false);
    }
  };

  const handlePayment = async () => {
    setLoading(true);
    try {
      const result = await processZ500CPayment({
        amount: 25000,
        currency: 'XOF',
        orderId: 'ORDER-1001',
      });
      const id = typeof result.transactionId === 'string' ? result.transactionId : 'N/A';
      setTransactionId(id);
      setMessage(typeof result.message === 'string' ? result.message : t("Payment completed."));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : t("Payment failed."));
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = async () => {
    setLoading(true);
    try {
      const success = await printZ500CReceipt({
        orderId: 'ORDER-1001',
        amount: 25000,
        currency: 'XOF',
        lines: [t('Payment received'), t('Thank you!')],
      });
      setMessage(success ? t("Receipt printed successfully.") : t("Print request failed."));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : t("Receipt printing failed."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-8">
      <div className="mx-auto max-w-5xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-8 flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium uppercase tracking-[0.2em] text-purple-600">{t("Payment terminal")}</p>
            <h1 className="mt-2 text-3xl font-bold text-slate-900">{t("Z500C SDK integration")}</h1>
          </div>
          <div className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-medium ${status.connected ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-700'}`}>
            <span className={`inline-block h-2.5 w-2.5 rounded-full ${status.connected ? 'bg-emerald-500' : 'bg-slate-400'}`} />
            {status.connected ? t("Connected") : t("Offline")}
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-sm text-slate-500">{t("Device mode")}</p>
            <p className="mt-2 text-lg font-semibold text-slate-900">{status.deviceName ?? t('Unknown')}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-sm text-slate-500">{t("Mode")}</p>
            <p className="mt-2 text-lg font-semibold text-slate-900">{status.mode}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-sm text-slate-500">{t("Last transaction")}</p>
            <p className="mt-2 text-lg font-semibold text-slate-900">{transactionId || '—'}</p>
          </div>
        </div>

        <div className="mt-8 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-sm font-medium text-slate-600">{t("Status")}</p>
          <p className="mt-2 text-base text-slate-800">{message}</p>
          {status.error && <p className="mt-2 text-sm text-red-600">{status.error}</p>}
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleConnect}
            disabled={loading}
            className="rounded-xl bg-purple-600 px-4 py-2.5 font-medium text-white transition hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? t("Processing...") : t("Connect device")}
          </button>
          <button
            type="button"
            onClick={handleDisconnect}
            disabled={loading}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 font-medium text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60"
          >

            {t("Disconnect")}
          </button>
          <button
            type="button"
            onClick={handleScan}
            disabled={loading || !status.connected}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 font-medium text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60"
          >

            {t("Open scanner")}
          </button>
          <button
            type="button"
            onClick={handlePayment}
            disabled={loading || !status.connected}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 font-medium text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60"
          >

            {t("Process payment")}
          </button>
          <button
            type="button"
            onClick={handlePrint}
            disabled={loading || !status.connected}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 font-medium text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60"
          >

            {t("Print receipt")}
          </button>
        </div>

        <div className="mt-8 rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-sm font-medium text-slate-600">{t("Scan output")}</p>
          <p className="mt-2 break-all text-base font-semibold text-slate-900">{scanCode || t('No scan result yet.')}</p>
        </div>
      </div>
    </div>
  );
};

export default Payments;
