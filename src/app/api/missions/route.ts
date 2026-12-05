import type { NextRequest } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { joinMission, listMissions } from "@/lib/data";
import { getJson } from "@/lib/api-helpers";
import { ok, fail } from "@/lib/response";
import { missionJoinSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const missions = await listMissions();
    return ok(missions);
  } catch (error) {
    return fail(
      error instanceof Error ? error.message : "Could not load missions.",
      400,
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSessionUser();
    if (!session) return fail("Please sign in to continue.", 401);
    const body = await getJson(req);
    const parsed = missionJoinSchema.safeParse(body);
    if (!parsed.success) {
      return fail(parsed.error.issues.map((i) => i.message).join("; "), 400);
    }
    const result = await joinMission(session.id, parsed.data.missionId);
    return ok(result, "Mission joined.");
  } catch (error) {
    return fail(
      error instanceof Error ? error.message : "Could not join the mission.",
      400,
    );
  }
}
