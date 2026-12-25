import { useMemo, useState } from "react";
import { Sparkles } from "lucide-react";
import Dialog from "../ui/Dialog";
import Button from "../ui/Button";
import MoneyInput from "../ui/MoneyInput";
import CategoryIcon from "../ui/CategoryIcon";
import { useToast } from "../../context/ToastContext";
import { useBudget } from "../../hooks/useBudget";
import { BUDGET_CATEGORIES, hasBudget, suggestBudget, validateBudget } from "../../lib/finance/budget";
import { categoryLabel } from "../../lib/finance/categories";
import { formatRupiah } from "../../lib/finance/format";

const toForm = (b) => ({ total: b.total, categories: Object.fromEntries(BUDGET_CATEGORIES.map((k) => [k, b.categories[k] ?? null])) });

/** Set the monthly limits: an overall one and/or per expense category. Empty = no limit. */
export default function BudgetDialog({ open, onClose, transactions }) {
  const { budget, saveBudget } = useBudget();
  const showToast = useToast();
  const [form, setForm] = useState(() => toForm(budget));
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const suggestion = useMemo(() => suggestBudget(transactions), [transactions]);
  const check = validateBudget(form);

  const setCategory = (key, value) => setForm((f) => ({ ...f, categories: { ...f.categories, [key]: value } }));

  const save = async (value, message) => {
    setBusy(true);
    const { error } = await saveBudget(value);
    setBusy(false);
    if (error) {
      showToast(error, { type: "error" });
      return;
    }
    showToast(message, { type: "success" });
    onClose();
  };

  const submit = (e) => {
    e.preventDefault();
    setErrors(check.errors);
    if (!check.valid) return;
    if (!hasBudget(check.value)) {
      save(null, "Anggaran dikosongkan.");
      return;
    }
    save(check.value, "Anggaran bulanan tersimpan.");
  };

  return (
    <Dialog open={open} onClose={busy ? undefined : onClose} dismissible={!busy} title="Atur anggaran bulanan" description="Batas pengeluaran tiap bulan. Kosongkan kolom yang tidak ingin dibatasi." width={620}>
      <form onSubmit={submit} noValidate className="budget-form">
        {suggestion && (
          <div className="budget-form__suggest">
            <p>
              Rata-rata pengeluaranmu {suggestion.months === 1 ? "bulan lalu" : `${suggestion.months} bulan terakhir`}: <strong>{formatRupiah(suggestion.total)}</strong> per bulan.
            </p>
            <Button size="sm" onClick={() => setForm(toForm({ total: suggestion.total, categories: suggestion.categories }))}>
              <Sparkles size={15} aria-hidden="true" /> Isi dari rata-rata
            </Button>
          </div>
        )}
        <MoneyInput
          id="budget-total"
          label="Anggaran total per bulan"
          value={form.total}
          onChange={(v) => setForm((f) => ({ ...f, total: v }))}
          error={errors.total}
          placeholder="Tanpa batas"
          hint="Semua pengeluaran dihitung, termasuk kategori tanpa batas sendiri."
        />
        <p className="field__label" style={{ marginTop: "var(--sp-5)" }}>
          Per kategori (opsional)
        </p>
        <div className="budget-form__cats">
          {BUDGET_CATEGORIES.map((key) => (
            <div key={key} className="budget-form__cat">
              <CategoryIcon category={key} size={16} />
              <MoneyInput id={`budget-${key}`} label={categoryLabel(key)} value={form.categories[key]} onChange={(v) => setCategory(key, v)} error={errors[key]} placeholder="—" />
            </div>
          ))}
        </div>
        {check.warning && (
          <p className="callout callout--warn" style={{ marginTop: "var(--sp-4)" }}>
            {check.warning}
          </p>
        )}
        <div className="dialog__actions">
          {hasBudget(budget) && (
            <Button variant="ghost" onClick={() => save(null, "Anggaran dihapus.")} disabled={busy} style={{ marginRight: "auto" }}>
              Hapus anggaran
            </Button>
          )}
          <Button onClick={onClose} disabled={busy}>
            Batal
          </Button>
          <Button type="submit" variant="primary" loading={busy}>
            Simpan anggaran
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
