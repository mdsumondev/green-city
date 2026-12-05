import { getStats } from "@/lib/data";
import { ok, fail } from "@/lib/response";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const stats = await getStats();
    return ok(stats);
  } catch (error) {
    return fail(
      error instanceof Error ? error.message : "Could not load stats.",
      400,
    );
  }
}
