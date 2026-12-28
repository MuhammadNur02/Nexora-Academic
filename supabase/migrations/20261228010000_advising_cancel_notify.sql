-- Jadwal perwalian yang dihapus dosen wali → kabari peserta bahwa sesi dibatalkan
-- (sebelumnya mahasiswa hanya punya notifikasi "Jadwal perwalian baru" yang kini usang).
create or replace function public.notify_advising_cancelled()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if old.starts_at > now() then
    insert into public.notifications (user_id, type, title, body, link)
    select p.id, 'advising_session', 'Jadwal perwalian dibatalkan',
           to_char(old.starts_at at time zone 'Asia/Jakarta', 'DD-MM-YYYY HH24.MI') || ' WIB · ' || old.location,
           '/kalender?bulan=' || to_char(old.starts_at at time zone 'Asia/Jakarta', 'YYYY-MM')
    from public.profiles p
    where p.role = 'mahasiswa' and p.advisor_id = old.advisor_id
      and (old.student_id is null or p.id = old.student_id);
  end if;
  return null;
end $$;

create trigger trg_notify_advising_cancelled after delete on public.advising_sessions
  for each row execute function public.notify_advising_cancelled();
