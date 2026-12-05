import type { NextRequest } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { harvestTree } from "@/lib/data";
import { ok, fail } from "@/lib/response";

export const dynamic = "force-dynamic";

export async function POST(
  _req: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const session = await getSessionUser();
    if (!session) return fail("Please sign in to continue.", 401);
    const result = await harvestTree(session.id, params.id);
    return ok(result, "Tree harvested.");
  } catch (error) {
    return fail(
      error instanceof Error ? error.message : "Could not harvest the tree.",
      400,
    );
  }
}
