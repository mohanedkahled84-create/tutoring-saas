import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import http from "node:http";
import express from "express";
import { publicHomeworkRouter } from "../dist/features/homework/routes.js";
import { delegatedClientScope } from "../dist/shared/delegatedClient.js";
import { generateParentPortalToken } from "../dist/shared/utils/tokens.js";
import { config } from "../dist/shared/config/index.js";
import {
  purgeApprovedHomework,
  createHomeworkCleanupWorker,
} from "../dist/features/homework/cleanup.js";
import {
  homeworkExpired,
  homeworkStatus,
  renderHomeworkUpload,
} from "../../web/src/components/HomeworkSubmissionUI.js";
const tenant = randomUUID(),
  student = randomUUID(),
  material = randomUUID();
test("Basic ordinary homework can submit while expired subscriptions and Pro-only materials stay blocked", async () => {
  let plan = { legacy: false, active: true, teaching_platform: false },
    type = "pdf",
    writes = 0;
  const db = {
    storage: {
      from: () => ({
        createSignedUrl: async () => ({
          data: { signedUrl: "https://fixture.invalid/file.pdf" },
          error: null,
        }),
      }),
    },
    rpc: async (name) => {
      if (name === "commercial_limits") return { data: plan };
      if (["homework_target_allowed", "homework_accepts_submission"].includes(name))
        return { data: true };
      if (name === "submit_verified_homework") {
        writes++;
        return { data: { id: "saved" } };
      }
      throw Error(name);
    },
    from: (table) => {
      const builder = {
        select() {
          return builder;
        },
        eq() {
          return builder;
        },
        single: async () => ({ data: { type } }),
        maybeSingle: async () => ({ data: null }),
      };
      return builder;
    },
  };
  const app = express();
  app.use(express.json());
  app.use((req, res, next) => delegatedClientScope.run(db, next));
  app.use("/submit", publicHomeworkRouter);
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  try {
    const send = () =>
      fetch(`http://127.0.0.1:${server.address().port}/submit/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token: generateParentPortalToken(student, tenant),
          material_id: material,
          file_url: `${config.supabaseUrl}/storage/v1/object/public/homework-private/${tenant}/${material}/${student}_test.pdf`,
          file_name: "test.pdf",
        }),
      });
    assert.equal((await send()).status, 200);
    assert.equal(writes, 1);
    type = "video";
    assert.equal((await send()).status, 403);
    assert.equal(writes, 1);
    type = "pdf";
    plan = { ...plan, active: false };
    assert.equal((await send()).status, 403);
    assert.equal(writes, 1);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
test("deadline closes after the Cairo calendar day; submitted work remains distinct from missing work", () => {
  assert.equal(homeworkExpired({ due_date: "2026-11-30" }, "2026-11-30"), false);
  assert.equal(homeworkExpired({ due_date: "2026-11-29" }, "2026-11-30"), true);
  assert.equal(homeworkExpired({}, "2026-11-30"), false);
  const expired = { id: material, due_date: "2000-01-01", submission_status: "unsubmitted" };
  assert.doesNotMatch(renderHomeworkUpload(expired), /type="file"/);
  assert.match(homeworkStatus(expired), /لم يتم التسليم/);
  assert.match(renderHomeworkUpload({ id: material, due_date: "2999-01-01" }), /type="file"/);
  assert.doesNotMatch(
    renderHomeworkUpload({ id: material, submission_status: "approved" }),
    /type="file"/
  );
});
function cleanupFixture() {
  const row = {
    id: randomUUID(),
    tenant_id: tenant,
    material_id: material,
    student_id: student,
    status: "approved",
    file_url: `${tenant}/${material}/${student}_file.pdf`,
    file_size: 100,
  };
  let fail = true,
    removed = 0;
  const db = {
    storage: {
      from: () => ({
        remove: async () => {
          removed++;
          return { error: fail ? new Error("storage unavailable") : null };
        },
      }),
    },
    from() {
      let update = null,
        filters = [];
      const builder = {
        select() {
          return builder;
        },
        eq(key, value) {
          filters.push([key, value]);
          return builder;
        },
        neq() {
          return builder;
        },
        limit() {
          return builder;
        },
        not() {
          return builder;
        },
        order() {
          return builder;
        },
        gt() {
          return builder;
        },
        update(value) {
          update = value;
          return builder;
        },
        then(resolve, reject) {
          if (update) {
            const matches = filters.every(([key, value]) => row[key] === value);
            if (matches) Object.assign(row, update);
            return Promise.resolve({ data: matches ? [{ id: row.id }] : [], error: null }).then(
              resolve,
              reject
            );
          }
          return Promise.resolve({ data: [], error: null }).then(resolve, reject);
        },
      };
      return builder;
    },
  };
  return {
    row,
    db,
    succeed() {
      fail = false;
    },
    get removed() {
      return removed;
    },
  };
}
test("failed Storage deletion retains a durable reference and quota, then a retry clears both after success", async () => {
  const fixture = cleanupFixture();
  await assert.rejects(purgeApprovedHomework(fixture.db, fixture.row), /storage unavailable/);
  assert.equal(fixture.row.file_size, 100);
  assert.ok(fixture.row.file_url);
  fixture.succeed();
  assert.equal(await purgeApprovedHomework(fixture.db, fixture.row), true);
  assert.equal(fixture.row.file_size, 0);
  assert.equal(fixture.row.file_url, null);
  assert.equal(fixture.row.file_purged, true);
});
test("cleanup never deletes a foreign tenant path, an unreviewed file, or clears a newer upload", async () => {
  const f = cleanupFixture();
  f.succeed();
  assert.equal(await purgeApprovedHomework(f.db, { ...f.row, status: "pending" }), false);
  assert.equal(await purgeApprovedHomework(f.db, { ...f.row, tenant_id: randomUUID() }), false);
  assert.equal(f.removed, 0);
  const stale = { ...f.row };
  f.row.file_url = `${tenant}/${material}/${student}_new.pdf`;
  assert.equal(await purgeApprovedHomework(f.db, stale), false);
  assert.match(f.row.file_url, /_new.pdf$/);
  assert.equal(f.row.file_size, 100);
});

test('cleanup worker does not overlap scans or continue after shutdown',async()=>{
 let release,queries=0;const pending=new Promise(resolve=>release=resolve);const builder={select(){return this;},eq(){return this;},not(){return this;},order(){return this;},limit(){return pending;}};const db={from(){queries++;return builder;}};const worker=createHomeworkCleanupWorker(db);const first=worker.tick();await worker.tick();assert.equal(queries,1);worker.stop();release({data:[],error:null});await first;await worker.tick();assert.equal(queries,1);
});
