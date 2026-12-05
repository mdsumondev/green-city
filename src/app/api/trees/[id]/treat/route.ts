import type { NextRequest } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { treatTree } from "@/lib/data";
import { getJson } from "@/lib/api-helpers";
import { ok, fail } from "@/lib/response";
import { treatSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const session = await getSessionUser();
    if (!session) return fail("Please sign in to continue.", 401);
    const body = await getJson(req);
    const parsed = treatSchema.safeParse(body);
    if (!parsed.success) {
      return fail(parsed.error.issues.map((i) => i.message).join("; "), 400);
    }
    const result = await treatTree(session.id, params.id, parsed.data.medicine);
    return ok(result, "Tree treated.");
  } catch (error) {
    return fail(
      error instanceof Error ? error.message : "Could not treat the tree.",
      400,
    );
  }
}
