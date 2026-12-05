# CA công khai của Supabase

`supabase-ca.crt` là chứng chỉ CA công khai, không chứa private key hay mật khẩu.

- Nguồn HTTPS: https://supabase-downloads.s3-ap-southeast-1.amazonaws.com/prod/ssl/prod-ca-2021.crt
- Subject: Supabase Root 2021 CA, Supabase Inc.
- Tải và kiểm tra ngày 05/12/2026; hết hạn ngày 26/04/2031.

Image BE đặt file tại `/app/deploy/certificates/supabase-ca.crt`. Trên Render, thêm `sslrootcert=/app/deploy/certificates/supabase-ca.crt` vào query của DATABASE_URL và giữ `sslmode=verify-full`.

Chỉ thay CA bằng chứng chỉ từ nguồn chính thức của Supabase; không lấy chứng chỉ do kết nối chưa xác minh trả về để tự tin cậy.
