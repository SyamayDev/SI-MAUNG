import { useCallback, useState } from "react";
import { useToast } from "../context/ToastContext";
import { csvFileName, transactionsToCsv } from "../lib/finance/csv";
import { saveTextFile, shareTextFile } from "../lib/exportFile";

/** "Unduh CSV": the given transactions as a spreadsheet file, on the web and in the Android app. */
export function useCsvExport() {
  const showToast = useToast();
  const [busy, setBusy] = useState(false);

  const exportCsv = useCallback(
    async (transactions, suffix = "") => {
      if (!transactions.length) return;
      setBusy(true);
      const name = csvFileName(new Date(), suffix);
      const text = transactionsToCsv(transactions);
      const count = `${transactions.length} transaksi`;
      try {
        const result = await saveTextFile({ name, text });
        if (result.how === "saved") {
          showToast(`${count} tersimpan di ${result.location}.`, {
            type: "success",
            duration: 8000,
            action: { label: "Bagikan", onClick: () => shareTextFile({ name, text }).catch(() => showToast("Berkas gagal dibagikan.", { type: "error" })) },
          });
        } else if (result.how === "download") {
          showToast(`${count} diunduh sebagai ${name}.`, { type: "success" });
        }
      } catch {
        showToast("Berkas gagal dibuat. Coba lagi.", { type: "error" });
      } finally {
        setBusy(false);
      }
    },
    [showToast]
  );

  return { exportCsv, busy };
}
