/** Quy tắc thuần dùng chung cho API và biểu mẫu đăng ký. */
export function applicationFieldError(
  field: string,
  value: string,
  identifierType = "mssv",
): string {
  const input = value.trim();
  if (
    field === "phone" &&
    !/^(?:0[35789]\d{8}|02\d{9})$/.test(input.replace(/^\+84/, "0"))
  )
    return "Nhập số di động Việt Nam gồm 10 chữ số hoặc số bàn gồm 11 chữ số; có thể dùng +84 thay số 0 đầu.";
  if (field === "identifier") {
    if (identifierType === "cccd" && !/^\d{12}$/.test(input))
      return "CCCD phải gồm đúng 12 chữ số.";
    if (identifierType === "mssv" && !/^[A-Za-z0-9]{4,24}$/.test(input))
      return "MSSV phải gồm 4–24 chữ cái hoặc chữ số, không có khoảng trắng.";
  }
  if (field === "email") {
    const parts = input.split("@");
    const local = parts[0] ?? "";
    const domain = parts[1] ?? "";
    if (
      input.length > 254 ||
      parts.length !== 2 ||
      local.length > 64 ||
      !/^[A-Za-z0-9!#$%&'*+/=?^_`{|}~.-]+$/.test(local) ||
      local.startsWith(".") ||
      local.endsWith(".") ||
      local.includes("..") ||
      !/^(?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,63}$/.test(
        domain,
      )
    )
      return "Nhập email đúng định dạng, ví dụ: ten@example.com.";
  }
  return "";
}
