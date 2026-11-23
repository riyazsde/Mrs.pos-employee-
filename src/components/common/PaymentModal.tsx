import React, { useState, useEffect } from "react";
import { useGetMyPaymentOptionsQuery } from "@/redux/api/quickOrderSlice";
import type { PaymentOptionItem, SplitPaymentAllocation } from "@/types/order";
import { useTranslation } from 'react-i18next';

export type PaymentSelection =
  | { method: "Stripe"; option: "Stripe"; paymentOptionId?: never }
  | { method: "Cash"; option: string; paymentOptionId: number }
  | {
      method: "SplitCash";
      paymentOptionId?: number;
      payments: SplitPaymentAllocation[];
    };

interface PaymentModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: (result: PaymentSelection) => void | Promise<void>;
  total: number;
  orderId: string | number;
}

type SplitPaymentDraft = { payer: string; amount: number | "" };

const PaymentModal: React.FC<PaymentModalProps> = ({ open, onClose, onConfirm, total, orderId }) => {
  const { t } = useTranslation();
  const { data, isLoading, isError } = useGetMyPaymentOptionsQuery(undefined, { skip: !open });
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [selectedLabel, setSelectedLabel] = useState<string>("");
  const [selectedMethod, setSelectedMethod] = useState<"Stripe" | "Cash" | "SplitCash">("Stripe");
  const [splitOptionId, setSplitOptionId] = useState<number | undefined>();
  const [payments, setPayments] = useState<SplitPaymentDraft[]>([
    { payer: "", amount: "" },
    { payer: "", amount: "" },
  ]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const cashMethods = data?.methods?.filter(
    (method: PaymentOptionItem) =>
      method.payment_category === "Cash" || method.option.toLowerCase().includes("cash")
  ) || [];

  useEffect(() => {
    if (open) {
      setSelectedMethod("Stripe");
      setSelectedId(null);
      setSelectedLabel("");
      setIsSubmitting(false);
    }
  }, [open]);

  useEffect(() => {
    setSplitOptionId(undefined);
    setPayments([
      { payer: "", amount: "" },
      { payer: "", amount: "" },
    ]);
  }, [orderId]);

  if (!open) return null;

  const splitTotal = payments.reduce(
    (sum, payment) => sum + (typeof payment.amount === "number" ? payment.amount : 0),
    0,
  );
  const validSplit =
    Number.isSafeInteger(total) &&
    total > 0 &&
    payments.length >= 2 &&
    payments.length <= 100 &&
    Number.isSafeInteger(splitTotal) &&
    payments.every(
      (payment) =>
        payment.payer.trim().length > 0 &&
        typeof payment.amount === "number" &&
        Number.isSafeInteger(payment.amount) &&
        payment.amount > 0,
    ) &&
    splitTotal === total;
  const canSubmit =
    selectedMethod === "Stripe" ||
    (selectedMethod === "Cash" && selectedId !== null) ||
    (selectedMethod === "SplitCash" && cashMethods.length > 0 && validSplit);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="order-summary-modal bg-white rounded-2xl w-[420px] max-w-full shadow-xl overflow-hidden relative z-10 flex flex-col">
        <div className="flex items-center justify-between px-6 pt-6 pb-2">
          <div className="text-2xl font-bold text-left">{t("Payment Options")}</div>
          <button className="text-2xl font-bold text-gray-500" onClick={onClose}>&times;</button>
        </div>

        <div className="flex flex-col gap-2 px-6 pt-2 pb-4 flex-1 max-h-[60vh] overflow-y-auto">
          <label
            className={`flex items-center justify-between py-3 px-4 rounded-xl cursor-pointer border transition-all ${
              selectedMethod === "Stripe" ? "border-[#8E24AA] bg-purple-50" : "border-gray-200 hover:bg-gray-50"
            }`}
          >
            <div className="flex flex-col">
              <span className="font-semibold text-gray-800">{t("Stripe")}</span>
              <span className="text-xs text-gray-500">{t("Secure hosted checkout")}</span>
            </div>
            <input
              type="radio"
              name="payment"
              value="Stripe"
              checked={selectedMethod === "Stripe"}
              onChange={() => setSelectedMethod("Stripe")}
              className="accent-[#8E24AA] w-5 h-5"
            />
          </label>
          <p className="text-xs font-semibold text-gray-500 pt-2">{t("Cash")}</p>
          {isLoading ? (
            <div className="text-center py-4 text-gray-500">{t("Loading options...")}</div>
          ) : isError ? (
            <div className="text-center py-4 text-red-600" role="alert">{t("Could not load cash payment options.")}</div>
          ) : cashMethods.length === 0 ? (
            <div className="text-center py-4 text-gray-500">{t("No Cash payment methods configured.")}</div>
          ) : (
            cashMethods.map((opt: PaymentOptionItem, idx: number) => (
              <label
                key={`${opt.Payment_Options_id}-${idx}`}
                className={`flex items-center justify-between py-3 px-4 rounded-xl cursor-pointer border transition-all ${
                  selectedId === opt.Payment_Options_id ? "border-[#8E24AA] bg-purple-50" : "border-gray-200 hover:bg-gray-50"
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="font-semibold text-gray-800">{opt.option}</span>
                  {opt.Details && <span className="text-xs text-gray-500">({opt.Details})</span>}
                </div>
                <input
                  type="radio"
                  name="payment"
                  value={opt.Payment_Options_id}
                  checked={selectedId === opt.Payment_Options_id}
                  onChange={() => {
                    setSelectedId(opt.Payment_Options_id);
                    setSelectedLabel(opt.option);
                    setSelectedMethod("Cash");
                  }}
                  className="accent-[#8E24AA] w-5 h-5"
                />
              </label>
            ))
          )}

          <button
            type="button"
            disabled={cashMethods.length === 0 || isLoading || isError}
            onClick={() => setSelectedMethod("SplitCash")}
            className={`mt-2 rounded-xl border px-4 py-3 text-left transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
              selectedMethod === "SplitCash"
                ? "border-[#8E24AA] bg-purple-50"
                : "border-gray-200 hover:bg-gray-50"
            }`}
          >
            <span className="block font-semibold text-gray-800">{t("Split cash")}</span>
            <span className="text-xs text-gray-500">{t("Share the full total between 2-100 payers")}</span>
          </button>

          {selectedMethod === "SplitCash" && (
            <div className="flex flex-col gap-3 pt-2">
              {cashMethods.length > 1 && (
                <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">

                  {t("Cash payment option")}
                  <select
                    value={splitOptionId ?? ""}
                    onChange={(event) =>
                      setSplitOptionId(event.target.value ? Number(event.target.value) : undefined)
                    }
                    className="rounded-lg border border-gray-300 bg-white px-3 py-2"
                  >
                    <option value="">{t("Use the configured default")}</option>
                    {cashMethods.map((method) => (
                      <option key={method.Payment_Options_id} value={method.Payment_Options_id}>
                        {method.option}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {payments.map((payment, index) => (
                <div key={index} className="grid grid-cols-[1fr_1fr_auto] items-end gap-2">
                  <label className="flex min-w-0 flex-col gap-1 text-xs font-medium text-gray-600">

                    {t("Payer")} {index + 1}
                    <input
                      type="text"
                      value={payment.payer}
                      onChange={(event) =>
                        setPayments((current) =>
                          current.map((entry, entryIndex) =>
                            entryIndex === index ? { ...entry, payer: event.target.value } : entry,
                          ),
                        )
                      }
                      placeholder={t("Name")}
                      className="min-w-0 rounded-lg border border-gray-300 px-2 py-2 text-sm text-gray-800"
                    />
                  </label>
                  <label className="flex min-w-0 flex-col gap-1 text-xs font-medium text-gray-600">

                    {t("Amount (XOF)")}
                    <input
                      type="number"
                      min={1}
                      step={1}
                      value={payment.amount}
                      onChange={(event) => {
                        const value = event.target.value;
                        setPayments((current) =>
                          current.map((entry, entryIndex) =>
                            entryIndex === index
                              ? { ...entry, amount: value === "" ? "" : Number(value) }
                              : entry,
                          ),
                        );
                      }}
                      placeholder="0"
                      className="min-w-0 rounded-lg border border-gray-300 px-2 py-2 text-sm text-gray-800"
                    />
                  </label>
                  <button
                    type="button"
                    aria-label={`Remove payer ${index + 1}`}
                    disabled={payments.length <= 2}
                    onClick={() => setPayments((current) => current.filter((_, i) => i !== index))}
                    className="mb-1 rounded px-2 py-2 text-lg text-gray-500 hover:bg-gray-100 disabled:opacity-30"
                  >
                    &times;
                  </button>
                </div>
              ))}
              <button
                type="button"
                disabled={payments.length >= 100}
                onClick={() => setPayments((current) => [...current, { payer: "", amount: "" }])}
                className="self-start text-sm font-semibold text-[#8E24AA] disabled:opacity-40"
              >

                {t("+ Add payer")}
              </button>
              <div className="flex justify-between border-t pt-2 text-sm">
                <span>{t("Allocated")}</span>
                <span className={splitTotal === total ? "font-semibold text-green-700" : "font-semibold text-red-600"}>
                  {splitTotal.toLocaleString()} / {total.toLocaleString()}  {t("XOF")}
                </span>
              </div>
              {!validSplit && (
                <p className="text-xs text-red-600" role="status">

                  {t("Add 2-100 named payers with positive whole XOF amounts that equal the order total.")}
                </p>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-3 px-6 pb-6 pt-2 border-t">
          <button
            className="choose-payment-btn w-full py-3 rounded-xl text-lg font-semibold text-white bg-gradient-to-r from-[#8E24AA] to-[#D32F2F] shadow-md hover:opacity-90 transition-all disabled:opacity-50"
            disabled={!canSubmit || isSubmitting}
            onClick={async () => {
              if (!canSubmit || isSubmitting) return;
              setIsSubmitting(true);
              try {
                if (selectedMethod === "Stripe") {
                  await onConfirm({ method: "Stripe", option: "Stripe" });
                } else if (selectedMethod === "Cash" && selectedId !== null) {
                  await onConfirm({
                    method: "Cash",
                    option: selectedLabel,
                    paymentOptionId: selectedId,
                  });
                } else if (selectedMethod === "SplitCash") {
                  if (!validSplit) return;
                  await onConfirm({
                    method: "SplitCash",
                    paymentOptionId: splitOptionId,
                    payments: payments.map((payment) => ({
                      payer: payment.payer.trim(),
                      amount: Number(payment.amount),
                      payment_method: "Cash",
                    })),
                  });
                }
              } finally {
                setIsSubmitting(false);
              }
            }}
          >
            {isSubmitting ? t("Processing payment...") : `Pay ${total.toLocaleString()} XOF`}
          </button>
        </div>
      </div>
    </div>
  );
};

export default PaymentModal;