import Link from "next/link";
import { LogIn, ShieldCheck } from "lucide-react";

import { genericAuthFailureMessage } from "@/lib/auth/errors";

import { loginAction } from "../actions";

type LoginPageProps = {
  searchParams?: Promise<{
    error?: string;
  }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const hasError = Boolean(params?.error);

  return (
    <main className="lf-app">
      <section className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-6 py-10">
        <div className="lf-panel p-6 shadow-2xl">
          <Link href="/" className="mb-8 flex items-center gap-3">
            <span className="lf-brand-mark" aria-hidden="true" />
            <span className="text-xl font-bold text-white">
              LearnFlow <span className="text-[#16a34a]">Engine</span>
            </span>
          </Link>

          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="lf-micro-label">Secure workspace</p>
              <h1 className="mt-2 text-2xl font-bold tracking-normal text-white">Sign in</h1>
            </div>
            <ShieldCheck className="h-5 w-5 text-[#4ade80]" aria-hidden="true" />
          </div>

          {hasError ? (
            <p className="mt-5 rounded-xl border border-red-500/30 bg-red-950/20 px-3 py-2 text-sm text-red-300">
              {genericAuthFailureMessage}
            </p>
          ) : null}

          <form action={loginAction} className="mt-6 flex flex-col gap-4">
            <label className="flex flex-col gap-2 text-sm font-semibold text-gray-200">
              Email
              <input
                className="lf-input"
                name="email"
                type="email"
                autoComplete="email"
                required
              />
            </label>

            <label className="flex flex-col gap-2 text-sm font-semibold text-gray-200">
              Password
              <input
                className="lf-input"
                name="password"
                type="password"
                autoComplete="current-password"
                required
              />
            </label>

            <button
              className="lf-button-primary mt-2 w-full"
              type="submit"
            >
              <LogIn className="h-4 w-4" aria-hidden="true" />
              Sign in
            </button>
          </form>

          <p className="mt-5 text-sm text-[#9ca3af]">
            Need access?{" "}
            <Link className="font-semibold text-[#4ade80] hover:text-white" href="/register">
              Create an account
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}
