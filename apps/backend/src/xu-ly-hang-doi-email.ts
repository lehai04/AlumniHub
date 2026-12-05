/**
 * VAI TRÒ: Xử lý hàng đợi gửi email ở nền.
 * CÁCH ĐỌC: Đọc các hàm export bên dưới để tìm điểm gọi; giữ nguyên tên trường API khi chỉ chỉnh giao diện.
 */
import { randomUUID } from "node:crypto";
import nodemailer from "nodemailer";
import type { Pool } from "pg";

export function startEmailWorker(
  pool: Pool,
  env: NodeJS.ProcessEnv = process.env,
) {
  const host = env.SMTP_HOST,
    from = env.SMTP_FROM;
  // No credentials means queued, never pretend delivery succeeded.
  if (!host || !from || !env.PUBLIC_SITE_URL) return () => {};
  const port = Number(env.SMTP_PORT ?? 587);
  if (!Number.isInteger(port) || port < 1 || port > 65535)
    throw new Error("Invalid SMTP_PORT");
  const transport = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    requireTLS: env.APP_ENV !== "dev",
    auth: env.SMTP_USER
      ? { user: env.SMTP_USER, pass: env.SMTP_PASSWORD }
      : undefined,
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 20000,
  });
  let busy = false;
  const tick = async () => {
    if (busy) return;
    busy = true;
    const db = await pool.connect().catch(() => null);
    if (!db) {
      busy = false;
      return;
    }
    try {
      await db.query("BEGIN");
      const {
        rows: [mail],
      } = await db.query(`SELECT o.id,o.attempts,n.title,n.body,n.href,a.email
        FROM public.career_email_outbox o JOIN public.career_notifications n ON n.id=o.notification_id JOIN public.alumni_accounts a ON a.id=n.account_id
        WHERE o.status='pending' AND o.next_attempt_at<=now() ORDER BY o.next_attempt_at,o.id FOR UPDATE OF o SKIP LOCKED LIMIT 1`);
      if (mail) {
        try {
          const url = new URL(mail.href, env.PUBLIC_SITE_URL);
          if (url.origin !== new URL(env.PUBLIC_SITE_URL as string).origin)
            throw new Error("Invalid notification link");
          const info = await transport.sendMail({
            from,
            to: mail.email,
            subject: mail.title,
            text: `${mail.body}\n\n${url.href}`,
            messageId: `<alumni-${mail.id}@${new URL(env.PUBLIC_SITE_URL as string).hostname}>`,
            headers: { "X-Alumni-Delivery": randomUUID() },
          });
          if (!info.accepted?.length)
            throw new Error("SMTP did not accept recipient");
          await db.query(
            "UPDATE public.career_email_outbox SET status='sent',sent_at=now(),attempts=attempts+1 WHERE id=$1",
            [mail.id],
          );
        } catch {
          await db.query(
            "UPDATE public.career_email_outbox SET attempts=attempts+1,next_attempt_at=now()+make_interval(secs=>LEAST(3600,60*power(2,LEAST(attempts,6)))::int) WHERE id=$1",
            [mail.id],
          );
        }
      }
      await db.query("COMMIT");
    } catch {
      await db.query("ROLLBACK").catch(() => {});
    } finally {
      db.release();
      busy = false;
    }
  };
  const timer = setInterval(() => void tick(), 5000);
  timer.unref();
  return () => {
    clearInterval(timer);
    transport.close();
  };
}
