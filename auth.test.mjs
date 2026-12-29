import assert from "node:assert/strict";
import { createServer } from "node:http";
import { once } from "node:events";
import { createHash, randomBytes } from "node:crypto";
import test from "node:test";

test("GitHub login, access control and logout", async (t) => {
  Object.assign(process.env, {
    NODE_ENV: "production",
    GITHUB_CLIENT_ID: "test",
    GITHUB_CLIENT_SECRET: "test",
    AUTH_SECRET: randomBytes(32).toString("hex"),
    ALLOWED_GITHUB_USER_IDS: "42",
  });
  const request = globalThis.fetch;
  let id = 41;
  let challenge;
  globalThis.fetch = async (input, init) => {
    if (String(input) === "https://github.com/login/oauth/access_token") {
      const verifier = new URLSearchParams(init.body).get("code_verifier");
      assert.equal(createHash("sha256").update(verifier).digest("base64url"), challenge);
      return Response.json({ access_token: "mock" });
    }
    if (String(input) === "https://api.github.com/user") {
      assert.equal(new Headers(init.headers).get("authorization"), "Bearer mock");
      return Response.json({ id, login: "player", avatar_url: "" });
    }
    throw Error("Unexpected request " + input);
  };
  const { default: next } = await import("next");
  const app = next({ dev: false });
  const server = createServer(app.getRequestHandler());
  t.after(async () => {
    server.close();
    await app.close();
    globalThis.fetch = request;
  });
  await app.prepare();
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const base = "http://127.0.0.1:" + server.address().port;
  const get = (path, cookie = "", method = "GET") =>
    request(base + path, { redirect: "manual", headers: { cookie }, method });
  const location = res => res.headers.get("location");
  assert.match(location(await get("/")), /\/login$/);
  assert.match(location(await get("/auth/github/callback?code=x&state=x")), /error=state/);
  async function login() {
    const start = await get("/auth/github");
    const url = new URL(location(start));
    assert.equal(url.hostname, "github.com");
    assert.equal(url.searchParams.get("redirect_uri"), base + "/auth/github/callback");
    challenge = url.searchParams.get("code_challenge");
    return get("/auth/github/callback?code=x&state=" + url.searchParams.get("state"),
      start.headers.get("set-cookie").split(";")[0]);
  }
  assert.match(location(await login()), /error=forbidden/);
  id = 42;
  const result = await login();
  const cookie = result.headers.getSetCookie().find(s => s.startsWith("poker_craft_session=")).split(";")[0];
  const page = await (await get("/", cookie)).text();
  assert.match(page, /player</);
  assert.match(page, /Tournaments/);
  assert.doesNotMatch(page, /href="\/?\?tab=hands"/);
  for (const [key, name] of [["hands", "Tournaments"], ["statistics", "Statistics"]]) {
    const tab = await get("/?tab=" + key, cookie);
    assert.equal(tab.status, 200);
    assert.ok((await tab.text()).includes("<h1>" + name + "</h1>"));
  }
  assert.equal((await get("/api/import", "", "POST")).status, 401);
  assert.equal((await get("/api/import", cookie, "POST")).status, 403);
  const body = new FormData();
  body.append("files", new File(["unknown"], "example.txt"));
  const response = await request(base + "/api/import", {
    method: "POST", headers: { cookie, "x-poker-import": "1" }, body,
  });
  assert.deepEqual(await response.json(), { hands: 0, results: 0, skipped: ["example.txt"] });
  assert.match(location(await get("/", cookie + "x")), /\/login$/);
  const logout = await get("/auth/logout", cookie, "POST");
  assert.equal(logout.status, 303);
  assert.match(logout.headers.get("set-cookie"), /poker_craft_session=;/);
});
