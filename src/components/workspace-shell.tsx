"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";
import { signOut } from "@/lib/auth/actions";
import type { SessionProfile } from "@/lib/auth/session";
import { LogOut, Menu, X } from "lucide-react";
import { SlidePanel } from "@/components/motion";

type NavItem = {
  href: string;
  label: string;
  icon: React.ReactNode;
};

export function WorkspaceShell({
  profile,
  nav,
  children,
  title,
}: {
  profile: SessionProfile;
  nav: NavItem[];
  children: React.ReactNode;
  title: string;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  // Lock body scroll when mobile menu is open
  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  // Close menu on route change
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const initials = (profile.full_name ?? profile.email)
    .split(/[\s@._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase())
    .join("");

  const SidebarBody = (
    <>
      {/* Logo / brand */}
      <div className="h-14 px-4 flex items-center justify-between gap-2 border-b border-white/10 shrink-0">
        <div className="flex items-center gap-2.5">
          <span className="inline-block size-2.5 rounded-full bg-[var(--color-brand-400)] shadow-[0_0_8px_var(--color-brand-400)]" />
          <span className="font-mono text-sm tracking-tight text-white/80">
            iglp / workspace
          </span>
        </div>
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Close menu"
          className="md:hidden p-2 -mr-1 rounded-md text-white/50 hover:text-white active:bg-white/10 transition-colors"
        >
          <X className="size-5" />
        </button>
      </div>

      {/* Nav links */}
      <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto overscroll-contain">
        {nav.map((item) => {
          const isRoot = item.href === "/app" || item.href === "/admin";
          const active = isRoot
            ? pathname === item.href
            : pathname === item.href || pathname?.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-md text-sm transition-colors min-h-[44px] ${
                active
                  ? "bg-white/15 text-white font-medium"
                  : "text-white/60 hover:bg-white/10 hover:text-white/90 active:bg-white/20"
              }`}
            >
              <span
                className={`shrink-0 ${
                  active ? "text-[var(--color-brand-300)]" : "text-white/45"
                }`}
              >
                {item.icon}
              </span>
              {item.label}
              {active && (
                <span className="ml-auto w-1 h-4 rounded-full bg-[var(--color-brand-400)]" />
              )}
            </Link>
          );
        })}
      </nav>

      {/* User footer */}
      <div className="p-3 border-t border-white/10 shrink-0">
        <div className="flex items-center gap-2.5 px-2 py-2 rounded-md">
          <div className="size-8 rounded-full bg-[var(--color-brand-500)]/20 text-[var(--color-brand-300)] grid place-items-center text-xs font-mono font-medium border border-white/10 shrink-0">
            {initials || "??"}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium truncate text-white/85">
              {profile.full_name ?? profile.email}
            </p>
            <p className="text-[10px] uppercase tracking-wider font-mono text-white/45 truncate">
              {profile.role}
              {profile.department ? ` · ${profile.department}` : ""}
            </p>
          </div>
          <form action={signOut}>
            <button
              type="submit"
              aria-label="Sign out"
              className="text-white/40 hover:text-white/80 active:text-white transition-colors p-2 -mr-1 rounded-md"
            >
              <LogOut className="size-4" />
            </button>
          </form>
        </div>
      </div>
    </>
  );

  return (
    <div className="min-h-screen flex" style={{ minHeight: "100dvh" }}>
      {/* Desktop sidebar */}
      <aside className="hidden md:flex flex-col w-60 shrink-0 glass-sidebar">
        {SidebarBody}
      </aside>

      {/* Mobile slide-over */}
      <SlidePanel open={open} onClose={() => setOpen(false)}>
        {SidebarBody}
      </SlidePanel>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Topbar */}
        <header
          className="h-14 px-4 md:px-6 glass-header flex items-center gap-3 shrink-0"
          style={{ paddingTop: "env(safe-area-inset-top)" }}
        >
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Open menu"
            className="md:hidden p-2 -ml-2 rounded-md text-white/60 hover:text-white active:bg-white/10 transition-colors"
          >
            <Menu className="size-5" />
          </button>
          <h1 className="text-sm font-medium text-white/75 truncate">
            {title}
          </h1>
        </header>

        {/* Page content */}
        <main
          className="flex-1 p-4 md:p-8 overflow-y-auto overscroll-y-contain"
          style={{ paddingBottom: "max(2rem, env(safe-area-inset-bottom))" }}
        >
          {children}
        </main>
      </div>
    </div>
  );
}
