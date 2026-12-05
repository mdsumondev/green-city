import type { NextRequest } from "next/server";
import { getSpeciesById } from "@/lib/data";
import { ok, fail } from "@/lib/response";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const species = await getSpeciesById(params.id);
    if (!species) return fail("Species not found.", 404);
    return ok(species);
  } catch (error) {
    return fail(
      error instanceof Error ? error.message : "Could not load species.",
      400,
    );
  }
}
