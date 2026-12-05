import type {
  BusinessCategoryId,
  CatalogShippingOptionConfig,
  CourierBillingMode,
  CourierBillingPolicy,
  CourierEstimatorConfig,
  CourierFeeLabelMode,
  CourierServiceConfig,
  CourierServiceId,
  StoreLocationConfig,
} from '../types/builder';

export interface StoreLocationContextMeta {
  title: string;
  subtitle: string;
  pinLabel: string;
  defaultFeeLabel: 'Ongkir' | 'Biaya Transport';
  localCourierLabel: string;
  localCourierSubtitle: string;
}

export function getStoreLocationMeta(
  category?: BusinessCategoryId
): StoreLocationContextMeta {
  switch (category) {
    case 'fnb':
      return {
        title: 'Titik Lokasi Dapur / Outlet',
        subtitle:
          'Digunakan untuk menghitung jarak rute, estimasi ongkir antar makanan, dan titik jemput kurir instan.',
        pinLabel: 'Lokasi Dapur / Outlet',
        defaultFeeLabel: 'Ongkir',
        localCourierLabel: 'Kurir Outlet / Antar Sendiri',
        localCourierSubtitle: 'Diantar langsung oleh kurir outlet',
      };
    case 'produk_jasa':
    case 'produk_layanan':
      return {
        title: 'Titik Basecamp / Workshop',
        subtitle:
          'Digunakan untuk menghitung jarak kunjungan dan estimasi biaya transport teknisi/petugas ke lokasi pelanggan.',
        pinLabel: 'Basecamp / Workshop',
        defaultFeeLabel: 'Biaya Transport',
        localCourierLabel: 'Petugas / Teknisi Sendiri',
        localCourierSubtitle: 'Kunjungan langsung dari basecamp',
      };
    case 'produk_pelatihan':
      return {
        title: 'Titik Lokasi Studio / Tempat Pelatihan',
        subtitle:
          'Opsional — digunakan jika ada pengiriman modul fisik atau kunjungan trainer ke lokasi peserta.',
        pinLabel: 'Lokasi Pelatihan',
        defaultFeeLabel: 'Biaya Transport',
        localCourierLabel: 'Kurir / Transport Internal',
        localCourierSubtitle: 'Pengiriman modul atau kunjungan langsung',
      };
    case 'produk_digital':
      return {
        title: 'Titik Lokasi Usaha (Opsional)',
        subtitle:
          'Opsional — aktifkan jika sewaktu-waktu mengirim paket fisik, merchandise, atau kunjungan klien.',
        pinLabel: 'Lokasi Usaha',
        defaultFeeLabel: 'Ongkir',
        localCourierLabel: 'Kurir Internal',
        localCourierSubtitle: 'Pengiriman langsung dari lokasi usaha',
      };
    case 'belanja_fisik':
    default:
      return {
        title: 'Titik Lokasi Toko',
        subtitle:
          'Digunakan untuk menghitung jarak rute, estimasi ongkir kurir instan (GoSend, Grab, Maxim), dan titik jemput.',
        pinLabel: 'Lokasi Toko Penjual',
        defaultFeeLabel: 'Ongkir',
        localCourierLabel: 'Kurir Toko / Antar Sendiri',
        localCourierSubtitle: 'Diantar langsung oleh kurir toko',
      };
  }
}

export function resolveCourierFeeLabel(
  mode: CourierFeeLabelMode | undefined,
  businessCategory?: BusinessCategoryId
): 'Ongkir' | 'Biaya Transport' {
  if (mode === 'ongkir') return 'Ongkir';
  if (mode === 'biaya_transport') return 'Biaya Transport';
  return getStoreLocationMeta(businessCategory).defaultFeeLabel;
}

export function createDefaultCourierServices(
  businessCategory?: BusinessCategoryId
): CourierServiceConfig[] {
  const meta = getStoreLocationMeta(businessCategory);
  return [
    {
      id: 'kurir_toko',
      enabled: true,
      label: meta.localCourierLabel,
      subtitle: meta.localCourierSubtitle,
      baseFare: 8000,
      baseKm: 2,
      perKmFare: 2500,
      maxDistanceKm: 15,
      freeShippingMinSubtotal: 0,
      localWhatsappPhone: '',
    },
    {
      id: 'maxim',
      enabled: true,
      label: 'Maxim Delivery (Bike)',
      subtitle: 'Estimasi paling hemat',
      baseFare: 8900,
      baseKm: 2,
      perKmFare: 2200,
      maxDistanceKm: 30,
    },
    {
      id: 'grab',
      enabled: true,
      label: 'GrabExpress Instant',
      subtitle: 'Pengiriman cepat motor',
      baseFare: 12000,
      baseKm: 2,
      perKmFare: 2800,
      maxDistanceKm: 30,
    },
    {
      id: 'gosend',
      enabled: true,
      label: 'GoSend Instant',
      subtitle: 'Pengiriman cepat motor',
      baseFare: 13000,
      baseKm: 2,
      perKmFare: 3000,
      maxDistanceKm: 30,
    },
  ];
}

export function createDefaultCourierEstimatorConfig(
  businessCategory?: BusinessCategoryId,
  enabled = false
): CourierEstimatorConfig {
  return {
    enabled,
    feeLabelMode: 'auto',
    bufferPercent: 10,
    billingPolicy: 'buyer_choice',
    allowedBuyerBillingModes: ['seller_billed', 'seller_cod', 'buyer_self'],
    services: createDefaultCourierServices(businessCategory),
  };
}

export function resolveCourierEstimatorConfig(
  opt?: Pick<CatalogShippingOptionConfig, 'courierEstimator'>,
  businessCategory?: BusinessCategoryId
): CourierEstimatorConfig {
  const defaults = createDefaultCourierEstimatorConfig(businessCategory, false);
  const raw = opt?.courierEstimator;
  if (!raw) return defaults;

  const byId = new Map<CourierServiceId, CourierServiceConfig>();
  defaults.services.forEach((svc) => byId.set(svc.id, { ...svc }));

  const mergedServices: CourierServiceConfig[] = defaults.services.map((defSvc) => {
    const savedSvc = Array.isArray(raw.services)
      ? raw.services.find((s) => s && s.id === defSvc.id)
      : undefined;
    if (!savedSvc) return defSvc;
    return {
      ...defSvc,
      ...savedSvc,
      id: defSvc.id,
      enabled: savedSvc.enabled !== false,
      label:
        typeof savedSvc.label === 'string' && savedSvc.label.trim()
          ? savedSvc.label
          : defSvc.label,
      subtitle:
        typeof savedSvc.subtitle === 'string' ? savedSvc.subtitle : defSvc.subtitle,
      baseFare:
        typeof savedSvc.baseFare === 'number' && Number.isFinite(savedSvc.baseFare)
          ? Math.max(0, Math.round(savedSvc.baseFare))
          : defSvc.baseFare,
      baseKm:
        typeof savedSvc.baseKm === 'number' && Number.isFinite(savedSvc.baseKm)
          ? Math.max(0, Math.min(50, savedSvc.baseKm))
          : defSvc.baseKm,
      perKmFare:
        typeof savedSvc.perKmFare === 'number' && Number.isFinite(savedSvc.perKmFare)
          ? Math.max(0, Math.round(savedSvc.perKmFare))
          : defSvc.perKmFare,
      maxDistanceKm:
        typeof savedSvc.maxDistanceKm === 'number' && Number.isFinite(savedSvc.maxDistanceKm)
          ? Math.max(0, Math.round(savedSvc.maxDistanceKm))
          : defSvc.maxDistanceKm,
      freeShippingMinSubtotal:
        typeof savedSvc.freeShippingMinSubtotal === 'number' &&
        Number.isFinite(savedSvc.freeShippingMinSubtotal)
          ? Math.max(0, Math.round(savedSvc.freeShippingMinSubtotal))
          : defSvc.freeShippingMinSubtotal,
      localWhatsappPhone:
        typeof savedSvc.localWhatsappPhone === 'string'
          ? savedSvc.localWhatsappPhone
          : defSvc.localWhatsappPhone,
    };
  });

  const validModes: CourierBillingMode[] = ['seller_billed', 'seller_cod', 'buyer_self'];
  const allowedBuyerBillingModes = Array.isArray(raw.allowedBuyerBillingModes)
    ? raw.allowedBuyerBillingModes.filter((m): m is CourierBillingMode =>
        validModes.includes(m as CourierBillingMode)
      )
    : defaults.allowedBuyerBillingModes!;

  const billingPolicy: CourierBillingPolicy =
    raw.billingPolicy === 'seller_billed' ||
    raw.billingPolicy === 'seller_cod' ||
    raw.billingPolicy === 'buyer_self' ||
    raw.billingPolicy === 'buyer_choice'
      ? raw.billingPolicy
      : defaults.billingPolicy!;

  return {
    enabled: Boolean(raw.enabled),
    feeLabelMode:
      raw.feeLabelMode === 'ongkir' ||
      raw.feeLabelMode === 'biaya_transport' ||
      raw.feeLabelMode === 'auto'
        ? raw.feeLabelMode
        : 'auto',
    bufferPercent:
      typeof raw.bufferPercent === 'number' && Number.isFinite(raw.bufferPercent)
        ? Math.max(0, Math.min(50, Math.round(raw.bufferPercent)))
        : 10,
    billingPolicy,
    allowedBuyerBillingModes:
      allowedBuyerBillingModes.length > 0 ? allowedBuyerBillingModes : ['seller_billed', 'seller_cod'],
    services: mergedServices,
  };
}

export function getBillingModeMeta(
  mode: CourierBillingMode,
  feeLabel: 'Ongkir' | 'Biaya Transport' = 'Ongkir'
): {
  shortLabel: string;
  buyerTitle: string;
  buyerDesc: string;
  waLabel: string;
  includeInTotal: boolean;
} {
  const lower = feeLabel.toLowerCase();
  if (mode === 'seller_billed') {
    return {
      shortLabel: `Dipesankan Penjual · Masuk Tagihan`,
      buyerTitle: `Dipesankan penjual (masuk tagihan)`,
      buyerDesc: `Estimasi ${lower} ditambahkan ke Total Estimasi & dikonfirmasi admin.`,
      waLabel: `Dipesankan penjual (masuk tagihan, konfirmasi admin)`,
      includeInTotal: true,
    };
  }
  if (mode === 'seller_cod') {
    return {
      shortLabel: `Dipesankan Penjual · Bayar ke Kurir`,
      buyerTitle: `Dipesankan penjual (bayar ke kurir/petugas)`,
      buyerDesc: `Estimasi ${lower} tidak masuk tagihan produk — dibayar langsung di tempat.`,
      waLabel: `Dipesankan penjual (bayar langsung ke kurir/petugas)`,
      includeInTotal: false,
    };
  }
  return {
    shortLabel: `Pembeli Pesan Sendiri`,
    buyerTitle: `Saya pesan kurir sendiri`,
    buyerDesc: `Estimasi ${lower} hanya sebagai panduan biaya — tidak masuk tagihan produk.`,
    waLabel: `Pembeli pesan kurir sendiri (tidak masuk tagihan)`,
    includeInTotal: false,
  };
}

export function resolveEffectiveBillingMode(
  cfg: CourierEstimatorConfig,
  buyerPicked?: CourierBillingMode
): CourierBillingMode {
  if (cfg.billingPolicy && cfg.billingPolicy !== 'buyer_choice') {
    return cfg.billingPolicy;
  }
  const allowed =
    cfg.allowedBuyerBillingModes && cfg.allowedBuyerBillingModes.length > 0
      ? cfg.allowedBuyerBillingModes
      : (['seller_billed', 'seller_cod', 'buyer_self'] as CourierBillingMode[]);
  if (buyerPicked && allowed.includes(buyerPicked)) return buyerPicked;
  return allowed[0];
}

export function formatRpCourier(amount: number): string {
  const safe = Math.max(0, Math.round(amount));
  return 'Rp ' + safe.toLocaleString('id-ID');
}

/**
 * Parse coordinates from raw "lat, lng" string OR Google Maps URLs
 * Supports:
 *  - "-2.9909, 104.7644"
 *  - "https://maps.google.com/?q=-2.9909,104.7644"
 *  - "https://www.google.com/maps/@-2.9909,104.7644,17z"
 *  - "https://www.google.com/maps/place/.../data=...!3d-2.9909!4d104.7644"
 */
export function parseCoordinateInput(raw: string): { lat: number; lng: number } | null {
  const text = (raw || '').trim();
  if (!text) return null;

  const decoded = (() => {
    try {
      return decodeURIComponent(text);
    } catch {
      return text;
    }
  })();

  const patterns: RegExp[] = [
    /!3d(-?\d{1,2}\.\d{3,})!4d(-?\d{1,3}\.\d{3,})/,
    /[?&](?:q|ll|query|destination|origin|center)=(-?\d{1,2}\.\d{3,})[,\s]+(-?\d{1,3}\.\d{3,})/,
    /\/maps\/(?:search|place|dir)\/[^/?#]*?(-?\d{1,2}\.\d{3,})[,\s]+(-?\d{1,3}\.\d{3,})/,
    /@(-?\d{1,2}\.\d{3,}),\s*(-?\d{1,3}\.\d{3,})/,
    /(?:^|[\s(,])(-?\d{1,2}\.\d{3,})\s*[,;\s]\s*(-?\d{1,3}\.\d{3,})(?:$|[\s),])/,
  ];

  for (const candidate of [decoded, text]) {
    for (const re of patterns) {
      const m = candidate.match(re);
      if (m) {
        const lat = parseFloat(m[1]);
        const lng = parseFloat(m[2]);
        if (
          Number.isFinite(lat) &&
          Number.isFinite(lng) &&
          lat >= -90 &&
          lat <= 90 &&
          lng >= -180 &&
          lng <= 180 &&
          !(lat === 0 && lng === 0)
        ) {
          return { lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) };
        }
      }
    }
  }
  return null;
}

export function extractGoogleMapsPlaceName(raw: string): string | undefined {
  const m = (raw || '').match(/\/maps\/place\/([^/?#@]+)/i);
  if (!m || !m[1]) return undefined;
  try {
    const cleaned = decodeURIComponent(m[1].replace(/\+/g, ' '))
      .replace(/[<>\r\n\t]+/g, ' ')
      .replace(/\s{2,}/g, ' ')
      .trim()
      .slice(0, 180);
    if (!cleaned || /^-?\d{1,2}\.\d+,\s*-?\d{1,3}\.\d+$/.test(cleaned)) return undefined;
    return cleaned;
  } catch {
    return undefined;
  }
}

export function extractGoogleMapsUrl(raw: string): string | null {
  const input = raw || '';
  const withScheme = input.match(
    /https?:\/\/(?:maps\.app\.goo\.gl|goo\.gl\/maps|g\.page|share\.google|(?:www\.|maps\.)?google\.(?:com|co\.id)(?:\/maps)?)[^\s"'<>]*/i
  );
  if (withScheme) {
    return withScheme[0].replace(/[),.;]+$/, '');
  }
  const bare = input.match(
    /\b(?:maps\.app\.goo\.gl|goo\.gl\/maps|g\.page|share\.google|(?:www\.|maps\.)?google\.(?:com|co\.id)\/maps)\/[^\s"'<>]+/i
  );
  if (bare) {
    return `https://${bare[0].replace(/[),.;]+$/, '')}`;
  }
  return null;
}

export async function resolveGoogleMapsInput(
  raw: string
): Promise<
  | { ok: true; lat: number; lng: number; placeName?: string }
  | { ok: false; error: string }
> {
  const cleaned = (raw || '').trim();
  if (!cleaned) {
    return { ok: false, error: 'Tempel link Google Maps atau koordinat terlebih dahulu.' };
  }

  const local = parseCoordinateInput(cleaned);
  if (local) {
    const placeName = extractGoogleMapsPlaceName(cleaned);
    return { ok: true, lat: local.lat, lng: local.lng, ...(placeName ? { placeName } : {}) };
  }

  const gmapsUrl = extractGoogleMapsUrl(cleaned);
  if (!gmapsUrl) {
    return {
      ok: false,
      error:
        'Format belum terbaca. Tempel link Google Maps (maps.app.goo.gl / maps.google.com) atau koordinat seperti -2.935985, 104.746559.',
    };
  }

  try {
    const res = await fetch('/api/resolve-gmaps-link', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ input: gmapsUrl }),
    });
    const data = await res.json().catch(() => null);
    if (
      res.ok &&
      data?.ok &&
      typeof data.lat === 'number' &&
      typeof data.lng === 'number' &&
      Number.isFinite(data.lat) &&
      Number.isFinite(data.lng)
    ) {
      return {
        ok: true,
        lat: data.lat,
        lng: data.lng,
        ...(typeof data.placeName === 'string' && data.placeName.trim()
          ? { placeName: data.placeName.trim() }
          : {}),
      };
    }
    return {
      ok: false,
      error:
        data?.error ||
        'Gagal membaca titik dari link Google Maps tersebut. Coba salin koordinatnya atau cari nama jalan.',
    };
  } catch {
    return {
      ok: false,
      error:
        'Link pendek Google Maps tidak bisa diuraikan sekarang. Buka link di browser lalu salin URL lengkap atau koordinatnya.',
    };
  }
}

export function hasValidStoreCoordinates(loc?: StoreLocationConfig): boolean {
  return Boolean(
    loc &&
      typeof loc.lat === 'number' &&
      typeof loc.lng === 'number' &&
      Number.isFinite(loc.lat) &&
      Number.isFinite(loc.lng) &&
      loc.lat >= -90 &&
      loc.lat <= 90 &&
      loc.lng >= -180 &&
      loc.lng <= 180
  );
}

export const DEFAULT_FALLBACK_STORE_COORDS = {
  lat: -6.2088,
  lng: 106.8456,
};

export function haversineDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export interface RouteCalculationResult {
  rawKm: number;
  bufferedKm: number;
  billedKm: number;
  durationMinutes?: number;
  source: 'osrm' | 'haversine_fallback';
  /** Array of [lat, lng] pairs for Leaflet Polyline */
  polylineCoords: [number, number][];
}

export async function calculateCourierRoute(
  storeLat: number,
  storeLng: number,
  buyerLat: number,
  buyerLng: number,
  bufferPercent = 10
): Promise<RouteCalculationResult> {
  const factor = 1 + Math.max(0, bufferPercent) / 100;
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 7500);

  try {
    const url = `https://router.project-osrm.org/route/v1/driving/${storeLng},${storeLat};${buyerLng},${buyerLat}?overview=full&geometries=geojson`;
    const res = await fetch(url, { signal: controller.signal });
    window.clearTimeout(timer);
    if (!res.ok) throw new Error('OSRM status ' + res.status);
    const data = await res.json();
    if (data?.routes && data.routes.length > 0) {
      const route = data.routes[0];
      const rawKm = Math.max(0.1, (route.distance || 0) / 1000);
      const bufferedKm = rawKm * factor;
      const billedKm = Math.max(1, Math.ceil(bufferedKm));
      const durationMinutes =
        typeof route.duration === 'number' && route.duration > 0
          ? Math.max(3, Math.round(route.duration / 60))
          : undefined;
      const coords: [number, number][] = Array.isArray(route.geometry?.coordinates)
        ? route.geometry.coordinates.map((pt: [number, number]) => [pt[1], pt[0]])
        : [
            [storeLat, storeLng],
            [buyerLat, buyerLng],
          ];
      return {
        rawKm,
        bufferedKm,
        billedKm,
        durationMinutes,
        source: 'osrm',
        polylineCoords: coords,
      };
    }
  } catch {
    window.clearTimeout(timer);
  }

  // Fallback: Haversine straight distance * 1.35 road approximation
  const straightKm = haversineDistanceKm(storeLat, storeLng, buyerLat, buyerLng);
  const rawKm = Math.max(0.2, straightKm * 1.35);
  const bufferedKm = rawKm * factor;
  const billedKm = Math.max(1, Math.ceil(bufferedKm));
  return {
    rawKm,
    bufferedKm,
    billedKm,
    source: 'haversine_fallback',
    polylineCoords: [
      [storeLat, storeLng],
      [buyerLat, buyerLng],
    ],
  };
}

export async function reverseGeocodeOsm(lat: number, lng: number): Promise<string> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 6000);
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
      String(lat)
    )}&lon=${encodeURIComponent(String(lng))}&accept-language=id`;
    const res = await fetch(url, { signal: controller.signal });
    window.clearTimeout(timer);
    if (!res.ok) throw new Error('Nominatim error');
    const data = await res.json();
    if (typeof data?.display_name === 'string' && data.display_name.trim()) {
      return data.display_name.trim();
    }
  } catch {
    window.clearTimeout(timer);
  }
  return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
}

export interface NominatimPlaceSuggestion {
  displayName: string;
  lat: number;
  lng: number;
}

export async function searchAddressOsm(query: string): Promise<NominatimPlaceSuggestion[]> {
  const q = (query || '').trim();
  if (q.length < 3) return [];
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 6000);
  try {
    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(
      q
    )}&countrycodes=id&limit=5&accept-language=id`;
    const res = await fetch(url, { signal: controller.signal });
    window.clearTimeout(timer);
    if (!res.ok) return [];
    const arr = await res.json();
    if (!Array.isArray(arr)) return [];
    return arr
      .map((item: any) => ({
        displayName: String(item.display_name || ''),
        lat: parseFloat(item.lat),
        lng: parseFloat(item.lon),
      }))
      .filter((p) => p.displayName && Number.isFinite(p.lat) && Number.isFinite(p.lng));
  } catch {
    window.clearTimeout(timer);
    return [];
  }
}

export interface CourierQuote {
  service: CourierServiceConfig;
  rawFee: number;
  fee: number;
  isFree: boolean;
  freeMinSubtotal: number;
  remainingForFree: number;
  exceedsMaxDistance: boolean;
  maxDistanceKm: number;
}

export function calculateCourierQuote(
  service: CourierServiceConfig,
  billedKm: number,
  subtotal = 0
): CourierQuote {
  const extraKm = Math.max(0, billedKm - (service.baseKm || 0));
  const rawFee = Math.max(
    0,
    Math.round(((service.baseFare || 0) + extraKm * (service.perKmFare || 0)) / 100) * 100
  );
  const maxDistanceKm = service.maxDistanceKm || 0;
  const exceedsMaxDistance = maxDistanceKm > 0 && billedKm > maxDistanceKm;

  const freeMinSubtotal =
    service.id === 'kurir_toko' && (service.freeShippingMinSubtotal || 0) > 0
      ? service.freeShippingMinSubtotal!
      : 0;
  const isFree =
    freeMinSubtotal > 0 && subtotal >= freeMinSubtotal && !exceedsMaxDistance;
  const remainingForFree =
    freeMinSubtotal > 0 && subtotal < freeMinSubtotal
      ? Math.max(0, freeMinSubtotal - subtotal)
      : 0;

  return {
    service,
    rawFee,
    fee: isFree ? 0 : rawFee,
    isFree,
    freeMinSubtotal,
    remainingForFree,
    exceedsMaxDistance,
    maxDistanceKm,
  };
}

export interface BuyerCourierSelection {
  serviceId: CourierServiceId;
  serviceLabel: string;
  billingMode: CourierBillingMode;
  feeLabel: 'Ongkir' | 'Biaya Transport';
  fee: number;
  rawFee: number;
  isFree: boolean;
  bufferedKm: number;
  billedKm: number;
  routeSource: 'osrm' | 'haversine_fallback';
  buyerLat: number;
  buyerLng: number;
  buyerAddress: string;
  storeLat: number;
  storeLng: number;
}

export function formatCourierSelectionWaLines(sel: BuyerCourierSelection): string[] {
  const billingMeta = getBillingModeMeta(sel.billingMode, sel.feeLabel);
  const feeText = sel.isFree
    ? `GRATIS (Syarat minimal belanja terpenuhi)`
    : `${formatRpCourier(sel.fee)} (Estimasi)`;
  const buyerMapsLink = `https://maps.google.com/?q=${sel.buyerLat.toFixed(6)},${sel.buyerLng.toFixed(6)}`;
  const routeMapsLink = `https://www.google.com/maps/dir/?api=1&origin=${sel.storeLat.toFixed(
    6
  )},${sel.storeLng.toFixed(6)}&destination=${sel.buyerLat.toFixed(6)},${sel.buyerLng.toFixed(
    6
  )}&travelmode=two-wheeler`;

  const lines: string[] = [
    `Kurir / Armada: ${sel.serviceLabel}`,
    `Jarak Rute: ${sel.bufferedKm.toFixed(1)} km (dihitung ${sel.billedKm} km)`,
    `Estimasi ${sel.feeLabel}: ${feeText}`,
    `Skema ${sel.feeLabel}: ${billingMeta.waLabel}`,
  ];
  if (sel.buyerAddress) {
    lines.push(`Titik Alamat: ${sel.buyerAddress}`);
  }
  lines.push(`Pin Pembeli: ${buyerMapsLink}`);
  lines.push(`Cek Rute: ${routeMapsLink}`);
  return lines;
}

export interface MerchantAppShortcut {
  id: 'gojek' | 'grab' | 'maxim' | 'local_wa' | 'gmaps_route';
  label: string;
  sublabel: string;
  href: string;
  mobileScheme?: string;
  brandColor: string;
  brandBg: string;
  needsPhone?: boolean;
}

export function cleanIndonesianWaPhone(raw?: string): string {
  const digits = (raw || '').replace(/\D+/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) return '62' + digits.slice(1);
  if (digits.startsWith('8')) return '62' + digits;
  return digits;
}

export function buildMerchantCourierAppLinks(params: {
  storeName?: string;
  storeLocation?: StoreLocationConfig;
  buyerLat?: number;
  buyerLng?: number;
  buyerAddress?: string;
  billedKm?: number;
  estimatedFee?: number;
  localCourierPhone?: string;
  feeLabel?: 'Ongkir' | 'Biaya Transport';
}): MerchantAppShortcut[] {
  const sLat = params.storeLocation?.lat;
  const sLng = params.storeLocation?.lng;
  const hasStore = typeof sLat === 'number' && typeof sLng === 'number';
  const hasBuyer = typeof params.buyerLat === 'number' && typeof params.buyerLng === 'number';

  const mapsRouteHref =
    hasStore && hasBuyer
      ? `https://www.google.com/maps/dir/?api=1&origin=${sLat!.toFixed(6)},${sLng!.toFixed(
          6
        )}&destination=${params.buyerLat!.toFixed(6)},${params.buyerLng!.toFixed(
          6
        )}&travelmode=two-wheeler`
      : hasStore
      ? `https://maps.google.com/?q=${sLat!.toFixed(6)},${sLng!.toFixed(6)}`
      : 'https://maps.google.com/';

  const localPhone = cleanIndonesianWaPhone(
    params.localCourierPhone || params.storeLocation?.localCourierPhone
  );
  const waMsgLines = [
    `Halo, mau cek ${ (params.feeLabel || 'Ongkir').toLowerCase() } & pesan pengiriman${
      params.storeName ? ` dari ${params.storeName}` : ''
    }:`,
    hasStore
      ? `• Titik Jemput: https://maps.google.com/?q=${sLat!.toFixed(6)},${sLng!.toFixed(6)}`
      : '• Titik Jemput: (lokasi toko)',
    hasBuyer
      ? `• Tujuan Antar: https://maps.google.com/?q=${params.buyerLat!.toFixed(
          6
        )},${params.buyerLng!.toFixed(6)}${params.buyerAddress ? ` (${params.buyerAddress})` : ''}`
      : '• Tujuan Antar: (menunggu titik pembeli)',
  ];
  if (params.billedKm) {
    waMsgLines.push(`• Estimasi Jarak: ± ${params.billedKm} km`);
  }
  if (typeof params.estimatedFee === 'number' && params.estimatedFee > 0) {
    waMsgLines.push(`• Estimasi Sistem: ${formatRpCourier(params.estimatedFee)}`);
  }
  waMsgLines.push('Mohon info tarif aslinya ya, terima kasih.');

  const localWaHref = localPhone
    ? `https://wa.me/${localPhone}?text=${encodeURIComponent(waMsgLines.join('\n'))}`
    : `https://wa.me/?text=${encodeURIComponent(waMsgLines.join('\n'))}`;

  return [
    {
      id: 'gojek',
      label: 'Gojek (GoSend)',
      sublabel: 'Buka aplikasi Gojek',
      href: 'https://gojek.onelink.me/2351932542',
      mobileScheme: 'gojek://',
      brandColor: '#00880D',
      brandBg: '#ECFDF3',
    },
    {
      id: 'grab',
      label: 'Grab (GrabExpress)',
      sublabel: 'Buka aplikasi Grab',
      href: 'https://grab.onelink.me/2695613898',
      mobileScheme: 'grab://open',
      brandColor: '#00B14F',
      brandBg: '#ECFDF5',
    },
    {
      id: 'maxim',
      label: 'Maxim Delivery',
      sublabel: 'Buka aplikasi Maxim',
      href: 'https://taximaxim.onelink.me/a67u',
      mobileScheme: 'taximaxim://',
      brandColor: '#B45309',
      brandBg: '#FFFBEB',
    },
    {
      id: 'local_wa',
      label: params.storeLocation?.localCourierName?.trim() || 'Chat Kurir Lokal',
      sublabel: localPhone ? `WA +${localPhone}` : 'Buka WhatsApp',
      href: localWaHref,
      brandColor: '#047857',
      brandBg: '#F0FDF4',
      needsPhone: !localPhone,
    },
    {
      id: 'gmaps_route',
      label: 'Rute Google Maps',
      sublabel: hasBuyer ? 'Buka arah 2-roda' : 'Lihat titik toko',
      href: mapsRouteHref,
      brandColor: '#1D4ED8',
      brandBg: '#EFF6FF',
    },
  ];
}
