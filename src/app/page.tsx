import Link from "next/link";
import { Activity, ArrowRight, BookOpenCheck, Database, LogIn, PlusCircle, RotateCw, ShieldCheck, Sparkles } from "lucide-react";

import { getCurrentUser } from "@/lib/auth/session";
import { listDecksForUser } from "@/lib/db/decks";

export default async function Home() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <main className="lf-app">
        <header className="lf-header px-5 sm:px-8">
          <div className="mx-auto flex h-[72px] w-full max-w-6xl items-center justify-between gap-4">
            <Link href="/" className="flex items-center gap-3">
              <span className="lf-brand-mark" aria-hidden="true" />
              <span className="text-xl font-bold text-white sm:text-2xl">
                LearnFlow <span className="text-[#16a34a]">Engine</span>
              </span>
            </Link>
            <nav className="lf-nav-pill scrollbar-none max-w-[56vw] overflow-x-auto" aria-label="Authentication">
              <Link href="/login" className="lf-pill-link" data-active="true">
                <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                Log in
              </Link>
              <Link href="/register" className="lf-pill-link">
                Register
              </Link>
            </nav>
          </div>
        </header>

        <section className="mx-auto flex min-h-[calc(100vh-72px)] w-full max-w-6xl flex-col justify-center gap-8 px-6 py-12">
          <div className="max-w-3xl">
            <p className="lf-micro-label">Adaptive learning cockpit</p>
            <h1 className="mt-4 max-w-2xl text-4xl font-bold leading-tight text-white sm:text-5xl">
              Technical study decks with real review state.
            </h1>
            <p className="mt-5 max-w-2xl text-sm leading-7 text-[#9ca3af] sm:text-base">
              Sign in to generate decks from source material, inspect card assets, queue images, and run spaced repetition reviews.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-[1.2fr_0.8fr]">
            <div className="lf-panel p-5 sm:p-6">
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="lf-stat-card">
                  <Sparkles className="h-5 w-5 text-[#4ade80]" aria-hidden="true" />
                  <p className="mt-3 lf-micro-label">Generate</p>
                  <p className="mt-1 text-xs leading-5 text-[#9ca3af]">Profile source text and create safe card content.</p>
                </div>
                <div className="lf-stat-card">
                  <Database className="h-5 w-5 text-[#4ade80]" aria-hidden="true" />
                  <p className="mt-3 lf-micro-label">Persist</p>
                  <p className="mt-1 text-xs leading-5 text-[#9ca3af]">Use scoped Prisma-backed decks and review state.</p>
                </div>
                <div className="lf-stat-card">
                  <ShieldCheck className="h-5 w-5 text-[#4ade80]" aria-hidden="true" />
                  <p className="mt-3 lf-micro-label">Review</p>
                  <p className="mt-1 text-xs leading-5 text-[#9ca3af]">Study terminal, code, quiz, and flashcard templates.</p>
                </div>
              </div>
            </div>

            <div className="lf-panel flex flex-col justify-between gap-5 p-5 sm:p-6">
              <div>
                <p className="lf-tag">Session required</p>
                <h2 className="mt-4 text-xl font-bold text-white">Open your learning workspace</h2>
                <p className="mt-2 text-sm leading-6 text-[#9ca3af]">Authenticated users keep generated decks and reviews attached to their account.</p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link href="/login" className="lf-button-primary">
                  <LogIn className="h-4 w-4" aria-hidden="true" />
                  Log in
                </Link>
                <Link href="/register" className="lf-button-secondary">
                  Create account
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>
    );
  }

  const decks = await listDecksForUser(user.id);
  const totalCards = decks.reduce((sum, deck) => sum + deck.cardCount, 0);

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
            <Link href="/" className="lf-pill-link" data-active="true">
              Decks
            </Link>
            <Link href="/decks/new" className="lf-pill-link">
              Create
            </Link>
            <Link href="/review" className="lf-pill-link">
              Review
            </Link>
          </nav>

          <div className="hidden text-right sm:block">
            <div className="lf-micro-label text-[#9ca3af]">Signed in</div>
            <div className="max-w-40 truncate text-xs font-bold text-[#4ade80]">{user.email}</div>
          </div>
        </div>
        </header>

      <section className="lf-shell space-y-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="lf-micro-label">Operational dashboard</p>
            <h1 className="mt-2 text-3xl font-bold leading-tight text-white sm:text-4xl">Deck dashboard</h1>
            <p className="mt-2 text-sm text-[#9ca3af] sm:hidden">Signed in as {user.email}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/decks/new" className="lf-button-primary">
              <PlusCircle className="h-4 w-4" aria-hidden="true" />
              Create deck
            </Link>
            <Link href="/review" className="lf-button-secondary">
              <RotateCw className="h-4 w-4" aria-hidden="true" />
              Start review
            </Link>
          </div>
        </div>

        <section className="grid gap-4 md:grid-cols-3">
          <div className="lf-stat-card">
            <p className="lf-micro-label">Saved decks</p>
            <p className="mt-2 text-3xl font-bold text-white">{decks.length}</p>
          </div>
          <div className="lf-stat-card">
            <p className="lf-micro-label">Cards indexed</p>
            <p className="mt-2 text-3xl font-bold text-white">{totalCards}</p>
          </div>
          <div className="lf-stat-card">
            <p className="lf-micro-label">Workspace</p>
            <p className="mt-2 flex items-center gap-2 text-sm font-semibold text-[#4ade80]">
              <Activity className="h-4 w-4" aria-hidden="true" />
              Ready
            </p>
          </div>
        </section>

        <section className="lf-panel p-5 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="lf-micro-label">Decks</p>
              <h2 className="mt-2 text-xl font-bold text-white">Your decks</h2>
              <p className="mt-1 text-sm text-[#9ca3af]">{decks.length} saved decks</p>
            </div>
            <BookOpenCheck className="h-6 w-6 text-[#4ade80]" aria-hidden="true" />
          </div>

          {decks.length === 0 ? (
            <div className="mt-8 rounded-xl border border-dashed border-[#052e16] bg-[#06080a]/60 p-8 text-center">
              <BookOpenCheck className="mx-auto h-9 w-9 text-[#16a34a]" aria-hidden="true" />
              <h3 className="mt-4 text-lg font-bold text-white">No decks yet</h3>
              <p className="mt-2 text-sm text-[#9ca3af]">Create a deck from source material to start reviewing.</p>
              <Link href="/decks/new" className="lf-button-primary mt-5">
                Create your first deck
              </Link>
            </div>
          ) : (
            <div className="mt-6 grid gap-5 md:grid-cols-2">
              {decks.map((deck) => (
                <article
                  key={deck.id}
                  className="group flex min-h-56 flex-col justify-between rounded-xl border border-[#052e16] bg-[#0b0f12] p-5 shadow-2xl transition hover:border-[#16a34a]"
                >
                  <div>
                    <div className="mb-4 flex items-center justify-between gap-3">
                      <span className="lf-tag">Deck</span>
                      <span className="rounded-full border border-[#16a34a]/10 bg-[#052e16]/30 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#4ade80]">
                        Active
                      </span>
                    </div>
                    <h3 className="text-lg font-bold text-gray-100 transition group-hover:text-[#4ade80]">{deck.title}</h3>
                    <p className="mt-2 max-w-3xl text-xs leading-6 text-[#9ca3af]">{deck.description}</p>
                    <div className="mt-5 flex items-center gap-4 border-t border-[#052e16] pt-4 text-[10px] font-mono text-[#9ca3af]">
                      <span className="flex items-center gap-1.5">
                        <BookOpenCheck className="h-3.5 w-3.5 text-[#16a34a]" aria-hidden="true" />
                        {deck.cardCount} cards
                      </span>
                      <span className="flex items-center gap-1.5">
                        <ShieldCheck className="h-3.5 w-3.5 text-[#16a34a]" aria-hidden="true" />
                        Scoped
                      </span>
                    </div>
                  </div>
                  <div className="mt-6 flex gap-2.5">
                    <Link href={`/decks/${deck.id}`} className="lf-button-secondary flex-1">
                      Open deck
                    </Link>
                    <Link href="/review" className="lf-button-primary flex-1">
                      Review
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </section>
    </main>
  );
}
