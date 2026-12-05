import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import {
  COOKIE_NAME,
  sessionCookieOptions,
  signToken,
  type SessionUser,
} from "@/lib/auth";
import { authenticateUser } from "@/lib/data";
import { getJson } from "@/lib/api-helpers";
import { ok, fail } from "@/lib/response";
import { loginSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

function publicUser(user: unknown) {
  const copy = { ...(user as Record<string, unknown>) };
  delete copy.passwordHash;
  return copy;
}

export async function POST(req: NextRequest) {
  try {
    const body = await getJson(req);
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return fail(parsed.error.issues.map((i) => i.message).join("; "), 400);
    }
    const { email, password } = parsed.data;
    const user = await authenticateUser({ email, password });
    const token = signToken(user as unknown as SessionUser);
    cookies().set(COOKIE_NAME, token, sessionCookieOptions());
    return ok(publicUser(user), "Welcome back!");
  } catch (error) {
    return fail(
      error instanceof Error ? error.message : "Could not sign you in.",
      400,
    );
  }
}
