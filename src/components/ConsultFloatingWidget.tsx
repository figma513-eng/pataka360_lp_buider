import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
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
  ConsultFormField,
  ConsultQuestionItem,
  FloatingCartPosition,
  GlobalCombinedCenterConfig,
  GlobalConsultCenterConfig,
} from '../types/builder.ts';
import { normalizeWhatsappNumber } from '../utils/cartHelpers.ts';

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
      if (blk.content.cardFooterBlocks?.length) walk(blk.content.cardFooterBlocks);
      if (blk.content.actionSheetBlocks?.length) walk(blk.content.actionSheetBlocks);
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
  onOpenConsult,
}: {
  block: BuilderBlock;
  accentFallback?: string;
  onOpenConsult: (block: BuilderBlock) => void;
}) {
  const c = block.content;
  const accent = c.consultAccentColor || accentFallback;
  const showInfo = c.consultShowInfo !== false;
  const title = c.consultTitle?.trim() || 'Konsultasi & Tanya Admin';
  const subtitle = c.consultSubtitle?.trim() || '';
  const btnLabel = c.consultButtonLabel?.trim() || 'Tanya Admin';
  const questionCount = (c.consultQuestions ?? DEFAULT_CONSULT_QUESTIONS).filter((q) =>
    q.text.trim()
  ).length;

  return (
    <div className="flex items-center justify-between gap-2.5 text-left">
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

      <div className={`shrink-0 flex items-center ${!showInfo ? 'w-full justify-center' : ''}`}>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpenConsult(block);
          }}
          style={{ backgroundColor: accent }}
          className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-full text-white text-xs font-bold shadow-xs cursor-pointer hover:opacity-95 transition-opacity ${
            !showInfo ? 'w-full' : ''
          }`}
        >
          <MessageCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{btnLabel}</span>
        </button>
      </div>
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
  positioning?: 'sticky' | 'absolute';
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

  const wrapperStyle: React.CSSProperties = {
    position: positioning,
    ...(positioning === 'absolute' ? { left: 0, right: 0 } : {}),
    zIndex: positioning === 'absolute' ? 35 : 30,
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
  positioning?: 'sticky' | 'absolute';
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

  const wrapperStyle: React.CSSProperties = {
    position: positioning,
    ...(positioning === 'absolute' ? { left: 0, right: 0 } : {}),
    zIndex: positioning === 'absolute' ? 35 : 30,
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
  combinedConfig,
  consultConfig,
  fallbackWaNumber,
  businessName,
  shopIntro,
  onBack,
  onWaSent,
}: {
  cartItems: CombinedCartItemView[];
  onUpdateQty?: (key: string, delta: number) => void;
  onRemoveItem?: (key: string) => void;
  combinedConfig: GlobalCombinedCenterConfig;
  consultConfig: GlobalConsultCenterConfig;
  fallbackWaNumber?: string;
  businessName?: string;
  shopIntro?: string;
  onBack: () => void;
  onWaSent?: (label: string, href: string) => void;
}) {
  const accent = combinedConfig.accentColor || consultConfig.accentColor || '#059669';
  const questions = useMemo(
    () => (consultConfig.questions ?? DEFAULT_CONSULT_QUESTIONS).filter((q) => q.text.trim()),
    [consultConfig.questions]
  );
  const formFields = useMemo(
    () => (consultConfig.formFields ?? DEFAULT_CONSULT_FORM_FIELDS).filter((f) => f.label.trim()),
    [consultConfig.formFields]
  );

  const [selectedQuestionIds, setSelectedQuestionIds] = useState<string[]>([]);
  const [fieldValues, setFieldValues] = useState<Record<string, string>>({});
  const [errorText, setErrorText] = useState<string | null>(null);

  const subtotal = useMemo(
    () => cartItems.reduce((acc, item) => acc + item.price * item.qty, 0),
    [cartItems]
  );

  const toggleQuestion = (id: string) => {
    setSelectedQuestionIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSubmitCombinedWa = (e: React.FormEvent) => {
    e.preventDefault();
    for (const f of formFields) {
      if (f.required && !(fieldValues[f.id] ?? '').trim()) {
        setErrorText(`Mohon isi "${f.label}" terlebih dahulu.`);
        return;
      }
    }
    setErrorText(null);

    const rawPhone =
      consultConfig.whatsappNumber?.trim() || fallbackWaNumber?.trim() || '6281234567890';
    const waPhone = normalizeWhatsappNumber(rawPhone);

    const lines: string[] = [];
    if (cartItems.length > 0) {
      lines.push(shopIntro?.trim() || `Halo ${businessName || 'Admin'}, saya ingin memesan:`);
      lines.push('');
      lines.push('*Daftar Pesanan:*');
      cartItems.forEach((item, idx) => {
        const variantPart = item.variant ? ` (${item.variant})` : '';
        lines.push(
          `${idx + 1}. ${item.title}${variantPart} x${item.qty} — Rp ${formatIdrNumber(
            item.price * item.qty
          )}`
        );
      });
      if (subtotal > 0) {
        lines.push(`*Total Pesanan:* Rp ${formatIdrNumber(subtotal)}`);
      }
    } else {
      lines.push(
        consultConfig.whatsappIntro?.trim() ||
          `Halo Admin${businessName ? ` ${businessName}` : ''}, saya ingin berkonsultasi:`
      );
    }

    const pickedQuestions = questions.filter((q) => selectedQuestionIds.includes(q.id));
    if (pickedQuestions.length > 0) {
      lines.push('');
      lines.push('*Topik Pertanyaan / Konsultasi:*');
      pickedQuestions.forEach((q, idx) => {
        lines.push(`${idx + 1}. ${q.text}`);
      });
    }

    const filledFields = formFields
      .map((f) => ({ label: f.label, val: (fieldValues[f.id] ?? '').trim() }))
      .filter((entry) => Boolean(entry.val));
    if (filledFields.length > 0) {
      lines.push('');
      lines.push('*Data Pemesan / Pengirim:*');
      filledFields.forEach((entry) => {
        lines.push(`• ${entry.label}: ${entry.val}`);
      });
    }

    const waHref = `https://wa.me/${waPhone}?text=${encodeURIComponent(lines.join('\n'))}`;
    onWaSent?.(`Kombinasi: ${combinedConfig.pageTitle}`, waHref);
    const a = document.createElement('a');
    a.href = waHref;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.click();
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
        <span className="text-xs font-extrabold text-[#0F172A] truncate">
          {combinedConfig.pageTitle || 'Pesanan & Konsultasi'}
        </span>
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
          {cartItems.length > 0 && (
            <span className="text-[11px] font-bold text-slate-600 tabular-nums">
              {cartItems.reduce((s, i) => s + i.qty, 0)} item
            </span>
          )}
        </div>

        <div className="p-4">
          {cartItems.length === 0 ? (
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
                    {item.image && (
                      <img
                        src={item.image}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        className="w-10 h-10 rounded-lg object-cover shrink-0 border border-slate-200"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-[#0F172A] truncate">{item.title}</div>
                      {item.variant && (
                        <div className="text-[10px] text-slate-500 truncate">{item.variant}</div>
                      )}
                      <div className="text-[11px] font-bold text-emerald-700 tabular-nums mt-0.5">
                        Rp {formatIdrNumber(item.price * item.qty)}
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
                <span className="text-slate-600">Subtotal Belanja</span>
                <span className="text-[#0F172A] tabular-nums">Rp {formatIdrNumber(subtotal)}</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* BAGIAN BAWAH: KONSULTASI & TANYA ADMIN */}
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

          {formFields.length > 0 && (
            <div className="space-y-2">
              <div className="text-[11px] font-bold text-[#17243D]">Data Pemesan / Konsultasi</div>
              {formFields.map((field) => (
                <div key={field.id}>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    {field.label}
                    {field.required && <span className="text-red-500 ml-0.5">*</span>}
                  </label>
                  {field.type === 'textarea' ? (
                    <textarea
                      rows={2}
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

          <button
            type="submit"
            style={{ backgroundColor: accent }}
            className="w-full py-2.5 px-4 rounded-full text-white text-xs font-bold shadow-sm hover:opacity-95 transition-opacity inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5 shrink-0" />
            <span>{combinedConfig.combinedSendLabel || 'Kirim Pesanan & Konsultasi via WhatsApp'}</span>
          </button>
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
