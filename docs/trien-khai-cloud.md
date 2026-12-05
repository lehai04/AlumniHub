# Triển khai bản kiểm thử: Vercel + Render + Supabase

FE là Next.js trên Vercel; BE là một tiến trình Node.js trên Render; PostgreSQL và kho tệp riêng tư ở Supabase. Mọi người dùng một link FE, quản trị ở `/admin/login`. Chuẩn bị này chưa tạo dịch vụ, chưa push Git và chưa chuyển dữ liệu local lên cloud.

## 1. Chọn project và mã nguồn

- Tạo project Supabase **riêng cho Alumni**, ưu tiên Singapore. Không chạy SQL dưới đây trong project dùng chung: script cấu hình lại quyền của toàn bộ bảng/hàm trong schema `public`.
- Repository hiện tại: `https://github.com/lehai04/AlumniHub`. Gốc Git là thư mục `alumni-hub`, không phải thư mục cha `Alumni_card_v01`. Rà soát các thay đổi đang có rồi commit/push phiên bản cần triển khai; Render và Vercel chỉ nhận mã đã push.
- Dùng `APP_ENV=staging`: code hiện tại chỉ bật đăng ký hồ sơ và đăng nhập bằng email ngoài production. Chưa đổi sang production trong đợt demo.
- Dùng database trống và tài khoản thử nghiệm. Migration chỉ dựng schema và dữ liệu khởi tạo trong SQL; không sao chép bài viết, tài khoản, ảnh, CV hay video ở máy local.

## 2. Supabase PostgreSQL

Trong **Connect**, lấy URL **Session pooler**, cổng `5432`. Giữ đúng host và project ref được dashboard cấp, đổi `sslmode` thành `verify-full`. URL-encode mật khẩu có ký tự đặc biệt. Session pooler hỗ trợ backend chạy lâu và truy cập IPv4; không dùng transaction pooler cổng 6543 cho bước này.

Sao chép `deploy/cloud-migration.env.example` thành `.env.cloud-migration` ở gốc repo. Điền URL quyền migration (`postgres.PROJECT_REF`) trực tiếp vào file ngoài Git. Nếu cần CA, tải chứng chỉ từ dashboard và thêm `sslrootcert` vào URL; không tắt xác minh TLS.

```powershell
npm.cmd run cloud:migrate
```

Chạy nội dung `deploy/supabase-runtime.sql` trong Supabase SQL Editor. Sau đó đặt mật khẩu ngẫu nhiên riêng cho `alumni_runtime` bằng `ALTER ROLE` như chú thích cuối file. Script bật RLS, chặn các role client và cho role backend quyền dữ liệu; backend vẫn chịu trách nhiệm phân quyền từng người dùng. Role runtime không sở hữu bảng và không được dùng để chạy migration.

Sao chép `deploy/cloud-runtime.env.example` thành `.env.cloud-runtime`, điền Session pooler URL với username `alumni_runtime.PROJECT_REF` và mật khẩu vừa đặt. Kiểm tra **chỉ đọc**:

```powershell
npm.cmd run cloud:verify-db
```

Người dùng đã chọn **dữ liệu demo mới**. Trước khi mời người thử đăng ký, chạy ở gốc repo:

```powershell
npm.cmd run cloud:seed-demo
```

Lệnh này nạp bộ tin tức/sự kiện minh họa sẵn có bằng role runtime, yêu cầu staging/TLS và chưa có tài khoản người dùng. Chạy lại không nhân bản hay ghi đè nội dung đã sửa. Không tạo tài khoản demo mật khẩu chung; người thử tự đăng ký và admin duyệt. Các bộ mẫu cộng đồng/việc làm hiện dành riêng cho local, chưa tự chuyển lên cloud.

Ở các lần cập nhật: sao lưu trước, chạy migration bằng role migration, chạy lại script quyền, kiểm tra runtime rồi mới phát hành BE/FE. Giữ nguyên migration cũ để checksum không thay đổi. Không đưa hai file `.env.cloud-*` lên Git hoặc gửi mật khẩu qua chat.

## 3. Supabase Storage

Tạo bucket **private** tên `alumni-community`. Tại Storage > S3 tạo access key riêng cho server và lấy endpoint/region thực tế. Cấu hình Render:

| Biến | Giá trị |
| --- | --- |
| `MEDIA_S3_BUCKET` | `alumni-community` |
| `MEDIA_S3_REGION` | Region từ dashboard |
| `MEDIA_S3_ENDPOINT` | `https://PROJECT_REF.storage.supabase.co/storage/v1/s3` hoặc endpoint dashboard cấp |
| `MEDIA_S3_PATH_STYLE` | `true` |
| `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` | Cặp S3 access key, chỉ lưu trên BE |

S3 key khác publishable/anon key và có quyền rộng trên Storage. Không đặt nó trên FE. BE kiểm tra quyền trước khi phát URL tải tệp có thời hạn. Giới hạn file/bucket của gói Supabase phải phù hợp với tệp thực tế; video 500 MB trong ứng dụng không có nghĩa gói cloud nào cũng nhận được.

## 4. Render backend

Từ Render tạo **Blueprint**, chọn repo và `render.yaml` ở gốc. File này dùng Dockerfile riêng cho BE, vùng Singapore, `/ready` làm health check và tắt tự động deploy. Bản mẫu dùng plan `free`; dịch vụ có thể ngủ khi không dùng nên lần mở đầu chậm. Khi cần demo ổn định, chọn gói chạy liên tục sau khi xem chi phí.

Điền `DATABASE_URL` của **alumni_runtime**, Storage và `PUBLIC_SITE_URL` dự kiến của FE. Không cấp URL quyền migration cho dịch vụ web. Hai mật khẩu staff được Render sinh riêng; lấy trong dashboard và chuyển cho người thử qua kênh riêng. Tên đăng nhập: `admin` và `reviewer`.

Image BE đã đóng gói CA công khai của Supabase. URL trên Render phải dùng `sslmode=verify-full&sslrootcert=/app/deploy/certificates/supabase-ca.crt`; không dùng đường dẫn `.local/...` của máy Windows. File `.env.render` local được chuẩn bị riêng để import lên Render, chứa mật khẩu và không được commit Git.

Chạy migration và script quyền trước lần deploy đầu. Bản free không cần pre-deploy command: migration chạy từ máy theo bước 2. Sau khi deploy, `https://API.onrender.com/ready` phải trả HTTP 200. Giữ **một instance BE** vì phiên đăng nhập hiện lưu trong bộ nhớ; khởi động lại sẽ yêu cầu đăng nhập lại.

SMTP chưa cấu hình thì email hàng đợi chưa gửi. Bản staging hiện không bật quy trình quên mật khẩu của dev; không coi email/quên mật khẩu là đã nghiệm thu chỉ vì đăng nhập thành công.

## 5. Vercel frontend

Import cùng repo, Framework **Next.js**, Root Directory **`apps/frontend`**, Node.js **24.x**. Cho phép truy cập file bên ngoài Root Directory để dùng npm workspace và lockfile gốc. `apps/frontend/vercel.json` cài bằng `npm ci --prefix ../..`, build FE và lấy `.next`.

Điền các biến trong `deploy/cloud-frontend.env.example` cho môi trường Vercel sẽ dùng. `BACKEND_URL` là HTTPS origin của Render, không thêm `/api`; `API_EXTERNAL_PROXY=true` bật rewrite `/api/*` trực tiếp qua BE. Đây là cấu hình lúc build: thay URL phải deploy lại. SSR dùng cùng `BACKEND_URL`; không đặt database password, S3 key hay staff password trên Vercel.

Rewrite giữ URL trình duyệt cùng origin với FE và chuyển cookie tới BE, tránh đưa file qua Next Route Handler chạy trong Vercel Function. BE tự chặn yêu cầu ghi có `Sec-Fetch-Site: cross-site`. Kiểm tra giới hạn request/thời gian của proxy và Storage bằng file thực tế; chưa bảo đảm video 500 MB hoặc upload chậm hoạt động trên mọi gói. Nếu cần upload lớn hơn giới hạn proxy, cần bước tải trực tiếp bằng signed upload riêng.

Sau khi có URL Vercel thật, cập nhật `PUBLIC_SITE_URL` ở cả FE và BE, deploy lại. Giữ `PUBLIC_INDEXING_ENABLED=false` cho bản demo. Đảm bảo URL dùng để chia sẻ không bị Deployment Protection chặn người thử.

## 6. Nghiệm thu trước khi chia sẻ

Kiểm tra local trước phát hành (Docker Desktop phải chạy):

```powershell
docker build -f deploy/Dockerfile.backend -t alumni-api:cloud-check .
npm.cmd run cloud:check-local
```

Lệnh dùng PostgreSQL tạm không mở cổng, không đọc `.env`, kiểm tra migration/quyền rồi xóa container thử.

1. `/ready` trên FE và BE trả 200; trang chủ, tin tức và sự kiện có dữ liệu mong muốn.
2. Đăng nhập admin, tạo/công bố tin; mở cửa sổ riêng để xem kết quả.
3. Người thử đăng ký email mới, admin duyệt/cấp thẻ, người đó đăng nhập và đăng ký sự kiện.
4. Tải ảnh, CV gần 5 MB và tệp cộng đồng trên 4.5 MB; kiểm tra tải xuống, quyền riêng tư và Range/video nếu dùng.
5. Đăng xuất, kiểm tra API quản trị trả 401; tài khoản khác không xem được CV riêng.
6. Kiểm tra cookie `Secure`, `HttpOnly`, `SameSite`, không cache phiên/API và đăng nhập lại sau restart BE.

Quay lui bằng phiên bản BE/FE trước đã kiểm tra. Không tự động đảo migration hoặc xóa database. Trước khi dùng dữ liệu thật cần hoàn tất backup/khôi phục và các chức năng production còn đang tắt.

## Kết quả chuẩn bị ngày 05/12/2026

- Lint đạt, còn cảnh báo có sẵn; typecheck đạt và 50/50 test backend đạt.
- Build FE/BE đạt, manifest Next.js chứa external rewrite đúng; YAML Render đọc được.
- Image `alumni-api:cloud-check` build thành công trên Linux.
- PostgreSQL 17 tạm: 29 migration và script RLS/quyền chạy hai lần thành công; role runtime đọc/ghi được dữ liệu, không sửa bảng lịch sử migration; role client không đọc được bảng kiểm tra.
- Bộ seeder dùng chung thêm 16 tin và 12 sự kiện, lần hai thêm 0; không tạo tài khoản. Bài kiểm tra Docker còn thêm hai bản mẫu local cơ bản; lệnh cloud chỉ nạp bộ 16/12 dùng chung.
- Chưa tạo project cloud, push Git, chạy SQL trên Supabase hoặc kiểm tra upload/cookie trên URL Vercel thật. Cần nghiệm thu mục 6 sau khi có dịch vụ.

## Nguồn cấu hình

- [Supabase: kết nối PostgreSQL](https://supabase.com/docs/guides/database/connecting-to-postgres)
- [Supabase: S3 authentication](https://supabase.com/docs/guides/storage/s3/authentication)
- [Render Blueprint](https://render.com/docs/blueprint-spec)
- [Vercel monorepo](https://vercel.com/docs/monorepos), [external rewrites](https://vercel.com/docs/routing/rewrites)
