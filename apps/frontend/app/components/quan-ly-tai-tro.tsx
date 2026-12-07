"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  type GivingCampaign,
  type GivingRegistration,
  type GivingUnit,
  givingCategories,
  givingDate,
  givingMoney,
  givingStatuses,
} from "../../lib/dong-hanh-tai-tro";
import {
  givingFilesError,
  submitGivingCampaign,
} from "../../lib/gui-chuong-trinh-tai-tro";
import {
  mutationResult,
  redirectExpiredUnitSession,
} from "../../lib/gui-thay-doi-du-lieu";
import { GivingDocuments } from "./ho-so-tai-tro";

function GivingIcon({
  name,
}: {
  name:
    | "home"
    | "campaign"
    | "gift"
    | "layers"
    | "plus"
    | "save"
    | "document"
    | "refresh"
    | "check"
    | "money"
    | "send";
}) {
  const paths = {
    home: "m3 10 9-7 9 7M5 9v12h5v-7h4v7h5V9",
    campaign:
      "m4 10 13-5v14L4 14Zm0 0H2v4h2m3 1 2 6h3l-2-5M20 8l2-2m-2 6h3m-3 4 2 2",
    gift: "M3 8h18v4H3zM5 12v9h14v-9M12 8v13M12 8H8a3 3 0 1 1 3-3l1 3Zm0 0h4a3 3 0 1 0-3-3l-1 3Z",
    layers: "m3 7 9-5 9 5-9 5Zm0 5 9 5 9-5M3 17l9 5 9-5",
    plus: "M12 4v16M4 12h16",
    save: "M4 3h13l4 4v14H3V3h1ZM7 3v6h10V3M7 21v-8h10v8",
    document: "M5 3h9l5 5v13H5ZM14 3v6h5M8 13h8M8 17h6",
    refresh: "M20 7V3l-3 3a8 8 0 1 0 2 11M20 3h-5",
    check: "m5 12 4 4L19 6",
    money: "M3 5h18v14H3ZM3 9h18M6 15h4M15 15h3",
    send: "m3 10 18-7-7 18-3-8-8-3ZM11 13 21 3",
  };
  return (
    <svg
      className="giving-icon"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={paths[name]} />
    </svg>
  );
}

function EmptyGivingIllustration() {
  return (
    <svg
      className="giving-empty-illustration"
      width="160"
      height="130"
      viewBox="0 0 160 130"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <ellipse cx="80" cy="76" rx="70" ry="52" fill="#f6edef" />
      <path
        d="m47 62 33-12 34 12v42l-34 14-33-14Z"
        fill="white"
        stroke="#899094"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <path
        d="m47 62 33 12 34-12M80 74v44"
        stroke="#899094"
        strokeWidth="2.4"
      />
      <path
        d="m47 62-12 17 32 12 13-17Zm33 12 15 17 32-12-13-17ZM47 62l-11-9 32-11 12 8Zm33-12 15-8 32 11-13 9Z"
        fill="#fff"
        stroke="#a0a5a8"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <path
        d="M80 16v13M55 21l6 11M105 21l-6 11"
        stroke="#bf0028"
        strokeWidth="4"
        strokeLinecap="round"
      />
    </svg>
  );
}

function CampaignFields({
  campaign,
  units,
}: {
  campaign?: GivingCampaign;
  units: GivingUnit[];
}) {
  const c = campaign?.content;
  return (
    <div className="giving-campaign-fields">
      <section className="giving-field-group">
        <header>
          <span>01</span>
          <div>
            <h3>Thông tin chương trình</h3>
            <p>Giới thiệu mục đích và nhu cầu kêu gọi của đơn vị.</p>
          </div>
        </header>
        <div className="giving-form-grid">
          {!campaign && (
            <label className="giving-form-wide">
              Đơn vị tiếp nhận
              <select
                name="ownerId"
                required
                defaultValue={
                  units.filter((unit) => unit.active).length === 1
                    ? units.find((unit) => unit.active)?.account_id
                    : ""
                }
              >
                <option value="">Chọn đơn vị đã được cấp quyền</option>
                {units
                  .filter((u) => u.active)
                  .map((u) => (
                    <option key={u.account_id} value={u.account_id}>
                      {u.name}
                    </option>
                  ))}
              </select>
            </label>
          )}
          <label className="giving-form-wide">
            Tên chương trình
            <input
              name="title"
              required
              maxLength={160}
              defaultValue={c?.title}
              placeholder="Ví dụ: Học bổng Tiếp nối Văn Lang 2027"
            />
          </label>
          <label>
            Hạng mục
            <select name="category" defaultValue={c?.category ?? "scholarship"}>
              {Object.entries(givingCategories).map(([key, value]) => (
                <option value={key} key={key}>
                  {value}
                </option>
              ))}
            </select>
          </label>
          <label>
            Hạn tiếp nhận
            <input
              type="date"
              name="deadline"
              required
              defaultValue={c?.deadline}
            />
          </label>
          <label className="giving-form-wide">
            Giới thiệu ngắn
            <textarea
              name="summary"
              rows={2}
              required
              maxLength={500}
              defaultValue={c?.summary}
              placeholder="Tóm tắt chương trình và giá trị mà sự đồng hành mang lại."
            />
          </label>
          <label className="giving-form-wide">
            Mục đích, đối tượng thụ hưởng và kế hoạch sử dụng tài trợ
            <textarea
              name="description"
              rows={7}
              required
              maxLength={16000}
              defaultValue={c?.description}
              placeholder="Nêu rõ mục đích, đối tượng thụ hưởng, nhu cầu tài trợ và kế hoạch sử dụng đóng góp."
            />
          </label>
          <label className="giving-form-wide">
            Mục tiêu tài trợ (VNĐ, 0 nếu không đặt mục tiêu)
            <input
              name="target"
              type="number"
              min={0}
              max={1000000000000}
              step={1}
              required
              defaultValue={c?.target ?? 0}
            />
          </label>
        </div>
      </section>
      <section className="giving-field-group">
        <header>
          <span>02</span>
          <div>
            <h3>Thông tin tiếp nhận tài trợ</h3>
            <p>
              Cung cấp tài khoản ngân hàng được đơn vị sử dụng để tiếp nhận đóng
              góp.
            </p>
          </div>
        </header>
        <div className="giving-form-grid">
          <label>
            Ngân hàng
            <input
              name="bankName"
              required
              maxLength={160}
              defaultValue={c?.bankName}
              placeholder="Tên ngân hàng"
            />
          </label>
          <label>
            Số tài khoản
            <input
              name="bankAccount"
              required
              pattern="[a-zA-Z0-9\-]{4,40}"
              maxLength={40}
              defaultValue={c?.bankAccount}
              placeholder="Nhập số tài khoản của đơn vị"
            />
          </label>
          <label className="giving-form-wide">
            Chủ tài khoản
            <input
              name="bankHolder"
              required
              maxLength={160}
              defaultValue={c?.bankHolder}
              placeholder="Tên chủ tài khoản theo thông tin ngân hàng"
            />
          </label>
        </div>
      </section>
      <section className="giving-field-group">
        <header>
          <span>03</span>
          <div>
            <h3>Đầu mối liên hệ</h3>
            <p>
              Thông tin này giúp cựu sinh viên trao đổi và thống nhất việc tài
              trợ.
            </p>
          </div>
        </header>
        <div className="giving-form-grid">
          <label>
            Người phụ trách
            <input
              name="contactName"
              required
              maxLength={160}
              defaultValue={c?.contactName}
              placeholder="Họ và tên người phụ trách"
            />
          </label>
          <label>
            Email liên hệ
            <input
              name="contactEmail"
              type="email"
              required
              maxLength={254}
              defaultValue={c?.contactEmail}
              placeholder="Email liên hệ của đơn vị"
            />
          </label>
          <label>
            Số điện thoại
            <input
              name="contactPhone"
              type="tel"
              required
              maxLength={30}
              defaultValue={c?.contactPhone}
              placeholder="Số điện thoại liên hệ"
            />
          </label>
        </div>
      </section>
    </div>
  );
}
function ReceiptPanel({
  campaignId,
  apiBase,
  autoLoad = false,
}: {
  campaignId: string;
  apiBase: string;
  autoLoad?: boolean;
}) {
  const [rows, setRows] = useState<GivingRegistration[] | null>(null),
    [error, setError] = useState<string | null>(null),
    [busy, setBusy] = useState(false);
  const router = useRouter();
  const [status, setStatus] = useState("all"),
    [query, setQuery] = useState(""),
    [kind, setKind] = useState("all");
  useEffect(() => {
    if (!autoLoad) return;
    const controller = new AbortController();
    setBusy(true);
    fetch(`${apiBase}/${campaignId}/registrations`, {
      signal: controller.signal,
    })
      .then(async (response) => {
        redirectExpiredUnitSession(apiBase, response.status);
        if (!response.ok) throw new Error();
        return response.json() as Promise<GivingRegistration[]>;
      })
      .then((data) => {
        setRows(data);
        setError(null);
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setError("Không tải được danh sách đăng ký tài trợ.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setBusy(false);
      });
    return () => controller.abort();
  }, [apiBase, campaignId, autoLoad]);
  const visibleRows = rows?.filter(
    (row) =>
      (status === "all" || row.status === status) &&
      (kind === "all" || row.details.kind === kind) &&
      `${row.details.fullName} ${row.details.email} ${row.details.organization}`
        .toLocaleLowerCase("vi")
        .includes(query.trim().toLocaleLowerCase("vi")),
  );
  const receivedRows = rows?.filter((row) => row.status === "received") ?? [];
  const receivedMoney = receivedRows
    .filter((row) => row.details.kind === "money")
    .reduce((sum, row) => sum + Number(row.received_amount), 0);
  async function load() {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`${apiBase}/${campaignId}/registrations`);
      redirectExpiredUnitSession(apiBase, response.status);
      if (!response.ok) throw new Error();
      setRows(await response.json());
    } catch {
      setError("Không tải được danh sách đăng ký tài trợ.");
    } finally {
      setBusy(false);
    }
  }
  async function receive(
    event: React.SubmitEvent<HTMLFormElement>,
    id: string,
  ) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError(null);
    const result = await mutationResult(
      `${apiBase}/registrations/${id}`,
      "PATCH",
      {
        action: "receive",
        amount: Number(form.get("amount") ?? 0),
        note: form.get("note"),
      },
    );
    if (result.error) {
      setError(result.error);
      setBusy(false);
    } else {
      await load();
      router.refresh();
    }
  }
  return (
    <section className="giving-panel giving-receipt-panel" aria-busy={busy}>
      <header className="giving-receipt-heading">
        <div>
          <h2>Danh sách tài trợ</h2>
          <p>
            Theo dõi người đồng hành và xác nhận đóng góp sau khi đối soát thực
            nhận.
          </p>
        </div>
        <button
          type="button"
          className="giving-button giving-secondary giving-reload-button"
          disabled={busy}
          onClick={load}
        >
          <GivingIcon name="refresh" />
          {rows ? "Tải lại danh sách" : "Xem danh sách đăng ký"}
        </button>
      </header>
      {rows && (
        <section
          className="giving-receipt-stats"
          aria-label="Tổng quan tài trợ"
        >
          <div>
            <span>Lượt đăng ký</span>
            <strong>{rows.length}</strong>
            <small>Bao gồm các trạng thái</small>
          </div>
          <div>
            <span>Chờ đối soát</span>
            <strong>
              {rows.filter((row) => row.status === "reported").length}
            </strong>
            <small>Đã báo chuyển tiền / bàn giao</small>
          </div>
          <div>
            <span>Tiền đã tiếp nhận</span>
            <strong>{givingMoney(receivedMoney)}</strong>
            <small>Số tiền thực nhận đã xác nhận</small>
          </div>
          <div>
            <span>Hiện vật đã tiếp nhận</span>
            <strong>
              {
                receivedRows.filter((row) => row.details.kind === "in_kind")
                  .length
              }{" "}
              <small>lượt</small>
            </strong>
            <small>Đã xác nhận bàn giao</small>
          </div>
        </section>
      )}
      {rows && (
        <div className="giving-filters giving-receipt-filters">
          <label>
            Tìm người tài trợ
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Họ tên, email hoặc tổ chức"
            />
          </label>
          <label>
            Trạng thái tài trợ
            <select
              name="receiptStatus"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="all">Tất cả ({rows.length})</option>
              <option value="registered">Đã đăng ký</option>
              <option value="reported">Chờ đối soát</option>
              <option value="received">Đã tiếp nhận</option>
              <option value="cancelled">Đã hủy</option>
            </select>
          </label>
          <label>
            Loại đóng góp
            <select
              name="receiptKind"
              value={kind}
              onChange={(e) => setKind(e.target.value)}
            >
              <option value="all">Tất cả hình thức</option>
              <option value="money">Tiền</option>
              <option value="in_kind">Hiện vật</option>
            </select>
          </label>
        </div>
      )}
      {error && (
        <p role="alert" className="giving-error">
          {error}
        </p>
      )}
      {!rows && busy && (
        <p role="status" className="giving-receipt-loading">
          Đang tải danh sách tài trợ…
        </p>
      )}
      {rows?.length === 0 && (
        <div className="giving-receipt-empty">
          <GivingIcon name="gift" />
          <h3>Chưa có đăng ký tài trợ</h3>
          <p>
            Thông tin người tài trợ sẽ xuất hiện tại đây khi cựu sinh viên đăng
            ký đồng hành.
          </p>
        </div>
      )}
      {rows && rows.length > 0 && visibleRows?.length === 0 && (
        <div className="giving-receipt-empty">
          <h3>Không có tài trợ phù hợp</h3>
          <p>Thử tìm tên khác hoặc thay đổi trạng thái, loại đóng góp.</p>
          <button
            type="button"
            className="giving-button giving-secondary"
            onClick={() => {
              setQuery("");
              setStatus("all");
              setKind("all");
            }}
          >
            Xóa bộ lọc
          </button>
        </div>
      )}
      {rows && rows.length > 0 && (
        <p className="giving-receipt-result" aria-live="polite">
          Hiển thị {visibleRows?.length ?? 0} / {rows.length} đăng ký
        </p>
      )}
      {visibleRows?.map((r) => (
        <article className="giving-donor-card" key={r.id}>
          <div className="giving-donor-overview">
            <div className="giving-donor-person">
              <span className="giving-donor-avatar" aria-hidden="true">
                {r.details.fullName
                  .trim()
                  .split(/\s+/)
                  .slice(-2)
                  .map((part) => part[0])
                  .join("")
                  .toUpperCase()}
              </span>
              <div>
                <span className="giving-donor-label">NGƯỜI TÀI TRỢ</span>
                <h3>{r.details.fullName}</h3>
                {r.details.organization && (
                  <p className="giving-donor-organization">
                    {r.details.organization}
                  </p>
                )}
                <a href={`mailto:${r.details.email}`}>{r.details.email}</a>
                <a href={`tel:${r.details.phone.replace(/[^+\d]/g, "")}`}>
                  {r.details.phone}
                </a>
              </div>
            </div>
            <div className="giving-donor-contribution">
              <span className="giving-contribution-kind">
                <GivingIcon
                  name={r.details.kind === "money" ? "money" : "gift"}
                />
                {r.details.kind === "money"
                  ? "Tài trợ bằng tiền"
                  : "Tài trợ hiện vật"}
              </span>
              {r.details.kind === "money" ? (
                <>
                  <strong className="giving-donor-amount">
                    {givingMoney(
                      r.status === "received"
                        ? r.received_amount
                        : r.details.amount,
                    )}
                  </strong>
                  <span className="giving-donor-caption">
                    {r.status === "received"
                      ? "Số tiền thực nhận"
                      : "Số tiền đăng ký"}
                  </span>
                  {r.status === "received" && (
                    <small>Đăng ký: {givingMoney(r.details.amount)}</small>
                  )}
                  {r.details.description && (
                    <p className="giving-donor-description">
                      {r.details.description}
                    </p>
                  )}
                </>
              ) : (
                <>
                  <p className="giving-donor-description">
                    {r.details.description}
                  </p>
                  <span className="giving-donor-caption">
                    Thông tin hiện vật đăng ký
                  </span>
                </>
              )}
            </div>
            <div className="giving-donor-status">
              <span className="giving-receipt-status" data-status={r.status}>
                <span aria-hidden="true" />
                {givingStatuses[r.status]}
              </span>
              <small>Đăng ký {givingDate(r.created_at)}</small>
              {r.received_at && (
                <small>Tiếp nhận {givingDate(r.received_at)}</small>
              )}
            </div>
          </div>
          <div className="giving-donor-meta">
            <span>
              Mã tài trợ: <span className="giving-code">{r.id}</span>
            </span>
            <span>
              {r.details.publicName
                ? "Đồng ý công khai tên khi tri ân"
                : "Không công khai tên khi tri ân"}
            </span>
          </div>
          {["registered", "reported"].includes(r.status) && (
            <details className="giving-reconcile">
              <summary>
                <span>
                  <GivingIcon name="check" />
                  Đối soát & Xác nhận tiếp nhận
                </span>
                <span aria-hidden="true">⌄</span>
              </summary>
              <form
                className="giving-form"
                aria-label={`Tiếp nhận tài trợ của ${r.details.fullName}`}
                onSubmit={(e) => receive(e, r.id)}
              >
                <fieldset disabled={busy}>
                  <p className="giving-hint">
                    Kiểm tra tiền hoặc hiện vật thực nhận trước khi xác nhận. Hệ
                    thống sẽ ghi nhận 50 điểm cho cựu sinh viên.
                  </p>
                  {r.details.kind === "money" && (
                    <label>
                      Số tiền thực nhận (VNĐ)
                      <input
                        name="amount"
                        type="number"
                        min={1}
                        max={1000000000000}
                        step={1}
                        required
                        defaultValue={r.details.amount}
                      />
                    </label>
                  )}
                  <label>
                    Căn cứ đối soát / biên nhận bàn giao
                    <textarea name="note" required maxLength={1000} rows={2} />
                  </label>
                  <label className="giving-checkbox">
                    <input type="checkbox" required />
                    Tôi đã kiểm tra và xác nhận đơn vị thực sự nhận được khoản
                    tài trợ này.
                  </label>
                  <button className="giving-button" type="submit">
                    Xác nhận tiếp nhận & Cộng 50 điểm
                  </button>
                </fieldset>
              </form>
            </details>
          )}
          {r.status === "received" && (
            <div className="giving-receipt-confirmed">
              <GivingIcon name="check" />
              <div>
                <strong>Đã tiếp nhận · +50 điểm</strong>
                <p>{r.receipt_note}</p>
              </div>
            </div>
          )}
        </article>
      ))}
    </section>
  );
}
export function GivingManagement({
  campaigns,
  units,
  admin,
  accountId,
  apiBase = "/api/admin/giving",
}: {
  campaigns: GivingCampaign[];
  units: GivingUnit[];
  admin: boolean;
  accountId: string;
  apiBase?: string;
}) {
  const router = useRouter();
  const [section, setSection] = useState<"campaigns" | "sponsors">("campaigns");
  const [selectedId, setSelectedId] = useState(""),
    [creating, setCreating] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState<string | null>(null),
    [message, setMessage] = useState("");
  const selected = campaigns.find((c) => c.id === selectedId);
  const [newFiles, setNewFiles] = useState<File[]>([]);
  async function change(
    path: string,
    method: string,
    body: Record<string, unknown>,
  ) {
    setBusy(true);
    setError(null);
    setMessage("");
    const result = await mutationResult(path, method, body);
    setBusy(false);
    setError(result.error);
    if (!result.error) {
      setMessage("Đã lưu thay đổi.");
      router.refresh();
    }
    return result;
  }
  async function saveCampaign(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (creating) {
      const invalid = givingFilesError(newFiles);
      if (invalid) {
        setError(invalid);
        return;
      }
      setBusy(true);
      setError(null);
      const result = await submitGivingCampaign(
        apiBase,
        {
          ...Object.fromEntries(form),
          target: Number(form.get("target")),
        },
        newFiles,
        setMessage,
      );
      setBusy(false);
      setError(result.error);
      setMessage(
        result.error
          ? ""
          : "Đã gửi chương trình và hồ sơ đến Admin kiểm duyệt.",
      );
      if (result.id) {
        setSelectedId(result.id);
        setCreating(false);
        setNewFiles([]);
        router.refresh();
      }
      return;
    }
    await change(
      selected && !creating ? `${apiBase}/${selected.id}` : apiBase,
      selected && !creating ? "PATCH" : "POST",
      {
        ...Object.fromEntries(form),
        target: Number(form.get("target")),
        revision: selected?.revision,
      },
    );
  }
  async function saveUnit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    await change(`${apiBase}/units`, "POST", {
      ...Object.fromEntries(form),
      active: form.get("active") === "on",
    });
  }
  const editable = selected && ["draft", "changes"].includes(selected.status);
  function startCreate() {
    setNewFiles([]);
    setCreating(true);
    setSection("campaigns");
    setSelectedId("");
    setError(null);
    setMessage("");
  }
  return (
    <div
      className={
        admin
          ? "giving giving-admin"
          : "giving-management giving-unit-workspace"
      }
    >
      {!admin && (
        <nav className="giving-unit-breadcrumb" aria-label="Đường dẫn đơn vị">
          <Link href="/" aria-label="Trang chủ">
            <GivingIcon name="home" />
          </Link>
          <span aria-hidden="true">›</span>
          <span>Đơn vị Khoa / Trường</span>
        </nav>
      )}
      <header className="giving-section-title">
        <div>
          {admin && <p className="giving-eyebrow">QUẢN TRỊ ALUMNI</p>}
          <h1>Đồng hành & Tài trợ</h1>
          <p>
            {admin
              ? "Quản lý chương trình, hồ sơ kêu gọi và tiếp nhận đóng góp."
              : `${units[0]?.name ?? "Đơn vị"} · Kêu gọi đồng hành, ghi nhận những đóng góp.`}
          </p>
        </div>
        <Link
          className={
            admin ? undefined : "giving-button giving-secondary giving-explore"
          }
          href={admin ? "/giving" : "/giving?view=explore"}
        >
          Khám phá chương trình ↗
        </Link>
      </header>
      {!admin && (
        <nav
          className="giving-unit-tabs"
          aria-label="Quản lý tài trợ của đơn vị"
        >
          <button
            type="button"
            aria-pressed={section === "campaigns"}
            disabled={busy}
            onClick={() => {
              setSection("campaigns");
              setCreating(false);
            }}
          >
            <GivingIcon name="campaign" />
            Chương trình kêu gọi
          </button>
          <button
            type="button"
            aria-pressed={section === "sponsors"}
            disabled={busy}
            onClick={() => {
              setSection("sponsors");
              setCreating(false);
              if (!selectedId && campaigns[0]) setSelectedId(campaigns[0].id);
            }}
          >
            <GivingIcon name="gift" />
            Danh sách tài trợ
          </button>
        </nav>
      )}
      {admin && (
        <details className="giving-panel">
          <summary>Cấp quyền đại diện Khoa/Trường</summary>
          <p>
            Gắn mã tài khoản nội bộ với đơn vị. Tài khoản phải đăng nhập được
            vào cổng quản trị; Microsoft 365 sẽ được kết nối sau khi có cấu hình
            của VLU.
          </p>
          <p>
            Tài khoản của bạn: <strong>{accountId}</strong>
          </p>
          <form className="giving-form" onSubmit={saveUnit}>
            <fieldset disabled={busy}>
              <label>
                Mã tài khoản
                <input
                  name="accountId"
                  required
                  maxLength={254}
                  placeholder="Mã tài khoản trong hệ thống"
                />
              </label>
              <label>
                Tên Khoa/Trường
                <input name="name" required maxLength={160} />
              </label>
              <label className="giving-checkbox">
                <input type="checkbox" name="active" defaultChecked />
                Cho phép tạo bài và quản lý tài trợ
              </label>
              <button className="giving-button" type="submit">
                Lưu phân quyền
              </button>
            </fieldset>
          </form>
          <ul className="giving-documents">
            {units.map((u) => (
              <li key={u.account_id}>
                <span>
                  {u.name}
                  <br />
                  <small>{u.account_id}</small>
                </span>
                <span>{u.active ? "Đang hoạt động" : "Đã khóa"}</span>
              </li>
            ))}
          </ul>
        </details>
      )}
      {error && (
        <p role="alert" className="giving-error">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="giving-notice">
          {message}
        </p>
      )}
      <div className="giving-admin-grid">
        <aside>
          <button
            className="giving-button"
            aria-label="+ Tạo chương trình"
            type="button"
            disabled={busy || !units.some((u) => u.active)}
            onClick={startCreate}
          >
            <GivingIcon name="plus" /> Tạo chương trình
          </button>
          {!units.some((u) => u.active) && (
            <p>Cần cấp quyền đơn vị trước khi tạo chương trình.</p>
          )}
          <h2 className={admin ? undefined : "giving-program-count"}>
            {!admin && <GivingIcon name="layers" />}Chương trình (
            {campaigns.length})
          </h2>
          {campaigns.map((c) => (
            <button
              className="giving-campaign-choice"
              type="button"
              key={c.id}
              disabled={busy}
              aria-pressed={selectedId === c.id && !creating}
              onClick={() => {
                setSelectedId(c.id);
                setCreating(false);
                setError(null);
                setMessage("");
              }}
            >
              <small>
                {givingStatuses[c.status]} · {c.unit_name}
              </small>
              <strong>{c.content.title}</strong>
            </button>
          ))}
        </aside>
        <div>
          {section === "sponsors" && !admin ? (
            selected ? (
              <>
                <header className="giving-panel giving-sponsor-program">
                  <p className="giving-eyebrow">DANH SÁCH TÀI TRỢ</p>
                  <h2>{selected.content.title}</h2>
                  <p>
                    {selected.unit_name} · {givingStatuses[selected.status]}
                  </p>
                </header>
                <ReceiptPanel
                  key={selected.id}
                  campaignId={selected.id}
                  apiBase={apiBase}
                  autoLoad
                />
              </>
            ) : (
              <div className="giving-empty">
                <h2>Chọn chương trình để xem danh sách tài trợ</h2>
                <p>
                  Theo dõi người đăng ký, đối soát và các khoản đã tiếp nhận của
                  đơn vị.
                </p>
              </div>
            )
          ) : creating ? (
            <section className="giving-panel giving-campaign-editor">
              <header className="giving-editor-heading">
                <span>
                  <GivingIcon name="campaign" />
                </span>
                <div>
                  <h2>Tạo chương trình kêu gọi tài trợ</h2>
                  <p>
                    Điền thông tin, đính kèm hồ sơ PDF và gửi Admin kiểm duyệt.
                  </p>
                </div>
              </header>
              <form className="giving-form" onSubmit={saveCampaign}>
                <fieldset disabled={busy}>
                  <CampaignFields units={units} />
                  <section
                    className="giving-field-group"
                    aria-labelledby="new-giving-documents"
                  >
                    <h3 id="new-giving-documents">Hồ sơ đính kèm</h3>
                    <p>
                      Chọn 1–5 file PDF gồm kế hoạch, công văn hoặc proposal.
                      Mỗi file tối đa 10 MB.
                    </p>
                    <label>
                      Chọn hồ sơ PDF
                      <input
                        type="file"
                        accept="application/pdf,.pdf"
                        multiple
                        required={!newFiles.length}
                        onChange={(event) => {
                          const files = Array.from(
                            event.currentTarget.files ?? [],
                          );
                          const invalid = givingFilesError(files);
                          setError(invalid);
                          setNewFiles(invalid ? [] : files);
                          if (invalid) event.currentTarget.value = "";
                        }}
                      />
                    </label>
                    {newFiles.length > 0 && (
                      <ul className="giving-documents">
                        {newFiles.map((file) => (
                          <li
                            key={`${file.name}-${file.size}-${file.lastModified}`}
                          >
                            <strong>{file.name}</strong>
                            <small>
                              {Math.max(1, Math.round(file.size / 1024))} KB
                            </small>
                          </li>
                        ))}
                      </ul>
                    )}
                    <p>
                      File được tải lên khi bạn bấm Gửi duyệt. Chọn lại để thay
                      danh sách file.
                    </p>
                  </section>
                  <div className="giving-editor-actions">
                    <p>
                      Chương trình chỉ hiển thị công khai sau khi Admin phê
                      duyệt.
                    </p>
                    <div>
                      <button
                        className="giving-button giving-secondary"
                        type="button"
                        onClick={() => {
                          setCreating(false);
                          setError(null);
                          setMessage("");
                        }}
                      >
                        Quay lại
                      </button>
                      <button className="giving-button" type="submit">
                        <GivingIcon name="send" />
                        {busy ? "Đang gửi…" : "Gửi duyệt"}
                      </button>
                    </div>
                  </div>
                </fieldset>
              </form>
            </section>
          ) : selected ? (
            <>
              <section
                className={`giving-panel${editable ? " giving-campaign-editor" : ""}`}
              >
                <span className="giving-badge">
                  {givingStatuses[selected.status]}
                </span>
                <h2>{selected.content.title}</h2>
                <p>
                  {selected.unit_name} · Đã tiếp nhận{" "}
                  {givingMoney(selected.received_total)}
                </p>
                {selected.review_note && (
                  <p className="giving-notice">
                    Ý kiến Admin: {selected.review_note}
                  </p>
                )}
                {editable ? (
                  <form
                    key={selected.revision}
                    className="giving-form"
                    onSubmit={saveCampaign}
                  >
                    <fieldset disabled={busy}>
                      <CampaignFields campaign={selected} units={units} />
                      <div className="giving-editor-actions">
                        <p>
                          Lưu nội dung trước khi bổ sung hồ sơ và gửi duyệt.
                        </p>
                        <button className="giving-button" type="submit">
                          <GivingIcon name="save" />
                          Lưu nội dung
                        </button>
                      </div>
                    </fieldset>
                  </form>
                ) : (
                  <>
                    <p>{selected.content.summary}</p>
                    <dl className="giving-bank">
                      <dt>Hạng mục</dt>
                      <dd>{givingCategories[selected.content.category]}</dd>
                      <dt>Hạn tiếp nhận</dt>
                      <dd>{selected.content.deadline}</dd>
                      <dt>Mục tiêu</dt>
                      <dd>
                        {selected.content.target > 0
                          ? givingMoney(selected.content.target)
                          : "Không đặt mục tiêu"}
                      </dd>
                    </dl>
                    <p className="giving-prose">
                      {selected.content.description}
                    </p>
                    <dl className="giving-bank">
                      <dt>Ngân hàng</dt>
                      <dd>{selected.content.bankName}</dd>
                      <dt>Số tài khoản</dt>
                      <dd>{selected.content.bankAccount}</dd>
                      <dt>Chủ tài khoản</dt>
                      <dd>{selected.content.bankHolder}</dd>
                      <dt>Liên hệ</dt>
                      <dd>
                        {selected.content.contactName}
                        <br />
                        {selected.content.contactEmail}
                        <br />
                        {selected.content.contactPhone}
                      </dd>
                    </dl>
                    <p>
                      Nội dung và tài liệu được khóa trong thời gian chờ duyệt
                      và sau công bố.
                    </p>
                  </>
                )}
              </section>
              <GivingDocuments
                key={selected.id}
                campaignId={selected.id}
                documents={selected.documents}
                editable={Boolean(editable)}
                disabled={busy}
                apiBase={apiBase}
                onBusyChange={(value) => {
                  setBusy(value);
                  if (value) {
                    setError(null);
                    setMessage("");
                  }
                }}
              />
              <section className="giving-panel giving-program-status">
                <header className="giving-status-heading">
                  <GivingIcon name="layers" />
                  <h2>Trạng thái chương trình</h2>
                </header>
                {editable && (
                  <>
                    <p>
                      Kiểm tra thông tin ngân hàng, nội dung và hồ sơ trước khi
                      gửi duyệt.
                    </p>
                    <button
                      type="button"
                      className="giving-button"
                      disabled={busy || selected.documents.length === 0}
                      onClick={() =>
                        change(`${apiBase}/${selected.id}`, "POST", {
                          action: "submit",
                          revision: selected.revision,
                        })
                      }
                    >
                      <GivingIcon name="send" />
                      Gửi Admin kiểm duyệt
                    </button>
                  </>
                )}
                {admin && selected.status === "pending" && (
                  <form
                    className="giving-form"
                    onSubmit={(e) => {
                      e.preventDefault();
                      const form = new FormData(e.currentTarget);
                      const action = (
                        e.nativeEvent as SubmitEvent
                      ).submitter?.getAttribute("value");
                      change(`${apiBase}/${selected.id}`, "POST", {
                        action,
                        note: form.get("note"),
                        revision: selected.revision,
                      });
                    }}
                  >
                    <fieldset disabled={busy}>
                      <p>
                        Kiểm tra hồ sơ và toàn bộ thông tin tiếp nhận trước khi
                        duyệt.
                      </p>
                      <label>
                        Ý kiến kiểm duyệt (bắt buộc khi trả lại)
                        <textarea name="note" maxLength={1000} rows={3} />
                      </label>
                      <div className="giving-actions">
                        <button
                          className="giving-button"
                          type="submit"
                          name="action"
                          value="publish"
                        >
                          Duyệt & Công khai
                        </button>
                        <button
                          className="giving-button giving-secondary"
                          type="submit"
                          name="action"
                          value="changes"
                        >
                          Trả lại chỉnh sửa
                        </button>
                      </div>
                    </fieldset>
                  </form>
                )}
                {selected.status === "pending" && !admin && (
                  <p>Đang chờ Admin kiểm duyệt chương trình.</p>
                )}
                {selected.status === "published" && (
                  <>
                    <Link href={`/giving/${selected.id}`}>
                      Xem bài công khai ↗
                    </Link>
                    <p>
                      Đóng chương trình để ngừng nhận đăng ký mới. Các đăng ký
                      cũ vẫn có thể đối soát.
                    </p>
                    <button
                      className="giving-button giving-secondary"
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        change(`${apiBase}/${selected.id}`, "POST", {
                          action: "close",
                          revision: selected.revision,
                        })
                      }
                    >
                      Kết thúc tiếp nhận
                    </button>
                  </>
                )}
                {selected.status === "closed" && (
                  <p>Đã kết thúc tiếp nhận đăng ký mới.</p>
                )}
              </section>
              {admin && (
                <ReceiptPanel
                  key={selected.id}
                  campaignId={selected.id}
                  apiBase={apiBase}
                />
              )}
            </>
          ) : (
            <div
              className={
                admin ? "giving-empty" : "giving-empty giving-program-empty"
              }
            >
              {!admin && <EmptyGivingIllustration />}
              <h2>Chọn hoặc tạo một chương trình</h2>
              <p>Theo dõi nội dung, hồ sơ và đăng ký tài trợ tại đây.</p>
              {!admin && (
                <button
                  type="button"
                  className="giving-button"
                  disabled={busy || !units.some((unit) => unit.active)}
                  onClick={startCreate}
                >
                  <GivingIcon name="plus" />
                  Tạo chương trình mới
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
