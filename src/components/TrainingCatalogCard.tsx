import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarClock,
  CheckSquare,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  ImageOff,
  Layers,
  MessageCircle,
  Sparkles,
  Tag,
} from 'lucide-react';
import {
  BlockContent,
  BlockStyle,
  GlobalCartCheckoutConfig,
  PageTheme,
  TextAlign,
} from '../types/builder';
import {
  buildTrainingWhatsappUrl,
  resolveTrainingFormFields,
} from '../utils/cartHelpers';
import { formatRichHtmlWithSpacing } from '../utils/richTextHelpers';
import { resolveStandaloneToolButtonStyle } from '../utils/cardActionResolver';
import { OrderButtonIcon } from './OrderButtonIcon';
import {
  resolveProductElementData,
  resolveProductElementsVisibility,
  resolveProductTypography,
} from '../utils/productElements';
import {
  ProductMetaSupplement,
  ProductPromoBadgeOverlay,
  ProductWishlistIconOverlay,
} from './ProductMetaSupplement';

interface TrainingCatalogCardProps {
  blockId?: string;
  content: BlockContent;
  blockStyle?: Partial<BlockStyle>;
  borderRadius: number;
  cardBg: string;
  borderColor: string;
  textColor: string;
  accentColor: string;
  align?: TextAlign;
  isEditor?: boolean;
  cartCheckout?: GlobalCartCheckoutConfig;
  theme?: PageTheme;
  onTrackWaClick?: (label: string, href: string, orderValue?: number) => void;
}

export function TrainingCatalogCard({
  blockId,
  content,
  blockStyle,
  borderRadius,
  cardBg,
  borderColor,
  textColor,
  accentColor,
  align = 'left',
  isEditor = false,
  cartCheckout,
  theme,
  onTrackWaClick,
}: TrainingCatalogCardProps) {
  const programs = content.trainingPrograms ?? [];
  const customBoxes = content.trainingCustomBoxes ?? [];
  const mediaList = content.trainingMedia ?? [];
  const checklistItems = (content.trainingChecklistItems ?? []).filter((x) => x.trim());
  const formFields = useMemo(() => resolveTrainingFormFields(content), [content]);
  const mediaRatio = content.trainingMediaRatio ?? '16/9';

  const [selectedProgramIdx, setSelectedProgramIdx] = useState(0);
  const [activeMediaIdx, setActiveMediaIdx] = useState(0);
  const [isExpanded, setIsExpanded] = useState(Boolean(content.trainingDefaultExpanded));
  const [checkedMap, setCheckedMap] = useState<Record<number, boolean>>({});
  const [formValues, setFormValues] = useState<Record<string, string>>({});
  const [brokenMedia, setBrokenMedia] = useState<Record<string, boolean>>({});
  const [validationError, setValidationError] = useState('');
  const [liked, setLiked] = useState(false);
  const [selectedVar, setSelectedVar] = useState('');
  const [preQty, setPreQty] = useState(1);
  const checklistRequired = Boolean(content.trainingChecklistRequired);

  useEffect(() => {
    setIsExpanded(Boolean(content.trainingDefaultExpanded));
  }, [content.trainingDefaultExpanded]);

  const safeProgramIdx =
    programs.length > 0 ? Math.min(selectedProgramIdx, programs.length - 1) : 0;
  const activeProgram = programs[safeProgramIdx] ?? null;

  const safeMediaIdx =
    mediaList.length > 0 ? Math.min(activeMediaIdx, mediaList.length - 1) : 0;
  const activeMedia = mediaList[safeMediaIdx] ?? null;

  const checkedList = checklistItems.filter((_, idx) => Boolean(checkedMap[idx]));
  const checklistStatus = checklistItems.map((itemText, idx) => ({
    label: itemText,
    checked: Boolean(checkedMap[idx]),
  }));
  const formEntries = formFields.map((f) => ({
    label: f.label,
    value: formValues[f.id] ?? '',
  }));

  const waUrl = buildTrainingWhatsappUrl({
    phone: content.trainingWaNumber,
    heading: content.trainingHeading,
    batch: content.trainingBatch,
    schedule: content.trainingSchedule,
    intro: content.trainingWaIntro,
    program: activeProgram,
    checklistStatus,
    formEntries,
  });

  const syncedBtn = blockId
    ? resolveStandaloneToolButtonStyle({
        blockId,
        itemId: activeProgram?.id,
        blockOrderButtonId: content.cardActionButtons?.orderButtonId,
        cartCheckout,
        theme,
        fallbackLabel: content.trainingWaButtonLabel?.trim() || 'Konsultasi via WhatsApp',
        fallbackBg: '#059669',
        fallbackTextColor: '#FFFFFF',
        fallbackIcon: 'message-circle',
      })
    : null;
  const waLabel = syncedBtn?.label || content.trainingWaButtonLabel?.trim() || 'Konsultasi via WhatsApp';
  const expandLabel = content.trainingExpandLabel?.trim() || 'Selengkapnya';
  const collapseLabel = content.trainingCollapseLabel?.trim() || 'Tutup Detail';

  const activeProgramDescHtml = useMemo(
    () => (activeProgram?.description ? formatRichHtmlWithSpacing(activeProgram.description, 4) : ''),
    [activeProgram?.description]
  );

  const peVis = resolveProductElementsVisibility(content, 'training_catalog', {
    hasItemData: {
      comparePrice: Boolean(activeProgram?.originalPrice?.trim()),
      promoBadge: Boolean(activeProgram?.discountLabel?.trim() || activeProgram?.badge?.trim()),
    },
  });
  const peData = resolveProductElementData(
    {
      title: activeProgram?.title || content.trainingHeading,
      category: content.trainingBatch,
      description: content.trainingSubheading || activeProgram?.subtitle,
      price: activeProgram?.price,
      comparePrice: activeProgram?.originalPrice,
      promoBadge: activeProgram?.discountLabel || activeProgram?.badge,
    },
    content,
    peVis
  );
  const peTypo = resolveProductTypography(blockStyle, content, theme);

  const hasSummaryPricing = Boolean(
    activeProgram &&
      ((peVis.price && activeProgram.price?.trim()) ||
        (peVis.comparePrice && (activeProgram.originalPrice?.trim() || peData.comparePrice)) ||
        (peVis.promoBadge && (activeProgram.discountLabel?.trim() || activeProgram.cashbackLabel?.trim())))
  );

  return (
    <div
      style={{
        color: textColor,
        textAlign: align,
        ...peTypo.container,
      }}
      className="w-full space-y-3"
    >
      {/* Header: Nama Pelatihan, Angkatan, Jadwal */}
      {((peVis.title && content.trainingHeading?.trim()) ||
        (peVis.category && content.trainingBatch?.trim()) ||
        content.trainingSchedule?.trim()) && (
        <div data-canvas-sublayer="training_header" className="space-y-1.5 rounded-lg">
          {peVis.title && content.trainingHeading?.trim() && (
            <div className="flex items-center gap-2">
              <span
                style={{ backgroundColor: `${accentColor}1A`, color: accentColor }}
                className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
              >
                <GraduationCap className="w-4 h-4" />
              </span>
              <h3 style={peTypo.title} className="text-[15px] font-bold leading-snug">
                {content.trainingHeading.trim()}
              </h3>
            </div>
          )}

          {(content.trainingBatch?.trim() || content.trainingSchedule?.trim()) && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] opacity-80">
              {content.trainingBatch?.trim() && (
                <span className="inline-flex items-center gap-1 font-medium">
                  <Layers className="w-3.5 h-3.5 shrink-0" style={{ color: accentColor }} />
                  <span>{content.trainingBatch.trim()}</span>
                </span>
              )}
              {content.trainingSchedule?.trim() && (
                <span className="inline-flex items-center gap-1">
                  <CalendarClock className="w-3.5 h-3.5 shrink-0" style={{ color: accentColor }} />
                  <span>{content.trainingSchedule.trim()}</span>
                </span>
              )}
            </div>
          )}
        </div>
      )}

      {/* Foto Pelatihan Carousel */}
      {peVis.media && mediaList.length > 0 && activeMedia && (
        <div
          data-canvas-sublayer={`tr_media_${activeMedia.id || safeMediaIdx}`}
          style={{
            borderColor,
            borderRadius: `${Math.max(10, borderRadius - 4)}px`,
            backgroundColor: cardBg,
          }}
          className="border overflow-hidden"
        >
          <div className="relative bg-slate-100 overflow-hidden" style={{ aspectRatio: mediaRatio }}>
            <ProductPromoBadgeOverlay
              vis={peVis}
              data={peData}
              typo={peTypo}
              accentColor={accentColor}
              position="top-left"
            />
            <ProductWishlistIconOverlay
              vis={peVis}
              isWishlisted={liked}
              onToggleWishlist={() => setLiked((v) => !v)}
              position={mediaList.length > 1 ? 'top-left' : 'top-right'}
              compact
            />
            {mediaList.length > 1 && (
              <span className="absolute top-2.5 right-2.5 z-10 px-2 py-0.5 rounded-full bg-slate-900/65 text-white text-[10px] font-semibold tabular-nums">
                {safeMediaIdx + 1} / {mediaList.length}
              </span>
            )}

            {!activeMedia.imageUrl || brokenMedia[activeMedia.id] ? (
              <div className="w-full h-full flex items-center justify-center text-slate-400">
                <ImageOff className="w-6 h-6" />
              </div>
            ) : (
              <img
                src={activeMedia.imageUrl}
                alt={activeMedia.caption || 'Foto pelatihan'}
                referrerPolicy="no-referrer"
                onError={() =>
                  setBrokenMedia((prev) => ({ ...prev, [activeMedia.id]: true }))
                }
                style={
                  typeof content.imageZoom === 'number' &&
                  Number.isFinite(content.imageZoom) &&
                  content.imageZoom !== 100
                    ? {
                        transform: `scale(${Math.max(50, Math.min(250, content.imageZoom)) / 100})`,
                        transformOrigin: 'center center',
                        transition: 'transform 160ms ease',
                      }
                    : undefined
                }
                className="w-full h-full object-cover block"
              />
            )}

            {mediaList.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Slide sebelumnya"
                  onClick={(e) => {
                    if (isEditor) e.stopPropagation();
                    setActiveMediaIdx((prev) =>
                      prev <= 0 ? mediaList.length - 1 : prev - 1
                    );
                  }}
                  className="absolute left-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white/90 text-slate-800 border border-slate-200 flex items-center justify-center shadow-sm cursor-pointer hover:bg-white"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  aria-label="Slide berikutnya"
                  onClick={(e) => {
                    if (isEditor) e.stopPropagation();
                    setActiveMediaIdx((prev) =>
                      prev >= mediaList.length - 1 ? 0 : prev + 1
                    );
                  }}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white/90 text-slate-800 border border-slate-200 flex items-center justify-center shadow-sm cursor-pointer hover:bg-white"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </>
            )}
          </div>

          {activeMedia.caption?.trim() && (
            <div className="p-2.5 border-t" style={{ borderColor }}>
              <p className="text-[11.5px] opacity-85 leading-snug">
                {activeMedia.caption.trim()}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Ringkasan Biaya Pelatihan (Potongan, Cashback, dll) */}
      {hasSummaryPricing && activeProgram && (
        <div
          data-canvas-sublayer={`tr_prog_${activeProgram.id || safeProgramIdx}`}
          style={{
            borderColor,
            backgroundColor: `${accentColor}0E`,
            borderRadius: `${Math.max(10, borderRadius - 4)}px`,
          }}
          className="border p-2.5 space-y-1.5"
        >
          <div className="text-[10.5px] font-semibold uppercase tracking-wide opacity-70">
            Biaya Pelatihan
          </div>
          <div className="flex flex-wrap items-baseline gap-2">
            {peVis.comparePrice && (activeProgram.originalPrice?.trim() || peData.comparePrice) && (
              <span
                style={peTypo.comparePrice}
                className="text-xs line-through opacity-55 tabular-nums"
              >
                {activeProgram.originalPrice?.trim() || peData.comparePrice}
              </span>
            )}
            {peVis.price && activeProgram.price?.trim() && (
              <span
                style={{ color: accentColor, ...peTypo.price }}
                className="text-base font-extrabold tabular-nums"
              >
                {activeProgram.price.trim()}
              </span>
            )}
          </div>
          {peVis.promoBadge &&
            (activeProgram.discountLabel?.trim() || activeProgram.cashbackLabel?.trim()) && (
              <div className="flex flex-wrap gap-1.5">
                {activeProgram.discountLabel?.trim() && (
                  <span
                    style={peTypo.promoBadge}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-500/12 text-rose-700 text-[11px] font-bold"
                  >
                    <Tag className="w-3 h-3" />
                    <span>{activeProgram.discountLabel.trim()}</span>
                  </span>
                )}
                {activeProgram.cashbackLabel?.trim() && (
                  <span
                    style={peTypo.promoBadge}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-700 text-[11px] font-bold"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>{activeProgram.cashbackLabel.trim()}</span>
                  </span>
                )}
              </div>
            )}
        </div>
      )}

      {/* Deskripsi Singkat Card Utama */}
      {peVis.description && content.trainingSubheading?.trim() && (
        <p
          style={peTypo.description}
          className="text-xs opacity-80 leading-relaxed whitespace-pre-line"
        >
          {content.trainingSubheading.trim()}
        </p>
      )}

      <ProductMetaSupplement
        vis={peVis}
        data={peData}
        typo={peTypo}
        accentColor={accentColor}
        align={align}
        compact
        skip={{
          category: Boolean(content.trainingBatch?.trim()),
          description: Boolean(content.trainingSubheading?.trim()),
          comparePrice: Boolean(hasSummaryPricing),
          promoBadge: Boolean(peVis.media && mediaList.length > 0),
          wishlist: Boolean(peVis.media && mediaList.length > 0),
        }}
        selectedVariant={selectedVar}
        onSelectVariant={setSelectedVar}
        quantity={preQty}
        onChangeQuantity={setPreQty}
        isWishlisted={liked}
        onToggleWishlist={() => setLiked((v) => !v)}
      />

      {/* Tombol Selengkapnya (Show / Hide Wadah Detail) */}
      <button
        type="button"
        onClick={(e) => {
          if (isEditor) e.stopPropagation();
          setIsExpanded((prev) => !prev);
        }}
        style={{
          borderColor: accentColor,
          color: isExpanded ? '#FFFFFF' : accentColor,
          backgroundColor: isExpanded ? accentColor : 'transparent',
          borderRadius: `${Math.max(10, borderRadius - 4)}px`,
        }}
        className="w-full py-2 px-3.5 border text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
      >
        <span>{isExpanded ? collapseLabel : expandLabel}</span>
        <ChevronDown
          className={`w-4 h-4 transition-transform duration-200 ${
            isExpanded ? 'rotate-180' : ''
          }`}
        />
      </button>

      {/* Wadah Show / Hide Detail Pelatihan */}
      {isExpanded && (
        <div
          style={{ borderColor }}
          className="pt-3 border-t space-y-3"
        >
          {/* Pilihan Program jika > 1 */}
          {programs.length > 1 && (
            <div className="flex flex-wrap gap-1.5">
              {programs.map((prog, idx) => {
                const active = idx === safeProgramIdx;
                return (
                  <button
                    key={prog.id}
                    type="button"
                    onClick={(e) => {
                      if (isEditor) e.stopPropagation();
                      setSelectedProgramIdx(idx);
                    }}
                    style={
                      active
                        ? {
                            backgroundColor: accentColor,
                            borderColor: accentColor,
                            color: '#FFFFFF',
                          }
                        : {
                            backgroundColor: 'transparent',
                            borderColor,
                            color: textColor,
                          }
                    }
                    className="px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer transition-colors"
                  >
                    {prog.title}
                  </button>
                );
              })}
            </div>
          )}

          {/* Card Promo, Program & Detail Harga */}
          {activeProgram && (
            <div
              data-canvas-sublayer={`tr_prog_${activeProgram.id || safeProgramIdx}`}
              style={{
                borderColor,
                borderRadius: `${Math.max(10, borderRadius - 4)}px`,
              }}
              className="border p-3 space-y-2.5"
            >
              <div className="space-y-1">
                {activeProgram.badge?.trim() && (
                  <span
                    style={{ backgroundColor: accentColor }}
                    className="inline-block px-2 py-0.5 rounded text-[10px] font-bold text-white"
                  >
                    {activeProgram.badge.trim()}
                  </span>
                )}
                <div className="text-sm font-bold leading-snug">{activeProgram.title}</div>
                {activeProgram.subtitle?.trim() && (
                  <div className="text-xs opacity-75 leading-snug">
                    {activeProgram.subtitle.trim()}
                  </div>
                )}
              </div>

              {activeProgramDescHtml && (
                <div
                  className="text-xs leading-relaxed opacity-90"
                  dangerouslySetInnerHTML={{ __html: activeProgramDescHtml }}
                />
              )}

              {(activeProgram.price?.trim() ||
                activeProgram.originalPrice?.trim() ||
                activeProgram.discountLabel?.trim() ||
                activeProgram.cashbackLabel?.trim()) && (
                <div
                  style={{ borderColor, backgroundColor: `${accentColor}0E` }}
                  className="rounded-xl border p-2.5 space-y-1.5"
                >
                  <div className="flex flex-wrap items-baseline gap-2">
                    {activeProgram.originalPrice?.trim() && (
                      <span className="text-xs line-through opacity-55 tabular-nums">
                        {activeProgram.originalPrice.trim()}
                      </span>
                    )}
                    {activeProgram.price?.trim() && (
                      <span
                        style={{ color: accentColor }}
                        className="text-base font-extrabold tabular-nums"
                      >
                        {activeProgram.price.trim()}
                      </span>
                    )}
                  </div>

                  {(activeProgram.discountLabel?.trim() || activeProgram.cashbackLabel?.trim()) && (
                    <div className="flex flex-wrap gap-1.5">
                      {activeProgram.discountLabel?.trim() && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-500/12 text-rose-700 text-[11px] font-bold">
                          <Tag className="w-3 h-3" />
                          <span>{activeProgram.discountLabel.trim()}</span>
                        </span>
                      )}
                      {activeProgram.cashbackLabel?.trim() && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-700 text-[11px] font-bold">
                          <Sparkles className="w-3 h-3" />
                          <span>{activeProgram.cashbackLabel.trim()}</span>
                        </span>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Box Deskripsi & Konten Tambahan */}
          {customBoxes.map((box, boxIdx) => {
            const formattedHtml = formatRichHtmlWithSpacing(
              box.contentHtml,
              box.paragraphGap ?? 6
            );
            if (!box.title?.trim() && !formattedHtml) return null;
            return (
              <div
                key={box.id}
                data-canvas-sublayer={`tr_box_${box.id || boxIdx}`}
                style={{
                  borderColor,
                  borderRadius: `${Math.max(10, borderRadius - 4)}px`,
                }}
                className={
                  box.showBorder !== false
                    ? 'border p-3 space-y-1.5'
                    : 'py-1 space-y-1.5'
                }
              >
                {box.title?.trim() && (
                  <div className="text-xs font-bold leading-snug">{box.title.trim()}</div>
                )}
                {formattedHtml && (
                  <div
                    style={{
                      fontWeight: box.defaultFontWeight === 'bold' ? 700 : 400,
                      fontStyle: box.defaultFontStyle === 'italic' ? 'italic' : 'normal',
                      color: box.textColor?.trim() || textColor,
                      lineHeight: box.lineHeight ?? 1.6,
                    }}
                    className="text-xs"
                    dangerouslySetInnerHTML={{ __html: formattedHtml }}
                  />
                )}
              </div>
            );
          })}

          {/* Checklist Syarat Berkas */}
          {checklistItems.length > 0 && (
            <div
              style={{
                borderColor,
                borderRadius: `${Math.max(10, borderRadius - 4)}px`,
              }}
              className="border p-3 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-bold">
                  <CheckSquare className="w-3.5 h-3.5" style={{ color: accentColor }} />
                  <span>
                    {content.trainingChecklistTitle?.trim() || 'Checklist Syarat Berkas'}
                    {checklistRequired ? ' *' : ''}
                  </span>
                </div>
                <span className="text-[10.5px] font-semibold opacity-70 tabular-nums">
                  {checkedList.length}/{checklistItems.length} siap
                </span>
              </div>
              <div className="space-y-1.5">
                {checklistItems.map((itemText, idx) => {
                  const checked = Boolean(checkedMap[idx]);
                  return (
                    <label
                      key={`chk_${idx}`}
                      onClick={(e) => {
                        if (isEditor) e.stopPropagation();
                      }}
                      style={{
                        borderColor: checked ? '#10B981' : borderColor,
                        backgroundColor: checked ? 'rgba(16, 185, 129, 0.08)' : 'transparent',
                      }}
                      className="flex items-start gap-2 p-2 rounded-lg border cursor-pointer transition-colors"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={isEditor}
                        onChange={(e) =>
                          setCheckedMap((prev) => ({ ...prev, [idx]: e.target.checked }))
                        }
                        className="mt-0.5 shrink-0 accent-emerald-600 cursor-pointer"
                      />
                      <span className="text-xs leading-snug">{itemText}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          {/* Formulir Dinamis (Nama, Alamat, + Tambah Kolom) */}
          <div
            data-canvas-sublayer="training_form"
            style={{
              borderColor,
              borderRadius: `${Math.max(10, borderRadius - 4)}px`,
            }}
            className="border p-3 space-y-2.5"
          >
            <div className="text-xs font-bold">
              {content.trainingFormTitle?.trim() || 'Formulir Pendaftaran / Konsultasi'}
            </div>
            <div className="space-y-2">
              {formFields.map((field) => (
                <div key={field.id} className="space-y-1">
                  <label className="block text-[11px] font-semibold opacity-80">
                    {field.label}
                    {field.required ? ' *' : ''}
                  </label>
                  {field.type === 'textarea' ? (
                    <textarea
                      rows={2}
                      readOnly={isEditor}
                      value={formValues[field.id] ?? ''}
                      placeholder={field.placeholder}
                      onChange={(e) =>
                        setFormValues((prev) => ({ ...prev, [field.id]: e.target.value }))
                      }
                      style={{ borderColor }}
                      className="w-full px-2.5 py-1.5 rounded-lg border bg-transparent text-xs outline-none resize-none"
                    />
                  ) : (
                    <input
                      type={field.type}
                      readOnly={isEditor}
                      value={formValues[field.id] ?? ''}
                      placeholder={field.placeholder}
                      onChange={(e) =>
                        setFormValues((prev) => ({ ...prev, [field.id]: e.target.value }))
                      }
                      style={{ borderColor }}
                      className="w-full px-2.5 py-1.5 rounded-lg border bg-transparent text-xs outline-none"
                    />
                  )}
                </div>
              ))}
            </div>

            {/* Pesan Validasi Wajib Isi */}
            {!isEditor && validationError && (
              <div className="p-2 rounded-lg bg-rose-50 border border-rose-200 text-[11px] font-semibold text-rose-700 leading-snug">
                {validationError}
              </div>
            )}

            {/* Tombol Konsultasi / Pesan Terkoneksi Pusat Atur Pesanan */}
            {peVis.cta && (!syncedBtn || syncedBtn.enabled) && (() => {
              const btnBg = syncedBtn?.bgColor || '#059669';
              const btnFg = syncedBtn?.textColor || '#FFFFFF';
              const btnIconColor = syncedBtn?.iconColor || btnFg;
              const btnIcon = syncedBtn?.icon ?? 'message-circle';
              const isIconOnly = Boolean(syncedBtn?.iconOnly);
              const btnJustify =
                syncedBtn?.buttonPosition?.endsWith('-left')
                  ? 'justify-start'
                  : syncedBtn?.buttonPosition?.endsWith('-right')
                  ? 'justify-end'
                  : 'justify-center';
              const btnInlineStyle: React.CSSProperties = {
                backgroundColor: btnBg,
                color: btnFg,
                ...(isIconOnly
                  ? {
                      width: syncedBtn?.paddingX !== undefined ? undefined : 38,
                      height: syncedBtn?.paddingY !== undefined ? undefined : 38,
                      paddingLeft: syncedBtn?.paddingX,
                      paddingRight: syncedBtn?.paddingX,
                      paddingTop: syncedBtn?.paddingY,
                      paddingBottom: syncedBtn?.paddingY,
                    }
                  : {
                      paddingLeft: syncedBtn?.paddingX ?? 16,
                      paddingRight: syncedBtn?.paddingX ?? 16,
                      paddingTop: syncedBtn?.paddingY ?? 10,
                      paddingBottom: syncedBtn?.paddingY ?? 10,
                    }),
              };
              const widthCls =
                isIconOnly || syncedBtn?.paddingX !== undefined
                  ? 'inline-flex rounded-full'
                  : 'w-full flex rounded-xl';
              const innerContent = (
                <>
                  {btnIcon !== 'none' && (
                    <OrderButtonIcon
                      icon={btnIcon}
                      className="w-4 h-4 shrink-0"
                      style={{ color: btnIconColor }}
                    />
                  )}
                  {!isIconOnly && <span>{waLabel}</span>}
                </>
              );
              return (
                <div className={`w-full flex ${btnJustify}`}>
                  {isEditor ? (
                    <div
                      style={btnInlineStyle}
                      className={`${widthCls} text-xs font-bold items-center justify-center gap-2 shadow-sm`}
                    >
                      {innerContent}
                    </div>
                  ) : (
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-wa-tracked="1"
                      aria-label={waLabel}
                      onClick={(e) => {
                        const missingField = formFields.find(
                          (f) => f.required && !(formValues[f.id] ?? '').trim()
                        );
                        if (missingField) {
                          e.preventDefault();
                          setValidationError(`Mohon lengkapi kolom wajib: ${missingField.label}`);
                          return;
                        }
                        if (
                          checklistRequired &&
                          checklistItems.length > 0 &&
                          checkedList.length < checklistItems.length
                        ) {
                          e.preventDefault();
                          setValidationError(
                            `Mohon centang seluruh checklist wajib (${content.trainingChecklistTitle?.trim() || 'Checklist Syarat Berkas'}).`
                          );
                          return;
                        }
                        setValidationError('');
                        const rawNum = activeProgram?.price
                          ? Number(String(activeProgram.price).replace(/[^\d]/g, ''))
                          : 0;
                        onTrackWaClick?.(waLabel, waUrl, rawNum > 0 ? rawNum : undefined);
                      }}
                      style={btnInlineStyle}
                      className={`${widthCls} text-xs font-bold items-center justify-center gap-2 shadow-sm hover:opacity-95 transition-opacity`}
                    >
                      {innerContent}
                    </a>
                  )}
                </div>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
}
