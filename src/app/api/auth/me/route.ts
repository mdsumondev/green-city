import { getSessionUser } from "@/lib/auth";
import { getUserById } from "@/lib/data";
import { ok, fail } from "@/lib/response";

export const dynamic = "force-dynamic";

function publicUser(user: unknown) {
  const copy = { ...(user as Record<string, unknown>) };
  delete copy.passwordHash;
  return copy;
}

export async function GET() {
  try {
    const session = await getSessionUser();
    if (!session) return fail("Please sign in to continue.", 401);
    const user = await getUserById(session.id);
    if (!user) return fail("Profile not found.", 404);
    return ok(publicUser(user));
  } catch (error) {
    return fail(
      error instanceof Error ? error.message : "Could not load your profile.",
      400,
    );
  }
}
