/** Tạo Code 128 từ đúng mã Alumni đã cấp; không sinh mã mới khi tải lại thẻ. */
import bwipjs from "bwip-js";
import { ApiError } from "./su-kien.ts";

export function normalizeCardCode(value: unknown) {
  if (typeof value !== "string" || value.length > 64)
    throw new ApiError(400, "invalid_card_code");
  const code = value.trim().replace(/\s+/g, " ").toUpperCase();
  if (!/^[A-Z0-9][A-Z0-9 -]{2,47}$/.test(code))
    throw new ApiError(400, "invalid_card_code");
  return code;
}

export function alumniCardBarcode(code: string) {
  return bwipjs.toBuffer({
    bcid: "code128",
    text: normalizeCardCode(code),
    scale: 3,
    height: 12,
    includetext: false,
    backgroundcolor: "FFFFFF",
    barcolor: "000000",
    paddingwidth: 12,
    paddingheight: 4,
  });
}
