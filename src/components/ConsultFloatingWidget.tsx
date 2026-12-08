import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Copy,
  Info,
  MessageCircle,
  Minus,
  Plus,
  Send,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import type {
  BottomNavbarItem,
  BuilderBlock,
  BuilderSubPage,
  CatalogShippingOptionConfig,
  ConsultFormField,
  ConsultQuestionItem,
  FloatingCartPosition,
  GlobalCartCheckoutConfig,
  GlobalCombinedCenterConfig,
  GlobalConsultCenterConfig,
  PageTheme,
  ShippingMethodId,
} from '../types/builder.ts';
import {
  buildWhatsappOrderMessage,
  hasConfiguredWhatsappNumber,
  normalizeWhatsappNumber,
  resolveCatalogShippingOptions,
  resolveShippingOptionChecklistItems,
  resolveShippingOptionNotes,
  validateCheckoutSubmission,
} from '../utils/cartHelpers.ts';
import { MULTI_ITEM_CONTENT_KEYS } from '../utils/treeHelpers.ts';
import {
  resolveStandaloneToolButtonStyle,
  type ResolvedExtraCardActionSpec,
} from '../utils/cardActionResolver.ts';
import { OrderButtonIcon } from './OrderButtonIcon';
import { StandaloneToolActionBar } from './UnifiedCardActionBar';

function formatIdrNumber(value: number): string {
  return Math.max(0, Math.round(Number.isFinite(value) ? value : 0)).toLocaleString('id-ID');
}

export const DEFAULT_CONSULT_QUESTIONS: ConsultQuestionItem[] = [
  { id: 'cq_1', text: 'Tanya harga & daftar paket', tag: 'Harga' },
  { id: 'cq_2', text: 'Cek ketersediaan / jadwal', tag: 'Jadwal' },
  { id: 'cq_3', text: 'Konsultasi kebutuhan saya', tag: 'Konsultasi' },
  { id: 'cq_4', text: 'Cara pemesanan & pengiriman', tag: 'Pesan' },
];

export const DEFAULT_CONSULT_FORM_FIELDS: ConsultFormField[] = [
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

export interface ResolvedFloatingConsultConfig {
  block: BuilderBlock | null;
  label: string;
  subtitle: string;
  actionLabel: string;
  bgColor: string;
  textColor: string;
  position: FloatingCartPosition;
  offsetY: number;
  questionCount: number;
  fromGlobal: boolean;
}

export interface CombinedCartItemView {
  key: string;
  title: string;
  variant?: string;
  price: number;
  qty: number;
  image?: string;
}

export function resolveProjectFloatingConsultConfig(
  blocks: BuilderBlock[],
  navItems?: BottomNavbarItem[],
  pages?: BuilderSubPage[],
  globalConsult?: GlobalConsultCenterConfig
): ResolvedFloatingConsultConfig | null {
  if (globalConsult && (!globalConsult.enabled || !globalConsult.floatingEnabled)) {
    return null;
  }

  let found: BuilderBlock | null = null;
  const walk = (list: BuilderBlock[]) => {
    for (const blk of list) {
      if (found) return;
      if (blk.type === 'consult_button' && blk.content.consultFloatingEnabled !== false) {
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
  walk(blocks);
  if (!found && navItems?.length) {
    for (const item of navItems) {
      if (item.children?.length) walk(item.children);
      if (found) break;
    }
  }
  if (!found && pages?.length) {
    for (const pg of pages) {
      if (pg.blocks?.length) walk(pg.blocks);
      if (found) break;
    }
  }

  if (found) {
    const blk = found as BuilderBlock;
    const c = blk.content;
    const questions =
      (globalConsult?.questions && globalConsult.questions.length > 0
        ? globalConsult.questions
        : c.consultQuestions) ?? DEFAULT_CONSULT_QUESTIONS;
    const qCount = questions.filter((q) => q.text.trim()).length;
    const label =
      globalConsult?.floatingTitle?.trim() ||
      c.consultFloatingLabel?.trim() ||
      c.consultButtonLabel?.trim() ||
      'Tanya Admin';
    const subtitle =
      globalConsult?.floatingSubtitle !== undefined && globalConsult.floatingSubtitle.trim() !== ''
        ? globalConsult.floatingSubtitle
        : c.consultFloatingSubtitle?.trim() ||
          (qCount > 0 ? `${qCount} topik siap tanya` : 'Butuh bantuan cepat?');
    return {
      block: blk,
      label,
      subtitle,
      actionLabel:
        globalConsult?.floatingActionLabel?.trim() ||
        c.consultFloatingActionLabel?.trim() ||
        'Lihat Konsultasi',
      bgColor:
        globalConsult?.floatingBg || c.consultFloatingBg || c.consultAccentColor || '#059669',
      textColor:
        globalConsult?.floatingTextColor || c.consultFloatingTextColor || '#FFFFFF',
      position:
        globalConsult?.floatingPosition || c.consultFloatingPosition || 'bottom-floating',
      offsetY: globalConsult?.floatingOffsetY ?? c.consultFloatingOffsetY ?? 16,
      questionCount: qCount,
      fromGlobal: false,
    };
  }

  if (globalConsult && globalConsult.enabled && globalConsult.floatingEnabled && globalConsult.floatingAlwaysShow) {
    const qCount = (globalConsult.questions ?? DEFAULT_CONSULT_QUESTIONS).filter((q) =>
      q.text.trim()
    ).length;
    return {
      block: null,
      label: globalConsult.floatingTitle?.trim() || 'Tanya Admin',
      subtitle:
        globalConsult.floatingSubtitle?.trim() ||
        (qCount > 0 ? `${qCount} topik siap tanya` : 'Butuh bantuan cepat?'),
      actionLabel: globalConsult.floatingActionLabel?.trim() || 'Lihat Konsultasi',
      bgColor: globalConsult.floatingBg || globalConsult.accentColor || '#059669',
      textColor: globalConsult.floatingTextColor || '#FFFFFF',
      position: globalConsult.floatingPosition || 'bottom-floating',
      offsetY: globalConsult.floatingOffsetY ?? 16,
      questionCount: qCount,
      fromGlobal: true,
    };
  }

  return null;
}

export function ConsultButtonCard({
  block,
  accentFallback = '#059669',
  cartCheckout,
  theme,
  onOpenConsult,
  onExtraButtonClick,
  getExtraButtonQty,
  onExtraButtonIncQty,
  onExtraButtonDecQty,
}: {
  block: BuilderBlock;
  accentFallback?: string;
  cartCheckout?: GlobalCartCheckoutConfig;
  theme?: PageTheme;
  onOpenConsult: (block: BuilderBlock) => void;
  onExtraButtonClick?: (btn: ResolvedExtraCardActionSpec) => void;
  getExtraButtonQty?: (btn: ResolvedExtraCardActionSpec) => number;
  onExtraButtonIncQty?: (btn: ResolvedExtraCardActionSpec) => void;
  onExtraButtonDecQty?: (btn: ResolvedExtraCardActionSpec) => void;
}) {
  const c = block.content;
  const synced = resolveStandaloneToolButtonStyle({
    blockId: block.id,
    blockOrderButtonId: c.actionOrderButtonId,
    cartCheckout,
    theme,
    fallbackLabel: c.consultButtonLabel?.trim() || 'Tanya Admin',
    fallbackBg: c.consultAccentColor?.trim() || accentFallback,
    fallbackIcon: 'message-circle',
    preferBlockBgOverCenter: Boolean(c.consultAccentColor?.trim()),
    blockExtraButtons: c.cardActionButtons?.extraButtons,
    blockButtonsLayout: c.cardActionButtons?.buttonsLayout,
  });
  const hasExtras = synced.extraButtons.some((b) => b.enabled);
  const accent = synced.bgColor || accentFallback;
  const showInfo = c.consultShowInfo !== false;
  const title = c.consultTitle?.trim() || 'Konsultasi & Tanya Admin';
  const subtitle = c.consultSubtitle?.trim() || '';
  const btnLabel = synced.label || 'Tanya Admin';
  const questionCount = (c.consultQuestions ?? DEFAULT_CONSULT_QUESTIONS).filter((q) =>
    q.text.trim()
  ).length;
  const hasCustomSize = synced.paddingX !== undefined || synced.paddingY !== undefined;
  const btnStyle: React.CSSProperties = {
    backgroundColor: synced.bgColor,
    color: synced.textColor,
    ...(synced.iconOnly
      ? hasCustomSize
        ? {
            paddingLeft: synced.paddingX ?? 10,
            paddingRight: synced.paddingX ?? 10,
            paddingTop: synced.paddingY ?? 10,
            paddingBottom: synced.paddingY ?? 10,
          }
        : { width: 34, height: 34, padding: 0 }
      : {
          paddingLeft: synced.paddingX ?? 14,
          paddingRight: synced.paddingX ?? 14,
          paddingTop: synced.paddingY ?? 8,
          paddingBottom: synced.paddingY ?? 8,
        }),
  };
  const standaloneJustify =
    synced.buttonPosition === 'top-left' ||
    synced.buttonPosition === 'middle-left' ||
    synced.buttonPosition === 'bottom-left'
      ? 'justify-start'
      : synced.buttonPosition === 'top-right' ||
        synced.buttonPosition === 'middle-right' ||
        synced.buttonPosition === 'bottom-right'
      ? 'justify-end'
      : 'justify-center';

  return (
    <div className={hasExtras && showInfo ? 'space-y-2.5 text-left' : 'flex items-center justify-between gap-2.5 text-left'}>
      {showInfo && (
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          {c.consultImage ? (
            <img
              src={c.consultImage}
              alt={title}
              referrerPolicy="no-referrer"
              className="w-10 h-10 rounded-full object-cover shrink-0 border border-slate-200/80"
            />
          ) : (
            <div
              style={{ backgroundColor: `${accent}18`, color: accent }}
              className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
            >
              <MessageCircle className="w-5 h-5" />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="text-xs font-bold leading-snug truncate">{title}</div>
            {subtitle && (
              <div className="text-[10.5px] opacity-75 leading-snug line-clamp-2">{subtitle}</div>
            )}
            {questionCount > 0 && (
              <div style={{ color: accent }} className="text-[10px] font-semibold mt-0.5">
                {questionCount} pilihan pertanyaan siap kirim
              </div>
            )}
          </div>
        </div>
      )}

      {synced.hasAnyVisibleButton && hasExtras ? (
        <div className="w-full">
          <StandaloneToolActionBar
            synced={synced}
            onPrimaryClick={() => onOpenConsult(block)}
            onExtraButtonClick={onExtraButtonClick}
            getExtraButtonQty={getExtraButtonQty}
            onExtraButtonIncQty={onExtraButtonIncQty}
            onExtraButtonDecQty={onExtraButtonDecQty}
          />
        </div>
      ) : synced.enabled ? (
        <div
          className={`shrink-0 flex items-center ${!showInfo ? `w-full ${standaloneJustify}` : ''}`}
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenConsult(block);
            }}
            aria-label={btnLabel}
            style={btnStyle}
            className={`inline-flex items-center justify-center gap-1.5 rounded-full text-xs font-bold shadow-xs cursor-pointer hover:opacity-95 transition-opacity ${
              !showInfo && !synced.iconOnly && synced.paddingX === undefined ? 'w-full' : ''
            }`}
          >
            {synced.icon !== 'none' && (
              <OrderButtonIcon
                icon={synced.icon}
                className="w-3.5 h-3.5 shrink-0"
                style={{ color: synced.iconColor }}
              />
            )}
            {!synced.iconOnly && <span>{btnLabel}</span>}
          </button>
        </div>
      ) : null}
    </div>
  );
}

/**
 * Keranjang melayang "Tanya Admin" gaya Gambar 2 (pil penuh yang dapat diedit warna & teksnya).
 */
export function ConsultFloatingCapsule({
  label,
  subtitle,
  actionLabel = 'Lihat Konsultasi',
  bgColor = '#059669',
  textColor = '#FFFFFF',
  position = 'bottom-floating',
  offsetY = 16,
  questionCount = 0,
  extraBottomOffset = 0,
  positioning = 'sticky',
  onClick,
}: {
  label: string;
  subtitle?: string;
  actionLabel?: string;
  bgColor?: string;
  textColor?: string;
  position?: FloatingCartPosition;
  offsetY?: number;
  questionCount?: number;
  extraBottomOffset?: number;
  positioning?: 'sticky' | 'absolute' | 'fixed';
  onClick: () => void;
}) {
  const isTop =
    position === 'top-floating' || position === 'top-left' || position === 'top-right';
  const isDocked = position === 'bottom-docked';
  const isLeft = position === 'bottom-left' || position === 'top-left';
  const isRight = position === 'bottom-right' || position === 'top-right';
  const safeOffset = Math.max(0, Math.min(120, offsetY));
  const safeExtraBottom = Math.max(0, Math.round(extraBottomOffset));
  const resolvedBottom = isDocked ? safeExtraBottom : safeExtraBottom + safeOffset;

  const isOverlay = positioning === 'absolute' || positioning === 'fixed';
  const wrapperStyle: React.CSSProperties = {
    position: positioning,
    ...(isOverlay ? { left: 0, right: 0 } : {}),
    zIndex: isOverlay ? 35 : 30,
    ...(isTop ? { top: `${safeOffset}px` } : { bottom: `${resolvedBottom}px` }),
    display: 'flex',
    justifyContent: isLeft ? 'flex-start' : isRight ? 'flex-end' : 'center',
    paddingLeft: isDocked ? 0 : '14px',
    paddingRight: isDocked ? 0 : '14px',
    pointerEvents: 'none',
  };

  const buttonStyle: React.CSSProperties = {
    backgroundColor: bgColor,
    color: textColor,
    borderRadius: isDocked ? '0px' : '9999px',
    width: isLeft || isRight ? 'auto' : '100%',
    maxWidth: isDocked ? '100%' : isLeft || isRight ? '300px' : '400px',
    pointerEvents: 'auto',
    boxShadow: '0 10px 26px rgba(15, 23, 42, 0.22)',
  };

  const resolvedSubtitle =
    subtitle?.trim() || (questionCount > 0 ? `${questionCount} topik siap tanya` : 'Konsultasi cepat');

  return (
    <div style={wrapperStyle}>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onClick();
        }}
        style={buttonStyle}
        className="px-4 py-2.5 flex items-center justify-between gap-3 border-0 cursor-pointer transition-transform hover:scale-[1.01] active:scale-[0.99]"
      >
        <div className="flex items-center gap-2.5 min-w-0 text-left">
          <span className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center shrink-0">
            <MessageCircle className="w-4 h-4" style={{ color: textColor }} />
          </span>
          <div className="min-w-0">
            <div className="text-[11px] font-semibold opacity-90 leading-tight truncate">
              {resolvedSubtitle}
            </div>
            <div className="text-sm font-extrabold leading-tight truncate">
              {label || 'Tanya Admin'}
            </div>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 text-xs font-extrabold shrink-0 whitespace-nowrap">
          <span>{actionLabel || 'Lihat Konsultasi'}</span>
          <Check className="w-3.5 h-3.5" />
        </span>
      </button>
    </div>
  );
}

/**
 * Keranjang melayang Kombinasi (Atas = Belanja, Bawah = Konsultasi) gaya Gambar 2 bertumpuk.
 */
export function CombinedFloatingCapsule({
  cartCount,
  cartTotal,
  config,
  extraBottomOffset = 0,
  positioning = 'sticky',
  onOpenCombined,
}: {
  cartCount: number;
  cartTotal: number;
  config: GlobalCombinedCenterConfig;
  extraBottomOffset?: number;
  positioning?: 'sticky' | 'absolute' | 'fixed';
  onOpenCombined: (focusSection?: 'belanja' | 'konsultasi') => void;
}) {
  const position = config.position || 'bottom-floating';
  const isTop =
    position === 'top-floating' || position === 'top-left' || position === 'top-right';
  const isDocked = position === 'bottom-docked';
  const isLeft = position === 'bottom-left' || position === 'top-left';
  const isRight = position === 'bottom-right' || position === 'top-right';
  const safeOffset = Math.max(0, Math.min(120, config.offsetY ?? 16));
  const safeExtraBottom = Math.max(0, Math.round(extraBottomOffset));
  const resolvedBottom = isDocked ? safeExtraBottom : safeExtraBottom + safeOffset;

  const isOverlay = positioning === 'absolute' || positioning === 'fixed';
  const wrapperStyle: React.CSSProperties = {
    position: positioning,
    ...(isOverlay ? { left: 0, right: 0 } : {}),
    zIndex: isOverlay ? 35 : 30,
    ...(isTop ? { top: `${safeOffset}px` } : { bottom: `${resolvedBottom}px` }),
    display: 'flex',
    justifyContent: isLeft ? 'flex-start' : isRight ? 'flex-end' : 'center',
    paddingLeft: isDocked ? 0 : '14px',
    paddingRight: isDocked ? 0 : '14px',
    pointerEvents: 'none',
  };

  const containerStyle: React.CSSProperties = {
    borderRadius: isDocked ? '0px' : '22px',
    width: isLeft || isRight ? 'auto' : '100%',
    maxWidth: isDocked ? '100%' : isLeft || isRight ? '310px' : '400px',
    pointerEvents: 'auto',
    boxShadow: '0 12px 28px rgba(15, 23, 42, 0.24)',
    overflow: 'hidden',
  };

  const shopSubtitle =
    cartCount > 0 ? `${cartCount} item` : config.shopEmptySubtitle || 'Keranjang Belanja';
  const shopTitle =
    cartCount > 0
      ? cartTotal > 0
        ? `Rp ${formatIdrNumber(cartTotal)}`
        : 'Siap pesan'
      : config.shopEmptyTitle || 'Belum ada pesanan';

  return (
    <div style={wrapperStyle}>
      <div style={containerStyle} className="flex flex-col">
        {/* ATAS: BELANJA */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpenCombined('belanja');
          }}
          style={{
            backgroundColor: config.shopBg || '#EF4444',
            color: config.shopTextColor || '#FFFFFF',
          }}
          className="w-full px-4 py-2.5 flex items-center justify-between gap-3 border-0 cursor-pointer transition-opacity hover:opacity-95"
        >
          <div className="flex items-center gap-2.5 min-w-0 text-left">
            <span className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center shrink-0">
              <ShoppingBag className="w-4 h-4" style={{ color: config.shopTextColor || '#FFFFFF' }} />
            </span>
            <div className="min-w-0">
              <div className="text-[11px] font-semibold opacity-90 leading-tight tabular-nums truncate">
                {shopSubtitle}
              </div>
              <div className="text-sm font-extrabold leading-tight tabular-nums truncate">
                {shopTitle}
              </div>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-extrabold shrink-0 whitespace-nowrap">
            <span>{config.shopActionLabel || 'Lihat Pesanan'}</span>
            <Check className="w-3.5 h-3.5" />
          </span>
        </button>

        {/* BAWAH: KONSULTASI */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpenCombined('konsultasi');
          }}
          style={{
            backgroundColor: config.consultBg || '#059669',
            color: config.consultTextColor || '#FFFFFF',
            borderTop: '1px solid rgba(255,255,255,0.2)',
          }}
          className="w-full px-4 py-2.5 flex items-center justify-between gap-3 border-0 cursor-pointer transition-opacity hover:opacity-95"
        >
          <div className="flex items-center gap-2.5 min-w-0 text-left">
            <span className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center shrink-0">
              <MessageCircle
                className="w-4 h-4"
                style={{ color: config.consultTextColor || '#FFFFFF' }}
              />
            </span>
            <div className="min-w-0">
              <div className="text-[11px] font-semibold opacity-90 leading-tight truncate">
                {config.consultSubtitle || 'Butuh bantuan?'}
              </div>
              <div className="text-sm font-extrabold leading-tight truncate">
                {config.consultTitle || 'Tanya Admin'}
              </div>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-extrabold shrink-0 whitespace-nowrap">
            <span>{config.consultActionLabel || 'Lihat Konsultasi'}</span>
            <Check className="w-3.5 h-3.5" />
          </span>
        </button>
      </div>
    </div>
  );
}

/**
 * Tampilan halaman penuh "Tanya Admin / Konsultasi" gaya Gambar 3 (bukan pop-up).
 */
export function ConsultFullPageView({
  block,
  globalConsult,
  fallbackWaNumber,
  businessName,
  onBack,
  onWaSent,
}: {
  block?: BuilderBlock | null;
  globalConsult?: GlobalConsultCenterConfig;
  fallbackWaNumber?: string;
  businessName?: string;
  onBack: () => void;
  onWaSent?: (label: string, href: string) => void;
}) {
  const c = block?.content;
  const accent = globalConsult?.accentColor || c?.consultAccentColor || '#059669';
  const pageTitle =
    globalConsult?.pageTitle?.trim() ||
    c?.consultModalTitle?.trim() ||
    c?.consultTitle?.trim() ||
    'Konsultasi & Tanya Admin';
  const pageSubtitle =
    globalConsult?.pageSubtitle?.trim() ||
    c?.consultModalSubtitle?.trim() ||
    'Pilih pertanyaan atau isi formulir di bawah lalu kirim ke WhatsApp.';
  const backLabel = globalConsult?.backButtonLabel?.trim() || 'Kembali';
  const questions = useMemo(
    () =>
      (
        (globalConsult?.questions && globalConsult.questions.length > 0
          ? globalConsult.questions
          : c?.consultQuestions) ?? DEFAULT_CONSULT_QUESTIONS
      ).filter((q) => q.text.trim()),
    [globalConsult?.questions, c?.consultQuestions]
  );
  const formFields = useMemo(
    () =>
      (
        (globalConsult?.formFields && globalConsult.formFields.length > 0
          ? globalConsult.formFields
          : c?.consultFormFields) ?? DEFAULT_CONSULT_FORM_FIELDS
      ).filter((f) => f.label.trim()),
    [globalConsult?.formFields, c?.consultFormFields]
  );
  const extraTitle =
    globalConsult?.extraInfoTitle?.trim() || c?.consultExtraInfoTitle?.trim() || '';
  const extraText = globalConsult?.extraInfoText?.trim() || c?.consultExtraInfoText?.trim() || '';
  const sendLabel =
    globalConsult?.sendButtonLabel?.trim() ||
    c?.consultSendButtonLabel?.trim() ||
    'Kirim ke WhatsApp';

  const [selectedQuestionIds, setSelectedQuestionIds] = useState<string[]>([]);
  const [fieldValues, setFieldValues] = useState<Record<string, string>>({});
  const [errorText, setErrorText] = useState<string | null>(null);

  const toggleQuestion = (id: string) => {
    setSelectedQuestionIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSubmitWa = (e: React.FormEvent) => {
    e.preventDefault();
    for (const f of formFields) {
      if (f.required && !(fieldValues[f.id] ?? '').trim()) {
        setErrorText(`Mohon isi "${f.label}" terlebih dahulu.`);
        return;
      }
    }
    setErrorText(null);

    const rawPhone =
      globalConsult?.whatsappNumber?.trim() ||
      c?.consultWaNumber?.trim() ||
      fallbackWaNumber?.trim() ||
      '6281234567890';
    const waPhone = normalizeWhatsappNumber(rawPhone);
    const intro =
      globalConsult?.whatsappIntro?.trim() ||
      c?.consultWaIntro?.trim() ||
      `Halo Admin${businessName ? ` ${businessName}` : ''}, saya ingin berkonsultasi:`;

    const lines: string[] = [intro];
    const pickedQuestions = questions.filter((q) => selectedQuestionIds.includes(q.id));
    if (pickedQuestions.length > 0) {
      lines.push('');
      lines.push('*Topik Pertanyaan:*');
      pickedQuestions.forEach((q, idx) => {
        lines.push(`${idx + 1}. ${q.text}`);
      });
    }

    const filledFields = formFields
      .map((f) => ({ label: f.label, val: (fieldValues[f.id] ?? '').trim() }))
      .filter((entry) => Boolean(entry.val));
    if (filledFields.length > 0) {
      lines.push('');
      lines.push('*Data Pengirim:*');
      filledFields.forEach((entry) => {
        lines.push(`• ${entry.label}: ${entry.val}`);
      });
    }

    const waHref = `https://wa.me/${waPhone}?text=${encodeURIComponent(lines.join('\n'))}`;
    onWaSent?.(`Konsultasi: ${pageTitle}`, waHref);
    const a = document.createElement('a');
    a.href = waHref;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.click();
  };

  return (
    <div className="space-y-3 text-left">
      {/* Tombol Kembali (Gaya Gambar 3) */}
      <div>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-emerald-200/80 text-xs font-bold text-[#0F172A] shadow-2xs hover:bg-slate-50 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{backLabel}</span>
        </button>
      </div>

      {/* Kartu Halaman Penuh Konsultasi */}
      <form
        onSubmit={handleSubmitWa}
        className="bg-white text-[#0F172A] rounded-2xl border border-emerald-200/70 shadow-xs overflow-hidden"
      >
        {/* Header Kartu */}
        <div className="px-4 pt-4 pb-3 border-b border-slate-100 flex items-center gap-3">
          <div
            style={{ backgroundColor: `${accent}18`, color: accent }}
            className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0"
          >
            <MessageCircle className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-extrabold text-[#0F172A] leading-tight">{pageTitle}</h3>
            {pageSubtitle && (
              <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">{pageSubtitle}</p>
            )}
          </div>
        </div>

        <div className="p-4 space-y-4">
          {/* 1. Daftar Pertanyaan */}
          {questions.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-[#17243D]">
                  Pilih Pertanyaan ({selectedQuestionIds.length} dipilih)
                </span>
                {selectedQuestionIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedQuestionIds([])}
                    className="text-[10px] font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
                  >
                    Reset
                  </button>
                )}
              </div>
              <div className="space-y-1.5">
                {questions.map((q) => {
                  const active = selectedQuestionIds.includes(q.id);
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => toggleQuestion(q.id)}
                      style={
                        active
                          ? { borderColor: accent, backgroundColor: `${accent}12` }
                          : undefined
                      }
                      className={`w-full px-3 py-2.5 rounded-xl border text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                        active
                          ? 'text-[#0F172A]'
                          : 'border-slate-200 bg-slate-50/70 hover:bg-slate-100/80 text-slate-700'
                      }`}
                    >
                      <span className="text-xs font-medium leading-snug">{q.text}</span>
                      <span
                        style={active ? { backgroundColor: accent, borderColor: accent } : undefined}
                        className={`w-4.5 h-4.5 rounded-full border flex items-center justify-center shrink-0 ${
                          active ? 'text-white' : 'border-slate-300 bg-white'
                        }`}
                      >
                        {active && <Check className="w-3 h-3" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 2. Formulir */}
          {formFields.length > 0 && (
            <div className="space-y-2.5">
              <div className="text-[11px] font-bold text-[#17243D]">Formulir Konsultasi</div>
              {formFields.map((field) => (
                <div key={field.id}>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    {field.label}
                    {field.required && <span className="text-red-500 ml-0.5">*</span>}
                  </label>
                  {field.type === 'textarea' ? (
                    <textarea
                      rows={3}
                      value={fieldValues[field.id] ?? ''}
                      onChange={(e) =>
                        setFieldValues((prev) => ({ ...prev, [field.id]: e.target.value }))
                      }
                      placeholder={field.placeholder || ''}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white focus:border-emerald-500 outline-none resize-y"
                    />
                  ) : (
                    <input
                      type={field.type === 'tel' ? 'tel' : 'text'}
                      value={fieldValues[field.id] ?? ''}
                      onChange={(e) =>
                        setFieldValues((prev) => ({ ...prev, [field.id]: e.target.value }))
                      }
                      placeholder={field.placeholder || ''}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white focus:border-emerald-500 outline-none"
                    />
                  )}
                </div>
              ))}
            </div>
          )}

          {/* 3. Info Tambahan */}
          {(extraTitle || extraText) && (
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-start gap-2">
              <Info className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
              <div className="min-w-0 text-left">
                {extraTitle && (
                  <div className="text-[11px] font-bold text-slate-800">{extraTitle}</div>
                )}
                {extraText && (
                  <div className="text-[11px] text-slate-600 leading-relaxed whitespace-pre-line mt-0.5">
                    {extraText}
                  </div>
                )}
              </div>
            </div>
          )}

          {errorText && (
            <div className="text-[11px] font-semibold text-red-600 bg-red-50 border border-red-200 rounded-lg px-2.5 py-1.5">
              {errorText}
            </div>
          )}

          {/* 4. Tombol Kirim WA */}
          <button
            type="submit"
            style={{ backgroundColor: accent }}
            className="w-full py-2.5 px-4 rounded-full text-white text-xs font-bold shadow-sm hover:opacity-95 transition-opacity inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5 shrink-0" />
            <span>{sendLabel}</span>
          </button>
        </div>
      </form>
    </div>
  );
}

/**
 * Tampilan halaman penuh Kombinasi (Atas = Belanja, Bawah = Konsultasi) gaya Gambar 3.
 */
export function CombinedFullPageView({
  cartItems,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  combinedConfig,
  consultConfig,
  cartCheckout,
  fallbackWaNumber,
  businessName,
  shopIntro,
  isLive = false,
  isItemPreview = false,
  onBack,
  onWaSent,
}: {
  cartItems: CombinedCartItemView[];
  onUpdateQty?: (key: string, delta: number) => void;
  onRemoveItem?: (key: string) => void;
  onClearCart?: () => void;
  combinedConfig: GlobalCombinedCenterConfig;
  consultConfig: GlobalConsultCenterConfig;
  cartCheckout?: GlobalCartCheckoutConfig;
  fallbackWaNumber?: string;
  businessName?: string;
  shopIntro?: string;
  isLive?: boolean;
  isItemPreview?: boolean;
  onBack: () => void;
  onWaSent?: (label: string, href: string, orderValue?: number) => void;
}) {
  const accent = combinedConfig.accentColor || cartCheckout?.checkoutAccentColor || consultConfig.accentColor || '#059669';
  const hasCart = cartItems.length > 0;
  const questions = useMemo(
    () => (consultConfig.questions ?? DEFAULT_CONSULT_QUESTIONS).filter((q) => q.text.trim()),
    [consultConfig.questions]
  );

  const askCustomerInfo = hasCart
    ? cartCheckout?.askCustomerInfo !== false
    : true;

  const activeFormFields = useMemo(() => {
    if (hasCart && cartCheckout?.customerFields && cartCheckout.customerFields.length > 0) {
      return cartCheckout.customerFields.filter((f) => f.label.trim());
    }
    return (consultConfig.formFields ?? DEFAULT_CONSULT_FORM_FIELDS).filter((f) => f.label.trim());
  }, [hasCart, cartCheckout?.customerFields, consultConfig.formFields]);

  const enabledShippingOptions = useMemo<CatalogShippingOptionConfig[]>(() => {
    if (!hasCart || !cartCheckout || cartCheckout.shippingEnabled === false) return [];
    const opts = resolveCatalogShippingOptions({
      catalogShippingOptions: cartCheckout.shippingOptions,
    });
    return opts.filter((o) => o.enabled !== false);
  }, [hasCart, cartCheckout]);

  const shouldShowShipping = hasCart && enabledShippingOptions.length > 0;

  const [selectedQuestionIds, setSelectedQuestionIds] = useState<string[]>([]);
  const [fieldValues, setFieldValues] = useState<Record<string, string>>({});
  const [selectedShipId, setSelectedShipId] = useState<ShippingMethodId | ''>('');
  const [arrivalTime, setArrivalTime] = useState('');
  const [guestCount, setGuestCount] = useState('');
  const [checklistCheckedMap, setChecklistCheckedMap] = useState<Record<number, boolean>>({});
  const [errorText, setErrorText] = useState<string | null>(null);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [orderSentNotice, setOrderSentNotice] = useState(false);

  const activeShipIdx = useMemo(() => {
    if (enabledShippingOptions.length === 0) return -1;
    const idx = enabledShippingOptions.findIndex((o) => o.id === selectedShipId);
    return idx >= 0 ? idx : 0;
  }, [enabledShippingOptions, selectedShipId]);

  const activeShipOpt = activeShipIdx >= 0 ? enabledShippingOptions[activeShipIdx] : null;

  const subtotal = useMemo(
    () => cartItems.reduce((acc, item) => acc + item.price * item.qty, 0),
    [cartItems]
  );

  const targetRawPhone = hasCart
    ? cartCheckout?.whatsappNumber?.trim() ||
      fallbackWaNumber?.trim() ||
      consultConfig.whatsappNumber?.trim() ||
      ''
    : consultConfig.whatsappNumber?.trim() ||
      fallbackWaNumber?.trim() ||
      cartCheckout?.whatsappNumber?.trim() ||
      '';

  const toggleQuestion = (id: string) => {
    setSelectedQuestionIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const buildCombinedMessage = (): string => {
    const pickedQuestions = questions.filter((q) => selectedQuestionIds.includes(q.id));
    if (hasCart) {
      const optChecklists = activeShipOpt ? resolveShippingOptionChecklistItems(activeShipOpt) : [];
      const checkedItems = optChecklists.filter((_, idx) => Boolean(checklistCheckedMap[idx]));
      const fmt = cartCheckout?.whatsappFormat;
      const closingText = (fmt?.closingText ?? '').trim();
      const baseOrderMsg = buildWhatsappOrderMessage({
        storeName: cartCheckout?.storeName?.trim() || businessName,
        intro:
          shopIntro?.trim() ||
          cartCheckout?.whatsappIntro?.trim() ||
          `Halo ${businessName || 'Admin'}, saya ingin memesan produk berikut:`,
        formatOptions: fmt
          ? {
              ...fmt,
              // If consultation questions will be appended below, place closingText at the very end
              closingText: pickedQuestions.length > 0 ? '' : fmt.closingText,
            }
          : undefined,
        items: cartItems.map((it) => ({
          title: it.title,
          variant: it.variant,
          priceText: it.price > 0 ? `Rp ${formatIdrNumber(it.price)}` : '',
          unitPrice: it.price,
          qty: it.qty,
          productType: 'physical' as const,
        })),
        customer:
          askCustomerInfo || shouldShowShipping
            ? {
                ...(askCustomerInfo
                  ? {
                      customFields: activeFormFields.map((f) => ({
                        label: f.label,
                        value: fieldValues[f.id] ?? '',
                      })),
                    }
                  : {}),
                ...(shouldShowShipping && activeShipOpt
                  ? {
                      shippingMethod: activeShipOpt.id,
                      shippingOptionNumber: activeShipIdx + 1,
                      shippingOptionLabel: activeShipOpt.label,
                      arrivalTimeLabel: activeShipOpt.askArrivalTime
                        ? activeShipOpt.arrivalTimeLabel || 'Waktu'
                        : undefined,
                      arrivalTime: activeShipOpt.askArrivalTime ? arrivalTime : undefined,
                      guestCountLabel: activeShipOpt.askGuestCount
                        ? activeShipOpt.guestCountLabel || 'Jumlah Orang'
                        : undefined,
                      guestCount: activeShipOpt.askGuestCount ? guestCount : undefined,
                      checklistConfirmed: activeShipOpt.checklistEnabled
                        ? checkedItems.length > 0
                        : undefined,
                      checklistText: activeShipOpt.checklistEnabled ? optChecklists[0] : undefined,
                      checklistCheckedItems: activeShipOpt.checklistEnabled
                        ? checkedItems
                        : undefined,
                      shippingNoteTitle: activeShipOpt.noteTitle || 'Catatan:',
                      shippingNote: activeShipOpt.noteText?.trim() || undefined,
                      shippingNotes: resolveShippingOptionNotes(activeShipOpt),
                    }
                  : {}),
              }
            : undefined,
      });
      if (pickedQuestions.length === 0) return baseOrderMsg;
      const qLines = [
        baseOrderMsg,
        '',
        '*Topik Pertanyaan / Konsultasi:*',
        ...pickedQuestions.map((q, idx) => `${idx + 1}. ${q.text}`),
      ];
      if (closingText) {
        const storeLabel = cartCheckout?.storeName?.trim() || businessName || 'Admin';
        qLines.push(
          '',
          closingText.replace(/\{\{\s*nama_usaha\s*\}\}|\{usaha\}/gi, storeLabel)
        );
      }
      return qLines.join('\n');
    }

    const lines: string[] = [
      consultConfig.whatsappIntro?.trim() ||
        `Halo Admin${businessName ? ` ${businessName}` : ''}, saya ingin berkonsultasi:`,
    ];
    if (pickedQuestions.length > 0) {
      lines.push('');
      lines.push('*Topik Pertanyaan / Konsultasi:*');
      pickedQuestions.forEach((q, idx) => {
        lines.push(`${idx + 1}. ${q.text}`);
      });
    }
    const filledFields = activeFormFields
      .map((f) => ({ label: f.label, val: (fieldValues[f.id] ?? '').trim() }))
      .filter((entry) => Boolean(entry.val));
    if (filledFields.length > 0) {
      lines.push('');
      lines.push('*Data Pengirim:*');
      filledFields.forEach((entry) => {
        lines.push(`• ${entry.label}: ${entry.val}`);
      });
    }
    return lines.join('\n');
  };

  const handleCopySummary = async () => {
    const msg = buildCombinedMessage();
    try {
      await navigator.clipboard.writeText(msg);
      setCopiedSummary(true);
      window.setTimeout(() => setCopiedSummary(false), 2200);
    } catch {
      setErrorText('Gagal menyalin pesan otomatis di browser ini.');
    }
  };

  const handleSubmitCombinedWa = (e: React.FormEvent) => {
    e.preventDefault();
    if (hasCart) {
      const err = validateCheckoutSubmission({
        askCustomerInfo,
        customerFields: activeFormFields.map((f) => ({
          id: f.id,
          label: f.label,
          placeholder: f.placeholder || '',
          type:
            f.type === 'tel' || f.type === 'email' || f.type === 'textarea' ? f.type : 'text',
          required: Boolean(f.required),
        })),
        customFieldValues: fieldValues,
        shouldShowChoices: shouldShowShipping,
        selectedShippingOption: activeShipOpt,
        arrivalTime,
        guestCount,
        checklistCheckedMap,
        targetPhone: targetRawPhone,
        isLive,
      });
      if (err) {
        setErrorText(err);
        return;
      }
    } else {
      if (!hasConfiguredWhatsappNumber(targetRawPhone)) {
        setErrorText(
          isLive
            ? 'Nomor WhatsApp admin belum tersedia.'
            : 'Nomor WhatsApp tujuan belum diatur. Atur di Pusat Atur Pesanan.'
        );
        return;
      }
      for (const f of activeFormFields) {
        if (f.required && !(fieldValues[f.id] ?? '').trim()) {
          setErrorText(`Mohon isi "${f.label}" terlebih dahulu.`);
          return;
        }
      }
    }
    setErrorText(null);

    const waPhone = normalizeWhatsappNumber(targetRawPhone);
    const msg = buildCombinedMessage();
    const waHref = `https://wa.me/${waPhone}?text=${encodeURIComponent(msg)}`;
    onWaSent?.(
      hasCart
        ? `Kombinasi Checkout (${cartItems.reduce((s, i) => s + i.qty, 0)} item)`
        : `Kombinasi: ${combinedConfig.pageTitle}`,
      waHref,
      hasCart ? subtotal : undefined
    );
    if (!isItemPreview) {
      const a = document.createElement('a');
      a.href = waHref;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      document.body.appendChild(a);
      a.click();
      a.remove();
    }
    if (hasCart) {
      setOrderSentNotice(true);
    }
  };

  return (
    <form onSubmit={handleSubmitCombinedWa} className="space-y-3 text-left">
      {/* Tombol Kembali (Gaya Gambar 3) */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-emerald-200/80 text-xs font-bold text-[#0F172A] shadow-2xs hover:bg-slate-50 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{combinedConfig.backButtonLabel || 'Kembali'}</span>
        </button>
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xs font-extrabold text-[#0F172A] truncate">
            {combinedConfig.pageTitle || 'Pesanan & Konsultasi'}
          </span>
          {hasCart && onClearCart && (
            <button
              type="button"
              onClick={() => {
                onClearCart();
                setOrderSentNotice(false);
              }}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer shrink-0"
            >
              <Trash2 className="w-3 h-3" />
              <span>Kosongkan</span>
            </button>
          )}
        </div>
      </div>

      {/* BAGIAN ATAS: BELANJA & KERANJANG */}
      <div className="bg-white text-[#0F172A] rounded-2xl border border-emerald-200/70 shadow-xs overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              style={{ backgroundColor: `${combinedConfig.shopBg}18`, color: combinedConfig.shopBg }}
              className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
            >
              <ShoppingBag className="w-4 h-4" />
            </span>
            <div className="text-xs font-extrabold text-[#0F172A]">
              {combinedConfig.shopSectionTitle || 'Ringkasan Belanja'}
            </div>
          </div>
          {hasCart && (
            <span className="text-[11px] font-bold text-slate-600 tabular-nums">
              {cartItems.reduce((s, i) => s + i.qty, 0)} item
            </span>
          )}
        </div>

        <div className="p-4">
          {!hasCart ? (
            <div className="py-4 text-center space-y-2.5">
              <div className="w-11 h-11 rounded-2xl bg-slate-100 text-slate-500 mx-auto flex items-center justify-center">
                <ShoppingBag className="w-5 h-5" />
              </div>
              <div className="text-xs font-extrabold text-[#0F172A]">Keranjang masih kosong</div>
              <p className="text-[11px] text-slate-500 max-w-[260px] mx-auto">
                Pilih produk dari katalog terlebih dahulu atau langsung kirim pertanyaan di bawah.
              </p>
              <button
                type="button"
                onClick={onBack}
                style={{ backgroundColor: accent }}
                className="inline-flex items-center justify-center px-4 py-2 rounded-full text-white text-xs font-bold shadow-xs hover:opacity-95 cursor-pointer"
              >
                Lihat Katalog Produk
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {cartItems.map((item) => (
                <div
                  key={item.key}
                  className="flex items-center justify-between gap-2.5 p-2.5 rounded-xl bg-slate-50 border border-slate-200/70"
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        className="w-10 h-10 rounded-lg object-cover shrink-0 border border-slate-200"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-lg bg-slate-200/70 text-slate-500 flex items-center justify-center shrink-0">
                        <ShoppingBag className="w-4 h-4" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-[#0F172A] truncate">{item.title}</div>
                      {item.variant && (
                        <div className="text-[10px] text-slate-500 truncate">{item.variant}</div>
                      )}
                      <div className="text-[11px] font-bold text-emerald-700 tabular-nums mt-0.5">
                        {item.price > 0
                          ? item.qty > 1
                            ? `${item.qty} × Rp ${formatIdrNumber(item.price)} = Rp ${formatIdrNumber(
                                item.price * item.qty
                              )}`
                            : `Rp ${formatIdrNumber(item.price * item.qty)}`
                          : 'Sesuai konfirmasi WA'}
                      </div>
                    </div>
                  </div>
                  {onUpdateQty && (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.key, -1)}
                        aria-label="Kurangi jumlah"
                        className="w-6 h-6 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-100 cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-5 text-center text-xs font-bold tabular-nums">
                        {item.qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.key, 1)}
                        aria-label="Tambah jumlah"
                        className="w-6 h-6 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-100 cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                      {onRemoveItem && (
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.key)}
                          aria-label="Hapus item"
                          className="w-6 h-6 rounded-full text-rose-500 hover:bg-rose-50 flex items-center justify-center cursor-pointer ml-0.5"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ))}
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs font-extrabold">
                <span className="text-slate-600">Total Estimasi</span>
                <span className="text-[#0F172A] tabular-nums">
                  {subtotal > 0 ? `Rp ${formatIdrNumber(subtotal)}` : 'Sesuai konfirmasi WA'}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* OPSI PENGIRIMAN / LAYANAN (Terhubung dengan Pengaturan Checkout Global) */}
      {shouldShowShipping && (
        <div className="bg-white text-[#0F172A] rounded-2xl border border-emerald-200/70 shadow-xs p-4 space-y-3">
          <div className="text-xs font-extrabold text-[#0F172A]">
            {cartCheckout?.shippingSectionTitle?.trim() || 'Opsi Pengiriman / Layanan'}
          </div>
          <div className="space-y-2">
            {enabledShippingOptions.map((opt, idx) => {
              const isSelected = activeShipOpt?.id === opt.id;
              const optChecklists = resolveShippingOptionChecklistItems(opt);
              const selectOpt = () => {
                if (activeShipOpt?.id !== opt.id) {
                  setChecklistCheckedMap({});
                }
                setSelectedShipId(opt.id as ShippingMethodId);
                setErrorText(null);
              };
              const hasExtra = Boolean(opt.askArrivalTime || opt.askGuestCount);
              return (
                <div
                  key={opt.id}
                  style={
                    isSelected
                      ? { borderColor: accent, backgroundColor: `${accent}10` }
                      : undefined
                  }
                  className={`rounded-xl border transition-colors overflow-hidden ${
                    isSelected ? '' : 'border-slate-200 bg-slate-50/50'
                  }`}
                >
                  <label onClick={selectOpt} className="flex items-start gap-2.5 p-2.5 cursor-pointer">
                    <input
                      type="radio"
                      name="combined_shipping_method"
                      checked={isSelected}
                      onChange={selectOpt}
                      className="mt-0.5 shrink-0 cursor-pointer"
                    />
                    <span className="text-xs font-semibold leading-snug text-[#0F172A]">
                      {idx + 1}. {opt.label}
                    </span>
                  </label>
                  {isSelected && (hasExtra || (opt.checklistEnabled && optChecklists.length > 0)) && (
                    <div className="px-3 pb-3 pt-0.5 space-y-2">
                      {hasExtra && (
                        <div
                          className={`grid gap-2 ${
                            opt.askArrivalTime && opt.askGuestCount ? 'grid-cols-2' : 'grid-cols-1'
                          }`}
                        >
                          {opt.askArrivalTime && (
                            <div>
                              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                                {opt.arrivalTimeLabel || 'Waktu'}
                                {opt.arrivalTimeRequired ? ' *' : ''}
                              </label>
                              <input
                                type="text"
                                value={arrivalTime}
                                placeholder={opt.arrivalTimePlaceholder || 'Contoh: 18:30 WIB'}
                                onChange={(e) => {
                                  setArrivalTime(e.target.value);
                                  setErrorText(null);
                                }}
                                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs outline-none focus:border-emerald-500"
                              />
                            </div>
                          )}
                          {opt.askGuestCount && (
                            <div>
                              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                                {opt.guestCountLabel || 'Jumlah Orang'}
                                {opt.guestCountRequired ? ' *' : ''}
                              </label>
                              <input
                                type="text"
                                value={guestCount}
                                placeholder={opt.guestCountPlaceholder || 'Contoh: 4 orang'}
                                onChange={(e) => {
                                  setGuestCount(e.target.value);
                                  setErrorText(null);
                                }}
                                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs outline-none focus:border-emerald-500"
                              />
                            </div>
                          )}
                        </div>
                      )}
                      {opt.checklistEnabled && optChecklists.length > 0 && (
                        <div className="space-y-1.5">
                          {opt.checklistRequired && (
                            <div className="text-[10.5px] font-semibold text-rose-600">
                              Checklist Wajib Dicentang *
                            </div>
                          )}
                          {optChecklists.map((chkText, cIdx) => {
                            const checked = Boolean(checklistCheckedMap[cIdx]);
                            return (
                              <label
                                key={`${opt.id}_comb_chk_${cIdx}`}
                                className={`flex items-start gap-2 p-2 rounded-lg border bg-white cursor-pointer ${
                                  checked ? 'border-emerald-500' : 'border-slate-200'
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={(e) => {
                                    setChecklistCheckedMap((prev) => ({
                                      ...prev,
                                      [cIdx]: e.target.checked,
                                    }));
                                    setErrorText(null);
                                  }}
                                  className="mt-0.5 shrink-0 accent-emerald-600 cursor-pointer"
                                />
                                <span className="text-[11px] font-medium leading-relaxed text-slate-700">
                                  {chkText}
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          {activeShipOpt &&
            (() => {
              const activeNotes = resolveShippingOptionNotes(activeShipOpt)
                .map((n) => ({
                  ...n,
                  items: n.items.map((it) => it.trim()).filter(Boolean),
                }))
                .filter((n) => n.items.length > 0);
              if (activeNotes.length === 0) return null;
              return (
                <div className="space-y-2">
                  {activeNotes.map((noteGrp) => (
                    <div
                      key={noteGrp.id}
                      className="rounded-xl bg-amber-50 border border-amber-300 p-3 text-amber-950 space-y-1"
                    >
                      <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
                        <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                        <span>{noteGrp.title?.trim() || 'Catatan:'}</span>
                      </div>
                      {noteGrp.items.length === 1 ? (
                        <p className="text-[11.5px] font-semibold leading-relaxed text-amber-950 whitespace-pre-line">
                          {noteGrp.items[0]}
                        </p>
                      ) : (
                        <ul className="space-y-0.5 text-[11.5px] font-semibold leading-relaxed text-amber-950 list-disc pl-4">
                          {noteGrp.items.map((it, iIdx) => (
                            <li key={iIdx}>{it}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}
                </div>
              );
            })()}
        </div>
      )}

      {/* BAGIAN BAWAH: KONSULTASI & DATA PEMESAN */}
      <div className="bg-white text-[#0F172A] rounded-2xl border border-emerald-200/70 shadow-xs overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 flex items-center gap-2">
          <span
            style={{
              backgroundColor: `${combinedConfig.consultBg}18`,
              color: combinedConfig.consultBg,
            }}
            className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
          >
            <MessageCircle className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <div className="text-xs font-extrabold text-[#0F172A]">
              {combinedConfig.consultSectionTitle || 'Konsultasi & Tanya Admin'}
            </div>
            {consultConfig.pageSubtitle && (
              <div className="text-[10.5px] text-slate-500 leading-snug">
                {consultConfig.pageSubtitle}
              </div>
            )}
          </div>
        </div>

        <div className="p-4 space-y-4">
          {questions.length > 0 && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-[#17243D]">
                  Pilih Pertanyaan ({selectedQuestionIds.length} dipilih)
                </span>
                {selectedQuestionIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedQuestionIds([])}
                    className="text-[10px] font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
                  >
                    Reset
                  </button>
                )}
              </div>
              {questions.map((q) => {
                const active = selectedQuestionIds.includes(q.id);
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => toggleQuestion(q.id)}
                    style={
                      active
                        ? {
                            borderColor: combinedConfig.consultBg,
                            backgroundColor: `${combinedConfig.consultBg}12`,
                          }
                        : undefined
                    }
                    className={`w-full px-3 py-2 rounded-xl border text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                      active
                        ? 'text-[#0F172A]'
                        : 'border-slate-200 bg-slate-50/70 hover:bg-slate-100/80 text-slate-700'
                    }`}
                  >
                    <span className="text-xs font-medium leading-snug">{q.text}</span>
                    <span
                      style={
                        active
                          ? {
                              backgroundColor: combinedConfig.consultBg,
                              borderColor: combinedConfig.consultBg,
                            }
                          : undefined
                      }
                      className={`w-4.5 h-4.5 rounded-full border flex items-center justify-center shrink-0 ${
                        active ? 'text-white' : 'border-slate-300 bg-white'
                      }`}
                    >
                      {active && <Check className="w-3 h-3" />}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {askCustomerInfo && activeFormFields.length > 0 && (
            <div className="space-y-2">
              <div className="text-[11px] font-bold text-[#17243D]">
                {hasCart ? 'Data Pemesan' : 'Data Pemesan / Konsultasi'}
              </div>
              {activeFormFields.map((field) => (
                <div key={field.id}>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    {field.label}
                    {field.required && <span className="text-red-500 ml-0.5">*</span>}
                  </label>
                  {field.type === 'textarea' ? (
                    <textarea
                      rows={2}
                      value={fieldValues[field.id] ?? ''}
                      onChange={(e) => {
                        setFieldValues((prev) => ({ ...prev, [field.id]: e.target.value }));
                        setErrorText(null);
                      }}
                      placeholder={field.placeholder || ''}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white focus:border-emerald-500 outline-none resize-y"
                    />
                  ) : (
                    <input
                      type={
                        field.type === 'tel'
                          ? 'tel'
                          : field.type === 'email'
                          ? 'email'
                          : 'text'
                      }
                      value={fieldValues[field.id] ?? ''}
                      onChange={(e) => {
                        setFieldValues((prev) => ({ ...prev, [field.id]: e.target.value }));
                        setErrorText(null);
                      }}
                      placeholder={field.placeholder || ''}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white focus:border-emerald-500 outline-none"
                    />
                  )}
                </div>
              ))}
            </div>
          )}

          {(consultConfig.extraInfoTitle?.trim() || consultConfig.extraInfoText?.trim()) && (
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-start gap-2">
              <Info className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
              <div className="min-w-0 text-left">
                {consultConfig.extraInfoTitle?.trim() && (
                  <div className="text-[11px] font-bold text-slate-800">
                    {consultConfig.extraInfoTitle}
                  </div>
                )}
                {consultConfig.extraInfoText?.trim() && (
                  <div className="text-[11px] text-slate-600 leading-relaxed whitespace-pre-line mt-0.5">
                    {consultConfig.extraInfoText}
                  </div>
                )}
              </div>
            </div>
          )}

          {errorText && (
            <div className="text-[11px] font-semibold text-red-600 bg-red-50 border border-red-200 rounded-lg px-2.5 py-1.5">
              {errorText}
            </div>
          )}

          {orderSentNotice && hasCart && (
            <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-[11px] text-emerald-900 flex items-center justify-between gap-2">
              <span className="font-semibold">Pesan pesanan siap dikirim via WhatsApp.</span>
              {onClearCart && (
                <button
                  type="button"
                  onClick={() => {
                    onClearCart();
                    setOrderSentNotice(false);
                  }}
                  className="px-2 py-1 rounded-lg bg-white border border-emerald-300 text-emerald-800 font-bold hover:bg-emerald-100 cursor-pointer shrink-0"
                >
                  Kosongkan Keranjang
                </button>
              )}
            </div>
          )}

          <div className="space-y-2">
            <button
              type="submit"
              style={{ backgroundColor: accent }}
              className="w-full py-2.5 px-4 rounded-full text-white text-xs font-bold shadow-sm hover:opacity-95 transition-opacity inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5 shrink-0" />
              <span>
                {hasCart
                  ? cartCheckout?.checkoutButtonLabel?.trim() ||
                    combinedConfig.combinedSendLabel ||
                    'Kirim Pesanan via WhatsApp'
                  : combinedConfig.combinedSendLabel || 'Kirim Pesanan & Konsultasi via WhatsApp'}
              </span>
            </button>
            {hasCart && (
              <button
                type="button"
                onClick={() => void handleCopySummary()}
                className="w-full py-2 px-4 rounded-full border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                {copiedSummary ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="text-emerald-700">Ringkasan Pesanan Tersalin</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Salin Ringkasan Pesanan</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </form>
  );
}

/**
 * Alias kompatibilitas untuk panggilan lama — merender tampilan halaman penuh non-popup.
 */
export function ConsultModal({
  block,
  globalConsult,
  fallbackWaNumber,
  businessName,
  onClose,
  onWaSent,
}: {
  block: BuilderBlock | null;
  globalConsult?: GlobalConsultCenterConfig;
  fallbackWaNumber?: string;
  businessName?: string;
  onClose: () => void;
  onWaSent?: (label: string, href: string) => void;
}) {
  return (
    <ConsultFullPageView
      block={block}
      globalConsult={globalConsult}
      fallbackWaNumber={fallbackWaNumber}
      businessName={businessName}
      onBack={onClose}
      onWaSent={onWaSent}
    />
  );
}
