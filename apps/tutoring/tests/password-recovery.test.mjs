import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import { SupabaseAuthRepository } from "../dist/features/auth/repository.js";
import { updatePasswordForAccessToken } from "../dist/features/auth/passwordRecovery.js";
import { authRouter } from "../dist/features/auth/routes.js";
import { config } from "../dist/shared/config/index.js";

test("password recovery works with a valid supplied token and no auth-js session, without admin privileges", async (t) => {
  const native = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async (url, options) => {
    calls++;
    assert.equal(url, config.supabaseUrl.replace(/\/$/, "") + "/auth/v1/user");
    assert.equal(options.method, "PUT");
    assert.equal(options.headers.Authorization, "Bearer recovery-user-token");
    assert.equal(options.headers.apikey, config.supabaseAnonKey);
    assert.deepEqual(JSON.parse(options.body), { password: "FixtureNewPassword2!" });
    return Response.json({ id: "recovered-user" });
  };
  t.after(() => (globalThis.fetch = native));
  const forbidden = new Proxy(
    {},
    {
      get() {
        throw Error("Privileged or session client must not be used");
      },
    }
  );
  const repo = new SupabaseAuthRepository(forbidden, forbidden);
  await repo.resetPassword("recovery-user-token", "FixtureNewPassword2!");
  assert.equal(calls, 1);
});
test("expired or revoked recovery tokens never report success, and transient errors remain retryable", async () => {
  for (const status of [401, 403])
    await assert.rejects(
      updatePasswordForAccessToken("expired-token", "FixtureNewPassword2!", async () =>
        Response.json({ error_code: "bad_jwt" }, { status })
      ),
      (error) => error.code === "RESET_LINK_INVALID"
    );
  await assert.rejects(
    updatePasswordForAccessToken("valid-token", "FixtureNewPassword2!", async () => {
      throw Error("network");
    }),
    (error) => error.code === "RESET_TEMPORARY"
  );
  await assert.rejects(
    updatePasswordForAccessToken("valid-token", "FixtureNewPassword2!", async () =>
      Response.json({ error_code: "same_password" }, { status: 422 })
    ),
    (error) => error.code === "RESET_SAME_PASSWORD"
  );
  await assert.rejects(
    updatePasswordForAccessToken("valid-token", "FixtureNewPassword2!", async () =>
      Response.json({})
    ),
    (error) => error.code === "RESET_FAILED"
  );
});
test("recovery endpoint uses the explicit link token instead of a logged-in staff token or cookie", async (t) => {
  const calls = [],
    app = express();
  app.use(express.json());
  app.use((req, _res, next) => {
    req.cookies = { access_token: "teacher-cookie" };
    req.services = { auth: { resetPassword: async (body) => calls.push(body) } };
    next();
  });
  app.use("/auth", authRouter);
  const server = app.listen(0, "127.0.0.1");
  await new Promise((r) => server.once("listening", r));
  t.after(() => {
    server.closeAllConnections();
    server.close();
  });
  const post = (body) =>
    fetch(`http://127.0.0.1:${server.address().port}/auth/reset-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer teacher-session" },
      body: JSON.stringify(body),
    });
  assert.equal(
    (await post({ token: "recovery-user-token", password: "FixtureNewPassword2!" })).status,
    200
  );
  assert.deepEqual(calls, [{ token: "recovery-user-token", password: "FixtureNewPassword2!" }]);
  assert.equal((await post({ password: "FixtureNewPassword2!" })).status, 400);
  assert.equal(calls.length, 1);
});
test("forgot-password provider failure is not silently reported as an email sent", async () => {
  const repo = new SupabaseAuthRepository(
    {
      auth: { resetPasswordForEmail: async () => ({ error: { message: "provider unavailable" } }) },
    },
    {}
  );
  await assert.rejects(
    repo.requestPasswordReset("fixture@isolated.invalid", "https://centerly-eg.com/admin"),
    /Password reset request failed/
  );
});
