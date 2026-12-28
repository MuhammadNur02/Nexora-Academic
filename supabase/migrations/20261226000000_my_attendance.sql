-- Rekap kehadiran mahasiswa (FR-ABS-01). Mahasiswa tidak punya akses SELECT ke attendance_sessions
-- (kolom token rahasia), jadi data pertemuan disajikan lewat fungsi ini — tanpa token.
create or replace function public.my_attendance(p_period_id uuid)
returns table (class_id uuid, meeting_number smallint, opened_at timestamptz, is_closed boolean,
               status public.attendance_status, checked_in_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select s.class_id, s.meeting_number, s.opened_at, s.closed_at is not null, ar.status, ar.checked_in_at
  from public.enrollments e
  join public.course_classes cc on cc.id = e.class_id and cc.period_id = p_period_id
  join public.attendance_sessions s on s.class_id = e.class_id
  left join public.attendance_records ar on ar.session_id = s.id and ar.student_id = e.student_id
  where e.student_id = (select auth.uid()) and e.status in ('active', 'completed')
  order by s.class_id, s.meeting_number
$$;
revoke execute on function public.my_attendance(uuid) from public, anon;
grant execute on function public.my_attendance(uuid) to authenticated;
