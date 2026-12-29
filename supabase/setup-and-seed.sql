-- LocalFit Supabase setup + catalogue seed
-- Run in Supabase Dashboard -> SQL Editor. Safe to re-run (idempotent).
-- Project: hhxuljwqtobbsafigumx

begin;

-- 1. Extend the existing schema with the fields the frontend contract needs.
-- owner_id has no demo auth user yet; allow null so the seeded shops can be inserted.
alter table public.shops alter column owner_id drop not null;
alter table public.shops add column if not exists slug text unique;
alter table public.shops add column if not exists area text;
alter table public.shops add column if not exists city text;
alter table public.shops add column if not exists phone text;
alter table public.shops add column if not exists distance_km double precision;
alter table public.shops add column if not exists lat double precision;
alter table public.shops add column if not exists lng double precision;
alter table public.shops add column if not exists eta_min smallint[];
alter table public.shops add column if not exists rating double precision;
alter table public.shops add column if not exists review_count integer;
alter table public.shops add column if not exists verified boolean default false;
alter table public.shops add column if not exists try_at_door boolean default false;
alter table public.shops add column if not exists service_radius_km double precision;
alter table public.shops add column if not exists hours text;
alter table public.shops add column if not exists categories text[];
alter table public.shops add column if not exists image_url text;
alter table public.shops add column if not exists image_alt text;
alter table public.shops add column if not exists image_tone text default 'grey';

alter table public.products add column if not exists slug text unique;
alter table public.products add column if not exists occasions text[];
alter table public.products add column if not exists images jsonb default '[]'::jsonb;
alter table public.products add column if not exists rating double precision;
alter table public.products add column if not exists review_count integer;
alter table public.products add column if not exists stock_left integer;
alter table public.products add column if not exists stock_checked_at timestamptz;
alter table public.products add column if not exists try_at_door_eligible boolean default false;
alter table public.products add column if not exists fit_tags text[];
alter table public.products add column if not exists size_guide jsonb default '[]'::jsonb;
alter table public.products add column if not exists authenticity_verified boolean default false;
alter table public.products add column if not exists image_url text;
alter table public.products add column if not exists image_alt text;
alter table public.products add column if not exists image_tone text default 'grey';

-- variants.mrp_paise is generated in the existing schema; make it writable so real MRPs can be seeded.
do $$ begin
  if exists (select 1 from pg_attribute where attrelid = 'public.variants'::regclass and attname = 'mrp_paise' and attgenerated <> '') then
    alter table public.variants alter column mrp_paise drop expression;
  end if;
end $$;
alter table public.variants add column if not exists slug text unique;
alter table public.variants add column if not exists colour_hex text;
alter table public.variants add column if not exists quantity integer default 0;
alter table public.variants add column if not exists reserved_quantity integer default 0;
alter table public.variants add column if not exists visible boolean default true;

-- 2. Photo storage: one row per uploaded product photo.
create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  url text,
  alt text not null default '',
  tone text not null default 'grey',
  width integer not null default 800,
  height integer not null default 800,
  position integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists product_images_product_id_idx on public.product_images(product_id);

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

-- 5. Seed shops (5), products (8) and variants (25).
insert into public.shops (id, slug, name, status, address, area, city, phone, distance_km, lat, lng, eta_min, rating, review_count, verified, try_at_door, service_radius_km, hours, categories, image_alt, image_tone) values
  ('ac7c1bcf-7f9c-584b-9e15-915bc4527fa5', 'shop-kiran', 'Kiran Silks', 'approved', 'Civil Lines, Raipur', 'Civil Lines', 'Raipur', '+91 98450 11221', 1.4, 21.2514, 81.6296, ARRAY[45, 60]::smallint[], 4.6, 318, true, true, 6, '10:00–21:00', ARRAY['Kurtas', 'Sarees', 'Dupattas']::text[], 'Kiran Silks shopfront in Civil Lines, Raipur', 'sand'),
  ('3c03c84d-40cb-5c69-9cb4-3595335c2c28', 'shop-meera', 'Meera Textiles', 'approved', 'Malviya Nagar, Raipur', 'Malviya Nagar', 'Raipur', '+91 98862 44770', 2.2, 21.2457, 81.6362, ARRAY[50, 65]::smallint[], 4.4, 214, true, true, 7, '10:30–21:30', ARRAY['Sarees', 'Dresses', 'Blouses']::text[], 'Meera Textiles interior with saree racks', 'rose'),
  ('d5446877-6b56-5050-8193-c5d51f9ec947', 'shop-urban', 'Urban Thread', 'approved', 'Telibandha, Raipur', 'Telibandha', 'Raipur', '+91 97401 88334', 2.8, 21.2389, 81.6415, ARRAY[55, 70]::smallint[], 4.3, 176, true, true, 8, '11:00–22:00', ARRAY['Shirts', 'Denim', 'Jackets']::text[], 'Urban Thread storefront with denim display', 'sky'),
  ('c4d28caf-90fd-5ae8-ba25-a6752a1d72db', 'shop-rang', 'Rang Boutique', 'approved', 'Shanti Nagar, Raipur', 'Shanti Nagar', 'Raipur', '+91 99001 24567', 3.1, 21.2465, 81.6216, ARRAY[60, 80]::smallint[], 4.7, 402, true, false, 9, '10:00–20:30', ARRAY['Ethnic sets', 'Lehengas', 'Shararas']::text[], 'Rang Boutique display of embroidered sets', 'lilac'),
  ('7680fdba-3779-5afc-9a49-a0d3acf03f48', 'shop-lakshmi', 'Lakshmi Fabrics', 'approved', 'Devendra Nagar, Raipur', 'Devendra Nagar', 'Raipur', '+91 98440 66772', 3.9, 21.2337, 81.6192, ARRAY[65, 85]::smallint[], 4.5, 129, true, false, 10, '09:30–20:00', ARRAY['Kurtas', 'Fabrics', 'Blouse pieces']::text[], 'Lakshmi Fabrics fabric shelves', 'sage')
on conflict (id) do update set slug = excluded.slug, name = excluded.name, status = excluded.status, address = excluded.address, area = excluded.area, city = excluded.city, phone = excluded.phone, distance_km = excluded.distance_km, lat = excluded.lat, lng = excluded.lng, eta_min = excluded.eta_min, rating = excluded.rating, review_count = excluded.review_count, verified = excluded.verified, try_at_door = excluded.try_at_door, service_radius_km = excluded.service_radius_km, hours = excluded.hours, categories = excluded.categories, image_alt = excluded.image_alt, image_tone = excluded.image_tone;

insert into public.products (id, slug, shop_id, name, description, category, try_at_door, active, fabric, occasion, gender, occasions, images, rating, review_count, stock_left, stock_checked_at, try_at_door_eligible, fit_tags, size_guide, authenticity_verified, image_alt, image_tone) values
  ('b379feba-41de-5c49-a79c-cac2b26bb89e', 'prod-kurta-set', 'ac7c1bcf-7f9c-584b-9e15-915bc4527fa5', 'Handblock cotton kurta set', 'Ivory cotton kurta with matching pants and a mulmul dupatta. Block printed in Bagru.', 'Kurta sets', true, true, 'Cotton', 'party-tonight', 'Women', ARRAY['party-tonight', 'festive-kurta', 'farewell']::text[], '[{"url":null,"alt":"Handblock cotton kurta set in ivory","tone":"sand","width":800,"height":800},{"url":null,"alt":"Kurta neckline detail","tone":"sand","width":800,"height":800}]'::jsonb, 4.6, 128, 3, '2026-11-16T09:40:00.000Z', true, ARRAY['Regular fit', 'True to size']::text[], '[{"size":"S","chestCm":92,"waistCm":78,"lengthCm":112},{"size":"M","chestCm":97,"waistCm":83,"lengthCm":113},{"size":"L","chestCm":102,"waistCm":88,"lengthCm":114},{"size":"XL","chestCm":108,"waistCm":94,"lengthCm":115}]'::jsonb, true, 'Handblock cotton kurta set in ivory', 'sand'),
  ('7fd6da23-0fe3-5867-b2e1-bf06d52b374b', 'prod-georgette-saree', '3c03c84d-40cb-5c69-9cb4-3595335c2c28', 'Georgette saree with blouse piece', 'Rose georgette saree with a soft fall and unstitched blouse piece.', 'Sarees', true, true, 'Georgette', 'engagement', 'Women', ARRAY['engagement', 'festive-kurta', 'party-tonight']::text[], '[{"url":null,"alt":"Rose georgette saree draped on a stand","tone":"rose","width":800,"height":800}]'::jsonb, 4.4, 86, 8, '2026-11-16T09:40:00.000Z', true, ARRAY['Free size blouse piece', 'Lightweight']::text[], '[{"size":"Free","lengthCm":550}]'::jsonb, true, 'Rose georgette saree draped on a stand', 'rose'),
  ('8d04353c-1033-5697-bd11-6e0de98c19b7', 'prod-linen-shirt', 'd5446877-6b56-5050-8193-c5d51f9ec947', 'Slim fit linen shirt', 'Mid-weight linen shirt with a camp collar. Cut slim through the body.', 'Shirts', true, true, 'Linen', 'party-tonight', 'Unisex', ARRAY['party-tonight', 'farewell', 'office']::text[], '[{"url":null,"alt":"Blue slim fit linen shirt on a hanger","tone":"sky","width":800,"height":800},{"url":null,"alt":"Linen shirt collar detail","tone":"sky","width":800,"height":800}]'::jsonb, 4.3, 204, 12, '2026-11-16T09:40:00.000Z', true, ARRAY['Runs small', 'Take one size up']::text[], '[{"size":"S","chestCm":96,"lengthCm":72},{"size":"M","chestCm":101,"lengthCm":73},{"size":"L","chestCm":106,"lengthCm":74},{"size":"XL","chestCm":112,"lengthCm":75}]'::jsonb, true, 'Blue slim fit linen shirt on a hanger', 'sky'),
  ('dd9be668-f47c-5fdc-a95d-2f12c58958d1', 'prod-anarkali', 'c4d28caf-90fd-5ae8-ba25-a6752a1d72db', 'Mint Anarkali suit with dupatta', 'Flared Anarkali in mint georgette with light zari embroidery at the yoke.', 'Ethnic sets', false, true, 'Georgette', 'engagement', 'Women', ARRAY['engagement', 'festive-kurta', 'party-tonight']::text[], '[{"url":null,"alt":"Mint Anarkali suit with sheer dupatta","tone":"sage","width":800,"height":800}]'::jsonb, 4.7, 54, 2, '2026-11-16T09:40:00.000Z', false, ARRAY['Flared fit', 'True to size']::text[], '[{"size":"S","chestCm":90,"waistCm":74,"lengthCm":132},{"size":"M","chestCm":95,"waistCm":79,"lengthCm":133},{"size":"L","chestCm":100,"waistCm":84,"lengthCm":134}]'::jsonb, true, 'Mint Anarkali suit with sheer dupatta', 'sage'),
  ('f6f9c749-8bd3-5ffa-b9c1-e7b3ad145371', 'prod-chikankari', '7680fdba-3779-5afc-9a49-a0d3acf03f48', 'Chikankari straight kurta', 'Hand-embroidered chikankari on soft cotton, finished with side slits.', 'Kurtas', false, true, 'Cotton', 'office', 'Women', ARRAY['office', 'festive-kurta']::text[], '[{"url":null,"alt":"White chikankari kurta with thread work","tone":"grey","width":800,"height":800}]'::jsonb, 4.5, 73, 6, '2026-11-16T09:40:00.000Z', false, ARRAY['Relaxed fit']::text[], '[{"size":"M","chestCm":100,"lengthCm":108},{"size":"L","chestCm":105,"lengthCm":109},{"size":"XL","chestCm":110,"lengthCm":110}]'::jsonb, true, 'White chikankari kurta with thread work', 'grey'),
  ('96499e51-b11b-52aa-b737-a93627f47d73', 'prod-denim-jacket', 'd5446877-6b56-5050-8193-c5d51f9ec947', 'Oversized denim jacket', 'Washed indigo denim with dropped shoulders and a boxy hem.', 'Jackets', false, true, 'Denim', 'farewell', 'Unisex', ARRAY['farewell', 'party-tonight']::text[], '[{"url":null,"alt":"Oversized indigo denim jacket","tone":"sky","width":800,"height":800}]'::jsonb, 4.2, 41, 5, '2026-11-16T09:40:00.000Z', false, ARRAY['Oversized', 'Runs large']::text[], '[{"size":"S","chestCm":108,"lengthCm":66},{"size":"M","chestCm":114,"lengthCm":68},{"size":"L","chestCm":120,"lengthCm":70}]'::jsonb, true, 'Oversized indigo denim jacket', 'sky'),
  ('71d0e18a-686f-526b-b3fe-ec60818102fc', 'prod-sharara', 'c4d28caf-90fd-5ae8-ba25-a6752a1d72db', 'Wine sharara set', 'Wine sharara with a short embroidered kurta and net dupatta.', 'Ethnic sets', false, true, 'Georgette', 'engagement', 'Women', ARRAY['engagement', 'festive-kurta']::text[], '[{"url":null,"alt":"Wine sharara set with net dupatta","tone":"rose","width":800,"height":800}]'::jsonb, 4.6, 37, 4, '2026-11-16T09:40:00.000Z', false, ARRAY['True to size', 'Short kurta']::text[], '[{"size":"S","chestCm":91,"waistCm":72,"lengthCm":104},{"size":"M","chestCm":96,"waistCm":77,"lengthCm":105},{"size":"L","chestCm":101,"waistCm":82,"lengthCm":106}]'::jsonb, true, 'Wine sharara set with net dupatta', 'rose'),
  ('842c71d7-8974-58e6-ae04-4bc83f501f80', 'prod-midi-dress', '3c03c84d-40cb-5c69-9cb4-3595335c2c28', 'Cotton midi dress', 'Square-neck cotton midi with pockets and a concealed side zip.', 'Dresses', false, true, 'Cotton', 'party-tonight', 'Women', ARRAY['party-tonight', 'farewell']::text[], '[{"url":null,"alt":"Sage cotton midi dress on a model stand","tone":"sage","width":800,"height":800}]'::jsonb, 4.3, 62, 7, '2026-11-16T09:40:00.000Z', false, ARRAY['Regular fit']::text[], '[{"size":"XS","chestCm":84,"waistCm":66,"lengthCm":118},{"size":"S","chestCm":89,"waistCm":71,"lengthCm":119},{"size":"M","chestCm":94,"waistCm":76,"lengthCm":120},{"size":"L","chestCm":99,"waistCm":81,"lengthCm":121}]'::jsonb, true, 'Sage cotton midi dress on a model stand', 'sage')
on conflict (id) do update set slug = excluded.slug, shop_id = excluded.shop_id, name = excluded.name, description = excluded.description, category = excluded.category, try_at_door = excluded.try_at_door, active = excluded.active, fabric = excluded.fabric, occasion = excluded.occasion, gender = excluded.gender, occasions = excluded.occasions, images = excluded.images, rating = excluded.rating, review_count = excluded.review_count, stock_left = excluded.stock_left, stock_checked_at = excluded.stock_checked_at, try_at_door_eligible = excluded.try_at_door_eligible, fit_tags = excluded.fit_tags, size_guide = excluded.size_guide, authenticity_verified = excluded.authenticity_verified, image_alt = excluded.image_alt, image_tone = excluded.image_tone;

insert into public.variants (id, slug, product_id, size, colour, colour_hex, quantity, reserved_quantity, price_paise, mrp_paise, visible) values
  ('4ac6cdb3-1934-587f-adc7-80cd84b91c58', 'var-kurta-s', 'b379feba-41de-5c49-a79c-cac2b26bb89e', 'S', 'Ivory', '#EFE6D8', 2, 0, 189900, 249900, true),
  ('284a43d7-817b-53e3-8176-4cbb23afbc4c', 'var-kurta-m', 'b379feba-41de-5c49-a79c-cac2b26bb89e', 'M', 'Ivory', '#EFE6D8', 3, 0, 189900, 249900, true),
  ('f2511d23-7eea-5a50-9454-94fd97d80829', 'var-kurta-l', 'b379feba-41de-5c49-a79c-cac2b26bb89e', 'L', 'Ivory', '#EFE6D8', 1, 0, 189900, 249900, true),
  ('1e1bb429-6a9a-53b6-a947-6c4defdce860', 'var-kurta-xl', 'b379feba-41de-5c49-a79c-cac2b26bb89e', 'XL', 'Ivory', '#EFE6D8', 0, 0, 189900, 249900, true),
  ('9a43ab66-b74c-5ef4-b34e-e6110b5b532b', 'var-saree-free', '7fd6da23-0fe3-5867-b2e1-bf06d52b374b', 'Free', 'Rose', '#D9A5A5', 8, 0, 275000, 349900, true),
  ('378e4af4-02b7-5706-86e6-8ddf5ddfd174', 'var-shirt-s', '8d04353c-1033-5697-bd11-6e0de98c19b7', 'S', 'Blue', '#A9C3D9', 2, 0, 129900, 179900, true),
  ('2646c68f-21e6-543a-a4ce-07883b4b62df', 'var-shirt-m', '8d04353c-1033-5697-bd11-6e0de98c19b7', 'M', 'Blue', '#A9C3D9', 5, 0, 129900, 179900, true),
  ('128dac9b-53bd-53cf-a67a-685b08942d6a', 'var-shirt-l', '8d04353c-1033-5697-bd11-6e0de98c19b7', 'L', 'Blue', '#A9C3D9', 4, 0, 129900, 179900, true),
  ('c8b0dadf-5b21-52df-97fc-06a0441c0236', 'var-shirt-xl', '8d04353c-1033-5697-bd11-6e0de98c19b7', 'XL', 'Blue', '#A9C3D9', 1, 0, 129900, 179900, true),
  ('ab97c15a-3a19-5820-8340-77b8ce3e264a', 'var-anarkali-s', 'dd9be668-f47c-5fdc-a95d-2f12c58958d1', 'S', 'Mint', '#CFE0D4', 1, 0, 349900, 499900, true),
  ('9ec04c11-8e79-587d-9ef0-60f811d93c09', 'var-anarkali-m', 'dd9be668-f47c-5fdc-a95d-2f12c58958d1', 'M', 'Mint', '#CFE0D4', 2, 0, 349900, 499900, true),
  ('ef0d75dc-8640-5fa6-9a3e-fc901481a69c', 'var-anarkali-l', 'dd9be668-f47c-5fdc-a95d-2f12c58958d1', 'L', 'Mint', '#CFE0D4', 0, 0, 349900, 499900, true),
  ('7f802608-8c74-5e8c-ae57-f4a125806473', 'var-chikan-m', 'f6f9c749-8bd3-5ffa-b9c1-e7b3ad145371', 'M', 'White', '#F4F2EE', 3, 0, 219900, 279900, true),
  ('a9f8eb5f-5973-508f-ac5f-183159fda255', 'var-chikan-l', 'f6f9c749-8bd3-5ffa-b9c1-e7b3ad145371', 'L', 'White', '#F4F2EE', 3, 0, 219900, 279900, true),
  ('f512ea42-fc9b-5947-881a-67d3764b1ea3', 'var-chikan-xl', 'f6f9c749-8bd3-5ffa-b9c1-e7b3ad145371', 'XL', 'White', '#F4F2EE', 0, 0, 219900, 279900, true),
  ('e9023784-20b0-5e60-a19f-c5035fcb6836', 'var-denim-s', '96499e51-b11b-52aa-b737-a93627f47d73', 'S', 'Indigo', '#3C4A63', 1, 0, 259900, 329900, true),
  ('3b3830d0-be2f-5f17-ab92-ca28ee0bcc5c', 'var-denim-m', '96499e51-b11b-52aa-b737-a93627f47d73', 'M', 'Indigo', '#3C4A63', 2, 0, 259900, 329900, true),
  ('bd119114-87a5-5d6d-bb29-9edf4b6115f2', 'var-denim-l', '96499e51-b11b-52aa-b737-a93627f47d73', 'L', 'Indigo', '#3C4A63', 2, 0, 259900, 329900, true),
  ('7689bc8f-d6d2-5175-a4d2-d1e46d576312', 'var-sharara-s', '71d0e18a-686f-526b-b3fe-ec60818102fc', 'S', 'Wine', '#6E2A3A', 1, 0, 319900, 429900, true),
  ('5d221faa-335c-556d-8096-d55ade9b0142', 'var-sharara-m', '71d0e18a-686f-526b-b3fe-ec60818102fc', 'M', 'Wine', '#6E2A3A', 2, 0, 319900, 429900, true),
  ('3377204b-668b-50b2-b2e2-2c8b60fb6918', 'var-sharara-l', '71d0e18a-686f-526b-b3fe-ec60818102fc', 'L', 'Wine', '#6E2A3A', 1, 0, 319900, 429900, true),
  ('de0c132d-7955-5fb3-a85e-f01739d77fea', 'var-midi-xs', '842c71d7-8974-58e6-ae04-4bc83f501f80', 'XS', 'Sage', '#B7C6B1', 1, 0, 159900, 199900, true),
  ('ed993666-2c42-52ec-b0d3-c4be74b2d944', 'var-midi-s', '842c71d7-8974-58e6-ae04-4bc83f501f80', 'S', 'Sage', '#B7C6B1', 2, 0, 159900, 199900, true),
  ('9a5f9ca3-6964-5789-88c2-2b1c3194d3ce', 'var-midi-m', '842c71d7-8974-58e6-ae04-4bc83f501f80', 'M', 'Sage', '#B7C6B1', 3, 0, 159900, 199900, true),
  ('97e500fd-dd50-5975-8a84-f5dc4508b6db', 'var-midi-l', '842c71d7-8974-58e6-ae04-4bc83f501f80', 'L', 'Sage', '#B7C6B1', 1, 0, 159900, 199900, true)
on conflict (id) do update set slug = excluded.slug, product_id = excluded.product_id, size = excluded.size, colour = excluded.colour, colour_hex = excluded.colour_hex, quantity = excluded.quantity, reserved_quantity = excluded.reserved_quantity, price_paise = excluded.price_paise, mrp_paise = excluded.mrp_paise, visible = excluded.visible;

commit;

-- 6. How to add a photo so it shows in the app:
--    A) Upload a JPG/PNG/WebP to Storage bucket "product-photos", then:
--       update public.products set image_url =
--         'https://hhxuljwqtobbsafigumx.supabase.co/storage/v1/object/public/product-photos/<file>'
--       where slug = 'prod-kurta-set';
--    B) Or add multiple photos for one product:
--       insert into public.product_images (product_id, url, alt, tone, position)
--       select id, 'https://.../photo-1.jpg', 'Front view', 'sand', 0
--       from public.products where slug = 'prod-kurta-set';
--    The Img component renders any absolute URL directly and keeps the tone
--    placeholder while image_url is null, with no layout shift.
