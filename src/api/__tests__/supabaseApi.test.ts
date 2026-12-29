import { beforeEach, describe, expect, it, vi } from 'vitest';

const tables: Record<string, Record<string, unknown>[]> = {
  shops: [],
  products: [],
  variants: [],
  product_images: [],
};

const subscribeMock = vi.fn(() => ({}));
const on = vi.fn(function onHandler() {
  return { on, subscribe: subscribeMock };
});
const removeChannel = vi.fn();

vi.mock('../supabaseClient', () => ({
  getSupabaseClient: () => ({
    from: (table: string) => ({
      select: async () => ({ data: tables[table] ?? [], error: null }),
    }),
    channel: () => ({ on }),
    removeChannel,
  }),
  uploadProductPhoto: vi.fn(async () => 'https://example.supabase.co/storage/v1/object/public/product-photos/p.jpg'),
}));

import { supabaseApi } from '../supabaseApi';

beforeEach(() => {
  tables.shops = [
    {
      id: '11111111-1111-4111-8111-111111111111',
      slug: 'shop-kiran',
      name: 'Kiran Silks',
      area: 'Civil Lines',
      city: 'Raipur',
      phone: '+91 98450 11221',
      distance_km: 2.1,
      lat: 12.9784,
      lng: 77.6408,
      eta_min: [45, 60],
      rating: 4.6,
      review_count: 318,
      verified: true,
      try_at_door: true,
      service_radius_km: 6,
      hours: '10:00–21:00',
      categories: ['Kurtas'],
      image_tone: 'sand',
    },
  ];
  tables.products = [
    {
      id: '22222222-2222-4222-8222-222222222222',
      slug: 'prod-kurta-set',
      shop_id: '11111111-1111-4111-8111-111111111111',
      name: 'Handblock cotton kurta set',
      description: 'Ivory cotton kurta with matching pants.',
      category: 'Kurta sets',
      occasions: ['party-tonight'],
      images: [{ url: null, alt: 'Ivory kurta', tone: 'sand', width: 800, height: 800 }],
      rating: 4.6,
      review_count: 128,
      stock_left: 3,
      stock_checked_at: '2026-11-16T09:40:00.000Z',
      try_at_door_eligible: true,
      fit_tags: ['Regular fit'],
      size_guide: [],
      authenticity_verified: true,
      image_url: null,
      image_alt: 'Ivory kurta',
      image_tone: 'sand',
    },
  ];
  tables.variants = [
    {
      id: '33333333-3333-4333-8333-333333333333',
      slug: 'var-kurta-m',
      product_id: '22222222-2222-4222-8222-222222222222',
      size: 'M',
      colour: 'Ivory',
      colour_hex: '#EFE6D8',
      quantity: 3,
      reserved_quantity: 1,
      price_paise: 189900,
      mrp_paise: 249900,
      visible: true,
    },
  ];
  tables.product_images = [];
  on.mockClear();
  subscribeMock.mockClear();
  removeChannel.mockClear();
});

describe('supabase catalogue adapter', () => {
  it('maps Supabase rows to frontend shops, products and variants', async () => {
    const [shop] = await supabaseApi.listShops();
    expect(shop?.id).toBe('shop-kiran');
    expect(shop?.etaMin).toEqual([45, 60]);
    expect(shop?.image).toMatchObject({ url: null, tone: 'sand' });

    const [product] = await supabaseApi.listProducts({ occasion: 'party-tonight' });
    expect(product?.id).toBe('prod-kurta-set');
    expect(product?.shopId).toBe('shop-kiran');
    expect(product?.title).toBe('Handblock cotton kurta set');
    expect(product?.tryAtDoorEligible).toBe(true);
    expect(product?.variants[0]).toMatchObject({
      id: 'var-kurta-m',
      quantity: 3,
      reservedQuantity: 1,
      pricePaise: 189900,
    });
  });

  it('shows an uploaded photo URL as the first product image', async () => {
    tables.product_images = [
      {
        product_id: '22222222-2222-4222-8222-222222222222',
        url: 'https://hhxuljwqtobbsafigumx.supabase.co/storage/v1/object/public/product-photos/kurta.jpg',
        alt: 'Kurta front view',
        tone: 'sand',
        position: 0,
      },
    ];

    const product = await supabaseApi.getProduct('prod-kurta-set');
    expect(product?.images[0]?.url).toContain('/product-photos/kurta.jpg');
    expect(product?.images[1]?.url).toBeNull();
  });

  it('uses products.image_url when no product_images row exists', async () => {
    const first = tables.products?.[0];
    if (first) first.image_url = 'https://example.com/photo.jpg';

    const product = await supabaseApi.getProduct('prod-kurta-set');
    expect(product?.images[0]?.url).toBe('https://example.com/photo.jpg');
  });

  it('subscribes to Supabase Realtime for inventory changes', () => {
    const off = supabaseApi.subscribe('inventory', vi.fn());
    expect(on).toHaveBeenCalledTimes(3);
    expect(subscribeMock).toHaveBeenCalledTimes(1);
    off();
    expect(removeChannel).toHaveBeenCalledTimes(1);
  });
});
