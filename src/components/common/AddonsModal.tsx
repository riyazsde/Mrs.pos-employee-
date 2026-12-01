import React, { useState, useEffect } from "react";
import type { OrderItem } from "@/types/order";
import { useTranslation } from 'react-i18next';
import { useGetItemMappedAddonsQuery } from "@/redux/api/quickOrderSlice";

interface AddonsModalProps {
  open: boolean;
  item: OrderItem | null;
  selectedSize?: string; // Made optional to resolve TS errors
  selectedVariantId?: number;
  allowedVariantIds: number[];
  tableId?: string;
  onToast: (message: string, type: "error" | "info") => void;
  onClose: () => void;
  onSave: (data: {
    addons: { id: number; name: string; price: number }[];
    allowedAddonIds: number[];
    allowedVariantIds: number[];
    note: string;
    size: string;
    variantId?: number;
  }) => void;
}

const freeModifiers = ["No Ice", "Less Sugar", "No Sugar"];

const AddonsModal: React.FC<AddonsModalProps> = ({
  open,
  item,
  selectedSize = "S",
  selectedVariantId,
  allowedVariantIds,
  tableId,
  onToast,
  onClose,
  onSave,
}) => {
  const { t } = useTranslation();
  const {
    data: addonsResponse,
    isLoading,
    isFetching,
    isError,
    refetch,
  } = useGetItemMappedAddonsQuery(item?.itemId ?? "", {
    skip: !open || !item?.itemId,
    refetchOnMountOrArgChange: true,
  });
  const [selectedAddonId, setSelectedAddonId] = useState<number | null>(null);
  const [selectedFreeModifiers, setSelectedFreeModifiers] = useState<string[]>([]);
  const [note, setNote] = useState("");

  useEffect(() => {
    if (open) {
      setSelectedAddonId(null);
      setSelectedFreeModifiers([]);
      setNote("");
    }
  }, [open, item]);

  const rawAddons = Array.isArray(addonsResponse?.data) ? addonsResponse.data : [];
  const configuredAddons = rawAddons.flatMap((addon) => {
    const id = Number(addon.item_Addons_id);
    const price = Number(addon.prices);
    const name = typeof addon.Addons === "string" ? addon.Addons.trim() : "";
    const status = addon.Status ?? addon.status;
    const inactive =
      status === false ||
      status === 0 ||
      (typeof status === "string" &&
        ["false", "0", "inactive"].includes(status.trim().toLowerCase()));
    return !inactive &&
      Number.isSafeInteger(id) &&
      id > 0 &&
      Number.isFinite(price) &&
      price >= 0 &&
      name
      ? [{ id, name, price }]
      : [];
  });
  const hasInvalidAddons = rawAddons.some((addon) => {
    const id = Number(addon.item_Addons_id);
    const status = addon.Status ?? addon.status;
    const inactive =
      status === false ||
      status === 0 ||
      (typeof status === "string" &&
        ["false", "0", "inactive"].includes(status.trim().toLowerCase()));
    if (inactive) return false;
    const price = Number(addon.prices);
    const name = typeof addon.Addons === "string" ? addon.Addons.trim() : "";
    return !Number.isSafeInteger(id) || id <= 0 || !Number.isFinite(price) || price < 0 || !name;
  });
  const selectedAddon = configuredAddons.find((addon) => addon.id === selectedAddonId);
  const isSaveDisabled = isLoading || isError || !item;
  useEffect(() => {
    if (!open || !item?.itemId || isFetching) return;
    if (isError) {
      onToast(t("Could not load add-ons."), "error");
    } else if (addonsResponse && configuredAddons.length === 0) {
      onToast(t("No add-ons available for this item."), "info");
    }
  }, [
    open,
    item?.itemId,
    isFetching,
    isError,
    addonsResponse,
    configuredAddons.length,
    onToast,
    t,
  ]);
  const combinedNote = [
    selectedFreeModifiers.join(", "),
    note.trim(),
  ].filter(Boolean).join("; ");

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center transition-opacity duration-300 ease-in-out ${
        open ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
      }`}
    >
      <div
        className="absolute inset-0 bg-[rgba(0,0,0,0.15)] backdrop-blur-sm"
        onClick={onClose}
      />
      {open && item && (
        <div className="bg-white rounded-2xl w-[400px] max-w-full shadow-xl overflow-hidden relative z-10">
          <div
            className="rounded-t-2xl py-4 px-6  text-black text-left"
            style={{
              background:
                "linear-gradient(180deg, rgba(106, 27, 154, 0.5) 0%, rgba(211, 47, 47, 0.5) 100%)",
            }}
          >
            <div className="text-2xl font-bold">{t("Addons")}</div>
            <div className="flex justify-between">
              <div className="text-sm font-semibold">{t("Draft")}</div>
              <div className="text-sm font-semibold text-[#3A3A3C]">

                {t("Table -")} {tableId || "--"}  {t("· Size")} {selectedSize}
              </div>
            </div>
          </div>
          <div className="p-8 pt-6 pb-0">
            <div className="font-bold text-lg text-left mb-6">{t("Addons")}</div>
            <div className="flex flex-row gap-6 mb-4">
              {freeModifiers.map((modifier) => (
                <label
                  key={modifier}
                  className="flex items-center gap-2 cursor-pointer text-base font-normal"
                >
                  <input
                    type="checkbox"
                    checked={selectedFreeModifiers.includes(modifier)}
                    onChange={() =>
                      setSelectedFreeModifiers((prev) =>
                        prev.includes(modifier)
                          ? prev.filter((selected) => selected !== modifier)
                          : [...prev, modifier]
                      )
                    }
                    className="accent-[#6A1B9A] w-4 h-4"
                  />
                  <span>{t(modifier)}</span>
                </label>
              ))}
            </div>
            <div className="flex flex-col gap-2 mb-8">
              {isLoading && <p className="text-sm text-gray-500">{t("Loading add-ons…")}</p>}
              {isError && (
                <div className="text-sm text-red-600">
                  <p>{t("Could not load add-ons.")}</p>
                  <button
                    type="button"
                    className="underline"
                    onClick={() => void refetch()}
                  >
                    {t("Retry")}
                  </button>
                </div>
              )}
              {hasInvalidAddons && (
                <p className="text-sm text-red-600">{t("Some add-ons have invalid configuration and were omitted.")}</p>
              )}
              {!isLoading && !isError && configuredAddons.length === 0 && (
                <p className="text-sm text-gray-500">{t("No paid add-ons are configured.")}</p>
              )}
              {configuredAddons.map((addon) => (
                <label
                  key={addon.id}
                  className="flex items-center gap-2 cursor-pointer text-base font-normal"
                >
                  <input
                    type="radio"
                    name="configured-addon"
                    checked={selectedAddonId === addon.id}
                    onChange={() => setSelectedAddonId(addon.id)}
                    className="accent-[#6A1B9A] w-4 h-4"
                  />
                  <span>{t(addon.name)}</span>
                  <span className="text-xs text-[#8E8E93] font-normal">{t("(Extra")} {addon.price}  {t("XOF)")}</span>
                </label>
              ))}
            </div>
            <div className="mb-8">
              <div className="font-bold mb-2 text-left">{t("Note")}</div>
              <textarea
                className="w-full rounded-xl p-4 text-base font-normal focus:outline-none resize-none min-h-[56px] bg-[linear-gradient(180deg,rgba(106,27,154,0.1)_0%,rgba(211,47,47,0.1)_100%)] placeholder:text-[#00000099]"
                rows={2}
                placeholder={t("Enter Notes here.....")}
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>
            <div className="pb-6" />
          </div>
          <div className="px-8 pb-8 pt-2 bg-white">
            <button
              className="w-full py-3 rounded-xl text-lg font-semibold text-white bg-gradient-to-b from-[#6A1B9A] to-[#D32F2F] shadow-md hover:opacity-90 transition-all"
              disabled={isSaveDisabled}
              onClick={() => {
                onSave({
                  addons: selectedAddon ? [selectedAddon] : [],
                  allowedAddonIds: configuredAddons.map((addon) => addon.id),
                  allowedVariantIds,
                  note: combinedNote,
                  size: selectedSize,
                  ...(selectedVariantId != null ? { variantId: selectedVariantId } : {}),
                });
                onClose();
              }}
            >

              {t("Save")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default AddonsModal;