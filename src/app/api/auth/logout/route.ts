import { cookies } from "next/headers";
import { COOKIE_NAME, sessionCookieOptions } from "@/lib/auth";
import { ok, fail } from "@/lib/response";

export const dynamic = "force-dynamic";

export async function POST() {
  try {
    cookies().set(COOKIE_NAME, "", { ...sessionCookieOptions(), maxAge: 0 });
    return ok(null, "Signed out.");
  } catch (error) {
    return fail(
      error instanceof Error ? error.message : "Could not sign you out.",
      400,
    );
  }
}
