-- Profil (T4.7.1): avatar_url hanya boleh menunjuk ke objek publik milik user sendiri di bucket
-- `avatars` (path {user_id}/…). Kolom ini bisa diubah user lewat policy self_update, jadi tanpa
-- constraint siapa pun dapat menyimpan URL eksternal (pelacak/konten tak pantas) sebagai avatar.
alter table public.profiles add constraint profiles_avatar_url_own check (
  avatar_url is null
  or avatar_url ~ ('^https?://[^/]+/storage/v1/object/public/avatars/' || id::text || '/[A-Za-z0-9._-]+$')
);
