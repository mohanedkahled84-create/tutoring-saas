const fs = require("node:fs"),
  path = require("node:path"),
  assert = require("node:assert/strict");
const { chromium, webkit } = require(
  process.env.PLAYWRIGHT_MODULE || "playwright",
);
const root = path.resolve(__dirname, "../apps/web");
(async () => {
  const results = [];
  for (const engine of ["chromium", "webkit"]) {
    const browser = await (engine === "webkit" ? webkit : chromium).launch({
      headless: true,
      ...(engine === "chromium"
        ? { executablePath: process.env.CHROME_PATH }
        : {}),
    });
    try {
      for (const width of [320, 390]) {
        const page = await browser.newPage({
            viewport: { width, height: 844 },
          }),
          errors = [];
        page.on("pageerror", (error) => errors.push(error.message));
        await page.route("**/*", (route) => {
          const url = new URL(route.request().url());
          if (url.hostname !== "sessions.test") return route.abort();
          if (url.pathname === "/fixture")
            return route.fulfill({
              contentType: "text/html",
              body: '<!doctype html><html dir="rtl"><head><link rel="stylesheet" href="/src/styles/tokens.css"><link rel="stylesheet" href="/src/styles/main.css"></head><body><div id="app"></div></body></html>',
            });
          const file = path.resolve(root, "." + url.pathname);
          if (!file.startsWith(root + path.sep)) return route.abort();
          try {
            return route.fulfill({
              contentType: file.endsWith(".js")
                ? "application/javascript"
                : "text/css",
              body: fs.readFileSync(file),
            });
          } catch {
            return route.fulfill({ status: 404, body: "" });
          }
        });
        await page.goto("https://sessions.test/fixture");
        await page.evaluate(async () => {
          window.__CENTRLY_ASSISTANT_RUNTIME__ = true;
          const { CentrlyApp } = await import("/src/app.js");
          const app = (window.centrlyApp = new CentrlyApp());
          await app.ensureWorkspaceModules();
          app.user = {
            id: "teacher",
            tenant_id: "teacher",
            role: "teacher",
            name: "Teacher",
          };
          app.currentRoute = "sessions";
          app.groups = [{ id: "group", name: "Fixture group" }];
          app.students = [];
          app.sessionState = {
            id: "ended",
            status: "ended",
            session_date: "2026-11-29",
            group: app.groups[0],
            attendanceList: [],
            financials: { totalRevenue: 380, attendeeCount: 2, absentCount: 0 },
          };
          app.renderApp(true);
          window.fixtureCalls = [];
          window.__CENTRLY_DELEGATED_REQUEST__ = async (url, options = {}) => {
            fixtureCalls.push({ url, options });
            await new Promise((resolve) => setTimeout(resolve, 120));
            if (url.endsWith("/receipt"))
              return {
                summary: {
                  group_name: "Fixture group",
                  present_count: 2,
                  absent_count: 0,
                  exempt_count: 0,
                  makeup_count: 0,
                  total_revenue: 380,
                  center_share: 76,
                  teacher_share: 304,
                },
              };
            if (url.includes("?from="))
              return {
                sessions: [
                  {
                    id: "ended",
                    group_id: "group",
                    session_date: "2026-11-29",
                    status: "ended",
                  },
                ],
              };
            if (url === "/sessions/ended")
              return {
                session: {
                  id: "ended",
                  session_date: "2026-11-29",
                  status: "ended",
                  group_id: "group",
                },
                attendance: [
                  {
                    student_id: "student",
                    attended: true,
                    students: { name: "Fixture student" },
                  },
                ],
                quiz_scores: [
                  { student_id: "student", score: 8, max_score: 10 },
                ],
              };
            throw Error("Unexpected fixture request " + url);
          };
        });
        await page.evaluate(() => {
          window.receiptPromise = centrlyApp.openReceiptModal();
        });
        await page
          .locator("#session-history-content [aria-busy=true]")
          .waitFor();
        await page.locator("[data-session-receipt]").waitFor();
        assert.match(
          await page.locator("[data-session-receipt]").innerText(),
          /380|٣٨٠/,
        );
        assert.equal(
          await page.evaluate(
            () => fixtureCalls[0].options.body.send_via_whatsapp,
          ),
          false,
        );
        await page.locator("#centrlyCustomModal .modal-footer button").click();
        await page.evaluate(() => {
          window.archivePromise = centrlyApp.openSessionArchive();
        });
        await page.locator("#session-archive-results article button").click();
        await page
          .locator("#session-history-content")
          .getByText("Fixture student", { exact: true })
          .waitFor();
        assert.match(
          await page.locator("#session-history-content").innerText(),
          /8 \/ 10/,
        );
        assert.equal(
          await page.evaluate(() => centrlyApp.sessionState.id),
          "ended",
        );
        assert.equal(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          true,
        );
        assert.deepEqual(errors, []);
        results.push({
          engine,
          width,
          receipt: true,
          archive: true,
          statePreserved: true,
        });
        await page.close();
      }
    } finally {
      await browser.close();
    }
  }
  console.log(JSON.stringify(results));
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
