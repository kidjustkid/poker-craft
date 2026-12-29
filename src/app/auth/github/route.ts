import { authOrigin } from "@/lib/auth-env";
import { randomBytes } from "node:crypto";
import { type NextRequest, NextResponse } from "next/server";
import {
  authorizationUrl,
  OAUTH_STATE_COOKIE,
  OAUTH_STATE_MAX_AGE_SECONDS,
} from "@/lib/github-oauth";
import { sessionCookieOptions } from "@/lib/session";

export function GET(request: NextRequest) {
  const state = randomBytes(32).toString("base64url");
  const verifier = randomBytes(32).toString("base64url");
  const origin = authOrigin(request);
  let url;
  try {
    url = authorizationUrl(origin, state, verifier);
  } catch {
    return NextResponse.redirect(new URL("/login?error=config", origin));
  }
  const response = NextResponse.redirect(url);
  response.headers.set("Cache-Control", "no-store");
  response.cookies.set(
    OAUTH_STATE_COOKIE,
    state + "." + verifier,
    sessionCookieOptions(OAUTH_STATE_MAX_AGE_SECONDS),
  );
  return response;
}
