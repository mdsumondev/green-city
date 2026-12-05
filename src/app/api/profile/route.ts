import type { NextRequest } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getUserById, updateCharacter } from "@/lib/data";
import { getJson } from "@/lib/api-helpers";
import { ok, fail } from "@/lib/response";
import { characterSchema } from "@/lib/validators";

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

export async function PATCH(req: NextRequest) {
  try {
    const session = await getSessionUser();
    if (!session) return fail("Please sign in to continue.", 401);
    const body = await getJson(req);
    const parsed = characterSchema.safeParse(body);
    if (!parsed.success) {
      return fail(parsed.error.issues.map((i) => i.message).join("; "), 400);
    }
    const updated = await updateCharacter(session.id, parsed.data);
    return ok(publicUser(updated), "Character updated.");
  } catch (error) {
    return fail(
      error instanceof Error
        ? error.message
        : "Could not update your character.",
      400,
    );
  }
}
