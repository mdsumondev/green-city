import type { NextRequest } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { listTrees, plantTree } from "@/lib/data";
import { getJson, parsePagination } from "@/lib/api-helpers";
import { ok, fail } from "@/lib/response";
import { plantSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const searchParams = req.nextUrl.searchParams;
    const { page, limit } = parsePagination(searchParams);
    const ownerId = searchParams.get("ownerId") ?? undefined;
    const regionId = searchParams.get("regionId") ?? undefined;
    const speciesId = searchParams.get("speciesId") ?? undefined;
    const trees = await listTrees({ ownerId, regionId, speciesId, page, limit });
    return ok(trees);
  } catch (error) {
    return fail(
      error instanceof Error ? error.message : "Could not load trees.",
      400,
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSessionUser();
    if (!session) return fail("Please sign in to continue.", 401);
    const body = await getJson(req);
    const parsed = plantSchema.safeParse(body);
    if (!parsed.success) {
      return fail(parsed.error.issues.map((i) => i.message).join("; "), 400);
    }
    const tree = await plantTree(session.id, parsed.data);
    return ok(tree, "Tree planted!");
  } catch (error) {
    return fail(
      error instanceof Error ? error.message : "Could not plant the tree.",
      400,
    );
  }
}
