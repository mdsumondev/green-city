import { listRegions } from "@/lib/data";
import { ok, fail } from "@/lib/response";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const regions = await listRegions();
    return ok(regions);
  } catch (error) {
    return fail(
      error instanceof Error ? error.message : "Could not load regions.",
      400,
    );
  }
}
