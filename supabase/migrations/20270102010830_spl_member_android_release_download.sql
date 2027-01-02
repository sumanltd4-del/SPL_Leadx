-- Only active authenticated members may read this immutable release object.
-- No client insert, update or delete permission is granted.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('spl-app-releases', 'spl-app-releases', false, 41943040, array['application/vnd.android.package-archive','application/octet-stream'])
on conflict (id) do nothing;
create policy spl_member_android_release_download on storage.objects
for select to authenticated
using (bucket_id = 'spl-app-releases'
  and name = 'SPL-LEADX-Native-v1.0.2.apk'
  and (select auth.uid()) is not null
  and (select public.is_account_active()));
