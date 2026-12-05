/**
 * VAI TRÒ: Điểm tiếp nhận yêu cầu HTTP trong khu vực api/[...path].
 * CÁCH ĐỌC: Đọc các hàm export bên dưới để tìm điểm gọi; giữ nguyên tên trường API khi chỉ chỉnh giao diện.
 */
import { backendRequest } from "../../../lib/ket-noi-may-chu";

type Context = { params: Promise<{ path: string[] }> };
// Giữ cùng origin với giao diện và chuyển phiên đăng nhập đến backend để kiểm tra quyền.
async function forward(request: Request, { params }: Context) {
  const { path } = await params;
  const alumniAsset =
    path.length === 5 &&
    path[0] === "admin" &&
    path[1] === "pages" &&
    path[2] === "alumni-card" &&
    path[3] === "images" &&
    /^alumni[a-f0-9]{32}$/.test(path[4]);
  const givingPath =
    path.length === 5 &&
    (path[0] === "admin" || path[0] === "unit") &&
    path[1] === "giving";
  if (
    (path.length > 4 && !alumniAsset && !givingPath) ||
    !path.every((segment) => /^[a-z0-9-]{1,80}$/.test(segment))
  )
    return Response.json({ error: "not_found" }, { status: 404 });
  if (
    request.method !== "GET" &&
    request.headers.get("sec-fetch-site") === "cross-site"
  )
    return Response.json({ error: "forbidden" }, { status: 403 });
  const headers = new Headers();
  for (const name of [
    "cookie",
    "content-type",
    "x-cv-name",
    "x-file-name",
    "content-length",
    "range",
  ]) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  const init: RequestInit & { duplex?: "half" } = {
    method: request.method,
    headers,
    redirect: "manual",
    signal: AbortSignal.timeout(
      path[0] === "community" && path[1] === "media" ? 600000 : 15000,
    ),
  };
  if (request.body) {
    init.body = request.body;
    init.duplex = "half";
  }
  try {
    const result = await backendRequest(
      `/api/${path.join("/")}${new URL(request.url).search}`,
      init,
    );
    const headers = new Headers({
      "content-type":
        result.headers.get("content-type") ?? "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
    });
    for (const key of [
      "location",
      "content-range",
      "accept-ranges",
      "content-length",
    ]) {
      const value = result.headers.get(key);
      if (value) headers.set(key, value);
    }
    for (const cookie of result.headers.getSetCookie())
      headers.append("set-cookie", cookie);
    const attachment = result.headers.get("content-disposition");
    if (attachment) headers.set("content-disposition", attachment);
    const policy = result.headers.get("content-security-policy");
    if (policy) headers.set("content-security-policy", policy);
    return new Response(result.body, { status: result.status, headers });
  } catch {
    return Response.json({ error: "backend_unavailable" }, { status: 503 });
  }
}

export {
  forward as GET,
  forward as POST,
  forward as PATCH,
  forward as PUT,
  forward as DELETE,
};
