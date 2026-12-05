import type { NextRequest } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { buyItem, listItems } from "@/lib/data";
import { getJson } from "@/lib/api-helpers";
import { ok, fail } from "@/lib/response";
import { buySchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const items = await listItems();
    return ok(items);
  } catch (error) {
    return fail(
      error instanceof Error ? error.message : "Could not load the shop.",
      400,
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSessionUser();
    if (!session) return fail("Please sign in to continue.", 401);
    const body = await getJson(req);
    const parsed = buySchema.safeParse(body);
    if (!parsed.success) {
      return fail(parsed.error.issues.map((i) => i.message).join("; "), 400);
    }
    const result = await buyItem(session.id, parsed.data.itemKey);
    return ok(result, "Item purchased.");
  } catch (error) {
    return fail(
      error instanceof Error ? error.message : "Could not buy the item.",
      400,
    );
  }
}
