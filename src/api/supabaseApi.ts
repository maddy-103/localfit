import type {
  Api,
  Image as ApiImage,
  ImageTone,
  Product,
  Shop,
  Variant,
} from './types';
import { mockApi } from './mock';
import { getSupabaseClient } from './supabaseClient';
import { toFrontendId } from './supabaseIds';

/**
 * Transitional Supabase adapter.
 *
 * Catalogue reads (shops, products, variants, photos) come live from the user's
 * Supabase tables; every other Api method still delegates to mockApi until the
 * remaining tables are populated. Screens only import `api` from `client.ts`.
 */
interface ShopRow {
  id: string;
  slug?: string | null;
  name: string;
  address?: string | null;
  area?: string | null;
  city?: string | null;
  phone?: string | null;
  distance_km?: number | null;
  lat?: number | null;
  lng?: number | null;
  eta_min?: number[] | null;
  rating?: number | null;
  review_count?: number | null;
  verified?: boolean | null;
  try_at_door?: boolean | null;
  service_radius_km?: number | null;
  hours?: string | null;
  categories?: string[] | null;
  image_url?: string | null;
  image_alt?: string | null;
  image_tone?: string | null;
}

interface VariantRow {
  id: string;
  slug?: string | null;
  product_id: string;
  size: string;
  colour: string;
  colour_hex?: string | null;
  quantity?: number | null;
  reserved_quantity?: number | null;
  price_paise: number;
  mrp_paise: number;
  visible?: boolean | null;
}

interface ProductRow {
  id: string;
  slug?: string | null;
  shop_id: string;
  name: string;
  description?: string | null;
  category?: string | null;
  occasions?: string[] | null;
  occasion?: string | null;
  images?: ApiImage[] | null;
  rating?: number | null;
  review_count?: number | null;
  stock_left?: number | null;
  stock_checked_at?: string | null;
  try_at_door_eligible?: boolean | null;
  try_at_door?: boolean | null;
  fit_tags?: string[] | null;
  size_guide?: Product['sizeGuide'] | null;
  authenticity_verified?: boolean | null;
  image_url?: string | null;
  image_alt?: string | null;
  image_tone?: string | null;
}

interface ProductImageRow {
  product_id: string;
  url?: string | null;
  alt?: string | null;
  tone?: string | null;
  width?: number | null;
  height?: number | null;
  position?: number | null;
}

const TONES: ImageTone[] = ['sand', 'rose', 'sage', 'sky', 'lilac', 'grey'];

function toneOf(value?: string | null): ImageTone {
  return TONES.includes(value as ImageTone) ? (value as ImageTone) : 'grey';
}

function mapShop(row: ShopRow): Shop {
  return {
    id: toFrontendId(row.slug ?? row.id),
    name: row.name,
    area: row.area ?? '',
    city: row.city ?? '',
    phone: row.phone ?? '',
    distanceKm: row.distance_km ?? 0,
    lat: row.lat ?? 0,
    lng: row.lng ?? 0,
    etaMin: [row.eta_min?.[0] ?? 45, row.eta_min?.[1] ?? 60],
    rating: row.rating ?? 0,
    reviewCount: row.review_count ?? 0,
    verified: row.verified ?? false,
    tryAtDoor: row.try_at_door ?? false,
    serviceRadiusKm: row.service_radius_km ?? 6,
    hours: row.hours ?? '',
    categories: row.categories ?? [],
    image: {
      url: row.image_url ?? null,
      alt: row.image_alt ?? row.name,
      tone: toneOf(row.image_tone),
      width: 800,
      height: 800,
    },
  };
}

function mapVariant(row: VariantRow): Variant {
  return {
    id: toFrontendId(row.slug ?? row.id),
    size: row.size,
    colour: row.colour,
    colourHex: row.colour_hex ?? '#CCCCCC',
    quantity: row.quantity ?? 0,
    reservedQuantity: row.reserved_quantity ?? 0,
    pricePaise: row.price_paise,
    mrpPaise: row.mrp_paise,
    visible: row.visible ?? true,
  };
}

async function fetchTable<T>(table: string, columns: string): Promise<T[]> {
  const client = getSupabaseClient();
  if (!client) return [];
  const { data, error } = await client.from(table).select(columns);
  if (error) {
    // Before setup-and-seed.sql is run, product_images does not exist yet.
    if (table === 'product_images' && error.code === '42P01') return [];
    throw new Error(`Supabase ${table}: ${error.message}`);
  }
  return (data ?? []) as T[];
}

function mapProduct(
  row: ProductRow,
  variants: VariantRow[],
  images: ProductImageRow[],
  shopIds: Map<string, string>,
): Product {
  const placeholders = Array.isArray(row.images) ? row.images : [];
  const uploaded: ApiImage[] = images
    .filter((img) => Boolean(img.url))
    .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
    .map((img) => ({
      url: img.url ?? null,
      alt: img.alt ?? row.name,
      tone: toneOf(img.tone),
      width: img.width ?? 800,
      height: img.height ?? 800,
    }));
  if (row.image_url && !uploaded.some((img) => img.url === row.image_url)) {
    uploaded.unshift({
      url: row.image_url,
      alt: row.image_alt ?? row.name,
      tone: toneOf(row.image_tone),
      width: 800,
      height: 800,
    });
  }
  const allImages = [...uploaded, ...placeholders];

  return {
    id: toFrontendId(row.slug ?? row.id),
    shopId: shopIds.get(row.shop_id) ?? toFrontendId(row.shop_id),
    title: row.name,
    description: row.description ?? '',
    category: row.category ?? '',
    occasions: row.occasions ?? (row.occasion ? [row.occasion] : []),
    images: allImages.length > 0 ? allImages : [
      { url: row.image_url ?? null, alt: row.image_alt ?? row.name, tone: toneOf(row.image_tone), width: 800, height: 800 },
    ],
    rating: row.rating ?? 0,
    reviewCount: row.review_count ?? 0,
    stockLeft: row.stock_left ?? variants.reduce((sum, v) => sum + (v.quantity ?? 0), 0),
    stockCheckedAt: row.stock_checked_at ?? new Date(0).toISOString(),
    tryAtDoorEligible: row.try_at_door_eligible ?? row.try_at_door ?? false,
    fitTags: row.fit_tags ?? [],
    sizeGuide: row.size_guide ?? [],
    variants: variants.map(mapVariant),
    authenticityVerified: row.authenticity_verified ?? false,
  };
}

async function loadCatalog(): Promise<{ shops: Shop[]; products: Product[] }> {
  const [shopRows, productRows, variantRows, imageRows] = await Promise.all([
    fetchTable<ShopRow>('shops', '*'),
    fetchTable<ProductRow>('products', '*'),
    fetchTable<VariantRow>('variants', '*'),
    fetchTable<ProductImageRow>('product_images', '*'),
  ]);
  const shops = shopRows.map(mapShop);
  const shopIds = new Map<string, string>();
  shopRows.forEach((row, index) => {
    shopIds.set(row.id, shops[index]?.id ?? row.id);
  });
  const variantsByProduct = new Map<string, VariantRow[]>();
  variantRows.forEach((v) => {
    const list = variantsByProduct.get(v.product_id) ?? [];
    list.push(v);
    variantsByProduct.set(v.product_id, list);
  });
  const imagesByProduct = new Map<string, ProductImageRow[]>();
  imageRows.forEach((img) => {
    const list = imagesByProduct.get(img.product_id) ?? [];
    list.push(img);
    imagesByProduct.set(img.product_id, list);
  });
  const products = productRows.map((row) =>
    mapProduct(row, variantsByProduct.get(row.id) ?? [], imagesByProduct.get(row.id) ?? [], shopIds),
  );
  return { shops, products };
}

const catalogApi: Pick<Api, 'listProducts' | 'getProduct' | 'listShops' | 'getShop' | 'subscribe'> = {
  async listProducts(params) {
    const { products } = await loadCatalog();
    return products.filter((p) => {
      if (params?.occasion && !p.occasions.includes(params.occasion)) return false;
      if (params?.shopId && p.shopId !== params.shopId) return false;
      if (params?.q) {
        const q = params.q.toLowerCase();
        const haystack = `${p.title} ${p.description} ${p.category}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  },
  async getProduct(id) {
    const { products } = await loadCatalog();
    return products.find((p) => p.id === id) ?? null;
  },
  async listShops() {
    const { shops } = await loadCatalog();
    return shops;
  },
  async getShop(id) {
    const { shops } = await loadCatalog();
    return shops.find((s) => s.id === id) ?? null;
  },
  subscribe(topic, callback) {
    if (topic !== 'inventory') return mockApi.subscribe(topic, callback);
    const client = getSupabaseClient();
    if (!client) return mockApi.subscribe(topic, callback);
    const channel = client
      .channel('localfit-inventory')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'products' }, callback)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'variants' }, callback)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'product_images' }, callback)
      .subscribe();
    return () => {
      void client.removeChannel(channel);
    };
  },
};

export const supabaseApi: Api = {
  ...mockApi,
  ...catalogApi,
};
