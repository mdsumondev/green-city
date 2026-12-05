import { getSessionUser } from "@/lib/auth";
import { getNotifications } from "@/lib/data";
import { ok, fail } from "@/lib/response";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await getSessionUser();
    if (!session) return fail("Please sign in to continue.", 401);
    const notifications = await getNotifications(session.id);
    return ok(notifications);
  } catch (error) {
    return fail(
      error instanceof Error
        ? error.message
        : "Could not load notifications.",
      400,
    );
  }
}
