import { jwtVerify, SignJWT } from "jose";
import { cookies } from "next/headers";
import { getAuthEnv } from "@/lib/auth-env";

export const SESSION_COOKIE = "poker_craft_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

export type Session = {
  githubUserId: number;
  login: string;
  avatarUrl: string;
};

export async function createSessionToken(session: Session): Promise<string> {
  return new SignJWT({ login: session.login, avatarUrl: session.avatarUrl })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(session.githubUserId))
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(getSecretKey());
}

export async function verifySessionToken(
  token: string | undefined,
): Promise<Session | null> {
  if (!token) {
    return null;
  }

  try {
    const { payload } = await jwtVerify(token, getSecretKey(), {
      algorithms: ["HS256"],
    });
    const githubUserId = Number(payload.sub);

    // Re-check the allowlist so removing an ID from env revokes existing sessions.
    if (!getAuthEnv().ALLOWED_GITHUB_USER_IDS.includes(githubUserId)) {
      return null;
    }

    return {
      githubUserId,
      login: String(payload.login),
      avatarUrl: String(payload.avatarUrl),
    };
  } catch {
    return null;
  }
}

export async function getSession(): Promise<Session | null> {
  const cookieStore = await cookies();
  return verifySessionToken(cookieStore.get(SESSION_COOKIE)?.value);
}

export function sessionCookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  };
}

function getSecretKey(): Uint8Array {
  return new TextEncoder().encode(getAuthEnv().AUTH_SECRET);
}
