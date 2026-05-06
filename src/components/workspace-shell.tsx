"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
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

  const initials = (profile.full_name ?? profile.email)
    .split(/[\s@._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase())
    .join("");

  const SidebarBody = (
    <>
      <div className="h-14 px-4 flex items-center justify-between gap-2 border-b border-white/10">
        <div className="flex items-center gap-2">
          <span className="inline-block size-2.5 rounded-full bg-[var(--color-brand-400)] shadow-[0_0_8px_var(--color-brand-400)]" />
          <span className="font-mono text-sm tracking-tight text-white/80">
            iglp / workspace
          </span>
        </div>
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Close menu"
          className="md:hidden p-1 text-white/40 hover:text-white/80"
        >
          <X className="size-4" />
        </button>
      </div>

      <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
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
              className={`flex items-center gap-2.5 px-3 py-2 rounded-md text-sm transition-colors ${
                active
                  ? "bg-white/15 text-white"
                  : "text-white/55 hover:bg-white/10 hover:text-white/85"
              }`}
            >
              <span
                className={
                  active ? "text-[var(--color-brand-300)]" : "text-white/40"
                }
              >
                {item.icon}
              </span>
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="p-3 border-t border-white/10">
        <div className="flex items-center gap-2.5 px-2 py-2 rounded-md">
          <div className="size-8 rounded-full bg-[var(--color-brand-500)]/20 text-[var(--color-brand-300)] grid place-items-center text-xs font-mono font-medium border border-white/10">
            {initials || "??"}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium truncate text-white/80">
              {profile.full_name ?? profile.email}
            </p>
            <p className="text-[10px] uppercase tracking-wider font-mono text-white/40">
              {profile.role}
              {profile.department ? ` · ${profile.department}` : ""}
            </p>
          </div>
          <form action={signOut}>
            <button
              type="submit"
              aria-label="Sign out"
              className="text-white/35 hover:text-white/70 transition-colors p-1"
            >
              <LogOut className="size-3.5" />
            </button>
          </form>
        </div>
      </div>
    </>
  );

  return (
    <div className="min-h-screen flex">
      <aside className="hidden md:flex flex-col w-60 shrink-0 glass-sidebar">
        {SidebarBody}
      </aside>

      <SlidePanel open={open} onClose={() => setOpen(false)}>
        {SidebarBody}
      </SlidePanel>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 px-4 md:px-6 glass-header flex items-center gap-3">
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Open menu"
            className="md:hidden p-1 -ml-1 text-white/50 hover:text-white/80"
          >
            <Menu className="size-5" />
          </button>
          <h1 className="text-sm font-medium text-white/75 truncate">{title}</h1>
        </header>
        <main className="flex-1 p-4 md:p-8 overflow-y-auto">{children}</main>
      </div>
    </div>
  );
}
