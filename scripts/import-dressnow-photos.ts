import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import type { ImageTone } from '../src/api/types';
import { SLUG_TO_UUID } from '../src/api/supabaseIds';

/** Maps each photo from images.docx to a product whose name matches the garment. */
interface Entry {
  image: number;
  slug: string;
  title: string;
  description: string;
  category: string;
  fabric: string;
  occasion: string;
  gender: string;
  occasions: string[];
  fitTags: string[];
  pricePaise: number;
  mrpPaise: number;
  stockLeft: number;
  tryAtDoor: boolean;
  tone: ImageTone;
  shopSlug: string;
}

const CATALOGUE: Entry[] = [
  { image: 3, slug: 'prod-kurta-set', title: 'Floral block-print A-line kurta set', description: 'Ivory cotton A-line kurta with rust floral block print and matching straight pants.', category: 'Kurta sets', fabric: 'Cotton', occasion: 'party-tonight', gender: 'Women', occasions: ['party-tonight', 'festive-kurta', 'farewell'], fitTags: ['Regular fit', 'True to size'], pricePaise: 189900, mrpPaise: 249900, stockLeft: 3, tryAtDoor: true, tone: 'sand', shopSlug: 'shop-kiran' },
  { image: 2, slug: 'prod-georgette-saree', title: 'Rose pink zari woven saree', description: 'Rose georgette saree with a woven zari border and unstitched blouse piece.', category: 'Sarees', fabric: 'Georgette', occasion: 'engagement', gender: 'Women', occasions: ['engagement', 'festive-kurta', 'party-tonight'], fitTags: ['Free size blouse piece', 'Lightweight'], pricePaise: 275000, mrpPaise: 349900, stockLeft: 8, tryAtDoor: true, tone: 'rose', shopSlug: 'shop-meera' },
  { image: 16, slug: 'prod-linen-shirt', title: 'Sky blue linen shirt', description: 'Slim fit sky blue linen shirt with a camp collar and buttoned placket.', category: 'Shirts', fabric: 'Linen', occasion: 'office', gender: 'Men', occasions: ['party-tonight', 'farewell', 'office'], fitTags: ['Slim fit', 'True to size'], pricePaise: 129900, mrpPaise: 179900, stockLeft: 12, tryAtDoor: true, tone: 'sky', shopSlug: 'shop-urban' },
  { image: 5, slug: 'prod-anarkali', title: 'Ivory floral Anarkali suit with dupatta', description: 'Flared ivory Anarkali with floral print and a bright orange-red dupatta.', category: 'Ethnic sets', fabric: 'Cotton', occasion: 'engagement', gender: 'Women', occasions: ['engagement', 'festive-kurta', 'party-tonight'], fitTags: ['Flared fit', 'True to size'], pricePaise: 349900, mrpPaise: 499900, stockLeft: 2, tryAtDoor: false, tone: 'sand', shopSlug: 'shop-rang' },
  { image: 6, slug: 'prod-chikankari', title: 'Mint chikankari straight kurta', description: 'Straight mint kurta with subtle chikankari floral work and three-quarter sleeves.', category: 'Kurtas', fabric: 'Cotton', occasion: 'office', gender: 'Women', occasions: ['office', 'festive-kurta'], fitTags: ['Relaxed fit'], pricePaise: 219900, mrpPaise: 279900, stockLeft: 6, tryAtDoor: false, tone: 'sage', shopSlug: 'shop-lakshmi' },
  { image: 20, slug: 'prod-denim-jacket', title: 'Beige suede overshirt jacket', description: 'Relaxed beige suede jacket with a button front and patch pockets.', category: 'Jackets', fabric: 'Suede', occasion: 'farewell', gender: 'Men', occasions: ['farewell', 'party-tonight'], fitTags: ['Relaxed fit'], pricePaise: 259900, mrpPaise: 329900, stockLeft: 5, tryAtDoor: false, tone: 'sand', shopSlug: 'shop-urban' },
  { image: 4, slug: 'prod-sharara', title: 'Black floral embroidered kurta set', description: 'Black straight kurta with pink floral embroidery and matching trousers.', category: 'Ethnic sets', fabric: 'Cotton', occasion: 'engagement', gender: 'Women', occasions: ['engagement', 'festive-kurta'], fitTags: ['True to size'], pricePaise: 319900, mrpPaise: 429900, stockLeft: 4, tryAtDoor: false, tone: 'grey', shopSlug: 'shop-rang' },
  { image: 11, slug: 'prod-midi-dress', title: 'Sage floral embroidered tunic dress', description: 'Sage green tunic dress with rose floral embroidery and three-quarter sleeves.', category: 'Dresses', fabric: 'Cotton', occasion: 'party-tonight', gender: 'Women', occasions: ['party-tonight', 'farewell'], fitTags: ['Regular fit'], pricePaise: 159900, mrpPaise: 199900, stockLeft: 7, tryAtDoor: false, tone: 'sage', shopSlug: 'shop-meera' },
  { image: 1, slug: 'prod-black-organza-saree', title: 'Black embroidered organza saree', description: 'Black sheer organza saree with sequin embroidery and a scalloped border.', category: 'Sarees', fabric: 'Organza', occasion: 'party-tonight', gender: 'Women', occasions: ['party-tonight', 'engagement'], fitTags: ['Lightweight', 'Free size blouse piece'], pricePaise: 329900, mrpPaise: 429900, stockLeft: 4, tryAtDoor: true, tone: 'grey', shopSlug: 'shop-meera' },
  { image: 7, slug: 'prod-maroon-embroidered-kurta', title: 'Maroon embroidered kurta for men', description: 'Maroon short kurta with white floral thread work at the placket.', category: 'Kurtas', fabric: 'Cotton', occasion: 'festive-kurta', gender: 'Men', occasions: ['festive-kurta', 'engagement'], fitTags: ['Regular fit'], pricePaise: 149900, mrpPaise: 199900, stockLeft: 6, tryAtDoor: false, tone: 'rose', shopSlug: 'shop-lakshmi' },
  { image: 8, slug: 'prod-navy-anarkali-set', title: 'Navy block-print Anarkali dupatta set', description: 'Navy Anarkali with indigo block print and a woven bordered dupatta.', category: 'Ethnic sets', fabric: 'Cotton', occasion: 'festive-kurta', gender: 'Women', occasions: ['festive-kurta', 'party-tonight'], fitTags: ['Flared fit'], pricePaise: 249900, mrpPaise: 329900, stockLeft: 5, tryAtDoor: false, tone: 'sky', shopSlug: 'shop-rang' },
  { image: 9, slug: 'prod-beige-compass-kurta', title: 'Beige compass-print linen kurta', description: 'Beige short kurta with a compass motif and mandarin collar.', category: 'Kurtas', fabric: 'Linen', occasion: 'office', gender: 'Men', occasions: ['office', 'farewell'], fitTags: ['Relaxed fit'], pricePaise: 139900, mrpPaise: 189900, stockLeft: 7, tryAtDoor: false, tone: 'sand', shopSlug: 'shop-lakshmi' },
  { image: 10, slug: 'prod-magenta-floral-tunic', title: 'Magenta floral embroidered tunic', description: 'Magenta tunic with zari floral embroidery on the yoke and sleeves.', category: 'Tunics', fabric: 'Rayon', occasion: 'party-tonight', gender: 'Women', occasions: ['party-tonight', 'festive-kurta'], fitTags: ['Regular fit'], pricePaise: 119900, mrpPaise: 159900, stockLeft: 9, tryAtDoor: true, tone: 'rose', shopSlug: 'shop-kiran' },
  { image: 12, slug: 'prod-black-colourblock-hoodie', title: 'Black colourblock pullover hoodie', description: 'Black and charcoal hoodie with a kangaroo pocket and drawstring hood.', category: 'Hoodies', fabric: 'Fleece', occasion: 'farewell', gender: 'Unisex', occasions: ['farewell', 'office'], fitTags: ['Oversized'], pricePaise: 179900, mrpPaise: 249900, stockLeft: 8, tryAtDoor: false, tone: 'grey', shopSlug: 'shop-urban' },
  { image: 13, slug: 'prod-mustard-linen-kurta', title: 'Mustard yellow linen kurta', description: 'Mustard short kurta with a buttoned placket and roll-up sleeves.', category: 'Kurtas', fabric: 'Linen', occasion: 'office', gender: 'Men', occasions: ['office', 'festive-kurta'], fitTags: ['Regular fit'], pricePaise: 129900, mrpPaise: 179900, stockLeft: 6, tryAtDoor: false, tone: 'sand', shopSlug: 'shop-lakshmi' },
  { image: 14, slug: 'prod-peach-floral-kurta', title: 'Peach floral printed kurta for men', description: 'Peach long kurta with a fine floral print and mandarin collar.', category: 'Kurtas', fabric: 'Cotton', occasion: 'engagement', gender: 'Men', occasions: ['engagement', 'festive-kurta'], fitTags: ['Regular fit'], pricePaise: 159900, mrpPaise: 209900, stockLeft: 5, tryAtDoor: false, tone: 'rose', shopSlug: 'shop-lakshmi' },
  { image: 15, slug: 'prod-red-festive-kurta', title: 'Red embroidered festive kurta', description: 'Red straight kurta with gold embroidery and a printed hem border.', category: 'Kurtas', fabric: 'Rayon', occasion: 'festive-kurta', gender: 'Women', occasions: ['festive-kurta', 'engagement'], fitTags: ['Regular fit'], pricePaise: 229900, mrpPaise: 299900, stockLeft: 4, tryAtDoor: true, tone: 'rose', shopSlug: 'shop-kiran' },
  { image: 17, slug: 'prod-navy-pleated-shirt', title: 'Navy pleated casual shirt', description: 'Navy slim shirt with a concealed placket and fine front pleats.', category: 'Shirts', fabric: 'Cotton', occasion: 'office', gender: 'Men', occasions: ['office', 'party-tonight'], fitTags: ['Slim fit'], pricePaise: 149900, mrpPaise: 209900, stockLeft: 7, tryAtDoor: false, tone: 'sky', shopSlug: 'shop-urban' },
  { image: 18, slug: 'prod-pink-check-overshirt', title: 'Pink checked flannel overshirt', description: 'Rose and white check flannel overshirt with twin chest pockets.', category: 'Jackets', fabric: 'Flannel', occasion: 'farewell', gender: 'Unisex', occasions: ['farewell', 'office'], fitTags: ['Relaxed fit'], pricePaise: 189900, mrpPaise: 249900, stockLeft: 6, tryAtDoor: false, tone: 'rose', shopSlug: 'shop-urban' },
  { image: 19, slug: 'prod-brown-leather-jacket', title: 'Brown leather biker jacket', description: 'Brown faux-leather biker jacket with a zip front and lapel collar.', category: 'Jackets', fabric: 'Leather', occasion: 'party-tonight', gender: 'Men', occasions: ['party-tonight', 'farewell'], fitTags: ['Slim fit'], pricePaise: 349900, mrpPaise: 499900, stockLeft: 3, tryAtDoor: false, tone: 'sand', shopSlug: 'shop-urban' },
  { image: 21, slug: 'prod-lavender-peplum-top', title: 'Lavender floral peplum top', description: 'Lavender cap-sleeve peplum top with a floral print and square neckline.', category: 'Tops', fabric: 'Cotton', occasion: 'party-tonight', gender: 'Women', occasions: ['party-tonight', 'farewell'], fitTags: ['Regular fit'], pricePaise: 99900, mrpPaise: 139900, stockLeft: 10, tryAtDoor: false, tone: 'lilac', shopSlug: 'shop-meera' },
  { image: 22, slug: 'prod-blue-gingham-blouse', title: 'Blue gingham check blouse', description: 'Blue and white gingham blouse with a fitted waist and short sleeves.', category: 'Tops', fabric: 'Cotton', occasion: 'office', gender: 'Women', occasions: ['office', 'farewell'], fitTags: ['True to size'], pricePaise: 109900, mrpPaise: 149900, stockLeft: 9, tryAtDoor: false, tone: 'sky', shopSlug: 'shop-meera' },
  { image: 23, slug: 'prod-light-blue-poplin-shirt', title: 'Light blue oversized poplin shirt', description: 'Light blue cotton poplin shirt with a relaxed fit and button-down collar.', category: 'Shirts', fabric: 'Cotton', occasion: 'office', gender: 'Women', occasions: ['office', 'farewell'], fitTags: ['Oversized'], pricePaise: 139900, mrpPaise: 189900, stockLeft: 8, tryAtDoor: false, tone: 'sky', shopSlug: 'shop-urban' },
  { image: 24, slug: 'prod-navy-graphic-tee', title: 'Navy Los Angeles 32 graphic tee', description: 'Navy oversized jersey tee with a white 32 print and star motifs.', category: 'T-Shirts', fabric: 'Cotton', occasion: 'farewell', gender: 'Unisex', occasions: ['farewell', 'party-tonight'], fitTags: ['Oversized'], pricePaise: 89900, mrpPaise: 129900, stockLeft: 12, tryAtDoor: false, tone: 'sky', shopSlug: 'shop-urban' },
  { image: 25, slug: 'prod-pink-embroidered-tunic', title: 'Pink embroidered tunic top', description: 'Blush pink three-quarter sleeve tunic with eyelet embroidery.', category: 'Tops', fabric: 'Cotton', occasion: 'party-tonight', gender: 'Women', occasions: ['party-tonight', 'office'], fitTags: ['Relaxed fit'], pricePaise: 119900, mrpPaise: 159900, stockLeft: 9, tryAtDoor: false, tone: 'rose', shopSlug: 'shop-kiran' },
  { image: 26, slug: 'prod-colourblock-quarterzip', title: 'Colourblock quarter-zip sweater', description: 'Cream and maroon knitted pullover with a quarter-zip collar.', category: 'Sweaters', fabric: 'Knit', occasion: 'farewell', gender: 'Men', occasions: ['farewell', 'office'], fitTags: ['Regular fit'], pricePaise: 199900, mrpPaise: 269900, stockLeft: 5, tryAtDoor: false, tone: 'sand', shopSlug: 'shop-urban' },
  { image: 27, slug: 'prod-brown-overshirt', title: 'Brown cotton overshirt jacket', description: 'Dark brown cotton overshirt with twin flap pockets and white buttons.', category: 'Jackets', fabric: 'Cotton', occasion: 'farewell', gender: 'Men', occasions: ['farewell', 'office'], fitTags: ['Relaxed fit'], pricePaise: 229900, mrpPaise: 299900, stockLeft: 6, tryAtDoor: false, tone: 'sand', shopSlug: 'shop-urban' },
  { image: 28, slug: 'prod-grey-tailored-shirt', title: 'Grey tailored casual shirt', description: 'Grey slim shirt with a chest pocket and buttoned cuffs.', category: 'Shirts', fabric: 'Cotton', occasion: 'office', gender: 'Men', occasions: ['office', 'party-tonight'], fitTags: ['Slim fit'], pricePaise: 149900, mrpPaise: 199900, stockLeft: 8, tryAtDoor: false, tone: 'grey', shopSlug: 'shop-urban' },
];

const NAMESPACE = Buffer.from('6ba7b810-9dad-11d1-80b4-00c04fd430c8', 'hex');
function uuid5(label: string): string {
  const hash = createHash('sha1').update(NAMESPACE).update(`localfit:${label}`, 'utf8').digest();
  const bytes = Buffer.from(hash.subarray(0, 16));
  bytes[6] = ((bytes[6] ?? 0) & 0x0f) | 0x50;
  bytes[8] = ((bytes[8] ?? 0) & 0x3f) | 0x80;
  const hex = bytes.toString('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
function str(value: string): string {
  return `'${value.replace(/'/g, "''")}'`;
}
function arr(values: string[]): string {
  return `ARRAY[${values.map(str).join(', ')}]::text[]`;
}

const envSource = readFileSync('.env', 'utf8');
const url = envSource.match(/^VITE_SUPABASE_URL=(.+)$/m)?.[1]?.trim() ?? '';
const key = envSource.match(/^VITE_SUPABASE_PUBLISHABLE_KEY=(.+)$/m)?.[1]?.trim() ?? '';
if (!url || !key) throw new Error('Missing VITE_SUPABASE_URL or VITE_SUPABASE_PUBLISHABLE_KEY in .env');

const jpgDir = process.argv[2] ?? 'C:\\Users\\IRON_60\\AppData\\Local\\Temp\\opencode\\jpg';
const manifest = JSON.parse(readFileSync(`${jpgDir}/manifest.json`, 'utf8')) as Array<{
  image: number;
  file: string;
  width: number;
  height: number;
}>;

const sql: string[] = [
  '-- Generated by scripts/import-dressnow-photos.ts from images.docx',
  '-- 28 products, each named after the garment in its uploaded JPG.',
  '',
  'begin;',
  '',
];

async function main() {
  for (const entry of CATALOGUE) {
    const size = manifest.find((m) => m.image === entry.image);
    if (!size) throw new Error(`Missing manifest entry for image${entry.image}`);
    const fileName = `${entry.slug}.jpg`;
    const imageUrl = `${url}/storage/v1/object/public/product-photos/${fileName}`;
    const existing = await fetch(imageUrl, { method: 'HEAD' });
    if (existing.status !== 200) {
      const bytes = readFileSync(`${jpgDir}/${size.file}`);
      const upload = await fetch(`${url}/storage/v1/object/product-photos/${fileName}`, {
        method: 'POST',
        headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'image/jpeg' },
        body: bytes,
      });
      if (!upload.ok) throw new Error(`Upload ${fileName}: ${upload.status} ${await upload.text()}`);
    }
    const imagesJson = JSON.stringify([{ url: imageUrl, alt: entry.title, tone: entry.tone, width: size.width, height: size.height }]);
    const isExisting = Boolean(SLUG_TO_UUID[entry.slug]);
    const id = SLUG_TO_UUID[entry.slug] ?? uuid5(`product:${entry.slug}`);
    const shopId = SLUG_TO_UUID[entry.shopSlug];
    if (!shopId) throw new Error(`Missing shop slug ${entry.shopSlug}`);

    const cols = [
      `id = ${str(id)}`,
      `slug = ${str(entry.slug)}`,
      `shop_id = ${str(shopId)}`,
      `name = ${str(entry.title)}`,
      `description = ${str(entry.description)}`,
      `category = ${str(entry.category)}`,
      `try_at_door = ${entry.tryAtDoor}`,
      `active = true`,
      `fabric = ${str(entry.fabric)}`,
      `occasion = ${str(entry.occasion)}`,
      `gender = ${str(entry.gender)}`,
      `occasions = ${arr(entry.occasions)}`,
      `images = ${str(imagesJson)}::jsonb`,
      'rating = 4.5',
      'review_count = 42',
      `stock_left = ${entry.stockLeft}`,
      `stock_checked_at = '${new Date().toISOString()}'`,
      `try_at_door_eligible = ${entry.tryAtDoor}`,
      `fit_tags = ${arr(entry.fitTags)}`,
      `size_guide = '[]'::jsonb`,
      `authenticity_verified = true`,
      `image_url = ${str(imageUrl)}`,
      `image_alt = ${str(entry.title)}`,
      `image_tone = ${str(entry.tone)}`,
    ];
    sql.push(`insert into public.products (id, slug, shop_id, name, description, category, try_at_door, active, fabric, occasion, gender, occasions, images, rating, review_count, stock_left, stock_checked_at, try_at_door_eligible, fit_tags, size_guide, authenticity_verified, image_url, image_alt, image_tone)`);
    sql.push(`values (${cols.map((c) => c.slice(c.indexOf('=') + 2)).join(', ')})`);
    sql.push(`on conflict (id) do update set ${cols.filter((c) => !c.startsWith('id =') && !c.startsWith('size_guide =')).join(', ')};`);

    if (!isExisting) {
      const variantId = uuid5(`variant:${entry.slug}-free`);
      sql.push(`insert into public.variants (id, slug, product_id, size, colour, colour_hex, quantity, reserved_quantity, price_paise, mrp_paise, visible)`);
      sql.push(`values (${str(variantId)}, ${str(`${entry.slug}-free`)}, ${str(id)}, 'Free', 'As shown', '#CCCCCC', ${entry.stockLeft}, 0, ${entry.pricePaise}, ${entry.mrpPaise}, true)`);
      sql.push(`on conflict (id) do update set price_paise = excluded.price_paise, mrp_paise = excluded.mrp_paise, quantity = excluded.quantity;`);
    }
    sql.push('');

    console.log(`image${entry.image} -> ${entry.slug}.jpg (${entry.title})`);
  }
  sql.push('commit;', '');
  writeFileSync('supabase/photo-catalogue.sql', sql.join('\n'), 'utf8');
  console.log('Wrote supabase/photo-catalogue.sql');
}

void main();
