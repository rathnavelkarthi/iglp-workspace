import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { SetPasswordForm } from "./set-password-form";
import { PageEnter } from "@/components/motion";

export const metadata = { title: "Set your password" };

export default async function SetPasswordPage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Must be signed in (arrived via invite magic-link)
  if (!user) redirect("/login");

  // If password is already set, skip straight to app
  const { data: profile } = await supabase
    .from("profiles")
    .select("password_set, role")
    .eq("id", user.id)
    .maybeSingle();

  if (profile?.password_set) {
    redirect(profile.role === "admin" ? "/admin" : "/app");
  }

  return (
    <main className="min-h-screen grid grid-cols-1 md:grid-cols-2">
      {/* Left: editorial */}
      <aside className="hidden md:flex flex-col justify-between p-10 bg-[var(--color-surface-muted)] border-r border-[var(--color-border)]">
        <div className="flex items-center gap-2">
          <span className="inline-block size-2.5 rounded-full bg-[var(--color-brand-500)]" />
          <span className="font-mono text-sm tracking-tight">
            lams / workspace
          </span>
        </div>

        <div className="max-w-md">
          <p className="text-xs font-mono uppercase tracking-[0.18em] text-[var(--color-brand-700)] mb-6">
            Almost there
          </p>
          <h1 className="text-4xl leading-tight mb-6">
            Set a password,
            <br />
            <span className="italic text-[var(--color-ink-muted)]">
              then you&apos;re in.
            </span>
          </h1>
          <p className="text-[var(--color-ink-muted)] leading-relaxed">
            You&apos;ll use this password to sign in from now on — no more
            magic links needed.
          </p>
        </div>

        <div />
      </aside>

      {/* Right: form */}
      <section className="flex items-center justify-center p-6 md:p-10">
        <PageEnter className="w-full max-w-sm">
          <div className="mb-8">
            <h2 className="text-2xl mb-2">Create your password</h2>
            <p className="text-sm text-[var(--color-ink-muted)]">
              Minimum 8 characters. You&apos;ll use this to sign in going
              forward.
            </p>
          </div>

          <SetPasswordForm />
        </PageEnter>
      </section>
    </main>
  );
}
