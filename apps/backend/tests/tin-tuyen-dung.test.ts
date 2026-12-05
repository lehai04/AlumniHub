/**
 * VAI TRÒ: Kiểm thử: kiểu dữ liệu và quy tắc cho tin tuyển dụng.
 * CÁCH ĐỌC: Mỗi test mô tả một hành vi cần giữ đúng; chạy npm test ở gốc alumni-hub sau khi sửa logic.
 */
import assert from "node:assert/strict";
import test from "node:test";
import { jobValues } from "../src/tin-tuyen-dung.ts";

const basic = {
  title: "Lập trình viên",
  company: "Công ty kiểm thử",
  location: "TP. Hồ Chí Minh",
  mode: "onsite",
  description: "Mô tả công việc",
};
const details = {
  version: 1,
  category: "Công nghệ thông tin",
  level: "Nhân viên",
  experience: "1 – 2 năm",
  vacancies: 2,
  employment: "full-time",
  salaryMode: "range",
  salaryMin: 10000000,
  salaryMax: 20000000,
  deadline: "2099-12-31",
  requirements: "Có kiến thức phù hợp",
  benefits: "Bảo hiểm và đào tạo",
  contactName: "Nhân sự",
  contactEmail: "hr@example.test",
};
test("Tin cũ giữ nguyên giao thức; nháp mới có thể lưu thiếu phần nội dung", () => {
  assert.equal(jobValues(basic)[4], basic.description);
  assert.equal(jobValues({ ...basic, description: "", details })[4], "");
  assert.throws(() => jobValues({ ...basic, description: "", details }, true));
});
test("Đăng tuyển kiểm tra đầy đủ nội dung, liên hệ, lương và hạn nộp", () => {
  assert.equal(
    (jobValues({ ...basic, details }, true)[5] as { vacancies: number })
      .vacancies,
    2,
  );
  for (const change of [
    { salaryMin: 30000000 },
    { vacancies: 0 },
    { vacancies: 1.5 },
    { deadline: "2026-02-30" },
    { deadline: "0000-01-01" },
    { deadline: "2000-01-01" },
    { contactEmail: "bad" },
    { website: "javascript:alert(1)" },
    { website: "https://user:password@example.test" },
    { requirements: "" },
    { version: 2 },
  ]) {
    assert.throws(() =>
      jobValues({ ...basic, details: { ...details, ...change } }, true),
    );
  }
});
