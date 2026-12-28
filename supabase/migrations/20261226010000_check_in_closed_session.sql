-- Sesi yang sudah ditutup (oleh dosen atau pg_cron tiap menit) kini dijawab "Sesi sudah berakhir",
-- bukan "Kode tidak valid". Sebelumnya lookup memfilter `closed_at is null`, sehingga satu menit
-- setelah kedaluwarsa pesan untuk mahasiswa berubah menjadi menyesatkan.
create or replace function public.check_in_attendance(p_token text, p_method public.attendance_method default 'token')
returns jsonb language plpgsql security definer set search_path = '' as $$
declare s public.attendance_sessions; v_rec_id uuid; v_uid uuid := (select auth.uid()); v_fail text;
begin
  if public.get_my_role() is distinct from 'mahasiswa' or p_method not in ('token', 'qr') then
    return jsonb_build_object('ok', false, 'code', 'FORBIDDEN', 'message', 'Akses ditolak');
  end if;
  if (select count(*) from public.attendance_attempts
      where user_id = v_uid and not success and created_at > now() - interval '5 minutes') >= 5 then
    return jsonb_build_object('ok', false, 'code', 'RATE_LIMITED',
                              'message', 'Terlalu banyak percobaan. Coba lagi dalam 5 menit.');
  end if;
  select * into s from public.attendance_sessions
  where token = upper(trim(coalesce(p_token, '')))
  order by opened_at desc limit 1; -- sesi terbaru bila token pernah terpakai ulang
  if not found then v_fail := 'INVALID';
  elsif s.closed_at is not null or now() > s.expires_at then v_fail := 'EXPIRED';
  elsif not public.is_enrolled(s.class_id) then v_fail := 'NOT_ENROLLED';
  end if;
  if v_fail is null then
    insert into public.attendance_records (session_id, student_id, status, method, checked_in_at)
    values (s.id, v_uid, 'hadir', p_method, now())
    on conflict (session_id, student_id) do nothing
    returning id into v_rec_id;
    if v_rec_id is null then v_fail := 'ALREADY'; end if;
  end if;
  insert into public.attendance_attempts (user_id, success) values (v_uid, v_fail is null);
  return case v_fail
    when 'INVALID'      then jsonb_build_object('ok', false, 'code', v_fail, 'message', 'Kode tidak valid')
    when 'EXPIRED'      then jsonb_build_object('ok', false, 'code', v_fail, 'message', 'Sesi sudah berakhir')
    when 'NOT_ENROLLED' then jsonb_build_object('ok', false, 'code', v_fail, 'message', 'Anda tidak terdaftar di kelas ini')
    when 'ALREADY'      then jsonb_build_object('ok', false, 'code', v_fail, 'message', 'Anda sudah tercatat hadir')
    else jsonb_build_object('ok', true, 'code', 'OK', 'record_id', v_rec_id, 'class_id', s.class_id,
                            'meeting_number', s.meeting_number, 'message', 'Kehadiran tercatat')
  end;
end $$;
