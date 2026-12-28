-- Daftarkan langganan Web Push perangkat ini untuk pengguna yang sedang masuk.
-- Endpoint bersifat unik per browser: bila browser yang sama sebelumnya dipakai akun lain,
-- baris lama dipindahkan ke pengguna sekarang (pemegang endpoint + kunci = pemilik browser),
-- sehingga notifikasi akun lama tidak lagi muncul di perangkat ini.
create or replace function public.register_push_subscription(
  p_endpoint text, p_p256dh text, p_auth text, p_user_agent text default null
) returns void language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := (select auth.uid());
begin
  if v_uid is null then
    raise exception 'Harus masuk terlebih dahulu' using errcode = '42501';
  end if;
  insert into public.push_subscriptions (user_id, endpoint, p256dh, auth, user_agent)
  values (v_uid, p_endpoint, p_p256dh, p_auth, left(p_user_agent, 300))
  on conflict (endpoint) do update
    set user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth,
        user_agent = excluded.user_agent, created_at = now();
  -- Batasi 10 perangkat per pengguna (yang terlama dihapus)
  delete from public.push_subscriptions
  where user_id = v_uid and id not in (
    select id from public.push_subscriptions where user_id = v_uid order by created_at desc limit 10);
end $$;
revoke execute on function public.register_push_subscription(text, text, text, text) from public, anon;
grant execute on function public.register_push_subscription(text, text, text, text) to authenticated, service_role;
