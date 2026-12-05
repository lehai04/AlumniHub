-- Giữ nguyên năm trường nội dung và tin cũ; chỉ bổ sung dữ liệu cho trình đăng tin mới.
ALTER TABLE public.career_jobs ADD COLUMN details jsonb NOT NULL DEFAULT '{}'::jsonb
  CHECK (jsonb_typeof(details)='object');
