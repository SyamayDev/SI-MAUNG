import { useMemo, useState } from "react";
import { Target } from "lucide-react";
import Button from "../ui/Button";
import CategoryIcon from "../ui/CategoryIcon";
import BudgetDialog from "./BudgetDialog";
import { useBudget } from "../../hooks/useBudget";
import { budgetStatus } from "../../lib/finance/budget";
import { formatPercent, formatRupiah } from "../../lib/finance/format";

/** One limit: what is spent, the bar (green → amber at 80% → red when over), what is left. */
export function BudgetBar({ line, title, icon, size = "md" }) {
  const width = `${Math.min(1, line.ratio) * 100}%`;
  return (
    <div className={`budget-bar budget-bar--${size} is-${line.state}`}>
      <div className="budget-bar__head">
        <span className="budget-bar__title">
          {icon}
          <strong>{title}</strong>
        </span>
        <span className="num">
          {formatRupiah(line.spent)} <span className="muted">/ {formatRupiah(line.limit)}</span>
        </span>
      </div>
      <div className={`progress progress--${line.state}`} role="img" aria-label={`${formatPercent(line.ratio)} terpakai`}>
        <div className="progress__bar" style={{ width }} />
      </div>
      <p className="budget-bar__note">
        {line.state === "over" ? (
          <span className="text-expense">Terlampaui {formatRupiah(-line.remaining)}</span>
        ) : (
          <>
            Sisa {formatRupiah(line.remaining)}
            {line.perDay > 0 && <span className="muted"> · ±{formatRupiah(line.perDay)}/hari</span>}
          </>
        )}
        <span className="muted"> · {formatPercent(line.ratio)}</span>
      </p>
    </div>
  );
}

/** "Anggaran Desember 2026" — the monthly budget against this month's expenses, and the place to set it. */
export default function BudgetPanel({ transactions }) {
  const { budget, has } = useBudget();
  const [editing, setEditing] = useState(false);
  const status = useMemo(() => budgetStatus(transactions, budget), [transactions, budget]);
  const over = status?.total && status.projection && status.projection > status.total.limit;

  return (
    <section className="panel budget-panel" id="anggaran" aria-labelledby="budget-title" style={{ scrollMarginTop: "6rem" }}>
      <div className="panel__head">
        <div>
          <h2 className="panel__title" id="budget-title">
            {status ? `Anggaran ${status.label}` : "Anggaran bulanan"}
          </h2>
          <p className="panel__sub">{status ? `Sisa ${status.daysLeft} hari bulan ini · ${status.expenseCount} pengeluaran tercatat` : "Batas pengeluaran per bulan, total atau per kategori."}</p>
        </div>
        {has && (
          <Button size="sm" onClick={() => setEditing(true)}>
            <Target size={15} aria-hidden="true" /> Ubah
          </Button>
        )}
      </div>

      {!status ? (
        <div className="budget-empty">
          <p className="muted">Tetapkan berapa yang boleh keluar tiap bulan. MAUNG menghitung sisanya per hari dan memberi tahu saat anggaran hampir habis.</p>
          <Button variant="primary" onClick={() => setEditing(true)}>
            <Target size={16} aria-hidden="true" /> Atur anggaran
          </Button>
        </div>
      ) : (
        <div className="stack" style={{ gap: "var(--sp-4)" }}>
          {status.total && <BudgetBar line={status.total} title="Semua pengeluaran" size="lg" />}
          {status.projection && status.total && (
            <p className={`budget-projection ${over ? "is-watch" : ""}`}>
              Dengan laju sekarang, pengeluaran akhir bulan diperkirakan <strong>{formatRupiah(status.projection)}</strong>
              {over ? `, ${formatRupiah(status.projection - status.total.limit)} di atas anggaran.` : ", masih di bawah anggaran."}
              <span className="budget-projection__basis"> Dasar: {formatRupiah(status.spent)} dalam {status.day} hari.</span>
            </p>
          )}
          {status.categories.length > 0 && (
            <div className="budget-cats">
              {status.categories.map((c) => (
                <BudgetBar key={c.category} line={c} title={c.label} icon={<CategoryIcon category={c.category} size={16} />} size="sm" />
              ))}
            </div>
          )}
        </div>
      )}

      {editing && <BudgetDialog open onClose={() => setEditing(false)} transactions={transactions} />}
    </section>
  );
}
