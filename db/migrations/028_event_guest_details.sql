-- Giữ nguyên số lượng của lượt đăng ký cũ; các lượt mới phải có đủ thông tin khách.
ALTER TABLE public.event_registrations
  ADD COLUMN guest_details jsonb,
  ADD CONSTRAINT event_registration_guest_details_check CHECK (
    guest_details IS NULL OR (
      jsonb_typeof(guest_details) = 'array' AND
      guests BETWEEN 0 AND 5 AND jsonb_array_length(guest_details) = guests
    )
  );

UPDATE public.events SET guest_limit = LEAST(guest_limit, 5) WHERE guest_limit > 5;
ALTER TABLE public.events
  ADD CONSTRAINT events_guest_limit_max_check CHECK (guest_limit <= 5);
