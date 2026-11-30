// Offline mobile browser fixtures. No production APIs or customer messages.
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
      const page = await browser.newPage({
          viewport: { width: 390, height: 844 },
        }),
        errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.route("**/*", (route) => {
        const u = new URL(route.request().url());
        if (u.hostname !== "route.test") return route.abort();
        if (u.pathname === "/fixture")
          return route.fulfill({
            contentType: "text/html",
            body: '<!doctype html><html dir="rtl"><head><link rel="stylesheet" href="/src/styles/tokens.css"><link rel="stylesheet" href="/src/styles/main.css"></head><body><div id="app"></div></body></html>',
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
      await page.goto("https://route.test/fixture");
      await page.evaluate(async () => {
        window.__CENTRLY_ASSISTANT_RUNTIME__ = true;
        const { CentrlyApp } = await import("/src/app.js");
        const app = (window.centrlyApp = new CentrlyApp());
        await app.ensureWorkspaceModules();
        app.user = {
          id: "teacher",
          tenant_id: "teacher",
          role: "teacher",
          name: "Fixture teacher",
        };
        app.currentRoute = "video-lessons";
        app.materials = [
          { id: "cached", type: "video", title: "Cached lesson" },
        ];
        app.groups = [{ id: "g", name: "Group" }];
        app.students = [];
        app.renderApp(true);
      });

      const residual = {};
      for (const route of [
        "dashboard",
        "students",
        "groups",
        "sessions",
        "homework",
        "materials",
        "video-lessons",
        "platform-builder",
        "quizzes",
        "online-quizzes",
        "paper-exams",
        "calendar",
        "assistants",
        "reports",
        "risk-watchlist",
        "billing",
        "settings",
        "whatsapp",
        "announcements",
        "support",
        "activity-logs",
        "student-cards",
      ]) {
        const result = await page.evaluate(async (route) => {
          const { setLocale } = await import("/src/i18n/index.js");
          setLocale("en");
          const app = centrlyApp;
          window.__CENTRLY_DELEGATED_REQUEST__ = async () => ({});
          app.currentRoute = route;
          app.routeLoadingState[route] = false;
          app.dataLoadedState[route] = true;
          document.getElementById("mainContent").innerHTML =
            app.getContentHtml(route);
          return document
            .getElementById("mainContent")
            .innerText.split("\n")
            .map((s) => s.trim())
            .filter((s) => /[ء-ي]/.test(s));
        }, route);
        if (result.length) residual[route] = result;
      }
      assert.deepEqual(
        residual,
        {},
        "Every fixture route must render English system text",
      );
      const badges=await page.evaluate(()=>{
        const app=centrlyApp;app.currentRoute='settings';app.user.subscription_tier='basic_v1';app.billingState={subscription_tier:'basic_v1'};app.delegation={canNavigate:route=>route!=='video-lessons'};app.renderApp(true);
        const initial=document.querySelectorAll('.nav-pro-badge').length,sidebar=document.getElementById('appSidebar');
        app.billingState={subscription_tier:'pro_v1',subscription_status:'active',commercial:{limits:{plan_id:'pro_v1',active:true,teaching_platform:true}}};app.renderMainContent();
        const upgraded=document.querySelectorAll('.nav-pro-badge').length,locked=document.querySelector('[data-route="video-lessons"]').disabled,preserved=document.getElementById('appSidebar')===sidebar;
        app.billingState={subscription_tier:'basic_v1'};app.renderMainContent();const downgraded=document.querySelectorAll('.nav-pro-badge').length;app.billingState=null;app.delegation=null;
        return {initial,upgraded,locked,preserved,downgraded};
      });assert.ok(badges.initial>0);assert.equal(badges.upgraded,0);assert.ok(badges.locked&&badges.preserved);assert.equal(badges.downgraded,badges.initial);
      const quizGate=await page.evaluate(async()=>{const app=centrlyApp;app.currentRoute='online-quizzes';app.dataLoadedState['online-quizzes']=false;app.routeErrors['online-quizzes']=null;app.commercialRouteBlocks={};const initial=app.getContentHtml('online-quizzes');const calls=[];window.__CENTRLY_DELEGATED_REQUEST__=async path=>{calls.push(path);if(path==='/billing/status')return {subscription_tier:'basic_v1'};return [];};await app.loadRouteData('online-quizzes');const blocked=app.getContentHtml('online-quizzes');app.routeLoadingState['online-quizzes']=true;const loading=app.getContentHtml('online-quizzes');app.routeLoadingState['online-quizzes']=false;return {initial:initial.includes('route-skeleton'),blocked:blocked.includes('data-online-quiz-preview'),loading:loading.includes('route-skeleton'),calls};});assert.ok(quizGate.initial&&quizGate.blocked&&quizGate.loading);assert.ok(!quizGate.calls.some(path=>/rich|submissions/.test(path)));
      await page.evaluate(async()=>{const {setLocale}=await import('/src/i18n/index.js');setLocale('ar');centrlyApp.currentRoute='materials';centrlyApp.materials=[{id:'note',type:'pdf',title:'Visible note',url:'https://fixture.invalid/note.pdf'},{id:'homework',type:'pdf',title:'Hidden homework',is_homework:true}];centrlyApp.renderApp(true);});
      assert.match(await page.locator('#mainContent').innerText(),/Visible note/);assert.doesNotMatch(await page.locator('#mainContent').innerText(),/Hidden homework/);assert.equal(await page.locator('[data-material-storage-help]').count(),0);await page.evaluate(()=>centrlyApp.openAddMaterialModal());await page.locator('#modalMatPdfFileInput').setInputFiles({name:'notes.pdf',mimeType:'application/pdf',buffer:Buffer.alloc(1024*1024)});assert.match(await page.locator('#matPdfSelectedSize').innerText(),/1.00/);assert.match(await page.locator('#matPdfSelectedSize').innerText(),/مرة واحدة/);await page.locator('[data-centrly-language="en"]').first().dispatchEvent('click');assert.match(await page.locator('#matPdfSelectedSize').innerText(),/counted once/);assert.equal(await page.locator('#modalMatPdfFileInput').evaluate(input=>input.files[0].name),'notes.pdf');await page.evaluate(()=>centrlyApp.closeModal());
      await page.evaluate(async () => {
        const { setLocale, html } = await import("/src/i18n/index.js");
        setLocale("ar");
        centrlyApp.currentRoute = "materials";
        centrlyApp.renderApp(true);
        centrlyApp.showModal(
          "إضافة مذكرة تعليمية أو شرح جديد",
          html`<label for="draft">عنوان المذكرة</label
            ><input id="draft" placeholder="اسم الطالب" /><input
              id="attachment"
              type="file"
            />
            <p id="customerContent">${"اسم عربي خاص بالطالب"}</p>`,
        );
        document.getElementById("draft").value = "مسودة الطالب";
      });
      await page.locator("#attachment").setInputFiles({
        name: "draft.pdf",
        mimeType: "application/pdf",
        buffer: Buffer.from("fixture"),
      });
      for (const locale of ["en", "ar", "en"]) {
        await page
          .locator('[data-centrly-language="' + locale + '"]')
          .first()
          .dispatchEvent("click");
        assert.equal(await page.locator("#draft").inputValue(), "مسودة الطالب");
        assert.equal(
          await page.locator("#customerContent").textContent(),
          "اسم عربي خاص بالطالب",
        );
        assert.equal(
          await page
            .locator("#attachment")
            .evaluate((input) => input.files[0].name),
          "draft.pdf",
        );
        assert.equal(
          await page.locator("#draft").getAttribute("placeholder"),
          locale === "en" ? "Student name" : "اسم الطالب",
        );
        assert.match(
          await page.locator("#centrlyModalTitle").textContent(),
          locale === "en" ? /Add study material/ : /إضافة مذكرة/,
        );
        assert.equal(
          await page.locator("html").getAttribute("dir"),
          locale === "en" ? "ltr" : "rtl",
        );
      }
      await page.evaluate(() => centrlyApp.closeModal());
      const portalResidual = await page.evaluate(async () => {
        const { setLocale } = await import("/src/i18n/index.js");
        setLocale("en");
        const { renderBasicStudentPortal } = await import(
          "/src/components/BasicStudentPortalView.js"
        );
        const { renderParentPortalView } = await import(
          "/src/components/ParentPortalView.js"
        );
        const data = {
          student: {
            name: "Fixture student",
            teacher_name: "Fixture teacher",
            group_name: "Group",
            subject_name: "Physics",
          },
          summary: {
            total_sessions: 4,
            attended_count: 3,
            absent_count: 1,
            attendance_rate: "75%",
            quiz_average_percentage: 60,
            student_rank: 2,
            group_size: 30,
          },
          sessions: [
            {
              session_number: 1,
              attended: true,
              homework_status: "done",
              session_date: "2026-11-30",
            },
          ],
          quizzes: [{ title: "Test", score: 6, max_score: 10 }],
          materials: [
            {
              title: "Homework",
              type: "homework",
              submission_status: "approved",
            },
            { title: "Notes", type: "pdf" },
          ],
        };
        const residual = {};
        for (const [name, render] of [
          ["student", renderBasicStudentPortal],
          ["parent", renderParentPortalView],
        ]) {
          for (const tab of name === "student"
            ? [
                "dashboard",
                "attendance",
                "grades",
                "homework",
                "materials",
                "card",
              ]
            : ["attendance", "quizzes", "homework"]) {
            document.getElementById("app").innerHTML = render(data, tab);
            const lines = document.body.innerText
              .split("\n")
              .filter((line) => /[ء-ي]/.test(line));
            if (lines.length) residual[name + "-" + tab] = lines;
          }
        }
        return residual;
      });
      assert.deepEqual(
        portalResidual,
        {},
        "Portal system text must follow English",
      );
      assert.deepEqual(errors, []);
      results.push({ engine, passed: true });
    } finally {
      await browser.close();
    }
  }
  console.log(JSON.stringify(results));
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
