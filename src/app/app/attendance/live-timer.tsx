"use client";

import { useEffect, useState } from "react";

/** Counts up from a start ISO timestamp, formatted as Hh MMm SSs. */
export function LiveTimer({ startIso }: { startIso: string }) {
  const [elapsed, setElapsed] = useState(() => {
    return Math.max(0, Math.floor((Date.now() - new Date(startIso).getTime()) / 1000));
  });

  useEffect(() => {
    const id = setInterval(() => {
      setElapsed(Math.max(0, Math.floor((Date.now() - new Date(startIso).getTime()) / 1000)));
    }, 1000);
    return () => clearInterval(id);
  }, [startIso]);

  const h = Math.floor(elapsed / 3600);
  const m = Math.floor((elapsed % 3600) / 60);
  const s = elapsed % 60;

  return (
    <span className="font-mono tabular-nums text-2xl text-[var(--color-ink)]">
      {String(h).padStart(2, "0")}:{String(m).padStart(2, "0")}:{String(s).padStart(2, "0")}
    </span>
  );
}
