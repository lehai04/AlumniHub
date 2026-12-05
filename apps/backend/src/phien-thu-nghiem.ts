/**
 * VAI TRÒ: Xử lý phiên đăng nhập của tài khoản local.
 * CÁCH ĐỌC: Đọc các hàm export bên dưới để tìm điểm gọi; giữ nguyên tên trường API khi chỉ chỉnh giao diện.
 */
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

export type Account = {
  id: string;
  role: "admin" | "alumni" | "applicant" | "reviewer";
};
export type LocalPasswords = {
  admin: string;
  alumni: string;
  reviewer?: string;
};
export type StaffPasswords = Pick<LocalPasswords, "admin" | "reviewer">;
const maxAge = 8 * 60 * 60;
const rememberedMaxAge = 30 * 24 * 60 * 60;
const digest = (value: string) => createHash("sha256").update(value).digest();

export function createSessions(
  cookieName: string,
  secure: boolean,
  persistenceFile?: string,
) {
  const attributes = `Path=/; HttpOnly; SameSite=Strict${secure ? "; Secure" : ""}`;
  const sessions = new Map<string, { account: Account; expires: number }>();
  // Chỉ bật ở dev: phiên sống qua lần Node --watch nạp lại backend.
  // Tệp chỉ chứa băm token, không chứa cookie có thể dùng để đăng nhập.
  if (persistenceFile) {
    let saved = "[]";
    try {
      saved = readFileSync(persistenceFile, "utf8");
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    }
    const entries: unknown = JSON.parse(saved);
    if (!Array.isArray(entries)) throw new Error("Invalid local session store");
    for (const entry of entries) {
      if (
        !Array.isArray(entry) ||
        entry.length !== 2 ||
        typeof entry[0] !== "string" ||
        !/^[a-f0-9]{64}$/.test(entry[0]) ||
        !entry[1] ||
        typeof entry[1].expires !== "number" ||
        !Number.isFinite(entry[1].expires) ||
        typeof entry[1].account?.id !== "string" ||
        !["admin", "alumni", "applicant", "reviewer"].includes(
          entry[1].account?.role,
        )
      )
        throw new Error("Invalid local session store");
      if (entry[1].expires > Date.now()) sessions.set(entry[0], entry[1]);
    }
  }
  function persist() {
    if (!persistenceFile) return;
    mkdirSync(dirname(persistenceFile), { recursive: true, mode: 0o700 });
    const temporary = `${persistenceFile}.tmp`;
    writeFileSync(temporary, JSON.stringify([...sessions]), { mode: 0o600 });
    renameSync(temporary, persistenceFile);
  }
  const tokenPattern = new RegExp(
    `(?:^|;\\s*)${cookieName}=([a-f0-9]{64})(?:;|$)`,
  );
  const tokenFrom = (cookie: string | undefined) => {
    const token = cookie?.match(tokenPattern)?.[1];
    return token ? digest(token).toString("hex") : undefined;
  };

  function end(cookie: string | undefined) {
    const token = tokenFrom(cookie);
    if (token) sessions.delete(token);
  }

  function issue(
    account: Account,
    cookie: string | undefined,
    rememberMe = false,
  ) {
    end(cookie);
    for (const [token, session] of sessions) {
      if (session.expires <= Date.now()) sessions.delete(token);
    }
    const oldest = sessions.keys().next().value;
    if (sessions.size >= 4096 && oldest) sessions.delete(oldest);
    const token = randomBytes(32).toString("hex");
    const lifetime = rememberMe ? rememberedMaxAge : maxAge;
    sessions.set(digest(token).toString("hex"), {
      account,
      expires: Date.now() + lifetime * 1000,
    });
    persist();
    return {
      account,
      cookie: `${cookieName}=${token}; ${attributes};${rememberMe ? ` Max-Age=${lifetime};` : ""}`,
    };
  }

  return {
    issue,
    revokeAccount(id: string) {
      for (const [token, session] of sessions)
        if (session.account.id === id) sessions.delete(token);
      persist();
    },
    read(cookie: string | undefined) {
      const token = tokenFrom(cookie);
      if (!token) return null;
      const session = sessions.get(token);
      if (session && session.expires > Date.now()) return session.account;
      if (sessions.delete(token)) persist();
      return null;
    },
    clear(cookie: string | undefined) {
      end(cookie);
      persist();
      return `${cookieName}=; ${attributes}; Max-Age=0`;
    },
  };
}

export function matchesPassword(
  password: unknown,
  expected: string | undefined,
) {
  return (
    typeof password === "string" &&
    password.length <= 128 &&
    expected !== undefined &&
    timingSafeEqual(digest(password), digest(expected))
  );
}
