-- Preserve v1.0.2 policy for rollback; allow only active members to read the new immutable APK.
create policy spl_member_android_release_v103_download on storage.objects
for select to authenticated
using (bucket_id = 'spl-app-releases'
  and name = 'SPL-LEADX-Native-v1.0.3.apk'
  and (select auth.uid()) is not null
  and (select public.is_account_active()));
