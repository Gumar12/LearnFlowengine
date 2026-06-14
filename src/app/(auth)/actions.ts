"use server";

import { redirect } from "next/navigation";

import { hashPassword, verifyPassword } from "../../lib/auth/password";
import { setSessionCookie } from "../../lib/auth/session";
import { prisma } from "../../lib/db/prisma";

const authFailureRedirect = "/login?error=invalid_credentials";
const registerFailureRedirect = "/register?error=invalid_credentials";
const successRedirect = "/";

function getStringField(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function isDuplicateEmailError(error: unknown): boolean {
  if (!error || typeof error !== "object" || !("code" in error)) {
    return false;
  }

  const prismaError = error as { code?: unknown; meta?: { target?: unknown } };

  if (prismaError.code !== "P2002") {
    return false;
  }

  const target = prismaError.meta?.target;
  return !Array.isArray(target) || target.includes("email");
}

export async function loginAction(formData: FormData): Promise<never> {
  const email = normalizeEmail(getStringField(formData, "email"));
  const password = getStringField(formData, "password");

  if (!email || !password) {
    redirect(authFailureRedirect);
  }

  const user = await prisma.user.findUnique({
    where: {
      email
    },
    select: {
      id: true,
      email: true,
      password: true
    }
  });

  if (!user || !(await verifyPassword(password, user.password))) {
    redirect(authFailureRedirect);
  }

  await setSessionCookie({
    id: user.id,
    email: user.email
  });

  redirect(successRedirect);
}

export async function registerAction(formData: FormData): Promise<never> {
  const email = normalizeEmail(getStringField(formData, "email"));
  const password = getStringField(formData, "password");

  if (!email || !password || password.length < 8) {
    redirect(registerFailureRedirect);
  }

  const passwordHash = await hashPassword(password);

  let user: { id: string; email: string };

  try {
    user = await prisma.user.create({
      data: {
        email,
        password: passwordHash
      },
      select: {
        id: true,
        email: true
      }
    });
  } catch (error) {
    if (isDuplicateEmailError(error)) {
      redirect(registerFailureRedirect);
    }

    throw error;
  }

  await setSessionCookie({
    id: user.id,
    email: user.email
  });

  redirect(successRedirect);
}
