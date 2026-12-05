import type { NextRequest } from "next/server";
import { getTreeById } from "@/lib/data";
import { ok, fail } from "@/lib/response";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const tree = await getTreeById(params.id);
    if (!tree) return fail("Tree not found.", 404);
    return ok(tree);
  } catch (error) {
    return fail(
      error instanceof Error ? error.message : "Could not load the tree.",
      400,
    );
  }
}
