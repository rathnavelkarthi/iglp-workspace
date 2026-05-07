"use client";

import { useEffect } from "react";

/**
 * Registers the IGLP service worker for PWA support.
 * Must be rendered inside a Client Component tree — place in the root layout.
 * Silently skips if service workers are not supported (SSR, older browsers).
 */
export function PwaRegister() {
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!("serviceWorker" in navigator)) return;

    navigator.serviceWorker
      .register("/sw.js", { scope: "/" })
      .then((reg) => {
        // Check for updates every time the app gains focus
        const checkUpdate = () => reg.update().catch(() => {});
        window.addEventListener("focus", checkUpdate, { passive: true });
        return () => window.removeEventListener("focus", checkUpdate);
      })
      .catch((err) => {
        // Non-fatal — PWA features just won't be available
        console.warn("[PWA] Service worker registration failed:", err);
      });
  }, []);

  // Nothing to render
  return null;
}
