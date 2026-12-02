import type {
  BlockContent,
  BlockType,
  BuilderBlock,
  BuilderProject,
  CatalogCustomerField,
  CatalogShippingOptionConfig,
  CheckoutActionMode,
  CheckoutTrackId,
  ConsultFormField,
  ConsultQuestionItem,
  GlobalCartCheckoutConfig,
  GlobalCombinedCenterConfig,
  GlobalConsultCenterConfig,
} from '../types/builder.ts';
import {
  DEFAULT_SHIPPING_NOTE,
  cloneDefaultCatalogShippingOptions,
  normalizeWhatsappNumber,
  resolveCatalogCustomerFields,
  resolveCatalogShippingOptions,
} from './cartHelpers.ts';
import { resolveWhatsappCenter } from './whatsappBuilder.ts';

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
  showcase_card: 'Kartu Produk',
  fnb_catalog: 'Katalog Menu F&B',
  catalog: 'Katalog Produk',
  training_catalog: 'Katalog Pelatihan',
  cart_button: 'Tombol Keranjang',
  consult_button: 'Tombol Konsultasi',
  form: 'Formulir WA',
  container: 'Wadah',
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
        if (phone && phone.trim()) out.whatsappNumber = phone.trim();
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
    whatsappNumber:
      typeof existing.whatsappNumber === 'string' ? existing.whatsappNumber : defaults.whatsappNumber,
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
      if (blk.content?.cardFooterBlocks?.length) walk(blk.content.cardFooterBlocks);
      if (blk.content?.actionSheetBlocks?.length) walk(blk.content.actionSheetBlocks);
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
        blk.type === 'slide_mix_rasa'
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
    const nextFooter = nextBlk.content.cardFooterBlocks
      ? mapBlocksDeep(nextBlk.content.cardFooterBlocks, updater)
      : nextBlk.content.cardFooterBlocks;
    const nextSheet = nextBlk.content.actionSheetBlocks
      ? mapBlocksDeep(nextBlk.content.actionSheetBlocks, updater)
      : nextBlk.content.actionSheetBlocks;

    if (
      nextBlk === blk &&
      nextChildren === blk.children &&
      nextFooter === blk.content.cardFooterBlocks &&
      nextSheet === blk.content.actionSheetBlocks
    ) {
      return blk;
    }
    return {
      ...nextBlk,
      children: nextChildren,
      content: {
        ...nextBlk.content,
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
    description: 'Kapsul Melayang Ganda (Keranjang + Tanya Admin) dan halaman checkout terpadu.',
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
} {
  const trackId = resolveCheckoutTrack(checkout);
  const meta = getCheckoutTrackMeta(trackId);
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

