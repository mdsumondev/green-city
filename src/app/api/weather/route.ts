import type { NextRequest } from "next/server";
import { getWeather } from "@/lib/data";
import { ok, fail } from "@/lib/response";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const searchParams = req.nextUrl.searchParams;
    const regionId = searchParams.get("regionId") ?? "dhaka";
    const date = searchParams.get("date") ?? undefined;
    const weather = await getWeather(regionId, date);
    return ok(weather);
  } catch (error) {
    return fail(
      error instanceof Error ? error.message : "Could not load weather.",
      400,
    );
  }
}
