import { useEffect } from "react";
import { useLocation } from "react-router-dom";

/** Links like "/settings#saldo" or "/analytics#anggaran" land on that section once it is on the page. */
export function useHashScroll(ready = true) {
  const { hash } = useLocation();
  useEffect(() => {
    if (!hash || !ready) return;
    const id = requestAnimationFrame(() => document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView({ block: "start" }));
    return () => cancelAnimationFrame(id);
  }, [hash, ready]);
}
