import type {
  BlockContent,
  BlockType,
  BuilderBlock,
  BuilderProject,
  BusinessCategoryId,
  CatalogCustomerField,
  CatalogShippingOptionConfig,
  CheckoutActionMode,
  CheckoutTrackId,
  ConsultFormField,
  ConsultQuestionItem,
  GlobalCartCheckoutConfig,
  GlobalCombinedCenterConfig,
  GlobalConsultCenterConfig,
  ItemOrderButtonStyle,
  OrderButtonDestination,
  OrderCanvasButton,
  OrderTypeCheckoutConfig,
  OrderTypeCheckoutPricingMode,
  OrderWaContact,
  ProductStockAssignment,
  ProductStockTypeConfig,
} from '../types/builder.ts';
import {
  DEFAULT_SHIPPING_NOTE,
  cloneDefaultCatalogShippingOptions,
  normalizeWhatsappNumber,
  resolveCatalogCustomerFields,
  resolveCatalogShippingOptions,
} from './cartHelpers.ts';
import { resolveWhatsappCenter } from './whatsappBuilder.ts';
import { MULTI_ITEM_CONTENT_KEYS } from './treeHelpers.ts';

export type CanvasWaKind =
  | 'admin_cta'
  | 'social_wa'
  | 'checkout'
  | 'mix_wa'
  | 'form'
  | 'button'
  | 'universal_action'
  | 'universal_cart';

export type CanvasWaCategory = 'konsultasi' | 'belanja';

export interface CanvasWaItemEntry {
  entryId: string;
  blockId: string;
  blockType: BlockType;
  blockTypeLabel: string;
  locationLabel: string;
  itemName: string;
  waCategory: CanvasWaCategory;
  waKind: CanvasWaKind;
  waKindLabel: string;
  enabled: boolean;
  enabledField?: keyof BlockContent;
  labelField?: keyof BlockContent;
  phoneField: keyof BlockContent;
  messageField?: keyof BlockContent;
  label: string;
  phone: string;
  message: string;
  defaultMessage: string;
  sampleProduct: string;
  samplePrice: string;
  supportsPlaceholder: boolean;
  /** Optional extra flag for button/action that uses raw wa.me URL */
  usesRawUrl?: boolean;
  /** Optional social link item ID when entry represents a WhatsApp icon inside a social block */
  socialLinkId?: string;
}

export interface SampleCartPreviewItem {
  id: string;
  title: string;
  price: string;
  unitPrice: number;
  image?: string;
}

const BLOCK_TYPE_READABLE: Partial<Record<BlockType, string>> = {
  button: 'Tombol',
  social: 'Ikon Sosial Media',
  floating_product_studio: 'Studio Produk Melayang',
  culinary_spin_slider: 'Slide Piring Kuliner',
  fnb_hero_slider: 'Hero Slider F&B',
  interactive_box_showcase: 'Etalase Box Interaktif',
  product_box_reveal: 'Box Produk Reveal',
  slide_mix_rasa: 'Slide Mix Rasa',
  mix_rasa: 'Mix Rasa',
  orbit_menu_showcase: 'Orbit Menu Melingkar',
  showcase_card: 'Kartu Produk',
  fnb_catalog: 'Katalog Menu F&B',
  catalog: 'Katalog Produk',
  training_catalog: 'Katalog Pelatihan',
  cart_button: 'Tombol Keranjang',
  consult_button: 'Tombol Konsultasi',
  form: 'Formulir WA',
  container: 'Kotak Isi',
  toggle_container: 'Kotak Buka-Tutup',
  row: 'Baris Kolom',
  bottom_sheet: 'Panel Geser Bawah',
  menu_icon: 'Ikon Menu',
  image: 'Gambar',
  text: 'Teks',
};

function parsePriceNum(raw?: string): number {
  const digits = String(raw ?? '').replace(/[^\d]/g, '');
  const n = Number(digits);
  return Number.isFinite(n) && n > 0 ? n : 35000;
}

function parseWaUrl(url?: string): { phone: string; message: string } | null {
  if (!url) return null;
  const trimmed = url.trim();
  const match = trimmed.match(/(?:wa\.me|api\.whatsapp\.com\/send\/?)(?:\/(\d+))?(?:\?(.*))?$/i);
  if (!match) return null;
  const params = new URLSearchParams(match[2] || '');
  const phone = match[1] || params.get('phone') || '';
  const message = params.get('text') || '';
  return { phone, message };
}

export function buildWaMeUrl(phone: string, message?: string): string {
  const clean = normalizeWhatsappNumber(phone);
  const msg = (message ?? '').trim();
  return msg
    ? `https://wa.me/${clean}?text=${encodeURIComponent(msg)}`
    : `https://wa.me/${clean}`;
}

function inferLegacyCheckoutFromProject(
  project?: Partial<BuilderProject>
): Partial<GlobalCartCheckoutConfig> {
  const out: Partial<GlobalCartCheckoutConfig> = {};
  if (!project) return out;
  const walk = (blocks?: BuilderBlock[]) => {
    if (!Array.isArray(blocks)) return;
    for (const blk of blocks) {
      const c = blk.content ?? {};
      if (!out.whatsappNumber) {
        const phone =
          c.catalogWhatsappNumber ||
          c.fnbSliderWhatsappNumber ||
          c.culinaryWhatsappNumber ||
          c.studioWhatsappNumber ||
          c.boxShowcaseWhatsappNumber ||
          c.boxRevealWhatsappNumber ||
          c.cartWhatsappNumber ||
          c.cardWhatsappNumber ||
          c.universalCartWhatsappNumber;
        const trimmed = typeof phone === 'string' ? phone.trim() : '';
        if (trimmed && trimmed !== '6281234567890') out.whatsappNumber = trimmed;
      }
      if (!out.storeName && (c.catalogStoreName || c.cartStoreName)) {
        out.storeName = (c.catalogStoreName || c.cartStoreName || '').trim();
      }
      if (!out.whatsappIntro && c.catalogWhatsappIntro?.trim()) {
        out.whatsappIntro = c.catalogWhatsappIntro.trim();
      }
      if (!out.floatingCartPosition) {
        const pos =
          c.fnbFloatingCartPosition ||
          c.fnbSliderFloatingCartPosition ||
          c.culinaryFloatingCartPosition ||
          c.studioFloatingCartPosition ||
          c.boxShowcaseFloatingCartPosition ||
          c.boxRevealFloatingCartPosition ||
          c.mixRasaFloatingCartPosition ||
          c.slideMixFloatingCartPosition ||
          c.cartFloatingPosition ||
          c.universalCartFloatingPosition;
        if (pos) out.floatingCartPosition = pos;
      }
      if (!out.floatingCartBg) {
        const bg =
          c.fnbFloatingCartBg ||
          c.fnbSliderFloatingCartBg ||
          c.culinaryFloatingCartBg ||
          c.studioFloatingCartBg ||
          c.boxShowcaseFloatingCartBg ||
          c.boxRevealFloatingCartBg ||
          c.mixRasaFloatingCartBg ||
          c.slideMixFloatingCartBg ||
          c.cartFloatingBg ||
          c.universalCartFloatingBg;
        if (bg) out.floatingCartBg = bg;
      }
      if (!out.floatingCartLabel) {
        const lbl =
          c.fnbFloatingCartLabel ||
          c.fnbSliderFloatingCartLabel ||
          c.culinaryFloatingCartLabel ||
          c.studioFloatingCartLabel ||
          c.boxShowcaseFloatingCartLabel ||
          c.boxRevealFloatingCartLabel ||
          c.mixRasaFloatingCartLabel ||
          c.slideMixFloatingCartLabel ||
          c.cartFloatingLabel ||
          c.universalCartFloatingLabel;
        if (lbl && lbl.trim()) out.floatingCartLabel = lbl.trim();
      }
      if (out.floatingCartOffsetY === undefined && typeof c.fnbFloatingCartOffsetY === 'number') {
        out.floatingCartOffsetY = c.fnbFloatingCartOffsetY;
      }
      if (
        !out.customerFields &&
        Array.isArray(c.catalogCustomerFields) &&
        c.catalogCustomerFields.length > 0
      ) {
        out.customerFields = c.catalogCustomerFields;
      }
      if (
        !out.shippingOptions &&
        Array.isArray(c.catalogShippingOptions) &&
        c.catalogShippingOptions.length > 0
      ) {
        out.shippingOptions = resolveCatalogShippingOptions({
          catalogShippingOptions: c.catalogShippingOptions,
        });
      }
      if (blk.children?.length) walk(blk.children);
      if (c.topSlotBlocks?.length) walk(c.topSlotBlocks);
      if (c.cardFooterBlocks?.length) walk(c.cardFooterBlocks);
      if (c.actionSheetBlocks?.length) walk(c.actionSheetBlocks);
      const itemArrays = [
        c.floatingStudioItems,
        c.fnbSliderItems,
        c.culinarySpinItems,
        c.catalogItems,
        c.fnbItems,
        c.boxShowcaseItems,
        c.boxRevealItems,
        c.trainingPrograms,
        c.carouselItems,
        c.mixRasaFlavors,
        c.slideMixFlavors,
      ];
      for (const arr of itemArrays) {
        if (!Array.isArray(arr)) continue;
        for (const it of arr) {
          if (Array.isArray(it?.extraBlocks) && it.extraBlocks.length) {
            walk(it.extraBlocks);
          }
        }
      }
    }
  };
  walk(project.blocks);
  for (const pg of project.pages ?? []) walk(pg.blocks);
  if (project.bottomNavbar?.enabled) {
    for (const nav of project.bottomNavbar.items ?? []) {
      if (nav.enabled !== false && nav.action === 'sheet') {
        walk(nav.children);
      }
    }
  }
  return out;
}

export function createDefaultGlobalCartCheckout(
  project?: Partial<BuilderProject>
): GlobalCartCheckoutConfig {
  const waCenter = resolveWhatsappCenter(project);
  const legacy = inferLegacyCheckoutFromProject(project);
  return {
    enabled: true,
    whatsappNumber: waCenter.mainPhone || legacy.whatsappNumber || '',
    storeName: legacy.storeName || project?.title?.trim() || 'Toko Kami',
    whatsappIntro: legacy.whatsappIntro || 'Halo, saya ingin memesan produk berikut:',
    askCustomerInfo: true,
    customerFields:
      legacy.customerFields || resolveCatalogCustomerFields({ catalogProductType: 'physical' }),
    shippingEnabled: true,
    shippingSectionTitle: 'Opsi Pengiriman / Layanan',
    shippingOptions: legacy.shippingOptions || cloneDefaultCatalogShippingOptions(),
    shippingNote: DEFAULT_SHIPPING_NOTE,
    floatingCartEnabled: true,
    floatingCartPosition: legacy.floatingCartPosition || 'bottom-floating',
    floatingCartOffsetY: legacy.floatingCartOffsetY ?? 16,
    floatingCartLabel: legacy.floatingCartLabel || 'Lihat Keranjang',
    floatingCartBg: legacy.floatingCartBg || project?.theme?.accentColor || '#059669',
    floatingCartAlwaysShow: false,
    checkoutAccentColor: legacy.floatingCartBg || '#059669',
    checkoutButtonLabel: 'Kirim Pesanan via WhatsApp',
    updatedAt: Date.now(),
  };
}

export function resolveGlobalCartCheckout(
  project?: Partial<BuilderProject>
): GlobalCartCheckoutConfig {
  const defaults = createDefaultGlobalCartCheckout(project);
  const existing = project?.cartCheckout;
  if (!existing) {
    return defaults;
  }
  return {
    ...defaults,
    ...existing,
    enabled: existing.enabled !== false,
    checkoutTrack: existing.checkoutTrack ?? defaults.checkoutTrack ?? 'belanja_fisik',
    checkoutActionMode: existing.checkoutActionMode ?? defaults.checkoutActionMode ?? 'cart',
    storeName:
      typeof existing.storeName === 'string' && existing.storeName.trim()
        ? existing.storeName
        : defaults.storeName,
    storeLocation: existing.storeLocation,
    whatsappNumber: (() => {
      if (Array.isArray(existing.waContacts) && existing.waContacts.length > 0) {
        const primary =
          existing.waContacts.find((c) => c.isPrimary) || existing.waContacts[0];
        if (typeof primary?.phone === 'string') return primary.phone;
      }
      return typeof existing.whatsappNumber === 'string'
        ? existing.whatsappNumber
        : defaults.whatsappNumber;
    })(),
    whatsappIntro:
      typeof existing.whatsappIntro === 'string' ? existing.whatsappIntro : defaults.whatsappIntro,
    askCustomerInfo: existing.askCustomerInfo ?? defaults.askCustomerInfo,
    customerFields:
      Array.isArray(existing.customerFields) && existing.customerFields.length > 0
        ? existing.customerFields
        : defaults.customerFields,
    shippingEnabled: existing.shippingEnabled ?? defaults.shippingEnabled,
    shippingSectionTitle:
      typeof existing.shippingSectionTitle === 'string' && existing.shippingSectionTitle.trim()
        ? existing.shippingSectionTitle
        : defaults.shippingSectionTitle,
    shippingOptions:
      Array.isArray(existing.shippingOptions) && existing.shippingOptions.length > 0
        ? resolveCatalogShippingOptions({ catalogShippingOptions: existing.shippingOptions })
        : defaults.shippingOptions,
    shippingNote:
      typeof existing.shippingNote === 'string' ? existing.shippingNote : defaults.shippingNote,
    floatingCartEnabled: existing.floatingCartEnabled ?? defaults.floatingCartEnabled,
    floatingCartPosition: existing.floatingCartPosition ?? defaults.floatingCartPosition,
    floatingCartOffsetY:
      typeof existing.floatingCartOffsetY === 'number'
        ? Math.max(0, Math.min(120, existing.floatingCartOffsetY))
        : defaults.floatingCartOffsetY,
    floatingCartLabel:
      typeof existing.floatingCartLabel === 'string' && existing.floatingCartLabel.trim()
        ? existing.floatingCartLabel
        : defaults.floatingCartLabel,
    floatingCartBg: existing.floatingCartBg || defaults.floatingCartBg,
    floatingCartAlwaysShow: Boolean(existing.floatingCartAlwaysShow),
    floatingCartDisplay: existing.floatingCartDisplay,
    stockTypes: existing.stockTypes,
    groupProductNotes: existing.groupProductNotes,
    itemProductNotes: existing.itemProductNotes,
    groupStockMap: existing.groupStockMap,
    itemStockMap: existing.itemStockMap,
    checkoutAccentColor: existing.checkoutAccentColor || defaults.checkoutAccentColor,
    checkoutButtonLabel:
      typeof existing.checkoutButtonLabel === 'string' && existing.checkoutButtonLabel.trim()
        ? existing.checkoutButtonLabel
        : defaults.checkoutButtonLabel,
    consultCenter: existing.consultCenter,
    combinedCenter: existing.combinedCenter,
    updatedAt: typeof existing.updatedAt === 'number' ? existing.updatedAt : Date.now(),
  };
}

export const DEFAULT_GLOBAL_CONSULT_QUESTIONS: ConsultQuestionItem[] = [
  { id: 'cq_1', text: 'Tanya harga & daftar paket', tag: 'Harga' },
  { id: 'cq_2', text: 'Cek ketersediaan / jadwal', tag: 'Jadwal' },
  { id: 'cq_3', text: 'Konsultasi kebutuhan saya', tag: 'Konsultasi' },
  { id: 'cq_4', text: 'Cara pemesanan & pengiriman', tag: 'Pesan' },
];

export const DEFAULT_GLOBAL_CONSULT_FIELDS: ConsultFormField[] = [
  { id: 'cf_name', label: 'Nama Lengkap', placeholder: 'Masukkan nama Anda', type: 'text', required: true },
  { id: 'cf_phone', label: 'Nomor WhatsApp', placeholder: 'Contoh: 0812xxxx', type: 'tel', required: false },
  {
    id: 'cf_note',
    label: 'Pertanyaan / Catatan Tambahan',
    placeholder: 'Tulis detail kebutuhan atau pertanyaan Anda...',
    type: 'textarea',
    required: false,
  },
];

function findFirstConsultBlock(project?: Partial<BuilderProject>): BuilderBlock | null {
  let found: BuilderBlock | null = null;
  const walk = (list?: BuilderBlock[]) => {
    if (!Array.isArray(list) || found) return;
    for (const blk of list) {
      if (blk.type === 'consult_button') {
        found = blk;
        return;
      }
      if (blk.children?.length) walk(blk.children);
      if (blk.content?.topSlotBlocks?.length) walk(blk.content.topSlotBlocks);
      if (blk.content?.cardFooterBlocks?.length) walk(blk.content.cardFooterBlocks);
      if (blk.content?.actionSheetBlocks?.length) walk(blk.content.actionSheetBlocks);
      const contentRec = blk.content as Record<string, unknown> | undefined;
      if (contentRec && !found) {
        for (const key of MULTI_ITEM_CONTENT_KEYS) {
          const arr = contentRec[key];
          if (!Array.isArray(arr)) continue;
          for (const item of arr as Array<{ extraBlocks?: BuilderBlock[] }>) {
            if (Array.isArray(item?.extraBlocks) && item.extraBlocks.length > 0) {
              walk(item.extraBlocks);
              if (found) break;
            }
          }
          if (found) break;
        }
      }
    }
  };
  walk(project?.blocks);
  if (!found && project?.pages) {
    for (const pg of project.pages) {
      walk(pg.blocks);
      if (found) break;
    }
  }
  if (!found && project?.bottomNavbar?.enabled) {
    for (const nav of project.bottomNavbar.items ?? []) {
      if (nav.enabled !== false && nav.action === 'sheet') walk(nav.children);
      if (found) break;
    }
  }
  return found;
}

export function createDefaultGlobalConsultCenter(
  project?: Partial<BuilderProject>
): GlobalConsultCenterConfig {
  const waCenter = resolveWhatsappCenter(project);
  const firstConsult = findFirstConsultBlock(project);
  const c = firstConsult?.content ?? {};
  const questions =
    Array.isArray(c.consultQuestions) && c.consultQuestions.length > 0
      ? c.consultQuestions.map((q) => ({ ...q }))
      : DEFAULT_GLOBAL_CONSULT_QUESTIONS.map((q) => ({ ...q }));
  const formFields =
    Array.isArray(c.consultFormFields) && c.consultFormFields.length > 0
      ? c.consultFormFields.map((f) => ({ ...f }))
      : DEFAULT_GLOBAL_CONSULT_FIELDS.map((f) => ({ ...f }));
  const qCount = questions.filter((q) => q.text.trim()).length;

  return {
    enabled: true,
    floatingEnabled: c.consultFloatingEnabled !== false,
    floatingAlwaysShow: false,
    floatingTitle: c.consultFloatingLabel?.trim() || c.consultButtonLabel?.trim() || 'Tanya Admin',
    floatingSubtitle:
      c.consultFloatingSubtitle?.trim() ||
      (qCount > 0 ? `${qCount} topik siap tanya` : 'Butuh bantuan cepat?'),
    floatingActionLabel: c.consultFloatingActionLabel?.trim() || 'Lihat Konsultasi',
    floatingBg: c.consultFloatingBg || c.consultAccentColor || '#059669',
    floatingTextColor: c.consultFloatingTextColor || '#FFFFFF',
    floatingPosition: c.consultFloatingPosition || 'bottom-floating',
    floatingOffsetY: c.consultFloatingOffsetY ?? 16,
    pageTitle: c.consultModalTitle?.trim() || c.consultTitle?.trim() || 'Konsultasi & Tanya Admin',
    pageSubtitle:
      c.consultModalSubtitle?.trim() ||
      'Pilih pertanyaan atau isi formulir di bawah lalu kirim ke WhatsApp.',
    backButtonLabel: 'Kembali',
    accentColor: c.consultAccentColor || '#059669',
    whatsappNumber: c.consultWaNumber?.trim() || waCenter.mainPhone || '',
    whatsappIntro:
      c.consultWaIntro?.trim() ||
      `Halo Admin${project?.title ? ` ${project.title}` : ''}, saya ingin berkonsultasi:`,
    sendButtonLabel: c.consultSendButtonLabel?.trim() || 'Kirim ke WhatsApp',
    questions,
    formFields,
    extraInfoTitle: c.consultExtraInfoTitle?.trim() || 'Jam Layanan Admin',
    extraInfoText:
      c.consultExtraInfoText?.trim() || 'Senin - Sabtu, 08.00 - 20.00 WIB. Respon cepat via WhatsApp.',
  };
}

export function resolveGlobalConsultCenter(
  project?: Partial<BuilderProject>
): GlobalConsultCenterConfig {
  const defaults = createDefaultGlobalConsultCenter(project);
  const existing = project?.cartCheckout?.consultCenter;
  if (!existing) return defaults;
  return {
    ...defaults,
    ...existing,
    enabled: existing.enabled !== false,
    floatingEnabled: existing.floatingEnabled !== false,
    floatingAlwaysShow: Boolean(existing.floatingAlwaysShow),
    floatingTitle: existing.floatingTitle?.trim() || defaults.floatingTitle,
    floatingSubtitle:
      typeof existing.floatingSubtitle === 'string'
        ? existing.floatingSubtitle
        : defaults.floatingSubtitle,
    floatingActionLabel: existing.floatingActionLabel?.trim() || defaults.floatingActionLabel,
    floatingBg: existing.floatingBg || defaults.floatingBg,
    floatingTextColor: existing.floatingTextColor || defaults.floatingTextColor,
    floatingPosition: existing.floatingPosition || defaults.floatingPosition,
    floatingOffsetY:
      typeof existing.floatingOffsetY === 'number'
        ? Math.max(0, Math.min(120, existing.floatingOffsetY))
        : defaults.floatingOffsetY,
    pageTitle: existing.pageTitle?.trim() || defaults.pageTitle,
    pageSubtitle:
      typeof existing.pageSubtitle === 'string' ? existing.pageSubtitle : defaults.pageSubtitle,
    backButtonLabel: existing.backButtonLabel?.trim() || defaults.backButtonLabel,
    accentColor: existing.accentColor || defaults.accentColor,
    whatsappNumber:
      typeof existing.whatsappNumber === 'string'
        ? existing.whatsappNumber
        : defaults.whatsappNumber,
    whatsappIntro:
      typeof existing.whatsappIntro === 'string' ? existing.whatsappIntro : defaults.whatsappIntro,
    sendButtonLabel: existing.sendButtonLabel?.trim() || defaults.sendButtonLabel,
    questions: Array.isArray(existing.questions) ? existing.questions : defaults.questions,
    formFields: Array.isArray(existing.formFields) ? existing.formFields : defaults.formFields,
    extraInfoTitle:
      typeof existing.extraInfoTitle === 'string'
        ? existing.extraInfoTitle
        : defaults.extraInfoTitle,
    extraInfoText:
      typeof existing.extraInfoText === 'string' ? existing.extraInfoText : defaults.extraInfoText,
  };
}

export function createDefaultGlobalCombinedCenter(
  project?: Partial<BuilderProject>
): GlobalCombinedCenterConfig {
  const cartCfg = resolveGlobalCartCheckout(project);
  const consultCfg = resolveGlobalConsultCenter(project);
  return {
    mode: 'auto',
    position: cartCfg.floatingCartPosition || 'bottom-floating',
    offsetY: cartCfg.floatingCartOffsetY ?? 16,
    shopBg: cartCfg.floatingCartBg || '#EF4444',
    shopTextColor: '#FFFFFF',
    shopActionLabel: cartCfg.floatingCartLabel || 'Lihat Pesanan',
    shopEmptySubtitle: 'Keranjang Belanja',
    shopEmptyTitle: 'Belum ada pesanan',
    consultBg: consultCfg.floatingBg || '#059669',
    consultTextColor: consultCfg.floatingTextColor || '#FFFFFF',
    consultSubtitle: consultCfg.floatingSubtitle || 'Butuh bantuan?',
    consultTitle: consultCfg.floatingTitle || 'Tanya Admin',
    consultActionLabel: consultCfg.floatingActionLabel || 'Lihat Konsultasi',
    backButtonLabel: 'Kembali',
    pageTitle: 'Pesanan & Konsultasi',
    shopSectionTitle: 'Ringkasan Belanja',
    consultSectionTitle: 'Konsultasi & Tanya Admin',
    combinedSendLabel: 'Kirim Pesanan & Konsultasi via WhatsApp',
    accentColor: cartCfg.checkoutAccentColor || '#059669',
  };
}

export function resolveGlobalCombinedCenter(
  project?: Partial<BuilderProject>
): GlobalCombinedCenterConfig {
  const defaults = createDefaultGlobalCombinedCenter(project);
  const existing = project?.cartCheckout?.combinedCenter;
  if (!existing) return defaults;
  return {
    ...defaults,
    ...existing,
    mode:
      existing.mode === 'always' || existing.mode === 'off' || existing.mode === 'auto'
        ? existing.mode
        : defaults.mode,
    position: existing.position || defaults.position,
    offsetY:
      typeof existing.offsetY === 'number'
        ? Math.max(0, Math.min(120, existing.offsetY))
        : defaults.offsetY,
    shopBg: existing.shopBg || defaults.shopBg,
    shopTextColor: existing.shopTextColor || defaults.shopTextColor,
    shopActionLabel: existing.shopActionLabel?.trim() || defaults.shopActionLabel,
    shopEmptySubtitle: existing.shopEmptySubtitle?.trim() || defaults.shopEmptySubtitle,
    shopEmptyTitle: existing.shopEmptyTitle?.trim() || defaults.shopEmptyTitle,
    consultBg: existing.consultBg || defaults.consultBg,
    consultTextColor: existing.consultTextColor || defaults.consultTextColor,
    consultSubtitle:
      typeof existing.consultSubtitle === 'string'
        ? existing.consultSubtitle
        : defaults.consultSubtitle,
    consultTitle: existing.consultTitle?.trim() || defaults.consultTitle,
    consultActionLabel: existing.consultActionLabel?.trim() || defaults.consultActionLabel,
    backButtonLabel: existing.backButtonLabel?.trim() || defaults.backButtonLabel,
    pageTitle: existing.pageTitle?.trim() || defaults.pageTitle,
    shopSectionTitle: existing.shopSectionTitle?.trim() || defaults.shopSectionTitle,
    consultSectionTitle: existing.consultSectionTitle?.trim() || defaults.consultSectionTitle,
    combinedSendLabel: existing.combinedSendLabel?.trim() || defaults.combinedSendLabel,
    accentColor: existing.accentColor || defaults.accentColor,
  };
}

export function extractCanvasWaItems(project: BuilderProject): CanvasWaItemEntry[] {
  const entries: CanvasWaItemEntry[] = [];
  const seen = new Set<string>();

  const pushEntry = (entry: CanvasWaItemEntry) => {
    if (seen.has(entry.entryId)) return;
    seen.add(entry.entryId);
    entries.push(entry);
  };

  const visitList = (blocks: BuilderBlock[] | undefined, locationLabel: string) => {
    if (!Array.isArray(blocks)) return;
    for (const blk of blocks) {
      const c = blk.content ?? {};
      const typeLabel = BLOCK_TYPE_READABLE[blk.type] || blk.type;
      const baseName =
        blk.label?.trim() ||
        c.cardTitle?.trim() ||
        c.studioStoreName?.trim() ||
        c.culinaryStoreName?.trim() ||
        c.fnbSliderStoreName?.trim() ||
        c.catalogStoreName?.trim() ||
        c.formTitle?.trim() ||
        c.text?.trim() ||
        typeLabel;

      // 1. Sliders & Product Showcases with Admin/Consultation CTA + Checkout WA
      if (
        blk.type === 'floating_product_studio' ||
        blk.type === 'culinary_spin_slider' ||
        blk.type === 'fnb_hero_slider' ||
        blk.type === 'interactive_box_showcase' ||
        blk.type === 'product_box_reveal' ||
        blk.type === 'slide_mix_rasa' ||
        blk.type === 'orbit_menu_showcase'
      ) {
        const firstItem =
          blk.type === 'floating_product_studio'
            ? c.floatingStudioItems?.[0]
            : blk.type === 'culinary_spin_slider'
            ? c.culinarySpinItems?.[0]
            : blk.type === 'fnb_hero_slider'
            ? c.fnbSliderItems?.[0]
            : blk.type === 'interactive_box_showcase'
            ? c.boxShowcaseItems?.[0]
            : blk.type === 'product_box_reveal'
            ? c.boxRevealItems?.[0]
            : blk.type === 'orbit_menu_showcase'
            ? c.orbitMenuItems?.[0]
            : undefined;
        const firstSlideMixFlavor = blk.type === 'slide_mix_rasa' ? c.slideMixFlavors?.[0] : undefined;
        const sampleProduct = firstItem?.title || firstSlideMixFlavor?.name || 'Produk Unggulan';
        const samplePrice = firstItem?.price || firstSlideMixFlavor?.price || 'Rp 35.000';
        const isStudio = blk.type === 'floating_product_studio';

        // Admin / Konsultasi CTA button — tampilkan hanya jika tombol konsultasi/tanya admin diaktifkan
        if (Boolean(c.adminCtaEnabled) && (c.adminCtaActionType ?? 'whatsapp') === 'whatsapp') {
          pushEntry({
            entryId: `${blk.id}::admin_cta`,
            blockId: blk.id,
            blockType: blk.type,
            blockTypeLabel: typeLabel,
            locationLabel,
            itemName: baseName,
            waCategory: 'konsultasi',
            waKind: 'admin_cta',
            waKindLabel: isStudio ? 'Tombol Konsultasi WA' : 'Tombol Tanya Admin WA',
            enabled: Boolean(c.adminCtaEnabled),
            enabledField: 'adminCtaEnabled',
            labelField: 'adminCtaLabel',
            phoneField: 'adminCtaWhatsappNumber',
            messageField: 'adminCtaWhatsappMessage',
            label: (c.adminCtaLabel ?? '').trim() || (isStudio ? 'Konsultasi' : 'Tanya Admin'),
            phone: c.adminCtaWhatsappNumber ?? '',
            message: c.adminCtaWhatsappMessage ?? '',
            defaultMessage: isStudio
              ? 'Halo Admin, saya ingin konsultasi tentang {produk}.'
              : 'Halo Admin, saya ingin bertanya tentang {produk}.',
            sampleProduct,
            samplePrice,
            supportsPlaceholder: true,
          });
        }

        // Slide Mix Rasa direct WA order button (Belanja)
        if (blk.type === 'slide_mix_rasa') {
          pushEntry({
            entryId: `${blk.id}::slide_mix_wa`,
            blockId: blk.id,
            blockType: blk.type,
            blockTypeLabel: typeLabel,
            locationLabel,
            itemName: baseName,
            waCategory: 'belanja',
            waKind: 'mix_wa',
            waKindLabel: 'Pesan WA Mix Rasa',
            enabled: c.slideMixWaEnabled !== false,
            enabledField: 'slideMixWaEnabled',
            labelField: 'slideMixWaLabel',
            phoneField: 'slideMixWaNumber',
            messageField: 'slideMixWaIntro',
            label: (c.slideMixWaLabel ?? '').trim() || 'Pesan Mix via WA',
            phone: c.slideMixWaNumber ?? '',
            message: c.slideMixWaIntro ?? '',
            defaultMessage: 'Halo, saya ingin memesan Mix Rasa {rasa1} + {rasa2} ({harga}).',
            sampleProduct: `${c.slideMixFlavors?.[0]?.name || 'Rasa A'} + ${c.slideMixFlavors?.[1]?.name || 'Rasa B'}`,
            samplePrice,
            supportsPlaceholder: true,
          });
        } else if (blk.type !== 'product_box_reveal' || c.boxRevealShowCartButton !== false) {
          // Checkout WA number on slider (Belanja)
          const checkoutPhoneField: keyof BlockContent =
            blk.type === 'floating_product_studio'
              ? 'studioWhatsappNumber'
              : blk.type === 'culinary_spin_slider'
              ? 'culinaryWhatsappNumber'
              : blk.type === 'fnb_hero_slider'
              ? 'fnbSliderWhatsappNumber'
              : blk.type === 'interactive_box_showcase'
              ? 'boxShowcaseWhatsappNumber'
              : blk.type === 'orbit_menu_showcase'
              ? 'orbitMenuWhatsappNumber'
              : 'boxRevealWhatsappNumber';
          pushEntry({
            entryId: `${blk.id}::checkout`,
            blockId: blk.id,
            blockType: blk.type,
            blockTypeLabel: typeLabel,
            locationLabel,
            itemName: baseName,
            waCategory: 'belanja',
            waKind: 'checkout',
            waKindLabel: 'Keranjang Produk',
            enabled: true,
            phoneField: checkoutPhoneField,
            messageField: 'catalogWhatsappIntro',
            label: 'Checkout Keranjang',
            phone: String(c[checkoutPhoneField] ?? ''),
            message: c.catalogWhatsappIntro ?? '',
            defaultMessage: 'Halo, saya ingin memesan produk berikut:',
            sampleProduct,
            samplePrice,
            supportsPlaceholder: false,
          });
        }
      }

      // 2. Mix Rasa (Belanja)
      if (blk.type === 'mix_rasa') {
        const firstMix = c.mixRasaFlavors?.[0];
        pushEntry({
          entryId: `${blk.id}::mix_wa`,
          blockId: blk.id,
          blockType: blk.type,
          blockTypeLabel: typeLabel,
          locationLabel,
          itemName: baseName,
          waCategory: 'belanja',
          waKind: 'mix_wa',
          waKindLabel: 'Pesan WA Mix Rasa',
          enabled: c.mixRasaWaEnabled !== false,
          enabledField: 'mixRasaWaEnabled',
          labelField: 'mixRasaWaLabel',
          phoneField: 'mixRasaWaNumber',
          messageField: 'mixRasaWaIntro',
          label: (c.mixRasaWaLabel ?? '').trim() || 'Pesan via WA',
          phone: c.mixRasaWaNumber ?? '',
          message: c.mixRasaWaIntro ?? '',
          defaultMessage: 'Halo, saya ingin pesan Mix Rasa {produk}.',
          sampleProduct: firstMix?.name || 'Mix 2 Rasa',
          samplePrice: firstMix?.price || 'Rp 30.000',
          supportsPlaceholder: true,
        });
      }

      // 3. Katalog Menu F&B & Katalog Produk (Belanja)
      if (blk.type === 'fnb_catalog' || blk.type === 'catalog') {
        const firstItem = blk.type === 'fnb_catalog' ? c.fnbItems?.[0] : c.catalogItems?.[0];
        pushEntry({
          entryId: `${blk.id}::checkout`,
          blockId: blk.id,
          blockType: blk.type,
          blockTypeLabel: typeLabel,
          locationLabel,
          itemName: baseName,
          waCategory: 'belanja',
          waKind: 'checkout',
          waKindLabel: 'Keranjang Katalog',
          enabled: true,
          phoneField: 'catalogWhatsappNumber',
          messageField: 'catalogWhatsappIntro',
          label: 'Checkout Katalog',
          phone: c.catalogWhatsappNumber ?? '',
          message: c.catalogWhatsappIntro ?? '',
          defaultMessage: 'Halo, saya ingin memesan menu berikut:',
          sampleProduct: firstItem?.title || 'Menu Pilihan',
          samplePrice: firstItem?.price || 'Rp 25.000',
          supportsPlaceholder: false,
        });
      }

      // 4. Tombol Keranjang (Belanja)
      if (blk.type === 'cart_button') {
        pushEntry({
          entryId: `${blk.id}::checkout`,
          blockId: blk.id,
          blockType: blk.type,
          blockTypeLabel: typeLabel,
          locationLabel,
          itemName: c.cartProductName?.trim() || baseName,
          waCategory: 'belanja',
          waKind: 'checkout',
          waKindLabel: 'Tombol Keranjang',
          enabled: true,
          labelField: 'cartButtonLabel',
          phoneField: 'cartWhatsappNumber',
          label: c.cartButtonLabel?.trim() || 'Tambah ke Keranjang',
          phone: c.cartWhatsappNumber ?? '',
          message: '',
          defaultMessage: 'Halo, saya ingin memesan produk berikut:',
          sampleProduct: c.cartProductName?.trim() || 'Produk Pilihan',
          samplePrice: c.cartProductPrice?.trim() || 'Rp 50.000',
          supportsPlaceholder: false,
        });
      }

      // 5. Kartu Produk (3D Pop-Out / Store Card) (Belanja)
      if (
        blk.type === 'showcase_card' &&
        (c.cardVariant === 'popout_product' || c.cardVariant === 'store_card') &&
        c.cardEnableCart &&
        !c.universalCartEnabled
      ) {
        pushEntry({
          entryId: `${blk.id}::card_checkout`,
          blockId: blk.id,
          blockType: blk.type,
          blockTypeLabel:
            c.cardVariant === 'popout_product' ? 'Kartu Produk 3D Pop-Out' : 'Kartu Toko',
          locationLabel,
          itemName: c.cardTitle?.trim() || baseName,
          waCategory: 'belanja',
          waKind: 'checkout',
          waKindLabel: 'Keranjang Kartu Produk',
          enabled: Boolean(c.cardEnableCart),
          phoneField: 'cardWhatsappNumber',
          label: 'Keranjang Kartu',
          phone: c.cardWhatsappNumber ?? '',
          message: '',
          defaultMessage: 'Halo, saya ingin memesan produk berikut:',
          sampleProduct: c.cardTitle?.trim() || 'Produk 3D',
          samplePrice: c.cardPrice?.trim() || 'Rp 150.000',
          supportsPlaceholder: false,
        });
      }

      // 6. Formulir WhatsApp (Konsultasi)
      if (blk.type === 'form') {
        pushEntry({
          entryId: `${blk.id}::form_wa`,
          blockId: blk.id,
          blockType: blk.type,
          blockTypeLabel: typeLabel,
          locationLabel,
          itemName: c.formTitle?.trim() || 'Formulir Pemesanan',
          waCategory: 'konsultasi',
          waKind: 'form',
          waKindLabel: 'Formulir ke WhatsApp',
          enabled: c.formWhatsappEnabled !== false,
          enabledField: 'formWhatsappEnabled',
          labelField: 'submitLabel',
          phoneField: 'formWhatsappNumber',
          label: c.submitLabel?.trim() || 'Kirim via WhatsApp',
          phone: c.formWhatsappNumber ?? '',
          message: '',
          defaultMessage: 'Halo Admin, berikut data formulir yang saya isi:',
          sampleProduct: c.formTitle?.trim() || 'Formulir',
          samplePrice: '',
          supportsPlaceholder: false,
        });
      }

      // 7. Katalog Pelatihan (training_catalog) (Konsultasi)
      if (blk.type === 'training_catalog') {
        const firstProgram = c.trainingPrograms?.[0];
        pushEntry({
          entryId: `${blk.id}::training_wa`,
          blockId: blk.id,
          blockType: blk.type,
          blockTypeLabel: typeLabel,
          locationLabel,
          itemName: c.trainingHeading?.trim() || baseName,
          waCategory: 'konsultasi',
          waKind: 'admin_cta',
          waKindLabel: 'Konsultasi Pelatihan WA',
          enabled: true,
          labelField: 'trainingWaButtonLabel',
          phoneField: 'trainingWaNumber',
          messageField: 'trainingWaIntro',
          label: c.trainingWaButtonLabel?.trim() || 'Konsultasi via WhatsApp',
          phone: c.trainingWaNumber ?? '',
          message: c.trainingWaIntro ?? '',
          defaultMessage: 'Halo Admin, saya ingin mendaftar / konsultasi pelatihan ini.',
          sampleProduct: firstProgram?.title || c.trainingHeading?.trim() || 'Program Pelatihan',
          samplePrice: firstProgram?.price || '',
          supportsPlaceholder: false,
        });
      }

      // 7b. Tombol Konsultasi / Tanya Admin (consult_button)
      if (blk.type === 'consult_button') {
        pushEntry({
          entryId: `${blk.id}::consult_wa`,
          blockId: blk.id,
          blockType: blk.type,
          blockTypeLabel: typeLabel,
          locationLabel,
          itemName: c.consultTitle?.trim() || c.consultButtonLabel?.trim() || baseName,
          waCategory: 'konsultasi',
          waKind: 'admin_cta',
          waKindLabel: 'Konsultasi & Tanya Admin',
          enabled: c.consultFloatingEnabled !== false,
          enabledField: 'consultFloatingEnabled',
          labelField: 'consultButtonLabel',
          phoneField: 'consultWaNumber',
          messageField: 'consultWaIntro',
          label: c.consultButtonLabel?.trim() || 'Tanya Admin',
          phone: c.consultWaNumber ?? '',
          message: c.consultWaIntro ?? '',
          defaultMessage: 'Halo Admin, saya ingin berkonsultasi:',
          sampleProduct: c.consultTitle?.trim() || 'Konsultasi Admin',
          samplePrice: '',
          supportsPlaceholder: false,
        });
      }

      // 8. Ikon WhatsApp di blok Sosial Media (Konsultasi)
      if (blk.type === 'social' && Array.isArray(c.socialItems)) {
        for (const soc of c.socialItems) {
          if (soc.platform === 'whatsapp' && soc.visible !== false) {
            const parsed = parseWaUrl(soc.url);
            pushEntry({
              entryId: `${blk.id}::social_wa::${soc.id}`,
              blockId: blk.id,
              blockType: blk.type,
              blockTypeLabel: typeLabel,
              locationLabel,
              itemName: baseName === typeLabel ? 'Ikon WhatsApp' : `${baseName} · Ikon WA`,
              waCategory: 'konsultasi',
              waKind: 'social_wa',
              waKindLabel: 'Ikon WhatsApp',
              enabled: true,
              phoneField: 'url',
              messageField: 'url',
              label: 'Ikon WhatsApp',
              phone: parsed?.phone ?? '',
              message: parsed?.message ?? '',
              defaultMessage: 'Halo, saya ingin bertanya tentang layanan Anda.',
              sampleProduct: project.title,
              samplePrice: '',
              supportsPlaceholder: false,
              usesRawUrl: true,
              socialLinkId: soc.id,
            });
          }
        }
      }

      // 9. Tombol WA (button block dengan mode WhatsApp atau URL wa.me) (Konsultasi)
      if (blk.type === 'button') {
        if (c.buttonActionKind === 'whatsapp') {
          pushEntry({
            entryId: `${blk.id}::button_wa`,
            blockId: blk.id,
            blockType: blk.type,
            blockTypeLabel: typeLabel,
            locationLabel,
            itemName: c.text?.trim() || c.label?.trim() || 'Tombol WhatsApp',
            waCategory: 'konsultasi',
            waKind: 'button',
            waKindLabel: 'Tombol Chat WA',
            enabled: true,
            labelField: 'text',
            phoneField: 'buttonWhatsappNumber',
            messageField: 'buttonWhatsappMessage',
            label: c.text?.trim() || c.label?.trim() || 'Chat WhatsApp',
            phone: c.buttonWhatsappNumber ?? '',
            message: c.buttonWhatsappMessage ?? '',
            defaultMessage: 'Halo, saya ingin bertanya tentang layanan Anda.',
            sampleProduct: c.text?.trim() || c.label?.trim() || project.title,
            samplePrice: '',
            supportsPlaceholder: false,
            usesRawUrl: false,
          });
        } else {
          const parsed = parseWaUrl(c.url || c.actionUrl);
          if (parsed) {
            pushEntry({
              entryId: `${blk.id}::button_wa`,
              blockId: blk.id,
              blockType: blk.type,
              blockTypeLabel: typeLabel,
              locationLabel,
              itemName: c.text?.trim() || c.label?.trim() || 'Tombol WhatsApp',
              waCategory: 'konsultasi',
              waKind: 'button',
              waKindLabel: 'Tombol Link WA',
              enabled: true,
              labelField: c.text !== undefined ? 'text' : 'label',
              phoneField: 'url',
              messageField: 'url',
              label: c.text?.trim() || c.label?.trim() || 'Chat WhatsApp',
              phone: parsed.phone,
              message: parsed.message,
              defaultMessage: 'Halo, saya ingin bertanya tentang layanan Anda.',
              sampleProduct: c.text?.trim() || c.label?.trim() || project.title,
              samplePrice: '',
              supportsPlaceholder: false,
              usesRawUrl: true,
            });
          }
        }
      }

      // 10. Tautan WA pada aksi elemen umum (non-button) (Konsultasi)
      if (blk.type !== 'button' && c.actionUrl) {
        const parsed = parseWaUrl(c.actionUrl);
        if (parsed) {
          pushEntry({
            entryId: `${blk.id}::action_wa`,
            blockId: blk.id,
            blockType: blk.type,
            blockTypeLabel: typeLabel,
            locationLabel,
            itemName: baseName,
            waCategory: 'konsultasi',
            waKind: 'universal_action',
            waKindLabel: 'Tautan WA Elemen',
            enabled: true,
            phoneField: 'actionUrl',
            messageField: 'actionUrl',
            label: baseName,
            phone: parsed.phone,
            message: parsed.message,
            defaultMessage: 'Halo, saya ingin bertanya tentang layanan Anda.',
            sampleProduct: baseName,
            samplePrice: '',
            supportsPlaceholder: false,
            usesRawUrl: true,
          });
        }
      }

      // 11. Universal Cart on any block (Belanja)
      if (c.universalCartEnabled || c.actionType === 'cart') {
        pushEntry({
          entryId: `${blk.id}::uc_wa`,
          blockId: blk.id,
          blockType: blk.type,
          blockTypeLabel: typeLabel,
          locationLabel,
          itemName: c.universalCartName?.trim() || c.label?.trim() || baseName,
          waCategory: 'belanja',
          waKind: 'universal_cart',
          waKindLabel: c.actionType === 'cart' ? 'Perilaku Klik: Keranjang' : 'Keranjang Universal',
          enabled: true,
          labelField: c.actionType === 'cart' ? 'label' : 'universalCartButtonLabel',
          phoneField: 'universalCartWhatsappNumber',
          label: c.universalCartButtonLabel?.trim() || c.label?.trim() || 'Tambah',
          phone: c.universalCartWhatsappNumber ?? '',
          message: '',
          defaultMessage: 'Halo, saya ingin memesan produk berikut:',
          sampleProduct: c.universalCartName?.trim() || c.label?.trim() || baseName,
          samplePrice: String(c.universalCartPrice ?? 'Rp 50.000'),
          supportsPlaceholder: false,
        });
      }

      // Recurse nested blocks (termasuk Zona A topSlotBlocks & Zona B item.extraBlocks)
      if (blk.children?.length) visitList(blk.children, locationLabel);
      if (c.topSlotBlocks?.length) visitList(c.topSlotBlocks, `${locationLabel} • Atas Visual`);
      if (c.cardFooterBlocks?.length) visitList(c.cardFooterBlocks, locationLabel);
      if (c.actionSheetBlocks?.length) visitList(c.actionSheetBlocks, locationLabel);
      const itemArrays = [
        c.floatingStudioItems,
        c.fnbSliderItems,
        c.culinarySpinItems,
        c.catalogItems,
        c.fnbItems,
        c.boxShowcaseItems,
        c.boxRevealItems,
        c.trainingPrograms,
        c.carouselItems,
        c.mixRasaFlavors,
        c.slideMixFlavors,
      ];
      for (const arr of itemArrays) {
        if (!Array.isArray(arr)) continue;
        for (const it of arr) {
          if (Array.isArray(it?.extraBlocks) && it.extraBlocks.length) {
            visitList(it.extraBlocks, `${locationLabel} • Bawah Foto`);
          }
        }
      }
    }
  };

  visitList(project.blocks, 'Halaman Utama');
  for (const pg of project.pages ?? []) {
    visitList(pg.blocks, `Halaman: ${pg.title || 'Sub-Halaman'}`);
  }
  // Hanya scan Nav Bawah jika benar-benar diaktifkan oleh pengguna
  if (project.bottomNavbar?.enabled) {
    for (const nav of project.bottomNavbar.items ?? []) {
      if (nav.enabled !== false && nav.action === 'sheet' && nav.children?.length) {
        visitList(nav.children, `Nav Bawah: ${nav.label || 'Menu'}`);
      }
    }
  }

  return entries;
}

export function extractSampleCartItems(project: BuilderProject): SampleCartPreviewItem[] {
  const found: SampleCartPreviewItem[] = [];
  const push = (id: string, title?: string, price?: string, image?: string) => {
    if (found.length >= 2 || !title?.trim()) return;
    found.push({
      id,
      title: title.trim(),
      price: price?.trim() || 'Rp 35.000',
      unitPrice: parsePriceNum(price),
      image: image?.trim() || undefined,
    });
  };

  const scan = (blocks?: BuilderBlock[]) => {
    if (!Array.isArray(blocks) || found.length >= 2) return;
    for (const blk of blocks) {
      const c = blk.content ?? {};
      if (blk.type === 'fnb_catalog') {
        for (const it of c.fnbItems ?? []) push(it.id, it.title, it.price, it.image);
      } else if (blk.type === 'catalog') {
        for (const it of c.catalogItems ?? []) push(it.id, it.title, it.price, it.image);
      } else if (blk.type === 'floating_product_studio') {
        for (const it of c.floatingStudioItems ?? []) push(it.id, it.title, it.price, it.image);
      } else if (blk.type === 'culinary_spin_slider') {
        for (const it of c.culinarySpinItems ?? []) push(it.id, it.title, it.price, it.image);
      } else if (blk.type === 'fnb_hero_slider') {
        for (const it of c.fnbSliderItems ?? []) push(it.id, it.title, it.price, it.image);
      } else if (blk.type === 'showcase_card' && c.cardEnableCart) {
        push(blk.id, c.cardTitle, c.cardPrice, c.cardImage);
      } else if (c.actionType === 'cart' || c.universalCartEnabled) {
        push(
          blk.id,
          c.universalCartName || c.cardTitle || c.label || blk.label,
          c.universalCartPrice || c.cardPrice || 'Rp 50.000',
          c.universalCartImage || c.cardImage || c.src
        );
      }
      if (blk.children?.length) scan(blk.children);
      if (blk.content?.topSlotBlocks?.length) scan(blk.content.topSlotBlocks);
      if (blk.content?.cardFooterBlocks?.length) scan(blk.content.cardFooterBlocks);
      if (blk.content?.actionSheetBlocks?.length) scan(blk.content.actionSheetBlocks);
      const contentRec = blk.content as Record<string, unknown> | undefined;
      if (contentRec && found.length < 2) {
        for (const key of MULTI_ITEM_CONTENT_KEYS) {
          const arr = contentRec[key];
          if (!Array.isArray(arr)) continue;
          for (const item of arr as Array<{ extraBlocks?: BuilderBlock[] }>) {
            if (Array.isArray(item?.extraBlocks) && item.extraBlocks.length > 0) {
              scan(item.extraBlocks);
              if (found.length >= 2) break;
            }
          }
          if (found.length >= 2) break;
        }
      }
      if (found.length >= 2) return;
    }
  };

  scan(project.blocks);
  if (found.length === 0) {
    return [
      { id: 'sample_1', title: 'Produk Unggulan 1', price: 'Rp 35.000', unitPrice: 35000 },
      { id: 'sample_2', title: 'Paket Hemat Spesial', price: 'Rp 65.000', unitPrice: 65000 },
    ];
  }
  return found;
}

function mapBlocksDeep(
  blocks: BuilderBlock[] | undefined,
  updater: (blk: BuilderBlock) => BuilderBlock
): BuilderBlock[] {
  if (!Array.isArray(blocks)) return [];
  return blocks.map((blk) => {
    const nextBlk = updater(blk);
    const nextChildren = nextBlk.children
      ? mapBlocksDeep(nextBlk.children, updater)
      : nextBlk.children;
    const nextTopSlot = nextBlk.content.topSlotBlocks
      ? mapBlocksDeep(nextBlk.content.topSlotBlocks, updater)
      : nextBlk.content.topSlotBlocks;
    const nextFooter = nextBlk.content.cardFooterBlocks
      ? mapBlocksDeep(nextBlk.content.cardFooterBlocks, updater)
      : nextBlk.content.cardFooterBlocks;
    const nextSheet = nextBlk.content.actionSheetBlocks
      ? mapBlocksDeep(nextBlk.content.actionSheetBlocks, updater)
      : nextBlk.content.actionSheetBlocks;

    let itemExtraChanged = false;
    const nextContentRec: Record<string, unknown> = { ...nextBlk.content };
    for (const key of MULTI_ITEM_CONTENT_KEYS) {
      const arr = nextContentRec[key];
      if (!Array.isArray(arr)) continue;
      let arrChanged = false;
      const mappedArr = (arr as Array<{ extraBlocks?: BuilderBlock[]; [k: string]: unknown }>).map(
        (item) => {
          if (!Array.isArray(item?.extraBlocks) || item.extraBlocks.length === 0) return item;
          const mappedExtra = mapBlocksDeep(item.extraBlocks, updater);
          const extraModified =
            mappedExtra.length !== item.extraBlocks.length ||
            mappedExtra.some((m, i) => m !== item.extraBlocks![i]);
          if (extraModified) {
            arrChanged = true;
            return { ...item, extraBlocks: mappedExtra };
          }
          return item;
        }
      );
      if (arrChanged) {
        itemExtraChanged = true;
        nextContentRec[key] = mappedArr;
      }
    }

    const childrenChanged =
      nextChildren !== blk.children &&
      (!nextChildren ||
        !blk.children ||
        nextChildren.length !== blk.children.length ||
        nextChildren.some((c, i) => c !== blk.children![i]));
    const topSlotChanged =
      nextTopSlot !== blk.content.topSlotBlocks &&
      (!nextTopSlot ||
        !blk.content.topSlotBlocks ||
        nextTopSlot.length !== blk.content.topSlotBlocks.length ||
        nextTopSlot.some((c, i) => c !== blk.content.topSlotBlocks![i]));
    const footerChanged =
      nextFooter !== blk.content.cardFooterBlocks &&
      (!nextFooter ||
        !blk.content.cardFooterBlocks ||
        nextFooter.length !== blk.content.cardFooterBlocks.length ||
        nextFooter.some((c, i) => c !== blk.content.cardFooterBlocks![i]));
    const sheetChanged =
      nextSheet !== blk.content.actionSheetBlocks &&
      (!nextSheet ||
        !blk.content.actionSheetBlocks ||
        nextSheet.length !== blk.content.actionSheetBlocks.length ||
        nextSheet.some((c, i) => c !== blk.content.actionSheetBlocks![i]));

    if (
      nextBlk === blk &&
      !childrenChanged &&
      !topSlotChanged &&
      !footerChanged &&
      !sheetChanged &&
      !itemExtraChanged
    ) {
      return blk;
    }
    return {
      ...nextBlk,
      children: nextChildren,
      content: {
        ...(itemExtraChanged ? (nextContentRec as BlockContent) : nextBlk.content),
        ...(nextTopSlot ? { topSlotBlocks: nextTopSlot } : {}),
        ...(nextFooter ? { cardFooterBlocks: nextFooter } : {}),
        ...(nextSheet ? { actionSheetBlocks: nextSheet } : {}),
      },
    };
  });
}

export function applyBlockWaPatch(
  project: BuilderProject,
  blockId: string,
  patch: Partial<BlockContent>
): BuilderProject {
  const updater = (blk: BuilderBlock): BuilderBlock =>
    blk.id === blockId ? { ...blk, content: { ...blk.content, ...patch } } : blk;
  return {
    ...project,
    blocks: mapBlocksDeep(project.blocks, updater),
    pages: project.pages?.map((pg) => ({
      ...pg,
      blocks: mapBlocksDeep(pg.blocks, updater),
    })),
    bottomNavbar: project.bottomNavbar
      ? {
          ...project.bottomNavbar,
          items: project.bottomNavbar.items.map((it) => ({
            ...it,
            children: mapBlocksDeep(it.children ?? [], updater),
          })),
        }
      : project.bottomNavbar,
  };
}

export function applySocialWaPatch(
  project: BuilderProject,
  blockId: string,
  socialLinkId: string,
  nextUrl: string
): BuilderProject {
  const updater = (blk: BuilderBlock): BuilderBlock => {
    if (blk.id !== blockId || !Array.isArray(blk.content.socialItems)) return blk;
    return {
      ...blk,
      content: {
        ...blk.content,
        socialItems: blk.content.socialItems.map((soc) =>
          soc.id === socialLinkId ? { ...soc, url: nextUrl } : soc
        ),
      },
    };
  };
  return {
    ...project,
    blocks: mapBlocksDeep(project.blocks, updater),
    pages: project.pages?.map((pg) => ({
      ...pg,
      blocks: mapBlocksDeep(pg.blocks, updater),
    })),
    bottomNavbar: project.bottomNavbar
      ? {
          ...project.bottomNavbar,
          items: project.bottomNavbar.items.map((it) => ({
            ...it,
            children: mapBlocksDeep(it.children ?? [], updater),
          })),
        }
      : project.bottomNavbar,
  };
}

export function syncConsultationWaNumbers(
  project: BuilderProject,
  mainPhone: string
): BuilderProject {
  const cleanPhone = normalizeWhatsappNumber(mainPhone);
  const waCenter = resolveWhatsappCenter(project);
  const updater = (blk: BuilderBlock): BuilderBlock => {
    const c = blk.content ?? {};
    const patch: Partial<BlockContent> = {};
    if (c.adminCtaWhatsappNumber !== undefined) patch.adminCtaWhatsappNumber = '';
    if (c.formWhatsappNumber !== undefined || blk.type === 'form') {
      patch.formWhatsappNumber = cleanPhone;
    }
    if (c.trainingWaNumber !== undefined || blk.type === 'training_catalog') {
      patch.trainingWaNumber = cleanPhone;
    }
    if (
      c.buttonWhatsappNumber !== undefined ||
      (blk.type === 'button' && c.buttonActionKind === 'whatsapp')
    ) {
      patch.buttonWhatsappNumber = cleanPhone;
    }
    if (blk.type === 'button' && c.buttonActionKind !== 'whatsapp') {
      const parsed = parseWaUrl(c.url || c.actionUrl);
      if (parsed) {
        patch.url = buildWaMeUrl(cleanPhone, parsed.message);
      }
    }
    if (blk.type !== 'button' && c.actionUrl) {
      const parsed = parseWaUrl(c.actionUrl);
      if (parsed) {
        patch.actionUrl = buildWaMeUrl(cleanPhone, parsed.message);
      }
    }
    if (blk.type === 'social' && Array.isArray(c.socialItems)) {
      let changed = false;
      const nextLinks = c.socialItems.map((soc) => {
        if (soc.platform === 'whatsapp' && soc.visible !== false) {
          changed = true;
          const parsed = parseWaUrl(soc.url);
          return { ...soc, url: buildWaMeUrl(cleanPhone, parsed?.message) };
        }
        return soc;
      });
      if (changed) patch.socialItems = nextLinks;
    }
    if (Object.keys(patch).length === 0) return blk;
    return { ...blk, content: { ...c, ...patch } };
  };

  return {
    ...project,
    blocks: mapBlocksDeep(project.blocks, updater),
    pages: project.pages?.map((pg) => ({
      ...pg,
      blocks: mapBlocksDeep(pg.blocks, updater),
    })),
    bottomNavbar: project.bottomNavbar?.enabled
      ? {
          ...project.bottomNavbar,
          items: project.bottomNavbar.items.map((it) => ({
            ...it,
            children: mapBlocksDeep(it.children ?? [], updater),
          })),
        }
      : project.bottomNavbar,
    whatsappCenter: {
      ...waCenter,
      mainPhone: cleanPhone,
      updatedAt: Date.now(),
    },
  };
}

export function syncShoppingWaNumbers(
  project: BuilderProject,
  shoppingPhone: string
): BuilderProject {
  const cleanPhone = normalizeWhatsappNumber(shoppingPhone);
  const checkout = resolveGlobalCartCheckout(project);
  const updater = (blk: BuilderBlock): BuilderBlock => {
    const c = blk.content ?? {};
    const patch: Partial<BlockContent> = {};
    if (c.studioWhatsappNumber !== undefined) patch.studioWhatsappNumber = cleanPhone;
    if (c.culinaryWhatsappNumber !== undefined) patch.culinaryWhatsappNumber = cleanPhone;
    if (c.fnbSliderWhatsappNumber !== undefined) patch.fnbSliderWhatsappNumber = cleanPhone;
    if (c.boxShowcaseWhatsappNumber !== undefined) patch.boxShowcaseWhatsappNumber = cleanPhone;
    if (c.boxRevealWhatsappNumber !== undefined) patch.boxRevealWhatsappNumber = cleanPhone;
    if (c.slideMixWaNumber !== undefined) patch.slideMixWaNumber = cleanPhone;
    if (c.mixRasaWaNumber !== undefined) patch.mixRasaWaNumber = cleanPhone;
    if (c.catalogWhatsappNumber !== undefined) patch.catalogWhatsappNumber = cleanPhone;
    if (c.cartWhatsappNumber !== undefined) patch.cartWhatsappNumber = cleanPhone;
    if (c.cardWhatsappNumber !== undefined) patch.cardWhatsappNumber = cleanPhone;
    if (c.universalCartWhatsappNumber !== undefined) {
      patch.universalCartWhatsappNumber = cleanPhone;
    }
    if (Object.keys(patch).length === 0) return blk;
    return { ...blk, content: { ...c, ...patch } };
  };

  return {
    ...project,
    blocks: mapBlocksDeep(project.blocks, updater),
    pages: project.pages?.map((pg) => ({
      ...pg,
      blocks: mapBlocksDeep(pg.blocks, updater),
    })),
    bottomNavbar: project.bottomNavbar?.enabled
      ? {
          ...project.bottomNavbar,
          items: project.bottomNavbar.items.map((it) => ({
            ...it,
            children: mapBlocksDeep(it.children ?? [], updater),
          })),
        }
      : project.bottomNavbar,
    cartCheckout: {
      ...checkout,
      whatsappNumber: cleanPhone,
      ...(Array.isArray(checkout.waContacts) && checkout.waContacts.length > 0
        ? {
            waContacts: checkout.waContacts.map((c, idx, arr) =>
              c.isPrimary || (!arr.some((x) => x.isPrimary) && idx === 0)
                ? { ...c, phone: cleanPhone, isPrimary: true }
                : c
            ),
          }
        : {}),
      updatedAt: Date.now(),
    },
  };
}

export function syncAllWaNumbersToMain(
  project: BuilderProject,
  mainPhone: string
): BuilderProject {
  return syncShoppingWaNumbers(syncConsultationWaNumbers(project, mainPhone), mainPhone);
}

export function buildPreviewWaMessageForItem(
  entry: CanvasWaItemEntry,
  mainPhone: string
): { phone: string; message: string; url: string } {
  const effectivePhone = (entry.phone || '').trim() || mainPhone.trim() || '6281234567890';
  const rawTpl = (entry.message || '').trim() || entry.defaultMessage;
  const prodLabel = [entry.sampleProduct, entry.samplePrice].filter(Boolean).join(' - ');
  const message = rawTpl
    .replace(/\{produk\}/gi, prodLabel || entry.sampleProduct || 'Produk')
    .replace(/\{nama\}/gi, entry.sampleProduct || 'Produk')
    .replace(/\{harga\}/gi, entry.samplePrice || '')
    .replace(/\{rasa1\}/gi, 'Rasa 1')
    .replace(/\{rasa2\}/gi, 'Rasa 2');
  return {
    phone: normalizeWhatsappNumber(effectivePhone),
    message,
    url: buildWaMeUrl(effectivePhone, message),
  };
}

// ============================================================================
// MESIN INTI: 6 JALUR CHECKOUT UNIVERSAL (Fix Pesanan/Keranjang)
// ============================================================================

export interface CheckoutTrackMeta {
  id: CheckoutTrackId;
  title: string;
  shortTitle: string;
  description: string;
  suitableFor: string;
  capsuleKind: 'cart' | 'consult' | 'combined';
  supportsActionMode: boolean;
  defaultActionMode: CheckoutActionMode;
  primaryButtonLabelCart: string;
  primaryButtonLabelDirect: string;
  defaultFloatingLabel: string;
  defaultCheckoutBtnLabel: string;
  defaultWhatsappIntro: string;
}

export const CHECKOUT_TRACKS: CheckoutTrackMeta[] = [
  {
    id: 'belanja_fisik',
    title: 'Belanja Fisik / Toko',
    shortTitle: 'Toko Fisik',
    description: 'Keranjang belanja + data penerima + pilihan kurir atau ekspedisi pengiriman.',
    suitableFor: 'Fashion, skincare, aksesoris, sembako, UMKM retail',
    capsuleKind: 'cart',
    supportsActionMode: true,
    defaultActionMode: 'cart',
    primaryButtonLabelCart: 'Tambah ke Keranjang',
    primaryButtonLabelDirect: 'Pesan Sekarang',
    defaultFloatingLabel: 'Lihat Keranjang',
    defaultCheckoutBtnLabel: 'Kirim Pesanan via WhatsApp',
    defaultWhatsappIntro: 'Halo Admin, saya ingin memesan produk berikut:',
  },
  {
    id: 'kuliner_fnb',
    title: 'Kuliner / F&B',
    shortTitle: 'Kuliner F&B',
    description: 'Keranjang menu + pilihan Makan di Tempat, Ambil Sendiri, atau Kurir/Ojol.',
    suitableFor: 'Kafe, resto, catering, kue, minuman kekinian',
    capsuleKind: 'cart',
    supportsActionMode: true,
    defaultActionMode: 'cart',
    primaryButtonLabelCart: 'Tambah Menu',
    primaryButtonLabelDirect: 'Pesan Menu',
    defaultFloatingLabel: 'Lihat Pesanan',
    defaultCheckoutBtnLabel: 'Kirim Pesanan Kuliner via WA',
    defaultWhatsappIntro: 'Halo Kak, saya mau pesan menu berikut:',
  },
  {
    id: 'produk_digital',
    title: 'Produk Digital / Jasa',
    shortTitle: 'Digital & Jasa',
    description: 'Ringkas tanpa alamat & ongkir. Fokus Nama, Email penerima file, dan WhatsApp.',
    suitableFor: 'Ebook, template, kelas online, desain, jasa digital',
    capsuleKind: 'cart',
    supportsActionMode: true,
    defaultActionMode: 'direct_checkout',
    primaryButtonLabelCart: 'Tambah ke Keranjang',
    primaryButtonLabelDirect: 'Beli Sekarang',
    defaultFloatingLabel: 'Lihat Pesanan',
    defaultCheckoutBtnLabel: 'Konfirmasi Pesanan via WA',
    defaultWhatsappIntro: 'Halo Admin, saya ingin membeli produk digital / layanan berikut:',
  },
  {
    id: 'booking_reservasi',
    title: 'Booking / Reservasi',
    shortTitle: 'Booking & Jadwal',
    description: 'Pilih layanan + tanggal, jam, jumlah peserta, serta lokasi/mode layanan.',
    suitableFor: 'Salon, barbershop, klinik, studio foto, workshop, pelatihan',
    capsuleKind: 'cart',
    supportsActionMode: true,
    defaultActionMode: 'direct_checkout',
    primaryButtonLabelCart: 'Pilih Layanan',
    primaryButtonLabelDirect: 'Booking Sekarang',
    defaultFloatingLabel: 'Lihat Booking',
    defaultCheckoutBtnLabel: 'Konfirmasi Booking via WA',
    defaultWhatsappIntro: 'Halo Admin, saya ingin melakukan reservasi / booking berikut:',
  },
  {
    id: 'konsultasi_admin',
    title: 'Konsultasi / Tanya Admin',
    shortTitle: 'Tanya Admin',
    description: 'Tanpa keranjang harga. Pengunjung pilih topik pertanyaan & kirim langsung ke WA.',
    suitableFor: 'Properti, konsultan, layanan custom, pendaftaran program',
    capsuleKind: 'consult',
    supportsActionMode: false,
    defaultActionMode: 'direct_checkout',
    primaryButtonLabelCart: 'Tanya Admin WA',
    primaryButtonLabelDirect: 'Tanya Admin WA',
    defaultFloatingLabel: 'Tanya Admin',
    defaultCheckoutBtnLabel: 'Kirim Pertanyaan via WhatsApp',
    defaultWhatsappIntro: 'Halo Admin, saya ingin berkonsultasi mengenai:',
  },
  {
    id: 'kombinasi',
    title: 'Kombinasi (Belanja + Tanya Admin)',
    shortTitle: 'Kombinasi',
    description: 'Pop-Up Pesanan Ganda (Keranjang + Tanya Admin) dan halaman checkout terpadu.',
    suitableFor: 'Toko sekaligus konsultasi ukuran, resep, paket custom, atau grosir',
    capsuleKind: 'combined',
    supportsActionMode: true,
    defaultActionMode: 'cart',
    primaryButtonLabelCart: 'Tambah ke Keranjang',
    primaryButtonLabelDirect: 'Pesan Sekarang',
    defaultFloatingLabel: 'Lihat Pesanan',
    defaultCheckoutBtnLabel: 'Kirim Pesanan & Konsultasi via WA',
    defaultWhatsappIntro: 'Halo Admin, berikut pesanan & pertanyaan saya:',
  },
];

export interface BusinessCategoryMeta {
  id: BusinessCategoryId;
  label: string;
  suitableFor: string;
  defaultTrack: CheckoutTrackId;
}

export const BUSINESS_CATEGORIES: BusinessCategoryMeta[] = [
  {
    id: 'fnb',
    label: 'F&B (Food & Beverage)',
    suitableFor: 'Kafe, restoran, kedai kopi, katering, bakery, atau frozen food.',
    defaultTrack: 'kuliner_fnb',
  },
  {
    id: 'belanja_fisik',
    label: 'Belanja Fisik / Toko',
    suitableFor: 'Toko ritel atau online shop: pakaian, elektronik, kosmetik, alat rumah tangga, aksesoris.',
    defaultTrack: 'belanja_fisik',
  },
  {
    id: 'produk_jasa',
    label: 'Produk Jasa',
    suitableFor: 'Desain grafis, percetakan, fotografi, kontraktor, renovasi, atau event organizer.',
    defaultTrack: 'booking_reservasi',
  },
  {
    id: 'produk_digital',
    label: 'Produk Digital',
    suitableFor: 'E-book, template desain, software, aplikasi, voucher, atau aset digital.',
    defaultTrack: 'produk_digital',
  },
  {
    id: 'produk_pelatihan',
    label: 'Produk Pelatihan / Pendidikan',
    suitableFor: 'Kursus, bimbel, workshop, seminar, webinar, atau kelas online/offline.',
    defaultTrack: 'booking_reservasi',
  },
  {
    id: 'produk_layanan',
    label: 'Produk Layanan',
    suitableFor: 'Bengkel, salon/barbershop, klinik kecantikan, laundry, cuci mobil, atau servis AC.',
    defaultTrack: 'booking_reservasi',
  },
];

export const ORDER_BUTTON_PRESETS_BY_CATEGORY: Record<
  BusinessCategoryId,
  Array<Omit<OrderCanvasButton, 'id'>>
> = {
  fnb: [
    {
      orderTypeKey: 'dine_in',
      label: 'Dine-in',
      description: 'Makan di tempat — kumpulkan menu di Pop-Up Pesanan.',
      enabled: true,
      isPrimary: true,
      destination: 'loop_pesanan',
      waMessageTemplate: 'Halo Kak, saya mau pesan Dine-in untuk {produk} ({harga}).',
    },
    {
      orderTypeKey: 'takeaway',
      label: 'Takeaway',
      description: 'Bungkus / ambil sendiri di outlet.',
      enabled: true,
      destination: 'loop_pesanan',
      waMessageTemplate: 'Halo Kak, saya mau pesan Takeaway untuk {produk} ({harga}).',
    },
    {
      orderTypeKey: 'delivery',
      label: 'Delivery',
      description: 'Pesan antar ke alamat via kurir/ojol.',
      enabled: true,
      destination: 'loop_pesanan',
      waMessageTemplate: 'Halo Kak, saya mau pesan Delivery untuk {produk} ({harga}).',
    },
    {
      orderTypeKey: 'pre_order_fnb',
      label: 'Pre-Order',
      description: 'PO makanan musiman / katering / menu khusus.',
      enabled: false,
      destination: 'loop_pesanan',
      waMessageTemplate: 'Halo Kak, saya mau Pre-Order {produk} ({harga}). Kapan jadwal pengantaran terdekat?',
    },
    {
      orderTypeKey: 'reservasi_meja',
      label: 'Reservasi Meja',
      description: 'Booking meja atau ruang makan untuk rombongan.',
      enabled: false,
      destination: 'direct_wa',
      waMessageTemplate: 'Halo {usaha}, saya ingin Reservasi Meja untuk ... orang pada tanggal/jam ...',
    },
  ],
  belanja_fisik: [
    {
      orderTypeKey: 'ready_stock',
      label: 'Order Sekarang',
      description: 'Barang ready stock — kumpulkan di Pop-Up Pesanan lalu Checkout.',
      enabled: true,
      isPrimary: true,
      destination: 'loop_pesanan',
      waMessageTemplate: 'Halo Admin, saya ingin order {produk} ({harga}).',
    },
    {
      orderTypeKey: 'pre_order_toko',
      label: 'Pre-Order (PO)',
      description: 'PO barang impor atau produksi khusus.',
      enabled: false,
      destination: 'loop_pesanan',
      waMessageTemplate: 'Halo Admin, saya ingin ikut Pre-Order {produk} ({harga}). Estimasi ready kapan?',
    },
    {
      orderTypeKey: 'grosir_reseller',
      label: 'Order Grosir / Reseller',
      description: 'Pembelian jumlah banyak atau harga khusus reseller.',
      enabled: false,
      destination: 'direct_wa',
      waMessageTemplate: 'Halo Admin {usaha}, saya tertarik Order Grosir / Reseller untuk {produk}. Mohon info minimal order & pricelist.',
    },
    {
      orderTypeKey: 'tanya_ongkir',
      label: 'Tanya Ongkir',
      description: 'Cek estimasi ongkos kirim ke kecamatan tujuan.',
      enabled: false,
      destination: 'direct_wa',
      waMessageTemplate: 'Halo Admin, boleh bantu cek ongkir untuk {produk} ke alamat saya?',
    },
  ],
  produk_jasa: [
    {
      orderTypeKey: 'custom_order',
      label: 'Custom Order',
      description: 'Pesan jasa sesuai spesifikasi proyek Anda.',
      enabled: true,
      isPrimary: true,
      destination: 'loop_pesanan',
      waMessageTemplate: 'Halo Admin, saya ingin Custom Order layanan {produk}.',
    },
    {
      orderTypeKey: 'konsultasi_proyek',
      label: 'Konsultasi Proyek',
      description: 'Diskusi kebutuhan & alur pengerjaan langsung ke WA.',
      enabled: true,
      destination: 'direct_wa',
      waMessageTemplate: 'Halo {usaha}, saya ingin Konsultasi Proyek terkait {produk}.',
    },
    {
      orderTypeKey: 'tanya_biaya',
      label: 'Tanya Biaya / Quotation',
      description: 'Minta penawaran harga & rincian paket.',
      enabled: false,
      destination: 'direct_wa',
      waMessageTemplate: 'Halo Admin, mohon penawaran harga (Quotation) untuk layanan {produk}.',
    },
    {
      orderTypeKey: 'booking_survei',
      label: 'Booking Jadwal Survei',
      description: 'Atur jadwal kunjungan survei lokasi proyek.',
      enabled: false,
      destination: 'direct_wa',
      waMessageTemplate: 'Halo {usaha}, saya ingin Booking Jadwal Survei untuk kebutuhan {produk}.',
    },
  ],
  produk_digital: [
    {
      orderTypeKey: 'beli_instan',
      label: 'Beli Sekarang',
      description: 'Akses instan via email / tautan setelah konfirmasi.',
      enabled: true,
      isPrimary: true,
      destination: 'loop_pesanan',
      waMessageTemplate: 'Halo Admin, saya ingin membeli produk digital {produk} ({harga}).',
    },
    {
      orderTypeKey: 'lisensi_langganan',
      label: 'Lisensi / Langganan',
      description: 'Pilih paket lisensi tim atau berlangganan berkala.',
      enabled: false,
      destination: 'loop_pesanan',
      waMessageTemplate: 'Halo Admin, saya ingin mengambil paket Lisensi / Langganan {produk} ({harga}).',
    },
    {
      orderTypeKey: 'tanya_fitur_demo',
      label: 'Tanya Fitur / Demo',
      description: 'Tanya kecocokan fitur atau minta akses demo.',
      enabled: true,
      destination: 'direct_wa',
      waMessageTemplate: 'Halo {usaha}, boleh tanya fitur atau lihat demo untuk {produk}?',
    },
  ],
  produk_pelatihan: [
    {
      orderTypeKey: 'daftar_kelas',
      label: 'Daftar Kelas / Batch',
      description: 'Daftar peserta kelas atau batch terbaru.',
      enabled: true,
      isPrimary: true,
      destination: 'loop_pesanan',
      waMessageTemplate: 'Halo Admin, saya ingin Daftar Kelas {produk} ({harga}).',
    },
    {
      orderTypeKey: 'booking_privat',
      label: 'Booking Jadwal Privat',
      description: 'Pilih sesi bimbingan / mentoring privat 1-on-1.',
      enabled: false,
      destination: 'loop_pesanan',
      waMessageTemplate: 'Halo Admin, saya ingin Booking Jadwal Privat untuk {produk}.',
    },
    {
      orderTypeKey: 'tanya_jadwal_kurikulum',
      label: 'Tanya Jadwal & Kurikulum',
      description: 'Info silabus, materi, dan jadwal kelas terdekat.',
      enabled: true,
      destination: 'direct_wa',
      waMessageTemplate: 'Halo {usaha}, boleh minta info jadwal & kurikulum untuk {produk}?',
    },
    {
      orderTypeKey: 'tanya_biaya_daftar',
      label: 'Tanya Biaya Pendaftaran',
      description: 'Cek rincian biaya, promo, atau opsi cicilan.',
      enabled: false,
      destination: 'direct_wa',
      waMessageTemplate: 'Halo Admin, mohon info biaya pendaftaran & promo untuk {produk}.',
    },
  ],
  produk_layanan: [
    {
      orderTypeKey: 'booking_jadwal',
      label: 'Booking Jadwal',
      description: 'Reservasi slot waktu perawatan / servis di lokasi.',
      enabled: true,
      isPrimary: true,
      destination: 'loop_pesanan',
      waMessageTemplate: 'Halo Admin, saya ingin Booking Jadwal layanan {produk} ({harga}).',
    },
    {
      orderTypeKey: 'home_service',
      label: 'Home Service',
      description: 'Panggilan teknisi / terapis datang ke rumah.',
      enabled: false,
      destination: 'loop_pesanan',
      waMessageTemplate: 'Halo Admin, saya ingin pesan Home Service {produk} ({harga}) ke alamat saya.',
    },
    {
      orderTypeKey: 'tanya_jadwal_antrean',
      label: 'Tanya Jadwal / Antrean',
      description: 'Cek slot jam kosong atau status antrean hari ini.',
      enabled: true,
      destination: 'direct_wa',
      waMessageTemplate: 'Halo {usaha}, apakah hari ini masih ada slot jadwal / antrean untuk {produk}?',
    },
    {
      orderTypeKey: 'cek_estimasi_servis',
      label: 'Cek Estimasi Biaya',
      description: 'Tanyakan perkiraan biaya pengerjaan / servis.',
      enabled: false,
      destination: 'direct_wa',
      waMessageTemplate: 'Halo Admin, boleh cek estimasi biaya servis untuk {produk}?',
    },
  ],
};

export function getOrderButtonPresetsForCategory(
  categoryId: BusinessCategoryId
): OrderCanvasButton[] {
  const list = ORDER_BUTTON_PRESETS_BY_CATEGORY[categoryId] ?? ORDER_BUTTON_PRESETS_BY_CATEGORY.fnb;
  return list.map((item) => ({
    ...item,
    enabled: true,
    id: `ob_${categoryId}_${item.orderTypeKey}`,
  }));
}

export function resolveOrderCanvasButtons(
  checkout?: GlobalCartCheckoutConfig
): OrderCanvasButton[] {
  const categoryId = resolveBusinessCategory(checkout);
  if (Array.isArray(checkout?.orderButtons) && checkout.orderButtons.length > 0) {
    return checkout.orderButtons.map((btn) => (btn.enabled ? btn : { ...btn, enabled: true }));
  }
  return getOrderButtonPresetsForCategory(categoryId);
}

export function resolvePrimaryOrderButton(
  checkout?: GlobalCartCheckoutConfig
): OrderCanvasButton | null {
  const buttons = resolveOrderCanvasButtons(checkout);
  const enabled = buttons.filter((b) => b.enabled);
  if (enabled.length === 0) return buttons[0] ?? null;
  return (
    enabled.find((b) => b.isPrimary) ??
    enabled.find((b) => b.destination === 'loop_pesanan') ??
    enabled[0]
  );
}

export function resolveBlockOrderButton(
  checkout: GlobalCartCheckoutConfig | undefined,
  orderButtonId?: string
): OrderCanvasButton | null {
  const buttons = resolveOrderCanvasButtons(checkout);
  if (orderButtonId) {
    const exact = buttons.find((b) => b.id === orderButtonId && b.enabled);
    if (exact) return exact;
  }
  return resolvePrimaryOrderButton(checkout);
}

export interface OrderableCanvasItem {
  key: string;
  blockId: string;
  itemId?: string;
  title: string;
  price: string;
  image?: string;
  description?: string;
  category?: string;
  groupTitle?: string;
  layerGroupId?: string;
  layerGroupTitle?: string;
  layerGroupTypeLabel?: string;
  blockTypeLabel: string;
  locationLabel: string;
  blockOrderButtonId?: string;
}

export function resolveItemOrderButton(
  checkout: GlobalCartCheckoutConfig | undefined,
  itemKey: string,
  blockOrderButtonId?: string
): OrderCanvasButton | null {
  const buttons = resolveOrderCanvasButtons(checkout);
  const mappedId = checkout?.itemOrderButtonMap?.[itemKey];
  if (mappedId) {
    const exact = buttons.find((b) => b.id === mappedId && b.enabled);
    if (exact) return exact;
  }
  return resolveBlockOrderButton(checkout, blockOrderButtonId);
}

export function resolveItemButtonStyle(
  checkout: GlobalCartCheckoutConfig | undefined,
  itemKey: string,
  blockIdFallback?: string
): ItemOrderButtonStyle | undefined {
  const map = checkout?.itemButtonStyleMap;
  if (!map) return undefined;
  const hasAnyField = (st?: ItemOrderButtonStyle): st is ItemOrderButtonStyle =>
    Boolean(
      st &&
        (st.enabled !== undefined ||
          st.label?.trim() ||
          st.icon ||
          st.iconOnly !== undefined ||
          st.bgColor ||
          st.textColor ||
          st.iconColor ||
          st.buttonPosition ||
          st.paddingX !== undefined ||
          st.paddingY !== undefined ||
          (Array.isArray(st.extraButtons) && st.extraButtons.length > 0) ||
          st.buttonsLayout !== undefined)
    );
  const direct = map[itemKey];
  if (hasAnyField(direct)) {
    return direct;
  }
  if (blockIdFallback && blockIdFallback !== itemKey) {
    const fallback = map[blockIdFallback];
    if (hasAnyField(fallback)) {
      return fallback;
    }
  }
  return undefined;
}

export const DEFAULT_PRODUCT_STOCK_TYPES: ProductStockTypeConfig[] = [
  { id: 'stock_ready', label: 'Tersedia', color: '#059669', isOutOfStock: false },
  { id: 'stock_limited', label: 'Stok Terbatas', color: '#D97706', isOutOfStock: false },
  { id: 'stock_po', label: 'Pre-Order', color: '#2563EB', isOutOfStock: false },
  { id: 'stock_empty', label: 'Habis', color: '#DC2626', isOutOfStock: true },
];

export function resolveProductStockTypes(
  checkout?: GlobalCartCheckoutConfig
): ProductStockTypeConfig[] {
  if (Array.isArray(checkout?.stockTypes) && checkout.stockTypes.length > 0) {
    return checkout.stockTypes;
  }
  return DEFAULT_PRODUCT_STOCK_TYPES;
}

export function resolveEffectiveProductNotes(
  checkout: GlobalCartCheckoutConfig | undefined,
  itemKey: string,
  groupId?: string,
  blockId?: string
): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  const pushNotes = (list?: string[]) => {
    if (!Array.isArray(list)) return;
    for (const raw of list) {
      const clean = String(raw ?? '').trim();
      if (!clean) continue;
      const lower = clean.toLowerCase();
      if (seen.has(lower)) continue;
      seen.add(lower);
      out.push(clean);
    }
  };
  if (groupId) pushNotes(checkout?.groupProductNotes?.[groupId]);
  if (blockId && blockId !== groupId) pushNotes(checkout?.groupProductNotes?.[blockId]);
  if (itemKey) pushNotes(checkout?.itemProductNotes?.[itemKey]);
  return out;
}

export interface ResolvedProductStockBadge {
  stockType: ProductStockTypeConfig;
  quantity?: string;
  source: 'item' | 'group';
}

export function resolveEffectiveProductStocks(
  checkout: GlobalCartCheckoutConfig | undefined,
  itemKey: string,
  groupId?: string,
  blockId?: string
): ResolvedProductStockBadge[] {
  const types = resolveProductStockTypes(checkout);
  const typeById = new Map(types.map((t) => [t.id, t]));
  const result: ResolvedProductStockBadge[] = [];
  const seenIds = new Set<string>();

  const appendFrom = (list: ProductStockAssignment[] | undefined, source: 'item' | 'group') => {
    if (!Array.isArray(list)) return;
    for (const entry of list) {
      if (!entry?.stockTypeId || seenIds.has(entry.stockTypeId)) continue;
      const st = typeById.get(entry.stockTypeId);
      if (!st) continue;
      seenIds.add(st.id);
      result.push({
        stockType: st,
        quantity: entry.quantity?.trim() || undefined,
        source,
      });
    }
  };

  // Item-level assignments take precedence, followed by inherited group-level stock types
  if (itemKey) appendFrom(checkout?.itemStockMap?.[itemKey], 'item');
  if (groupId) appendFrom(checkout?.groupStockMap?.[groupId], 'group');
  if (blockId && blockId !== groupId) appendFrom(checkout?.groupStockMap?.[blockId], 'group');

  return result;
}

export function resolveButtonContrastText(bgHex?: string, fallbackText = '#FFFFFF'): string {
  if (!bgHex || !/^#[0-9a-fA-F]{6}$/.test(bgHex.trim())) return fallbackText;
  const clean = bgHex.trim().slice(1);
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const yiq = (r * 299 + g * 587 + b * 114) / 1000;
  return yiq >= 165 ? '#17243D' : '#FFFFFF';
}

export function resolveOrderWaContacts(
  checkout: GlobalCartCheckoutConfig | undefined,
  fallbackMainPhone?: string
): OrderWaContact[] {
  const primaryFallbackPhone =
    checkout?.whatsappNumber?.trim() || fallbackMainPhone?.trim() || '';
  if (Array.isArray(checkout?.waContacts) && checkout.waContacts.length > 0) {
    const hasPrimary = checkout.waContacts.some((c) => c.isPrimary);
    return checkout.waContacts.map((c, idx) => ({
      ...c,
      isPrimary: hasPrimary ? Boolean(c.isPrimary) : idx === 0,
    }));
  }
  return [
    {
      id: 'wa_primary',
      name: 'Admin Utama',
      phone: primaryFallbackPhone,
      isPrimary: true,
    },
  ];
}

export function resolvePrimaryOrderWaContact(
  checkout: GlobalCartCheckoutConfig | undefined,
  fallbackMainPhone?: string
): OrderWaContact {
  const list = resolveOrderWaContacts(checkout, fallbackMainPhone);
  return list.find((c) => c.isPrimary) || list[0];
}

export interface ResolvedItemWaDestination {
  phone: string;
  label: string;
  mode: 'primary' | 'contact' | 'custom';
  contactId?: string;
  rawValue: string;
  source?: 'item' | 'order_type' | 'primary';
}

function resolveRawWaTarget(
  checkout: GlobalCartCheckoutConfig | undefined,
  rawValue: string,
  fallbackMainPhone?: string,
  source: 'item' | 'order_type' | 'primary' = 'primary'
): ResolvedItemWaDestination {
  const contacts = resolveOrderWaContacts(checkout, fallbackMainPhone);
  const primary = contacts.find((c) => c.isPrimary) || contacts[0];
  const primaryPhone =
    primary?.phone?.trim() ||
    checkout?.whatsappNumber?.trim() ||
    fallbackMainPhone?.trim() ||
    '';

  const trimmed = rawValue.trim();
  if (!trimmed) {
    return {
      phone: primaryPhone,
      label: primary?.name?.trim() || 'WA Utama',
      mode: 'primary',
      contactId: primary?.id,
      rawValue: '',
      source: 'primary',
    };
  }

  if (trimmed.startsWith('contact:')) {
    const cid = trimmed.slice('contact:'.length);
    const matched = contacts.find((c) => c.id === cid);
    if (matched) {
      return {
        phone: matched.phone?.trim() || primaryPhone,
        label: matched.name?.trim() || 'Admin WA',
        mode: matched.isPrimary ? 'primary' : 'contact',
        contactId: matched.id,
        rawValue: trimmed,
        source: matched.isPrimary && source === 'primary' ? 'primary' : source,
      };
    }
    return {
      phone: primaryPhone,
      label: primary?.name?.trim() || 'WA Utama',
      mode: 'primary',
      contactId: primary?.id,
      rawValue: '',
      source: 'primary',
    };
  }

  return {
    phone: trimmed,
    label: `Khusus (${trimmed})`,
    mode: 'custom',
    rawValue: trimmed,
    source,
  };
}

export function resolveOrderButtonWaContact(
  checkout: GlobalCartCheckoutConfig | undefined,
  orderButtonId?: string | null,
  fallbackMainPhone?: string
): ResolvedItemWaDestination {
  const buttons = resolveOrderCanvasButtons(checkout);
  const matchedBtn = orderButtonId ? buttons.find((b) => b.id === orderButtonId) : null;
  const rawTarget = matchedBtn?.waContactTarget?.trim() || '';
  if (rawTarget) {
    return resolveRawWaTarget(checkout, rawTarget, fallbackMainPhone, 'order_type');
  }
  return resolveRawWaTarget(checkout, '', fallbackMainPhone, 'primary');
}

export function resolveItemWaContact(
  checkout: GlobalCartCheckoutConfig | undefined,
  itemKey: string,
  fallbackMainPhone?: string,
  blockIdFallback?: string,
  orderButtonIdFallback?: string
): ResolvedItemWaDestination {
  const itemRawValue =
    checkout?.itemWaPhoneMap?.[itemKey]?.trim() ||
    (blockIdFallback ? checkout?.itemWaPhoneMap?.[blockIdFallback]?.trim() : '') ||
    '';

  if (itemRawValue) {
    return resolveRawWaTarget(checkout, itemRawValue, fallbackMainPhone, 'item');
  }

  // Fallback 2: Check WA connection configured on the item's Tipe Pesanan (Koneksi WhatsApp)
  const resolvedBtn =
    resolveItemOrderButton(checkout, itemKey, orderButtonIdFallback) ??
    (blockIdFallback ? resolveItemOrderButton(checkout, blockIdFallback, orderButtonIdFallback) : null);

  if (resolvedBtn?.waContactTarget?.trim()) {
    return resolveRawWaTarget(checkout, resolvedBtn.waContactTarget, fallbackMainPhone, 'order_type');
  }

  return resolveRawWaTarget(checkout, '', fallbackMainPhone, 'primary');
}

export interface CartWhatsappRoutingResult {
  targetPhone: string;
  targetLabel: string;
  isMixed: boolean;
  routedToPrimary: boolean;
  /** Keyed by cart entry key -> label shown next to each item when isMixed === true */
  entryLabels: Record<string, string>;
}

export function resolveCartWhatsappRouting(
  checkout: GlobalCartCheckoutConfig | undefined,
  entries: Array<{ key: string; blockId: string; itemId?: string; orderButtonId?: string }>,
  fallbackMainPhone?: string
): CartWhatsappRoutingResult {
  const primary = resolvePrimaryOrderWaContact(checkout, fallbackMainPhone);
  const primaryPhone =
    primary?.phone?.trim() ||
    checkout?.whatsappNumber?.trim() ||
    fallbackMainPhone?.trim() ||
    '';
  const primaryLabel = primary?.name?.trim() || 'WA Utama';
  const normalizedPrimary = primaryPhone ? normalizeWhatsappNumber(primaryPhone) : '';

  if (entries.length === 0) {
    return {
      targetPhone: primaryPhone,
      targetLabel: primaryLabel,
      isMixed: false,
      routedToPrimary: true,
      entryLabels: {},
    };
  }

  const resolvedPerEntry = entries.map((entry) => {
    const lookupKey = entry.itemId ? `${entry.blockId}::${entry.itemId}` : entry.blockId;
    const dest = resolveItemWaContact(
      checkout,
      lookupKey,
      fallbackMainPhone,
      entry.blockId,
      entry.orderButtonId
    );
    const effectivePhone = dest.phone.trim() || primaryPhone;
    const normalized = effectivePhone ? normalizeWhatsappNumber(effectivePhone) : '';
    return { entry, dest, effectivePhone, normalized };
  });

  const uniqueNormalized = new Set(
    resolvedPerEntry.map((r) => r.normalized).filter((p) => p.length > 0)
  );

  // Rule 3 (Pilihan 1 — Pintar): If ALL items resolve to the exact same WA number, send directly to that WA.
  if (uniqueNormalized.size === 1) {
    const shared = resolvedPerEntry[0];
    const isPrimary = !normalizedPrimary || shared.normalized === normalizedPrimary;
    return {
      targetPhone: shared.effectivePhone,
      targetLabel: isPrimary ? primaryLabel : shared.dest.label,
      isMixed: false,
      routedToPrimary: isPrimary,
      entryLabels: {},
    };
  }

  // Rule 2: Mixed WA numbers across items -> route to WA Utama & annotate each item's Tujuan label.
  const entryLabels: Record<string, string> = {};
  for (const r of resolvedPerEntry) {
    entryLabels[r.entry.key] =
      r.dest.mode === 'custom'
        ? r.effectivePhone
        : r.dest.label || primaryLabel;
  }

  return {
    targetPhone: primaryPhone,
    targetLabel: primaryLabel,
    isMixed: uniqueNormalized.size > 1,
    routedToPrimary: true,
    entryLabels,
  };
}

export function extractOrderableCanvasItems(project: BuilderProject): OrderableCanvasItem[] {
  const items: OrderableCanvasItem[] = [];
  const seen = new Set<string>();

  const pushItem = (item: OrderableCanvasItem) => {
    if (seen.has(item.key)) return;
    seen.add(item.key);
    items.push(item);
  };

  const walk = (
    blocks: BuilderBlock[] | undefined,
    locationLabel: string,
    parentLayerGroup?: { id: string; title: string; typeLabel: string }
  ) => {
    if (!Array.isArray(blocks)) return;
    for (const blk of blocks) {
      const c = blk.content ?? {};
      const typeLabel = BLOCK_TYPE_READABLE[blk.type] || blk.type;
      const blockOrderButtonId = c.cardActionButtons?.orderButtonId;
      const blockGroupTitle =
        (typeof c.cardTitle === 'string' && c.cardTitle.trim()) ||
        (typeof c.label === 'string' && c.label.trim()) ||
        (typeof blk.label === 'string' && blk.label.trim()) ||
        typeLabel;
      const currentLayerGroup = parentLayerGroup ?? {
        id: blk.id,
        title: (typeof blk.label === 'string' && blk.label.trim()) || blockGroupTitle,
        typeLabel,
      };
      const layerFields = {
        layerGroupId: currentLayerGroup.id,
        layerGroupTitle: currentLayerGroup.title,
        layerGroupTypeLabel: currentLayerGroup.typeLabel,
      };

      if (blk.type === 'fnb_catalog' && Array.isArray(c.fnbItems)) {
        for (const it of c.fnbItems) {
          pushItem({
            key: `${blk.id}::${it.id}`,
            blockId: blk.id,
            itemId: it.id,
            title: it.title?.trim() || 'Menu F&B',
            price: it.price?.trim() || '',
            image: it.image?.trim() || undefined,
            description: it.description?.trim() || undefined,
            category: it.category?.trim() || it.badge?.trim() || undefined,
            groupTitle: blockGroupTitle,
            ...layerFields,
            blockTypeLabel: typeLabel,
            locationLabel,
            blockOrderButtonId,
          });
        }
      } else if (blk.type === 'catalog' && Array.isArray(c.catalogItems)) {
        for (const it of c.catalogItems) {
          pushItem({
            key: `${blk.id}::${it.id}`,
            blockId: blk.id,
            itemId: it.id,
            title: it.title?.trim() || 'Produk Katalog',
            price: it.price?.trim() || '',
            image: it.image?.trim() || undefined,
            description: it.description?.trim() || undefined,
            category: it.badge?.trim() || undefined,
            groupTitle: blockGroupTitle,
            ...layerFields,
            blockTypeLabel: typeLabel,
            locationLabel,
            blockOrderButtonId,
          });
        }
      } else if (blk.type === 'floating_product_studio' && Array.isArray(c.floatingStudioItems)) {
        for (const it of c.floatingStudioItems) {
          pushItem({
            key: `${blk.id}::${it.id}`,
            blockId: blk.id,
            itemId: it.id,
            title: it.title?.trim() || 'Produk Studio',
            price: it.price?.trim() || '',
            image: it.image?.trim() || undefined,
            description: it.description?.trim() || it.subtitle?.trim() || undefined,
            category: it.badge?.trim() || undefined,
            groupTitle: blockGroupTitle,
            ...layerFields,
            blockTypeLabel: typeLabel,
            locationLabel,
            blockOrderButtonId,
          });
        }
      } else if (blk.type === 'fnb_hero_slider' && Array.isArray(c.fnbSliderItems)) {
        for (const it of c.fnbSliderItems) {
          pushItem({
            key: `${blk.id}::${it.id}`,
            blockId: blk.id,
            itemId: it.id,
            title: it.title?.trim() || 'Menu Hero Slider',
            price: it.price?.trim() || '',
            image: it.image?.trim() || undefined,
            description: it.description?.trim() || it.subtitle?.trim() || undefined,
            category: it.badge?.trim() || undefined,
            groupTitle: blockGroupTitle,
            ...layerFields,
            blockTypeLabel: typeLabel,
            locationLabel,
            blockOrderButtonId,
          });
        }
      } else if (blk.type === 'culinary_spin_slider' && Array.isArray(c.culinarySpinItems)) {
        for (const it of c.culinarySpinItems) {
          pushItem({
            key: `${blk.id}::${it.id}`,
            blockId: blk.id,
            itemId: it.id,
            title: it.title?.trim() || 'Menu Piring Kuliner',
            price: it.price?.trim() || '',
            image: it.image?.trim() || undefined,
            description: it.description?.trim() || undefined,
            category: it.badge?.trim() || undefined,
            groupTitle: blockGroupTitle,
            ...layerFields,
            blockTypeLabel: typeLabel,
            locationLabel,
            blockOrderButtonId,
          });
        }
      } else if (blk.type === 'interactive_box_showcase' && Array.isArray(c.boxShowcaseItems)) {
        for (const it of c.boxShowcaseItems) {
          pushItem({
            key: `${blk.id}::${it.id}`,
            blockId: blk.id,
            itemId: it.id,
            title: it.title?.trim() || 'Produk Box Interaktif',
            price: it.price?.trim() || '',
            image: it.image?.trim() || undefined,
            description: it.description?.trim() || undefined,
            groupTitle: blockGroupTitle,
            ...layerFields,
            blockTypeLabel: typeLabel,
            locationLabel,
            blockOrderButtonId,
          });
        }
      } else if (blk.type === 'product_box_reveal' && Array.isArray(c.boxRevealItems)) {
        for (const it of c.boxRevealItems) {
          pushItem({
            key: `${blk.id}::${it.id}`,
            blockId: blk.id,
            itemId: it.id,
            title: it.title?.trim() || 'Produk Box Reveal',
            price: it.price?.trim() || '',
            image: it.image?.trim() || undefined,
            description: it.description?.trim() || undefined,
            groupTitle: blockGroupTitle,
            ...layerFields,
            blockTypeLabel: typeLabel,
            locationLabel,
            blockOrderButtonId,
          });
        }
      } else if (blk.type === 'orbit_menu_showcase' && Array.isArray(c.orbitMenuItems)) {
        for (const it of c.orbitMenuItems) {
          pushItem({
            key: `${blk.id}::${it.id}`,
            blockId: blk.id,
            itemId: it.id,
            title: it.title?.trim() || 'Menu Orbit',
            price: it.price?.trim() || '',
            image: it.image?.trim() || undefined,
            description: it.description?.trim() || undefined,
            category: it.category?.trim() || it.badge?.trim() || undefined,
            groupTitle: blockGroupTitle,
            ...layerFields,
            blockTypeLabel: typeLabel,
            locationLabel,
            blockOrderButtonId,
          });
        }
      } else if (blk.type === 'training_catalog' && Array.isArray(c.trainingPrograms)) {
        for (const it of c.trainingPrograms) {
          pushItem({
            key: `${blk.id}::${it.id}`,
            blockId: blk.id,
            itemId: it.id,
            title: it.title?.trim() || 'Program Pelatihan',
            price: it.price?.trim() || '',
            image: c.trainingMedia?.[0]?.imageUrl?.trim() || undefined,
            description: it.description?.trim() || undefined,
            category: it.badge?.trim() || undefined,
            groupTitle: blockGroupTitle,
            ...layerFields,
            blockTypeLabel: typeLabel,
            locationLabel,
            blockOrderButtonId,
          });
        }
      } else if (blk.type === 'mix_rasa' && Array.isArray(c.mixRasaFlavors)) {
        for (const it of c.mixRasaFlavors) {
          pushItem({
            key: `${blk.id}::${it.id}`,
            blockId: blk.id,
            itemId: it.id,
            title: it.name?.trim() || 'Mix Rasa',
            price: it.price?.trim() || '',
            image: it.image?.trim() || undefined,
            groupTitle: blockGroupTitle,
            ...layerFields,
            blockTypeLabel: typeLabel,
            locationLabel,
            blockOrderButtonId,
          });
        }
      } else if (blk.type === 'slide_mix_rasa' && Array.isArray(c.slideMixFlavors)) {
        for (const it of c.slideMixFlavors) {
          pushItem({
            key: `${blk.id}::${it.id}`,
            blockId: blk.id,
            itemId: it.id,
            title: it.name?.trim() || 'Slide Mix Rasa',
            price: it.price?.trim() || '',
            image: it.image?.trim() || undefined,
            groupTitle: blockGroupTitle,
            ...layerFields,
            blockTypeLabel: typeLabel,
            locationLabel,
            blockOrderButtonId,
          });
        }
      } else if (
        blk.type === 'showcase_card' &&
        !c.universalCartEnabled &&
        (c.cardVariant === 'popout_product' ||
          c.cardVariant === 'store_card' ||
          Boolean(c.cardEnableCart) ||
          Boolean(c.cardActionButtons?.primaryEnabled) ||
          Boolean(project.cartCheckout?.itemButtonStyleMap?.[blk.id]))
      ) {
        pushItem({
          key: blk.id,
          blockId: blk.id,
          title: c.cardTitle?.trim() || blk.label?.trim() || 'Kartu Produk',
          price: c.cardPrice?.trim() || '',
          image: c.cardImage?.trim() || undefined,
          description: c.cardSubtitle?.trim() || undefined,
          category: c.cardBadge?.trim() || undefined,
          groupTitle:
            c.cardVariant === 'popout_product'
              ? 'Kartu Produk 3D'
              : c.cardVariant === 'store_card'
              ? 'Kartu Toko'
              : blk.label?.trim() || 'Kartu Etalase',
          ...layerFields,
          blockTypeLabel:
            c.cardVariant === 'popout_product'
              ? 'Kartu Produk 3D'
              : c.cardVariant === 'store_card'
              ? 'Kartu Toko'
              : 'Kartu Etalase',
          locationLabel,
          blockOrderButtonId,
        });
      } else if (blk.type === 'cart_button') {
        pushItem({
          key: blk.id,
          blockId: blk.id,
          title:
            c.cartProductName?.trim() ||
            c.cartButtonLabel?.trim() ||
            blk.label?.trim() ||
            'Tombol Pesan',
          price: c.cartProductPrice?.trim() || '',
          image: c.cartProductImage?.trim() || undefined,
          description: c.cartProductDesc?.trim() || undefined,
          groupTitle: blk.label?.trim() || typeLabel,
          ...layerFields,
          blockTypeLabel: c.cartShowProductInfo === false ? 'Tombol Pesan' : typeLabel,
          locationLabel,
          blockOrderButtonId,
        });
      } else if (blk.type === 'consult_button') {
        pushItem({
          key: blk.id,
          blockId: blk.id,
          title:
            c.consultTitle?.trim() ||
            c.consultButtonLabel?.trim() ||
            blk.label?.trim() ||
            'Tombol Konsultasi',
          price: '',
          image: c.consultImage?.trim() || undefined,
          description: c.consultSubtitle?.trim() || undefined,
          groupTitle: blk.label?.trim() || typeLabel,
          ...layerFields,
          blockTypeLabel: typeLabel,
          locationLabel,
          blockOrderButtonId,
        });
      } else if (
        c.universalCartEnabled ||
        c.actionType === 'cart' ||
        c.actionType === 'order_type'
      ) {
        pushItem({
          key: blk.id,
          blockId: blk.id,
          title:
            c.actionOrderProductName?.trim() ||
            c.universalCartName?.trim() ||
            c.cardTitle?.trim() ||
            c.label?.trim() ||
            c.menuIconLabel?.trim() ||
            blk.label?.trim() ||
            typeLabel,
          price: String(
            c.actionOrderProductPrice ?? c.universalCartPrice ?? c.cardPrice ?? ''
          ).trim(),
          image:
            (c.universalCartImage || c.cardImage || c.menuIconImage || c.src || '').trim() ||
            undefined,
          description: c.cardSubtitle?.trim() || c.text?.trim() || undefined,
          groupTitle: blockGroupTitle,
          ...layerFields,
          blockTypeLabel: typeLabel,
          locationLabel,
          blockOrderButtonId,
        });
      }

      if (blk.children?.length) walk(blk.children, locationLabel, currentLayerGroup);
      if (c.topSlotBlocks?.length)
        walk(c.topSlotBlocks, `${locationLabel} • Atas Visual`, currentLayerGroup);
      if (c.cardFooterBlocks?.length) walk(c.cardFooterBlocks, locationLabel, currentLayerGroup);
      if (c.actionSheetBlocks?.length) walk(c.actionSheetBlocks, locationLabel, currentLayerGroup);
      const itemArrays = [
        c.floatingStudioItems,
        c.fnbSliderItems,
        c.culinarySpinItems,
        c.catalogItems,
        c.fnbItems,
        c.boxShowcaseItems,
        c.boxRevealItems,
        c.trainingPrograms,
        c.carouselItems,
        c.mixRasaFlavors,
        c.slideMixFlavors,
      ];
      for (const arr of itemArrays) {
        if (!Array.isArray(arr)) continue;
        for (const it of arr) {
          if (Array.isArray(it?.extraBlocks) && it.extraBlocks.length) {
            walk(it.extraBlocks, `${locationLabel} • Bawah Foto`, currentLayerGroup);
          }
        }
      }
    }
  };

  walk(project.blocks, 'Halaman Utama');
  for (const pg of project.pages ?? []) {
    walk(pg.blocks, `Halaman: ${pg.title || 'Sub-Halaman'}`);
  }
  if (project.bottomNavbar?.enabled) {
    for (const nav of project.bottomNavbar.items ?? []) {
      if (nav.enabled !== false && nav.action === 'sheet' && nav.children?.length) {
        walk(nav.children, `Nav Bawah: ${nav.label || 'Menu'}`);
      }
    }
  }

  return items;
}

export function formatOrderButtonWaMessage(
  btn: OrderCanvasButton,
  vars: {
    product?: string;
    price?: string;
    storeName?: string;
    qty?: number;
    note?: string;
    customerName?: string;
    customerPhone?: string;
    customerEmail?: string;
    customerAddress?: string;
    variant?: string;
    schedule?: string;
    shippingMethod?: string;
    isPreview?: boolean;
  }
): string {
  const tpl =
    btn.waMessageTemplate?.trim() ||
    `Halo {usaha}, saya ingin *${btn.label}* untuk:\n• Produk: *{produk}*\n• Harga: {harga}\nMohon informasinya ya.`;
  const productVal = vars.product?.trim() || (vars.isPreview ? 'Produk Pilihan' : '');
  const priceVal = vars.price?.trim() || (vars.isPreview ? 'Konfirmasi Admin' : '');
  const storeVal = vars.storeName?.trim() || 'Admin';
  const qtyNum = Math.max(1, vars.qty ?? 1);
  const qtyVal = String(qtyNum);
  const EMPTY_SENTINEL = '__WA_EMPTY_VAR__';

  const noteVal = vars.note?.trim() || EMPTY_SENTINEL;
  const customerNameVal = vars.customerName?.trim() || EMPTY_SENTINEL;
  const customerPhoneVal = vars.customerPhone?.trim() || EMPTY_SENTINEL;
  const customerEmailVal = vars.customerEmail?.trim() || EMPTY_SENTINEL;
  const customerAddressVal = vars.customerAddress?.trim() || EMPTY_SENTINEL;
  const variantVal = vars.variant?.trim() || EMPTY_SENTINEL;
  const scheduleVal = vars.schedule?.trim() || EMPTY_SENTINEL;
  const shippingVal = vars.shippingMethod?.trim() || btn.label;
  const cartListVal = productVal
    ? `1. ${productVal} (${qtyVal}x)${priceVal ? ` - ${priceVal}` : ''}`
    : EMPTY_SENTINEL;

  const replaced = tpl
    .replace(
      /\{\{\s*nama_produk\s*\}\}|\{\{\s*nama_program\s*\}\}|\{produk\}|\{nama\}/gi,
      productVal || EMPTY_SENTINEL
    )
    .replace(
      /\{\{\s*harga_produk\s*\}\}|\{\{\s*total_harga\s*\}\}|\{\{\s*subtotal\s*\}\}|\{harga\}/gi,
      priceVal || EMPTY_SENTINEL
    )
    .replace(/\{\{\s*nama_usaha\s*\}\}|\{usaha\}/gi, storeVal)
    .replace(
      /\{\{\s*tipe_order\s*\}\}|\{\{\s*jenis_layanan\s*\}\}|\{tipe_order\}|\{tipe\}/gi,
      btn.label
    )
    .replace(
      /\{\{\s*jumlah_produk\s*\}\}|\{\{\s*total_item\s*\}\}|\{\{\s*jumlah\s*\}\}|\{qty\}|\{jumlah\}/gi,
      qtyVal
    )
    .replace(/\{\{\s*catatan_pesanan\s*\}\}|\{\{\s*catatan\s*\}\}|\{catatan\}/gi, noteVal)
    .replace(/\{\{\s*nama_pelanggan\s*\}\}|\{nama_pelanggan\}/gi, customerNameVal)
    .replace(/\{\{\s*nomor_hp\s*\}\}|\{nomor_hp\}/gi, customerPhoneVal)
    .replace(/\{\{\s*email_pelanggan\s*\}\}|\{email\}/gi, customerEmailVal)
    .replace(/\{\{\s*alamat_pelanggan\s*\}\}|\{alamat\}/gi, customerAddressVal)
    .replace(/\{\{\s*varian_produk\s*\}\}|\{varian\}/gi, variantVal)
    .replace(/\{\{\s*jadwal_pendaftaran\s*\}\}|\{jadwal\}/gi, scheduleVal)
    .replace(/\{\{\s*metode_pengiriman\s*\}\}|\{pengiriman\}/gi, shippingVal)
    .replace(/\{\{\s*daftar_keranjang\s*\}\}/gi, cartListVal)
    .replace(
      /\{\{\s*ringkasan_formulir\s*\}\}/gi,
      [
        vars.customerName?.trim() ? `Nama: ${vars.customerName.trim()}` : '',
        productVal ? `Kebutuhan: ${productVal}` : '',
      ]
        .filter(Boolean)
        .join('\n') || EMPTY_SENTINEL
    )
    .replace(/\{\{\s*[a-zA-Z0-9_]+\s*\}\}/g, EMPTY_SENTINEL);

  // Drop entire label/bullet lines whose only value was an empty optional variable,
  // and strip inline sentinel tokens cleanly if they appeared inside a longer sentence.
  const cleanedLines = replaced
    .split('\n')
    .map((line) => {
      if (!line.includes(EMPTY_SENTINEL)) return line;
      // Check if the line is a bullet/key-value line like "• Catatan: __WA_EMPTY_VAR__" or "Alamat: *__WA_EMPTY_VAR__*"
      const stripped = line
        .replace(new RegExp(`[\\*_~\\\`]*${EMPTY_SENTINEL}[\\*_~\\\`]*`, 'g'), '')
        .trim();
      if (
        !stripped ||
        /^[•\-–—*]?\s*[\w\s./()&]+:\s*$/u.test(stripped) ||
        /^[•\-–—*]\s*$/.test(stripped)
      ) {
        return null;
      }
      return line
        .replace(new RegExp(`\\s*[\\*_~\\\`]*${EMPTY_SENTINEL}[\\*_~\\\`]*`, 'g'), '')
        .replace(/\(\s*\)/g, '')
        .replace(/\s+([,.;!?])/g, '$1')
        .trimEnd();
    })
    .filter((l): l is string => l !== null);

  return cleanedLines
    .join('\n')
    .replace(/\(\s*\)/g, '')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function syncCartCheckoutFromOrderButtons(
  current: GlobalCartCheckoutConfig,
  rawButtons: OrderCanvasButton[]
): GlobalCartCheckoutConfig {
  const alwaysEnabledButtons: OrderCanvasButton[] = rawButtons.map((b) => ({
    ...b,
    enabled: true,
  }));
  const hasValidPrimary = alwaysEnabledButtons.some((b) => b.isPrimary);
  const promotedPrimaryId = !hasValidPrimary
    ? (
        alwaysEnabledButtons.find((b) => b.destination === 'loop_pesanan') ??
        alwaysEnabledButtons[0]
      )?.id
    : undefined;

  const normalizedButtons: OrderCanvasButton[] = alwaysEnabledButtons.map((b) => ({
    ...b,
    enabled: true,
    isPrimary: promotedPrimaryId ? b.id === promotedPrimaryId : Boolean(b.isPrimary),
  }));

  const loopButtons = normalizedButtons.filter((b) => b.destination === 'loop_pesanan');
  const hasLoop = loopButtons.length > 0;
  const primary =
    normalizedButtons.find((b) => b.isPrimary) ??
    loopButtons[0] ??
    normalizedButtons[0] ??
    null;

  // Sync shippingOptions labels if F&B dine-in/takeaway/delivery buttons exist
  return {
    ...current,
    enabled: true,
    orderButtons: normalizedButtons,
    floatingCartEnabled: hasLoop,
    checkoutActionMode: primary?.destination === 'loop_pesanan' ? 'cart' : current.checkoutActionMode ?? 'cart',
    combinedCenter: current.combinedCenter
      ? {
          ...current.combinedCenter,
          mode: 'off',
        }
      : undefined,
    updatedAt: Date.now(),
  };
}

export function applyBusinessCategoryPreset(
  current: GlobalCartCheckoutConfig,
  categoryId: BusinessCategoryId,
  project?: Partial<BuilderProject>
): GlobalCartCheckoutConfig {
  const catMeta = getBusinessCategoryMeta(categoryId);
  const trackApplied = applyCheckoutTrackPreset(current, catMeta.defaultTrack, project);
  const nextButtons = getOrderButtonPresetsForCategory(categoryId);
  const synced = syncCartCheckoutFromOrderButtons(
    {
      ...trackApplied,
      businessCategory: categoryId,
      consultCenter: trackApplied.consultCenter
        ? {
            ...trackApplied.consultCenter,
            floatingEnabled: false,
            floatingAlwaysShow: false,
          }
        : undefined,
      combinedCenter: trackApplied.combinedCenter
        ? {
            ...trackApplied.combinedCenter,
            mode: 'off',
          }
        : undefined,
    },
    nextButtons
  );
  return synced;
}

export function getBusinessCategoryMeta(categoryId?: BusinessCategoryId): BusinessCategoryMeta {
  return BUSINESS_CATEGORIES.find((c) => c.id === categoryId) ?? BUSINESS_CATEGORIES[0];
}

export function resolveBusinessCategory(checkout?: GlobalCartCheckoutConfig): BusinessCategoryId {
  if (
    checkout?.businessCategory === 'fnb' ||
    checkout?.businessCategory === 'belanja_fisik' ||
    checkout?.businessCategory === 'produk_jasa' ||
    checkout?.businessCategory === 'produk_digital' ||
    checkout?.businessCategory === 'produk_pelatihan' ||
    checkout?.businessCategory === 'produk_layanan'
  ) {
    return checkout.businessCategory;
  }
  const track = resolveCheckoutTrack(checkout);
  if (track === 'kuliner_fnb') return 'fnb';
  if (track === 'produk_digital') return 'produk_digital';
  if (track === 'booking_reservasi') return 'produk_layanan';
  if (track === 'konsultasi_admin') return 'produk_jasa';
  return 'belanja_fisik';
}

export function getCheckoutTrackMeta(trackId?: CheckoutTrackId): CheckoutTrackMeta {
  return CHECKOUT_TRACKS.find((t) => t.id === trackId) ?? CHECKOUT_TRACKS[0];
}

export function resolveCheckoutTrack(checkout?: GlobalCartCheckoutConfig): CheckoutTrackId {
  if (checkout?.checkoutTrack) return checkout.checkoutTrack;
  if (checkout?.combinedCenter?.mode === 'always') return 'kombinasi';
  if (checkout?.floatingCartEnabled === false && checkout?.consultCenter?.floatingEnabled) {
    return 'konsultasi_admin';
  }
  return 'belanja_fisik';
}

export function resolveTrackPrimaryButtonDefaults(checkout?: GlobalCartCheckoutConfig): {
  trackId: CheckoutTrackId;
  actionMode: CheckoutActionMode;
  label: string;
  isConsultOnly: boolean;
  destination: OrderButtonDestination;
  primaryButton?: OrderCanvasButton | null;
} {
  const trackId = resolveCheckoutTrack(checkout);
  const meta = getCheckoutTrackMeta(trackId);
  const hasExplicitButtons =
    Array.isArray(checkout?.orderButtons) && checkout.orderButtons.length > 0;
  const primaryBtn = hasExplicitButtons ? resolvePrimaryOrderButton(checkout) : null;

  if (primaryBtn) {
    return {
      trackId,
      actionMode:
        primaryBtn.destination === 'loop_pesanan'
          ? checkout?.checkoutActionMode ?? 'cart'
          : 'direct_checkout',
      label: primaryBtn.label.trim() || meta.primaryButtonLabelCart,
      isConsultOnly: false,
      destination: primaryBtn.destination,
      primaryButton: primaryBtn,
    };
  }

  const actionMode: CheckoutActionMode = meta.supportsActionMode
    ? checkout?.checkoutActionMode ?? meta.defaultActionMode
    : 'direct_checkout';
  return {
    trackId,
    actionMode,
    label:
      actionMode === 'direct_checkout'
        ? meta.primaryButtonLabelDirect
        : meta.primaryButtonLabelCart,
    isConsultOnly: trackId === 'konsultasi_admin',
    destination: trackId === 'konsultasi_admin' ? 'direct_wa' : 'loop_pesanan',
    primaryButton: null,
  };
}

function buildTrackCustomerFields(trackId: CheckoutTrackId): CatalogCustomerField[] {
  switch (trackId) {
    case 'kuliner_fnb':
      return [
        { id: 'name', label: 'Nama Pemesan', placeholder: 'Masukkan nama Anda', type: 'text', required: true },
        { id: 'phone', label: 'Nomor WhatsApp', placeholder: 'Contoh: 0812xxxx', type: 'tel', required: true },
        { id: 'note', label: 'Catatan Rasa / Permintaan', placeholder: 'Contoh: Level pedas sedang, tanpa es...', type: 'textarea', required: false },
      ];
    case 'produk_digital':
      return [
        { id: 'name', label: 'Nama Lengkap', placeholder: 'Masukkan nama Anda', type: 'text', required: true },
        { id: 'email', label: 'Email Penerima File / Akses', placeholder: 'nama@email.com', type: 'email', required: true },
        { id: 'phone', label: 'Nomor WhatsApp', placeholder: 'Contoh: 0812xxxx', type: 'tel', required: true },
        { id: 'note', label: 'Catatan Tambahan', placeholder: 'Opsional', type: 'textarea', required: false },
      ];
    case 'booking_reservasi':
      return [
        { id: 'name', label: 'Nama Lengkap', placeholder: 'Masukkan nama Anda', type: 'text', required: true },
        { id: 'phone', label: 'Nomor WhatsApp', placeholder: 'Contoh: 0812xxxx', type: 'tel', required: true },
        { id: 'schedule', label: 'Tanggal & Jam Pilihan', placeholder: 'Contoh: Sabtu, 14.00 WIB', type: 'text', required: true },
        { id: 'guests', label: 'Jumlah Orang / Peserta', placeholder: 'Contoh: 2 orang', type: 'text', required: false },
        { id: 'note', label: 'Catatan / Kebutuhan Khusus', placeholder: 'Opsional', type: 'textarea', required: false },
      ];
    default:
      return resolveCatalogCustomerFields({ catalogProductType: 'physical' });
  }
}

function buildTrackShippingOptions(trackId: CheckoutTrackId): {
  enabled: boolean;
  title: string;
  options: CatalogShippingOptionConfig[];
  note: string;
} {
  if (trackId === 'produk_digital' || trackId === 'konsultasi_admin') {
    return {
      enabled: false,
      title: 'Opsi Pengiriman / Layanan',
      options: cloneDefaultCatalogShippingOptions(),
      note: 'Akses file / konfirmasi layanan akan dikirim melalui Email atau WhatsApp setelah pesanan diverifikasi.',
    };
  }
  if (trackId === 'kuliner_fnb') {
    return {
      enabled: true,
      title: 'Cara Pesan & Antar',
      options: [
        {
          id: 'dine_in',
          label: 'Makan di Tempat (Dine-in)',
          enabled: true,
          askArrivalTime: true,
          arrivalTimeLabel: 'Perkiraan Jam Datang',
          arrivalTimePlaceholder: 'Contoh: 18.30 WIB',
          askGuestCount: true,
          guestCountLabel: 'Jumlah Orang / Meja',
          guestCountPlaceholder: 'Contoh: 3 orang',
          checklistEnabled: false,
          checklistItems: [],
          noteTitle: 'Catatan Dine-in:',
          noteText: 'Pesanan akan disiapkan menjelang jam kedatangan Anda.',
          notes: [
            {
              id: 'note_dine_in',
              title: 'Catatan Dine-in:',
              items: ['Pesanan akan disiapkan menjelang jam kedatangan Anda.'],
            },
          ],
        },
        {
          id: 'pickup',
          label: 'Ambil Sendiri (Take Away)',
          enabled: true,
          askArrivalTime: true,
          arrivalTimeLabel: 'Jam Pengambilan',
          arrivalTimePlaceholder: 'Contoh: 12.30 WIB',
          askGuestCount: false,
          checklistEnabled: true,
          checklistItems: ['Saya akan mengambil pesanan tepat waktu di outlet'],
          checklistText: 'Saya akan mengambil pesanan tepat waktu di outlet',
          noteTitle: 'Catatan Take Away:',
          noteText: 'Tunjukkan chat konfirmasi WA saat mengambil pesanan di kasir.',
          notes: [
            {
              id: 'note_pickup',
              title: 'Catatan Take Away:',
              items: ['Tunjukkan chat konfirmasi WA saat mengambil pesanan di kasir.'],
            },
          ],
        },
        {
          id: 'local_courier',
          label: 'Kurir Sendiri / Ojol',
          enabled: true,
          askArrivalTime: false,
          askGuestCount: false,
          checklistEnabled: false,
          checklistItems: [],
          noteTitle: 'Catatan Pengantaran:',
          noteText: 'Ongkir disesuaikan jarak & dikonfirmasi admin via WhatsApp.',
          notes: [
            {
              id: 'note_courier',
              title: 'Catatan Pengantaran:',
              items: ['Ongkir disesuaikan jarak & dikonfirmasi admin via WhatsApp.'],
            },
          ],
        },
      ],
      note: 'Pesanan akan langsung diproses setelah konfirmasi dengan kasir/admin di WhatsApp.',
    };
  }
  if (trackId === 'booking_reservasi') {
    return {
      enabled: true,
      title: 'Mode / Lokasi Layanan',
      options: [
        {
          id: 'on_site',
          label: 'Datang ke Lokasi / Studio',
          enabled: true,
          askArrivalTime: true,
          arrivalTimeLabel: 'Tanggal & Jam Booking',
          arrivalTimePlaceholder: 'Contoh: Sabtu, 14.00 WIB',
          askGuestCount: true,
          guestCountLabel: 'Jumlah Peserta / Orang',
          guestCountPlaceholder: 'Contoh: 2 orang',
          checklistEnabled: true,
          checklistItems: ['Saya bersedia hadir 10 menit sebelum jadwal dimulai'],
          checklistText: 'Saya bersedia hadir 10 menit sebelum jadwal dimulai',
          noteTitle: 'Info Jadwal:',
          noteText: 'Slot jadwal akan dikunci setelah dikonfirmasi admin melalui WhatsApp.',
          notes: [
            {
              id: 'note_onsite',
              title: 'Info Jadwal:',
              items: ['Slot jadwal akan dikunci setelah dikonfirmasi admin melalui WhatsApp.'],
            },
          ],
        },
        {
          id: 'home_service',
          label: 'Home Service / Kunjungan',
          enabled: true,
          askArrivalTime: true,
          arrivalTimeLabel: 'Jadwal Kunjungan',
          arrivalTimePlaceholder: 'Contoh: Minggu, 10.00 WIB',
          askGuestCount: false,
          checklistEnabled: false,
          checklistItems: [],
          noteTitle: 'Info Home Service:',
          noteText: 'Mohon tulis alamat lengkap di kolom catatan atau kirim shareloc via WA.',
          notes: [
            {
              id: 'note_home',
              title: 'Info Home Service:',
              items: ['Mohon tulis alamat lengkap di kolom catatan atau kirim shareloc via WA.'],
            },
          ],
        },
        {
          id: 'online_session',
          label: 'Sesi Online (Zoom / Google Meet)',
          enabled: true,
          askArrivalTime: true,
          arrivalTimeLabel: 'Pilihan Jadwal Sesi',
          arrivalTimePlaceholder: 'Contoh: Jumat, 19.30 WIB',
          askGuestCount: false,
          checklistEnabled: false,
          checklistItems: [],
          noteTitle: 'Info Sesi Online:',
          noteText: 'Tautan meeting akan dikirim melalui WhatsApp sebelum sesi dimulai.',
          notes: [
            {
              id: 'note_online',
              title: 'Info Sesi Online:',
              items: ['Tautan meeting akan dikirim melalui WhatsApp sebelum sesi dimulai.'],
            },
          ],
        },
      ],
      note: 'Jadwal akan dikunci setelah dikonfirmasi oleh admin melalui WhatsApp.',
    };
  }
  return {
    enabled: true,
    title: 'Opsi Pengiriman / Kurir',
    options: cloneDefaultCatalogShippingOptions(),
    note: DEFAULT_SHIPPING_NOTE,
  };
}

/**
 * Terapkan preset cerdas untuk salah satu dari 6 Jalur Checkout Universal.
 * Nomor WhatsApp dan Nama Toko yang sudah diisi pengguna TIDAK pernah ditimpa.
 */
export function applyCheckoutTrackPreset(
  current: GlobalCartCheckoutConfig,
  trackId: CheckoutTrackId,
  project?: Partial<BuilderProject>
): GlobalCartCheckoutConfig {
  const meta = getCheckoutTrackMeta(trackId);
  const ship = buildTrackShippingOptions(trackId);
  const fields = buildTrackCustomerFields(trackId);
  const curConsult = resolveGlobalConsultCenter({
    ...project,
    cartCheckout: current,
  });
  const curCombined = resolveGlobalCombinedCenter({
    ...project,
    cartCheckout: current,
  });

  const nextConsult: GlobalConsultCenterConfig = {
    ...curConsult,
    whatsappNumber: curConsult.whatsappNumber || current.whatsappNumber || '',
    floatingEnabled: trackId === 'konsultasi_admin' || trackId === 'kombinasi',
    floatingAlwaysShow: trackId === 'konsultasi_admin',
  };

  const nextCombined: GlobalCombinedCenterConfig = {
    ...curCombined,
    mode: trackId === 'kombinasi' ? 'always' : 'off',
    shopActionLabel: meta.defaultFloatingLabel,
  };

  return {
    ...current,
    enabled: true,
    checkoutTrack: trackId,
    checkoutActionMode: meta.defaultActionMode,
    whatsappIntro: meta.defaultWhatsappIntro,
    askCustomerInfo: trackId !== 'konsultasi_admin',
    customerFields: fields,
    shippingEnabled: ship.enabled,
    shippingSectionTitle: ship.title,
    shippingOptions: ship.options,
    shippingNote: ship.note,
    floatingCartEnabled: trackId !== 'konsultasi_admin',
    floatingCartLabel: meta.defaultFloatingLabel,
    checkoutButtonLabel: meta.defaultCheckoutBtnLabel,
    consultCenter: nextConsult,
    combinedCenter: nextCombined,
    updatedAt: Date.now(),
  };
}

export const ORDER_TYPE_CARD_PREFIX = 'order_type:';
export const CUSTOMER_INFO_CARD_KEY = 'customer_info';

export function makeOrderTypeCardKey(orderButtonId: string): string {
  return `${ORDER_TYPE_CARD_PREFIX}${orderButtonId}`;
}

export function parseOrderTypeCardKey(cardKey: string): string | null {
  if (!cardKey.startsWith(ORDER_TYPE_CARD_PREFIX)) return null;
  const id = cardKey.slice(ORDER_TYPE_CARD_PREFIX.length).trim();
  return id || null;
}

export interface ResolvedOrderTypeCheckoutConfig {
  shippingEnabled: boolean;
  shippingSectionTitle: string;
  shippingOptions: CatalogShippingOptionConfig[];
  itemNoteEnabled: boolean;
  itemNotePlaceholder: string;
  itemNoteRequired: boolean;
  pricingMode: OrderTypeCheckoutPricingMode;
  unitLabel: string;
  cardNoticeEnabled: boolean;
  cardNoticeTitle: string;
  cardNoticeText: string;
}

export function inferDefaultOrderTypeCheckoutConfig(
  checkout: GlobalCartCheckoutConfig,
  btn: Pick<OrderCanvasButton, 'id' | 'label'>
): ResolvedOrderTypeCheckoutConfig {
  const idLower = (btn.id || '').toLowerCase();
  const labelLower = (btn.label || '').toLowerCase();
  const baseShippingOptions = resolveCatalogShippingOptions({
    catalogShippingOptions: checkout.shippingOptions,
    catalogShippingNote: checkout.shippingNote,
  });
  const customGlobalTitle = (checkout.shippingSectionTitle ?? '').trim();

  const isDineIn =
    idLower.includes('dine_in') ||
    idLower.includes('dinein') ||
    labelLower.includes('dine-in') ||
    labelLower.includes('dine in') ||
    labelLower.includes('makan di tempat');

  const isTakeaway =
    idLower.includes('takeaway') ||
    idLower.includes('take_away') ||
    labelLower.includes('takeaway') ||
    labelLower.includes('take away') ||
    labelLower.includes('bungkus');

  const isDelivery =
    idLower.includes('delivery') ||
    labelLower.includes('delivery') ||
    labelLower.includes('antar');

  const isPreOrder =
    idLower.includes('pre_order') ||
    idLower.includes('preorder') ||
    idLower === 'po' ||
    idLower.startsWith('po_') ||
    labelLower.includes('pre-order') ||
    labelLower.includes('preorder') ||
    /\bpo\b/.test(labelLower);

  const isReservasi =
    idLower.includes('reservasi') ||
    idLower.includes('booking') ||
    labelLower.includes('reservasi') ||
    labelLower.includes('booking');

  const isTraining =
    idLower.includes('kelas') ||
    idLower.includes('daftar') ||
    labelLower.includes('kelas') ||
    labelLower.includes('pelatihan') ||
    labelLower.includes('kursus');

  const isCustomOrBulk =
    idLower.includes('custom') ||
    idLower.includes('grosir') ||
    labelLower.includes('custom') ||
    labelLower.includes('grosir');

  const contextSectionTitle = isDineIn
    ? 'Opsi Makan di Tempat'
    : isTakeaway
    ? 'Opsi Ambil di Outlet'
    : isDelivery
    ? 'Opsi Pengiriman'
    : isPreOrder
    ? 'Opsi Pengambilan / Kirim PO'
    : isReservasi
    ? 'Detail Reservasi'
    : customGlobalTitle || 'Opsi Layanan / Pengiriman';

  if (isPreOrder) {
    return {
      shippingEnabled: false,
      shippingSectionTitle: contextSectionTitle,
      shippingOptions: baseShippingOptions,
      itemNoteEnabled: true,
      itemNotePlaceholder: 'Catatan: Tanggal kirim & porsi...',
      itemNoteRequired: false,
      pricingMode: 'confirm_admin',
      unitLabel: 'porsi',
      cardNoticeEnabled: false,
      cardNoticeTitle: 'Info Pre-Order:',
      cardNoticeText: 'Pesanan Pre-Order diproses sesuai jadwal pengiriman yang disepakati.',
    };
  }

  if (isReservasi) {
    return {
      shippingEnabled: false,
      shippingSectionTitle: contextSectionTitle,
      shippingOptions: baseShippingOptions,
      itemNoteEnabled: true,
      itemNotePlaceholder: 'Catatan: Tanggal, jam & jumlah tamu...',
      itemNoteRequired: false,
      pricingMode: 'confirm_admin',
      unitLabel: 'meja',
      cardNoticeEnabled: false,
      cardNoticeTitle: 'Info Reservasi:',
      cardNoticeText: 'Harap konfirmasi kedatangan maksimal 30 menit sebelum jadwal.',
    };
  }

  if (isCustomOrBulk) {
    return {
      shippingEnabled: false,
      shippingSectionTitle: contextSectionTitle,
      shippingOptions: baseShippingOptions,
      itemNoteEnabled: true,
      itemNotePlaceholder: 'Catatan: Spesifikasi & jumlah pesanan...',
      itemNoteRequired: false,
      pricingMode: 'confirm_admin',
      unitLabel: 'paket',
      cardNoticeEnabled: false,
      cardNoticeTitle: 'Catatan:',
      cardNoticeText: '',
    };
  }

  return {
    shippingEnabled: checkout.shippingEnabled !== false,
    shippingSectionTitle: contextSectionTitle,
    shippingOptions: baseShippingOptions,
    itemNoteEnabled: false,
    itemNotePlaceholder: isDineIn
      ? 'Catatan: Level pedas, tanpa bawang, dll...'
      : 'Catatan item (opsional)...',
    itemNoteRequired: false,
    pricingMode: 'auto',
    unitLabel: isDineIn || isTakeaway || isDelivery ? 'porsi' : isTraining ? 'peserta' : 'produk',
    cardNoticeEnabled: false,
    cardNoticeTitle: 'Catatan:',
    cardNoticeText: isDineIn ? 'Durasi masak ± 30 menit' : '',
  };
}

export function resolveOrderTypeCheckoutConfig(
  checkout: GlobalCartCheckoutConfig,
  btn: Pick<OrderCanvasButton, 'id' | 'label'>
): ResolvedOrderTypeCheckoutConfig {
  const defaults = inferDefaultOrderTypeCheckoutConfig(checkout, btn);
  const saved: OrderTypeCheckoutConfig | undefined = checkout.orderTypeCheckoutConfigs?.[btn.id];
  if (!saved) return defaults;

  return {
    shippingEnabled:
      typeof saved.shippingEnabled === 'boolean'
        ? saved.shippingEnabled
        : defaults.shippingEnabled,
    shippingSectionTitle:
      typeof saved.shippingSectionTitle === 'string' && saved.shippingSectionTitle.trim()
        ? saved.shippingSectionTitle
        : defaults.shippingSectionTitle,
    shippingOptions:
      Array.isArray(saved.shippingOptions) && saved.shippingOptions.length > 0
        ? resolveCatalogShippingOptions({
            catalogShippingOptions: saved.shippingOptions,
            catalogShippingNote: checkout.shippingNote,
          })
        : defaults.shippingOptions,
    itemNoteEnabled:
      typeof saved.itemNoteEnabled === 'boolean'
        ? saved.itemNoteEnabled
        : defaults.itemNoteEnabled,
    itemNotePlaceholder:
      typeof saved.itemNotePlaceholder === 'string' && saved.itemNotePlaceholder.trim()
        ? saved.itemNotePlaceholder
        : defaults.itemNotePlaceholder,
    itemNoteRequired:
      typeof saved.itemNoteRequired === 'boolean'
        ? saved.itemNoteRequired
        : defaults.itemNoteRequired,
    pricingMode:
      saved.pricingMode === 'auto' ||
      saved.pricingMode === 'estimate' ||
      saved.pricingMode === 'confirm_admin'
        ? saved.pricingMode
        : defaults.pricingMode,
    unitLabel:
      typeof saved.unitLabel === 'string' && saved.unitLabel.trim()
        ? saved.unitLabel.trim()
        : defaults.unitLabel,
    cardNoticeEnabled:
      typeof saved.cardNoticeEnabled === 'boolean'
        ? saved.cardNoticeEnabled
        : defaults.cardNoticeEnabled,
    cardNoticeTitle:
      typeof saved.cardNoticeTitle === 'string'
        ? saved.cardNoticeTitle
        : defaults.cardNoticeTitle,
    cardNoticeText:
      typeof saved.cardNoticeText === 'string'
        ? saved.cardNoticeText
        : defaults.cardNoticeText,
  };
}

export function resolveCheckoutCardOrder(
  checkout: GlobalCartCheckoutConfig,
  loopOrderButtons: Array<Pick<OrderCanvasButton, 'id'>>
): string[] {
  const orderTypeKeys = loopOrderButtons.map((b) => makeOrderTypeCardKey(b.id));
  const validSet = new Set<string>([...orderTypeKeys, CUSTOMER_INFO_CARD_KEY]);
  const saved = Array.isArray(checkout.checkoutCardOrder) ? checkout.checkoutCardOrder : [];

  const result: string[] = [];
  const seen = new Set<string>();
  for (const key of saved) {
    if (validSet.has(key) && !seen.has(key)) {
      seen.add(key);
      result.push(key);
    }
  }

  // Insert any newly activated order type cards right before customer_info if customer_info is present
  const missingOrderKeys = orderTypeKeys.filter((k) => !seen.has(k));
  if (missingOrderKeys.length > 0) {
    const customerIdx = result.indexOf(CUSTOMER_INFO_CARD_KEY);
    if (customerIdx >= 0) {
      result.splice(customerIdx, 0, ...missingOrderKeys);
    } else {
      result.push(...missingOrderKeys);
    }
    missingOrderKeys.forEach((k) => seen.add(k));
  }

  if (!seen.has(CUSTOMER_INFO_CARD_KEY)) {
    result.push(CUSTOMER_INFO_CARD_KEY);
  }

  return result;
}

export type RealCardFocusScope =
  | { type: 'all'; groupIds: string[]; allowedItemKeys?: Set<string> }
  | { type: 'group'; groupId: string; allowedItemKeys?: Set<string> }
  | {
      type: 'item';
      groupId: string;
      item: Pick<OrderableCanvasItem, 'key' | 'blockId' | 'itemId'>;
    };

function findTopLevelLayerBlock(
  project: BuilderProject,
  layerBlockId: string
): BuilderBlock | null {
  for (const blk of project.blocks ?? []) {
    if (blk.id === layerBlockId) return blk;
  }
  for (const pg of project.pages ?? []) {
    for (const blk of pg.blocks ?? []) {
      if (blk.id === layerBlockId) return blk;
    }
  }
  if (project.bottomNavbar?.enabled) {
    for (const nav of project.bottomNavbar.items ?? []) {
      if (nav.enabled !== false && nav.action === 'sheet') {
        for (const blk of nav.children ?? []) {
          if (blk.id === layerBlockId) return blk;
        }
      }
    }
  }
  return null;
}

function prepareGroupBlockForPreview(block: BuilderBlock): BuilderBlock {
  if (block.type === 'toggle_container') {
    return {
      ...block,
      content: { ...block.content, toggleDefaultOpen: true },
    };
  }
  if (block.type === 'bottom_sheet') {
    return {
      ...block,
      type: 'container',
      content: { ...block.content, containerLayoutMode: 'normal' },
    };
  }
  return block;
}

function normalizePrunedWrapper(
  block: BuilderBlock,
  children: BuilderBlock[],
  singleFocus: boolean
): BuilderBlock {
  const nextContent = { ...(block.content ?? {}) };
  let nextType = block.type;

  if (block.type === 'toggle_container') {
    nextContent.toggleDefaultOpen = true;
  } else if (block.type === 'bottom_sheet') {
    nextType = 'container';
    nextContent.containerLayoutMode = 'normal';
  }

  if (singleFocus && children.length === 1) {
    if (nextType === 'container') {
      nextContent.sliderVisibleItems = 1;
      if (
        nextContent.containerLayoutMode === 'slider_horizontal' ||
        nextContent.containerLayoutMode === 'slider_vertical'
      ) {
        nextContent.containerLayoutMode = 'normal';
      }
    } else if (nextType === 'row') {
      nextContent.rowLayoutMode = 'vertical';
      nextContent.rowColumns = 1;
    }
  }

  return {
    ...block,
    type: nextType,
    content: nextContent,
    children,
  };
}

function pruneBlockTreeForItems(
  block: BuilderBlock,
  allowedKeys: Set<string>,
  singleFocus: boolean
): BuilderBlock | null {
  const c = block.content ?? {};

  // 1. Direct single-item block match (showcase_card, cart_button, universalCartEnabled, etc.)
  if (allowedKeys.has(block.id)) {
    return block;
  }

  // 2. Direct multi-item block match (filter item array down to allowed items)
  const arrayFieldByType: Array<[BuilderBlock['type'], keyof BuilderBlock['content']]> = [
    ['fnb_catalog', 'fnbItems'],
    ['catalog', 'catalogItems'],
    ['floating_product_studio', 'floatingStudioItems'],
    ['fnb_hero_slider', 'fnbSliderItems'],
    ['culinary_spin_slider', 'culinarySpinItems'],
    ['interactive_box_showcase', 'boxShowcaseItems'],
    ['product_box_reveal', 'boxRevealItems'],
    ['training_catalog', 'trainingPrograms'],
    ['mix_rasa', 'mixRasaFlavors'],
    ['slide_mix_rasa', 'slideMixFlavors'],
    ['orbit_menu_showcase', 'orbitMenuItems'],
  ];

  for (const [blkType, field] of arrayFieldByType) {
    const arr = c[field];
    if (block.type === blkType && Array.isArray(arr)) {
      const matchedItems = (arr as Array<{ id?: string }>).filter((it) =>
        Boolean(it?.id && allowedKeys.has(`${block.id}::${it.id}`))
      );
      if (matchedItems.length > 0) {
        return {
          ...block,
          content: {
            ...c,
            [field]: matchedItems,
          },
        };
      }
    }
  }

  // 3. Nested children containers (Kotak Isi, Baris/Grid, Toggle Container, Bottom Sheet, dll.)
  if (Array.isArray(block.children) && block.children.length > 0) {
    const matchedChildren = block.children
      .map((child) => pruneBlockTreeForItems(child, allowedKeys, singleFocus))
      .filter((child): child is BuilderBlock => child !== null);
    if (matchedChildren.length > 0) {
      return normalizePrunedWrapper(block, matchedChildren, singleFocus);
    }
  }

  // 4. Nested slot blocks (topSlotBlocks, cardFooterBlocks, actionSheetBlocks)
  const slotFields: Array<'topSlotBlocks' | 'cardFooterBlocks' | 'actionSheetBlocks'> = [
    'topSlotBlocks',
    'cardFooterBlocks',
    'actionSheetBlocks',
  ];
  for (const slotField of slotFields) {
    const slotArr = c[slotField];
    if (Array.isArray(slotArr) && slotArr.length > 0) {
      const matchedSlot = slotArr
        .map((child) => pruneBlockTreeForItems(child, allowedKeys, singleFocus))
        .filter((child): child is BuilderBlock => child !== null);
      if (matchedSlot.length > 0) {
        return matchedSlot.length === 1 && singleFocus
          ? matchedSlot[0]
          : {
              ...block,
              content: {
                ...c,
                [slotField]: matchedSlot,
              },
            };
      }
    }
  }

  // 5. Nested extraBlocks inside item arrays
  const extraBlockArrayFields: Array<keyof BuilderBlock['content']> = [
    'floatingStudioItems',
    'fnbSliderItems',
    'culinarySpinItems',
    'catalogItems',
    'fnbItems',
    'boxShowcaseItems',
    'boxRevealItems',
    'trainingPrograms',
    'carouselItems',
    'mixRasaFlavors',
    'slideMixFlavors',
  ];
  for (const field of extraBlockArrayFields) {
    const arr = c[field];
    if (!Array.isArray(arr)) continue;
    for (const it of arr as Array<{ extraBlocks?: BuilderBlock[] }>) {
      if (!Array.isArray(it?.extraBlocks) || it.extraBlocks.length === 0) continue;
      const matchedExtra = it.extraBlocks
        .map((child) => pruneBlockTreeForItems(child, allowedKeys, singleFocus))
        .filter((child): child is BuilderBlock => child !== null);
      if (matchedExtra.length > 0) {
        return matchedExtra[0];
      }
    }
  }

  return null;
}

export function buildFocusedRealCardProject(
  project: BuilderProject,
  scope: RealCardFocusScope
): BuilderProject {
  const outputBlocks: BuilderBlock[] = [];

  if (scope.type === 'item') {
    const layerBlock = findTopLevelLayerBlock(project, scope.groupId);
    const allowed = new Set<string>([scope.item.key]);
    if (layerBlock) {
      const pruned = pruneBlockTreeForItems(layerBlock, allowed, true);
      if (pruned) {
        outputBlocks.push(pruned);
      }
    }
    if (outputBlocks.length === 0) {
      const allRoots: BuilderBlock[] = [
        ...(project.blocks ?? []),
        ...(project.pages ?? []).flatMap((pg) => pg.blocks ?? []),
        ...(project.bottomNavbar?.enabled
          ? (project.bottomNavbar.items ?? []).flatMap((nav) =>
              nav.enabled !== false && nav.action === 'sheet' ? nav.children ?? [] : []
            )
          : []),
      ];
      for (const root of allRoots) {
        const pruned = pruneBlockTreeForItems(root, allowed, true);
        if (pruned) {
          outputBlocks.push(pruned);
          break;
        }
      }
    }
  } else if (scope.type === 'group') {
    const layerBlock = findTopLevelLayerBlock(project, scope.groupId);
    if (layerBlock) {
      if (scope.allowedItemKeys) {
        const pruned = pruneBlockTreeForItems(layerBlock, scope.allowedItemKeys, false);
        if (pruned) outputBlocks.push(prepareGroupBlockForPreview(pruned));
      } else {
        outputBlocks.push(prepareGroupBlockForPreview(layerBlock));
      }
    }
  } else {
    const seenIds = new Set<string>();
    for (const gid of scope.groupIds) {
      if (seenIds.has(gid)) continue;
      seenIds.add(gid);
      const layerBlock = findTopLevelLayerBlock(project, gid);
      if (!layerBlock) continue;
      if (scope.allowedItemKeys) {
        const pruned = pruneBlockTreeForItems(layerBlock, scope.allowedItemKeys, false);
        if (pruned) outputBlocks.push(prepareGroupBlockForPreview(pruned));
      } else {
        outputBlocks.push(prepareGroupBlockForPreview(layerBlock));
      }
    }
  }

  return {
    ...project,
    blocks: outputBlocks,
    pages: [],
    bottomNavbar: project.bottomNavbar
      ? { ...project.bottomNavbar, enabled: false }
      : undefined,
  };
}


