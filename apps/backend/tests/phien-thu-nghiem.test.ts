import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { createSessions } from "../src/phien-thu-nghiem.ts";

const account = { id: "test:alumni", role: "alumni" as const };

function sessionFile(t: { after: (cleanup: () => void) => void }) {
  const directory = mkdtempSync(join(tmpdir(), "alumni-sessions-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  return join(directory, "sessions.json");
}

test("local sessions survive backend restarts without storing bearer tokens", (t) => {
  const file = sessionFile(t);
  const sessions = createSessions("alumni_session", false, file);
  const regular = sessions.issue(account, undefined);
  const remembered = sessions.issue(account, undefined, true);
  const restarted = createSessions("alumni_session", false, file);
  for (const session of [regular, remembered]) {
    assert.deepEqual(restarted.read(session.cookie), account);
    const token = session.cookie.split(";")[0].split("=")[1];
    assert.equal(readFileSync(file, "utf8").includes(token), false);
  }
  assert.equal(restarted.read("alumni_session=invalid"), null);
  assert.equal(
    createSessions("alumni_staff_session", false, file).read(regular.cookie),
    null,
  );
});

test("rotation, logout and password reset remain revoked after restart", (t) => {
  const file = sessionFile(t);
  const sessions = createSessions("alumni_session", false, file);
  const first = sessions.issue(account, undefined, true);
  const second = sessions.issue(account, first.cookie, true);
  const restarted = createSessions("alumni_session", false, file);
  assert.equal(restarted.read(first.cookie), null);
  assert.deepEqual(restarted.read(second.cookie), account);
  restarted.clear(second.cookie);
  const afterLogout = createSessions("alumni_session", false, file);
  assert.equal(afterLogout.read(second.cookie), null);
  const third = afterLogout.issue(account, undefined);
  const other = afterLogout.issue({ ...account, id: "another" }, undefined);
  afterLogout.revokeAccount(account.id);
  const afterReset = createSessions("alumni_session", false, file);
  assert.equal(afterReset.read(third.cookie), null);
  assert.deepEqual(afterReset.read(other.cookie), {
    ...account,
    id: "another",
  });
});

test("restarting does not extend persisted session expiration", (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: 1_000_000 });
  const file = sessionFile(t);
  const sessions = createSessions("alumni_session", false, file);
  const regular = sessions.issue(account, undefined);
  const remembered = sessions.issue(account, undefined, true);
  t.mock.timers.tick(8 * 60 * 60 * 1000);
  const restarted = createSessions("alumni_session", false, file);
  assert.equal(restarted.read(regular.cookie), null);
  assert.deepEqual(restarted.read(remembered.cookie), account);
  t.mock.timers.tick((30 * 24 - 8) * 60 * 60 * 1000);
  assert.equal(
    createSessions("alumni_session", false, file).read(remembered.cookie),
    null,
  );
});

test("session cookies expire after eight hours; remembered sessions last thirty days", (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: 1_000_000 });
  const sessions = createSessions("alumni_session", true);
  const regular = sessions.issue(account, undefined);
  const remembered = sessions.issue(account, undefined, true);
  assert.doesNotMatch(regular.cookie, /Max-Age|Expires/);
  assert.match(remembered.cookie, /Max-Age=2592000/);
  for (const { cookie } of [regular, remembered]) {
    assert.match(cookie, /HttpOnly; SameSite=Strict; Secure/);
    assert.deepEqual(sessions.read(cookie), account);
  }
  t.mock.timers.tick(8 * 60 * 60 * 1000);
  assert.equal(sessions.read(regular.cookie), null);
  assert.deepEqual(sessions.read(remembered.cookie), account);
  t.mock.timers.tick((30 * 24 - 8) * 60 * 60 * 1000);
  assert.equal(sessions.read(remembered.cookie), null);
});

test("login rotates remembered tokens and logout revokes them", () => {
  const sessions = createSessions("alumni_session", false);
  const first = sessions.issue(account, undefined, true);
  const second = sessions.issue(account, first.cookie, true);
  assert.equal(sessions.read(first.cookie), null);
  assert.deepEqual(sessions.read(second.cookie), account);
  assert.match(sessions.clear(second.cookie), /Max-Age=0/);
  assert.equal(sessions.read(second.cookie), null);
});
