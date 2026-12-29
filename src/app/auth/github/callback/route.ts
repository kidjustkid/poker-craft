import { authOrigin } from "@/lib/auth-env";
import { type NextRequest, NextResponse } from "next/server";
import { getAuthEnv } from "@/lib/auth-env";
import {
  fetchGitHubUser,
  OAUTH_STATE_COOKIE,
} from "@/lib/github-oauth";
import {
  createSessionToken,
  SESSION_COOKIE,
  SESSION_MAX_AGE_SECONDS,
  sessionCookieOptions,
} from "@/lib/session";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const origin = authOrigin(request);
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const [expectedState, verifier] = request.cookies.get(OAUTH_STATE_COOKIE)?.value.split(".") ?? [];

  if (!code || !verifier || !state || state !== expectedState) {
    return redirectToLogin(origin, "state");
  }

  let user;
  try {
    user = await fetchGitHubUser(origin, code, verifier);
  } catch {
    return redirectToLogin(origin, "github");
  }

  if (!getAuthEnv().ALLOWED_GITHUB_USER_IDS.includes(user.id)) {
    return redirectToLogin(origin, "forbidden");
  }

  const token = await createSessionToken({
    githubUserId: user.id,
    login: user.login,
    avatarUrl: user.avatar_url,
  });

  const response = NextResponse.redirect(new URL("/", origin));
  response.cookies.set(
    SESSION_COOKIE,
    token,
    sessionCookieOptions(SESSION_MAX_AGE_SECONDS),
  );
  response.cookies.delete(OAUTH_STATE_COOKIE);
  return response;
}

function redirectToLogin(origin: string, error: string) {
  const response = NextResponse.redirect(
    new URL(`/login?error=${error}`, origin),
  );
  response.cookies.delete(OAUTH_STATE_COOKIE);
  return response;
}
