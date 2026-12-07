import assert from "node:assert/strict";
import test from "node:test";
import type { Pool } from "pg";
import { applicationFieldError } from "../src/dinh-dang-ho-so.ts";
import { applicationStore } from "../src/ho-so-dang-ky.ts";

test("registration accepts Vietnamese phone formats and normal email addresses", () => {
  for (const phone of [
    "0901234567",
    "0351234567",
    "+84901234567",
    "02838221234",
    "+842838221234",
  ])
    assert.equal(applicationFieldError("phone", phone), "", phone);
  for (const email of [
    "mai.demo@example.test",
    "ten.ho+alumni@sub.example.com",
  ])
    assert.equal(applicationFieldError("email", email), "", email);
  assert.equal(applicationFieldError("identifier", "079203012345", "cccd"), "");
});

test("registration API rejects malformed contact and identity data before inserting", async () => {
  let queries = 0;
  const store = applicationStore({
    query: async () => {
      queries++;
      throw Error("unexpected insert");
    },
  } as unknown as Pool);
  const base = {
    email: "demo@example.test",
    fullName: "Demo",
    faculty: "CNTT",
    phone: "0901234567",
    identifierType: "cccd",
    identifier: "079203012345",
    password: "ValidPass123",
  };
  const invalid = [
    ...[
      "1234567890",
      "090123456",
      "09012345678",
      "09012abc67",
      "+840901234567",
    ].map((phone) => ({ phone })),
    ...["12345678901", "1234567890123", "07920301234a", "079 203012345"].map(
      (identifier) => ({ identifier }),
    ),
    ...[
      "abc",
      "a@b",
      "a..b@example.com",
      ".a@example.com",
      "a@-example.com",
      "a@example..com",
      "a@exam ple.com",
    ].map((email) => ({ email })),
  ];
  for (const fields of invalid)
    await assert.rejects(store.register({ ...base, ...fields }), {
      status: 400,
    });
  assert.equal(queries, 0);
});

test("registration stores +84 phone numbers consistently", async () => {
  let saved: unknown[] = [];
  const store = applicationStore({
    query: async (_sql: string, values: unknown[]) => {
      saved = values;
      return { rows: [{ id: "demo" }] };
    },
  } as unknown as Pool);
  await store.register({
    email: "Demo@Example.test",
    fullName: "Demo",
    faculty: "CNTT",
    phone: "+84901234567",
    identifierType: "cccd",
    identifier: "079203012345",
    password: "ValidPass123",
  });
  assert.equal(saved[0], "demo@example.test");
  assert.equal(saved[6], "0901234567");
});
