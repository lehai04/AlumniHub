/**
 * VAI TRÒ: Định tuyến API, kiểm tra quyền và trả kết quả HTTP.
 * CÁCH ĐỌC: Đọc các hàm export bên dưới để tìm điểm gọi; giữ nguyên tên trường API khi chỉ chỉnh giao diện.
 */
import { createServer, type IncomingMessage } from "node:http";
import { join } from "node:path";
import type { AppConfig } from "./cau-hinh.ts";
import { type communityStore, isCommunitySection } from "./cong-dong.ts";
import { locations } from "./danh-muc-dia-diem.ts";
import type { communityHttp } from "./dinh-tuyen-cong-dong.ts";
import type { givingStore } from "./dong-hanh-tai-tro.ts";
import type { createLogger } from "./ghi-nhat-ky.ts";
import type { applicationStore } from "./ho-so-dang-ky.ts";
import type { passwordResetStore } from "./khoi-phuc-mat-khau.ts";
import { alumniCardBarcode } from "./ma-vach-the-alumni.ts";
import type { serviceContentStore } from "./noi-dung-dich-vu.ts";
import {
  type homepageStore,
  type ItemKind,
  isHomepageImage,
} from "./noi-dung-trang-chu.ts";
import {
  createSessions,
  type LocalPasswords,
  matchesPassword,
  type StaffPasswords,
} from "./phien-thu-nghiem.ts";
import { ApiError, type eventStore } from "./su-kien.ts";
import {
  careerCvPolicy,
  careerFileToken,
  checkCareerFileToken,
  validateCareerFile,
} from "./tep-ho-so-nghe-nghiep.ts";
import type { newsStore } from "./tin-tuc.ts";
import { careerId, type careerStore } from "./viec-lam.ts";
import { eventWorkbook } from "./xuat-danh-sach-su-kien.ts";

async function readBody(request: IncomingMessage, limit: number) {
  let size = 0;
  const chunks: Buffer[] = [];
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > limit) {
      request.resume();
      throw new ApiError(413, "request_too_large");
    }
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

async function readJson(
  request: IncomingMessage,
  limit = 32768,
): Promise<Record<string, unknown>> {
  if (request.headers["content-type"]?.split(";")[0] !== "application/json")
    throw new ApiError(415, "json_required");
  const data = await readBody(request, limit);
  try {
    const json = JSON.parse(data.toString("utf8"));
    if (!json || typeof json !== "object" || Array.isArray(json))
      throw new Error();
    return json;
  } catch {
    throw new ApiError(400, "invalid_json");
  }
}

async function readCareerFile(request: IncomingMessage) {
  const mime = request.headers["content-type"]?.split(";")[0] ?? "";
  const header = request.headers["x-cv-name"];
  let name = "";
  try {
    name = typeof header === "string" ? decodeURIComponent(header) : "";
  } catch {}
  return validateCareerFile(await readBody(request, 5242880), mime, name);
}

export function createHttpServer(
  release: Pick<AppConfig, "version" | "commit">,
  isReady: () => Promise<boolean>,
  log: ReturnType<typeof createLogger>,
  events: ReturnType<typeof eventStore>,
  devPasswords?: LocalPasswords,
  applications?: ReturnType<typeof applicationStore>,
  news?: ReturnType<typeof newsStore>,
  career?: ReturnType<typeof careerStore>,
  community?: ReturnType<typeof communityStore>,
  passwordReset?: ReturnType<typeof passwordResetStore>,
  serviceContent?: ReturnType<typeof serviceContentStore>,
  homepage?: (
    page?: string,
    item?: ItemKind,
  ) => ReturnType<typeof homepageStore>,
  auth: {
    staffPasswords?: StaffPasswords;
    secureCookies?: boolean;
    sessionDirectory?: string;
  } = {},
  social?: ReturnType<typeof communityHttp>,
  giving?: ReturnType<typeof givingStore>,
) {
  const staffPasswords = auth.staffPasswords ?? devPasswords;
  const sessions = createSessions(
    "alumni_session",
    Boolean(auth.secureCookies),
    auth.sessionDirectory && join(auth.sessionDirectory, "alumni.json"),
  );
  const staffSessions = createSessions(
    "alumni_staff_session",
    Boolean(auth.secureCookies),
    auth.sessionDirectory && join(auth.sessionDirectory, "staff.json"),
  );
  const loginWindows = {
    unit: { started: 0, count: 0, limit: 40 },
    staff: { started: 0, count: 0, limit: 40 },
    alumni: { started: 0, count: 0, limit: 120 },
  };
  const careerWindows = new Map<string, { count: number; started: number }>();
  const unitSessions = createSessions(
    "alumni_unit_session",
    Boolean(auth.secureCookies),
    auth.sessionDirectory && join(auth.sessionDirectory, "unit.json"),
  );
  function limitCareer(key: string, limit: number) {
    const now = Date.now();
    for (const [id, window] of careerWindows)
      if (now - window.started >= 60000) careerWindows.delete(id);
    const current = careerWindows.get(key) ?? { count: 0, started: now };
    if (current.count >= limit || careerWindows.size >= 10000)
      throw new ApiError(429, "career_rate_limited");
    current.count++;
    careerWindows.set(key, current);
  }
  function limitLogin(portal: keyof typeof loginWindows) {
    const window = loginWindows[portal];
    const now = Date.now();
    if (now - window.started >= 60_000) {
      window.started = now;
      window.count = 0;
    }
    if (window.count >= window.limit)
      throw new ApiError(429, "login_rate_limited");
    window.count += 1;
  }
  return createServer({ requestTimeout: 600000 }, async (request, response) => {
    const path = request.url?.split("?")[0];
    const method = request.method;
    const cookie = request.headers.cookie;
    const send = (status: number, content: unknown) => {
      response.writeHead(status, {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
        "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",
        "X-Content-Type-Options": "nosniff",
      });
      response.end(JSON.stringify(content));
      log(status >= 500 ? "warn" : "debug", "http_request", { status });
    };
    const currentAccount = async () => {
      const account = sessions.read(cookie);
      if (
        account?.role === "alumni" &&
        social &&
        !account.id.startsWith("local:") &&
        !(await social.member(account.id))
      )
        return { ...account, role: "applicant" as const };
      if (account?.role !== "applicant") return account;
      const profile = await applications?.own(account.id);
      if (!profile) return null;
      return {
        ...account,
        role:
          profile.code && (!social || (await social.member(account.id)))
            ? ("alumni" as const)
            : ("applicant" as const),
      };
    };
    const requireRole = async (role: "admin" | "alumni" | "reviewer") => {
      const account =
        role === "alumni" ? await currentAccount() : staffSessions.read(cookie);
      if (!account) {
        const other = role === "alumni" ? staffSessions : sessions;
        if (other.read(cookie)) throw new ApiError(403, "forbidden");
        throw new ApiError(401, "authentication_required");
      }
      if (account.role !== role) throw new ApiError(403, "forbidden");
      return account;
    };

    try {
      // Áp dụng cả khi /api được proxy thẳng từ CDN, bỏ qua Next Route Handler.
      if (
        method !== "GET" &&
        method !== "HEAD" &&
        request.headers["sec-fetch-site"] === "cross-site"
      )
        throw new ApiError(403, "forbidden");
      if (path === "/api/unit/session" && giving) {
        if (method === "GET") {
          const account = unitSessions.read(cookie);
          if (account) {
            try {
              const units = await giving.units(account);
              return send(200, {
                account,
                unit: units[0],
                loginEnabled: Boolean(staffPasswords?.reviewer),
              });
            } catch (error) {
              if (!(error instanceof ApiError) || error.status !== 403)
                throw error;
            }
          }
          return send(200, {
            account: null,
            unit: null,
            loginEnabled: Boolean(staffPasswords?.reviewer),
          });
        }
        if (method === "POST") {
          limitLogin("unit");
          const input = await readJson(request);
          if (
            input.username !== "reviewer" ||
            !matchesPassword(input.password, staffPasswords?.reviewer)
          )
            throw new ApiError(401, "invalid_credentials");
          const account = {
            id: auth.secureCookies ? "staff:reviewer" : "local:reviewer",
            role: "reviewer" as const,
          };
          const units = await giving.units(account);
          const session = unitSessions.issue(
            account,
            cookie,
            input.rememberMe === true,
          );
          const cookies = [session.cookie, sessions.clear(cookie)];
          if (staffSessions.read(cookie)?.role === "reviewer")
            cookies.push(staffSessions.clear(cookie));
          response.setHeader("Set-Cookie", cookies);
          return send(200, { account: session.account, unit: units[0] });
        }
        if (method === "DELETE") {
          await readJson(request);
          response.setHeader("Set-Cookie", unitSessions.clear(cookie));
          return send(200, { account: null });
        }
      }
      if (
        giving &&
        (path === "/api/giving" ||
          path?.startsWith("/api/giving/") ||
          path === "/api/admin/giving" ||
          path?.startsWith("/api/admin/giving/") ||
          path === "/api/unit/giving" ||
          path?.startsWith("/api/unit/giving/"))
      ) {
        limitCareer(`giving:${request.socket.remoteAddress}`, 120);
        const uuid =
          "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
        const isAdminPath = path.startsWith("/api/admin/");
        const isUnitPath = path.startsWith("/api/unit/");
        const managedPath = isAdminPath || isUnitPath;
        const staff = staffSessions.read(cookie);
        const unit = unitSessions.read(cookie);
        const manager = () => {
          const account = isUnitPath ? unit : staff;
          if (!account) throw new ApiError(401, "authentication_required");
          if (account.role !== "admin" && account.role !== "reviewer")
            throw new ApiError(403, "forbidden");
          return account;
        };
        if (path === "/api/giving" && method === "GET")
          return send(200, await giving.list());
        if (path === "/api/giving/mine" && method === "GET")
          return send(200, await giving.own(await requireRole("alumni")));
        if (
          path === "/api/admin/giving/units" ||
          path === "/api/unit/giving/units"
        ) {
          const actor = manager();
          if (method === "GET") return send(200, await giving.units(actor));
          if (method === "POST") {
            if (isUnitPath) throw new ApiError(403, "forbidden");
            await requireRole("admin");
            return send(200, await giving.saveUnit(await readJson(request)));
          }
        }
        if (path === "/api/admin/giving" || path === "/api/unit/giving") {
          const actor = manager();
          if (method === "GET") return send(200, await giving.list(actor));
          if (method === "POST")
            return send(
              201,
              await giving.create(actor, await readJson(request, 65536)),
            );
        }
        const document = path.match(
          new RegExp(`^/api/giving/documents/(${uuid})$`),
        );
        if (document && method === "GET") {
          const file = await giving.document(
            document[1],
            staff?.role === "admin" ? staff : (unit ?? staff ?? undefined),
          );
          response.writeHead(200, {
            "Content-Type": "application/pdf",
            "Content-Length": file.data.length,
            "Content-Disposition": `${new URL(request.url ?? "/", "http://localhost").searchParams.get("view") === "inline" ? "inline" : "attachment"}; filename="document.pdf"; filename*=UTF-8''${encodeURIComponent(file.name)}`,
            "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff",
            "Content-Security-Policy": "sandbox; default-src 'none'",
          });
          response.end(file.data);
          return;
        }
        const adminDocument = path.match(
          new RegExp(`^/api/(?:admin|unit)/giving/documents/(${uuid})$`),
        );
        if (adminDocument && method === "DELETE")
          return send(
            200,
            await giving.removeDocument(adminDocument[1], manager()),
          );
        if (adminDocument && method === "PUT") {
          const actor = manager();
          let name = "";
          try {
            name = decodeURIComponent(
              String(request.headers["x-file-name"] ?? ""),
            );
          } catch {}
          return send(
            200,
            await giving.replaceDocument(
              adminDocument[1],
              actor,
              await readBody(request, 10485760),
              request.headers["content-type"]?.split(";")[0] ?? "",
              name,
            ),
          );
        }
        const receipt = path.match(
          new RegExp(`^/api/((?:admin|unit)/)?giving/registrations/(${uuid})$`),
        );
        if (receipt && method === "PATCH") {
          const actor = managedPath ? manager() : await requireRole("alumni");
          return send(
            200,
            await giving.registrationAction(
              receipt[2],
              actor,
              await readJson(request),
              managedPath,
            ),
          );
        }
        const campaign = path.match(
          new RegExp(
            `^/api/((?:admin|unit)/)?giving/(${uuid})(?:/(documents|registrations|register))?$`,
          ),
        );
        if (campaign) {
          const [, , id, action] = campaign;
          if (!managedPath) {
            if (!action && method === "GET")
              return send(200, await giving.get(id));
            if (action === "register" && method === "POST")
              return send(
                201,
                await giving.register(
                  id,
                  await requireRole("alumni"),
                  await readJson(request),
                ),
              );
          } else {
            const actor = manager();
            if (!action && method === "PATCH")
              return send(
                200,
                await giving.update(id, actor, await readJson(request, 65536)),
              );
            if (!action && method === "POST")
              return send(
                200,
                await giving.transition(id, actor, await readJson(request)),
              );
            if (action === "registrations" && method === "GET")
              return send(200, await giving.registrations(id, actor));
            if (action === "documents" && method === "POST") {
              let name = "";
              try {
                name = decodeURIComponent(
                  String(request.headers["x-file-name"] ?? ""),
                );
              } catch {}
              return send(
                201,
                await giving.upload(
                  id,
                  actor,
                  await readBody(request, 10485760),
                  request.headers["content-type"]?.split(";")[0] ?? "",
                  name,
                ),
              );
            }
          }
        }
        return send(404, { error: "not_found" });
      }
      if (method === "GET" && path?.startsWith("/api/locations/")) {
        limitCareer(`locations:${request.socket.remoteAddress}`, 240);
        if (path === "/api/locations/provinces")
          return send(200, await locations.provinces());
        const wards = path.match(
          /^\/api\/locations\/provinces\/(\d{2})\/wards$/,
        );
        if (wards) return send(200, await locations.wards(wards[1]));
        return send(404, { error: "not_found" });
      }
      const homeRoute = path?.match(
        /^\/api\/(admin\/)?homepage(?:\/(publish|images\/(hero|event|career[1-4])))?$/,
      );
      const pageRoute = path?.match(
        /^\/api\/(admin\/)?pages\/(news|events|services|career|community|alumni-card)(?:\/(publish|image|images\/(alumni[a-f0-9]{32})))?$/,
      );
      const itemRoute = path?.match(
        /^\/api\/(admin\/)?(news|events)-content\/([a-z0-9-]{1,80})(?:\/(publish|image|inline-images)(?:\/([a-f0-9-]{36}))?)?$/,
      );
      const item = itemRoute?.[2];
      if (homepage && (homeRoute || pageRoute || itemRoute)) {
        const content = homepage(
          pageRoute?.[2] ?? itemRoute?.[3],
          item === "news" || item === "events" ? item : undefined,
        );
        const admin = Boolean((homeRoute ?? pageRoute ?? itemRoute)?.[1]);
        const action = homeRoute?.[2] ?? pageRoute?.[3] ?? itemRoute?.[4];
        const slot =
          homeRoute?.[3] ??
          pageRoute?.[4] ??
          (action === "image" ? "hero" : undefined);
        if (pageRoute?.[4] && pageRoute[2] !== "alumni-card")
          throw new ApiError(404, "not_found");
        if (admin) await requireRole("admin");
        if (!action && method === "GET")
          return send(200, await content.read(admin));
        if (!action && admin && method === "PATCH") {
          return send(
            200,
            await content.save(
              await readJson(
                request,
                item === "news" ? 2 * 1024 * 1024 : 128 * 1024,
              ),
            ),
          );
        }
        if (item === "news" && action === "inline-images") {
          if (admin && method === "POST")
            return send(
              201,
              await content.writeInlineImage(
                request.headers["content-type"] ?? "",
                await readBody(request, 2 * 1024 * 1024),
              ),
            );
          if (method === "GET" && itemRoute?.[5]) {
            const image = await content.inlineImage(
              itemRoute[5],
              admin || staffSessions.read(cookie)?.role === "admin",
            );
            response.writeHead(200, {
              "Content-Type": image.type,
              "Cache-Control": "no-store",
              "X-Content-Type-Options": "nosniff",
            });
            response.end(image.bytes);
            return;
          }
        }
        if (action === "publish" && admin && method === "POST")
          return send(
            200,
            await content.publish((await readJson(request)).revision),
          );
        if (
          isHomepageImage(slot) &&
          admin &&
          (method === "PUT" || method === "DELETE")
        ) {
          const type = request.headers["content-type"] ?? "";
          const revision = new URL(
            request.url ?? "",
            "http://localhost",
          ).searchParams.get("revision");
          const version = revision === null ? null : Number(revision);
          if (method === "DELETE")
            return send(200, await content.removeImage(slot, version));
          return send(
            200,
            await content.writeImage(
              slot,
              type,
              await readBody(request, 2 * 1024 * 1024),
              version,
            ),
          );
        }
        if (isHomepageImage(slot) && method === "GET") {
          const image = await content.image(slot, admin);
          response.writeHead(200, {
            "Content-Type": image.type,
            "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff",
          });
          response.end(image.bytes);
          return;
        }
      }
      if (passwordReset && method === "POST") {
        if (path === "/api/password-reset/request") {
          await passwordReset.request((await readJson(request)).email);
          return send(202, { accepted: true });
        }
        if (path === "/api/password-reset/complete") {
          sessions.revokeAccount(
            await passwordReset.complete(await readJson(request)),
          );
          return send(200, { changed: true });
        }
        if (path === "/api/local/mailbox") {
          await requireRole("admin");
          const message = passwordReset.message(
            (await readJson(request)).email,
          );
          if (!message) throw new ApiError(404, "mail_not_found");
          return send(200, message);
        }
      }
      if (serviceContent && method === "GET" && path === "/api/services")
        return send(200, await serviceContent.list(true));
      if (serviceContent && path === "/api/admin/services") {
        if (method === "GET") {
          const account = staffSessions.read(cookie);
          if (!account) {
            if (sessions.read(cookie)) throw new ApiError(403, "forbidden");
            throw new ApiError(401, "authentication_required");
          }
          if (account.role !== "admin" && account.role !== "reviewer")
            throw new ApiError(403, "forbidden");
          return send(200, await serviceContent.list(false));
        }
        if (method === "POST") {
          await requireRole("admin");
          return send(
            201,
            await serviceContent.save(undefined, await readJson(request)),
          );
        }
      }
      const service = path?.match(
        /^\/api\/admin\/services\/([^/]+)(?:\/(submit|return|publish|withdraw))?$/,
      );
      if (serviceContent && service && careerId.test(service[1])) {
        const [, id, action] = service;
        if (method === "PATCH" && !action) {
          await requireRole("admin");
          return send(
            200,
            await serviceContent.save(id, await readJson(request)),
          );
        }
        if (
          method === "POST" &&
          (action === "submit" ||
            action === "return" ||
            action === "publish" ||
            action === "withdraw")
        ) {
          await requireRole(action === "submit" ? "admin" : "reviewer");
          return send(
            200,
            await serviceContent.transition(
              id,
              action,
              (await readJson(request)).revision,
            ),
          );
        }
      }
      const socialRoute = path?.match(
        /^\/api\/(admin\/)?community\/(board|posts|people|profiles|connections|follows|comments|reports|media|members|draft|attachments|link-preview)(?:\/|$)/,
      );
      if (social && socialRoute) {
        const admin = Boolean(socialRoute[1]);
        const account = admin
          ? await requireRole("admin")
          : await currentAccount();
        if (!account) throw new ApiError(401, "authentication_required");
        if (!admin && !careerId.test(account.id))
          throw new ApiError(403, "forbidden");
        if (!admin) {
          const readOnly =
            method === "GET" &&
            ["board", "posts", "media", "link-preview"].includes(
              socialRoute[2],
            ) &&
            (socialRoute[2] !== "posts" ||
              /\/posts\/[a-f0-9-]{36}(?:\/(?:comments|poll))?$/.test(
                path ?? "",
              ));
          if (!readOnly) await requireRole("alumni");
          limitCareer(
            `community:${account.id}:${socialRoute[2] === "media" ? (method === "GET" ? "media-read" : "media-upload") : method === "GET" ? "read" : "write"}`,
            method === "GET" ? (socialRoute[2] === "media" ? 1200 : 180) : 30,
          );
        }
        await social.handle(request, response, account.id, admin, () =>
          readJson(request),
        );
        return;
      }
      const publicCommunity = path?.match(
        /^\/api\/community\/(board|roles|posts|collaborations)$/,
      );
      if (community && publicCommunity) {
        const { id: account } = await requireRole("alumni");
        if (!careerId.test(account)) throw new ApiError(403, "forbidden");
        const section = publicCommunity[1];
        if (section === "board" && method === "GET")
          return send(200, await community.board());
        if (isCommunitySection(section)) {
          if (method === "GET")
            return send(200, await community.mine(section, account));
          if (method === "POST")
            return send(
              201,
              await community.submit(section, account, await readJson(request)),
            );
        }
      }
      if (community && path === "/api/admin/card-tiers" && method === "GET") {
        await requireRole("admin");
        return send(
          200,
          await community.cardTiers(
            new URLSearchParams(request.url?.split("?")[1]),
          ),
        );
      }
      const adminCommunity = path?.match(
        /^\/api\/admin\/community\/(roles|posts|collaborations)(?:\/([a-f0-9-]{36}))?$/,
      );
      if (community && adminCommunity) {
        const reviewer = await requireRole("admin");
        const [, section, id] = adminCommunity;
        if (isCommunitySection(section)) {
          if (!id && method === "GET")
            return send(200, await community.list(section));
          if (id && careerId.test(id) && method === "PATCH")
            return send(
              200,
              await community.process(
                section,
                id,
                reviewer.id,
                await readJson(request),
              ),
            );
        }
      }
      if (career && path?.startsWith("/api/career-public/")) {
        limitCareer(`public:${request.socket.remoteAddress}`, 120);
        const params = new URLSearchParams(request.url?.split("?")[1]);
        if (method === "GET" && path === "/api/career-public/search")
          return send(200, await career.searchJobs(params));
        if (method === "GET" && path === "/api/career-public/top-industries")
          return send(200, await career.topIndustries());
        if (method === "GET" && path === "/api/career-public/catalogs")
          return send(200, await career.catalogs());
        const publicJob = path.match(
          /^\/api\/career-public\/jobs\/([a-f0-9-]{36})$/,
        );
        if (method === "GET" && publicJob && careerId.test(publicJob[1]))
          return send(200, await career.job(publicJob[1], null));
        return send(404, { error: "not_found" });
      }
      if (career && path?.startsWith("/api/admin/career")) {
        const actor = (await requireRole("admin")).id;
        const parts = path
          .slice("/api/admin/career".length)
          .split("/")
          .filter(Boolean);
        if (!parts.length && method === "GET")
          return send(200, await career.adminCareer());
        const [resource, id] = parts;
        if (parts.length === 1 && resource === "catalogs" && method === "POST")
          return send(
            200,
            await career.saveCatalog(actor, await readJson(request)),
          );
        if (parts.length === 2 && careerId.test(id) && method === "PATCH") {
          const input = await readJson(request);
          if (resource === "jobs")
            return send(200, await career.reviewJob(actor, id, input));
          if (resource === "reports")
            return send(200, await career.reviewReport(actor, id, input));
        }
        return send(404, { error: "not_found" });
      }
      if (career && path?.startsWith("/api/career/")) {
        // Former members retain read access to their own submitted snapshots only.
        const snapshotRead =
          method === "GET" &&
          /^\/api\/career\/applications(?:\/[a-f0-9-]{36}\/cv)?$/.test(path);
        const notificationAccess =
          (method === "GET" && path === "/api/career/notifications") ||
          (["POST", "PATCH", "DELETE"].includes(method ?? "") &&
            /^\/api\/career\/notifications\/(?:read|settings|[a-f0-9-]{36}(?:\/(?:read|unread))?)$/.test(
              path,
            ));
        const identity =
          snapshotRead || notificationAccess
            ? await currentAccount()
            : await requireRole("alumni");
        if (!identity) throw new ApiError(401, "authentication_required");
        if (
          identity.role !== "alumni" &&
          !(notificationAccess && identity.role === "applicant") &&
          !(
            snapshotRead &&
            social &&
            careerId.test(identity.id) &&
            (await social.hasCard(identity.id))
          )
        )
          throw new ApiError(403, "forbidden");
        const account = identity.id;
        if (!careerId.test(account)) throw new ApiError(403, "forbidden");
        limitCareer(
          `${account}:${method === "GET" ? "read" : "write"}`,
          method === "GET" ? 180 : 30,
        );
        const route = path.slice("/api/career/".length).split("/");
        if (route.length > 3 || route.some((part) => !part))
          return send(404, { error: "not_found" });
        const [resource, id, action] = route;
        const params = new URLSearchParams(request.url?.split("?")[1]);
        if (!id) {
          if (method === "GET") {
            if (resource === "search")
              return send(200, await career.searchJobs(params));
            if (resource === "saved")
              return send(200, await career.savedJobs(account));
            if (resource === "saved-listings")
              return send(200, await career.savedJobListings(account));
            if (resource === "notifications")
              return send(200, await career.notifications(account, params));
            if (resource === "reports")
              return send(200, await career.myReports(account));
            if (resource === "matched")
              return send(200, await career.recommendations(account));
          }
          if (method === "POST" && resource === "search-history")
            return send(
              201,
              await career.recordSearch(account, await readJson(request)),
            );
          if (method === "PATCH" && resource === "preferences")
            return send(
              200,
              await career.savePreferences(account, await readJson(request)),
            );
        }
        if (
          resource === "notifications" &&
          id === "settings" &&
          method === "PATCH"
        )
          return send(
            200,
            await career.saveNotificationPreferences(
              account,
              await readJson(request),
            ),
          );
        if (
          resource === "notifications" &&
          id === "read" &&
          method === "POST"
        ) {
          await readJson(request);
          return send(200, await career.readNotifications(account, null));
        }
        if (id && careerId.test(id)) {
          if (resource === "notifications" && !action && method === "DELETE") {
            await readJson(request);
            return send(200, await career.deleteNotification(account, id));
          }
          if (
            resource === "notifications" &&
            action === "unread" &&
            method === "POST"
          ) {
            await readJson(request);
            return send(200, await career.unreadNotification(account, id));
          }
          if (resource === "cvs" && action === "link" && method === "GET") {
            await career.ownCv(account, id);
            const signed = careerFileToken(account, id);
            return send(200, {
              url: `/api/career/cvs/${id}?expires=${signed.expires}&token=${signed.token}`,
              expires: signed.expires,
            });
          }
          if (
            resource === "saved" &&
            (method === "POST" || method === "DELETE")
          ) {
            await readJson(request);
            return send(
              200,
              await career.saveJob(account, id, method === "POST"),
            );
          }
          if (
            resource === "notifications" &&
            action === "read" &&
            method === "POST"
          ) {
            await readJson(request);
            return send(200, await career.readNotifications(account, id));
          }
          if (resource === "jobs" && action === "report" && method === "POST")
            return send(
              201,
              await career.reportJob(account, id, await readJson(request)),
            );
          if (resource === "cvs" && action === "default" && method === "POST") {
            await readJson(request);
            return send(200, await career.defaultCv(account, id));
          }
          if (
            resource === "applications" &&
            action === "notes" &&
            method === "POST"
          )
            return send(
              201,
              await career.applicationNote(
                account,
                id,
                await readJson(request),
              ),
            );
          if (
            resource === "applications" &&
            action === "interviews" &&
            method === "POST"
          )
            return send(
              201,
              await career.scheduleInterview(
                account,
                id,
                await readJson(request),
              ),
            );
          if (resource === "interviews" && !action && method === "PATCH")
            return send(
              200,
              await career.respondInterview(
                account,
                id,
                await readJson(request),
              ),
            );
        }
        if (resource === "alerts" && !id) {
          if (method === "GET") return send(200, await career.alerts(account));
          if (method === "PATCH")
            return send(
              200,
              await career.saveAlerts(account, await readJson(request)),
            );
        }
        if (
          resource === "applications" &&
          id &&
          careerId.test(id) &&
          !action &&
          method === "PATCH"
        )
          return send(
            200,
            await career.updateApplication(
              account,
              id,
              await readJson(request),
            ),
          );
        const sendPdf = (
          pdf: { name: string; data: Buffer; mime_type?: string },
          inline = false,
        ) => {
          const mime = pdf.mime_type ?? "application/pdf";
          const extension =
            mime === "application/pdf"
              ? "pdf"
              : mime === "application/msword"
                ? "doc"
                : "docx";
          const name = pdf.name.replace(/\.(pdf|docx?)$/i, "");
          const encoded = encodeURIComponent(`${name}.${extension}`).replace(
            /'/g,
            "%27",
          );
          response.writeHead(200, {
            "Content-Type": mime,
            "Content-Length": pdf.data.length,
            "Content-Disposition": `${inline && mime === "application/pdf" ? "inline" : "attachment"}; filename="CV.${extension}"; filename*=UTF-8''${encoded}`,
            "Cache-Control": "private, no-store",
            "X-Content-Type-Options": "nosniff",
            "Content-Security-Policy": "default-src 'none'; sandbox",
          });
          response.end(pdf.data);
        };
        if (resource === "cvs" && id === "config" && method === "GET")
          return send(200, careerCvPolicy());
        if (resource === "profile" && !id) {
          if (method === "GET") return send(200, await career.profile(account));
          if (method === "PATCH")
            return send(
              200,
              await career.saveProfile(
                account,
                await readJson(request, 384 * 1024),
              ),
            );
        }
        if (!id && method === "GET") {
          if (resource === "candidates")
            return send(200, await career.candidates(account));
          if (resource === "jobs")
            return send(
              200,
              await career.jobs(
                new URLSearchParams(request.url?.split("?")[1]),
              ),
            );
          if (resource === "own-jobs")
            return send(200, await career.ownJobs(account));
          if (resource === "cvs") return send(200, await career.cvs(account));
          if (resource === "applications")
            return send(200, await career.history(account));
        }
        if (!id && method === "POST") {
          if (resource === "own-jobs")
            return send(
              201,
              await career.createJob(account, await readJson(request)),
            );
          if (resource === "cvs")
            return send(
              201,
              await career.addCv(account, await readCareerFile(request)),
            );
        }
        if (id && careerId.test(id)) {
          if (resource === "candidates" && !action && method === "GET") {
            const [candidate] = await career.candidates(account, id);
            if (!candidate) throw new ApiError(404, "candidate_not_found");
            return send(200, candidate);
          }
          if (resource === "jobs") {
            if (method === "GET" && !action)
              return send(200, await career.job(id, account));
            if (method === "POST" && action === "apply") {
              limitCareer(`${account}:apply`, 10);
              const input = await readJson(request);
              return send(
                201,
                await career.apply(account, id, input.cvId, input),
              );
            }
          }
          if (resource === "own-jobs") {
            if (method === "GET" && action === "export") {
              const result = await career.jobApplications(account, id);
              const cell = (value: unknown) =>
                '"' +
                String(value ?? "")
                  .replace(/^[=+@\-\t\r]/, "'$&")
                  .replaceAll('"', '""') +
                '"';
              const csv =
                "\uFEFF" +
                [
                  ["Ứng viên", "Email", "Điện thoại", "Ngày nộp", "Trạng thái"],
                  ...result.applications.map((item) => [
                    item.candidate.fullName,
                    item.candidate.email,
                    item.candidate.phone,
                    item.submitted_at,
                    item.status,
                  ]),
                ]
                  .map((row) => row.map(cell).join(","))
                  .join("\r\n");
              await career.auditExport(account, id);
              response.writeHead(200, {
                "Content-Type": "text/csv; charset=utf-8",
                "Content-Disposition":
                  'attachment; filename="applications.csv"',
                "Cache-Control": "private, no-store",
                "X-Content-Type-Options": "nosniff",
              });
              return response.end(csv);
            }
            if (method === "PATCH" && !action)
              return send(
                200,
                await career.updateJob(account, id, await readJson(request)),
              );
            if (method === "GET" && action === "applications")
              return send(200, await career.jobApplications(account, id));
            if (
              method === "POST" &&
              ["publish", "close", "hide", "duplicate", "delete"].includes(
                action,
              )
            ) {
              await readJson(request);
              return send(200, await career.changeJob(account, id, action));
            }
          }
          if (resource === "cvs" && !action) {
            if (method === "GET") {
              if (params.has("token"))
                checkCareerFileToken(
                  account,
                  id,
                  params.get("expires") ?? "",
                  params.get("token") ?? "",
                );
              return sendPdf(
                await career.ownCv(account, id),
                new URLSearchParams(request.url?.split("?")[1]).get(
                  "inline",
                ) === "1",
              );
            }
            if (method === "DELETE") {
              await readJson(request);
              return send(200, await career.deleteCv(account, id));
            }
            if (method === "PATCH")
              return send(
                200,
                await career.updateCv(
                  account,
                  id,
                  (await readJson(request)).name,
                ),
              );
            if (method === "PUT") {
              const pdf = await readCareerFile(request);
              return send(
                200,
                await career.updateCv(
                  account,
                  id,
                  pdf.name,
                  pdf.data,
                  pdf.mime_type,
                ),
              );
            }
          }
          if (
            resource === "applications" &&
            action === "cv" &&
            method === "GET"
          )
            return sendPdf(await career.applicationCv(account, id));
        }
        return send(404, { error: "not_found" });
      }
      if (method === "GET" && path === "/health")
        return send(200, {
          status: "ok",
          version: release.version,
          commit: release.commit,
        });
      if (method === "GET" && path === "/ready") {
        const ready = await isReady().catch(() => {
          log("warn", "database_not_ready");
          return false;
        });
        return send(ready ? 200 : 503, {
          status: ready ? "ready" : "unavailable",
        });
      }
      if (path === "/api/admin/session") {
        if (method === "GET")
          return send(200, {
            account: staffSessions.read(cookie),
            loginEnabled: Boolean(staffPasswords),
            passwordResetEnabled: Boolean(passwordReset),
          });
        if (method === "POST") {
          if (!staffPasswords) throw new ApiError(403, "staff_login_disabled");
          const credentials = await readJson(request);
          const username =
            typeof credentials.username === "string"
              ? credentials.username.trim().toLowerCase()
              : "";
          const password = credentials.password;
          limitLogin("staff");
          if (
            (username !== "admin" && username !== "reviewer") ||
            !matchesPassword(password, staffPasswords[username])
          )
            throw new ApiError(401, "invalid_credentials");
          const id = auth.secureCookies
            ? `staff:${username}`
            : `local:${username}`;
          const session = staffSessions.issue(
            { id, role: username },
            cookie,
            credentials.rememberMe === true,
          );
          response.setHeader("Set-Cookie", session.cookie);
          return send(200, { account: session.account });
        }
        if (method === "DELETE") {
          await readJson(request);
          response.setHeader("Set-Cookie", staffSessions.clear(cookie));
          return send(200, { account: null });
        }
      }
      if (method === "GET" && path === "/api/session")
        return send(200, {
          account: await currentAccount(),
          localLogin: Boolean(devPasswords),
          passwordResetEnabled: Boolean(passwordReset),
          registrationEnabled: Boolean(applications),
        });
      if (method === "POST" && path === "/api/session") {
        if (!devPasswords && !applications)
          throw new ApiError(403, "local_login_disabled");
        const { username, email, password, rememberMe } =
          await readJson(request);
        limitLogin("alumni");
        const id =
          username === undefined
            ? await applications?.authenticate(email, password)
            : null;
        const account = id
          ? { id, role: "applicant" as const }
          : email === undefined &&
              username === "alumni" &&
              matchesPassword(password, devPasswords?.alumni)
            ? { id: "local:alumni", role: "alumni" as const }
            : null;
        if (!account) throw new ApiError(401, "invalid_credentials");
        const session = sessions.issue(account, cookie, rememberMe === true);
        const cookies = [session.cookie];
        if (unitSessions.read(cookie)) cookies.push(unitSessions.clear(cookie));
        response.setHeader("Set-Cookie", cookies);
        return send(200, { account: session.account });
      }
      if (method === "DELETE" && path === "/api/session") {
        await readJson(request);
        response.setHeader("Set-Cookie", sessions.clear(cookie));
        return send(200, { account: null });
      }
      if (applications && method === "POST" && path === "/api/applications")
        return send(201, await applications.register(await readJson(request)));
      if (
        applications &&
        method === "GET" &&
        path === "/api/applications/card-barcode"
      ) {
        const account = sessions.read(cookie);
        if (!account) throw new ApiError(401, "authentication_required");
        if (account.role !== "applicant" && account.role !== "alumni")
          throw new ApiError(403, "forbidden");
        const profile = await applications.own(account.id);
        if (!profile?.code || !profile.issued_at || profile.revoked_at)
          throw new ApiError(404, "active_card_not_found");
        const barcode = await alumniCardBarcode(profile.code);
        response.writeHead(200, {
          "Content-Type": "image/png",
          "Cache-Control": "private, no-store",
          "Content-Disposition": 'inline; filename="alumni-barcode.png"',
          "X-Content-Type-Options": "nosniff",
        });
        response.end(barcode);
        return;
      }
      if (
        applications &&
        method === "GET" &&
        path === "/api/applications/mine"
      ) {
        const account = sessions.read(cookie);
        if (!account) throw new ApiError(401, "authentication_required");
        if (account.role !== "applicant")
          throw new ApiError(404, "application_not_found");
        const profile = await applications.own(account.id);
        if (!profile) throw new ApiError(404, "application_not_found");
        return send(200, profile);
      }
      if (
        applications &&
        method === "GET" &&
        path === "/api/admin/applications"
      ) {
        await requireRole("admin");
        const code = new URLSearchParams(request.url?.split("?")[1]).get(
          "code",
        );
        return send(
          200,
          await applications.list(code?.trim() ? code : undefined),
        );
      }
      const approval = path?.match(
        /^\/api\/admin\/applications\/([a-f0-9-]{36})\/approve$/,
      );
      if (applications && method === "POST" && approval) {
        const reviewer = await requireRole("admin");
        const { verified } = await readJson(request);
        return send(
          200,
          await applications.approve(approval[1], reviewer.id, verified),
        );
      }
      if (news && method === "GET" && path === "/api/news")
        return send(200, await news.listPublic());
      const article = path?.match(/^\/api\/news\/([a-z0-9-]{1,80})$/);
      if (news && method === "GET" && article)
        return send(200, await news.readPublic(article[1]));
      if (news && path === "/api/admin/news") {
        await requireRole("admin");
        if (method === "GET") return send(200, await news.listAdmin());
        if (method === "POST")
          return send(201, await news.create(await readJson(request)));
      }
      const adminArticle = path?.match(
        /^\/api\/admin\/news\/([a-z0-9-]{1,80})(?:\/(publish|withdraw|tags))?$/,
      );
      if (news && adminArticle) {
        await requireRole("admin");
        const [, slug, action] = adminArticle;
        if (method === "POST" && action === "tags")
          return send(
            200,
            await news.updateTags(slug, await readJson(request)),
          );
        if (method === "PATCH" && !action)
          return send(200, await news.update(slug, await readJson(request)));
        if (method === "POST" && action) {
          await readJson(request);
          return send(
            200,
            await (action === "publish"
              ? news.publish(slug)
              : news.withdraw(slug)),
          );
        }
      }
      if (method === "GET" && path === "/api/events") {
        const own =
          new URLSearchParams(request.url?.split("?")[1]).get("registered") ===
          "true";
        const account = own ? await requireRole("alumni") : undefined;
        return send(200, await events.list(false, account?.id));
      }
      const publicEvent = path?.match(
        /^\/api\/events\/([a-z0-9-]{1,80})(\/registrations)?$/,
      );
      if (publicEvent) {
        const [, slug, registration] = publicEvent;
        if (method === "GET" && !registration)
          return send(200, await events.get(slug));
        if (
          registration &&
          (method === "GET" || method === "POST" || method === "DELETE")
        ) {
          const account = await requireRole("alumni");
          if (method === "GET")
            return send(200, await events.ownRegistration(slug, account.id));
          const input = await readJson(request);
          if (method === "DELETE")
            return send(
              200,
              await events.cancel(slug, account.id, input.registrationId),
            );
          return send(
            201,
            await events.register(
              slug,
              account.id,
              input.guests,
              input.guestDetails,
            ),
          );
        }
      }
      if (path === "/api/admin/events") {
        await requireRole("admin");
        if (method === "GET") return send(200, await events.list(true));
        if (method === "POST")
          return send(201, await events.create(await readJson(request)));
      }
      const adminEvent = path?.match(
        /^\/api\/admin\/events\/([a-z0-9-]{1,80})(?:\/(publish|close-registration|registrations|registrations-export))?$/,
      );
      if (adminEvent) {
        await requireRole("admin");
        const [, slug, action] = adminEvent;
        if (method === "PATCH" && !action)
          return send(200, await events.update(slug, await readJson(request)));
        if (method === "GET" && action === "registrations")
          return send(200, await events.registrationReport(slug));
        if (method === "GET" && action === "registrations-export") {
          const data = eventWorkbook(await events.registrationReport(slug));
          response.writeHead(200, {
            "Content-Type":
              "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            "Content-Disposition": `attachment; filename="registrations-${slug}.xlsx"`,
            "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff",
          });
          response.end(data);
          return;
        }
        if (method === "POST" && action === "publish") {
          await readJson(request);
          return send(200, await events.publish(slug));
        }
        if (method === "POST" && action === "close-registration") {
          await readJson(request);
          return send(200, await events.closeRegistration(slug));
        }
      }
      return send(404, { error: "not_found" });
    } catch (error) {
      if (error instanceof ApiError)
        return send(error.status, { error: error.message });
      log("error", "request_failed");
      return send(500, { error: "internal_error" });
    }
  });
}
