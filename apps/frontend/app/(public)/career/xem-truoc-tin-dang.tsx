/**
 * VAI TRÒ: Xem trước tin tuyển dụng trước khi gửi.
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */

import { type JobPosting, jobSalary } from "../../../lib/dang-tin-tuyen-dung";
import { workModes } from "../../../lib/viec-lam";
import { CareerIcon, CompanyMark } from "./bieu-tuong-viec-lam";

export function JobPostingPreview({ data }: { data: JobPosting }) {
  const d = data.details;
  return (
    <article className="posting-preview">
      <header>
        <CompanyMark company={data.company || "Doanh nghiệp"} />
        <div>
          <h2>{data.title || "Tên vị trí tuyển dụng"}</h2>
          <p>{data.company}</p>
        </div>
      </header>
      <div className="posting-facts">
        <span>
          <CareerIcon name="money" />
          {jobSalary(d)}
        </span>
        <span>
          <CareerIcon name="pin" />
          {data.location}
        </span>
        <span>
          <CareerIcon name="briefcase" />
          {d.experience}
        </span>
        <span>
          <CareerIcon name="calendar" />
          Hạn nộp: {d.deadline || "Chưa chọn"}
        </span>
      </div>
      <dl className="posting-attributes">
        <div>
          <dt>Ngành nghề</dt>
          <dd>{d.category}</dd>
        </div>
        <div>
          <dt>Cấp bậc</dt>
          <dd>{d.level}</dd>
        </div>
        <div>
          <dt>Số lượng</dt>
          <dd>{d.vacancies} người</dd>
        </div>
        <div>
          <dt>Loại công việc</dt>
          <dd>
            {d.employment === "intern"
              ? "Thực tập"
              : d.employment === "part-time"
                ? "Bán thời gian"
                : "Toàn thời gian"}
          </dd>
        </div>
        <div>
          <dt>Hình thức</dt>
          <dd>{workModes[data.mode]}</dd>
        </div>
      </dl>
      {[
        ["Mô tả công việc", data.description],
        ["Yêu cầu ứng viên", d.requirements],
        ["Quyền lợi", d.benefits],
        ["Giới thiệu doanh nghiệp", d.companyIntro],
      ].map(
        ([title, body]) =>
          body && (
            <section key={title}>
              <h3>{title}</h3>
              <p>{body}</p>
            </section>
          ),
      )}
      <section>
        <h3>Liên hệ tuyển dụng</h3>
        <p>{d.contactName}</p>
        {d.contactEmail && (
          <a href={`mailto:${d.contactEmail}`}>{d.contactEmail}</a>
        )}
        {d.contactPhone && <p>{d.contactPhone}</p>}
        {d.website && (
          <p>
            <a href={d.website} target="_blank" rel="noreferrer">
              Website doanh nghiệp ↗
            </a>
          </p>
        )}
      </section>
    </article>
  );
}
