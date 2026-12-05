/**
 * VAI TRÒ: Kiểm thử: đọc và kiểm tra danh mục địa điểm hành chính.
 * CÁCH ĐỌC: Mỗi test mô tả một hành vi cần giữ đúng; chạy npm test ở gốc alumni-hub sau khi sửa logic.
 */
import assert from "node:assert/strict";
import test from "node:test";
import { locationStore, resolveJobLocation } from "../src/danh-muc-dia-diem.ts";
import { careerSearchQuery } from "../src/tim-kiem-viec-lam.ts";

const province = {
  code: 79,
  name: "Thành phố Hồ Chí Minh",
  division_type: "thành phố trung ương",
};
const ward = {
  code: 26734,
  name: "Phường Bến Cát",
  division_type: "phường",
  province_code: 79,
};
test("Administrative API caches requests, pads codes, validates province/ward relationships", async () => {
  let calls = 0;
  const request = (async (url: string | URL | Request) => {
    calls++;
    return Response.json(
      String(url).includes("p/79")
        ? { ...province, wards: [ward] }
        : [province],
    );
  }) as typeof fetch;
  const directory = locationStore(request);
  const [first, second] = await Promise.all([
    directory.provinces(),
    directory.provinces(),
  ]);
  assert.deepEqual(first, second);
  assert.equal(calls, 1);
  assert.equal((await directory.wards("79")).items[0].code, "26734");
  assert.equal(calls, 2);
  await assert.rejects(() => directory.wards("../../"), {
    message: "invalid_province",
  });
  await assert.rejects(() => directory.wards("99"), {
    message: "province_not_found",
  });
});
test("Provider outage uses a bounded stale cache and never fabricates an empty catalogue", async () => {
  let clock = Date.now(),
    available = true;
  const request = (async () => {
    if (!available) throw new Error("Offline");
    return Response.json([province]);
  }) as typeof fetch;
  const directory = locationStore(request, () => clock);
  assert.equal((await directory.provinces()).stale, false);
  available = false;
  clock += 7 * 3600000;
  assert.equal((await directory.provinces()).stale, true);
  clock += 8 * 86400000;
  await assert.rejects(() => directory.provinces(), {
    message: "locations_unavailable",
  });
  const malformed = locationStore((async () =>
    Response.json({
      ...province,
      wards: [{ ...ward, province_code: 1 }],
    })) as typeof fetch);
  await assert.rejects(() => malformed.provinces(), {
    message: "locations_unavailable",
  });
});
test("Posting resolves canonical names and rejects a ward outside the chosen province", async () => {
  const directory = locationStore((async (url: string | URL | Request) =>
    Response.json(
      String(url).includes("p/79")
        ? { ...province, wards: [ward] }
        : [province],
    )) as typeof fetch);
  const result = await resolveJobLocation(
    {
      location: "Spoofed name",
      details: {
        provinceCode: "79",
        wardCode: "26734",
        wardName: "Spoofed ward",
      },
    },
    directory,
  );
  assert.equal(result.location, province.name);
  assert.equal((result.details as Record<string, unknown>).wardName, ward.name);
  await assert.rejects(
    () =>
      resolveJobLocation(
        { details: { provinceCode: "79", wardCode: "00001" } },
        directory,
      ),
    { message: "invalid_ward" },
  );
  assert.deepEqual(
    await resolveJobLocation({ location: "TP. Hồ Chí Minh" }, directory),
    { location: "TP. Hồ Chí Minh" },
  );
});
test("Location search handles legacy labels, exact ward codes, and invalid input", () => {
  const query = careerSearchQuery(
    new URLSearchParams({
      location: "Thành phố Hồ Chí Minh",
      provinceCode: "79",
      wardCode: "26734",
    }),
  );
  assert.ok(query.where.includes("provinceCode"));
  assert.ok(query.where.includes("wardCode"));
  assert.ok(query.values.includes("Hồ Chí Minh"));
  assert.ok(query.values.includes("26734"));
  assert.throws(
    () => careerSearchQuery(new URLSearchParams({ provinceCode: "abc" })),
    { message: "invalid_career_fields" },
  );
});
