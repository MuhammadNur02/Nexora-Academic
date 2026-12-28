-- Nama anggota kelas untuk forum: mahasiswa tidak bisa membaca profil mahasiswa lain lewat RLS,
-- jadi fungsi ini hanya membuka id, nama, peran, dan avatar anggota kelas yang sama.
create or replace function public.class_member_names(p_class_id uuid)
returns table (id uuid, full_name text, role public.user_role, avatar_url text)
language sql stable security definer set search_path = '' as $$
  select p.id, p.full_name, p.role, p.avatar_url
  from public.profiles p
  where (public.is_enrolled(p_class_id) or public.is_class_lecturer(p_class_id) or public.is_admin())
    and (p.id in (select e.student_id from public.enrollments e
                  where e.class_id = p_class_id and e.status <> 'dropped')
         or p.id = (select cc.lecturer_id from public.course_classes cc where cc.id = p_class_id))
$$;

revoke execute on function public.class_member_names(uuid) from public, anon;
grant execute on function public.class_member_names(uuid) to authenticated;
