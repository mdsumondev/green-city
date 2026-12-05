import { getSessionUser } from "@/lib/auth";
import { getInventory } from "@/lib/data";
import { ok, fail } from "@/lib/response";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await getSessionUser();
    if (!session) return fail("Please sign in to continue.", 401);
    const inventory = await getInventory(session.id);
    return ok(inventory);
  } catch (error) {
    return fail(
      error instanceof Error ? error.message : "Could not load inventory.",
      400,
    );
  }
}
