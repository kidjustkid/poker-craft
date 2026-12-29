import { createHash } from "node:crypto";
import { z } from "zod";
import { getAuthEnv } from "@/lib/auth-env";

export const OAUTH_STATE_COOKIE = "poker_craft_oauth_state";
export const OAUTH_STATE_MAX_AGE_SECONDS = 600;

export function authorizationUrl(origin: string, state: string, verifier: string) {
  const url = new URL("https://github.com/login/oauth/authorize");
  url.search = new URLSearchParams({
    client_id: getAuthEnv().GITHUB_CLIENT_ID,
    redirect_uri: origin + "/auth/github/callback",
    state,
    code_challenge: createHash("sha256").update(verifier).digest("base64url"),
    code_challenge_method: "S256",
  }).toString();
  return url;
}

export async function fetchGitHubUser(origin: string, code: string, verifier: string) {
  const env = getAuthEnv();
  const response = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: { Accept: "application/json" },
    body: new URLSearchParams({
      client_id: env.GITHUB_CLIENT_ID,
      client_secret: env.GITHUB_CLIENT_SECRET,
      redirect_uri: origin + "/auth/github/callback",
      code_verifier: verifier,
      code,
    }),
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error("OAuth exchange failed");
  const token = z.object({ access_token: z.string().min(1) }).parse(await response.json());
  const profile = await fetch("https://api.github.com/user", {
    headers: { Authorization: "Bearer " + token.access_token },
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
  });
  if (!profile.ok) throw new Error("Profile request failed");
  return z.object({
    id: z.number().int().positive(),
    login: z.string(),
    avatar_url: z.string(),
  }).parse(await profile.json());
}
