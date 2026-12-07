import { createHash, randomUUID } from "node:crypto";
import type { Pool, PoolClient } from "pg";
import { ApiError } from "./su-kien.ts";

export type GivingActor = { id: string; role: string };
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
function text(value: unknown, max: number, required = true): string {
  if (
    typeof value !== "string" ||
    value.trim().length > max ||
    (required && !value.trim())
  )
    throw new ApiError(400, "invalid_giving_fields");
  return value.trim();
}
function money(value: unknown, required = false): number {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < (required ? 1 : 0) ||
    value > 1_000_000_000_000
  )
    throw new ApiError(400, "invalid_giving_fields");
  return value;
}
export function givingContent(input: Record<string, unknown>) {
  const category = text(input.category, 40);
  if (
    !["scholarship", "events", "facilities", "research", "community"].includes(
      category,
    )
  )
    throw new ApiError(400, "invalid_giving_fields");
  const contactEmail = text(input.contactEmail, 254);
  const contactPhone = text(input.contactPhone, 30);
  if (
    !emailPattern.test(contactEmail) ||
    !/^\+?[\d ()-]{8,30}$/.test(contactPhone) ||
    contactPhone.replace(/\D/g, "").length < 8 ||
    contactPhone.replace(/\D/g, "").length > 15
  )
    throw new ApiError(400, "invalid_giving_fields");
  const deadline = text(input.deadline, 10);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(deadline) ||
    !Number.isFinite(Date.parse(deadline)) ||
    new Date(deadline).toISOString().slice(0, 10) !== deadline
  )
    throw new ApiError(400, "invalid_giving_fields");
  const bankAccount = text(input.bankAccount, 40);
  if (!/^[a-zA-Z0-9-]{4,40}$/.test(bankAccount))
    throw new ApiError(400, "invalid_giving_fields");
  return {
    title: text(input.title, 160),
    summary: text(input.summary, 500),
    description: text(input.description, 16000),
    category,
    deadline,
    target: money(input.target),
    bankName: text(input.bankName, 160),
    bankAccount,
    bankHolder: text(input.bankHolder, 160),
    contactName: text(input.contactName, 160),
    contactEmail,
    contactPhone,
  };
}
export function givingRegistration(input: Record<string, unknown>) {
  const kind = input.kind;
  if (kind !== "money" && kind !== "in_kind")
    throw new ApiError(400, "invalid_giving_fields");
  const email = text(input.email, 254);
  const phone = text(input.phone, 30);
  if (
    !emailPattern.test(email) ||
    !/^\+?[\d ()-]{8,30}$/.test(phone) ||
    phone.replace(/\D/g, "").length < 8 ||
    phone.replace(/\D/g, "").length > 15 ||
    typeof input.publicName !== "boolean"
  )
    throw new ApiError(400, "invalid_giving_fields");
  return {
    fullName: text(input.fullName, 160),
    email,
    phone,
    kind,
    organization: text(input.organization ?? "", 160, false),
    amount: kind === "money" ? money(input.amount, true) : 0,
    description: text(input.description ?? "", 2000, kind === "in_kind"),
    publicName: input.publicName,
  };
}
export function givingPdf(data: Buffer, mime: string, name: string) {
  if (data.length > 10 * 1024 * 1024)
    throw new ApiError(413, "giving_pdf_limit");
  if (
    mime !== "application/pdf" ||
    !/\.pdf$/i.test(name) ||
    name.length > 180 ||
    [...name].some(
      (char) => char.charCodeAt(0) < 32 || char === "/" || char === "\\",
    ) ||
    data.length < 12 ||
    data.subarray(0, 5).toString() !== "%PDF-" ||
    !data.subarray(-2048).includes(Buffer.from("%%EOF"))
  )
    throw new ApiError(400, "giving_pdf_required");
  return { data, name };
}
export function givingStore(pool: Pool) {
  async function transaction<T>(work: (db: PoolClient) => Promise<T>) {
    const db = await pool.connect();
    try {
      await db.query("BEGIN");
      const result = await work(db);
      await db.query("COMMIT");
      return result;
    } catch (error) {
      await db.query("ROLLBACK");
      throw error;
    } finally {
      db.release();
    }
  }
  async function unit(actor: GivingActor, db: Pool | PoolClient = pool) {
    const { rows } = await db.query(
      "SELECT * FROM public.giving_units WHERE account_id=$1 AND active",
      [actor.id],
    );
    if (!rows[0]) throw new ApiError(403, "giving_unit_required");
    return rows[0];
  }
  async function managed(db: PoolClient, id: string, actor: GivingActor) {
    const { rows } = await db.query(
      "SELECT * FROM public.giving_campaigns WHERE id=$1 FOR UPDATE",
      [id],
    );
    const row = rows[0];
    if (!row) throw new ApiError(404, "giving_not_found");
    if (actor.role !== "admin") {
      await unit(actor, db);
      if (row.owner_id !== actor.id) throw new ApiError(403, "forbidden");
    }
    return row;
  }
  async function history(
    db: PoolClient,
    id: string,
    actor: GivingActor,
    action: string,
    note = "",
  ) {
    await db.query(
      "INSERT INTO public.giving_history(campaign_id,actor,action,note) VALUES($1,$2,$3,$4)",
      [id, actor.id, action, note],
    );
  }
  const select = `SELECT c.id,c.unit_name,c.content,c.status,c.revision,c.review_note,c.created_at,c.updated_at,
    COALESCE((SELECT sum(r.received_amount) FROM public.giving_registrations r WHERE r.campaign_id=c.id AND r.status='received'),0)::text AS received_total,
    (SELECT count(*)::int FROM public.giving_registrations r WHERE r.campaign_id=c.id AND r.status='received') AS received_count,
    COALESCE((SELECT json_agg(json_build_object('id',d.id,'name',d.name,'size',octet_length(d.data))) FROM public.giving_documents d WHERE d.campaign_id=c.id),'[]') AS documents
    FROM public.giving_campaigns c`;
  return {
    async list(actor?: GivingActor) {
      if (actor && actor.role !== "admin") await unit(actor);
      const rows = (
        await pool.query(
          `${select} WHERE ${!actor ? "c.status IN ('published','closed')" : actor.role === "admin" ? "true" : "c.owner_id=$1"} ORDER BY c.created_at DESC LIMIT 200`,
          actor && actor.role !== "admin" ? [actor.id] : [],
        )
      ).rows;
      if (!actor) for (const row of rows) delete row.review_note;
      return rows;
    },
    async get(id: string) {
      const row = (
        await pool.query(
          `${select} WHERE c.id=$1 AND c.status IN ('published','closed')`,
          [id],
        )
      ).rows[0];
      if (!row) throw new ApiError(404, "giving_not_found");
      delete row.review_note;
      const received = await pool.query(
        `SELECT id,details->'publicName' AS public_name,details->>'fullName' AS full_name,
          details->>'kind' AS kind,received_at
         FROM public.giving_registrations
         WHERE campaign_id=$1 AND status='received'
         ORDER BY received_at DESC NULLS LAST,id DESC LIMIT 100`,
        [id],
      );
      row.acknowledgements = received.rows.map((entry) => ({
        id: createHash("sha256")
          .update(`giving-ack:${entry.id}`)
          .digest("hex")
          .slice(0, 24),
        name:
          entry.public_name === true && entry.full_name?.trim()
            ? entry.full_name.trim()
            : "Nhà tài trợ ẩn danh",
        kind: entry.kind === "in_kind" ? "in_kind" : "money",
        received_at: entry.received_at,
      }));
      return row;
    },
    async units(actor: GivingActor) {
      if (actor.role !== "admin") return [await unit(actor)];
      return (
        await pool.query("SELECT * FROM public.giving_units ORDER BY name")
      ).rows;
    },
    async saveUnit(input: Record<string, unknown>) {
      const id = text(input.accountId, 254),
        name = text(input.name, 160);
      if (typeof input.active !== "boolean")
        throw new ApiError(400, "invalid_giving_fields");
      await pool.query(
        "INSERT INTO public.giving_units(account_id,name,active) VALUES($1,$2,$3) ON CONFLICT(account_id) DO UPDATE SET name=$2,active=$3",
        [id, name, input.active],
      );
      return { ok: true };
    },
    async create(actor: GivingActor, input: Record<string, unknown>) {
      const owner =
        actor.role === "admin" ? text(input.ownerId, 254) : actor.id;
      const assigned = await unit({ ...actor, id: owner });
      const content = givingContent(input);
      const id = randomUUID();
      return transaction(async (db) => {
        await db.query(
          "INSERT INTO public.giving_campaigns(id,owner_id,unit_name,content) VALUES($1,$2,$3,$4)",
          [id, owner, assigned.name, JSON.stringify(content)],
        );
        await history(db, id, actor, "create");
        return { id };
      });
    },
    async update(
      id: string,
      actor: GivingActor,
      input: Record<string, unknown>,
    ) {
      const content = givingContent(input);
      return transaction(async (db) => {
        const row = await managed(db, id, actor);
        if (
          !["draft", "changes"].includes(row.status) ||
          row.revision !== input.revision
        )
          throw new ApiError(409, "giving_transition");
        await db.query(
          "UPDATE public.giving_campaigns SET content=$2,revision=revision+1,updated_at=now() WHERE id=$1",
          [id, JSON.stringify(content)],
        );
        await history(db, id, actor, "edit");
        return { ok: true };
      });
    },
    async document(id: string, actor?: GivingActor) {
      const row = (
        await pool.query(
          "SELECT d.*,c.status,c.owner_id FROM public.giving_documents d JOIN public.giving_campaigns c ON c.id=d.campaign_id WHERE d.id=$1",
          [id],
        )
      ).rows[0];
      if (!row) throw new ApiError(404, "giving_not_found");
      if (!["published", "closed"].includes(row.status)) {
        if (!actor || (actor.role !== "admin" && actor.id !== row.owner_id))
          throw new ApiError(404, "giving_not_found");
        if (actor.role !== "admin") await unit(actor);
      }
      return row;
    },
    async upload(
      id: string,
      actor: GivingActor,
      data: Buffer,
      mime: string,
      name: string,
    ) {
      const pdf = givingPdf(data, mime, name);
      return transaction(async (db) => {
        const row = await managed(db, id, actor);
        if (!["draft", "changes"].includes(row.status))
          throw new ApiError(409, "giving_transition");
        const count = (
          await db.query(
            "SELECT count(*)::int AS n FROM public.giving_documents WHERE campaign_id=$1",
            [id],
          )
        ).rows[0].n;
        if (count >= 5) throw new ApiError(400, "giving_pdf_limit");
        const docId = randomUUID();
        await db.query(
          "INSERT INTO public.giving_documents(id,campaign_id,name,data) VALUES($1,$2,$3,$4)",
          [docId, id, pdf.name, pdf.data],
        );
        await db.query(
          "UPDATE public.giving_campaigns SET revision=revision+1,updated_at=now() WHERE id=$1",
          [id],
        );
        await history(db, id, actor, "upload", name);
        return { id: docId };
      });
    },
    async replaceDocument(
      id: string,
      actor: GivingActor,
      data: Buffer,
      mime: string,
      name: string,
    ) {
      const pdf = givingPdf(data, mime, name);
      return transaction(async (db) => {
        const document = (
          await db.query(
            "SELECT campaign_id FROM public.giving_documents WHERE id=$1",
            [id],
          )
        ).rows[0];
        if (!document) throw new ApiError(404, "giving_not_found");
        const row = await managed(db, document.campaign_id, actor);
        if (!["draft", "changes"].includes(row.status))
          throw new ApiError(409, "giving_transition");
        const updated = await db.query(
          "UPDATE public.giving_documents SET name=$2,data=$3 WHERE id=$1 RETURNING id",
          [id, pdf.name, pdf.data],
        );
        if (!updated.rowCount) throw new ApiError(404, "giving_not_found");
        await db.query(
          "UPDATE public.giving_campaigns SET revision=revision+1,updated_at=now() WHERE id=$1",
          [row.id],
        );
        await history(db, row.id, actor, "replace_document", `${id}: ${name}`);
        return { id };
      });
    },
    async removeDocument(id: string, actor: GivingActor) {
      return transaction(async (db) => {
        const document = (
          await db.query(
            "SELECT campaign_id FROM public.giving_documents WHERE id=$1",
            [id],
          )
        ).rows[0];
        if (!document) throw new ApiError(404, "giving_not_found");
        const row = await managed(db, document.campaign_id, actor);
        if (!["draft", "changes"].includes(row.status))
          throw new ApiError(409, "giving_transition");
        await db.query("DELETE FROM public.giving_documents WHERE id=$1", [id]);
        await db.query(
          "UPDATE public.giving_campaigns SET revision=revision+1,updated_at=now() WHERE id=$1",
          [row.id],
        );
        await history(db, row.id, actor, "remove_document", id);
        return { ok: true };
      });
    },
    async transition(
      id: string,
      actor: GivingActor,
      input: Record<string, unknown>,
    ) {
      return transaction(async (db) => {
        const row = await managed(db, id, actor);
        if (row.revision !== input.revision)
          throw new ApiError(409, "giving_transition");
        const action = input.action;
        let status = "",
          note = "";
        if (action === "submit" && ["draft", "changes"].includes(row.status)) {
          const count = (
            await db.query(
              "SELECT count(*)::int AS n FROM public.giving_documents WHERE campaign_id=$1",
              [id],
            )
          ).rows[0].n;
          if (count < 1) throw new ApiError(400, "giving_documents_required");
          if (
            row.content.deadline <
            new Date().toLocaleDateString("en-CA", {
              timeZone: "Asia/Ho_Chi_Minh",
            })
          )
            throw new ApiError(400, "giving_expired");
          status = "pending";
        } else if (
          actor.role === "admin" &&
          row.status === "pending" &&
          (action === "publish" || action === "changes")
        ) {
          status = action === "publish" ? "published" : "changes";
          note = text(input.note ?? "", 1000, action === "changes");
        } else if (action === "close" && row.status === "published")
          status = "closed";
        else throw new ApiError(409, "giving_transition");
        await db.query(
          "UPDATE public.giving_campaigns SET status=$2,review_note=$3,revision=revision+1,updated_at=now() WHERE id=$1",
          [id, status, note],
        );
        await history(db, id, actor, String(action), note);
        return { ok: true };
      });
    },
    async register(
      id: string,
      actor: GivingActor,
      input: Record<string, unknown>,
    ) {
      const details = givingRegistration(input);
      return transaction(async (db) => {
        const row = (
          await db.query(
            "SELECT * FROM public.giving_campaigns WHERE id=$1 FOR UPDATE",
            [id],
          )
        ).rows[0];
        if (row?.status !== "published")
          throw new ApiError(409, "giving_closed");
        const open = (
          await db.query(
            "SELECT ($1::date >= (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date) AS open",
            [row.content.deadline],
          )
        ).rows[0].open;
        if (!open) throw new ApiError(409, "giving_closed");
        const registrationId = randomUUID();
        const created = await db.query(
          "INSERT INTO public.giving_registrations(id,campaign_id,account_id,details) VALUES($1,$2,$3,$4) ON CONFLICT(campaign_id,account_id) DO NOTHING RETURNING id",
          [registrationId, id, actor.id, JSON.stringify(details)],
        );
        if (!created.rowCount)
          throw new ApiError(409, "giving_already_registered");
        return { id: registrationId };
      });
    },
    async own(actor: GivingActor) {
      const registrations = (
        await pool.query(
          "SELECT r.*,c.content->>'title' AS title,c.content->>'bankName' AS bank_name,c.content->>'bankAccount' AS bank_account,c.content->>'bankHolder' AS bank_holder FROM public.giving_registrations r JOIN public.giving_campaigns c ON c.id=r.campaign_id WHERE r.account_id=$1 ORDER BY r.created_at DESC",
          [actor.id],
        )
      ).rows;
      const points = (
        await pool.query(
          "SELECT p.registration_id,p.points,p.created_at,c.content->>'title' AS title FROM public.alumni_engagement_points p JOIN public.giving_campaigns c ON c.id=p.campaign_id WHERE p.account_id=$1 ORDER BY p.created_at DESC",
          [actor.id],
        )
      ).rows;
      return {
        registrations,
        points,
        totalPoints: points.reduce((sum, p) => sum + p.points, 0),
      };
    },
    async registrations(id: string, actor: GivingActor) {
      return transaction(async (db) => {
        await managed(db, id, actor);
        return (
          await db.query(
            "SELECT * FROM public.giving_registrations WHERE campaign_id=$1 ORDER BY created_at DESC",
            [id],
          )
        ).rows;
      });
    },
    async registrationAction(
      id: string,
      actor: GivingActor,
      input: Record<string, unknown>,
      manager = false,
    ) {
      return transaction(async (db) => {
        // Khi cần cả hai khóa, khóa chương trình trước lượt đăng ký để tránh deadlock.
        const reference = (
          await db.query(
            "SELECT campaign_id FROM public.giving_registrations WHERE id=$1",
            [id],
          )
        ).rows[0];
        if (!reference) throw new ApiError(404, "giving_not_found");
        if (manager) await managed(db, reference.campaign_id, actor);
        const row = (
          await db.query(
            "SELECT * FROM public.giving_registrations WHERE id=$1 FOR UPDATE",
            [id],
          )
        ).rows[0];
        if (!manager && row.account_id !== actor.id)
          throw new ApiError(403, "forbidden");
        if (
          manager &&
          input.action === "receive" &&
          ["registered", "reported"].includes(row.status)
        ) {
          const amount =
            row.details.kind === "money" ? money(input.amount, true) : 0;
          const note = text(input.note, 1000);
          await db.query(
            "UPDATE public.giving_registrations SET status='received',received_amount=$2,receipt_note=$3,received_by=$4,received_at=now() WHERE id=$1",
            [id, amount, note, actor.id],
          );
          await db.query(
            "INSERT INTO public.alumni_engagement_points(account_id,campaign_id,registration_id,points) VALUES($1,$2,$3,50) ON CONFLICT DO NOTHING",
            [row.account_id, row.campaign_id, id],
          );
          await history(
            db,
            row.campaign_id,
            actor,
            "receive",
            `${id}: ${note}`,
          );
        } else if (
          !manager &&
          input.action === "report" &&
          row.status === "registered"
        ) {
          await db.query(
            "UPDATE public.giving_registrations SET status='reported' WHERE id=$1",
            [id],
          );
        } else if (
          !manager &&
          input.action === "cancel" &&
          row.status === "registered"
        ) {
          await db.query(
            "UPDATE public.giving_registrations SET status='cancelled' WHERE id=$1",
            [id],
          );
        } else throw new ApiError(409, "giving_transition");
        return { ok: true };
      });
    },
  };
}
