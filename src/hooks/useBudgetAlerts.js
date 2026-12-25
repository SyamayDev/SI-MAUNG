import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useFinance } from "../context/FinanceContext";
import { useToast } from "../context/ToastContext";
import { useBudget } from "./useBudget";
import { budgetCrossings, budgetStatus, crossingMessage } from "../lib/finance/budget";

/**
 * A notice when a saved or edited expense pushes a budget past 80% or past its limit —
 * wherever it was recorded (voice sheet, chat, manual form). Never on the first load
 * and never because the budget itself was changed.
 */
export function useBudgetAlerts() {
  const { budget } = useBudget();
  const { transactions, txStatus } = useFinance();
  const showToast = useToast();
  const navigate = useNavigate();
  const previous = useRef(null);
  const key = JSON.stringify(budget);

  useEffect(() => {
    if (txStatus !== "ready") {
      previous.current = null;
      return;
    }
    const status = budgetStatus(transactions, budget);
    const before = previous.current;
    previous.current = { status, key };
    if (!before || before.key !== key) return;
    const [first] = budgetCrossings(before.status, status);
    if (!first) return;
    showToast(crossingMessage(first, status.daysLeft), {
      type: first.state === "over" ? "error" : "info",
      duration: 8000,
      action: { label: "Lihat anggaran", onClick: () => navigate("/analytics#anggaran") },
    });
  }, [transactions, txStatus, key, budget, showToast, navigate]);
}
