"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Send, Trash2, Check } from "lucide-react";
import { resendInvite, removeTeammate } from "@/lib/team/invite";
import { assignRole } from "@/lib/roles/actions";
import { formatDistanceToNow } from "date-fns";

type Member = {
  id: string;
  email: string;
  full_name: string | null;
  role: "admin" | "employee";
  role_id: string | null;
  department: string | null;
  last_sign_in_at: string | null;
  invited_at: string | null;
  is_active: boolean;
};

export function MemberRow({
  member,
  viewerId,
  roles,
}: {
  member: Member;
  viewerId: string | null;
  roles: { id: string; name: string }[];
}) {
  const [pending, start] = useTransition();
  const [confirming, setConfirming] = useState(false);
  const [savedRole, setSavedRole] = useState(false);

  const neverSignedIn = !member.last_sign_in_at;
  const isSelf = viewerId !== null && member.id === viewerId;

  const onResend = () => {
    start(async () => {
      const res = await resendInvite(member.id);
      if (res.ok) toast.success(res.message);
      else toast.error(res.message);
    });
  };

  const onRemove = () => {
    if (!confirming) {
      setConfirming(true);
      setTimeout(() => setConfirming(false), 3000);
      return;
    }
    start(async () => {
      const res = await removeTeammate(member.id);
      if (res.ok) toast.success(res.message);
      else toast.error(res.message);
      setConfirming(false);
    });
  };

  const onRoleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newRoleId = e.target.value || null;
    start(async () => {
      const res = await assignRole(member.id, newRoleId);
      if (res.ok) {
        setSavedRole(true);
        setTimeout(() => setSavedRole(false), 2000);
      } else {
        toast.error(res.message);
      }
    });
  };

  return (
    <li className="px-4 py-3 flex items-center gap-3 min-w-0">
      {/* ── Avatar + name → drill-down link ── */}
      <Link
        href={`/admin/team/${member.id}`}
        className="group flex items-center gap-3 flex-1 min-w-0"
      >
        <div className="size-9 shrink-0 rounded-full bg-[var(--color-brand-100)] text-[var(--color-brand-800)] grid place-items-center text-xs font-mono group-hover:bg-[var(--color-brand-200)] transition-colors">
          {(member.full_name ?? member.email).slice(0, 2).toUpperCase()}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm text-[var(--color-ink)] truncate group-hover:text-[var(--color-brand-700)] transition-colors">
            {member.full_name ?? (
              <span className="italic text-[var(--color-ink-subtle)]">
                Pending invite
              </span>
            )}
          </p>
          <p className="text-xs font-mono text-[var(--color-ink-subtle)] truncate">
            {member.email}
          </p>
        </div>
      </Link>

      {/* ── Display-role dropdown ── */}
      {roles.length > 0 && (
        <div className="hidden sm:flex items-center gap-1.5 shrink-0">
          <select
            value={member.role_id ?? ""}
            onChange={onRoleChange}
            disabled={pending}
            title="Assign display role"
            className="text-xs border border-[var(--color-border)] rounded-md px-2 py-1 bg-[var(--color-surface)] text-[var(--color-ink-muted)] focus:outline-none focus:border-[var(--color-brand-500)] disabled:opacity-50 cursor-pointer hover:border-[var(--color-border-strong)] transition-colors max-w-[120px]"
          >
            <option value="">—</option>
            {roles.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
          {savedRole && (
            <Check className="size-3.5 shrink-0 text-[var(--color-brand-600)]" />
          )}
        </div>
      )}

      {/* ── System role + last active ── */}
      <div className="hidden md:block text-right shrink-0">
        <p className="text-[10px] uppercase tracking-wider font-mono text-[var(--color-ink-subtle)]">
          {member.role}
          {member.department ? ` · ${member.department}` : ""}
        </p>
        <p className="text-[10px] text-[var(--color-ink-subtle)] mt-0.5">
          {member.last_sign_in_at
            ? `active ${formatDistanceToNow(new Date(member.last_sign_in_at), { addSuffix: true })}`
            : "never signed in"}
        </p>
      </div>

      {/* ── Resend invite ── */}
      <button
        onClick={onResend}
        disabled={pending}
        title={neverSignedIn ? "Resend invite" : "Send fresh invite link"}
        className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-md border text-xs font-medium disabled:opacity-50 transition-colors shrink-0 ${
          neverSignedIn
            ? "border-[var(--color-brand-300)] bg-[var(--color-brand-50)] text-[var(--color-brand-800)] hover:bg-[var(--color-brand-100)] dark:bg-[var(--color-brand-950)]/30 dark:border-[var(--color-brand-800)] dark:text-[var(--color-brand-300)]"
            : "border-[var(--color-border)] text-[var(--color-ink)] hover:bg-[var(--color-canvas)]"
        }`}
      >
        <Send className="size-3.5" />
        {pending && !confirming
          ? "Sending…"
          : neverSignedIn
            ? "Resend invite"
            : "Re-invite"}
      </button>

      {/* ── Remove member ── */}
      {!isSelf && (
        <button
          onClick={onRemove}
          disabled={pending}
          title={confirming ? "Click again to confirm" : "Remove member"}
          className={`inline-flex items-center justify-center gap-1.5 h-8 rounded-md border text-xs font-medium disabled:opacity-50 transition-colors shrink-0 ${
            confirming
              ? "px-3 border-red-300 bg-red-50 text-red-700 hover:bg-red-100 dark:bg-red-950/30 dark:border-red-800 dark:text-red-300"
              : "size-8 border-[var(--color-border)] text-[var(--color-ink-subtle)] hover:text-red-600 hover:border-red-300 hover:bg-red-50 dark:hover:bg-red-950/30"
          }`}
          aria-label="Remove member"
        >
          <Trash2 className="size-3.5" />
          {confirming && (pending ? "Removing…" : "Confirm")}
        </button>
      )}
    </li>
  );
}
