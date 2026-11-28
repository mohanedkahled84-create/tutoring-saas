const fs = require("node:fs"),
  path = require("node:path"),
  assert = require("node:assert/strict");
const { chromium, webkit } = require(
    process.env.PLAYWRIGHT_MODULE || "playwright",
  ),
  root = path.resolve(__dirname, "../apps/web");
(async () => {
  for (const engine of ["chromium", "webkit"]) {
    const b = await (engine === "webkit" ? webkit : chromium).launch({
      headless: true,
      ...(engine === "chromium"
        ? { executablePath: process.env.CHROME_PATH }
        : {}),
    });
    try {
      const p = await b.newPage({ viewport: { width: 390, height: 844 } });
      await p.route("**/*", (r) => {
        const u = new URL(r.request().url());
        if (u.hostname !== "entry.test") return r.abort();
        if (u.pathname === "/admin/inbox")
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
      await p.goto("https://entry.test/admin/inbox");
      await p.evaluate(async () => {
        window.__CENTRLY_ASSISTANT_RUNTIME__ = true;
        const { CentrlyApp } = await import("/src/app.js");
        window.centrlyApp = new CentrlyApp();
        await centrlyApp.init();
      });
      await p.locator("#formLogin").waitFor();
      assert.equal(
        await p.evaluate(() => localStorage.getItem("centrly_redirect_route")),
        "whatsapp-inbox",
      );
      await p.evaluate(async () => {
        window.__CENTRLY_ASSISTANT_RUNTIME__ = false;
        const { authService } = await import("/src/services/auth.js?v=9.99.16");
        const user = {
          id: "11111111-1111-4111-8111-111111111111",
          role: "admin",
          name: "إدارة الاختبار",
        };
        authService.setSession(
          user,
          "e30." +
            btoa(
              JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 3600 }),
            ) +
            ".fixture",
          null,
        );
        window.__CENTRLY_DELEGATED_REQUEST__ = async (endpoint) =>
          endpoint === "/auth/me"
            ? { user }
            : endpoint.startsWith("/whatsapp/inbox")
              ? {
                  success: true,
                  conversations: [],
                  raw_messages: [],
                  available_tenants: [],
                }
              : {};
        centrlyApp.user = user;
        await centrlyApp.init();
      });
      await p.locator(".hq-chat").waitFor();
      assert.equal(new URL(p.url()).pathname, "/admin/inbox");
      assert.equal(
        await p.locator(".hq-nav-link.active").getAttribute("href"),
        "/admin/inbox",
      );
      console.log(
        JSON.stringify({
          engine,
          guestLogin: true,
          adminDeepLink: true,
          passed: true,
        }),
      );
    } finally {
      await b.close();
    }
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
