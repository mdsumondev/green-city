import type { NextRequest } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { markNotificationRead } from "@/lib/data";
import { ok, fail } from "@/lib/response";

export const dynamic = "force-dynamic";

export async function POST(
  _req: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const session = await getSessionUser();
    if (!session) return fail("Please sign in to continue.", 401);
    const result = await markNotificationRead(session.id, params.id);
    return ok(result, "Notification marked as read.");
  } catch (error) {
    return fail(
      error instanceof Error
        ? error.message
        : "Could not mark the notification as read.",
      400,
    );
  }
}
