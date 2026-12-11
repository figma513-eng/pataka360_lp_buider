import type {
  BuilderProject,
  FlowMethodMode,
  FlowPaymentMethodItem,
  ProductDetailScreenConfig,
  ProjectFlowConfig,
  SplashScreenConfig,
} from '../types/builder.ts';

export interface FlowMethodMeta {
  id: FlowMethodMode;
  shortLabel: string;
  title: string;
  description: string;
  defaultScreens: ProjectFlowConfig['screens'];
}

export const FLOW_METHOD_PRESETS: FlowMethodMeta[] = [
  {
    id: 'wa_only',
    shortLabel: 'Pesan di WA',
    title: 'Pesan di WA',
    description: 'Alur ringkas: pilih produk lalu langsung kirim pesanan ke WhatsApp Admin.',
    defaultScreens: {
      splash: false,
      product_detail: true,
      subpages: false,
      order_popup: true,
      checkout: true,
      payment_method: false,
      payment_confirm: false,
      payment_success: true,
    },
  },
  {
    id: 'wa_courier',
    shortLabel: 'Pesan WA & Kurir',
    title: 'Pesan WA & Estimasi Kurir',
    description: 'Cocok untuk toko lokal/kuliner dengan hitung jarak Maps, ongkir kurir, lalu kirim WA.',
    defaultScreens: {
      splash: false,
      product_detail: true,
      subpages: true,
      order_popup: true,
      checkout: true,
      payment_method: false,
      payment_confirm: false,
      payment_success: true,
    },
  },
  {
    id: 'app_payment',
    shortLabel: 'Pesan & Bayar App',
    title: 'Pesan & Bayar di App',
    description: 'Pengalaman penuh ala aplikasi: Splash, Detail Produk, Checkout, Bayar, dan Sukses.',
    defaultScreens: {
      splash: true,
      product_detail: true,
      subpages: true,
      order_popup: true,
      checkout: true,
      payment_method: false,
      payment_confirm: true,
      payment_success: true,
    },
  },
  {
    id: 'flexible',
    shortLabel: 'Flexible',
    title: 'Flexible (Atur Bebas)',
    description: 'Nyalakan atau matikan layar apa saja sesuai kebutuhan usaha, termasuk pisah Metode Bayar.',
    defaultScreens: {
      splash: true,
      product_detail: true,
      subpages: true,
      order_popup: true,
      checkout: true,
      payment_method: true,
      payment_confirm: true,
      payment_success: true,
    },
  },
];

export const DEFAULT_FLOW_PAYMENT_METHODS: FlowPaymentMethodItem[] = [
  {
    id: 'pay_bank_bca',
    type: 'bank_transfer',
    label: 'Transfer Bank',
    bankOrProvider: 'BCA',
    accountName: 'Nama Pemilik Rekening',
    accountNumber: '1234 5678 90',
    instructions: 'Transfer sesuai total tagihan, lalu kirim bukti transfer lewat tombol konfirmasi di bawah.',
    enabled: true,
  },
  {
    id: 'pay_qris',
    type: 'qris',
    label: 'QRIS (Semua e-Wallet & m-Banking)',
    bankOrProvider: 'QRIS Nasional',
    accountName: 'Merchant IDEA',
    qrisImageUrl: '',
    instructions: 'Scan kode QRIS pakai GoPay, OVO, DANA, ShopeePay, atau m-Banking.',
    enabled: true,
  },
  {
    id: 'pay_cod',
    type: 'cod',
    label: 'Bayar di Tempat / COD',
    bankOrProvider: 'Tunai / Kurir',
    instructions: 'Bayar langsung saat pesanan tiba atau diambil di lokasi.',
    enabled: true,
  },
];

export const DEFAULT_PRODUCT_DETAIL_CONFIG: Required<ProductDetailScreenConfig> = {
  showGallery: true,
  showBadge: true,
  showCategory: true,
  showPriceStrike: true,
  showDescription: true,
  showVariants: true,
  showStock: true,
  showShipping: true,
  showRating: true,
  showQty: true,
  showWishlist: true,
  ctaLabel: 'Tambah ke Keranjang',
  photoAspect: '4/3',
};

export function resolveProductDetailConfig(
  raw?: ProductDetailScreenConfig
): Required<ProductDetailScreenConfig> {
  return {
    showGallery: raw?.showGallery ?? DEFAULT_PRODUCT_DETAIL_CONFIG.showGallery,
    showBadge: raw?.showBadge ?? DEFAULT_PRODUCT_DETAIL_CONFIG.showBadge,
    showCategory: raw?.showCategory ?? DEFAULT_PRODUCT_DETAIL_CONFIG.showCategory,
    showPriceStrike: raw?.showPriceStrike ?? DEFAULT_PRODUCT_DETAIL_CONFIG.showPriceStrike,
    showDescription: raw?.showDescription ?? DEFAULT_PRODUCT_DETAIL_CONFIG.showDescription,
    showVariants: raw?.showVariants ?? DEFAULT_PRODUCT_DETAIL_CONFIG.showVariants,
    showStock: raw?.showStock ?? DEFAULT_PRODUCT_DETAIL_CONFIG.showStock,
    showShipping: raw?.showShipping ?? DEFAULT_PRODUCT_DETAIL_CONFIG.showShipping,
    showRating: raw?.showRating ?? DEFAULT_PRODUCT_DETAIL_CONFIG.showRating,
    showQty: raw?.showQty ?? DEFAULT_PRODUCT_DETAIL_CONFIG.showQty,
    showWishlist: raw?.showWishlist ?? DEFAULT_PRODUCT_DETAIL_CONFIG.showWishlist,
    ctaLabel: raw?.ctaLabel?.trim() || DEFAULT_PRODUCT_DETAIL_CONFIG.ctaLabel,
    photoAspect: raw?.photoAspect || DEFAULT_PRODUCT_DETAIL_CONFIG.photoAspect,
  };
}

export function resolveProjectFlowConfig(project: BuilderProject): ProjectFlowConfig {
  const raw = project.flowConfig;
  const accent = project.theme?.accentColor || '#1F9D97';
  const hasSubPages = (project.pages?.length ?? 0) > 0;

  const defaultMethod: FlowMethodMode = raw?.method ?? 'wa_only';

  const preset =
    FLOW_METHOD_PRESETS.find((p) => p.id === defaultMethod) ?? FLOW_METHOD_PRESETS[0];

  const defaultSplash: SplashScreenConfig = {
    enabled: raw?.splash?.enabled ?? raw?.screens?.splash ?? preset.defaultScreens.splash,
    showLogo: raw?.splash?.showLogo ?? true,
    showTitle: raw?.splash?.showTitle ?? true,
    showSubtitle: raw?.splash?.showSubtitle ?? true,
    title: raw?.splash?.title?.trim() ? raw.splash.title : project.title || 'Toko Kami',
    subtitle: raw?.splash?.subtitle ?? 'Menyiapkan katalog terbaik untuk Anda...',
    bgMode: raw?.splash?.bgMode ?? (raw?.splash?.bgImageUrl ? 'image' : 'gradient'),
    bgColor: raw?.splash?.bgColor || accent,
    bgGradientTo: raw?.splash?.bgGradientTo || '#0F766E',
    bgImageUrl: raw?.splash?.bgImageUrl || '',
    bgOverlayOpacity:
      typeof raw?.splash?.bgOverlayOpacity === 'number'
        ? Math.max(0, Math.min(85, Math.round(raw.splash.bgOverlayOpacity)))
        : 38,
    textColor: raw?.splash?.textColor || '#FFFFFF',
    logoUrl: raw?.splash?.logoUrl || '',
    heroImageUrl: raw?.splash?.heroImageUrl || '',
    transitionMode: raw?.splash?.transitionMode ?? 'auto',
    nextButtonLabel: raw?.splash?.nextButtonLabel?.trim() || 'Masuk',
    nextButtonBg: raw?.splash?.nextButtonBg || '#FFFFFF',
    nextButtonTextColor: raw?.splash?.nextButtonTextColor || '#17243D',
    durationMs:
      typeof raw?.splash?.durationMs === 'number'
        ? Math.max(500, Math.min(4000, Math.round(raw.splash.durationMs)))
        : 1200,
    oncePerSession: raw?.splash?.oncePerSession ?? true,
    skipWhenTransactionActive: raw?.splash?.skipWhenTransactionActive ?? true,
  };

  const screens: ProjectFlowConfig['screens'] = {
    splash: raw?.screens?.splash ?? defaultSplash.enabled,
    product_detail: raw?.screens?.product_detail ?? preset.defaultScreens.product_detail,
    subpages: raw?.screens?.subpages ?? (hasSubPages ? true : preset.defaultScreens.subpages),
    order_popup: raw?.screens?.order_popup ?? preset.defaultScreens.order_popup,
    checkout: raw?.screens?.checkout ?? preset.defaultScreens.checkout,
    payment_method: raw?.screens?.payment_method ?? preset.defaultScreens.payment_method,
    payment_confirm: raw?.screens?.payment_confirm ?? preset.defaultScreens.payment_confirm,
    payment_success: raw?.screens?.payment_success ?? preset.defaultScreens.payment_success,
  };

  return {
    method: defaultMethod,
    screens,
    splash: {
      ...defaultSplash,
      enabled: screens.splash,
    },
    productDetail: resolveProductDetailConfig(raw?.productDetail),
    paymentMethods:
      Array.isArray(raw?.paymentMethods) && raw.paymentMethods.length > 0
        ? raw.paymentMethods
        : DEFAULT_FLOW_PAYMENT_METHODS.map((item) => ({ ...item })),
    paymentConfirmTitle: raw?.paymentConfirmTitle || 'Pembayaran & Konfirmasi',
    paymentConfirmNote:
      raw?.paymentConfirmNote ||
      'Setelah transfer, klik konfirmasi di bawah agar pesanan langsung diproses Admin.',
    successTitle: raw?.successTitle || 'Pesanan Berhasil!',
    successSubtitle:
      raw?.successSubtitle ||
      'Terima kasih! Pesanan Anda sudah kami terima dan segera diproses oleh Admin.',
    successBackLabel: raw?.successBackLabel || 'Kembali ke Beranda',
  };
}

export function applyFlowMethodPreset(
  current: ProjectFlowConfig,
  method: FlowMethodMode
): ProjectFlowConfig {
  const preset = FLOW_METHOD_PRESETS.find((p) => p.id === method) ?? FLOW_METHOD_PRESETS[0];
  if (method === 'flexible') {
    return {
      ...current,
      method: 'flexible',
    };
  }
  return {
    ...current,
    method,
    screens: {
      ...preset.defaultScreens,
      // Keep user's explicit splash toggle if already customized unless switching to app_payment
      splash: method === 'app_payment' ? true : current.screens.splash,
      product_detail: current.screens.product_detail,
    },
    splash: {
      ...current.splash,
      enabled: method === 'app_payment' ? true : current.screens.splash,
    },
  };
}

// ============================================================================
// Persistent Buyer Transaction Session (Auto-Resume across reload / m-Banking)
// ============================================================================
export interface BuyerTransactionSession {
  orderId: string;
  step: 'payment_method' | 'payment_confirm' | 'payment_success';
  totalAmount: number;
  itemCount: number;
  selectedPaymentId: string;
  selectedPaymentLabel: string;
  customerName?: string;
  senderName?: string;
  proofNote?: string;
  proofFileName?: string;
  waUrl: string;
  waMessage: string;
  createdAt: number;
  updatedAt: number;
}

const TX_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

export function getTransactionStorageKey(projectId: string): string {
  return `idea_tx_session_v1_${projectId || 'default'}`;
}

export function getSplashSeenSessionKey(projectId: string): string {
  return `idea_splash_seen_v1_${projectId || 'default'}`;
}

export function generateOrderCode(): string {
  const now = new Date();
  const ymd = `${String(now.getFullYear()).slice(-2)}${String(now.getMonth() + 1).padStart(2, '0')}${String(
    now.getDate()
  ).padStart(2, '0')}`;
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `INV-${ymd}-${rand}`;
}

export function loadTransactionSession(projectId: string): BuyerTransactionSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(getTransactionStorageKey(projectId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as BuyerTransactionSession;
    if (!parsed || typeof parsed.orderId !== 'string' || !parsed.step) return null;
    if (Date.now() - (parsed.updatedAt || parsed.createdAt || 0) > TX_TTL_MS) {
      window.localStorage.removeItem(getTransactionStorageKey(projectId));
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveTransactionSession(
  projectId: string,
  session: BuyerTransactionSession
): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      getTransactionStorageKey(projectId),
      JSON.stringify({ ...session, updatedAt: Date.now() })
    );
    // Sync URL hash for resilience when returning from banking apps
    if (window.location && typeof window.history?.replaceState === 'function') {
      const nextHash = `#tx=${encodeURIComponent(session.step)}&order=${encodeURIComponent(session.orderId)}`;
      if (window.location.hash !== nextHash) {
        window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}${nextHash}`);
      }
    }
  } catch {
    // Ignore storage quota / private mode
  }
}

export function clearTransactionSession(projectId: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(getTransactionStorageKey(projectId));
    if (window.location?.hash?.startsWith('#tx=') && typeof window.history?.replaceState === 'function') {
      window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
    }
  } catch {
    // Ignore
  }
}

export function shouldSkipSplashForLiveVisit(
  projectId: string,
  splash: SplashScreenConfig
): boolean {
  if (!splash.enabled) return true;
  if (typeof window === 'undefined') return false;
  if (splash.skipWhenTransactionActive) {
    const tx = loadTransactionSession(projectId);
    if (tx && (tx.step === 'payment_method' || tx.step === 'payment_confirm')) {
      return true;
    }
    if (window.location?.hash?.startsWith('#tx=')) {
      return true;
    }
  }
  if (splash.oncePerSession) {
    try {
      if (window.sessionStorage.getItem(getSplashSeenSessionKey(projectId)) === '1') {
        return true;
      }
    } catch {
      // Ignore
    }
  }
  return false;
}
