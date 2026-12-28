-- Admin Akademik (FR-ADM): bentrok jadwal ruang/dosen ditolak di DB, ganti periode aktif atomik.

create or replace function public.check_class_clash()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v record;
begin
  select cc.class_name, c.code, cc.room, cc.lecturer_id, cc.start_time, cc.end_time into v
  from public.course_classes cc
  join public.courses c on c.id = cc.course_id
  where cc.period_id = new.period_id
    and cc.day = new.day
    and cc.id <> new.id
    and cc.start_time < new.end_time and cc.end_time > new.start_time
    and (lower(trim(cc.room)) = lower(trim(new.room)) or cc.lecturer_id = new.lecturer_id)
  order by (lower(trim(cc.room)) = lower(trim(new.room))) desc
  limit 1;
  if found then
    if lower(trim(v.room)) = lower(trim(new.room)) then
      raise exception 'Bentrok ruang: % sudah dipakai % kelas % (%–%)',
        new.room, v.code, v.class_name, to_char(v.start_time, 'HH24:MI'), to_char(v.end_time, 'HH24:MI')
        using errcode = 'P0001';
    else
      raise exception 'Bentrok dosen: pengampu sudah mengajar % kelas % (%–%)',
        v.code, v.class_name, to_char(v.start_time, 'HH24:MI'), to_char(v.end_time, 'HH24:MI')
        using errcode = 'P0001';
    end if;
  end if;
  return new;
end $$;
create trigger trg_check_class_clash before insert or update of period_id, day, start_time, end_time, room, lecturer_id
  on public.course_classes for each row execute function public.check_class_clash();

-- Pengampu harus berperan dosen
create or replace function public.check_class_lecturer_role()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select role from public.profiles where id = new.lecturer_id) is distinct from 'dosen' then
    raise exception 'Pengampu harus akun dosen' using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger trg_check_class_lecturer before insert or update of lecturer_id
  on public.course_classes for each row execute function public.check_class_lecturer_role();

-- Ganti periode aktif (unique index one_active_period) dalam satu transaksi
create or replace function public.set_active_period(p_period_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Akses ditolak' using errcode = '42501'; end if;
  if not exists (select 1 from public.academic_periods where id = p_period_id) then
    raise exception 'Periode tidak ditemukan' using errcode = 'P0002';
  end if;
  update public.academic_periods set is_active = false where is_active and id <> p_period_id;
  update public.academic_periods set is_active = true where id = p_period_id;
  insert into public.audit_logs (actor_id, action, entity, entity_id, payload)
  values ((select auth.uid()), 'period.activate', 'academic_periods', p_period_id, '{}'::jsonb);
end $$;

revoke execute on function public.check_class_clash(), public.check_class_lecturer_role(), public.set_active_period(uuid)
  from public, anon;
revoke execute on function public.check_class_clash(), public.check_class_lecturer_role() from authenticated;
grant execute on function public.set_active_period(uuid) to authenticated;
