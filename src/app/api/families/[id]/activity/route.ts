import type { NextRequest } from "next/server";
import { listFamilyActivity } from "@/lib/data";
import { ok, fail } from "@/lib/response";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const activity = await listFamilyActivity(params.id);
    return ok(activity);
  } catch (error) {
    return fail(
      error instanceof Error
        ? error.message
        : "Could not load family activity.",
      400,
    );
  }
}
