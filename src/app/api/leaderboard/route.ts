import type { NextRequest } from "next/server";
import { getLeaderboard } from "@/lib/data";
import { ok, fail } from "@/lib/response";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const raw = req.nextUrl.searchParams.get("limit");
    const parsed = raw === null ? 20 : Number(raw);
    const limit = Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : 20;
    const board = await getLeaderboard(limit);
    return ok(board);
  } catch (error) {
    return fail(
      error instanceof Error ? error.message : "Could not load leaderboard.",
      400,
    );
  }
}
