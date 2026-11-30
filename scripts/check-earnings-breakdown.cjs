const fs = require("node:fs"),
  path = require("node:path"),
  assert = require("node:assert/strict");
const { chromium, webkit } = require(
  process.env.PLAYWRIGHT_MODULE || "playwright",
);
const root = path.resolve(__dirname, "../apps/web");
(async () => {
  for (const engine of ["chromium", "webkit"]) {
    const browser = await (engine === "webkit" ? webkit : chromium).launch({
      headless: true,
      ...(engine === "chromium" && process.env.CHROME_PATH
        ? { executablePath: process.env.CHROME_PATH }
        : {}),
    });
    try {
      for (const width of [320, 390, 768, 1440]) {
        const context = await browser.newContext({
            viewport: { width, height: 900 },
            isMobile: width < 800,
            hasTouch: width < 800,
          }),
          page = await context.newPage(),
          errors = [];
        page.on("pageerror", (e) => errors.push(e.message));
        await context.route("**/*", (route) => {
          const u = new URL(route.request().url());
          if (u.hostname !== "earnings.test") return route.abort();
          if (u.pathname === "/")
            return route.fulfill({
              contentType: "text/html",
              body: '<!doctype html><html lang="ar" dir="rtl"><head><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/src/styles/tokens.css"><link rel="stylesheet" href="/src/styles/main.css"></head><body style="padding:16px"><main id="app"></main></body></html>',
            });
          const file = path.resolve(root, "." + u.pathname);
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
        await page.goto("https://earnings.test/");
        await page.evaluate(async () => {
          window.__CENTRLY_ASSISTANT_RUNTIME__ = true;
          const { CentrlyApp } = await import("/src/app.js");
          window.centrlyApp = new CentrlyApp();
          const { renderTeacherDashboard } = await import(
            "/src/components/TeacherDashboard.js"
          );
          window.fixture = {
            stats: { totalStudents: 2 },
            groups: [
              {
                id: "g",
                name: "مجموعة الأحد والأربعاء",
                price: 300,
                studentCount: 2,
                sessions_per_week: 2,
                billing_model: "percentage",
                center_cut_percentage: 20,
              },
            ],
            assistants: [
              {
                name: "مساعد المجموعة",
                salary_model: "per_session",
                salary: 250,
                payroll: {
                  month: 11,
                  year: 2026,
                  basis: "scheduled_sessions",
                  units: 8,
                  amount: 2000,
                  available: true,
                  sessions: [
                    {
                      session_date: "2026-11-01",
                      group_name: "الأحد والأربعاء",
                    },
                  ],
                },
              },
            ],
            actualEarnings: {
              month: 11,
              year: 2026,
              actual_revenue: 1000,
              actual_center_cut: 200,
              actual_teacher_net: 800,
              completed_sessions_count: 1,
              total_attended_students: 2,
              sessions: [],
            },
          };
          window.draw = (hidden = false) =>
            (document.getElementById("app").innerHTML = renderTeacherDashboard(
              fixture,
              { name: "المعلم" },
              { hideNumbers: hidden },
            ));
          draw();
        });
        const monthly = page.locator('.monthly-earnings-card .financial-details-trigger');
        await monthly.hover();
        assert.equal(await monthly.evaluate(button => getComputedStyle(button).backgroundColor), 'rgba(0, 0, 0, 0.12)');
        assert.equal(await page.locator('.actual-month-net').evaluate(value => getComputedStyle(value).color), 'rgb(255, 255, 255)');
        await monthly.focus();
        assert.equal(await monthly.evaluate(button => getComputedStyle(button).outlineColor), 'rgb(255, 255, 255)');
        const summary = page.locator(".earnings-summary"),
          card = page.locator(".earnings-summary").locator(".."),
          height = (await card.boundingBox()).height;
        assert.equal(await page.locator("#app .earnings-breakdown").count(), 0);
        await summary.focus();
        await page.keyboard.press("Enter");
        const modal = page.locator("#centrlyCustomModal");
        await modal.waitFor({ state: "visible" });
        assert.ok(
          (await modal.locator(".earnings-breakdown").innerText()).includes(
            (1840).toLocaleString("ar-EG"),
          ),
        );
        assert.equal((await card.boundingBox()).height, height);
        assert.equal(
          await page.evaluate(() => {
            const r = document
              .querySelector(".modal-dialog")
              .getBoundingClientRect();
            return (
              r.left >= 0 &&
              r.right <= innerWidth + 1 &&
              r.top >= 0 &&
              r.bottom <= innerHeight + 1
            );
          }),
          true,
        );
        await page.keyboard.press("Shift+Tab");
        assert.equal(
          await page.evaluate(() =>
            document
              .getElementById("centrlyCustomModal")
              .contains(document.activeElement),
          ),
          true,
        );
        await page.keyboard.press("Escape");
        await modal.waitFor({ state: "detached" });
        assert.equal(
          await summary.evaluate((e) => e === document.activeElement),
          true,
        );
        await page.keyboard.press("Space");
        await modal.waitFor({ state: "visible" });
        await page.locator(".modal-footer button").click();
        await modal.waitFor({ state: "detached" });
        await summary.click();
        await modal.click({ position: { x: 2, y: 2 } });
        await modal.waitFor({ state: "detached" });
        await page.evaluate(() => draw(true));
        await summary.click();
        const hidden = await modal.locator(".earnings-breakdown").innerText();
        for (const amount of [4800, 960, 2000, 1840, 250, 300])
          assert.ok(!hidden.includes(amount.toLocaleString("ar-EG")));
        await page.keyboard.press("Escape");
        await page.evaluate(() => {
          localStorage.setItem("centrly_locale", "en");
          draw();
        });
        await summary.click();
        assert.ok(
          (await modal.locator(".earnings-breakdown").innerText()).includes(
            "1,840 EGP",
          ),
        );
        assert.equal(
          await modal.locator(".modal-dialog").getAttribute("dir"),
          "ltr",
        );
        assert.equal(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 1,
          ),
          true,
        );
        await page.keyboard.press("Escape");
        await page
          .locator(".monthly-earnings-card .financial-details-trigger")
          .click();
        assert.ok((await modal.innerText()).includes("-1,200 EGP"));
        await page.keyboard.press("Escape");
        await page
          .locator(".assistant-dues-card .financial-details-trigger")
          .click();
        assert.ok((await modal.innerText()).includes("2,000 EGP"));
        assert.ok((await modal.innerText()).includes("2026-11-01"));
        await page.keyboard.press("Escape");
        assert.deepEqual(errors, []);
        console.log(
          JSON.stringify({
            engine,
            width,
            popup: true,
            stableCardHeight: true,
            keyboardAndFocus: true,
            backdropClose: true,
            privacy: true,
            arabicEnglish: true,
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
