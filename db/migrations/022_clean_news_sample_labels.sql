-- Làm sạch văn bản của bộ tin mẫu, giữ nguyên liên kết và ảnh đã có.
CREATE FUNCTION pg_temp.clean_news_sample(value text) RETURNS text
LANGUAGE sql IMMUTABLE AS $$
  SELECT btrim(replace(replace(replace(replace(replace(replace(replace(replace(replace(
    regexp_replace(value, '^(\[Demo\]|\[Tin mẫu local\])[[:space:]]*', '', 'i'),
    'Dữ liệu demo local, không phải thông báo chính thức của Nhà trường.', ''),
    E'Thông tin dành cho bạn\nBài viết có nội dung dài, ảnh minh họa và liên kết để xem đầy đủ bố cục trang chi tiết, tin gần đây và điều hướng trở về danh sách. Nội dung mẫu có thể chỉnh sửa hoặc gỡ trong Quản trị tin tức.', ''),
    'Bài minh họa dùng để kiểm thử cách đọc, chỉnh sửa và gỡ tin.', 'Cập nhật tin tức và hoạt động của cộng đồng cựu sinh viên Văn Lang.'),
    'Đây là dữ liệu giả lập cho môi trường phát triển. Admin có thể sửa hoặc gỡ bài này để kiểm tra thay đổi trên trang Tin tức.', 'Theo dõi những câu chuyện nghề nghiệp, hoạt động kết nối và thông tin mới dành cho cộng đồng cựu sinh viên Văn Lang.'),
    'Những câu chuyện minh họa về', 'Những câu chuyện về'),
    'Chương trình minh họa kết nối', 'Chương trình kết nối'),
    'Góc nhìn minh họa về', 'Góc nhìn về'),
    'Buổi chia sẻ minh họa về', 'Buổi chia sẻ về'),
    'trong bộ dữ liệu demo.', 'của cộng đồng Alumni.'), E' \r\n\t');
$$;

UPDATE public.news_articles
SET title = pg_temp.clean_news_sample(title),
    summary = pg_temp.clean_news_sample(summary),
    body = pg_temp.clean_news_sample(body)
WHERE slug LIKE 'demo-news-%' OR slug = 'tin-mau-alumni';

-- Không để nội dung nháp hoặc nội dung xuất bản đưa ghi chú cũ trở lại.
DO $$
DECLARE column_name text;
        field_name text;
BEGIN
  FOREACH column_name IN ARRAY ARRAY['draft', 'published'] LOOP
    FOREACH field_name IN ARRAY ARRAY['body', 'bodyText', 'bodyHtml', 'imageAlt'] LOOP
      EXECUTE format(
        'UPDATE public.news_articles SET %1$I = jsonb_set(%1$I, $1, to_jsonb(regexp_replace(pg_temp.clean_news_sample(%1$I #>> $1), ''^Ảnh minh họa:[[:space:]]*'', ''''))), revision = revision + 1
         WHERE (slug LIKE ''demo-news-%%'' OR slug = ''tin-mau-alumni'') AND jsonb_typeof(%1$I #> $1) = ''string''', column_name
      ) USING ARRAY['content', field_name];
    END LOOP;
    EXECUTE format(
      'UPDATE public.news_articles SET %1$I = %1$I #- ''{content,linkLabel}'' #- ''{content,linkUrl}''
       WHERE (slug LIKE ''demo-news-%%'' OR slug = ''tin-mau-alumni'') AND %1$I #>> ''{content,linkLabel}'' = ''Website Văn Lang''', column_name
    );
  END LOOP;
END;
$$;
