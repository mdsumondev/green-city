// Green City — password hashing, JWT sessions, and auth guards.

import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { cookies } from "next/headers";

export const COOKIE_NAME = "gc_session";

// DEV ONLY fallback. Production MUST set JWT_SECRET (see .env.example).
const JWT_SECRET = process.env.JWT_SECRET || "green-city-dev-secret-change-me";

const TOKEN_TTL_SECONDS = 7 * 24 * 3600;

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: "user" | "moderator" | "admin";
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function signToken(user: SessionUser): string {
  return jwt.sign(
    { id: user.id, name: user.name, email: user.email, role: user.role },
    JWT_SECRET,
    { expiresIn: "7d" }
  );
}

export function verifyToken(token: string): SessionUser | null {
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    if (typeof decoded !== "object" || decoded === null) return null;
    const { id, name, email, role } = decoded as Record<string, unknown>;
    if (
      typeof id !== "string" ||
      typeof name !== "string" ||
      typeof email !== "string" ||
      (role !== "user" && role !== "moderator" && role !== "admin")
    ) {
      return null;
    }
    return { id, name, email, role };
  } catch {
    return null;
  }
}

/** Read the session user from the `gc_session` cookie. Null when absent/invalid. */
export function getSessionUser(): SessionUser | null {
  const token = cookies().get(COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyToken(token);
}

/** Throw Error("Unauthorized") when there is no valid session. */
export function requireAuth(): SessionUser {
  const user = getSessionUser();
  if (!user) throw new Error("Unauthorized");
  return user;
}

/** Throw when there is no session, or the session user is not an admin. */
export function requireAdmin(): SessionUser {
  const user = requireAuth();
  if (user.role !== "admin") throw new Error("Unauthorized");
  return user;
}

/** Cookie options for the session cookie (use with NextResponse cookies). */
export function sessionCookieOptions(): {
  httpOnly: boolean;
  sameSite: "lax";
  secure: boolean;
  path: string;
  maxAge: number;
} {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: TOKEN_TTL_SECONDS,
  };
}
