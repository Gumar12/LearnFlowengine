import "server-only";

import { redirect } from "next/navigation";

import { AuthError } from "./errors";
import { requireCurrentUser } from "./session";

function isUnauthorizedError(error: unknown) {
  return (
    error instanceof AuthError ||
    (typeof error === "object" &&
      error !== null &&
      (error as { code?: unknown; status?: unknown }).code === "UNAUTHORIZED" &&
      (error as { status?: unknown }).status === 401)
  );
}

function safeNextPath(nextPath: string) {
  if (!nextPath.startsWith("/") || nextPath.startsWith("//")) {
    return "/";
  }

  try {
    const parsed = new URL(nextPath, "http://learnflow.local");

    if (parsed.origin !== "http://learnflow.local") {
      return "/";
    }

    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return "/";
  }
}

export async function requireCurrentUserForPage(nextPath: string) {
  try {
    return await requireCurrentUser();
  } catch (error) {
    if (isUnauthorizedError(error)) {
      redirect(`/login?next=${encodeURIComponent(safeNextPath(nextPath))}`);
    }

    throw error;
  }
}
