import type {
  BlockContent,
  CatalogCartButtonSize,
  CatalogCustomerField,
  CatalogItem,
  CatalogProductType,
  CatalogShippingOptionConfig,
  ShippingMethodId,
  ShippingNoteGroup,
  TrainingProgramItem,
} from '../types/builder.ts';

export type {
  CatalogCustomerField,
  CatalogShippingOptionConfig,
  ShippingMethodId,
  ShippingNoteGroup,
};

export interface CartButtonMetrics {
  gridPadding: string;
  gridFontSize: number;
  gridRadius: number;
  gridGap: number;
  gridIconSize: number;
  iconBoxSize: number;
  iconBoxRadius: number;
  iconOnlySize: number;
  compactPadding: string;
  compactRadius: number;
  compactIconSize: number;
}

export function resolveCartButtonMetrics(
  size: CatalogCartButtonSize = 'md'
): CartButtonMetrics {
  if (size === 'sm') {
    return {
      gridPadding: '4px 8px',
      gridFontSize: 10,
      gridRadius: 6,
      gridGap: 4,
      gridIconSize: 11,
      iconBoxSize: 26,
      iconBoxRadius: 6,
      iconOnlySize: 12,
      compactPadding: '6px 8px',
      compactRadius: 6,
      compactIconSize: 12,
    };
  }
  if (size === 'lg') {
    return {
      gridPadding: '10px 12px',
      gridFontSize: 13,
      gridRadius: 10,
      gridGap: 6,
      gridIconSize: 15,
      iconBoxSize: 40,
      iconBoxRadius: 10,
      iconOnlySize: 17,
      compactPadding: '10px 13px',
      compactRadius: 10,
      compactIconSize: 16,
    };
  }
  return {
    gridPadding: '7px 10px',
    gridFontSize: 11,
    gridRadius: 8,
    gridGap: 5,
    gridIconSize: 13,
    iconBoxSize: 32,
    iconBoxRadius: 8,
    iconOnlySize: 14,
    compactPadding: '8px 10px',
    compactRadius: 8,
    compactIconSize: 14,
  };
}

export interface ShippingOption {
  id: ShippingMethodId;
  title: string;
  subtitle?: string;
}

export const SHIPPING_OPTIONS: ShippingOption[] = [
  {
    id: 'makan_ditempat',
    title: 'Makan di tempat',
  },
  {
    id: 'ambil_sendiri',
    title: 'Ambil sendiri ke lokasi',
  },
  {
    id: 'kurir_sendiri',
    title: 'Pesan kurir sendiri',
  },
  {
    id: 'gosend_penjual',
    title: 'Dikirim Via Gosend Oleh Penjual',
  },
];

export const DEFAULT_SHIPPING_NOTE =
  'Biaya makanan / pesanan tidak termasuk biaya kirim (kurir).';

export const GOSEND_DEFAULT_CHECKLISTS: string[] = [
  'Bersedia mengirim lokasi akurat untuk pemesanan kurir',
  'Membayar Kurir Sendiri saat sampai, dan biaya akan dikirimkan via WA',
  'Penjual akan pesan kurir setelah pembayaran dan makanan telah siap',
  'Penjual mengirim tracking perjalanan kurir via WA',
];

const LEGACY_GOSEND_CHECKLIST_TEXT =
  'Penjual akan pesan kurir setelah pembayaran dan makanan telah siap dan mengirimkan tracking pengiriman via WA';

export const DEFAULT_CATALOG_SHIPPING_OPTIONS: CatalogShippingOptionConfig[] = [
  {
    id: 'makan_ditempat',
    enabled: true,
    label: 'Makan di tempat',
    askArrivalTime: true,
    arrivalTimeLabel: 'Waktu Kedatangan',
    arrivalTimePlaceholder: 'Contoh: 18:30 WIB',
    askGuestCount: true,
    guestCountLabel: 'Jumlah Orang',
    guestCountPlaceholder: 'Contoh: 4 orang',
    checklistEnabled: false,
    checklistText: '',
    checklistItems: [],
    noteTitle: 'Catatan:',
    noteText: 'Durasi masak ± 30 menit',
  },
  {
    id: 'ambil_sendiri',
    enabled: true,
    label: 'Ambil sendiri ke lokasi',
    askArrivalTime: true,
    arrivalTimeLabel: 'Diambil Jam Berapa',
    arrivalTimePlaceholder: 'Contoh: 17:00 WIB',
    askGuestCount: false,
    guestCountLabel: 'Jumlah Orang',
    guestCountPlaceholder: 'Contoh: 2 orang',
    checklistEnabled: false,
    checklistText: '',
    checklistItems: [],
    noteTitle: 'Catatan:',
    noteText: 'Durasi masak ± 30 menit',
  },
  {
    id: 'kurir_sendiri',
    enabled: true,
    label: 'Pesan kurir sendiri',
    askArrivalTime: false,
    arrivalTimeLabel: 'Waktu Pengiriman',
    arrivalTimePlaceholder: 'Contoh: 18:00 WIB',
    askGuestCount: false,
    guestCountLabel: 'Jumlah Orang',
    guestCountPlaceholder: 'Contoh: 1 orang',
    checklistEnabled: true,
    checklistText: 'Pesan kurir setelah pembayaran dan makanan telah siap',
    checklistItems: ['Pesan kurir setelah pembayaran dan makanan telah siap'],
    noteTitle: 'Catatan Penting:',
    noteText: 'Biaya makanan / pesanan tidak termasuk biaya kirim (kurir).',
  },
  {
    id: 'gosend_penjual',
    enabled: true,
    label: 'Dikirim Via Gosend Oleh Penjual',
    askArrivalTime: false,
    arrivalTimeLabel: 'Waktu Pengiriman',
    arrivalTimePlaceholder: 'Contoh: 18:00 WIB',
    askGuestCount: false,
    guestCountLabel: 'Jumlah Orang',
    guestCountPlaceholder: 'Contoh: 1 orang',
    checklistEnabled: true,
    checklistText: GOSEND_DEFAULT_CHECKLISTS.join('\n'),
    checklistItems: [...GOSEND_DEFAULT_CHECKLISTS],
    noteTitle: 'Catatan Penting:',
    noteText: 'Biaya makanan / pesanan tidak termasuk biaya kirim (kurir).',
  },
];

export function resolveShippingOptionNotes(
  opt: Pick<CatalogShippingOptionConfig, 'notes' | 'noteTitle' | 'noteText'>
): ShippingNoteGroup[] {
  if (Array.isArray(opt.notes)) {
    return opt.notes.map((n, idx) => ({
      id: (n?.id || `note_${idx}`).trim() || `note_${idx}`,
      title: typeof n?.title === 'string' ? n.title : 'Catatan:',
      items: Array.isArray(n?.items) ? n.items.map((it) => String(it ?? '')) : [],
    }));
  }
  const txt = (opt.noteText ?? '').trim();
  if (!txt) return [];
  const items = txt
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  if (items.length === 0) return [];
  return [
    {
      id: 'note_default_1',
      title: (opt.noteTitle ?? 'Catatan:').trim() || 'Catatan:',
      items,
    },
  ];
}

export function cloneDefaultCatalogShippingOptions(): CatalogShippingOptionConfig[] {
  return DEFAULT_CATALOG_SHIPPING_OPTIONS.map((opt) => ({
    ...opt,
    checklistItems: opt.checklistItems ? [...opt.checklistItems] : [],
    notes: resolveShippingOptionNotes(opt).map((n) => ({
      ...n,
      items: [...n.items],
    })),
  }));
}

export function resolveShippingOptionChecklistItems(
  opt: Pick<CatalogShippingOptionConfig, 'checklistItems' | 'checklistText'>
): string[] {
  if (Array.isArray(opt.checklistItems)) {
    return opt.checklistItems.map((s) => s.trim()).filter(Boolean);
  }
  const txt = (opt.checklistText ?? '').trim();
  if (!txt) return [];
  return txt
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);
}

export function resolveCatalogShippingOptions(
  content?: Pick<
    BlockContent,
    'catalogShippingOptions' | 'catalogPickupNote' | 'catalogShippingNote'
  >
): CatalogShippingOptionConfig[] {
  const saved = content?.catalogShippingOptions;
  if (Array.isArray(saved) && saved.length > 0) {
    return saved
      .filter((s): s is CatalogShippingOptionConfig => Boolean(s && s.id))
      .map((found) => {
        const def = DEFAULT_CATALOG_SHIPPING_OPTIONS.find((d) => d.id === found.id);
        let resolvedChecklists: string[];
        if (Array.isArray(found.checklistItems)) {
          resolvedChecklists = [...found.checklistItems];
        } else {
          const legacyTxt = (found.checklistText ?? '').trim();
          if (
            found.id === 'gosend_penjual' &&
            (!legacyTxt || legacyTxt === LEGACY_GOSEND_CHECKLIST_TEXT)
          ) {
            resolvedChecklists = [...GOSEND_DEFAULT_CHECKLISTS];
          } else if (legacyTxt) {
            resolvedChecklists = legacyTxt
              .split('\n')
              .map((line) => line.trim())
              .filter(Boolean);
          } else {
            resolvedChecklists = def?.checklistItems ? [...def.checklistItems] : [];
          }
        }
        const resolvedNotes = Array.isArray(found.notes)
          ? resolveShippingOptionNotes({ notes: found.notes })
          : resolveShippingOptionNotes({
              noteTitle: found.noteTitle ?? def?.noteTitle,
              noteText: found.noteText ?? def?.noteText,
            });
        return {
          ...(def ?? {}),
          ...found,
          id: found.id,
          enabled: found.enabled !== false,
          label:
            typeof found.label === 'string' && found.label.trim()
              ? found.label
              : def?.label || 'Opsi Layanan',
          askArrivalTime: found.askArrivalTime ?? def?.askArrivalTime ?? false,
          arrivalTimeRequired: found.arrivalTimeRequired ?? def?.arrivalTimeRequired ?? false,
          arrivalTimeLabel: found.arrivalTimeLabel ?? def?.arrivalTimeLabel ?? 'Waktu',
          arrivalTimePlaceholder:
            found.arrivalTimePlaceholder ?? def?.arrivalTimePlaceholder ?? 'Contoh: 18:00 WIB',
          askGuestCount: found.askGuestCount ?? def?.askGuestCount ?? false,
          guestCountRequired: found.guestCountRequired ?? def?.guestCountRequired ?? false,
          guestCountLabel: found.guestCountLabel ?? def?.guestCountLabel ?? 'Jumlah Orang',
          guestCountPlaceholder:
            found.guestCountPlaceholder ?? def?.guestCountPlaceholder ?? 'Contoh: 2 orang',
          checklistEnabled: found.checklistEnabled ?? def?.checklistEnabled ?? false,
          checklistRequired: found.checklistRequired ?? def?.checklistRequired ?? false,
          checklistText: resolvedChecklists.join('\n'),
          checklistItems: resolvedChecklists,
          noteTitle: resolvedNotes[0]?.title ?? found.noteTitle ?? def?.noteTitle ?? 'Catatan:',
          noteText:
            resolvedNotes.length > 0
              ? resolvedNotes[0].items.filter((i) => i.trim()).join('\n')
              : Array.isArray(found.notes)
              ? ''
              : found.noteText ?? def?.noteText ?? '',
          notes: resolvedNotes,
          ...(found.courierEstimator ? { courierEstimator: found.courierEstimator } : {}),
        };
      });
  }

  const legacyPickup = content?.catalogPickupNote?.trim();
  const legacyShipNote = content?.catalogShippingNote?.trim();
  const isLegacyCustomShipNote =
    Boolean(legacyShipNote) &&
    legacyShipNote !== 'Biaya pesanan tidak termasuk biaya kirim maupun biaya kurir.' &&
    legacyShipNote !== DEFAULT_SHIPPING_NOTE;

  return DEFAULT_CATALOG_SHIPPING_OPTIONS.map((def) => {
    const base = {
      ...def,
      checklistItems: def.checklistItems ? [...def.checklistItems] : [],
    };
    if (def.id === 'ambil_sendiri' && legacyPickup) {
      return { ...base, noteText: legacyPickup };
    }
    if (
      (def.id === 'kurir_sendiri' || def.id === 'gosend_penjual') &&
      isLegacyCustomShipNote &&
      legacyShipNote
    ) {
      return { ...base, noteText: legacyShipNote };
    }
    return base;
  });
}

export function isDigitalProductType(pt?: string): boolean {
  return pt === 'digital' || pt === 'service';
}

export function isPhysicalProductType(pt?: string): boolean {
  return !isDigitalProductType(pt);
}

export function getDefaultCustomerFields(
  productType: CatalogProductType = 'physical'
): CatalogCustomerField[] {
  if (isDigitalProductType(productType)) {
    return [
      {
        id: 'cf_name',
        label: 'Nama Lengkap',
        placeholder: 'Masukkan nama lengkap',
        type: 'text',
        required: true,
      },
      {
        id: 'cf_email',
        label: 'Email Pengiriman File',
        placeholder: 'email@contoh.com',
        type: 'email',
        required: true,
      },
      {
        id: 'cf_phone',
        label: 'No. WhatsApp',
        placeholder: '08xxxxxxxxxx',
        type: 'tel',
        required: true,
      },
    ];
  }
  return [
    {
      id: 'cf_name',
      label: 'Nama Lengkap',
      placeholder: 'Masukkan nama lengkap',
      type: 'text',
      required: true,
    },
    {
      id: 'cf_phone',
      label: 'No. HP / WhatsApp',
      placeholder: '08xxxxxxxxxx',
      type: 'tel',
      required: true,
    },
    {
      id: 'cf_address',
      label: 'Alamat Lengkap',
      placeholder: 'Alamat lengkap pengiriman / patokan lokasi',
      type: 'textarea',
      required: false,
    },
    {
      id: 'cf_notes',
      label: 'Catatan Pesanan',
      placeholder: 'Catatan tambahan (opsional)',
      type: 'text',
      required: false,
    },
  ];
}

export function resolveCatalogCustomerFields(
  content?: Pick<BlockContent, 'catalogCustomerFields' | 'catalogProductType'>
): CatalogCustomerField[] {
  if (Array.isArray(content?.catalogCustomerFields)) {
    return content.catalogCustomerFields.map((f) => ({ ...f }));
  }
  return getDefaultCustomerFields(content?.catalogProductType ?? 'physical');
}

export function getDefaultTrainingFormFields(): CatalogCustomerField[] {
  return [
    {
      id: 'tf_name',
      label: 'Nama',
      placeholder: 'Masukkan nama lengkap',
      type: 'text',
      required: true,
    },
    {
      id: 'tf_address',
      label: 'Alamat',
      placeholder: 'Masukkan alamat lengkap / domisili',
      type: 'textarea',
      required: true,
    },
  ];
}

export function resolveTrainingFormFields(
  content?: Pick<BlockContent, 'trainingFormFields'>
): CatalogCustomerField[] {
  if (Array.isArray(content?.trainingFormFields)) {
    return content.trainingFormFields.map((f) => ({ ...f }));
  }
  return getDefaultTrainingFormFields();
}

export interface CartEntry {
  key: string;
  blockId: string;
  itemId: string;
  title: string;
  priceText: string;
  unitPrice: number;
  image: string;
  variant: string;
  qty: number;
  productType: CatalogProductType;
  pickupNote?: string;
  /** Optional WA destination/PIC label shown when mixed-admin items route to WA Utama */
  waDestinationLabel?: string;
  /** Optional Tipe Order id/label for grouping in Checkout */
  orderButtonId?: string;
  orderButtonLabel?: string;
  /** Optional per-item buyer note (e.g., Pre-Order date/portion or Reservasi date/time) */
  itemNote?: string;
}

export interface CheckoutWhatsappOrderGroup {
  orderButtonId: string;
  label: string;
  pricingMode: 'auto' | 'estimate' | 'confirm_admin';
  unitLabel?: string;
  items: Array<
    Pick<CartEntry, 'title' | 'priceText' | 'unitPrice' | 'qty'> &
      Partial<Pick<CartEntry, 'variant' | 'productType' | 'waDestinationLabel' | 'itemNote'>>
  >;
  shippingOptionNumber?: number;
  shippingOptionLabel?: string;
  arrivalTimeLabel?: string;
  arrivalTime?: string;
  guestCountLabel?: string;
  guestCount?: string;
  checklistCheckedItems?: string[];
  shippingNotes?: ShippingNoteGroup[];
  courierLines?: string[];
  courierFeeLabel?: string;
  courierBilledFee?: number;
  courierSummaryLine?: string;
}

export interface CustomerOrderInfo {
  name: string;
  phone: string;
  address: string;
  notes: string;
  customFields?: Array<{ label: string; value: string }>;
  shippingMethod?: ShippingMethodId;
  shippingOptionNumber?: number;
  shippingOptionLabel?: string;
  arrivalTimeLabel?: string;
  arrivalTime?: string;
  guestCountLabel?: string;
  guestCount?: string;
  checklistConfirmed?: boolean;
  checklistText?: string;
  checklistCheckedItems?: string[];
  pickupNote?: string;
  shippingNoteTitle?: string;
  shippingNote?: string;
  shippingNotes?: ShippingNoteGroup[];
}

export function resolveItemProductType(
  item: Pick<CatalogItem, 'productType'>,
  blockProductType: CatalogProductType = 'physical'
): CatalogProductType {
  if (
    item.productType === 'physical' ||
    item.productType === 'digital' ||
    item.productType === 'service'
  ) {
    return item.productType;
  }
  return blockProductType;
}

export function collectCartPickupNotes(
  entries: CartEntry[],
  blockPickupNote?: string
): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  const pushUnique = (raw?: string) => {
    const cleaned = (raw ?? '').trim();
    if (!cleaned || seen.has(cleaned)) return;
    seen.add(cleaned);
    result.push(cleaned);
  };
  pushUnique(blockPickupNote);
  entries.forEach((entry) => pushUnique(entry.pickupNote));
  return result;
}

export function parseVariants(variants?: string): string[] {
  if (!variants) return [];
  return variants
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean);
}

export function parsePriceToNumber(priceStr: string): number {
  if (!priceStr) return 0;
  // Strip Indonesian decimal suffix like ",00" or ".00" if followed by exactly 2 digits at end after separator
  const cleaned = priceStr.trim().replace(/,\d{1,2}$/, '');
  const digits = cleaned.replace(/[^\d]/g, '');
  if (!digits) return 0;
  const parsed = Number(digits);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function formatRupiah(amount: number): string {
  return `Rp ${Math.max(0, Math.round(amount)).toLocaleString('id-ID')}`;
}

export function normalizeWhatsappNumber(raw?: string): string {
  const digits = (raw ?? '').replace(/[^\d]/g, '');
  if (!digits) return '6281234567890';
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  if (digits.startsWith('8')) return `62${digits}`;
  return digits;
}

export function hasConfiguredWhatsappNumber(raw?: string): boolean {
  const digits = (raw ?? '').replace(/[^\d]/g, '');
  return digits.length >= 8;
}

export function validateCheckoutSubmission(params: {
  askCustomerInfo: boolean;
  customerFields: CatalogCustomerField[];
  customFieldValues: Record<string, string>;
  shouldShowChoices: boolean;
  selectedShippingOption?: CatalogShippingOptionConfig | null;
  arrivalTime?: string;
  guestCount?: string;
  checklistCheckedMap?: Record<number, boolean>;
  targetPhone?: string;
  isLive?: boolean;
}): string | null {
  if (!hasConfiguredWhatsappNumber(params.targetPhone)) {
    return params.isLive
      ? 'Nomor WhatsApp toko belum tersedia. Silakan hubungi admin toko.'
      : 'Nomor WhatsApp tujuan checkout belum diatur. Atur di Pusat Atur Pesanan.';
  }

  if (params.askCustomerInfo) {
    for (const field of params.customerFields) {
      const val = (params.customFieldValues[field.id] ?? '').trim();
      if (field.required && !val) {
        return `Mohon lengkapi kolom wajib: ${field.label}`;
      }
      if (val && field.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
        return `Format email tidak valid pada kolom: ${field.label}`;
      }
      if (val && field.type === 'tel') {
        const digits = val.replace(/[^\d]/g, '');
        if (digits.length < 8) {
          return `Nomor telepon/WA minimal 8 digit pada kolom: ${field.label}`;
        }
      }
    }
  }

  const shipOpt = params.selectedShippingOption;
  if (params.shouldShowChoices && shipOpt) {
    if (shipOpt.askArrivalTime && shipOpt.arrivalTimeRequired && !(params.arrivalTime ?? '').trim()) {
      return `Mohon lengkapi kolom wajib: ${shipOpt.arrivalTimeLabel || 'Waktu'}`;
    }
    if (shipOpt.askGuestCount && shipOpt.guestCountRequired && !(params.guestCount ?? '').trim()) {
      return `Mohon lengkapi kolom wajib: ${shipOpt.guestCountLabel || 'Jumlah Orang'}`;
    }
    if (shipOpt.checklistEnabled && shipOpt.checklistRequired) {
      const reqItems = resolveShippingOptionChecklistItems(shipOpt);
      const checkedMap = params.checklistCheckedMap ?? {};
      const allOk = reqItems.every((_, idx) => Boolean(checkedMap[idx]));
      if (reqItems.length > 0 && !allOk) {
        return 'Mohon centang seluruh checklist wajib sebelum mengirim pesanan.';
      }
    }
  }

  return null;
}

export function makeCartKey(blockId: string, itemId: string, variant = ''): string {
  return `${blockId}::${itemId}::${variant}`;
}

export function createCartEntry(
  blockId: string,
  item: CatalogItem,
  variant = '',
  qty = 1,
  blockProductType: CatalogProductType = 'physical'
): CartEntry {
  return {
    key: makeCartKey(blockId, item.id, variant),
    blockId,
    itemId: item.id,
    title: item.title,
    priceText: item.price,
    unitPrice: parsePriceToNumber(item.price),
    image: item.image,
    variant,
    qty: Math.max(1, qty),
    productType: resolveItemProductType(item, blockProductType),
    pickupNote: item.pickupNote?.trim() || undefined,
  };
}

export interface WhatsappFormatOptions {
  showStoreName?: boolean;
  showItemPrice?: boolean;
  showItemNotes?: boolean;
  showShippingDetails?: boolean;
  showSummary?: boolean;
  showCustomerInfo?: boolean;
  closingText?: string;
}

export function buildWhatsappOrderMessage(params: {
  storeName?: string;
  intro?: string;
  items: Array<
    Pick<CartEntry, 'title' | 'priceText' | 'unitPrice' | 'qty'> &
      Partial<Pick<CartEntry, 'variant' | 'productType' | 'waDestinationLabel' | 'itemNote'>>
  >;
  customer?: Partial<CustomerOrderInfo>;
  orderGroups?: CheckoutWhatsappOrderGroup[];
  formatOptions?: WhatsappFormatOptions;
}): string {
  const fmt = params.formatOptions;
  const showStoreName = fmt?.showStoreName !== false;
  const showItemPrice = fmt?.showItemPrice !== false;
  const showItemNotes = fmt?.showItemNotes !== false;
  const showShippingDetails = fmt?.showShippingDetails !== false;
  const showSummary = fmt?.showSummary !== false;
  const showCustomerInfo = fmt?.showCustomerInfo !== false;

  const storeName = (params.storeName ?? '').trim();
  const replaceStorePlaceholder = (raw: string): string =>
    raw.replace(/\{\{\s*nama_usaha\s*\}\}|\{usaha\}/gi, storeName || 'Admin');

  const rawIntro =
    (params.intro ?? '').trim() || 'Halo, saya ingin memesan produk berikut:';
  const intro = replaceStorePlaceholder(rawIntro);
  const closingText = replaceStorePlaceholder((fmt?.closingText ?? '').trim());

  const lines: string[] = [];
  // Avoid printing storeName header twice if intro already begins with the exact store name
  const introStartsWithStore =
    Boolean(storeName) &&
    intro
      .replace(/^\*+/, '')
      .trim()
      .toLowerCase()
      .startsWith(storeName.toLowerCase());
  if (showStoreName && storeName && !introStartsWithStore) {
    lines.push(`*${storeName}*`);
  }
  lines.push(intro);
  lines.push('');

  const activeGroups = (params.orderGroups ?? []).filter((g) => g.items.length > 0);

  if (activeGroups.length > 0) {
    let grandNumericTotal = 0;
    let hasAnyNumericTotal = false;
    const summaryLines: string[] = [];

    activeGroups.forEach((group, gIdx) => {
      if (gIdx > 0) lines.push('');
      lines.push(`*${group.label}*`);
      let groupQty = 0;
      let groupNumericTotal = 0;
      let groupHasNumeric = false;
      const unitLabel = (group.unitLabel ?? '').trim() || 'produk';

      group.items.forEach((entry, idx) => {
        const variantLabel = entry.variant ? ` (${entry.variant})` : '';
        const destTag = entry.waDestinationLabel?.trim()
          ? ` — Tujuan: ${entry.waDestinationLabel.trim()}`
          : '';
        groupQty += entry.qty;
        const lineTotal = entry.unitPrice * entry.qty;
        if ((group.pricingMode === 'auto' || group.pricingMode === 'estimate') && entry.unitPrice > 0) {
          groupHasNumeric = true;
          groupNumericTotal += lineTotal;
          const priceDisplay =
            group.pricingMode === 'estimate'
              ? `Est. ${formatRupiah(lineTotal)}`
              : formatRupiah(lineTotal);
          const priceSuffix = showItemPrice ? ` (${priceDisplay})` : '';
          lines.push(
            `${idx + 1}. ${entry.title}${variantLabel} — Jumlah: ${entry.qty}${priceSuffix}${destTag}`
          );
        } else {
          const priceSuffix =
            showItemPrice &&
            (group.pricingMode === 'auto' || group.pricingMode === 'estimate') &&
            entry.priceText?.trim()
              ? ` (${entry.priceText.trim()})`
              : '';
          lines.push(
            `${idx + 1}. ${entry.title}${variantLabel} — Jumlah: ${entry.qty}${priceSuffix}${destTag}`
          );
        }
        if (showItemNotes && entry.itemNote?.trim()) {
          lines.push(`   Catatan: ${entry.itemNote.trim()}`);
        }
      });

      if (showShippingDetails && group.shippingOptionLabel?.trim()) {
        const optNum = group.shippingOptionNumber ?? 1;
        lines.push(`Pilihan: ${optNum}. ${group.shippingOptionLabel.trim()}`);
        if (group.arrivalTime?.trim()) {
          lines.push(
            `${(group.arrivalTimeLabel ?? 'Waktu').trim()}: ${group.arrivalTime.trim()}`
          );
        }
        if (group.guestCount?.trim()) {
          lines.push(
            `${(group.guestCountLabel ?? 'Jumlah Orang').trim()}: ${group.guestCount.trim()}`
          );
        }
        if (Array.isArray(group.checklistCheckedItems) && group.checklistCheckedItems.length > 0) {
          lines.push('Konfirmasi Checklist:');
          group.checklistCheckedItems.forEach((txt) => {
            if (txt.trim()) lines.push(`- [✓] ${txt.trim()}`);
          });
        }
        if (Array.isArray(group.courierLines) && group.courierLines.length > 0) {
          group.courierLines.forEach((cl) => {
            if (cl.trim()) lines.push(cl.trim());
          });
        }
        if (Array.isArray(group.shippingNotes) && group.shippingNotes.length > 0) {
          group.shippingNotes.forEach((grp) => {
            const cleanItems = (grp.items ?? []).map((x) => x.trim()).filter(Boolean);
            if (cleanItems.length === 0) return;
            const noteHeading = (grp.title?.trim() || 'Catatan').replace(/:+$/, '');
            if (cleanItems.length === 1) {
              lines.push(`${noteHeading}: ${cleanItems[0]}`);
            } else {
              lines.push(`${noteHeading}:`);
              cleanItems.forEach((it) => lines.push(`- ${it}`));
            }
          });
        }
      }

      if (group.pricingMode === 'auto' && groupHasNumeric) {
        hasAnyNumericTotal = true;
        grandNumericTotal += groupNumericTotal;
        summaryLines.push(
          `- ${group.label} (${groupQty} ${unitLabel}): ${formatRupiah(groupNumericTotal)}`
        );
      } else if (group.pricingMode === 'estimate' && groupHasNumeric) {
        summaryLines.push(
          `- ${group.label} (${groupQty} ${unitLabel}): Est. ${formatRupiah(groupNumericTotal)} (Konfirmasi Admin)`
        );
      } else {
        summaryLines.push(
          `- ${group.label}: ${groupQty} ${unitLabel} (Konfirmasi Admin)`
        );
      }

      if (group.courierSummaryLine?.trim()) {
        summaryLines.push(`- ${group.courierSummaryLine.trim()}`);
      }
      if (typeof group.courierBilledFee === 'number' && group.courierBilledFee > 0) {
        hasAnyNumericTotal = true;
        grandNumericTotal += group.courierBilledFee;
      }
    });

    if (showSummary) {
      lines.push('');
      lines.push('*Ringkasan Pesanan:*');
      lines.push(...summaryLines);
      if (hasAnyNumericTotal) {
        lines.push(`*Total Estimasi: ${formatRupiah(grandNumericTotal)}*`);
      }
    }

    if (showCustomerInfo) {
      const c = params.customer;
      const customerLines: string[] = [];
      if (Array.isArray(c?.customFields) && c.customFields.length > 0) {
        c.customFields.forEach((cf) => {
          if (cf.value.trim()) {
            customerLines.push(`${cf.label.trim()}: ${cf.value.trim()}`);
          }
        });
      } else {
        if (c?.name?.trim()) customerLines.push(`Nama: ${c.name.trim()}`);
        if (c?.phone?.trim()) customerLines.push(`No. WA: ${c.phone.trim()}`);
        if (c?.address?.trim()) customerLines.push(`Alamat: ${c.address.trim()}`);
        if (c?.notes?.trim()) customerLines.push(`Catatan: ${c.notes.trim()}`);
      }

      if (customerLines.length > 0) {
        lines.push('');
        lines.push('*Data Pemesan:*');
        lines.push(...customerLines);
      }
    }

    if (closingText) {
      lines.push('');
      lines.push(closingText);
    }

    return lines.join('\n');
  }

  let grandTotal = 0;
  let totalQty = 0;
  let hasNumericPrice = false;

  lines.push('*Daftar Produk & Jumlah Pesanan:*');
  params.items.forEach((entry, idx) => {
    const variantLabel = entry.variant ? ` (${entry.variant})` : '';
    const destTag = entry.waDestinationLabel?.trim()
      ? ` — Tujuan: ${entry.waDestinationLabel.trim()}`
      : '';
    const lineTotal = entry.unitPrice * entry.qty;
    totalQty += entry.qty;
    if (entry.unitPrice > 0) {
      hasNumericPrice = true;
      grandTotal += lineTotal;
      const priceSuffix = showItemPrice ? ` (${formatRupiah(lineTotal)})` : '';
      lines.push(
        `${idx + 1}. ${entry.title}${variantLabel} — Jumlah: ${entry.qty}${priceSuffix}${destTag}`
      );
    } else {
      const priceSuffix = showItemPrice && entry.priceText ? ` (${entry.priceText})` : '';
      lines.push(
        `${idx + 1}. ${entry.title}${variantLabel} — Jumlah: ${entry.qty}${priceSuffix}${destTag}`
      );
    }
    if (showItemNotes && entry.itemNote?.trim()) {
      lines.push(`   Catatan: ${entry.itemNote.trim()}`);
    }
  });

  if (showSummary) {
    lines.push('');
    lines.push(`*Total Jumlah Pesanan: ${totalQty} pcs*`);
    if (hasNumericPrice) {
      lines.push(`*Total Estimasi: ${formatRupiah(grandTotal)}*`);
    }
  }

  const c = params.customer;
  const customerLines: string[] = [];
  if (showCustomerInfo) {
    if (Array.isArray(c?.customFields) && c.customFields.length > 0) {
      c.customFields.forEach((cf) => {
        if (cf.value.trim()) {
          customerLines.push(`${cf.label.trim()}: ${cf.value.trim()}`);
        }
      });
    } else {
      if (c?.name?.trim()) customerLines.push(`Nama: ${c.name.trim()}`);
      if (c?.phone?.trim()) customerLines.push(`No. WA: ${c.phone.trim()}`);
      if (c?.address?.trim()) customerLines.push(`Alamat: ${c.address.trim()}`);
      if (c?.notes?.trim()) customerLines.push(`Catatan: ${c.notes.trim()}`);
    }
  }

  const shippingLines: string[] = [];
  const hasPhysical = params.items.some((entry) => isPhysicalProductType(entry.productType));
  let selectedOptionLabel = '';
  if (showShippingDetails && hasPhysical && c?.shippingMethod) {
    const optIndex = SHIPPING_OPTIONS.findIndex((o) => o.id === c.shippingMethod);
    const opt = optIndex >= 0 ? SHIPPING_OPTIONS[optIndex] : undefined;
    const displayNum = c.shippingOptionNumber ?? (optIndex >= 0 ? optIndex + 1 : 1);
    const displayTitle = c.shippingOptionLabel?.trim() || opt?.title || '';
    if (displayTitle) {
      selectedOptionLabel = `${displayNum}. ${displayTitle}`;
      shippingLines.push(`Pilihan: ${selectedOptionLabel}`);
      if (c.arrivalTime?.trim()) {
        shippingLines.push(
          `${(c.arrivalTimeLabel ?? 'Waktu').trim()}: ${c.arrivalTime.trim()}`
        );
      }
      if (c.guestCount?.trim()) {
        shippingLines.push(
          `${(c.guestCountLabel ?? 'Jumlah Orang').trim()}: ${c.guestCount.trim()}`
        );
      }
      if (Array.isArray(c.checklistCheckedItems) && c.checklistCheckedItems.length > 0) {
        shippingLines.push('Konfirmasi Checklist:');
        c.checklistCheckedItems.forEach((txt) => {
          if (txt.trim()) shippingLines.push(`- [✓] ${txt.trim()}`);
        });
      } else if (c.checklistConfirmed && c.checklistText?.trim()) {
        shippingLines.push(`Konfirmasi: [✓] ${c.checklistText.trim()}`);
      }
      if (c.pickupNote?.trim()) {
        shippingLines.push(`Info Produk: ${c.pickupNote.trim()}`);
      }
      if (Array.isArray(c.shippingNotes) && c.shippingNotes.length > 0) {
        c.shippingNotes.forEach((grp) => {
          const cleanItems = (grp.items ?? []).map((x) => x.trim()).filter(Boolean);
          if (cleanItems.length === 0) return;
          const noteHeading = (grp.title?.trim() || 'Catatan').replace(/:+$/, '');
          if (cleanItems.length === 1) {
            shippingLines.push(`${noteHeading}: ${cleanItems[0]}`);
          } else {
            shippingLines.push(`${noteHeading}:`);
            cleanItems.forEach((it) => shippingLines.push(`- ${it}`));
          }
        });
      } else if (c.shippingNote?.trim()) {
        const noteHeading = (c.shippingNoteTitle?.trim() || 'Catatan:').replace(/:+$/, '');
        shippingLines.push(`${noteHeading}: ${c.shippingNote.trim()}`);
      }
    }
  }

  if (customerLines.length > 0 || shippingLines.length > 0) {
    lines.push('');
    const heading =
      customerLines.length > 0 && selectedOptionLabel
        ? '*Data Pemesan & Pilihan:*'
        : customerLines.length > 0
          ? '*Data Pemesan:*'
          : '*Pilihan Layanan / Pengiriman:*';
    lines.push(heading);
    lines.push(...customerLines, ...shippingLines);
  }

  if (closingText) {
    lines.push('');
    lines.push(closingText);
  }

  return lines.join('\n');
}

export function buildWhatsappOrderUrl(params: {
  phone?: string;
  storeName?: string;
  intro?: string;
  items: CartEntry[];
  customer?: Partial<CustomerOrderInfo>;
  orderGroups?: CheckoutWhatsappOrderGroup[];
  formatOptions?: WhatsappFormatOptions;
}): string {
  const targetPhone = normalizeWhatsappNumber(params.phone);
  const message = buildWhatsappOrderMessage(params);
  return `https://wa.me/${targetPhone}?text=${encodeURIComponent(message)}`;
}

export function buildTrainingWhatsappUrl(params: {
  phone?: string;
  heading?: string;
  batch?: string;
  schedule?: string;
  intro?: string;
  program?: TrainingProgramItem | null;
  checkedChecklist?: string[];
  checklistStatus?: Array<{ label: string; checked: boolean }>;
  formEntries?: Array<{ label: string; value: string }>;
}): string {
  const targetPhone = normalizeWhatsappNumber(params.phone);
  const intro =
    (params.intro ?? '').trim() ||
    'Halo, saya ingin konsultasi mengenai program pelatihan berikut:';
  const lines: string[] = [];
  lines.push(intro);
  lines.push('');

  if (params.heading?.trim()) {
    lines.push(`*Nama Pelatihan:* ${params.heading.trim()}`);
  }
  if (params.batch?.trim()) {
    lines.push(`*Angkatan:* ${params.batch.trim()}`);
  }
  if (params.schedule?.trim()) {
    lines.push(`*Tanggal:* ${params.schedule.trim()}`);
  }

  if (params.program) {
    lines.push('');
    lines.push('*Biaya & Program:*');
    lines.push(`Program: ${params.program.title}`);
    if (params.program.subtitle?.trim()) {
      lines.push(`Info: ${params.program.subtitle.trim()}`);
    }
    if (params.program.originalPrice?.trim()) {
      lines.push(`Biaya Normal: ${params.program.originalPrice.trim()}`);
    }
    if (params.program.price?.trim()) {
      lines.push(`Biaya: ${params.program.price.trim()}`);
    }
    if (params.program.discountLabel?.trim()) {
      lines.push(`Potongan: ${params.program.discountLabel.trim()}`);
    }
    if (params.program.cashbackLabel?.trim()) {
      lines.push(`Cashback: ${params.program.cashbackLabel.trim()}`);
    }
  }

  const checklistRows =
    params.checklistStatus && params.checklistStatus.length > 0
      ? params.checklistStatus.filter((it) => it.label.trim())
      : (params.checkedChecklist ?? [])
          .filter((it) => it.trim())
          .map((it) => ({ label: it.trim(), checked: true }));

  if (checklistRows.length > 0) {
    lines.push('');
    lines.push('*Checklist Syarat Berkas:*');
    checklistRows.forEach((item) => {
      lines.push(`- [${item.checked ? '✓' : ' '}] ${item.label.trim()}`);
    });
  }

  const formRows = (params.formEntries ?? []).filter((f) => f.label.trim());
  if (formRows.length > 0) {
    lines.push('');
    lines.push('*Formulir:*');
    formRows.forEach((f) => {
      lines.push(`- ${f.label.trim()}: ${f.value.trim() || '-'}`);
    });
  }

  return `https://wa.me/${targetPhone}?text=${encodeURIComponent(lines.join('\n'))}`;
}
