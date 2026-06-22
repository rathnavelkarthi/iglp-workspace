import Link from "next/link";
import { ArrowRight, Clock3, ListChecks, FolderUp, Search, Image, Receipt } from "lucide-react";
import { PageEnter } from "@/components/motion";

export default function LandingPage() {
  return (
    <main className="min-h-screen flex flex-col">
      {/* Top nav — glass */}
      <header className="glass-header sticky top-0 z-30">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="inline-block size-2.5 rounded-full bg-[var(--color-brand-400)] shadow-[0_0_8px_var(--color-brand-400)]" />
            <span className="font-mono text-sm tracking-tight text-white/90">
              lams / workspace
            </span>
          </div>
          <nav className="flex items-center gap-3 sm:gap-6 text-sm text-white/70">
            <Link
              href="/login"
              className="hover:text-white transition-colors hidden sm:inline"
            >
              Sign in
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 rounded-md bg-[var(--color-brand-500)] hover:bg-[var(--color-brand-400)] px-3 py-1.5 text-white text-sm font-medium transition-colors shadow-lg"
            >
              Enter workspace
              <ArrowRight className="size-3.5" />
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="relative flex-1 flex items-center bg-grid">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-16 sm:py-24 md:py-32 w-full">
          <PageEnter className="max-w-2xl">
            <p className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.18em] text-[var(--color-brand-300)] mb-6">
              <span className="inline-block size-1.5 rounded-full bg-[var(--color-brand-400)] animate-pulse shadow-[0_0_6px_var(--color-brand-400)]" />
              Internal · LAMS team only
            </p>
            <h1 className="text-4xl sm:text-5xl md:text-6xl leading-[1.05] text-white drop-shadow-md">
              The quiet workspace
              <br />
              <span className="italic text-white/65">
                where the team gets things done.
              </span>
            </h1>
            <p className="mt-6 text-base sm:text-lg text-white/60 max-w-xl leading-relaxed">
              Attendance, tasks, research, media, expenses and real-time chat —
              all in one place for the LAMS team.
            </p>
            <div className="mt-10 flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4">
              <Link
                href="/login"
                className="inline-flex items-center justify-center gap-2 rounded-md bg-[var(--color-brand-600)] hover:bg-[var(--color-brand-500)] px-5 py-2.5 text-white font-medium transition-colors shadow-lg"
              >
                Sign in with email
                <ArrowRight className="size-4" />
              </Link>
              <Link
                href="/api/health"
                className="text-sm text-white/45 hover:text-white/75 font-mono transition-colors text-center sm:text-left"
              >
                /api/health
              </Link>
            </div>
          </PageEnter>

          {/* Feature grid */}
          <div className="mt-16 sm:mt-20 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 max-w-3xl">
            <Feature
              icon={<Clock3 className="size-4" />}
              title="Attendance"
              body="Clock in, clock out. Honest hours, visible to admin."
            />
            <Feature
              icon={<ListChecks className="size-4" />}
              title="Weekly tasks"
              body="Assigned Monday. Moved across the kanban through the week."
            />
            <Feature
              icon={<FolderUp className="size-4" />}
              title="Deliverables"
              body="PDFs, research, markdown — attached to the task they belong to."
            />
            <Feature
              icon={<Search className="size-4" />}
              title="Research"
              body="Gemini-powered deep research reports, saved and searchable."
            />
            <Feature
              icon={<Image className="size-4" />}
              title="Media studio"
              body="AI image generation, batch runs, and research-to-post."
            />
            <Feature
              icon={<Receipt className="size-4" />}
              title="Expenses"
              body="OCR receipt scanning, submission, and admin approval."
            />
          </div>
        </div>
      </section>

      <footer className="glass-header">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 h-12 flex items-center justify-between text-xs text-white/40">
          <span className="font-mono">© LAMS · internal build</span>
          <span className="font-mono">v0.1.0</span>
        </div>
      </footer>
    </main>
  );
}

function Feature({
  icon,
  title,
  body,
}: {
  icon: React.ReactNode;
  title: string;
  body: string;
}) {
  return (
    <div className="glass-panel rounded-xl p-5">
      <div className="flex items-center gap-2 mb-2">
        <span className="text-[var(--color-brand-300)]">{icon}</span>
        <span className="text-xs font-mono uppercase tracking-widest text-white/80">
          {title}
        </span>
      </div>
      <p className="text-sm text-white/50 leading-relaxed">{body}</p>
    </div>
  );
}
