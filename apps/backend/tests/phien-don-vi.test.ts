import assert from "node:assert/strict";
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import { test } from "node:test";
import type { givingStore } from "../src/dong-hanh-tai-tro.ts";
import { createHttpServer } from "../src/may-chu-http.ts";
import { ApiError, type eventStore } from "../src/su-kien.ts";

test("unit sign-in requires assignment and stays isolated from staff and alumni sessions", async (t) => {
  let active = false;
  const unit = {
    account_id: "local:reviewer",
    name: "Trường Đại học Văn Lang",
    active: true,
  };
  const giving = {
    async units() {
      if (!active) throw new ApiError(403, "giving_unit_required");
      return [unit];
    },
    async list() {
      if (!active) throw new ApiError(403, "giving_unit_required");
      return [];
    },
  } as unknown as ReturnType<typeof givingStore>;
  const passwords = {
    admin: "test-admin-password-2026",
    alumni: "test-alumni-password-2026",
    reviewer: "test-unit-password-2026",
  };
  const server = createHttpServer(
    { version: "0.1.0", commit: "local" },
    async () => true,
    () => {},
    {} as ReturnType<typeof eventStore>,
    passwords,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    {},
    undefined,
    giving,
  );
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(
    () =>
      new Promise<void>((resolve, reject) =>
        server.close((error) => (error ? reject(error) : resolve())),
      ),
  );
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const call = (
    path: string,
    method = "GET",
    data?: Record<string, unknown>,
    cookie = "",
  ) =>
    fetch(`${base}${path}`, {
      method,
      headers: { "content-type": "application/json", cookie },
      ...(data ? { body: JSON.stringify(data) } : {}),
    });
  const input = { username: "reviewer", password: passwords.reviewer };
  assert.equal((await call("/api/unit/session", "POST", input)).status, 403);
  assert.equal(
    (
      await call("/api/unit/session", "POST", {
        username: "admin",
        password: passwords.admin,
      })
    ).status,
    401,
  );
  active = true;
  const alumniLogin = await call("/api/session", "POST", {
    username: "alumni",
    password: passwords.alumni,
  });
  const alumniCookie = alumniLogin.headers.getSetCookie()[0].split(";")[0];
  const unitLogin = await call(
    "/api/unit/session",
    "POST",
    input,
    alumniCookie,
  );
  assert.equal(unitLogin.status, 200);
  const cookies = unitLogin.headers.getSetCookie();
  const unitCookie = cookies
    .find((value) => value.startsWith("alumni_unit_session="))
    ?.split(";")[0];
  assert.ok(unitCookie);
  assert.ok(
    cookies.some(
      (value) =>
        value.startsWith("alumni_session=") && value.includes("Max-Age=0"),
    ),
  );
  assert.equal(
    (await (await call("/api/session", "GET", undefined, alumniCookie)).json())
      .account,
    null,
  );
  const session = await (
    await call("/api/unit/session", "GET", undefined, unitCookie)
  ).json();
  assert.equal(session.unit.name, unit.name);
  assert.equal(
    (await call("/api/unit/giving", "GET", undefined, unitCookie)).status,
    200,
  );
  assert.equal(
    (await call("/api/admin/giving", "GET", undefined, unitCookie)).status,
    401,
  );
  assert.equal(
    (await call("/api/giving/mine", "GET", undefined, unitCookie)).status,
    401,
  );
  assert.equal(
    (
      await call(
        "/api/unit/giving/units",
        "POST",
        { accountId: "hijack" },
        unitCookie,
      )
    ).status,
    403,
  );
  active = false;
  assert.equal(
    (
      await (
        await call("/api/unit/session", "GET", undefined, unitCookie)
      ).json()
    ).account,
    null,
  );
  assert.equal(
    (await call("/api/unit/giving", "GET", undefined, unitCookie)).status,
    403,
  );
  active = true;
  const switched = await call(
    "/api/session",
    "POST",
    { username: "alumni", password: passwords.alumni },
    unitCookie,
  );
  assert.equal(switched.status, 200);
  assert.equal(
    (
      await (
        await call("/api/unit/session", "GET", undefined, unitCookie)
      ).json()
    ).account,
    null,
  );
  const relogin = await call("/api/unit/session", "POST", input);
  const current = relogin.headers.getSetCookie()[0].split(";")[0];
  assert.equal(
    (await call("/api/unit/session", "DELETE", {}, current)).status,
    200,
  );
  assert.equal(
    (await call("/api/unit/giving", "GET", undefined, current)).status,
    401,
  );
});
