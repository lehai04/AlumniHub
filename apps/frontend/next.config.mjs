/** @type {import("next").NextConfig} */
export default {
  poweredByHeader: false,
  async rewrites() {
    // Trên Vercel, chuyển thẳng tới BE để tệp tải lên không đi qua Function.
    if (process.env.API_EXTERNAL_PROXY !== "true") return [];
    const backend = new URL(process.env.BACKEND_URL ?? "");
    if (
      backend.protocol !== "https:" ||
      backend.username ||
      backend.password ||
      backend.pathname !== "/" ||
      backend.search ||
      backend.hash
    )
      throw new Error(
        "External API proxy requires an HTTPS BACKEND_URL origin",
      );
    return {
      beforeFiles: [
        { source: "/api/:path*", destination: `${backend.origin}/api/:path*` },
      ],
    };
  },
  distDir:
    process.env.ALUMNI_CHECK === "true"
      ? ".next-check"
      : process.env.ALUMNI_QA_DEV === "true"
        ? ".next-qa"
        : process.env.ALUMNI_ADMIN_DEV === "true"
          ? ".next-admin"
          : ".next",
  async redirects() {
    return process.env.ALUMNI_ADMIN_DEV === "true"
      ? [{ source: "/", destination: "/admin", permanent: false }]
      : [];
  },
};
