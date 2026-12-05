import { cookies } from "next/headers";
import {
  COOKIE_NAME,
  sessionCookieOptions,
  signToken,
  type SessionUser,
} from "@/lib/auth";
import { createGuestUser } from "@/lib/data";
import { ok, fail } from "@/lib/response";

export const dynamic = "force-dynamic";

function publicUser(user: unknown) {
  const copy = { ...(user as Record<string, unknown>) };
  delete copy.passwordHash;
  return copy;
}

/**
 * POST /api/auth/guest — start playing instantly, no login. Creates a guest
 * player (random id, starter seeds) and sets the session cookie, exactly
 * like registration but with no email or password.
 */
export async function POST() {
  try {
    const user = await createGuestUser();
    const token = signToken(user as unknown as SessionUser);
    cookies().set(COOKIE_NAME, token, sessionCookieOptions());
    return ok(publicUser(user), "Welcome to your desert!");
  } catch (error) {
    return fail(
      error instanceof Error ? error.message : "Could not start the game.",
      400,
    );
  }
}
