// Database biệt lập, không publish cổng, không đọc .env và luôn dọn container thử.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import { resolve } from "node:path";

const database = `alumni-cloud-check-${randomUUID()}`;
const password = randomBytes(24).toString("hex");
const image = "alumni-api:cloud-check";
async function docker(args, capture = false) {
  const child = spawn("docker", args, {
    stdio: capture ? ["ignore", "pipe", "pipe"] : "inherit",
  });
  let output = "";
  child.stdout?.on("data", (chunk) => {
    output += chunk;
  });
  // Không in stderr trong chế độ capture để URL/mật khẩu không lọt vào log.
  child.stderr?.resume();
  await new Promise((resolve, reject) => {
    child.once("error", reject);
    child.once("exit", (code) =>
      code === 0 ? resolve() : reject(new Error("Docker check failed")),
    );
  });
  return output.trim();
}
try {
  await docker(
    [
      "run",
      "-d",
      "--name",
      database,
      "--network",
      "none",
      "-e",
      `POSTGRES_PASSWORD=${password}`,
      "postgres:17.12-bookworm",
    ],
    true,
  );
  let ready = false;
  for (let attempt = 0; attempt < 30; attempt++) {
    try {
      await docker(["exec", database, "pg_isready", "-U", "postgres"], true);
      ready = true;
      break;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
  }
  assert.ok(ready, "PostgreSQL tạm chưa sẵn sàng");
  const migrate = () =>
    docker([
      "run",
      "--rm",
      "--network",
      `container:${database}`,
      "-e",
      "APP_ENV=dev",
      "-e",
      `DATABASE_URL=postgresql://postgres:${password}@127.0.0.1:5432/postgres`,
      image,
      "node",
      "apps/backend/dist/scripts/cap-nhat-cau-truc-du-lieu.js",
    ]);
  await migrate();
  const sql = (query) =>
    docker(
      [
        "exec",
        database,
        "psql",
        "-U",
        "postgres",
        "-v",
        "ON_ERROR_STOP=1",
        "-At",
        "-c",
        query,
      ],
      true,
    );
  await sql("CREATE ROLE anon; CREATE ROLE authenticated;");
  await docker(
    ["cp", "deploy/supabase-runtime.sql", `${database}:/tmp/runtime.sql`],
    true,
  );
  const harden = () =>
    docker(
      [
        "exec",
        database,
        "psql",
        "-U",
        "postgres",
        "-v",
        "ON_ERROR_STOP=1",
        "-f",
        "/tmp/runtime.sql",
      ],
      true,
    );
  await harden();
  await migrate();
  await harden();
  await sql(`ALTER ROLE alumni_runtime PASSWORD '${password}'`);
  const seed = () =>
    docker([
      "run",
      "--rm",
      "--network",
      `container:${database}`,
      "--mount",
      `type=bind,source=${resolve("apps/frontend/public/assets")},target=/app/apps/frontend/public/assets,readonly`,
      "-e",
      "APP_ENV=dev",
      "-e",
      `DATABASE_URL=postgresql://alumni_runtime:${password}@127.0.0.1:5432/postgres`,
      image,
      "node",
      "apps/backend/dist/scripts/tao-du-lieu-mau.js",
    ]);
  await seed();
  const before = await sql(
    "SELECT (SELECT count(*) FROM public.events), (SELECT count(*) FROM public.news_articles)",
  );
  await seed();
  assert.equal(
    await sql(
      "SELECT (SELECT count(*) FROM public.events), (SELECT count(*) FROM public.news_articles)",
    ),
    before,
  );
  assert.equal(await sql("SELECT count(*) FROM public.alumni_accounts"), "0");
  assert.equal(
    await sql("SELECT count(*) FROM public.schema_migrations"),
    "29",
  );
  assert.equal(
    await sql(
      "SET ROLE alumni_runtime; SELECT count(*) >= 0 FROM public.events",
    ),
    "SET\nt",
  );
  assert.equal(
    await sql(
      "SELECT count(*) FROM pg_tables WHERE schemaname='public' AND NOT rowsecurity",
    ),
    "0",
  );
  assert.equal(
    await sql(
      "SELECT has_table_privilege('anon','public.events','SELECT') OR has_table_privilege('authenticated','public.events','SELECT')",
    ),
    "f",
  );
  assert.equal(
    await sql(
      "SELECT has_table_privilege('alumni_runtime','public.schema_migrations','INSERT')",
    ),
    "f",
  );
  assert.equal(
    await sql(
      "SELECT rolbypassrls OR rolsuper FROM pg_roles WHERE rolname='alumni_runtime'",
    ),
    "f",
  );
  await sql(
    "SET ROLE alumni_runtime; INSERT INTO public.events(slug,title,starts_at,capacity) VALUES('cloud-check','Cloud check',now()+interval '7 days',10); UPDATE public.events SET title='Updated' WHERE slug='cloud-check'; DELETE FROM public.events WHERE slug='cloud-check';",
  );
  console.log(
    "Đạt: 29 migration, chạy lại an toàn, RLS, quyền client/runtime, CRUD và nạp demo không nhân bản/tạo tài khoản.",
  );
} finally {
  await docker(["rm", "-f", "-v", database], true).catch(() => {});
}
