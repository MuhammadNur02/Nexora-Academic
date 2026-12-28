-- Fase 5 (fitur dosen): kontrol sesi absensi, rekap manual, finalisasi nilai.

-- ---------------------------------------------------------------------
-- A. Persentase kehadiran satu mahasiswa di satu kelas (dipakai trigger rekap manual)
--    Rumus sama dengan _close_attendance_session: (hadir+izin+sakit) / sesi yang sudah ditutup.
-- ---------------------------------------------------------------------
create or replace function public.recompute_attendance_score(p_class_id uuid, p_student_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.grades g set attendance_score = sub.pct
  from (
    select e.id as enrollment_id,
           round(100.0 * count(ar.id) filter (where ar.status in ('hadir', 'izin', 'sakit'))
                 / nullif(count(ss.id), 0), 2) as pct
    from public.enrollments e
    join public.attendance_sessions ss on ss.class_id = e.class_id and ss.closed_at is not null
    left join public.attendance_records ar on ar.session_id = ss.id and ar.student_id = e.student_id
    where e.class_id = p_class_id and e.student_id = p_student_id
    group by e.id
  ) sub
  where g.enrollment_id = sub.enrollment_id and not g.is_finalized;
end $$;

-- Perubahan status manual oleh dosen (FR-KAB-05): audit + hitung ulang nilai kehadiran
create or replace function public.trg_attendance_record_manual()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_class uuid; v_closed boolean;
begin
  if new.method <> 'manual' then return null; end if;
  select class_id, closed_at is not null into v_class, v_closed
  from public.attendance_sessions where id = new.session_id;
  insert into public.audit_logs (actor_id, action, entity, entity_id, payload)
  values ((select auth.uid()), 'attendance.manual', 'attendance_records', new.id,
          jsonb_build_object('student_id', new.student_id, 'session_id', new.session_id,
                             'from', case when tg_op = 'UPDATE' then old.status::text end,
                             'to', new.status::text, 'note', new.note));
  if v_closed then perform public.recompute_attendance_score(v_class, new.student_id); end if;
  return null;
end $$;
create trigger trg_attendance_manual after insert or update on public.attendance_records
  for each row execute function public.trg_attendance_record_manual();

-- ---------------------------------------------------------------------
-- B. Perpanjang sesi & regenerasi token (FR-KAB-03)
-- ---------------------------------------------------------------------
create or replace function public.extend_attendance_session(p_session_id uuid, p_minutes int default 5)
returns public.attendance_sessions language plpgsql security definer set search_path = '' as $$
declare s public.attendance_sessions;
begin
  select * into s from public.attendance_sessions where id = p_session_id for update;
  if not found or not public.is_class_lecturer(s.class_id) then
    raise exception 'Akses ditolak' using errcode = '42501';
  end if;
  if p_minutes not between 1 and 30 then raise exception 'Durasi tidak valid' using errcode = '22023'; end if;
  if s.closed_at is not null then raise exception 'Sesi sudah ditutup' using errcode = 'P0001'; end if;
  if greatest(s.expires_at, now()) + make_interval(mins => p_minutes) > s.opened_at + interval '3 hours' then
    raise exception 'Sesi tidak dapat diperpanjang lebih dari 3 jam' using errcode = 'P0001';
  end if;
  update public.attendance_sessions
     set expires_at = greatest(expires_at, now()) + make_interval(mins => p_minutes)
   where id = p_session_id returning * into s;
  return s;
end $$;

create or replace function public.regenerate_attendance_token(p_session_id uuid)
returns public.attendance_sessions language plpgsql security definer set search_path = '' as $$
declare s public.attendance_sessions;
begin
  select * into s from public.attendance_sessions where id = p_session_id for update;
  if not found or not public.is_class_lecturer(s.class_id) then
    raise exception 'Akses ditolak' using errcode = '42501';
  end if;
  if s.closed_at is not null or s.expires_at < now() then
    raise exception 'Sesi sudah berakhir' using errcode = 'P0001';
  end if;
  update public.attendance_sessions set token = public.generate_attendance_token()
   where id = p_session_id returning * into s;
  return s;
end $$;

-- ---------------------------------------------------------------------
-- C. Nilai: enrollment_id tidak boleh dipindah; finalisasi → notifikasi + audit (FR-NIL-05, FR-NTF-02)
-- ---------------------------------------------------------------------
create or replace function public.protect_grade_enrollment()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.enrollment_id is distinct from old.enrollment_id then
    raise exception 'Data nilai tidak dapat dipindahkan' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger trg_protect_grade_enrollment before update on public.grades
  for each row execute function public.protect_grade_enrollment();

create or replace function public.notify_grade_finalized()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.is_finalized and not old.is_finalized then
    insert into public.notifications (user_id, type, title, body, link)
    select e.student_id, 'grade_finalized', 'Nilai ' || c.name || ' sudah final',
           'Nilai akhir ' || coalesce(new.letter, '-') || ' (' || coalesce(new.total_score::text, '-') || ')',
           '/mahasiswa/khs'
    from public.enrollments e
    join public.course_classes cc on cc.id = e.class_id
    join public.courses c on c.id = cc.course_id
    where e.id = new.enrollment_id;
    insert into public.audit_logs (actor_id, action, entity, entity_id, payload)
    values ((select auth.uid()), 'grade.finalize', 'grades', new.id,
            jsonb_build_object('total', new.total_score, 'letter', new.letter));
  end if;
  return null;
end $$;
create trigger trg_notify_grade_finalized after update of is_finalized on public.grades
  for each row execute function public.notify_grade_finalized();

-- ---------------------------------------------------------------------
-- D. Hak eksekusi
-- ---------------------------------------------------------------------
revoke execute on function public.recompute_attendance_score(uuid, uuid), public.trg_attendance_record_manual(),
  public.extend_attendance_session(uuid, int), public.regenerate_attendance_token(uuid),
  public.protect_grade_enrollment(), public.notify_grade_finalized() from public, anon;
grant execute on function public.extend_attendance_session(uuid, int), public.regenerate_attendance_token(uuid)
  to authenticated;
grant execute on function public.recompute_attendance_score(uuid, uuid) to service_role;
