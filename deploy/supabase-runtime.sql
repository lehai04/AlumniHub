-- Chỉ chạy trên project Alumni riêng, SAU migration. Chạy lại sau mỗi migration.
-- Không sửa migration cũ. BE kiểm tra quyền người dùng, role này chỉ cho BE sử dụng.
BEGIN;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'alumni_runtime') THEN
    CREATE ROLE alumni_runtime LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOBYPASSRLS;
  END IF;
END $$;
GRANT USAGE ON SCHEMA public TO alumni_runtime;
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon, authenticated;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon, authenticated;
REVOKE EXECUTE ON ALL FUNCTIONS IN SCHEMA public FROM PUBLIC, anon, authenticated;
DO $$
DECLARE item record;
BEGIN
  FOR item IN SELECT tablename FROM pg_tables WHERE schemaname = 'public'
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', item.tablename);
    IF item.tablename = 'schema_migrations' THEN
      EXECUTE format('GRANT SELECT ON public.%I TO alumni_runtime', item.tablename);
      EXECUTE format('DROP POLICY IF EXISTS alumni_backend ON public.%I', item.tablename);
      EXECUTE format('CREATE POLICY alumni_backend ON public.%I FOR SELECT TO alumni_runtime USING (true)', item.tablename);
    ELSE
      EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO alumni_runtime', item.tablename);
      EXECUTE format('DROP POLICY IF EXISTS alumni_backend ON public.%I', item.tablename);
      EXECUTE format('CREATE POLICY alumni_backend ON public.%I TO alumni_runtime USING (true) WITH CHECK (true)', item.tablename);
    END IF;
  END LOOP;
END $$;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO alumni_runtime;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO alumni_runtime;
COMMIT;
-- Đặt mật khẩu riêng qua SQL Editor, không lưu câu lệnh có mật khẩu vào Git:
-- ALTER ROLE alumni_runtime PASSWORD 'MAT_KHAU_NGAU_NHIEN_RIENG';
