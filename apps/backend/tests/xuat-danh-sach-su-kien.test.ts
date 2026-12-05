/**
 * VAI TRÒ: Kiểm thử: tạo bảng tính danh sách đăng ký tham dự sự kiện.
 * CÁCH ĐỌC: Mỗi test mô tả một hành vi cần giữ đúng; chạy npm test ở gốc alumni-hub sau khi sửa logic.
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { strFromU8, unzipSync } from "fflate";
import { eventWorkbook } from "../src/xuat-danh-sach-su-kien.ts";

test("exports ticketing fields as Unicode text and numeric headcounts", () => {
  const book = eventWorkbook({
    slug: "ket-noi",
    title: "Kết nối & Gặp gỡ",
    starts_at: new Date("2030-04-01T10:00:00+07:00"),
    registrations: [
      {
        account_id: "sample",
        full_name: "=Nguyễn Văn A",
        email: "alumni@example.test",
        phone: "0987654321",
        alumni_code: "ALN 010430 000001",
        registered_at: "2030-03-28T02:30:00.000Z",
        guest_details: [
          {
            fullName: "Khách Một",
            phone: "0901234567",
            email: "guest@example.test",
          },
          { fullName: "Khách Hai", phone: "0912345678", email: "" },
        ],
        guests: 2,
        total: 3,
      },
    ],
  });
  const files = unzipSync(book);
  const sheet = strFromU8(files["xl/worksheets/sheet1.xml"]);
  assert.match(sheet, /Email đăng ký/);
  assert.match(sheet, /Kết nối &amp; Gặp gỡ/);
  assert.match(
    sheet,
    /<c t="inlineStr"><is><t xml:space="preserve">=Nguyễn Văn A<\/t>/,
  );
  assert.match(sheet, /alumni@example\.test/);
  assert.match(sheet, /<c><v>2<\/v><\/c><c><v>3<\/v><\/c>/);
  assert.match(sheet, /Khách Một/);
  assert.match(sheet, /Khách Hai/);
  assert.match(sheet, /0901234567/);
  assert.match(sheet, /0987654321/);
  assert.match(sheet, /SĐT người đăng ký/);
  assert.match(sheet, /guest@example.test/);
  assert.doesNotMatch(sheet, /<f>/);
});
