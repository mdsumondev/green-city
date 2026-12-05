import type { NextRequest } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { createFamily, listFamilies } from "@/lib/data";
import { getJson } from "@/lib/api-helpers";
import { ok, fail } from "@/lib/response";
import { familyCreateSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const families = await listFamilies();
    return ok(families);
  } catch (error) {
    return fail(
      error instanceof Error ? error.message : "Could not load families.",
      400,
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSessionUser();
    if (!session) return fail("Please sign in to continue.", 401);
    const body = await getJson(req);
    const parsed = familyCreateSchema.safeParse(body);
    if (!parsed.success) {
      return fail(parsed.error.issues.map((i) => i.message).join("; "), 400);
    }
    const family = await createFamily(
      session.id,
      parsed.data.name,
      parsed.data.description ?? "",
    );
    return ok(family, "Family created.");
  } catch (error) {
    return fail(
      error instanceof Error ? error.message : "Could not create the family.",
      400,
    );
  }
}
