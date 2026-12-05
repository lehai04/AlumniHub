-- Chỉ làm sạch nội dung của bộ sự kiện mẫu, giữ nguyên slug và đăng ký.
UPDATE public.events
SET title = regexp_replace(title, '^(\[Demo\][[:space:]]*|Demo[[:space:]]+)', '', 'i'),
    location = regexp_replace(location, '[[:space:]]*(· Demo|\(dữ liệu mẫu\))[[:space:]]*$', '', 'i'),
    description = btrim(
      replace(replace(replace(description,
        'Dữ liệu demo local, không phải thông báo chính thức của Nhà trường.', ''),
        ' Dùng tài khoản thử nghiệm để xem hộp thoại đăng ký.', ''),
        E'LƯU Ý\nThời gian và địa điểm là dữ liệu minh họa. Đây là sự kiện demo để kiểm tra bố cục, lịch sự kiện, tìm kiếm và các trạng thái đăng ký.', ''),
      E' \r\n\t'
    )
WHERE slug LIKE 'demo-event-%' OR slug = 'demo-alumni-meetup';

-- Đồng bộ văn bản thay thế của ảnh ở cả bản nháp và bản xuất bản.
UPDATE public.events
SET draft = jsonb_set(draft, '{content,imageAlt}',
      to_jsonb(regexp_replace(draft #>> '{content,imageAlt}', '^Ảnh minh họa:[[:space:]]*', ''))),
    revision = revision + 1
WHERE (slug LIKE 'demo-event-%' OR slug = 'demo-alumni-meetup')
  AND draft #>> '{content,imageAlt}' LIKE 'Ảnh minh họa:%';

UPDATE public.events
SET published = jsonb_set(published, '{content,imageAlt}',
      to_jsonb(regexp_replace(published #>> '{content,imageAlt}', '^Ảnh minh họa:[[:space:]]*', ''))),
    revision = revision + 1
WHERE (slug LIKE 'demo-event-%' OR slug = 'demo-alumni-meetup')
  AND published #>> '{content,imageAlt}' LIKE 'Ảnh minh họa:%';
