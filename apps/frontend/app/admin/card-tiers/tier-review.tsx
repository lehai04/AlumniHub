"use client";

import { useState } from "react";
import type { RoleRequest } from "../../../lib/cong-dong";
import { Submission } from "../../components/gui-bieu-mau";

import { tierActions } from "./hanh-dong-hang-the";

export function TierReview({ request }: { request: RoleRequest }) {
  const [selected, setSelected] = useState("");
  if (request.ended_at || request.status === "rejected") return null;
  const actions =
    request.status === "approved"
      ? ["renew", "end"]
      : request.confirmed_at
        ? ["approve", "reject"]
        : ["confirm", "reject"];
  const active = actions.includes(selected) ? selected : actions[0];
  return (
    <div className="tier-review-actions">
      <fieldset className="cms-choice-bar">
        <legend className="cms-sr-only">Hành động xét duyệt</legend>
        {actions.map((action) => (
          <button
            key={action}
            type="button"
            aria-pressed={active === action}
            onClick={() => setSelected(action)}
          >
            {tierActions[action]}
          </button>
        ))}
      </fieldset>
      {actions.map((action) => (
        <section
          key={action}
          className="cms-review-panel"
          hidden={active !== action}
        >
          <Submission
            path={`/api/admin/community/roles/${request.id}`}
            method="PATCH"
            success="Đã lưu quyết định và lịch sử hạng thẻ."
          >
            <input type="hidden" name="action" value={action} />
            <input type="hidden" name="revision" value={request.revision} />
            {action === "confirm" && (
              <label>
                Đơn vị Alumni xác nhận
                <input name="unit" required maxLength={160} />
              </label>
            )}
            {request.role === "ambassador" &&
              (action === "approve" || action === "renew") && (
                <label>
                  Căn cứ chấp thuận của Trường
                  <input
                    name="universityReference"
                    required
                    maxLength={500}
                    placeholder="Số quyết định, biên bản hoặc văn bản chấp thuận"
                  />
                </label>
              )}
            <label>
              {action === "renew"
                ? "Kết quả rà soát và đóng góp đã đối chiếu"
                : "Lý do / căn cứ xử lý"}
              <textarea name="note" required maxLength={1500} />
            </label>
            {action === "end" && (
              <p>
                Thẻ sẽ hiển thị hạng cao nhất còn hiệu lực. Mã Alumni được giữ
                nguyên.
              </p>
            )}
            <button type="submit" className="button button-primary">
              {tierActions[action]}
            </button>
          </Submission>
        </section>
      ))}
    </div>
  );
}
