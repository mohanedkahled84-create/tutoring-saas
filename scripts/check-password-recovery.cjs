const fs = require("node:fs"),
  path = require("node:path"),
  assert = require("node:assert/strict");
const { chromium, webkit } = require(
    process.env.PLAYWRIGHT_MODULE || "playwright",
  ),
  root = path.resolve(__dirname, "../apps/web");
(async () => {
  for (const engine of ["chromium", "webkit"]) {
    const browser = await (engine === "webkit" ? webkit : chromium).launch({
      headless: true,
      ...(engine === "chromium"
        ? { executablePath: process.env.CHROME_PATH }
        : {}),
    });
    try {
      for (const width of [390, 1440]) {
        const context = await browser.newContext({
            viewport: { width, height: 900 },
            isMobile: width < 800,
            hasTouch: width < 800,
          }),
          page = await context.newPage(),
          calls = [];
        let mode = "invalid";
        await context.addInitScript(() => {
          window.__CENTRLY_ASSISTANT_RUNTIME__ = true;
          localStorage.setItem("centrly_token", "unrelated-teacher-session");
          localStorage.setItem(
            "centrly_user",
            JSON.stringify({ id: "teacher", role: "owner" }),
          );
        });
        await context.route("**/*", async (r) => {
          const u = new URL(r.request().url());
          if (u.pathname === "/api/auth/reset-password") {
            const data = r.request().postDataJSON();
            calls.push({ data, headers: r.request().headers() });
            return mode === "invalid"
              ? r.fulfill({
                  status: 400,
                  json: {
                    error: {
                      code: "RESET_LINK_INVALID",
                      message:
                        "رابط الاستعادة انتهى أو لم يعد صالحًا. اطلب رابطًا جديدًا.",
                    },
                  },
                  headers: {
                    "Access-Control-Allow-Origin": "https://recovery.test",
                    "Access-Control-Allow-Credentials": "true",
                  },
                })
              : r.fulfill({
                  json: { message: "Password updated" },
                  headers: {
                    "Access-Control-Allow-Origin": "https://recovery.test",
                    "Access-Control-Allow-Credentials": "true",
                  },
                });
          }
          if (u.pathname === "/api/auth/google/options")
            return r.fulfill({
              json: { enabled: false },
              headers: {
                "Access-Control-Allow-Origin": "https://recovery.test",
                "Access-Control-Allow-Credentials": "true",
              },
            });
          if (r.request().method() === "OPTIONS")
            return r.fulfill({
              status: 204,
              headers: {
                "Access-Control-Allow-Origin": "https://recovery.test",
                "Access-Control-Allow-Credentials": "true",
                "Access-Control-Allow-Headers": "content-type",
                "Access-Control-Allow-Methods": "POST,GET,OPTIONS",
              },
            });
          if (u.hostname !== "recovery.test") return r.abort();
          if (u.pathname === "/admin")
            return r.fulfill({
              contentType: "text/html",
              body: '<!doctype html><html dir="rtl"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/src/styles/tokens.css"><link rel="stylesheet" href="/src/styles/main.css"><body><div id="app"></div></body></html>',
            });
          const f = path.resolve(root, "." + u.pathname);
          try {
            return r.fulfill({
              contentType: f.endsWith(".js")
                ? "application/javascript"
                : "text/css",
              body: fs.readFileSync(f),
            });
          } catch {
            return r.fulfill({ status: 404, body: "" });
          }
        });
        const open = async (hash) => {
          await page.goto("https://recovery.test/admin" + hash);
          await page.evaluate(async () => {
            const { CentrlyApp } = await import("/src/app.js");
            window.centrlyApp = new CentrlyApp();
            await centrlyApp.init();
          });
          await page
            .locator("#resetPasswordModal")
            .waitFor({ state: "visible" });
        };
        await open("#access_token=fixture-recovery-token&type=recovery");
        assert.equal(new URL(page.url()).hash, "");
        await page.locator("#resetNewPassword").fill("FixtureNewPassword2!");
        await page
          .locator("#resetConfirmPassword")
          .fill("FixtureNewPassword2!");
        await page.locator("#btnSubmitResetPassword").click();
        await page.locator("#resetRequestAgain").waitFor({ state: "visible" });
        assert.equal(calls[0].data.token, "fixture-recovery-token");
        assert.equal(calls[0].headers.authorization, undefined);
        assert.equal(
          await page.locator("#resetNewPassword").inputValue(),
          "FixtureNewPassword2!",
        );
        await page.locator("#resetRequestAgain").click();
        await page
          .locator("#forgotPasswordModal")
          .waitFor({ state: "visible" });
        mode = "success";
        await open("#access_token=fixture-valid-token&type=recovery");
        await page.locator("#resetNewPassword").fill("FixtureNewPassword2!");
        await page
          .locator("#resetConfirmPassword")
          .fill("FixtureNewPassword2!");
        await page.locator("#btnSubmitResetPassword").click();
        await page
          .getByText("تم تحديث كلمة المرور بنجاح! يمكنك الآن تسجيل الدخول.", {
            exact: true,
          })
          .waitFor();
        assert.equal(
          await page.locator("#resetPasswordToken").inputValue(),
          "",
        );
        assert.equal(await page.locator("#resetNewPassword").inputValue(), "");
        assert.equal(
          await page.evaluate(() => localStorage.getItem("centrly_token")),
          "unrelated-teacher-session",
        );
        await page.locator("#adminLoginNotice").waitFor();
        await open("#error_code=otp_expired");
        assert.equal(
          await page.locator("#btnSubmitResetPassword").isDisabled(),
          true,
        );
        assert.equal(
          await page.locator("#resetRequestAgain").isVisible(),
          true,
        );
        assert.equal(
          await page.evaluate(
            () => document.documentElement.scrollWidth > innerWidth + 1,
          ),
          false,
        );
        console.log(
          JSON.stringify({
            engine,
            width,
            recoveryTokenIsolated: true,
            expiredRecovery: true,
            validRecovery: true,
            passwordFieldsCleared: true,
            adminLoginReturn: true,
            noOverflow: true,
          }),
        );
        await context.close();
      }
    } finally {
      await browser.close();
    }
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
