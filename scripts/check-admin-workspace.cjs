// Real admin shell and actions. Isolated API fixtures; no real messages or payments.
const fs = require("node:fs"),
  path = require("node:path"),
  assert = require("node:assert/strict");
const { chromium, webkit } = require(
  process.env.PLAYWRIGHT_MODULE || "playwright",
);
const root = path.resolve(__dirname, "../apps/web"),
  out = path.resolve(__dirname, "../../portal-preview/admin-workspace");
fs.mkdirSync(out, { recursive: true });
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
      for (const width of [320, 390, 768, 1440, 1920]) {
        const context = await browser.newContext({
            viewport: { width, height: 1000 },
            hasTouch: width < 800,
            isMobile: width < 800,
          }),
          page = await context.newPage(),
          errors = [];
        page.on("pageerror", (e) => errors.push(e.message));
        await context.route("**/*", (r) => {
          const u = new URL(r.request().url());
          if (u.hostname !== "hq.test") return r.abort();
          if (u.pathname === "/admin")
            return r.fulfill({
              contentType: "text/html",
              body: '<!doctype html><html lang="ar" dir="rtl"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/src/styles/tokens.css"><link rel="stylesheet" href="/src/styles/main.css"><body><div id="app"></div></body></html>',
            });
          const file = path.resolve(root, "." + u.pathname);
          if (!file.startsWith(root + path.sep)) return r.abort();
          try {
            return r.fulfill({
              contentType: file.endsWith(".js")
                ? "application/javascript"
                : file.endsWith(".css")
                  ? "text/css"
                  : "image/svg+xml",
              body: fs.readFileSync(file),
            });
          } catch {
            return r.fulfill({ status: 404, body: "" });
          }
        });
        await page.goto("https://hq.test/admin");
        await page.evaluate(async () => {
          window.__CENTRLY_ASSISTANT_RUNTIME__ = true;
          window.calls = [];
          window.fixture = {};
          const f = fixture;
          const now = new Date().toISOString(),
            soon = new Date(Date.now() + 3 * 86400000).toISOString();
          f.tenants = {
            tenants: [
              {
                id: "t1",
                name: "أكاديمية المراجعة النهائية",
                full_name: "أحمد محمد",
                phone: "01000000001",
                email: "teacher@example.test",
                subscription_status: "active",
                students_count: 48,
                commercial: {
                  name: "Pro",
                  plan_id: "pro_v1",
                  students: 300,
                  recurring_piasters: 79900,
                },
                subscription_ends_at: soon,
                created_at: now,
              },
              {
                id: "t2",
                name: "مدرس تحت التجربة",
                phone: "01000000002",
                subscription_status: "trial",
                students_count: 0,
                trial_ends_at: soon,
              },
              {
                id: "t3",
                name: "أرشيف تجريبي",
                subscription_status: "archived",
                deleted_at: now,
              },
            ],
          };
          f.proofs = {
            payment_proofs: [
              {
                id: "p1",
                tenant_id: "t1",
                tenants: { name: "أكاديمية المراجعة النهائية" },
                amount: 799,
                status: "pending",
                created_at: now,
                payment_method: "instapay",
                reference_number: "ref1",
              },
              {
                id: "p2",
                tenant_id: "t1",
                tenant_name: "أكاديمية المراجعة النهائية",
                amount: 799,
                status: "approved",
                created_at: now,
                reviewed_at: now,
              },
            ],
          };
          f.outreach = {
            leads: [
              {
                id: "11111111-1111-4111-8111-111111111111",
                الاسم: "عميل محتمل <img src=x onerror=alert(1)>",
                "رقم الهاتف": "01000000003",
                "حالة التواصل": "عميل محتمل (مهتم)",
                "ملاحظات المحادثة": "متابعة التجربة",
              },
            ],
          };
          f.inbox = {
            success: true,
            active_tenant_id: "all",
            available_tenants: [
              { id: "all", name: "كل المنظومات" },
              { id: "t1", name: "أكاديمية المراجعة النهائية" },
              { id: "t2", name: "مدرس تحت التجربة" },
            ],
            raw_messages: [
              {
                id: "m1",
                tenant_id: "t1",
                phone: "201000000001",
                student_id: "s1",
                recipient_label: "ولي أمر الطالب",
                message_body: "مرحبًا، ممكن تفاصيل الاشتراك؟",
                direction: "inbound",
                created_at: now,
              },
              {
                id: "m2",
                tenant_id: "t1",
                phone: "201000000001",
                message_body: "أهلًا بك في سنترلي",
                direction: "outbound",
                status: "delivered",
                created_at: new Date(Date.now() - 60000).toISOString(),
              },
              {
                id: "m3",
                tenant_id: "t2",
                phone: "201000000001",
                message_body: "محادثة منظومة أخرى",
                direction: "outbound",
                status: "sent",
                created_at: now,
              },
            ],
          };
          f.support = {
            tickets: [
              {
                id: "ticket1",
                title: "استفسار في حسابي",
                teacher_name: "أحمد",
                status: "open",
                updated_at: now,
              },
            ],
          };
          f.templates = {
            catalog: [
              {
                key: "test",
                title: "تنبيه دراسي",
                meta_name: "test",
                provider_status: "PENDING",
                provider_category: "UTILITY",
                official_enabled: false,
                body: "نص قالب تجريبي",
              },
            ],
            requests: [],
          };
          f.codes = {
            gift_codes: [
              {
                id: "code1",
                code: "WELCOME",
                discount_percent: 10,
                times_used: 2,
                is_active: true,
              },
            ],
          };
          window.__CENTRLY_DELEGATED_REQUEST__ = async (
            endpoint,
            options = {},
          ) => {
            calls.push({ endpoint, options });
            if (endpoint.includes("source=legacy"))
              throw Object.assign(Error("المصدر القديم وصل إلى حد الاستخدام"), {
                status: 429,
              });
            if (endpoint === "/admin/outreach" && options.method === "POST") {
              const b = options.body;
              f.outreach.leads.push({
                id: b.id,
                الاسم: b.name,
                "رقم الهاتف": b.phone,
                "حالة التواصل": b.status,
                "ملاحظات المحادثة": b.notes,
                source: b.source,
                follow_up_at: b.follow_up_at,
              });
              return { success: true };
            }
            if (endpoint.startsWith("/admin/outreach/")) {
              if (window.failSave) throw Error("تعذر حفظ المتابعة");
              return { success: true };
            }
            return endpoint === "/admin/overview"
              ? { metrics: {} }
              : endpoint === "/admin/payment-proofs"
                ? f.proofs
                : endpoint === "/admin/tenants"
                  ? f.tenants
                  : endpoint === "/admin/outreach"
                    ? f.outreach
                    : endpoint.startsWith("/whatsapp/inbox")
                      ? f.inbox
                      : endpoint === "/support"
                        ? f.support
                        : endpoint === "/announcement-admin"
                          ? f.templates
                          : endpoint.includes("gift-codes")
                            ? f.codes
                            : endpoint === "/whatsapp/logs"
                              ? {
                                  logs: [
                                    {
                                      student_name: "أحمد",
                                      status: "delivered",
                                      created_at: now,
                                    },
                                  ],
                                }
                              : {};
          };
          const { CentrlyApp } = await import("/src/app.js");
          window.centrlyApp = new CentrlyApp();
          centrlyApp.user = {
            id: "admin-fixture",
            name: "إدارة سنترلي",
            role: "admin",
          };
          await centrlyApp.ensureWorkspaceModules();
          window.draw = async (route) => {
            await centrlyApp.navigate(route);
            centrlyApp.renderApp(true);
          };
        });
        await page.waitForFunction(
          () => document.getElementById("hqStyles")?.sheet,
        );
        for (const locale of ["ar", "en"]) {
          await page.evaluate(
            (locale) => localStorage.setItem("centrly_locale", locale),
            locale,
          );
          for (const route of [
            "admin-dashboard",
            "admin-tenants",
            "admin-proofs",
            "admin-outreach",
            "whatsapp-inbox",
            "coupons",
            "admin-support",
            "announcement-admin",
            "activity-logs",
          ]) {
            await page.evaluate((route) => draw(route), route);
            assert.equal(await page.locator(".hq-sidebar").count(), 1);
            assert.equal(
              await page.evaluate(
                () => document.documentElement.scrollWidth > innerWidth + 1,
              ),
              false,
              `${engine} ${width} ${route} ${locale} overflow`,
            );
            assert.ok(
              (await page.locator("#mainContent h1").innerText()).length > 0,
            );
            assert.ok(new URL(page.url()).pathname.startsWith("/admin"));
            if (
              locale === "ar" &&
              ["admin-dashboard", "whatsapp-inbox", "admin-outreach"].includes(
                route,
              )
            )
              await page.screenshot({
                path: path.join(out, `${engine}-${width}-${route}.png`),
                fullPage: true,
              });
          }
        }
        await page.evaluate(() => {
          localStorage.setItem("centrly_locale", "ar");
        });
        await page.evaluate(() => draw("admin-tenants"));
        await page.locator(".hq-search input").fill("أكاديمية");
        assert.equal(
          await page.locator("#hqCustomerResults tbody tr").count(),
          1,
        );
        await page.locator("#hqCustomerResults .hq-text-button").click();
        assert.ok(
          (await page.locator(".modal-body").innerText()).includes("Pro"),
        );
        await page
          .getByRole("button", { name: "إدارة الاشتراك", exact: true })
          .click();
        await page.waitForFunction(
          () => centrlyApp.currentRoute === "admin-proofs",
        );
        assert.equal(await page.evaluate(() => centrlyApp.hqProofTenant), "t1");
        await page.evaluate(() => draw("admin-outreach"));
        await page.getByRole("button", { name: "متابعة", exact: true }).click();
        assert.equal(await page.locator(".modal-body img").count(), 0);
        await page.locator("#hqLeadNotes").fill("ملاحظة جديدة");
        await page.locator("#hqLeadStage").selectOption("تم الرد");
        await page.evaluate(() => (window.failSave = true));
        await page.getByRole("button", { name: "حفظ المتابعة" }).click();
        await page.getByText("تعذر حفظ المتابعة", { exact: true }).waitFor();
        assert.equal(
          await page.locator("#hqLeadNotes").inputValue(),
          "ملاحظة جديدة",
          `${engine} ${width} failed save preserves note: ${JSON.stringify(await page.evaluate(() => calls.filter((c) => c.endpoint.startsWith("/admin/outreach/"))))}`,
        );
        await page.evaluate(() => (window.failSave = false));
        await page.getByRole("button", { name: "حفظ المتابعة" }).click();
        await page.waitForFunction(
          () => !document.getElementById("centrlyCustomModal"),
        );
        assert.ok(
          (await page.locator("#hqLeadResults").innerText()).includes(
            "ملاحظة جديدة",
          ),
        );
        await page
          .getByRole("button", { name: "إضافة عميل محتمل", exact: true })
          .click();
        await page.locator("#hqNewLeadName").fill("عميل من سنترلي");
        await page.locator("#hqNewLeadPhone").fill("01000000009");
        await page.locator("#hqNewLeadSource").fill("Facebook");
        await page.locator("#hqNewLeadNotes").fill("يريد تجربة");
        await page
          .getByRole("button", { name: "إضافة للسجل", exact: true })
          .click();
        await page.waitForFunction(
          () => !document.getElementById("centrlyCustomModal"),
        );
        assert.ok(
          (await page.locator("#hqLeadResults").innerText()).includes(
            "عميل من سنترلي",
          ),
        );
        await page
          .getByRole("button", {
            name: "المصدر القديم · Airtable",
            exact: true,
          })
          .click();
        await page
          .getByRole("alert")
          .filter({ hasText: "المصدر القديم وصل" })
          .waitFor();
        await page
          .getByRole("button", { name: "سجل سنترلي", exact: true })
          .click();
        await page.locator("#hqLeadResults").waitFor();
        await page.getByRole("button", { name: "رابط حملة جديد" }).click();
        await page.locator("#hqCampaignSource").fill("facebook");
        await page.locator("#hqCampaignName").fill("winter");
        assert.ok(
          (await page.locator("#hqCampaignOutput").inputValue()).includes(
            "utm_campaign=winter",
          ),
        );
        await page.locator("#hqCampaignUrl").fill("javascript:alert(1)");
        assert.equal(await page.locator("#hqCampaignOutput").inputValue(), "");
        await page.evaluate(() => centrlyApp.closeModal());
        await page.evaluate(() => draw("whatsapp-inbox"));
        assert.equal(
          await page.locator(".hq-thread-row").count(),
          2,
          "same phone in separate tenants must stay separate",
        );
        await page.locator(".hq-thread-row").first().click();
        await page.locator("#hqReply").fill("رد محفوظ");
        assert.equal(await page.locator(".hq-bubble").count(), 2);
        if (width < 769)
          assert.equal(await page.locator(".hq-chat-list").isVisible(), false);
        await page.screenshot({
          path: path.join(out, `${engine}-${width}-thread.png`),
          fullPage: true,
        });
        await page.evaluate(() => {
          centrlyApp.hqChatKey = null;
          centrlyApp.renderMainContent();
        });
        await page.locator(".hq-thread-row").first().click();
        assert.equal(await page.locator("#hqReply").inputValue(), "رد محفوظ");
        if (width <= 768) {
          await page.locator("#sidebarToggle").tap();
          await page.locator('.hq-nav-link[href="/admin/customers"]').click();
          await page.waitForFunction(
            () => centrlyApp.currentRoute === "admin-tenants",
          );
          assert.equal(
            await page
              .locator("#appSidebar")
              .evaluate((e) => e.classList.contains("open")),
            false,
          );
        }
        await page.evaluate(() => {
          centrlyApp.user = { id: "teacher", role: "teacher" };
          centrlyApp.currentRoute = "dashboard";
          centrlyApp.renderApp(true);
        });
        assert.equal(
          await page.locator(".hq").count(),
          0,
          "teacher shell unchanged",
        );
        assert.deepEqual(errors, []);
        results.push({
          engine,
          width,
          nineRoutes: true,
          rtlLtr: true,
          noOverflow: true,
          crmSaveAndRecovery: true,
          scopedChats: true,
          campaignLinks: true,
          commercialPaymentPath: true,
          teacherShellUnchanged: true,
        });
        console.log(JSON.stringify({ engine, width, passed: true }));
        await context.close();
      }
    } finally {
      await browser.close();
    }
  }
  fs.writeFileSync(
    path.join(out, "results.json"),
    JSON.stringify(results, null, 2),
  );
  console.log(JSON.stringify(results));
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
