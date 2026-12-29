-- Temporary one-time policy for scripts/import-dressnow-photos.ts.
-- Allows the browser publishable key to upload JPGs to product-photos during import.
-- After the import, re-run supabase/policies.sql to drop this policy.
begin;

drop policy if exists product_photos_import_upload on storage.objects;
create policy product_photos_import_upload on storage.objects
  for insert to anon
  with check (bucket_id = 'product-photos');

commit;
