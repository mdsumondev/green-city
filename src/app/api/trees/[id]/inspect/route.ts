import type { NextRequest } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { careForTree, getTreeById } from "@/lib/data";
import { healthLabel, stageName } from "@/lib/game-engine";
import { ok, fail } from "@/lib/response";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const session = await getSessionUser();
    if (!session) return fail("Please sign in to continue.", 401);
    const tree = await getTreeById(params.id);
    if (!tree) return fail("Tree not found.", 404);
    const view = tree as unknown as { growthStage: number; health: number };
    return ok({
      tree,
      stage: stageName(view.growthStage),
      health: healthLabel(view.health),
    });
  } catch (error) {
    return fail(
      error instanceof Error ? error.message : "Could not inspect the tree.",
      400,
    );
  }
}

export async function POST(
  _req: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const session = await getSessionUser();
    if (!session) return fail("Please sign in to continue.", 401);
    const tree = await careForTree(session.id, params.id, "inspect");
    return ok(tree, "Tree inspected.");
  } catch (error) {
    return fail(
      error instanceof Error ? error.message : "Could not inspect the tree.",
      400,
    );
  }
}
