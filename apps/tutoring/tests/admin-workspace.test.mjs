import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import { adminRouter } from "../dist/features/admin-ops/routes.js";
import { readOutreach, updateOutreach } from "../dist/features/admin-ops/outreach.js";
import {
  readNativeCrm,
  createNativeLead,
  updateNativeLead,
} from "../dist/features/admin-ops/nativeCrm.js";
import { delegatedClientScope } from "../dist/shared/delegatedClient.js";

test("native CRM rejects invalid phone, stage, immutable fields, identifiers and oversized notes before database access", async () => {
  const db = {
      from() {
        throw Error("must not access database");
      },
    },
    base = {
      id: "11111111-1111-4111-8111-111111111111",
      name: "Lead",
      phone: "01000000001",
      status: "جاهز للإرسال",
      notes: "",
      source: "manual",
    };
  for (const body of [
    { ...base, phone: "123" },
    { ...base, name: "" },
    { ...base, status: "fake" },
    { ...base, notes: "x".repeat(4001) },
    { ...base, created_by: "other" },
  ])
    await assert.rejects(createNativeLead(db, "actor", body), (error) => error.status === 400);
  await assert.rejects(
    updateNativeLead(db, base.id, { status: "تم الرد", notes: "", name: "tamper" }),
    (error) => error.status === 400
  );
  await assert.rejects(
    updateNativeLead(db, "bad", { status: "تم الرد", notes: "" }),
    (error) => error.status === 400
  );
});
test("native CRM normalizes phone, keeps actor server-controlled, and makes retrying creation repeat-safe", async () => {
  let inserted,
    duplicate = false;
  const db = {
    from(table) {
      assert.equal(table, "admin_crm_leads");
      return {
        insert(row) {
          inserted = row;
          return this;
        },
        select() {
          return this;
        },
        async single() {
          return duplicate ? { error: { code: "23505" } } : { data: inserted };
        },
      };
    },
  };
  const body = {
    id: "11111111-1111-4111-8111-111111111111",
    name: " Lead ",
    phone: "+20 1000000001",
    status: "جاهز للإرسال",
    notes: "notes",
    source: "Facebook",
  };
  const first = await createNativeLead(db, "server-actor", body);
  assert.equal(first.lead["رقم الهاتف"], "201000000001");
  assert.equal(inserted.created_by, "server-actor");
  assert.equal(inserted.name, "Lead");
  duplicate = true;
  assert.equal((await createNativeLead(db, "server-actor", body)).id, body.id);
});
test("native CRM HTTP routes reject non-admin read and create, while administrators can create without the legacy source", async (t) => {
  let role = "owner",
    writes = 0;
  const db = {
    from() {
      return {
        select() {
          return this;
        },
        order() {
          return this;
        },
        async limit() {
          return { data: [], count: 0 };
        },
        insert(row) {
          writes++;
          this.row = row;
          return this;
        },
        async single() {
          return { data: this.row };
        },
      };
    },
  };
  const app = express();
  app.use(express.json());
  app.use((req, _res, next) => {
    req.user = { id: "11111111-1111-4111-8111-111111111111", role };
    delegatedClientScope.run(db, next);
  });
  app.use("/admin", adminRouter);
  const server = app.listen(0, "127.0.0.1");
  await new Promise((r) => server.once("listening", r));
  t.after(() => {
    server.closeAllConnections();
    server.close();
  });
  const base = `http://127.0.0.1:${server.address().port}/admin/outreach`,
    body = {
      id: "11111111-1111-4111-8111-111111111112",
      name: "Lead",
      phone: "01000000001",
      status: "جاهز للإرسال",
      notes: "",
      source: "manual",
    },
    post = () =>
      fetch(base, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
  assert.equal((await fetch(base)).status, 403);
  assert.equal((await post()).status, 403);
  assert.equal(writes, 0);
  role = "admin";
  assert.equal((await fetch(base)).status, 200);
  assert.equal((await post()).status, 200);
  assert.equal(writes, 1);
});

test("CRM never presents an unconfigured or failing source as an empty successful funnel", async () => {
  await assert.rejects(
    readOutreach("", async () => {
      throw Error("must not fetch");
    }),
    (error) => error.status === 503
  );
  await assert.rejects(
    readOutreach("fixture", async () => new Response("", { status: 403 })),
    (error) => error.status === 502
  );
  await assert.rejects(
    readOutreach("fixture", async () => Response.json({ error: "invalid" })),
    (error) => error.status === 502
  );
});
test("CRM pagination preserves real zero counts and counts actual stages", async () => {
  let calls = 0;
  const result = await readOutreach("fixture", async (url, options) => {
    assert.equal(options.headers.Authorization, "Bearer fixture");
    calls++;
    if (calls === 1)
      return Response.json({
        records: [
          {
            id: "recABCDEFGHIJKLMN",
            fields: { الاسم: "أحمد", "حالة التواصل": "عميل محتمل (مهتم)" },
          },
        ],
        offset: "next",
      });
    assert.equal(new URL(url).searchParams.get("offset"), "next");
    return Response.json({ records: [{ id: "recOPQRSTUVWXYZ12", fields: { الاسم: "منى" } }] });
  });
  assert.equal(calls, 2);
  assert.equal(result.metrics.total, 2);
  assert.equal(result.metrics.interested, 1);
  assert.equal(result.metrics.converted, 0);
  assert.equal(result.warning, null);
});
test("CRM only updates allowed fields and validates stage, record identifier, and note size", async () => {
  let calls = 0;
  const fake = async (url, options) => {
    calls++;
    assert.match(url, /recABCDEFGHIJKLMN$/);
    assert.equal(options.method, "PATCH");
    assert.deepEqual(JSON.parse(options.body), {
      fields: { "حالة التواصل": "تم الرد", "ملاحظات المحادثة": "يرغب في تجربة" },
    });
    return Response.json({ id: "recABCDEFGHIJKLMN" });
  };
  assert.deepEqual(
    await updateOutreach(
      "fixture",
      "recABCDEFGHIJKLMN",
      { status: "تم الرد", notes: "يرغب في تجربة" },
      fake
    ),
    { success: true }
  );
  for (const [id, body] of [
    ["../../x", { status: "تم الرد", notes: "" }],
    ["recABCDEFGHIJKLMN", { status: "unknown", notes: "" }],
    ["recABCDEFGHIJKLMN", { status: "تم الرد", notes: "x".repeat(4001) }],
    ["recABCDEFGHIJKLMN", { status: "تم الرد", notes: "", tenant_id: "other" }],
  ])
    await assert.rejects(
      updateOutreach("fixture", id, body, fake),
      (error) => error.status === 400
    );
  assert.equal(calls, 1);
});
test("CRM saving reports upstream failure rather than claiming a successful update", async () => {
  await assert.rejects(
    updateOutreach(
      "fixture",
      "recABCDEFGHIJKLMN",
      { status: "تم الرد", notes: "" },
      async () => new Response("", { status: 403 })
    ),
    (error) => error.status === 502
  );
});
test("CRM read and write routes are admin only and never send WhatsApp messages", async (t) => {
  const native = globalThis.fetch,
    old = process.env.AIRTABLE_API_KEY;
  let role = "owner",
    calls = 0;
  process.env.AIRTABLE_API_KEY = "fixture";
  globalThis.fetch = async (url, options) => {
    calls++;
    assert.match(
      String(url),
      /^https:\/\/api.airtable.com\/v0\/appOpSvZI6AHA0DxY\/tblSX7a2jlDUHOm5H/
    );
    return Response.json(
      options.method === "PATCH" ? { id: "recABCDEFGHIJKLMN" } : { records: [] }
    );
  };
  const app = express();
  app.use(express.json());
  app.use((req, _res, next) => {
    req.user = { id: "fixture", role };
    next();
  });
  app.use("/admin", adminRouter);
  const server = app.listen(0, "127.0.0.1");
  await new Promise((r) => server.once("listening", r));
  t.after(() => {
    globalThis.fetch = native;
    if (old === undefined) delete process.env.AIRTABLE_API_KEY;
    else process.env.AIRTABLE_API_KEY = old;
    server.closeAllConnections();
    server.close();
  });
  const base = `http://127.0.0.1:${server.address().port}/admin/outreach`,
    patch = () =>
      native(base + "/recABCDEFGHIJKLMN", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "تم الرد", notes: "" }),
      });
  assert.equal((await native(base + "?source=legacy")).status, 403);
  assert.equal((await patch()).status, 403);
  assert.equal(calls, 0);
  role = "admin";
  assert.equal((await native(base + "?source=legacy")).status, 200);
  assert.equal((await patch()).status, 200);
  assert.equal(calls, 2);
});
