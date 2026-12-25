import { useMemo } from "react";
import { useAuth } from "../context/AuthContext";
import { hasBudget, normalizeBudget } from "../lib/finance/budget";

/** The signed-in user's monthly budget (from their account metadata) and how to save it. */
export function useBudget() {
  const { user, updateBudget } = useAuth();
  const raw = user?.user_metadata?.budget;
  const budget = useMemo(() => normalizeBudget(raw), [raw]);
  return { budget, has: hasBudget(budget), saveBudget: updateBudget };
}
