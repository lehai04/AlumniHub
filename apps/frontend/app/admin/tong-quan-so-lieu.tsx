"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CmsIcon, type CmsIconName } from "./bieu-tuong-quan-tri";
import type { DashboardData } from "./du-lieu-tong-quan";
import { CmsActionPanel } from "./khung-thao-tac";
import "./tong-quan-so-lieu.css";

const number = new Intl.NumberFormat("vi-VN");
const date = new Intl.DateTimeFormat("vi-VN", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: "Asia/Ho_Chi_Minh",
});
const time = new Intl.DateTimeFormat("vi-VN", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Ho_Chi_Minh",
});
const month = new Intl.DateTimeFormat("en-CA", {
  year: "numeric",
  month: "2-digit",
  timeZone: "Asia/Ho_Chi_Minh",
});
function monthKey(value: string) {
  return month.format(new Date(value));
}
function display(value: number | null) {
  return value === null ? "—" : number.format(value);
}

function AnimatedStat({ value }: { value: number | null }) {
  const text = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const element = text.current;
    if (!element || value === null) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    const finish = () => {
      cancelAnimationFrame(frame);
      element.textContent = display(value);
    };
    if (motion.matches || value === 0) {
      finish();
      return;
    }
    const start = performance.now();
    const animate = (now: number) => {
      const progress = Math.min(1, (now - start) / 900);
      element.textContent = number.format(
        Math.round(value * (1 - (1 - progress) ** 3)),
      );
      if (progress < 1) frame = requestAnimationFrame(animate);
    };
    element.textContent = "0";
    frame = requestAnimationFrame(animate);
    motion.addEventListener("change", finish);
    return () => {
      cancelAnimationFrame(frame);
      motion.removeEventListener("change", finish);
    };
  }, [value]);
  return (
    <strong>
      <span className="cms-sr-only">{display(value)}</span>
      <span ref={text} aria-hidden="true">
        {display(value)}
      </span>
    </strong>
  );
}

export function Dashboard({
  data,
  reviewer,
}: {
  data: DashboardData;
  reviewer: boolean;
}) {
  const [period, setPeriod] = useState(6);
  const now = new Date(data.updatedAt);
  const [year, currentMonth] = monthKey(data.updatedAt).split("-").map(Number);
  const buckets = Array.from({ length: period }, (_, index) => {
    const point = new Date(Date.UTC(year, currentMonth - period + index, 1));
    return {
      key: monthKey(point.toISOString()),
      label: `T${point.getUTCMonth() + 1}`,
      year: point.getUTCFullYear(),
      received: 0,
      issued: 0,
    };
  });
  const byMonth = new Map(buckets.map((bucket) => [bucket.key, bucket]));
  for (const row of data.applications) {
    const received = byMonth.get(monthKey(row.created));
    if (received) received.received++;
    const issued = row.issued ? byMonth.get(monthKey(row.issued)) : null;
    if (issued) issued.issued++;
  }
  const peak = Math.max(
    1,
    ...buckets.flatMap((row) => [row.received, row.issued]),
  );
  const ceiling = peak <= 4 ? 4 : Math.ceil(peak / 4) * 4;
  const receivedTotal = buckets.reduce((sum, row) => sum + row.received, 0);
  const issuedTotal = buckets.reduce((sum, row) => sum + row.issued, 0);
  const total = data.totals.applications;
  const active = data.totals.active ?? 0;
  const pending = data.totals.pending ?? 0;
  const revoked = data.totals.revoked ?? 0;
  const activePercent = total ? Math.round((active / total) * 100) : 0;
  const stats: {
    label: string;
    value: number | null;
    note: string;
    icon: CmsIconName;
  }[] = [
    {
      label: "Hồ sơ Alumni",
      value: total,
      note: "Tổng hồ sơ trong hệ thống",
      icon: "members",
    },
    {
      label: "Thẻ đang hiệu lực",
      value: data.totals.active,
      note: "Đã cấp và chưa thu hồi",
      icon: "card",
    },
    {
      label: "Hồ sơ chờ duyệt",
      value: data.totals.pending,
      note: "Chưa được cấp thẻ",
      icon: "news",
    },
    {
      label: "Sự kiện sắp tới",
      value: data.totals.events,
      note: "Đã công bố trên website",
      icon: "events",
    },
  ];
  const chartReady = total !== null;
  return (
    <div className="insights">
      <header className="insights-heading">
        <div>
          <p className="insights-eyebrow">Trung tâm quản trị</p>
          <h1>Tổng quan Alumni Hub</h1>
          <p>Theo dõi mạng lưới, nội dung và hoạt động cựu sinh viên</p>
        </div>
        <div className="insights-date">
          <span>{date.format(now)}</span>
          <small>Cập nhật lúc {time.format(now)}</small>
        </div>
      </header>
      {data.unavailable.length > 0 && (
        <p className="insights-warning" role="status">
          Chưa tải được: {data.unavailable.join(", ")}. Các chỉ số liên quan tạm
          hiển thị dấu —. <a href="/admin">Thử lại</a>
        </p>
      )}
      {!reviewer && (
        <>
          <div className="insights-section-label">
            <span>Cộng đồng qua những con số</span>
            <small>Toàn bộ dữ liệu hiện có</small>
          </div>
          <div className="insights-stats">
            {stats.map((stat) => (
              <div className="insights-stat" key={stat.label}>
                <div>
                  <span>{stat.label}</span>
                  <CmsIcon name={stat.icon} />
                </div>
                <AnimatedStat value={stat.value} />
                <small>{stat.note}</small>
              </div>
            ))}
          </div>
          <div className="insights-charts">
            <section className="insights-panel insights-growth">
              <header>
                <div>
                  <h2>Hồ sơ & cấp thẻ</h2>
                  <p>Số phát sinh theo tháng</p>
                </div>
                <select
                  aria-label="Khoảng thời gian biểu đồ hồ sơ"
                  value={period}
                  onChange={(event) => setPeriod(Number(event.target.value))}
                >
                  <option value={3}>3 tháng gần nhất</option>
                  <option value={6}>6 tháng gần nhất</option>
                  <option value={12}>12 tháng gần nhất</option>
                </select>
              </header>
              <div className="insights-chart-summary">
                <div>
                  <strong>
                    {chartReady ? number.format(receivedTotal) : "—"}
                  </strong>
                  <span>Hồ sơ mới</span>
                </div>
                <div>
                  <strong>
                    {chartReady ? number.format(issuedTotal) : "—"}
                  </strong>
                  <span>Thẻ đã cấp</span>
                </div>
                <p>
                  {buckets[0].label}/{buckets[0].year} – {buckets.at(-1)?.label}
                  /{year}
                </p>
              </div>
              {chartReady ? (
                <>
                  <div
                    className="insights-plot"
                    role="img"
                    aria-label={`Biểu đồ ${period} tháng: ${receivedTotal} hồ sơ mới, ${issuedTotal} thẻ đã cấp. Số liệu chi tiết ở bảng bên dưới.`}
                  >
                    <div className="insights-gridlines">
                      {[4, 3, 2, 1, 0].map((step) => (
                        <div key={step}>
                          <span>{number.format((ceiling * step) / 4)}</span>
                          <i />
                        </div>
                      ))}
                    </div>
                    <div className="insights-bars">
                      {buckets.map((row) => (
                        <div className="insights-month" key={row.key}>
                          <div className="insights-bar-pair">
                            <div
                              className="insights-bar received"
                              style={{
                                height: `${(row.received / ceiling) * 100}%`,
                              }}
                              title={`${row.label}/${row.year}: ${row.received} hồ sơ mới`}
                            />
                            <div
                              className="insights-bar issued"
                              style={{
                                height: `${(row.issued / ceiling) * 100}%`,
                              }}
                              title={`${row.label}/${row.year}: ${row.issued} thẻ đã cấp`}
                            />
                          </div>
                          <span>{row.label}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="insights-legend">
                    <span>
                      <i className="received" />
                      Hồ sơ mới
                    </span>
                    <span>
                      <i className="issued" />
                      Thẻ đã cấp
                    </span>
                  </div>
                  {receivedTotal === 0 && issuedTotal === 0 && (
                    <p className="insights-empty-inline">
                      Chưa có hồ sơ hoặc thẻ phát sinh trong khoảng thời gian
                      này
                    </p>
                  )}
                  <CmsActionPanel
                    title="Hồ sơ và thẻ theo tháng"
                    triggerLabel="Xem bảng số liệu"
                  >
                    <div className="insights-data">
                      <table>
                        <caption>Hồ sơ và thẻ theo tháng</caption>
                        <thead>
                          <tr>
                            <th>Tháng</th>
                            <th>Hồ sơ mới</th>
                            <th>Thẻ đã cấp</th>
                          </tr>
                        </thead>
                        <tbody>
                          {buckets.map((row) => (
                            <tr key={row.key}>
                              <th>
                                {row.label}/{row.year}
                              </th>
                              <td>{row.received}</td>
                              <td>{row.issued}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </CmsActionPanel>
                </>
              ) : (
                <div className="insights-empty">
                  Chưa tải được dữ liệu hồ sơ
                </div>
              )}
            </section>
            <section className="insights-panel insights-distribution">
              <header>
                <div>
                  <h2>Trạng thái hồ sơ</h2>
                  <p>Toàn bộ hồ sơ trong hệ thống</p>
                </div>
                <CmsIcon name="members" />
              </header>
              <div
                className="insights-donut"
                role="img"
                aria-label={
                  chartReady
                    ? `${active} thẻ hiệu lực, ${pending} chờ duyệt, ${revoked} đã thu hồi`
                    : "Chưa có dữ liệu"
                }
                style={{
                  background: total
                    ? `conic-gradient(#087460 0 ${(active / total) * 100}%, #d88a12 ${(active / total) * 100}% ${((active + pending) / total) * 100}%, #c33754 ${((active + pending) / total) * 100}% 100%)`
                    : "#eeebe6",
                }}
              >
                <div>
                  <strong>
                    {chartReady && total ? `${activePercent}%` : "—"}
                  </strong>
                  <span>Thẻ hiệu lực</span>
                </div>
              </div>
              <div className="insights-distribution-legend">
                {[
                  {
                    name: "Thẻ hiệu lực",
                    value: data.totals.active,
                    color: "#087460",
                  },
                  {
                    name: "Chờ duyệt",
                    value: data.totals.pending,
                    color: "#d88a12",
                  },
                  {
                    name: "Đã thu hồi",
                    value: data.totals.revoked,
                    color: "#c33754",
                  },
                ].map((row) => (
                  <div key={row.name}>
                    <span>
                      <i style={{ background: row.color }} />
                      {row.name}
                    </span>
                    <strong>{display(row.value)}</strong>
                  </div>
                ))}
              </div>
              <Link className="insights-panel-link" href="/admin/applications">
                Quản lý hồ sơ
                <CmsIcon name="arrow" />
              </Link>
            </section>
          </div>
        </>
      )}
      <div className="insights-bottom">
        <section className="insights-panel insights-content">
          <header>
            <div>
              <h2>Nội dung website</h2>
              <p>Phân bổ theo trạng thái xuất bản</p>
            </div>
            <CmsIcon name="website" />
          </header>
          {data.content.length ? (
            <>
              <div className="insights-content-rows">
                {data.content.map((row) => {
                  const sum = row.published + row.draft + row.other;
                  return (
                    <Link
                      href={row.href}
                      className="insights-content-row"
                      key={row.label}
                    >
                      <div>
                        <span>{row.label}</span>
                        <strong>
                          {number.format(sum)} <small>mục</small>
                        </strong>
                      </div>
                      <div
                        className="insights-stack"
                        role="img"
                        aria-label={`${row.published} công bố, ${row.draft} bản nháp, ${row.other} chờ duyệt hoặc đã gỡ`}
                      >
                        {sum > 0 && (
                          <>
                            <i
                              className="published"
                              style={{
                                width: `${(row.published / sum) * 100}%`,
                              }}
                            />
                            <i
                              className="draft"
                              style={{ width: `${(row.draft / sum) * 100}%` }}
                            />
                            <i
                              className="other"
                              style={{ width: `${(row.other / sum) * 100}%` }}
                            />
                          </>
                        )}
                      </div>
                      <small>
                        {row.published} công bố · {row.draft} nháp · {row.other}{" "}
                        khác
                      </small>
                    </Link>
                  );
                })}
              </div>
              <div className="insights-legend">
                <span>
                  <i className="published" />
                  Công bố
                </span>
                <span>
                  <i className="draft" />
                  Bản nháp
                </span>
                <span>
                  <i className="other" />
                  Chờ duyệt / Đã gỡ
                </span>
              </div>
            </>
          ) : (
            <div className="insights-empty">Chưa tải được dữ liệu nội dung</div>
          )}
        </section>
        {!reviewer && (
          <section className="insights-panel insights-events">
            <header>
              <div>
                <h2>Đăng ký sự kiện</h2>
                <p>Các sự kiện sắp diễn ra</p>
              </div>
              <Link href="/admin/events">
                Tất cả
                <CmsIcon name="arrow" />
              </Link>
            </header>
            {data.events.length ? (
              <div className="insights-event-rows">
                {data.events.map((event) => (
                  <Link
                    key={event.slug}
                    href={`/admin/events/${event.slug}/registrations`}
                    className="insights-event"
                  >
                    <div className="insights-event-date">
                      <strong>
                        {new Date(event.date).toLocaleDateString("vi-VN", {
                          day: "2-digit",
                          timeZone: "Asia/Ho_Chi_Minh",
                        })}
                      </strong>
                      <span>
                        Thg{" "}
                        {new Date(event.date).toLocaleDateString("vi-VN", {
                          month: "numeric",
                          timeZone: "Asia/Ho_Chi_Minh",
                        })}
                      </span>
                    </div>
                    <div>
                      <strong>{event.title}</strong>
                      <div className="insights-event-meter">
                        <i
                          style={{
                            width: `${event.capacity > 0 ? Math.min(100, (event.registered / event.capacity) * 100) : 0}%`,
                          }}
                        />
                      </div>
                      <small>
                        {number.format(event.registered)} /{" "}
                        {number.format(event.capacity)} chỗ đã đăng ký
                      </small>
                    </div>
                    <CmsIcon name="arrow" />
                  </Link>
                ))}
              </div>
            ) : (
              <div className="insights-empty">
                <CmsIcon name="events" />
                <p>
                  {data.totals.events === null
                    ? "Chưa tải được dữ liệu sự kiện"
                    : "Chưa có sự kiện sắp diễn ra"}
                </p>
                <Link href="/admin/events">Quản lý sự kiện →</Link>
              </div>
            )}
            <div className="insights-event-total">
              <span>Lượt đăng ký · tất cả sự kiện</span>
              <strong>{display(data.totals.registrations)}</strong>
            </div>
          </section>
        )}
      </div>
      {!reviewer && (
        <aside className="insights-task">
          <div className="insights-task-icon">
            <CmsIcon name="card" />
          </div>
          <div>
            <strong>
              {pending > 0
                ? `${number.format(pending)} hồ sơ đang chờ xét duyệt`
                : total === null
                  ? "Dữ liệu hồ sơ tạm thời chưa sẵn sàng"
                  : "Không có hồ sơ chờ xét duyệt"}
            </strong>
            <p>
              {pending > 0
                ? "Kiểm tra thông tin và xác nhận để cấp thẻ Alumni"
                : "Theo dõi và xử lý hồ sơ tại khu vực Thành viên & Thẻ"}
            </p>
          </div>
          <Link href="/admin/applications">
            Mở danh sách
            <CmsIcon name="arrow" />
          </Link>
        </aside>
      )}
      <footer className="insights-footnote">
        Dữ liệu tổng hợp từ hệ thống Alumni Hub · Biểu đồ hồ sơ theo múi giờ
        Việt Nam
      </footer>
    </div>
  );
}
