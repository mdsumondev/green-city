// Green City — standard API response helpers.

import { NextResponse } from "next/server";

export interface ApiResult<T = unknown> {
  success: boolean;
  message: string;
  data: T | null;
}

export function ok<T>(data: T, message = "OK", status = 200): NextResponse {
  return NextResponse.json(
    { success: true, message, data } satisfies ApiResult<T>,
    { status }
  );
}

export function fail(message: string, status = 400): NextResponse {
  return NextResponse.json(
    { success: false, message, data: null } satisfies ApiResult<null>,
    { status }
  );
}
