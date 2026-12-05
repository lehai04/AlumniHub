/**
 * VAI TRÒ: Kiểm thử: nghiệp vụ đăng ký và giao diện sự kiện.
 * CÁCH ĐỌC: Mỗi test mô tả một hành vi cần giữ đúng; chạy npm test ở gốc alumni-hub sau khi sửa logic.
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { eventDeadlinePassed, validateEventGuests } from "../src/su-kien.ts";

test("allows registration and cancellation at their exact cutoffs", () => {
  const startsAt = new Date("2030-04-01T10:00:00+07:00");
  for (const hours of [12, 24] as const) {
    const cutoff = startsAt.getTime() - hours * 3_600_000;
    assert.equal(eventDeadlinePassed(startsAt, hours, cutoff - 1), false);
    assert.equal(eventDeadlinePassed(startsAt, hours, cutoff), false);
    assert.equal(eventDeadlinePassed(startsAt, hours, cutoff + 1), true);
  }
});

test("guest details require matching counts, names and valid contacts, capped at five", () => {
  const guest = {
    fullName: "  Nguyễn Văn A  ",
    phone: " 0901234567 ",
    email: "",
  };
  assert.deepEqual(validateEventGuests(0, undefined), []);
  assert.deepEqual(validateEventGuests(1, [guest]), [
    { fullName: "Nguyễn Văn A", phone: "0901234567", email: "" },
  ]);
  assert.equal(
    validateEventGuests(
      5,
      Array.from({ length: 5 }, () => guest),
    ).length,
    5,
  );
  for (const count of [-1, 1.5, 6, "1", null])
    assert.throws(() => validateEventGuests(count, []), /invalid_guests/);
  for (const details of [
    undefined,
    [],
    [guest, guest],
    [null],
    [{ ...guest, fullName: " " }],
    [{ ...guest, phone: "123" }],
    [{ ...guest, phone: "090abcdefgh" }],
    [{ ...guest, email: "invalid" }],
  ])
    assert.throws(
      () => validateEventGuests(1, details),
      /invalid_guest_details/,
    );
  assert.deepEqual(
    validateEventGuests(1, [{ ...guest, email: " guest@example.test " }])[0]
      .email,
    "guest@example.test",
  );
});
