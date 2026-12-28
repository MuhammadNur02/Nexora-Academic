-- T2.4.6 / T6.3.4: indeks untuk foreign key yang dilaporkan Performance Advisor (0001_unindexed_foreign_keys).
-- Kolom-kolom ini dipakai saat join profil penulis/penilai & saat ON DELETE pada profiles.
create index if not exists announcements_author_id_idx on public.announcements (author_id);
create index if not exists assignments_created_by_idx on public.assignments (created_by);
create index if not exists attendance_records_updated_by_idx on public.attendance_records (updated_by);
create index if not exists attendance_sessions_opened_by_idx on public.attendance_sessions (opened_by);
create index if not exists audit_logs_actor_id_idx on public.audit_logs (actor_id);
create index if not exists grades_updated_by_idx on public.grades (updated_by);
create index if not exists krs_reviewed_by_idx on public.krs (reviewed_by);
create index if not exists materials_uploaded_by_idx on public.materials (uploaded_by);
create index if not exists submissions_graded_by_idx on public.submissions (graded_by);
