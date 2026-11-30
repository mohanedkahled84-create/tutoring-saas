import test from "node:test";
import assert from "node:assert/strict";
import {
  recordedGroupsToday,
  sessionArchiveRows,
} from "../../web/src/components/SessionHistory.js";
import {
  renderSessionsView,
  registerSessionsActions,
} from "../../web/src/components/SessionsView.js";
import { portalCairoClock } from "../../web/src/utils/portalClock.js";
test("completed and running regular classes cannot reappear in standby, without suppressing another day or an extra class", () => {
  const date = portalCairoClock().date,
    rows = [
      { id: "ended", group_id: "finished", session_date: date, status: "ended" },
      { group_id: "running", session_date: date, status: "in_progress" },
      { group_id: "extra", session_date: date, status: "ended", is_extra: true },
      { group_id: "old", session_date: "2020-01-01", status: "ended" },
    ];
  assert.deepEqual([...recordedGroupsToday(rows, date)], ["finished", "running"]);
  const markup = renderSessionsView({ scheduleRecords: rows }, { role: "teacher" }, [
    { id: "finished", name: "Finished group" },
    { id: "running", name: "Running group" },
    { id: "extra", name: "Extra group" },
  ]);
  assert.doesNotMatch(markup, /startSessionForGroup\('finished'|startSessionForGroup\('running'/);
  assert.match(markup, /startSessionForGroup\('extra'/);
  assert.match(markup, /openSessionArchive/);
});
test("returning to groups retains the finished record and archive rows escape customer content", () => {
  const prior = globalThis.localStorage;
  globalThis.localStorage = { removeItem() {} };
  try {
    const app = {
      sessionState: {
        id: "ended",
        group: { id: "group" },
        session_date: portalCairoClock().date,
        status: "ended",
      },
      stopLiveSessionSync() {},
      updateNavbarBadge() {},
      showToast() {},
      renderMainContent() {},
    };
    registerSessionsActions(app);
    app.stopLiveSessionSync = () => {};
    app.updateNavbarBadge = () => {};
    app.resetActiveSession();
    assert.equal(app.sessionState.id, null);
    assert.equal(app.sessionState.scheduleRecords[0].id, "ended");
    const markup = sessionArchiveRows(
      [{ id: "safe", group_id: "group", session_date: "2026-11-29", status: "ended" }],
      [{ id: "group", name: "<img src=x onerror=alert(1)>" }]
    );
    assert.doesNotMatch(markup, /<img/);
    assert.match(markup, /&lt;img/);
  } finally {
    if (prior === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = prior;
  }
});
