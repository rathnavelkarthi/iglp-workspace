"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Loader2, Trash2 } from "lucide-react";
import { deleteCertificate } from "@/lib/certificates/actions";

export function DeleteCertificateButton({ certificateId }: { certificateId: string }) {
  const [confirming, setConfirming] = useState(false);
  const [pending, start] = useTransition();

  const onClick = () => {
    if (!confirming) {
      setConfirming(true);
      setTimeout(() => setConfirming(false), 3000);
      return;
    }
    start(async () => {
      try {
        await deleteCertificate(certificateId);
      } catch (e) {
        toast.error((e as Error).message);
      }
    });
  };

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={pending}
      className={`inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition-colors disabled:opacity-60 ${
        confirming
          ? "bg-red-600 hover:bg-red-700 text-white"
          : "border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-950/40"
      }`}
    >
      {pending ? (
        <Loader2 className="size-3.5 animate-spin" />
      ) : (
        <Trash2 className="size-3.5" />
      )}
      {pending ? "Deleting…" : confirming ? "Confirm delete" : "Delete certificate"}
    </button>
  );
}
