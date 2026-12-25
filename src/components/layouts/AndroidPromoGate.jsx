import { lazy, Suspense, useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { promoDue } from "../../lib/apkPromo";

// Loaded only when the popup is actually shown.
const AndroidPromo = lazy(() => import("../ui/AndroidPromo"));
const PAGES = new Set(["/", "/login", "/register", "/dashboard"]);

/** Shows the Android-app popup 3.5 s after the loading screen, on the pages above (website only). */
export default function AndroidPromoGate({ booting }) {
  const { pathname } = useLocation();
  const [phase, setPhase] = useState("wait"); // wait | show | done

  useEffect(() => {
    if (booting || !promoDue()) return;
    const t = setTimeout(() => setPhase((p) => (p === "wait" ? "show" : p)), 3500);
    return () => clearTimeout(t);
  }, [booting]);

  if (phase !== "show" || !PAGES.has(pathname)) return null;
  return (
    <Suspense fallback={null}>
      <AndroidPromo aboveNav={pathname === "/dashboard"} onDone={() => setPhase("done")} />
    </Suspense>
  );
}
