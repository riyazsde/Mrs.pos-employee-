// src/pages/OrderHistory/OrderSummaryModal.tsx
import React from 'react';
import { IoCloseOutline, IoPrintOutline } from 'react-icons/io5';
import { useTranslation } from 'react-i18next';
import { formatOrderMoney, type OrderHistoryBreakdown } from './orderBreakdown';

interface OrderSummaryModalProps {
  open: boolean;
  onClose: () => void;
  isLoading?: boolean;
  loadError?: string;
  order: {
    items: OrderHistoryBreakdown['items'];
    subtotal: number;
    tax: number;
    total: number;
    breakdown: OrderHistoryBreakdown;
    orderId?: string;
    fulfillmentType: string;
    tableContext?: string;
    paymentType?: string;
    customerName?: string;
    isPaid: boolean;
    canPay: boolean;
  };
  onChoosePaymentOption: () => void;
}

export const OrderSummaryModal: React.FC<OrderSummaryModalProps> = ({
  open,
  onClose,
  isLoading = false,
  loadError = '',
  order,
  onChoosePaymentOption,
}) => {
  const { t, i18n } = useTranslation();
  const formatMoney = (amount: number) => formatOrderMoney(amount, i18n.language);
  const tableContextMatch = order.tableContext?.match(/^Table\s+(.+)$/i);
  const tableContext = tableContextMatch
    ? t('Table {{table}}', { table: tableContextMatch[1] })
    : order.tableContext;
  if (!open) return null;

  const handlePrint = () => {
    window.print(); // Basic print functionality
  };
  const displayedItems = order.items.map((item) => {
    const unitTotal =
      item.price +
      item.addOns.reduce((sum, addon) => sum + addon.price, 0) +
      (item.variant?.price ?? 0);
    return { ...item, lineTotal: unitTotal * item.quantity };
  });
  const displayedLineTotal = displayedItems.reduce((sum, item) => sum + item.lineTotal, 0);
  const subtotalAdjustment = order.subtotal - displayedLineTotal;
  const totalAdjustment =
    order.total -
    (order.subtotal +
      order.tax +
      order.breakdown.serviceCharge +
      order.breakdown.fees -
      order.breakdown.discount);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4 font-sans">
      <div className="bg-white rounded-[20px] w-full max-w-[420px] shadow-xl flex flex-col relative animate-in fade-in zoom-in duration-200">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 pt-6 pb-4">
          <h2 className="text-[20px] font-bold text-gray-900">{t('Order Summary')}</h2>
          <button
            onClick={onClose}
            aria-label={t('Close')}
            className="text-gray-700 hover:text-black transition-colors"
          >
            <IoCloseOutline size={28} strokeWidth={2} />
          </button>
        </div>

        {/* Subtitle */}
        <div className="px-6 mb-6">
          <p className="text-[13px] font-medium text-[#C2185B]">
            {t('Order #{{orderId}} · {{fulfillmentType}}', {
              orderId: order.orderId,
              fulfillmentType: t(order.fulfillmentType),
            })}
          </p>
          {tableContext && (
            <p className="mt-1 text-xs text-gray-500">{tableContext}</p>
          )}
          {isLoading && (
            <p className="mt-2 text-xs text-gray-500" role="status">
              {t('Loading persisted order details…')}
            </p>
          )}
          {loadError && (
            <p className="mt-2 rounded-md bg-amber-50 p-2 text-xs text-amber-800" role="alert">
              {t(loadError)}
            </p>
          )}
        </div>

        {/* Items List */}
        <div className="px-6 flex-grow overflow-y-auto max-h-[40vh] custom-scrollbar">
          <div className="space-y-4">
            {displayedItems.map((item, index) => (
              <div key={`${item.itemId}-${index}`} className="text-[13px]">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-gray-800 flex-1 truncate pr-2">
                    {item.quantity} x {item.name}
                  </span>
                  <span className="mx-3 w-8 text-center font-bold text-gray-900 text-[14px]">
                    × {item.quantity}
                  </span>
                  <span className="font-semibold text-gray-500 w-[100px] text-right">
                    {formatMoney(item.lineTotal)}
                  </span>
                </div>
                <div className="pl-2 text-[11px] text-gray-500">
                  <div>{t('Item {{price}} each', { price: formatMoney(item.price) })}</div>
                  {item.variant && (
                    <div>+ {t('{{name}}: {{price}} each', {
                      name: item.variant.name,
                      price: formatMoney(item.variant.price),
                    })}</div>
                  )}
                  {item.addOns.map((addon) => (
                    <div key={addon.id}>+ {t('{{name}}: {{price}} each', {
                      name: addon.name,
                      price: formatMoney(addon.price),
                    })}</div>
                  ))}
                  {item.note && <div>{t('Note:')} {item.note}</div>}
                </div>
              </div>
            ))}
          </div>

          {/* Divider Line */}
          <div className="h-[1px] w-full bg-[#F48FB1] mt-6 mb-4 opacity-50"></div>
        </div>

        {/* Totals Section */}
        <div className="px-6 pb-6">
          <div className="flex justify-between text-[13px] font-semibold text-gray-800 mb-2">
            <span>{t('Items Net Total')}</span>
            <span>{formatMoney(order.subtotal)}</span>
          </div>
          <div className="flex justify-between text-[13px] font-semibold text-gray-800 mb-2">
            <span>{t('Taxes')}</span>
            <span>{formatMoney(order.tax)}</span>
          </div>
          {order.breakdown.discount !== 0 && (
            <div className="flex justify-between text-[13px] font-semibold text-gray-800 mb-2">
              <span>{t('Discount')}</span>
              <span>-{formatMoney(order.breakdown.discount)}</span>
            </div>
          )}
          {order.breakdown.serviceCharge !== 0 && (
            <div className="flex justify-between text-[13px] font-semibold text-gray-800 mb-2">
              <span>{t('Service charge')}</span>
              <span>{formatMoney(order.breakdown.serviceCharge)}</span>
            </div>
          )}
          {order.breakdown.fees !== 0 && (
            <div className="flex justify-between text-[13px] font-semibold text-gray-800 mb-2">
              <span>{t('Fees')}</span>
              <span>{formatMoney(order.breakdown.fees)}</span>
            </div>
          )}
          {Math.abs(subtotalAdjustment) >= 0.01 && (
            <div className="flex justify-between text-[11px] font-semibold text-amber-700 mb-2">
              <span>{t('Unitemized subtotal difference')}</span>
              <span>{formatMoney(subtotalAdjustment)}</span>
            </div>
          )}
          {Math.abs(totalAdjustment) >= 0.01 && (
            <div className="flex justify-between text-[11px] font-semibold text-amber-700 mb-2">
              <span>{t('Unitemized total adjustment')}</span>
              <span>{formatMoney(totalAdjustment)}</span>
            </div>
          )}
          
          <div className="h-[1px] w-full bg-[#F48FB1] my-3 opacity-50"></div>
          
          <div className="flex justify-between text-[14px] font-bold text-gray-900 mb-8">
            <span>{t('Total')}</span>
            <span>{formatMoney(order.total)}</span>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col gap-3">
            <button
              onClick={handlePrint}
              className="w-full flex items-center justify-center gap-2 py-3.5 rounded-[10px] text-white font-semibold text-[14px] bg-gradient-to-r from-[#6A1B9A] to-[#D32F2F] hover:opacity-90 transition-opacity"
            >
              <IoPrintOutline size={18} />
              {t('Print Bill')}
            </button>
            {order.isPaid ? (
              <div
                className="w-full rounded-[10px] bg-emerald-50 py-3.5 text-center text-sm font-semibold text-emerald-700"
                role="status"
              >
                {t('Order already paid')}
              </div>
            ) : (
              <button
                onClick={onChoosePaymentOption}
                disabled={!order.canPay}
                className="w-full rounded-[10px] bg-gradient-to-r from-[#6A1B9A] to-[#D32F2F] py-3.5 text-[14px] font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {order.canPay
                  ? t('Choose Payment Option')
                  : isLoading
                    ? t('Checking payment status…')
                    : t('Payment status unavailable')}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default OrderSummaryModal;