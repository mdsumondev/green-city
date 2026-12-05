import { listSpecies } from "@/lib/data";
import { ok, fail } from "@/lib/response";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const species = await listSpecies();
    return ok(species);
  } catch (error) {
    return fail(
      error instanceof Error ? error.message : "Could not load species.",
      400,
    );
  }
}
