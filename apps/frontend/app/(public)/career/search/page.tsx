import { redirect } from "next/navigation";

// Giữ liên kết cũ hoạt động sau khi gộp tìm kiếm vào trang Việc làm.
export default async function LegacyJobSearch({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(await searchParams)) {
    if (key !== "tab" && typeof value === "string" && value)
      query.set(key, value);
  }
  redirect(`/career${query.size ? `?${query}` : ""}#career-jobs`);
}
