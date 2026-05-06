import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { LoginForm } from "./login-form";
import { MagicLinkForm } from "./magic-link-form";
import { PageEnter } from "@/components/motion";

export const metadata = {
  title: "Sign in",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string; tab?: string }>;
}) {
  const { next, error, tab } = await searchParams;

  return (
    <main className="min-h-screen grid grid-cols-1 md:grid-cols-2">
      {/* Left: editorial copy — background shows through */}
      <aside className="hidden md:flex flex-col justify-between p-10 glass-sidebar">
        <div className="flex items-center gap-2">
          <span className="inline-block size-2.5 rounded-full bg-[var(--color-brand-400)] shadow-[0_0_8px_var(--color-brand-400)]" />
          <span className="font-mono text-sm tracking-tight text-white/80">
            iglp / workspace
          </span>
        </div>

        <div className="max-w-md">
          <p className="text-xs font-mono uppercase tracking-[0.18em] text-[var(--color-brand-300)] mb-6">
            Welcome back
          </p>
          <h1 className="text-4xl leading-tight mb-6 text-white drop-shadow">
            Sign in to
            <br />
            <span className="italic text-white/60">your workspace.</span>
          </h1>
          <p className="text-white/55 leading-relaxed">
            Use the email and password you set up when you first joined.
            Access is by invitation only.
          </p>
        </div>

        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm text-white/40 hover:text-white/80 transition-colors w-fit"
        >
          <ArrowLeft className="size-3.5" />
          Back home
        </Link>
      </aside>

      {/* Right: form — glass card centred */}
      <section className="flex items-center justify-center p-6 md:p-10">
        {/* Mobile logo */}
        <div className="absolute top-0 left-0 right-0 md:hidden glass-header h-14 flex items-center px-4 gap-2">
          <span className="inline-block size-2 rounded-full bg-[var(--color-brand-400)]" />
          <span className="font-mono text-sm text-white/80">iglp / workspace</span>
        </div>

        <PageEnter className="w-full max-w-sm mt-14 md:mt-0">
          <div className="glass-panel rounded-2xl p-8">
            <div className="mb-8">
              <h2 className="text-2xl mb-2 text-white">Sign in</h2>
              <p className="text-sm text-white/55">
                Use the email you were invited with.
              </p>
            </div>

            {error ? (
              <div className="mb-6 rounded-lg border border-red-400/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
                {decodeURIComponent(error)}
              </div>
            ) : null}

            {tab === "magic" ? (
              <>
                <MagicLinkForm next={next} />
                <p className="mt-4 text-center text-xs text-white/40">
                  Have a password?{" "}
                  <Link
                    href="/login"
                    className="text-[var(--color-brand-300)] hover:underline"
                  >
                    Sign in with password
                  </Link>
                </p>
              </>
            ) : (
              <>
                <LoginForm />
                <p className="mt-4 text-center text-xs text-white/40">
                  Admin first login?{" "}
                  <Link
                    href="/login?tab=magic"
                    className="text-[var(--color-brand-300)] hover:underline"
                  >
                    Use magic link
                  </Link>
                </p>
              </>
            )}

            <p className="mt-8 text-xs text-white/30 leading-relaxed">
              By signing in you agree to the internal code of conduct. Your
              hours and task activity are visible to the admin team.
            </p>
          </div>

          <Link
            href="/"
            className="mt-4 inline-flex items-center gap-1.5 text-xs text-white/35 hover:text-white/65 transition-colors md:hidden"
          >
            <ArrowLeft className="size-3" />
            Back home
          </Link>
        </PageEnter>
      </section>
    </main>
  );
}
