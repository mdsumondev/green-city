import type { NextRequest } from "next/server";
import { getRegionProgress } from "@/lib/data";
import { ok, fail } from "@/lib/response";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  { params }: { params: { division: string } },
) {
  try {
    const progress = await getRegionProgress(
      decodeURIComponent(params.division),
    );
    if (!progress) return fail("Region not found.", 404);
    return ok(progress);
  } catch (error) {
    return fail(
      error instanceof Error
        ? error.message
        : "Could not load region progress.",
      400,
    );
  }
}
