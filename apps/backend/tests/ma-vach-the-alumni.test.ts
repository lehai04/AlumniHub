import assert from "node:assert/strict";
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import test from "node:test";
import {
  BarcodeFormat,
  BinaryBitmap,
  DecodeHintType,
  HybridBinarizer,
  MultiFormatReader,
  RGBLuminanceSource,
} from "@zxing/library";
import type { Pool } from "pg";
import sharp from "sharp";
import { applicationStore } from "../src/ho-so-dang-ky.ts";
import {
  alumniCardBarcode,
  normalizeCardCode,
} from "../src/ma-vach-the-alumni.ts";
import { createHttpServer } from "../src/may-chu-http.ts";
import type { eventStore } from "../src/su-kien.ts";

async function decode(bytes: Buffer) {
  const { data, info } = await sharp(bytes)
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const reader = new MultiFormatReader();
  reader.setHints(
    new Map([[DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.CODE_128]]]),
  );
  return reader
    .decode(
      new BinaryBitmap(
        new HybridBinarizer(
          new RGBLuminanceSource(
            new Uint8ClampedArray(data),
            info.width,
            info.height,
          ),
        ),
      ),
    )
    .getText();
}

test("Code 128 round-trips distinct issued codes, remains stable and scans at card width", async () => {
  const codes = ["ALN 021226 000128", "ALN 021226 000129", "VLU-001"];
  for (const code of codes) {
    const barcode = await alumniCardBarcode(code);
    assert.equal(await decode(barcode), code);
    assert.deepEqual(await alumniCardBarcode(code), barcode);
    const scaled = await sharp(barcode).resize({ width: 320 }).png().toBuffer();
    assert.equal(await decode(scaled), code);
  }
  assert.equal(normalizeCardCode("  aln  021226 000128\r\n"), codes[0]);
  for (const invalid of ["", "A", "<script>", "a".repeat(100), null])
    assert.throws(() => normalizeCardCode(invalid));
});

test("scanned codes filter the registered profile using a bound exact code", async () => {
  const calls: { sql: string; values: unknown[] }[] = [];
  const rows = [{ full_name: "Nguyễn Minh Anh", code: "ALN 021226 000128" }];
  const store = applicationStore({
    async query(sql: string, values: unknown[]) {
      calls.push({ sql, values });
      return { rows };
    },
  } as unknown as Pool);
  assert.deepEqual(await store.list("aln 021226 000128"), {
    applications: rows,
  });
  assert.match(calls[0].sql, /WHERE c.code = \$1/);
  assert.deepEqual(calls[0].values, ["ALN 021226 000128"]);
  await assert.rejects(store.list("' OR 1=1 --"));
  assert.equal(calls.length, 1);
});

test("barcode is owner-only, unavailable before approval or after revocation, and lookup is admin-only", async (t) => {
  const ownerId = "70e61fc5-a714-464e-acb9-44364012c615";
  let active = true;
  let approved = true;
  let readOwner = "";
  let searchedCode: string | undefined;
  const applications = {
    async authenticate(email: unknown, password: unknown) {
      return email === "owner@example.test" &&
        password === "owner-password-only"
        ? ownerId
        : null;
    },
    async own(id: string) {
      readOwner = id;
      return {
        code: approved ? "ALN 021226 000128" : null,
        issued_at: approved ? "2026-12-02" : null,
        revoked_at: active ? null : "2026-12-03",
      };
    },
    async list(code?: string) {
      searchedCode = code;
      return { applications: [{ full_name: "Nguyễn Minh Anh", code }] };
    },
  } as unknown as ReturnType<typeof applicationStore>;
  const server = createHttpServer(
    { version: "test", commit: "test" },
    async () => true,
    () => {},
    {} as ReturnType<typeof eventStore>,
    undefined,
    applications,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    {
      staffPasswords: {
        admin: "admin-password-only",
        reviewer: "reviewer-password-only",
      },
    },
  );
  server.listen(0, "127.0.0.1");
  t.after(() => server.close());
  await once(server, "listening");
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  async function login(path: string, body: object) {
    const response = await fetch(base + path, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    assert.equal(response.status, 200);
    const cookie = response.headers.get("set-cookie");
    assert.ok(cookie);
    return cookie.split(";")[0];
  }
  const owner = await login("/api/session", {
    email: "owner@example.test",
    password: "owner-password-only",
  });
  const admin = await login("/api/admin/session", {
    username: "admin",
    password: "admin-password-only",
  });
  const barcode = "/api/applications/card-barcode";
  const lookup = "/api/admin/applications?code=ALN%20021226%20000128";
  assert.equal((await fetch(base + barcode)).status, 401);
  assert.equal(
    (await fetch(base + barcode, { headers: { cookie: admin } })).status,
    401,
  );
  assert.equal(
    (await fetch(base + lookup, { headers: { cookie: owner } })).status,
    403,
  );
  const response = await fetch(`${base}${barcode}?accountId=someone-else`, {
    headers: { cookie: owner },
  });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("content-type"), "image/png");
  assert.match(response.headers.get("cache-control") ?? "", /no-store/);
  assert.equal(readOwner, ownerId);
  assert.equal(
    await decode(Buffer.from(await response.arrayBuffer())),
    "ALN 021226 000128",
  );
  active = false;
  assert.equal(
    (await fetch(base + barcode, { headers: { cookie: owner } })).status,
    404,
  );
  active = true;
  approved = false;
  assert.equal(
    (await fetch(base + barcode, { headers: { cookie: owner } })).status,
    404,
  );
  assert.equal(
    (await fetch(base + lookup, { headers: { cookie: admin } })).status,
    200,
  );
  assert.equal(searchedCode, "ALN 021226 000128");
});
