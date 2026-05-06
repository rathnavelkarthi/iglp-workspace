import { requireUser } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { SubmitExpenseForm } from "./submit-form";
import { ExpenseRow } from "./expense-row";
import type { Expense } from "@/lib/expenses/types";
import { PageEnter } from "@/components/motion";

export const dynamic = "force-dynamic";

export default async function EmployeeExpensesPage() {
  const profile = await requireUser();
  const supabase = await createSupabaseServerClient();

  const { data: expenses } = await supabase
    .from("expenses")
    .select("*")
    .eq("user_id", profile.id)
    .order("expense_date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(200);

  const list = (expenses ?? []) as Expense[];
  const totalPending = list
    .filter((e) => e.status === "pending")
    .reduce((s, e) => s + Number(e.amount), 0);
  const totalApproved = list
    .filter((e) => e.status === "approved" || e.status === "reimbursed")
    .reduce((s, e) => s + Number(e.amount), 0);

  return (
    <PageEnter className="max-w-6xl">
      <p className="text-xs font-mono uppercase tracking-[0.18em] text-[var(--color-brand-700)] mb-3">
        Expenses
      </p>
      <h2 className="text-3xl mb-2">Your expenses.</h2>
      <p className="text-[var(--color-ink-muted)]">
        Submit reimbursable expenses. Admin reviews and approves.
      </p>

      <section className="mt-8 grid grid-cols-2 sm:grid-cols-3 gap-px bg-[var(--color-border)] border border-[var(--color-border)] rounded-lg overflow-hidden">
        <div className="bg-[var(--color-surface)] p-5">
          <p className="text-xs font-mono uppercase tracking-widest text-[var(--color-ink-subtle)]">
            Submitted
          </p>
          <p className="mt-2 text-2xl font-serif">{list.length}</p>
        </div>
        <div className="bg-[var(--color-surface)] p-5">
          <p className="text-xs font-mono uppercase tracking-widest text-[var(--color-ink-subtle)]">
            Pending
          </p>
          <p className="mt-2 text-2xl font-serif">{totalPending.toFixed(2)}</p>
        </div>
        <div className="bg-[var(--color-surface)] p-5">
          <p className="text-xs font-mono uppercase tracking-widest text-[var(--color-ink-subtle)]">
            Approved
          </p>
          <p className="mt-2 text-2xl font-serif">{totalApproved.toFixed(2)}</p>
        </div>
      </section>

      <section className="mt-8">
        <h3 className="text-xl mb-4">New expense</h3>
        <SubmitExpenseForm />
      </section>

      <section className="mt-10">
        <h3 className="text-xl mb-4">All expenses · {list.length}</h3>
        {list.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[var(--color-border-strong)] p-10 text-center bg-[var(--color-surface)]">
            <p className="text-[var(--color-ink)]">No expenses yet.</p>
            <p className="text-sm text-[var(--color-ink-muted)]">
              Submit your first one above.
            </p>
          </div>
        ) : (
          <div className="rounded-lg border border-[var(--color-border)] divide-y divide-[var(--color-border)] overflow-hidden bg-[var(--color-surface)]">
            <div className="px-4 py-2 grid grid-cols-12 gap-3 text-[10px] font-mono uppercase tracking-widest text-[var(--color-ink-subtle)] bg-[var(--color-canvas)]">
              <div className="col-span-2">Date</div>
              <div className="col-span-2">Amount</div>
              <div className="col-span-2">Category</div>
              <div className="col-span-3">Description</div>
              <div className="col-span-1">Project</div>
              <div className="col-span-1">Status</div>
              <div className="col-span-1 text-right">Actions</div>
            </div>
            {list.map((e) => (
              <ExpenseRow key={e.id} expense={e} canDelete={e.status === "pending"} />
            ))}
          </div>
        )}
      </section>
    </PageEnter>
  );
}
