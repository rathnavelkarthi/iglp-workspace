import { requireAdmin } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { ExpenseTable } from "./expense-table";
import { AddExpenseButton } from "./add-form";
import { EXPENSE_STATUSES, type ExpenseWithUser } from "@/lib/expenses/types";
import { PageEnter } from "@/components/motion";

export const dynamic = "force-dynamic";

export default async function AdminExpensesPage() {
  await requireAdmin();
  const supabase = await createSupabaseServerClient();

  const [{ data: expenses }, { data: members }] = await Promise.all([
    supabase
      .from("expenses")
      .select("*, user:profiles!expenses_user_id_fkey(id, full_name, email)")
      .order("expense_date", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(500),
    supabase
      .from("profiles")
      .select("id, full_name, email")
      .eq("is_active", true)
      .order("full_name", { ascending: true, nullsFirst: false }),
  ]);

  const list = (expenses ?? []) as ExpenseWithUser[];
  const memberList = (members ?? []) as {
    id: string;
    full_name: string | null;
    email: string;
  }[];

  const totals = {
    pending: list
      .filter((e) => e.status === "pending")
      .reduce((s, e) => s + Number(e.amount), 0),
    approved: list
      .filter((e) => e.status === "approved")
      .reduce((s, e) => s + Number(e.amount), 0),
    reimbursed: list
      .filter((e) => e.status === "reimbursed")
      .reduce((s, e) => s + Number(e.amount), 0),
  };

  return (
    <PageEnter className="max-w-7xl">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <p className="text-xs font-mono uppercase tracking-[0.18em] text-[var(--color-brand-700)] mb-3">
            Expenses
          </p>
          <h2 className="text-3xl mb-2">All expenses.</h2>
          <p className="text-[var(--color-ink-muted)]">
            Review, approve, edit, and mark reimbursed.
          </p>
        </div>
        <AddExpenseButton members={memberList} />
      </div>

      <section className="mt-8 grid grid-cols-2 sm:grid-cols-4 gap-px bg-[var(--color-border)] border border-[var(--color-border)] rounded-lg overflow-hidden">
        <div className="bg-[var(--color-surface)] p-5">
          <p className="text-xs font-mono uppercase tracking-widest text-[var(--color-ink-subtle)]">
            Total
          </p>
          <p className="mt-2 text-2xl font-serif">{list.length}</p>
        </div>
        <div className="bg-[var(--color-surface)] p-5">
          <p className="text-xs font-mono uppercase tracking-widest text-[var(--color-ink-subtle)]">
            Pending
          </p>
          <p className="mt-2 text-2xl font-serif">{totals.pending.toFixed(2)}</p>
        </div>
        <div className="bg-[var(--color-surface)] p-5">
          <p className="text-xs font-mono uppercase tracking-widest text-[var(--color-ink-subtle)]">
            Approved
          </p>
          <p className="mt-2 text-2xl font-serif">{totals.approved.toFixed(2)}</p>
        </div>
        <div className="bg-[var(--color-surface)] p-5">
          <p className="text-xs font-mono uppercase tracking-widest text-[var(--color-ink-subtle)]">
            Reimbursed
          </p>
          <p className="mt-2 text-2xl font-serif">{totals.reimbursed.toFixed(2)}</p>
        </div>
      </section>

      <section className="mt-10">
        <h3 className="text-xl mb-4">All expenses · {list.length}</h3>
        {list.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[var(--color-border-strong)] p-10 text-center bg-[var(--color-surface)]">
            <p className="text-[var(--color-ink)]">No expenses yet.</p>
            <p className="text-sm text-[var(--color-ink-muted)]">
              Employees can submit them from their workspace.
            </p>
          </div>
        ) : (
          <ExpenseTable expenses={list} />
        )}
      </section>

      <section className="mt-10">
        <h3 className="text-xl mb-4">By status</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-[var(--color-border)] border border-[var(--color-border)] rounded-lg overflow-hidden">
          {EXPENSE_STATUSES.map((s) => {
            const count = list.filter((e) => e.status === s.value).length;
            return (
              <div key={s.value} className="bg-[var(--color-surface)] p-5">
                <p className="text-xs font-mono uppercase tracking-widest text-[var(--color-ink-subtle)]">
                  {s.label}
                </p>
                <p className="mt-2 text-2xl font-serif">{count}</p>
              </div>
            );
          })}
        </div>
      </section>
    </PageEnter>
  );
}
