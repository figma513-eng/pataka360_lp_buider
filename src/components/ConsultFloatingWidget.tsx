import React, { useMemo, useState } from 'react';
import { Check, Info, MessageCircle, Send, X } from 'lucide-react';
import type {
  BottomNavbarItem,
  BuilderBlock,
  BuilderSubPage,
  ConsultFormField,
  ConsultQuestionItem,
  FloatingCartPosition,
} from '../types/builder.ts';
import { normalizeWhatsappNumber } from '../utils/cartHelpers.ts';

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
  block: BuilderBlock;
  label: string;
  bgColor: string;
  position: FloatingCartPosition;
  questionCount: number;
}

export function resolveProjectFloatingConsultConfig(
  blocks: BuilderBlock[],
  navItems?: BottomNavbarItem[],
  pages?: BuilderSubPage[]
): ResolvedFloatingConsultConfig | null {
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
  if (!found) return null;
  const blk = found as BuilderBlock;
  const c = blk.content;
  const questions = c.consultQuestions ?? DEFAULT_CONSULT_QUESTIONS;
  return {
    block: blk,
    label: c.consultFloatingLabel?.trim() || c.consultButtonLabel?.trim() || 'Tanya Admin',
    bgColor: c.consultFloatingBg || c.consultAccentColor || '#059669',
    position: c.consultFloatingPosition ?? 'bottom-floating',
    questionCount: questions.filter((q) => q.text.trim()).length,
  };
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

export function ConsultFloatingCapsule({
  label,
  bgColor = '#059669',
  position = 'bottom-floating',
  questionCount = 0,
  extraBottomOffset = 0,
  positioning = 'sticky',
  onClick,
}: {
  label: string;
  bgColor?: string;
  position?: FloatingCartPosition;
  questionCount?: number;
  extraBottomOffset?: number;
  positioning?: 'sticky' | 'absolute';
  onClick: () => void;
}) {
  const isTop = position === 'top-floating' || position === 'top-left' || position === 'top-right';
  const alignClass =
    position === 'bottom-left' || position === 'top-left'
      ? 'justify-start'
      : position === 'bottom-right' || position === 'top-right'
      ? 'justify-end'
      : 'justify-center';

  const posStyle: React.CSSProperties =
    positioning === 'absolute'
      ? isTop
        ? { position: 'absolute', top: '12px', left: 0, right: 0 }
        : { position: 'absolute', bottom: `${14 + extraBottomOffset}px`, left: 0, right: 0 }
      : isTop
      ? { position: 'sticky', top: '10px' }
      : { position: 'sticky', bottom: `${14 + extraBottomOffset}px` };

  return (
    <div
      style={posStyle}
      className={`z-30 px-3.5 pointer-events-none flex ${alignClass}`}
    >
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onClick();
        }}
        style={{ backgroundColor: bgColor }}
        className="pointer-events-auto inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-white text-xs font-bold shadow-lg hover:opacity-95 active:scale-[0.98] transition-all cursor-pointer"
      >
        <MessageCircle className="w-4 h-4 shrink-0" />
        <span className="truncate max-w-[190px]">{label}</span>
        {questionCount > 0 && (
          <span className="px-1.5 py-0.5 rounded-full bg-white/20 text-[10px] font-extrabold tabular-nums">
            {questionCount}
          </span>
        )}
      </button>
    </div>
  );
}

export function ConsultModal({
  block,
  fallbackWaNumber,
  businessName,
  onClose,
  onWaSent,
}: {
  block: BuilderBlock;
  fallbackWaNumber?: string;
  businessName?: string;
  onClose: () => void;
  onWaSent?: (label: string, href: string) => void;
}) {
  const c = block.content;
  const accent = c.consultAccentColor || '#059669';
  const modalTitle = c.consultModalTitle?.trim() || c.consultTitle?.trim() || 'Konsultasi & Tanya Admin';
  const modalSubtitle =
    c.consultModalSubtitle?.trim() || 'Pilih pertanyaan atau isi formulir di bawah lalu kirim ke WhatsApp';
  const questions = useMemo(
    () => (c.consultQuestions ?? DEFAULT_CONSULT_QUESTIONS).filter((q) => q.text.trim()),
    [c.consultQuestions]
  );
  const formFields = useMemo(
    () => (c.consultFormFields ?? DEFAULT_CONSULT_FORM_FIELDS).filter((f) => f.label.trim()),
    [c.consultFormFields]
  );
  const extraTitle = c.consultExtraInfoTitle?.trim() || '';
  const extraText = c.consultExtraInfoText?.trim() || '';
  const sendLabel = c.consultSendButtonLabel?.trim() || 'Kirim ke WhatsApp';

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

    const rawPhone = c.consultWaNumber?.trim() || fallbackWaNumber?.trim() || '6281234567890';
    const waPhone = normalizeWhatsappNumber(rawPhone);
    const intro =
      c.consultWaIntro?.trim() ||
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
    onWaSent?.(`Konsultasi: ${modalTitle}`, waHref);
    const a = document.createElement('a');
    a.href = waHref;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.click();
  };

  return (
    <div
      onClick={onClose}
      className="absolute inset-0 z-50 bg-slate-950/50 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-2.5"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[420px] max-h-[86%] bg-white text-[#0F172A] rounded-2xl shadow-2xl border border-slate-200/80 flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div
          style={{ backgroundColor: accent }}
          className="px-4 py-3 text-white flex items-start justify-between gap-2 shrink-0"
        >
          <div className="min-w-0">
            <div className="text-sm font-extrabold leading-tight flex items-center gap-1.5">
              <MessageCircle className="w-4 h-4 shrink-0" />
              <span className="truncate">{modalTitle}</span>
            </div>
            {modalSubtitle && (
              <p className="text-[11px] text-white/90 mt-0.5 leading-snug">{modalSubtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup konsultasi"
            className="p-1 rounded-full bg-white/15 hover:bg-white/25 text-white cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmitWa} className="flex-1 overflow-y-auto p-3.5 space-y-3.5">
          {/* 1. Daftar Pertanyaan */}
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
                      className={`w-full px-3 py-2 rounded-xl border text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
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
            <div className="space-y-2">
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

          {/* 3. Info Lainnya */}
          {(extraTitle || extraText) && (
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-start gap-2">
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
            className="w-full py-2.5 px-4 rounded-xl text-white text-xs font-bold shadow-sm hover:opacity-95 transition-opacity inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5 shrink-0" />
            <span>{sendLabel}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
