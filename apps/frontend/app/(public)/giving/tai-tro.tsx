"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { mutationResult } from "../../../lib/gui-thay-doi-du-lieu";

export function GivingRegistrationForm({ campaignId }: { campaignId: string }) {
  const [kind, setKind] = useState("money"),
    [busy, setBusy] = useState(false),
    [error, setError] = useState<string | null>(null),
    [id, setId] = useState("");
  async function submit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const data = new FormData(event.currentTarget);
    const result = await mutationResult(
      `/api/giving/${campaignId}/register`,
      "POST",
      {
        ...Object.fromEntries(data),
        amount: Number(data.get("amount") ?? 0),
        publicName: data.get("publicName") === "on",
      },
    );
    setBusy(false);
    if (result.error) setError(result.error);
    else setId(result.data.id);
  }
  if (id)
    return (
      <div role="status">
        <h3>Đã ghi nhận đăng ký của bạn</h3>
        <p>
          Mã tài trợ: <strong>{id}</strong>
        </p>
        <p>
          Xem hướng dẫn chuyển khoản và báo đã đóng góp trong mục Tài trợ của
          tôi.
        </p>
        <Link className="giving-button" href="/giving/mine">
          Tài trợ của tôi →
        </Link>
      </div>
    );
  return (
    <form className="giving-form" onSubmit={submit}>
      <fieldset disabled={busy}>
        <label>
          Họ và tên
          <input name="fullName" autoComplete="name" required maxLength={160} />
        </label>
        <label>
          Email
          <input
            name="email"
            type="email"
            autoComplete="email"
            required
            maxLength={254}
          />
        </label>
        <label>
          Số điện thoại
          <input
            name="phone"
            type="tel"
            autoComplete="tel"
            required
            maxLength={30}
          />
        </label>
        <label>
          Tổ chức đại diện (nếu có)
          <input name="organization" maxLength={160} />
        </label>
        <label>
          Hình thức tài trợ
          <select
            name="kind"
            value={kind}
            onChange={(e) => setKind(e.target.value)}
          >
            <option value="money">Tiền</option>
            <option value="in_kind">Hiện vật</option>
          </select>
        </label>
        {kind === "money" && (
          <label>
            Số tiền dự kiến (VNĐ)
            <input
              name="amount"
              type="number"
              min={1}
              max={1000000000000}
              step={1}
              required
            />
          </label>
        )}
        <label>
          {kind === "in_kind"
            ? "Hiện vật, số lượng và thời gian bàn giao"
            : "Lời nhắn (nếu có)"}
          <textarea
            name="description"
            required={kind === "in_kind"}
            maxLength={2000}
            rows={3}
          />
        </label>
        <label className="giving-checkbox">
          <input name="publicName" type="checkbox" />
          Tôi đồng ý công khai tên khi được tri ân.
        </label>
        <p className="giving-hint">
          Thông tin liên hệ được cung cấp cho đơn vị tiếp nhận và quản trị viên
          để xử lý đăng ký tài trợ.
        </p>
        {error && (
          <p role="alert" className="giving-error">
            {error}
          </p>
        )}
        <button className="giving-button" type="submit">
          {busy ? "Đang gửi…" : "Gửi đăng ký tài trợ"}
        </button>
      </fieldset>
    </form>
  );
}
export function GivingOwnAction({ id }: { id: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false),
    [error, setError] = useState<string | null>(null);
  async function act(action: string) {
    setBusy(true);
    const result = await mutationResult(
      `/api/giving/registrations/${id}`,
      "PATCH",
      { action },
    );
    setError(result.error);
    setBusy(false);
    if (!result.error) router.refresh();
  }
  return (
    <>
      <div className="giving-actions">
        <button
          type="button"
          className="giving-button"
          disabled={busy}
          onClick={() => act("report")}
        >
          Tôi đã chuyển tiền / bàn giao
        </button>
        <button
          type="button"
          className="giving-button giving-secondary"
          disabled={busy}
          onClick={() => act("cancel")}
        >
          Hủy đăng ký
        </button>
      </div>
      {error && (
        <p role="alert" className="giving-error">
          {error}
        </p>
      )}
    </>
  );
}
