-- LocalFit Supabase policy hardening (idempotent).
-- Run in Supabase Dashboard -> SQL Editor. Removes the broad storage SELECT warning
-- and restricts catalogue writes to SQL Editor / service-role backends.

begin;

-- 3. Least-privilege read access for the publishable key.
revoke insert, update on public.product_images from anon, authenticated;
revoke update (image_url, image_alt, image_tone) on public.products from anon, authenticated;
grant select on public.shops, public.products, public.variants, public.product_images to anon, authenticated;
do $$ begin
  alter table public.shops enable row level security;
  alter table public.products enable row level security;
  alter table public.variants enable row level security;
  alter table public.product_images enable row level security;
end $$;
-- Drop broad client write policies; catalogue changes belong in SQL Editor or a service-role backend.
drop policy if exists product_images_public_write on public.product_images;
drop policy if exists products_image_update on public.products;
do $$ begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'shops' and policyname = 'shops_public_read') then
    create policy shops_public_read on public.shops for select to anon, authenticated using (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'products' and policyname = 'products_public_read') then
    create policy products_public_read on public.products for select to anon, authenticated using (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'variants' and policyname = 'variants_public_read') then
    create policy variants_public_read on public.variants for select to anon, authenticated using (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'product_images' and policyname = 'product_images_public_read') then
    create policy product_images_public_read on public.product_images for select to anon, authenticated using (true);
  end if;
end $$;

-- 4. Storage bucket for product photos.
-- Public buckets serve objects directly: no broad SELECT policy on storage.objects.
insert into storage.buckets (id, name, public)
values ('product-photos', 'product-photos', true)
on conflict (id) do update set public = true;
drop policy if exists product_photos_public_read on storage.objects;
drop policy if exists product_photos_public_upload on storage.objects;
drop policy if exists product_photos_import_upload on storage.objects;
do $$ begin
  if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'product_photos_authenticated_upload') then
    create policy product_photos_authenticated_upload on storage.objects for insert to authenticated
    with check (bucket_id = 'product-photos' and lower(storage.extension(name)) in ('jpg', 'jpeg', 'png', 'webp'));
  end if;
end $$;
-- Note: Supabase forbids direct DELETE from storage.objects (storage.protect_delete()).
-- Delete any stray _probe.txt from Dashboard -> Storage -> product-photos using the UI.

commit;
