import { z } from "zod";

const authEnvSchema = z.object({
  GITHUB_CLIENT_ID: z.string().min(1),
  GITHUB_CLIENT_SECRET: z.string().min(1),
  AUTH_SECRET: z.string().min(32),
  ALLOWED_GITHUB_USER_IDS: z
    .string()
    .min(1)
    .transform((value) => value.split(",").map((id) => Number(id.trim())))
    .pipe(z.array(z.number().int().positive())),
});

export type AuthEnv = z.infer<typeof authEnvSchema>;

export function getAuthEnv(): AuthEnv {
  return authEnvSchema.parse(process.env);
}

import type { NextRequest } from "next/server";

// NextURL normalizes 127.0.0.1 to localhost. OAuth and cookies distinguish them.
export function authOrigin(request: NextRequest) {
  const host = request.headers.get("host");
  if (host && /^127\.0\.0\.1(:\d+)?$/.test(host)) {
    return request.nextUrl.protocol + "//" + host;
  }
  return request.nextUrl.origin;
}
