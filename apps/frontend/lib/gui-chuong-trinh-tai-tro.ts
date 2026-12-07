import {
  mutationResult,
  redirectExpiredUnitSession,
} from "./gui-thay-doi-du-lieu";

export function givingFilesError(files: File[]) {
  if (files.length < 1 || files.length > 5)
    return "Chọn từ 1 đến 5 file PDF trước khi gửi duyệt.";
  if (
    files.some(
      (file) =>
        !file.size ||
        file.size > 10485760 ||
        !/\.pdf$/i.test(file.name) ||
        (file.type && file.type !== "application/pdf"),
    )
  )
    return "Chỉ nhận file PDF hợp lệ, mỗi file tối đa 10 MB.";
  return null;
}

export async function submitGivingCampaign(
  apiBase: string,
  content: Record<string, unknown>,
  files: File[],
  onProgress: (message: string) => void,
) {
  let id: string | null = null;
  const invalid = givingFilesError(files);
  if (invalid) return { id, error: invalid };
  try {
    onProgress("Đang lưu chương trình…");
    const created = await mutationResult(apiBase, "POST", content);
    if (created.error) return { id, error: created.error };
    id = created.data.id;
    for (const [index, file] of files.entries()) {
      onProgress(`Đang tải hồ sơ ${index + 1}/${files.length}…`);
      const response = await fetch(`${apiBase}/${id}/documents`, {
        method: "POST",
        headers: {
          "content-type": "application/pdf",
          "x-file-name": encodeURIComponent(file.name),
        },
        body: file,
      });
      redirectExpiredUnitSession(apiBase, response.status);
      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        throw new Error(
          payload.error === "giving_pdf_required"
            ? `File “${file.name}” không phải PDF hợp lệ. Chương trình đã được lưu; hãy thay file này rồi gửi duyệt.`
            : `Chưa tải được file “${file.name}”. Chương trình và các file đã tải được giữ lại; hãy bổ sung hồ sơ rồi gửi duyệt.`,
        );
      }
    }
    // Mỗi lần tải PDF làm tăng revision; lấy lại phiên bản trước khi gửi duyệt.
    const response = await fetch(apiBase, { cache: "no-store" });
    redirectExpiredUnitSession(apiBase, response.status);
    if (!response.ok)
      throw new Error(
        "Chưa kiểm tra được hồ sơ vừa tải. Mở chương trình đã lưu để gửi duyệt.",
      );
    const campaigns: { id: string; revision: number }[] = await response.json();
    const saved = campaigns.find((campaign) => campaign.id === id);
    if (!saved)
      throw new Error(
        "Chưa tải được chương trình vừa lưu. Tải lại danh sách để tiếp tục gửi duyệt.",
      );
    onProgress("Đang gửi Admin kiểm duyệt…");
    const submitted = await mutationResult(`${apiBase}/${id}`, "POST", {
      action: "submit",
      revision: saved.revision,
    });
    return { id, error: submitted.error };
  } catch (reason) {
    return {
      id,
      error:
        reason instanceof Error
          ? reason.message
          : "Chưa gửi được chương trình. Vui lòng kiểm tra lại.",
    };
  }
}
