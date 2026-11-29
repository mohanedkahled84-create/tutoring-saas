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
        const { authService } = await import("/src/services/auth.js?v=9.99.39");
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
      await p.evaluate(async()=>{
        const {authService}=await import('/src/services/auth.js?v=9.99.39');
        window.entryCalls=[];window.entryAdmin={id:'11111111-1111-4111-8111-111111111111',role:'admin',name:'إدارة الاختبار'};
        window.entryTeacher={id:'22222222-2222-4222-8222-222222222222',role:'owner',name:'عمر المحمدي',tenant_id:'teacher-tenant'};
        window.entryToken='e30.'+btoa(JSON.stringify({exp:Math.floor(Date.now()/1000)+3600}))+'.fixture';
        authService.setSession(entryTeacher,entryToken,null);localStorage.setItem('centrly_current_route','homework');
        window.entryLoginAdmin=false;window.__CENTRLY_DELEGATED_REQUEST__=async endpoint=>{entryCalls.push(endpoint);const user=entryLoginAdmin?entryAdmin:entryTeacher;if(endpoint==='/auth/login')return{user,token:entryToken};if(endpoint==='/auth/me')return{user};return{};};
        centrlyApp.user=entryTeacher;history.replaceState(null,'','/admin');await centrlyApp.init();
      });
      await p.locator('#adminAccessGate').waitFor();assert.equal(new URL(p.url()).pathname,'/admin');assert.equal(await p.locator('.app-container').count(),0);assert.deepEqual(await p.evaluate(()=>entryCalls),['/auth/me']);
      await p.screenshot({path:path.resolve(__dirname,'../../portal-preview/admin-access-'+engine+'.png')});
      await p.getByRole('button',{name:'تسجيل دخول الإدارة',exact:true}).click();await p.locator('#adminLoginNotice').waitFor();assert.equal(await p.evaluate(()=>localStorage.getItem('centrly_token')),await p.evaluate(()=>entryToken));
      await p.locator('#loginEmail').fill('teacher@example.test');await p.locator('#loginPassword').fill('FixturePassword123');await p.locator('#formLogin button[type=submit]').click();await p.locator('#adminAccessGate').waitFor();assert.equal(new URL(p.url()).pathname,'/admin');assert.equal(await p.evaluate(()=>localStorage.getItem('centrly_redirect_route')),'admin-dashboard');
      await p.getByRole('button',{name:'تسجيل دخول الإدارة',exact:true}).click();await p.evaluate(()=>window.entryLoginAdmin=true);await p.locator('#loginEmail').fill('admin@example.test');await p.locator('#loginPassword').fill('FixturePassword123');await p.locator('#formLogin button[type=submit]').click();await p.locator('.hq').waitFor();assert.equal(new URL(p.url()).pathname,'/admin');assert.equal(await p.evaluate(()=>centrlyApp.user.role),'admin');
      console.log(
        JSON.stringify({
          engine,
          guestLogin: true,
          adminDeepLink: true,teacherSessionGate:true,wrongAccountStaysOnAdmin:true,explicitAdminSignIn:true,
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
