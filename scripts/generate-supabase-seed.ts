import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { products, shops } from '../src/api/seed';

/** Deterministic UUIDv5 so the SQL seed and the TS adapter agree on seeded IDs. */
const NAMESPACE = Buffer.from('6ba7b810-9dad-11d1-80b4-00c04fd430c8', 'hex');

function uuid5(label: string): string {
  const hash = createHash('sha1').update(NAMESPACE).update(`localfit:${label}`, 'utf8').digest();
  const bytes = Buffer.from(hash.subarray(0, 16));
  bytes[6] = ((bytes[6] ?? 0) & 0x0f) | 0x50;
  bytes[8] = ((bytes[8] ?? 0) & 0x3f) | 0x80;
  const hex = bytes.toString('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

function str(value: string | null): string {
  return value === null ? 'null' : `'${value.replace(/'/g, "''")}'`;
}

function arr(values: string[]): string {
  return `ARRAY[${values.map(str).join(', ')}]::text[]`;
}

function num(value: number): string {
  return String(value);
}

function bool(value: boolean): string {
  return value ? 'true' : 'false';
}

const slugToUuid: Record<string, string> = {};
const uuidToSlug: Record<string, string> = {};
function mapId(kind: string, slug: string): string {
  const uuid = uuid5(`${kind}:${slug}`);
  slugToUuid[slug] = uuid;
  uuidToSlug[uuid] = slug;
  return uuid;
}

const fabricByProduct: Record<string, string> = {
  'prod-kurta-set': 'Cotton',
  'prod-georgette-saree': 'Georgette',
  'prod-linen-shirt': 'Linen',
  'prod-anarkali': 'Georgette',
  'prod-chikankari': 'Cotton',
  'prod-denim-jacket': 'Denim',
  'prod-sharara': 'Georgette',
  'prod-midi-dress': 'Cotton',
};

const genderByProduct: Record<string, string> = {
  'prod-linen-shirt': 'Unisex',
  'prod-denim-jacket': 'Unisex',
};

const lines: string[] = [];
lines.push('-- LocalFit Supabase setup + catalogue seed');
lines.push('-- Run in Supabase Dashboard -> SQL Editor. Safe to re-run (idempotent).');
lines.push('-- Project: hhxuljwqtobbsafigumx');
lines.push('');
lines.push('begin;');
lines.push('');
lines.push('-- 1. Extend the existing schema with the fields the frontend contract needs.');
lines.push('-- owner_id has no demo auth user yet; allow null so the seeded shops can be inserted.');
lines.push('alter table public.shops alter column owner_id drop not null;');
lines.push('alter table public.shops add column if not exists slug text unique;');
lines.push('alter table public.shops add column if not exists area text;');
lines.push('alter table public.shops add column if not exists city text;');
lines.push('alter table public.shops add column if not exists phone text;');
lines.push('alter table public.shops add column if not exists distance_km double precision;');
lines.push('alter table public.shops add column if not exists lat double precision;');
lines.push('alter table public.shops add column if not exists lng double precision;');
lines.push('alter table public.shops add column if not exists eta_min smallint[];');
lines.push('alter table public.shops add column if not exists rating double precision;');
lines.push('alter table public.shops add column if not exists review_count integer;');
lines.push('alter table public.shops add column if not exists verified boolean default false;');
lines.push('alter table public.shops add column if not exists try_at_door boolean default false;');
lines.push('alter table public.shops add column if not exists service_radius_km double precision;');
lines.push('alter table public.shops add column if not exists hours text;');
lines.push('alter table public.shops add column if not exists categories text[];');
lines.push('alter table public.shops add column if not exists image_url text;');
lines.push('alter table public.shops add column if not exists image_alt text;');
lines.push('alter table public.shops add column if not exists image_tone text default \'grey\';');
lines.push('');
lines.push('alter table public.products add column if not exists slug text unique;');
lines.push('alter table public.products add column if not exists occasions text[];');
lines.push('alter table public.products add column if not exists images jsonb default \'[]\'::jsonb;');
lines.push('alter table public.products add column if not exists rating double precision;');
lines.push('alter table public.products add column if not exists review_count integer;');
lines.push('alter table public.products add column if not exists stock_left integer;');
lines.push('alter table public.products add column if not exists stock_checked_at timestamptz;');
lines.push('alter table public.products add column if not exists try_at_door_eligible boolean default false;');
lines.push('alter table public.products add column if not exists fit_tags text[];');
lines.push('alter table public.products add column if not exists size_guide jsonb default \'[]\'::jsonb;');
lines.push('alter table public.products add column if not exists authenticity_verified boolean default false;');
lines.push('alter table public.products add column if not exists image_url text;');
lines.push('alter table public.products add column if not exists image_alt text;');
lines.push('alter table public.products add column if not exists image_tone text default \'grey\';');
lines.push('');
lines.push('-- variants.mrp_paise is generated in the existing schema; make it writable so real MRPs can be seeded.');
lines.push('do $$ begin');
lines.push("  if exists (select 1 from pg_attribute where attrelid = 'public.variants'::regclass and attname = 'mrp_paise' and attgenerated <> '') then");
lines.push('    alter table public.variants alter column mrp_paise drop expression;');
lines.push('  end if;');
lines.push('end $$;');
lines.push('alter table public.variants add column if not exists slug text unique;');
lines.push('alter table public.variants add column if not exists colour_hex text;');
lines.push('alter table public.variants add column if not exists quantity integer default 0;');
lines.push('alter table public.variants add column if not exists reserved_quantity integer default 0;');
lines.push('alter table public.variants add column if not exists visible boolean default true;');
lines.push('');
lines.push('-- 2. Photo storage: one row per uploaded product photo.');
lines.push('create table if not exists public.product_images (');
lines.push('  id uuid primary key default gen_random_uuid(),');
lines.push('  product_id uuid not null references public.products(id) on delete cascade,');
lines.push('  url text,');
lines.push('  alt text not null default \'\',');
lines.push('  tone text not null default \'grey\',');
lines.push('  width integer not null default 800,');
lines.push('  height integer not null default 800,');
lines.push('  position integer not null default 0,');
lines.push('  created_at timestamptz not null default now()');
lines.push(');');
lines.push('create index if not exists product_images_product_id_idx on public.product_images(product_id);');
lines.push('');
const policyLines: string[] = [];
policyLines.push('-- 3. Least-privilege read access for the publishable key.');
policyLines.push('revoke insert, update on public.product_images from anon, authenticated;');
policyLines.push('revoke update (image_url, image_alt, image_tone) on public.products from anon, authenticated;');
policyLines.push('grant select on public.shops, public.products, public.variants, public.product_images to anon, authenticated;');
policyLines.push('do $$ begin');
policyLines.push('  alter table public.shops enable row level security;');
policyLines.push('  alter table public.products enable row level security;');
policyLines.push('  alter table public.variants enable row level security;');
policyLines.push('  alter table public.product_images enable row level security;');
policyLines.push('end $$;');
policyLines.push('-- Drop broad client write policies; catalogue changes belong in SQL Editor or a service-role backend.');
policyLines.push('drop policy if exists product_images_public_write on public.product_images;');
policyLines.push('drop policy if exists products_image_update on public.products;');
policyLines.push('do $$ begin');
policyLines.push('  if not exists (select 1 from pg_policies where schemaname = \'public\' and tablename = \'shops\' and policyname = \'shops_public_read\') then');
policyLines.push('    create policy shops_public_read on public.shops for select to anon, authenticated using (true);');
policyLines.push('  end if;');
policyLines.push('  if not exists (select 1 from pg_policies where schemaname = \'public\' and tablename = \'products\' and policyname = \'products_public_read\') then');
policyLines.push('    create policy products_public_read on public.products for select to anon, authenticated using (true);');
policyLines.push('  end if;');
policyLines.push('  if not exists (select 1 from pg_policies where schemaname = \'public\' and tablename = \'variants\' and policyname = \'variants_public_read\') then');
policyLines.push('    create policy variants_public_read on public.variants for select to anon, authenticated using (true);');
policyLines.push('  end if;');
policyLines.push('  if not exists (select 1 from pg_policies where schemaname = \'public\' and tablename = \'product_images\' and policyname = \'product_images_public_read\') then');
policyLines.push('    create policy product_images_public_read on public.product_images for select to anon, authenticated using (true);');
policyLines.push('  end if;');
policyLines.push('end $$;');
policyLines.push('');
policyLines.push('-- 4. Storage bucket for product photos.');
policyLines.push('-- Public buckets serve objects directly: no broad SELECT policy on storage.objects.');
policyLines.push('insert into storage.buckets (id, name, public)');
policyLines.push('values (\'product-photos\', \'product-photos\', true)');
policyLines.push('on conflict (id) do update set public = true;');
policyLines.push('drop policy if exists product_photos_public_read on storage.objects;');
policyLines.push('drop policy if exists product_photos_public_upload on storage.objects;');
policyLines.push('drop policy if exists product_photos_import_upload on storage.objects;');
policyLines.push('do $$ begin');
policyLines.push('  if not exists (select 1 from pg_policies where schemaname = \'storage\' and tablename = \'objects\' and policyname = \'product_photos_authenticated_upload\') then');
policyLines.push('    create policy product_photos_authenticated_upload on storage.objects for insert to authenticated');
policyLines.push('    with check (bucket_id = \'product-photos\' and lower(storage.extension(name)) in (\'jpg\', \'jpeg\', \'png\', \'webp\'));');
policyLines.push('  end if;');
policyLines.push('end $$;');
policyLines.push('-- Note: Supabase forbids direct DELETE from storage.objects (storage.protect_delete()).');
policyLines.push('-- Delete any stray _probe.txt from Dashboard -> Storage -> product-photos using the UI.');

lines.push(...policyLines);
lines.push('');
lines.push('-- 5. Seed shops (5), products (8) and variants (25).');
lines.push('insert into public.shops (id, slug, name, status, address, area, city, phone, distance_km, lat, lng, eta_min, rating, review_count, verified, try_at_door, service_radius_km, hours, categories, image_alt, image_tone) values');
lines.push(
  shops
    .map((s) => {
      const id = mapId('shop', s.id);
      return `  (${str(id)}, ${str(s.id)}, ${str(s.name)}, 'approved', ${str(`${s.area}, ${s.city}`)}, ${str(s.area)}, ${str(s.city)}, ${str(s.phone)}, ${num(s.distanceKm)}, ${num(s.lat)}, ${num(s.lng)}, ARRAY[${num(s.etaMin[0])}, ${num(s.etaMin[1])}]::smallint[], ${num(s.rating)}, ${num(s.reviewCount)}, ${bool(s.verified)}, ${bool(s.tryAtDoor)}, ${num(s.serviceRadiusKm)}, ${str(s.hours)}, ${arr(s.categories)}, ${str(s.image.alt)}, ${str(s.image.tone)})`;
    })
    .join(',\n'),
);
lines.push('on conflict (id) do update set slug = excluded.slug, name = excluded.name, status = excluded.status, address = excluded.address, area = excluded.area, city = excluded.city, phone = excluded.phone, distance_km = excluded.distance_km, lat = excluded.lat, lng = excluded.lng, eta_min = excluded.eta_min, rating = excluded.rating, review_count = excluded.review_count, verified = excluded.verified, try_at_door = excluded.try_at_door, service_radius_km = excluded.service_radius_km, hours = excluded.hours, categories = excluded.categories, image_alt = excluded.image_alt, image_tone = excluded.image_tone;');
lines.push('');
lines.push('insert into public.products (id, slug, shop_id, name, description, category, try_at_door, active, fabric, occasion, gender, occasions, images, rating, review_count, stock_left, stock_checked_at, try_at_door_eligible, fit_tags, size_guide, authenticity_verified, image_alt, image_tone) values');
lines.push(
  products
    .map((p) => {
      const id = mapId('product', p.id);
      return `  (${str(id)}, ${str(p.id)}, ${str(mapId('shop', p.shopId))}, ${str(p.title)}, ${str(p.description)}, ${str(p.category)}, ${bool(p.tryAtDoorEligible)}, true, ${str(fabricByProduct[p.id] ?? 'Cotton')}, ${str(p.occasions[0] ?? '')}, ${str(genderByProduct[p.id] ?? 'Women')}, ${arr(p.occasions)}, ${str(JSON.stringify(p.images))}::jsonb, ${num(p.rating)}, ${num(p.reviewCount)}, ${num(p.stockLeft)}, ${str(p.stockCheckedAt)}, ${bool(p.tryAtDoorEligible)}, ${arr(p.fitTags)}, ${str(JSON.stringify(p.sizeGuide))}::jsonb, ${bool(p.authenticityVerified)}, ${str(p.images[0]?.alt ?? p.title)}, ${str(p.images[0]?.tone ?? 'grey')})`;
    })
    .join(',\n'),
);
lines.push('on conflict (id) do update set slug = excluded.slug, shop_id = excluded.shop_id, name = excluded.name, description = excluded.description, category = excluded.category, try_at_door = excluded.try_at_door, active = excluded.active, fabric = excluded.fabric, occasion = excluded.occasion, gender = excluded.gender, occasions = excluded.occasions, images = excluded.images, rating = excluded.rating, review_count = excluded.review_count, stock_left = excluded.stock_left, stock_checked_at = excluded.stock_checked_at, try_at_door_eligible = excluded.try_at_door_eligible, fit_tags = excluded.fit_tags, size_guide = excluded.size_guide, authenticity_verified = excluded.authenticity_verified, image_alt = excluded.image_alt, image_tone = excluded.image_tone;');
lines.push('');
lines.push('insert into public.variants (id, slug, product_id, size, colour, colour_hex, quantity, reserved_quantity, price_paise, mrp_paise, visible) values');
lines.push(
  products
    .flatMap((p) =>
      p.variants.map((v) => {
        const id = mapId('variant', v.id);
        return `  (${str(id)}, ${str(v.id)}, ${str(mapId('product', p.id))}, ${str(v.size)}, ${str(v.colour)}, ${str(v.colourHex)}, ${num(v.quantity)}, ${num(v.reservedQuantity)}, ${num(v.pricePaise)}, ${num(v.mrpPaise)}, true)`;
      }),
    )
    .join(',\n'),
);
lines.push('on conflict (id) do update set slug = excluded.slug, product_id = excluded.product_id, size = excluded.size, colour = excluded.colour, colour_hex = excluded.colour_hex, quantity = excluded.quantity, reserved_quantity = excluded.reserved_quantity, price_paise = excluded.price_paise, mrp_paise = excluded.mrp_paise, visible = excluded.visible;');
lines.push('');
lines.push('commit;');
lines.push('');
lines.push('-- 6. How to add a photo so it shows in the app:');
lines.push('--    A) Upload a JPG/PNG/WebP to Storage bucket "product-photos", then:');
lines.push('--       update public.products set image_url =');
lines.push('--         \'https://hhxuljwqtobbsafigumx.supabase.co/storage/v1/object/public/product-photos/<file>\'');
lines.push('--       where slug = \'prod-kurta-set\';');
lines.push('--    B) Or add multiple photos for one product:');
lines.push('--       insert into public.product_images (product_id, url, alt, tone, position)');
lines.push('--       select id, \'https://.../photo-1.jpg\', \'Front view\', \'sand\', 0');
lines.push('--       from public.products where slug = \'prod-kurta-set\';');
lines.push('--    The Img component renders any absolute URL directly and keeps the tone');
lines.push('--    placeholder while image_url is null, with no layout shift.');

const sqlPath = 'supabase/setup-and-seed.sql';
mkdirSync('supabase', { recursive: true });
writeFileSync(sqlPath, `${lines.join('\n')}\n`, 'utf8');

const mapLines = [
  '/** Generated by scripts/generate-supabase-seed.ts. Do not edit by hand. */',
  '',
  '/** Frontend slug -> Supabase uuid for seeded catalogue rows. */',
  'export const SLUG_TO_UUID: Record<string, string> = {',
  ...Object.entries(slugToUuid)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([slug, uuid]) => `  '${slug}': '${uuid}',`),
  '};',
  '',
  '/** Supabase uuid -> frontend slug for seeded catalogue rows. */',
  'export const UUID_TO_SLUG: Record<string, string> = {',
  ...Object.entries(uuidToSlug)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([uuid, slug]) => `  '${uuid}': '${slug}',`),
  '};',
  '',
  'export function toFrontendId(id: string): string {',
  '  return UUID_TO_SLUG[id] ?? id;',
  '}',
  '',
  'export function toSupabaseId(id: string): string {',
  '  return SLUG_TO_UUID[id] ?? id;',
  '}',
  '',
];
writeFileSync('src/api/supabaseIds.ts', mapLines.join('\n'), 'utf8');

const policiesPath = 'supabase/policies.sql';
writeFileSync(
  policiesPath,
  [
    '-- LocalFit Supabase policy hardening (idempotent).',
    '-- Run in Supabase Dashboard -> SQL Editor. Removes the broad storage SELECT warning',
    '-- and restricts catalogue writes to SQL Editor / service-role backends.',
    '',
    'begin;',
    '',
    ...policyLines,
    '',
    'commit;',
    '',
  ].join('\n'),
  'utf8',
);

console.log(
  `Wrote ${sqlPath} (${lines.length} lines), ${policiesPath} (${policyLines.length + 6} lines) and src/api/supabaseIds.ts (${Object.keys(slugToUuid).length} ids)`,
);
