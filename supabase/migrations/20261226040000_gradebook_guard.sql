-- Gradebook dosen (FR-NIL): kolom turunan dilindungi, override tugas diaudit & bisa dikembalikan.

-- Update langsung dari client (current_user = authenticated) oleh dosen:
--  * attendance_score hanya dihitung dari absensi (fungsi security definer = owner, tidak terkena)
--  * assignment_score hanya boleh diubah bila assignment_override = true
create or replace function public.protect_grade_lecturer()
returns trigger language plpgsql set search_path = '' as $$
begin
  if current_user = 'authenticated' and public.get_my_role() = 'dosen' then
    new.attendance_score := old.attendance_score;
    if not new.assignment_override then
      new.assignment_score := old.assignment_score;
    end if;
  end if;
  return new;
end $$;
-- Nama diawali "a" agar berjalan sebelum trg_compute_grade (urutan alfabetis)
create trigger a_trg_protect_grade_lecturer before update on public.grades
  for each row execute function public.protect_grade_lecturer();

create or replace function public.after_grade_override()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_class uuid; v_student uuid;
begin
  if new.assignment_override and (not old.assignment_override or new.assignment_score is distinct from old.assignment_score) then
    insert into public.audit_logs (actor_id, action, entity, entity_id, payload)
    values ((select auth.uid()), 'grade.override', 'grades', new.id,
            jsonb_build_object('old', old.assignment_score, 'new', new.assignment_score));
  elsif old.assignment_override and not new.assignment_override then
    select e.class_id, e.student_id into v_class, v_student from public.enrollments e where e.id = new.enrollment_id;
    perform public.recompute_assignment_score(v_class, v_student);
    insert into public.audit_logs (actor_id, action, entity, entity_id, payload)
    values ((select auth.uid()), 'grade.override_reset', 'grades', new.id, '{}'::jsonb);
  end if;
  return null;
end $$;
create trigger trg_after_grade_override after update of assignment_override, assignment_score on public.grades
  for each row execute function public.after_grade_override();

revoke execute on function public.protect_grade_lecturer(), public.after_grade_override() from public, anon, authenticated;
