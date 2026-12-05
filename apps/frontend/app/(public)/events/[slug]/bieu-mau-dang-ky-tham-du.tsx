/**
 * VAI TRÒ: Thu thập yêu cầu đăng ký tham dự sự kiện.
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useId, useState, useTransition } from "react";
import { mutate } from "../../../../lib/gui-thay-doi-du-lieu";

type EventGuest = { fullName: string; phone: string; email: string };
export type EventRegistration = {
  registration_id: string;
  guests: number;
  guest_details?: EventGuest[] | null;
};

export function RegisterForm({
  slug,
  registration,
  selfOnly,
  canCancel,
  maxGuests,
  eventTitle,
  onSuccess,
}: {
  slug: string;
  registration: EventRegistration | null;
  selfOnly: boolean;
  canCancel: boolean;
  maxGuests: number;
  eventTitle: string;
  onSuccess?: () => void;
}) {
  const router = useRouter();
  const guestsId = useId();
  const [guestCount, setGuestCount] = useState(0);
  const allowedGuests = selfOnly ? 0 : Math.max(0, Math.min(5, maxGuests));
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const [refreshing, startTransition] = useTransition();
  const path = `/api/events/${slug}/registrations`;

  async function submit(
    method: "POST" | "DELETE",
    body: Record<string, unknown>,
    success: string,
  ) {
    setPending(true);
    const error = await mutate(path, method, body);
    setMessage(error ?? success);
    if (!error) {
      startTransition(() => router.refresh());
      onSuccess?.();
    }
    setPending(false);
  }

  async function register(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const guests = Math.min(guestCount, allowedGuests);
    const guestDetails = Array.from({ length: guests }, (_, index) => ({
      fullName: String(data.get(`guest-${index}-name`) ?? "").trim(),
      phone: String(data.get(`guest-${index}-phone`) ?? "").trim(),
      email: String(data.get(`guest-${index}-email`) ?? "").trim(),
    }));
    await submit(
      "POST",
      { guests, guestDetails },
      `Đăng ký thành công cho ${guests + 1} người.`,
    );
  }

  if (registration) {
    return (
      <section className="event-form">
        <h3>{eventTitle}</h3>
        <p>
          Bạn đã đăng ký cho {registration.guests + 1} người, gồm{" "}
          {registration.guests} người đi cùng.
        </p>
        {registration.guest_details?.length ? (
          <ol className="event-registered-guests">
            {registration.guest_details.map((guest, index) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: Danh sách đăng ký cố định, không chỉnh sửa hoặc sắp xếp lại.
              <li key={`${registration.registration_id}-${index}`}>
                {guest.fullName} · {guest.phone}
                {guest.email ? ` · ${guest.email}` : ""}
              </li>
            ))}
          </ol>
        ) : null}
        {canCancel ? (
          <button
            type="button"
            className="button button-outline"
            disabled={pending || refreshing}
            onClick={() => {
              if (window.confirm("Hủy lượt đăng ký của bạn và người đi cùng?"))
                void submit(
                  "DELETE",
                  { registrationId: registration.registration_id },
                  "Đã hủy đăng ký.",
                );
            }}
          >
            Hủy đăng ký
          </button>
        ) : (
          <p>Đã hết hạn hủy. Lượt đăng ký được giữ nguyên.</p>
        )}
        <output aria-live="polite">{message}</output>
      </section>
    );
  }

  return (
    <form className="event-form" onSubmit={register}>
      <h3>Bạn đang đăng ký sự kiện “{eventTitle}”</h3>
      {selfOnly ? (
        <p>Sau khi hủy, bạn chỉ có thể đăng ký lại cho bản thân.</p>
      ) : allowedGuests > 0 ? (
        <label htmlFor={guestsId}>
          Số người đi cùng (tối đa {allowedGuests})
          <select
            id={guestsId}
            name="guests"
            value={Math.min(guestCount, allowedGuests)}
            onChange={(event) => setGuestCount(Number(event.target.value))}
            disabled={pending || refreshing}
            required
          >
            {[0, 1, 2, 3, 4, 5].slice(0, allowedGuests + 1).map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </label>
      ) : (
        <p>Hiện chỉ còn lựa chọn đăng ký cho bản thân.</p>
      )}
      {[0, 1, 2, 3, 4]
        .slice(0, Math.min(guestCount, allowedGuests))
        .map((index) => (
          <fieldset
            className="event-guest-fields"
            key={`${guestsId}-${index}`}
            disabled={pending || refreshing}
          >
            <legend>Người đi kèm {index + 1}</legend>
            <label htmlFor={`${guestsId}-${index}-name`}>
              Họ và tên *
              <input
                id={`${guestsId}-${index}-name`}
                name={`guest-${index}-name`}
                autoComplete="off"
                maxLength={160}
                required
              />
            </label>
            <label htmlFor={`${guestsId}-${index}-phone`}>
              Số điện thoại *
              <input
                id={`${guestsId}-${index}-phone`}
                name={`guest-${index}-phone`}
                type="tel"
                autoComplete="off"
                maxLength={30}
                minLength={8}
                required
              />
            </label>
            <label htmlFor={`${guestsId}-${index}-email`}>
              Email (tùy chọn)
              <input
                id={`${guestsId}-${index}-email`}
                name={`guest-${index}-email`}
                type="email"
                autoComplete="off"
                maxLength={254}
              />
            </label>
          </fieldset>
        ))}
      <p>
        Tổng số người tham dự: {1 + Math.min(guestCount, allowedGuests)} (gồm
        bạn).
      </p>
      <button
        className="button button-primary"
        type="submit"
        disabled={pending || refreshing}
      >
        {pending || refreshing ? "Đang xử lý…" : "Đăng ký"}
      </button>
      <output aria-live="polite">{message}</output>
    </form>
  );
}
