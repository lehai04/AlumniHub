// Chỉ đọc: kiểm tra role runtime, TLS, RLS và checksum migration trước khi deploy BE.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { Pool } from "pg";
import { readConfig } from "../apps/backend/src/cau-hinh.ts";

let pool;
try {
  const config = readConfig(process.env);
  assert.equal(config.appEnv, "staging", "Chỉ kiểm tra database staging");
  pool = new Pool({
    connectionString: config.databaseUrl,
    max: 1,
    connectionTimeoutMillis: 10000,
    query_timeout: 10000,
  });
  const client = await pool.connect();
  try {
    await client.query("BEGIN READ ONLY");
    const { rows } = await client.query("SELECT current_user AS name");
    assert.equal(
      rows[0].name,
      "alumni_runtime",
      "Cần dùng role alumni_runtime",
    );
    // Kiểm tra TLS phía client; pg_stat_ssl qua pooler phản ánh chặng pooler → DB.
    assert.equal(
      client.connection.stream.encrypted,
      true,
      "Kết nối cần dùng TLS",
    );
    const applied = await client.query(
      "SELECT name, checksum FROM public.schema_migrations",
    );
    const migrations = new Map(
      applied.rows.map((row) => [row.name, row.checksum]),
    );
    const files = (await readdir("db/migrations")).filter((name) =>
      /^\d+_[a-z_]+\.sql$/.test(name),
    );
    for (const file of files) {
      const sql = await readFile(`db/migrations/${file}`, "utf8");
      const checksum = createHash("sha256")
        .update(sql.replaceAll("\r\n", "\n"))
        .digest("hex");
      assert.equal(
        migrations.get(file),
        checksum,
        `Migration thiếu hoặc sai checksum: ${file}`,
      );
    }
    const tables = await client.query(`SELECT c.relname, c.relrowsecurity,
      has_table_privilege(current_user, c.oid, 'SELECT') AS readable,
      has_table_privilege('anon', c.oid, 'SELECT') AS anonymous_read,
      has_table_privilege('authenticated', c.oid, 'SELECT') AS client_read
      FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
      WHERE n.nspname='public' AND c.relkind='r'`);
    for (const table of tables.rows) {
      assert.ok(
        table.relrowsecurity && table.readable,
        `Kiểm tra RLS/quyền: ${table.relname}`,
      );
      assert.ok(
        !table.anonymous_read && !table.client_read,
        `Bảng lộ qua Data API: ${table.relname}`,
      );
    }
    await client.query("SELECT slug FROM public.events LIMIT 1");
    await client.query("ROLLBACK");
    console.log(
      `Đạt: TLS, role runtime, RLS và ${files.length} migration. Không thay đổi dữ liệu.`,
    );
  } finally {
    client.release();
  }
} catch {
  console.error(
    "Chưa đạt: kiểm tra URL/TLS, role alumni_runtime, migration và deploy/supabase-runtime.sql. Không in thông tin kết nối.",
  );
  process.exitCode = 1;
} finally {
  await pool?.end();
}
