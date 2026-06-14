import React from "react";
import Link from "next/link";
import { BookOpenCheck, FlaskConical, PlusCircle, RotateCw } from "lucide-react";
import type { ReactNode } from "react";

type ProtectedAppShellProps = {
  active: "dashboard" | "create" | "review" | "playground";
  children: ReactNode;
  userEmail?: string;
};

const navItems = [
  {
    key: "dashboard",
    href: "/",
    label: "Decks",
    icon: BookOpenCheck
  },
  {
    key: "create",
    href: "/decks/new",
    label: "Create",
    icon: PlusCircle
  },
  {
    key: "review",
    href: "/review",
    label: "Review",
    icon: RotateCw
  },
  {
    key: "playground",
    href: "/playground/cards",
    label: "Playground",
    icon: FlaskConical
  }
] as const;

export function ProtectedAppShell({ active, children, userEmail }: ProtectedAppShellProps) {
  return (
    <main className="lf-app">
      <header className="lf-header px-5 sm:px-8">
        <div className="mx-auto flex h-[72px] w-full max-w-6xl items-center justify-between gap-4">
          <Link href="/" className="flex min-w-0 items-center gap-3">
            <span className="lf-brand-mark" aria-hidden="true" />
            <span className="truncate text-xl font-bold text-white sm:text-2xl">
              LearnFlow <span className="text-[#16a34a]">Engine</span>
            </span>
          </Link>

          <nav className="lf-nav-pill scrollbar-none max-w-[58vw] overflow-x-auto" aria-label="Workspace">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = active === item.key;

              return (
                <Link
                  key={item.key}
                  href={item.href}
                  className="lf-pill-link"
                  data-active={isActive ? "true" : undefined}
                  aria-current={isActive ? "page" : undefined}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {userEmail ? (
            <div className="lf-header-user hidden sm:block">
              <div className="lf-micro-label text-[#9ca3af]">Signed in</div>
              <div className="max-w-40 truncate text-xs font-bold text-[#4ade80]">{userEmail}</div>
            </div>
          ) : null}
        </div>
      </header>

      <section className="lf-shell">{children}</section>
    </main>
  );
}
