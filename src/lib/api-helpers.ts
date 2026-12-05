// Green City — small helpers shared by API routes.

import { getSessionUser } from "./auth";

export { getSessionUser };

export function getSessionUserId(): string | null {
  return getSessionUser()?.id ?? null;
}

/** Parse a JSON request body. Returns {} when the body is empty or invalid. */
export async function getJson(req: Request): Promise<Record<string, unknown>> {
  try {
    const text = await req.text();
    if (!text.trim()) return {};
    const parsed: unknown = JSON.parse(text);
    if (typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
    return {};
  } catch {
    return {};
  }
}

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

/** Parse and clamp ?page=&limit= query params. */
export function parsePagination(searchParams: URLSearchParams): { page: number; limit: number } {
  const rawPage = Number.parseInt(searchParams.get("page") ?? "", 10);
  const rawLimit = Number.parseInt(searchParams.get("limit") ?? "", 10);
  const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : DEFAULT_PAGE;
  const limit =
    Number.isFinite(rawLimit) && rawLimit > 0
      ? Math.min(rawLimit, MAX_LIMIT)
      : DEFAULT_LIMIT;
  return { page, limit };
}
