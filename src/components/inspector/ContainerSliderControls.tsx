import { Layers, Sparkles, SquareStack } from 'lucide-react';
import type {
  AdvanceOptions,
  BuilderBlock,
  CardAnimAlignY,
  CardAnimHeightMode,
  CardAnimIntensity,
  CardAnimSpeed,
  CardAnimTriggerMode,
  CardStackDirection,
  CardStackSwipeMode,
  ContainerLayoutMode,
} from '../../types/builder';
import { useUiLabel } from '../../contexts/UiLabelsContext';
import { SlideIndicatorControls } from './SlideIndicatorControls';

interface ContainerSliderControlsProps {
  selectedBlock: BuilderBlock;
  onUpdateBlock: (id: string, updater: (block: BuilderBlock) => BuilderBlock) => void;
  advanceOptions?: AdvanceOptions;
  onUpdateAdvanceOptions?: (patch: Partial<AdvanceOptions>) => void;
}

export function ContainerSliderControls({
  selectedBlock,
  onUpdateBlock,
  advanceOptions,
  onUpdateAdvanceOptions,
}: ContainerSliderControlsProps) {
  const { label, isVisible } = useUiLabel();
  const mode: ContainerLayoutMode = selectedBlock.content.containerLayoutMode || 'normal';
  const isClassicSlider = mode === 'slider_horizontal' || mode === 'slider_vertical';
  const isCardStack3D = mode === 'card_stack_3d';
  const isWidget3DSlider = mode === 'widget_3d_slider';
  const isWidget3DSingle = mode === 'widget_3d_single';
  const isWidget3D = isWidget3DSlider || isWidget3DSingle;

  const patchContent = (patch: Partial<BuilderBlock['content']>) => {
    onUpdateBlock(selectedBlock.id, (blk) => ({
      ...blk,
      content: { ...blk.content, ...patch },
    }));
  };

  const showTitle = isVisible('konten.field.modeWadahIndukAnak');
  const showDesc = isVisible('konten.desc.modeWadahIndukAnak');

  const classicModeOptions = (
    [
      {
        id: 'normal' as const,
        key: 'konten.opt.wadahNormal',
        fallback: 'Normal',
      },
      {
        id: 'slider_horizontal' as const,
        key: 'konten.opt.wadahSliderHorizontal',
        fallback: 'Slider Horizontal',
      },
      {
        id: 'slider_vertical' as const,
        key: 'konten.opt.wadahSliderVertikal',
        fallback: 'Slider Vertikal',
      },
    ] as const
  ).filter((item) => isVisible(item.key));

  const widget3DModeOptions = [
    {
      id: 'card_stack_3d' as const,
      label: 'Tumpukan 3D',
      title: 'Tumpukan Card 3D Vertikal (Geser Atas/Bawah + Jarak Antar Kotak Rapat)',
    },
    {
      id: 'widget_3d_slider' as const,
      label: 'Slider 3D',
      title: 'Slider 3D Melayang (Geser Samping Fokus Tengah)',
    },
    {
      id: 'widget_3d_single' as const,
      label: 'Bingkai 3D',
      title: 'Bingkai 3D Melayang (Semua isi menyatu di 1 bingkai 3D)',
    },
  ];

  const c = selectedBlock.content;
  const trigger: CardAnimTriggerMode = c.cardAnimTrigger ?? 'auto_interactive';
  const intensity: CardAnimIntensity = c.cardAnimIntensity ?? 'medium';
  const speed: CardAnimSpeed = c.cardAnimSpeed ?? 'normal';
  const defaultCardWidth = isCardStack3D ? 94 : isWidget3DSingle ? 58 : 56;
  const cardWidthPct = Math.max(
    40,
    Math.min(100, Number(c.cardAnimCardWidthPct ?? defaultCardWidth) || defaultCardWidth)
  );
  const heightMode: CardAnimHeightMode =
    c.cardAnimHeightMode ?? (isCardStack3D ? 'auto' : 'manual');
  const heightPx = Math.max(
    200,
    Math.min(760, Number(c.cardAnimHeightPx ?? (isCardStack3D ? 380 : 340)) || 340)
  );
  const alignY: CardAnimAlignY = c.cardAnimAlignY ?? 'center';
  const stackPeekGap = Math.max(4, Math.min(64, Number(c.cardStackPeekGap ?? 16) || 16));
  const stackScaleStep = Math.max(3, Math.min(12, Number(c.cardStackScaleStep ?? 6) || 6));
  const stackVisibleCount = Math.max(2, Math.min(5, Number(c.cardStackVisibleCount ?? 4) || 4));
  const stackDirection: CardStackDirection = c.cardStackDirection === 'bottom' ? 'bottom' : 'top';
  const stackSwipeMode: CardStackSwipeMode =
    c.cardStackSwipeMode === 'down_only' || c.cardStackSwipeMode === 'up_only'
      ? c.cardStackSwipeMode
      : 'both';
  const stackExpandOverflow = c.cardStackExpandOverflow !== false;
  const stackExpandLabel = c.cardStackExpandLabel ?? 'Lihat Selengkapnya';
  const pageViewportLock = Boolean(advanceOptions?.pageViewportLock);

  return (
    <div className="p-2.5 rounded-xl border border-[#DCE5EF] bg-[#F8FBFE] space-y-2.5">
      {(showTitle || showDesc) && (
        <div>
          {showTitle && (
            <div data-guide-title="true" className="text-[11px] font-bold text-[#17243D]">
              {label('konten.field.modeWadahIndukAnak', 'Mode Wadah & Animasi Card')}
            </div>
          )}
          {showDesc && (
            <p data-guide-desc="true" className="text-[11px] text-[#51637D] mt-0.5">
              {label(
                'konten.desc.modeWadahIndukAnak',
                'Ubah wadah menjadi Slider atau Pembungkus Animasi 3D tanpa merusak komponen anak di dalamnya.'
              )}
            </p>
          )}
        </div>
      )}

      {classicModeOptions.length > 0 && (
        <div
          className={`grid gap-1 ${
            classicModeOptions.length === 1
              ? 'grid-cols-1'
              : classicModeOptions.length === 2
              ? 'grid-cols-2'
              : 'grid-cols-3'
          }`}
        >
          {classicModeOptions.map((item) => {
            const active = mode === item.id;
            const optLabel = label(item.key, item.fallback);
            return (
              <button
                key={item.id}
                type="button"
                title={optLabel}
                aria-label={optLabel}
                onClick={() => patchContent({ containerLayoutMode: item.id })}
                className={`px-1.5 py-1.5 rounded-lg border transition-colors cursor-pointer flex items-center justify-center ${
                  active
                    ? 'bg-[#17243D] text-white border-[#17243D]'
                    : 'bg-white text-[#51637D] border-[#DCE5EF] hover:text-[#17243D]'
                }`}
              >
                {item.id === 'normal' ? (
                  <svg className="w-4 h-4" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.7">
                    <rect x="3" y="3" width="12" height="5" rx="1.2" />
                    <rect x="3" y="10" width="12" height="5" rx="1.2" />
                  </svg>
                ) : item.id === 'slider_horizontal' ? (
                  <svg className="w-4 h-4" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.7">
                    <rect x="2" y="4" width="6" height="10" rx="1.2" />
                    <rect x="10" y="4" width="6" height="10" rx="1.2" strokeDasharray="2 1.5" />
                  </svg>
                ) : (
                  <svg className="w-4 h-4" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.7">
                    <rect x="4" y="2" width="10" height="6" rx="1.2" />
                    <rect x="4" y="10" width="10" height="6" rx="1.2" strokeDasharray="2 1.5" />
                  </svg>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* 3D Animated Wrapper Modes */}
      <div className="grid grid-cols-3 gap-1">
        {widget3DModeOptions.map((item) => {
          const active = mode === item.id;
          return (
            <button
              key={item.id}
              type="button"
              title={item.title}
              onClick={() => {
                if (item.id === 'card_stack_3d') {
                  patchContent({
                    containerLayoutMode: 'card_stack_3d',
                    cardStackPeekGap: c.cardStackPeekGap ?? 16,
                    cardStackScaleStep: c.cardStackScaleStep ?? 6,
                    cardStackVisibleCount: c.cardStackVisibleCount ?? 4,
                    cardStackDirection: c.cardStackDirection ?? 'top',
                    cardAnimCardWidthPct:
                      c.containerLayoutMode === 'card_stack_3d'
                        ? c.cardAnimCardWidthPct ?? 94
                        : 94,
                    cardAnimHeightMode:
                      c.containerLayoutMode === 'card_stack_3d'
                        ? c.cardAnimHeightMode ?? 'auto'
                        : 'auto',
                    cardAnimHeightPx: c.cardAnimHeightPx ?? 380,
                    cardAnimFloatingShadow: c.cardAnimFloatingShadow ?? true,
                    cardAnimInnerScroll: false,
                    sliderSpeedMs: c.sliderSpeedMs ?? 420,
                    sliderLoop: c.sliderLoop ?? true,
                    sliderShowArrows: c.sliderShowArrows ?? false,
                    sliderShowDots: c.sliderShowDots ?? true,
                  });
                } else {
                  patchContent({
                    containerLayoutMode: item.id,
                    cardAnimTrigger: c.cardAnimTrigger ?? 'auto_interactive',
                    cardAnimIntensity: c.cardAnimIntensity ?? 'medium',
                    cardAnimSpeed: c.cardAnimSpeed ?? 'normal',
                    cardAnimFloatingShadow: c.cardAnimFloatingShadow ?? true,
                    cardAnimSheen: c.cardAnimSheen ?? true,
                    cardAnimCardWidthPct:
                      c.containerLayoutMode === item.id
                        ? c.cardAnimCardWidthPct ?? (item.id === 'widget_3d_single' ? 58 : 56)
                        : item.id === 'widget_3d_single'
                        ? 58
                        : 56,
                    sliderGap: c.sliderGap ?? 54,
                    cardAnimHeightMode: c.cardAnimHeightMode ?? 'manual',
                    cardAnimHeightPx:
                      c.cardAnimHeightPx ?? (item.id === 'widget_3d_single' ? 310 : 340),
                  });
                }
              }}
              className={`px-1.5 py-1.5 rounded-lg border transition-colors cursor-pointer flex items-center justify-center gap-1 text-[10px] font-semibold ${
                active
                  ? 'bg-[#00C98A] text-white border-[#00C98A]'
                  : 'bg-white text-[#17243D] border-[#DCE5EF] hover:border-[#00C98A]'
              }`}
            >
              {item.id === 'card_stack_3d' ? (
                <SquareStack className="w-3 h-3 shrink-0" />
              ) : item.id === 'widget_3d_slider' ? (
                <Sparkles className="w-3 h-3 shrink-0" />
              ) : (
                <Layers className="w-3 h-3 shrink-0" />
              )}
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* 3D Vertical Depth Stack Controls (Tumpukan Card 3D Atas/Bawah) */}
      {isCardStack3D && (
        <div className="space-y-2.5 pt-2 border-t border-[#DCE5EF]">
          {/* Jarak Antar Kotak (Peek Gap) */}
          <div>
            <div className="flex items-center justify-between text-[10.5px] mb-1">
              <span className="font-semibold text-[#51637D]">Jarak Antar Kotak</span>
              <span className="font-bold text-[#17243D] tabular-nums">{stackPeekGap} px</span>
            </div>
            <input
              type="range"
              min={4}
              max={64}
              step={1}
              value={stackPeekGap}
              onChange={(e) =>
                patchContent({ cardStackPeekGap: Number(e.target.value) || 16 })
              }
              className="w-full"
            />
          </div>

          {/* Mode Tinggi Card Seragam: Ikuti Card 1 / Pas Layar / Manual */}
          <div className="space-y-1.5">
            <label className="text-[10.5px] font-semibold text-[#51637D] block">
              Tinggi Card Seragam
            </label>
            <div className="grid grid-cols-3 gap-1">
              {(
                [
                  { id: 'auto', label: 'Ikuti Card 1' },
                  { id: 'fit_screen', label: 'Pas Layar' },
                  { id: 'manual', label: 'Manual (px)' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => patchContent({ cardAnimHeightMode: opt.id })}
                  className={`py-1 px-1.5 rounded-md text-[9.5px] font-semibold border cursor-pointer transition-colors ${
                    heightMode === opt.id
                      ? 'bg-[#17243D] text-white border-[#17243D]'
                      : 'bg-white text-[#51637D] border-[#DCE5EF] hover:text-[#17243D]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            {heightMode === 'manual' ? (
              <div className="pt-0.5">
                <div className="flex items-center justify-between text-[10.5px] mb-1">
                  <span className="font-semibold text-[#51637D]">Tinggi Seragam</span>
                  <span className="font-bold text-[#17243D] tabular-nums">{heightPx} px</span>
                </div>
                <input
                  type="range"
                  min={200}
                  max={760}
                  step={10}
                  value={heightPx}
                  onChange={(e) =>
                    patchContent({ cardAnimHeightPx: Number(e.target.value) || 380 })
                  }
                  className="w-full"
                />
              </div>
            ) : heightMode === 'fit_screen' ? (
              <p className="text-[9.5px] text-[#51637D] leading-snug">
                Semua card dikunci seragam pas ruang layar (antara header &amp; footer).
              </p>
            ) : (
              <p className="text-[9.5px] text-[#51637D] leading-snug">
                {stackExpandOverflow
                  ? 'Card 2 dst disamakan tingginya dengan Card 1; isi yang lebih panjang otomatis memunculkan tombol pop-up.'
                  : 'Tinggi otomatis mengikuti isi card tertinggi agar tidak ada konten terpotong.'}
              </p>
            )}

            {/* Opsi 3: Tombol Lihat Selengkapnya (Pop-Up Scroll) untuk Card yang Isinya Panjang */}
            <div className="p-2 rounded-lg bg-white border border-[#DCE5EF] space-y-1.5">
              <label className="flex items-center justify-between gap-2 text-[10.5px] font-semibold text-[#17243D] cursor-pointer">
                <span>Pop-Up &ldquo;Lihat Selengkapnya&rdquo;</span>
                <input
                  type="checkbox"
                  checked={stackExpandOverflow}
                  onChange={(e) => patchContent({ cardStackExpandOverflow: e.target.checked })}
                  className="accent-[#00C98A]"
                />
              </label>
              <p className="text-[9.5px] text-[#51637D] leading-snug">
                Tinggi semua card tetap seragam; jika isi card 2 dst lebih panjang, muncul tombol pop-up yang bisa di-scroll.
              </p>
              {stackExpandOverflow && (
                <input
                  type="text"
                  value={stackExpandLabel}
                  onChange={(e) => patchContent({ cardStackExpandLabel: e.target.value })}
                  placeholder="Lihat Selengkapnya"
                  className="w-full px-2 py-1 text-[10.5px] bg-[#F8FBFE] border border-[#DCE5EF] rounded-md text-[#17243D]"
                />
              )}
            </div>

            {/* Shortcut Mode Layar Penuh (Tengah Vertikal & Kunci Scroll Halaman) */}
            {onUpdateAdvanceOptions && (
              <div className="p-2 rounded-lg bg-white border border-[#DCE5EF] space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10.5px] font-semibold text-[#17243D]">
                    Mode Layar Penuh (Tengah &amp; Kunci Scroll)
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={pageViewportLock}
                    onClick={() =>
                      onUpdateAdvanceOptions({ pageViewportLock: !pageViewportLock })
                    }
                    className={`relative inline-flex h-4.5 w-8 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                      pageViewportLock ? 'bg-[#00C98A]' : 'bg-[#CBD5E1]'
                    }`}
                  >
                    <span
                      className={`inline-block h-3 w-3 transform rounded-full bg-white shadow-xs transition-transform ${
                        pageViewportLock ? 'translate-x-4' : 'translate-x-0.5'
                      }`}
                    />
                  </button>
                </div>
                <p className="text-[9.5px] text-[#51637D] leading-snug">
                  Kunci web pas 1 layar tanpa scroll, menengahkan tumpukan card di antara header &amp; footer.
                </p>
              </div>
            )}
          </div>

          {/* Lebar Card */}
          <div>
            <div className="flex items-center justify-between text-[10.5px] mb-1">
              <span className="font-semibold text-[#51637D]">Lebar Card</span>
              <span className="font-bold text-[#17243D] tabular-nums">{cardWidthPct}%</span>
            </div>
            <input
              type="range"
              min={60}
              max={100}
              step={1}
              value={Math.max(60, cardWidthPct)}
              onChange={(e) =>
                patchContent({ cardAnimCardWidthPct: Number(e.target.value) || 94 })
              }
              className="w-full"
            />
          </div>

          {/* Posisi Tumpukan */}
          <div>
            <label className="text-[10.5px] font-semibold text-[#51637D] block mb-1">
              Posisi Tumpukan Belakang
            </label>
            <div className="grid grid-cols-2 gap-1">
              {(
                [
                  { id: 'top', label: 'Menyembul Atas' },
                  { id: 'bottom', label: 'Menyembul Bawah' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => patchContent({ cardStackDirection: opt.id })}
                  className={`py-1 px-2 rounded-md text-[10px] font-semibold border cursor-pointer transition-colors ${
                    stackDirection === opt.id
                      ? 'bg-[#17243D] text-white border-[#17243D]'
                      : 'bg-white text-[#51637D] border-[#DCE5EF] hover:text-[#17243D]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Arah Geser Card */}
          <div>
            <label className="text-[10.5px] font-semibold text-[#51637D] block mb-1">
              Arah Geser Card
            </label>
            <div className="grid grid-cols-3 gap-1">
              {(
                [
                  { id: 'both', label: 'Keduanya' },
                  { id: 'down_only', label: 'Atas → Bawah' },
                  { id: 'up_only', label: 'Bawah → Atas' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => patchContent({ cardStackSwipeMode: opt.id })}
                  className={`py-1 px-1.5 rounded-md text-[9.5px] font-semibold border cursor-pointer transition-colors ${
                    stackSwipeMode === opt.id
                      ? 'bg-[#17243D] text-white border-[#17243D]'
                      : 'bg-white text-[#51637D] border-[#DCE5EF] hover:text-[#17243D]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <p className="text-[9.5px] text-[#51637D] mt-1 leading-snug">
              {stackSwipeMode === 'down_only'
                ? 'Hanya geser dari atas ke bawah yang mengganti card (geser ke atas dibiarkan untuk scroll halaman).'
                : stackSwipeMode === 'up_only'
                  ? 'Hanya geser dari bawah ke atas yang mengganti card (geser ke bawah tidak memicu card).'
                  : 'Geser atas ke bawah maupun bawah ke atas keduanya aktif.'}
            </p>
          </div>

          {/* Jumlah Tumpukan & Skala Kedalaman */}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[10.5px] font-semibold text-[#51637D] block mb-0.5">
                Card di Belakang
              </label>
              <select
                value={stackVisibleCount}
                onChange={(e) =>
                  patchContent({ cardStackVisibleCount: Number(e.target.value) || 4 })
                }
                className="w-full px-2 py-1 text-[11px] bg-white border border-[#DCE5EF] rounded-md"
              >
                <option value={2}>2 Lapis</option>
                <option value={3}>3 Lapis</option>
                <option value={4}>4 Lapis</option>
                <option value={5}>5 Lapis</option>
              </select>
            </div>
            <div>
              <label className="text-[10.5px] font-semibold text-[#51637D] block mb-0.5">
                Skala Kedalaman (%)
              </label>
              <input
                type="number"
                min={3}
                max={12}
                value={stackScaleStep}
                onChange={(e) =>
                  patchContent({
                    cardStackScaleStep: Math.max(3, Math.min(12, Number(e.target.value) || 6)),
                  })
                }
                className="w-full px-2 py-1 text-[11px] bg-white border border-[#DCE5EF] rounded-md"
              />
            </div>
          </div>

          {/* Toggles */}
          <div className="grid grid-cols-2 gap-1.5 pt-1.5 border-t border-[#DCE5EF] text-[10.5px]">
            <label className="flex items-center gap-1.5 text-[#17243D] cursor-pointer">
              <input
                type="checkbox"
                checked={c.sliderLoop !== false}
                onChange={(e) => patchContent({ sliderLoop: e.target.checked })}
                className="accent-[#00C98A]"
              />
              <span>Ulang (Loop)</span>
            </label>
            <label className="flex items-center gap-1.5 text-[#17243D] cursor-pointer">
              <input
                type="checkbox"
                checked={c.cardAnimFloatingShadow !== false}
                onChange={(e) => patchContent({ cardAnimFloatingShadow: e.target.checked })}
                className="accent-[#00C98A]"
              />
              <span>Bayangan 3D</span>
            </label>
            <label className="flex items-center gap-1.5 text-[#17243D] cursor-pointer">
              <input
                type="checkbox"
                checked={c.sliderShowArrows !== false}
                onChange={(e) => patchContent({ sliderShowArrows: e.target.checked })}
                className="accent-[#00C98A]"
              />
              <span>Tombol Atas/Bawah</span>
            </label>
            <label className="flex items-center gap-1.5 text-[#17243D] cursor-pointer">
              <input
                type="checkbox"
                checked={c.sliderTouchSwipe !== false}
                onChange={(e) => patchContent({ sliderTouchSwipe: e.target.checked })}
                className="accent-[#00C98A]"
              />
              <span>Geser Sentuh</span>
            </label>
            <label className="flex items-center gap-1.5 text-[#17243D] cursor-pointer">
              <input
                type="checkbox"
                checked={c.sliderMouseDrag !== false}
                onChange={(e) => patchContent({ sliderMouseDrag: e.target.checked })}
                className="accent-[#00C98A]"
              />
              <span>Geser Mouse</span>
            </label>
            <label className="flex items-center gap-1.5 text-[#17243D] cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(c.sliderAutoplay)}
                onChange={(e) => patchContent({ sliderAutoplay: e.target.checked })}
                className="accent-[#00C98A]"
              />
              <span>Otomatis</span>
            </label>
          </div>

          <SlideIndicatorControls
            compact
            title="Indikator Slide"
            showDots={c.sliderShowDots !== false}
            onToggleShowDots={(v) => patchContent({ sliderShowDots: v })}
            dotsPosition={c.sliderDotsPosition ?? 'below'}
            onChangeDotsPosition={(pos) => patchContent({ sliderDotsPosition: pos })}
            config={c.slideIndicator}
            onChangeConfig={(slideIndicator) => patchContent({ slideIndicator })}
          />

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[10.5px] font-semibold text-[#51637D] block mb-0.5">
                Transisi (ms)
              </label>
              <input
                type="number"
                min={180}
                max={900}
                step={30}
                value={c.sliderSpeedMs ?? 420}
                onChange={(e) =>
                  patchContent({
                    sliderSpeedMs: Math.max(180, Math.min(900, Number(e.target.value) || 420)),
                  })
                }
                className="w-full px-2 py-1 text-[11px] bg-white border border-[#DCE5EF] rounded-md"
              />
            </div>
            {c.sliderAutoplay && (
              <div>
                <label className="text-[10.5px] font-semibold text-[#51637D] block mb-0.5">
                  Interval (ms)
                </label>
                <input
                  type="number"
                  min={1500}
                  max={15000}
                  step={500}
                  value={c.sliderAutoplayIntervalMs ?? 4200}
                  onChange={(e) =>
                    patchContent({
                      sliderAutoplayIntervalMs: Math.max(
                        1500,
                        Math.min(15000, Number(e.target.value) || 4200)
                      ),
                    })
                  }
                  className="w-full px-2 py-1 text-[11px] bg-white border border-[#DCE5EF] rounded-md"
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* 3D Animated Card Wrapper Settings */}
      {isWidget3D && (
        <div className="space-y-2.5 pt-2 border-t border-[#DCE5EF]">
          {/* Trigger Mode */}
          <div>
            <label className="text-[10.5px] font-semibold text-[#51637D] block mb-1">
              Pemicu Animasi 3D
            </label>
            <div className="grid grid-cols-3 gap-1">
              {(
                [
                  { id: 'auto_interactive', label: 'Auto + Sentuh' },
                  { id: 'auto_only', label: 'Otomatis' },
                  { id: 'interactive_only', label: 'Sentuh Saja' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => patchContent({ cardAnimTrigger: opt.id })}
                  className={`py-1 px-1.5 rounded-md text-[10px] font-semibold border cursor-pointer transition-colors ${
                    trigger === opt.id
                      ? 'bg-[#17243D] text-white border-[#17243D]'
                      : 'bg-white text-[#51637D] border-[#DCE5EF] hover:text-[#17243D]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Intensity + Speed */}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[10.5px] font-semibold text-[#51637D] block mb-0.5">
                Kemiringan 3D
              </label>
              <select
                value={intensity}
                onChange={(e) =>
                  patchContent({ cardAnimIntensity: e.target.value as CardAnimIntensity })
                }
                className="w-full px-2 py-1 text-[11px] bg-white border border-[#DCE5EF] rounded-md"
              >
                <option value="subtle">Halus</option>
                <option value="medium">Sedang (iOS)</option>
                <option value="strong">Kuat</option>
              </select>
            </div>
            <div>
              <label className="text-[10.5px] font-semibold text-[#51637D] block mb-0.5">
                Kecepatan Ayun
              </label>
              <select
                value={speed}
                onChange={(e) => patchContent({ cardAnimSpeed: e.target.value as CardAnimSpeed })}
                className="w-full px-2 py-1 text-[11px] bg-white border border-[#DCE5EF] rounded-md"
              >
                <option value="slow">Pelan</option>
                <option value="normal">Normal</option>
                <option value="fast">Cepat</option>
              </select>
            </div>
          </div>

          {/* Active Card Width % (controls side peek) */}
          <div>
            <div className="flex items-center justify-between text-[10.5px] mb-1">
              <span className="font-semibold text-[#51637D]">
                {isWidget3DSlider ? 'Lebar Card Tengah (Intipan)' : 'Lebar Card di Pembungkus'}
              </span>
              <span className="font-bold text-[#17243D] tabular-nums">{cardWidthPct}%</span>
            </div>
            <input
              type="range"
              min={40}
              max={96}
              step={1}
              value={cardWidthPct}
              onChange={(e) =>
                patchContent({ cardAnimCardWidthPct: Number(e.target.value) || defaultCardWidth })
              }
              className="w-full"
            />
          </div>

          {/* Wrapper Height Controls */}
          <div className="space-y-2 pt-2 border-t border-[#DCE5EF]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10.5px] font-semibold text-[#51637D]">
                Tinggi Pembungkus
              </span>
              <div className="inline-flex rounded-md border border-[#DCE5EF] bg-white p-0.5 gap-0.5">
                {(
                  [
                    { id: 'auto', label: 'Otomatis' },
                    { id: 'manual', label: 'Manual' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => patchContent({ cardAnimHeightMode: opt.id })}
                    className={`px-2 py-0.5 rounded text-[10px] font-semibold cursor-pointer ${
                      heightMode === opt.id
                        ? 'bg-[#17243D] text-white'
                        : 'text-[#51637D] hover:text-[#17243D]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {heightMode === 'manual' && (
              <div className="space-y-2 bg-white rounded-lg border border-[#DCE5EF] p-2">
                <div>
                  <div className="flex items-center justify-between text-[10.5px] mb-1">
                    <span className="font-semibold text-[#51637D]">Tinggi (px)</span>
                    <span className="font-bold text-[#17243D] tabular-nums">{heightPx} px</span>
                  </div>
                  <input
                    type="range"
                    min={200}
                    max={760}
                    step={10}
                    value={heightPx}
                    onChange={(e) =>
                      patchContent({ cardAnimHeightPx: Number(e.target.value) || 310 })
                    }
                    className="w-full"
                  />
                </div>

                <div>
                  <label className="text-[10.5px] font-semibold text-[#51637D] block mb-1">
                    Posisi Vertikal Card
                  </label>
                  <div className="grid grid-cols-3 gap-1">
                    {(
                      [
                        { id: 'top', label: 'Atas' },
                        { id: 'center', label: 'Tengah' },
                        { id: 'stretch', label: 'Penuh' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => patchContent({ cardAnimAlignY: opt.id })}
                        className={`py-1 rounded-md text-[10px] font-semibold border cursor-pointer ${
                          alignY === opt.id
                            ? 'bg-[#17243D] text-white border-[#17243D]'
                            : 'bg-[#F8FBFE] text-[#51637D] border-[#DCE5EF] hover:text-[#17243D]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="flex items-center gap-1.5 text-[10.5px] text-[#17243D] cursor-pointer pt-0.5">
                  <input
                    type="checkbox"
                    checked={c.cardAnimInnerScroll !== false}
                    onChange={(e) => patchContent({ cardAnimInnerScroll: e.target.checked })}
                    className="accent-[#00C98A]"
                  />
                  <span>Scroll vertikal otomatis jika isi lebih tinggi</span>
                </label>
              </div>
            )}
          </div>

          {/* Visual & Slider Toggles */}
          <div className="grid grid-cols-2 gap-1.5 pt-1.5 border-t border-[#DCE5EF] text-[10.5px]">
            <label className="flex items-center gap-1.5 text-[#17243D] cursor-pointer">
              <input
                type="checkbox"
                checked={c.cardAnimFloatingShadow !== false}
                onChange={(e) => patchContent({ cardAnimFloatingShadow: e.target.checked })}
                className="accent-[#00C98A]"
              />
              <span>Bayangan 3D</span>
            </label>
            <label className="flex items-center gap-1.5 text-[#17243D] cursor-pointer">
              <input
                type="checkbox"
                checked={c.cardAnimSheen !== false}
                onChange={(e) => patchContent({ cardAnimSheen: e.target.checked })}
                className="accent-[#00C98A]"
              />
              <span>Kilau Cahaya</span>
            </label>

            {isWidget3DSlider && (
              <>
                <label className="flex items-center gap-1.5 text-[#17243D] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={c.sliderShowDots !== false}
                    onChange={(e) => patchContent({ sliderShowDots: e.target.checked })}
                    className="accent-[#00C98A]"
                  />
                  <span>Titik Indikator</span>
                </label>
                <label className="flex items-center gap-1.5 text-[#17243D] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(c.sliderShowArrows)}
                    onChange={(e) => patchContent({ sliderShowArrows: e.target.checked })}
                    className="accent-[#00C98A]"
                  />
                  <span>Tombol Panah</span>
                </label>
                <label className="flex items-center gap-1.5 text-[#17243D] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(c.sliderLoop)}
                    onChange={(e) => patchContent({ sliderLoop: e.target.checked })}
                    className="accent-[#00C98A]"
                  />
                  <span>Ulang (Loop)</span>
                </label>
                <label className="flex items-center gap-1.5 text-[#17243D] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(c.sliderAutoplay)}
                    onChange={(e) => patchContent({ sliderAutoplay: e.target.checked })}
                    className="accent-[#00C98A]"
                  />
                  <span>Geser Otomatis</span>
                </label>
                <label className="flex items-center gap-1.5 text-[#17243D] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={c.sliderTouchSwipe !== false}
                    onChange={(e) => patchContent({ sliderTouchSwipe: e.target.checked })}
                    className="accent-[#00C98A]"
                  />
                  <span>Geser Sentuh</span>
                </label>
                <label className="flex items-center gap-1.5 text-[#17243D] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={c.sliderMouseDrag !== false}
                    onChange={(e) => patchContent({ sliderMouseDrag: e.target.checked })}
                    className="accent-[#00C98A]"
                  />
                  <span>Geser Mouse</span>
                </label>
              </>
            )}
          </div>

          {isWidget3DSlider && (
            <SlideIndicatorControls
              compact
              title="Indikator Slide"
              showDots={c.sliderShowDots !== false}
              onToggleShowDots={(v) => patchContent({ sliderShowDots: v })}
              dotsPosition={c.sliderDotsPosition ?? 'below'}
              onChangeDotsPosition={(pos) => patchContent({ sliderDotsPosition: pos })}
              config={c.slideIndicator}
              onChangeConfig={(slideIndicator) => patchContent({ slideIndicator })}
            />
          )}

          {isWidget3DSlider && (
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10.5px] font-semibold text-[#51637D] block mb-0.5">
                  Jarak Card (px)
                </label>
                <input
                  type="number"
                  min={4}
                  max={96}
                  value={c.sliderGap ?? 54}
                  onChange={(e) =>
                    patchContent({
                      sliderGap: Math.max(4, Math.min(96, Number(e.target.value) || 54)),
                    })
                  }
                  className="w-full px-2 py-1 text-[11px] bg-white border border-[#DCE5EF] rounded-md"
                />
              </div>
              <div>
                <label className="text-[10.5px] font-semibold text-[#51637D] block mb-0.5">
                  Transisi (ms)
                </label>
                <input
                  type="number"
                  min={150}
                  max={1200}
                  step={30}
                  value={c.sliderSpeedMs ?? 420}
                  onChange={(e) =>
                    patchContent({
                      sliderSpeedMs: Math.max(150, Math.min(1200, Number(e.target.value) || 420)),
                    })
                  }
                  className="w-full px-2 py-1 text-[11px] bg-white border border-[#DCE5EF] rounded-md"
                />
              </div>
            </div>
          )}

          {isWidget3DSlider && c.sliderAutoplay && (
            <div>
              <label className="text-[10.5px] font-semibold text-[#51637D] block mb-0.5">
                Interval Geser Otomatis (ms)
              </label>
              <input
                type="number"
                min={1500}
                max={15000}
                step={500}
                value={c.sliderAutoplayIntervalMs ?? 4000}
                onChange={(e) =>
                  patchContent({
                    sliderAutoplayIntervalMs: Math.max(
                      1500,
                      Math.min(15000, Number(e.target.value) || 4000)
                    ),
                  })
                }
                className="w-full px-2 py-1 text-[11px] bg-white border border-[#DCE5EF] rounded-md"
              />
            </div>
          )}
        </div>
      )}

      {/* Classic Horizontal / Vertical Slider Settings */}
      {isClassicSlider && (
        <div className="space-y-2 pt-1.5 border-t border-[#DCE5EF]">
          {(isVisible('konten.field.sliderJumlahItem') ||
            isVisible('konten.field.sliderJarakItem')) && (
            <div className="grid grid-cols-2 gap-2">
              {isVisible('konten.field.sliderJumlahItem') && (
                <div>
                  <label className="text-[11px] font-semibold text-[#51637D] block mb-0.5">
                    {label('konten.field.sliderJumlahItem', 'Tampil')}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={6}
                    step={0.5}
                    value={selectedBlock.content.sliderVisibleItems ?? 1}
                    onChange={(e) =>
                      patchContent({
                        sliderVisibleItems: Math.max(1, Math.min(6, Number(e.target.value) || 1)),
                      })
                    }
                    className="w-full px-2 py-1 text-[11px] bg-white border border-[#DCE5EF] rounded-md"
                  />
                </div>
              )}
              {isVisible('konten.field.sliderJarakItem') && (
                <div>
                  <label className="text-[11px] font-semibold text-[#51637D] block mb-0.5">
                    {label('konten.field.sliderJarakItem', 'Jarak (px)')}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={48}
                    value={selectedBlock.content.sliderGap ?? 12}
                    onChange={(e) =>
                      patchContent({
                        sliderGap: Math.max(0, Math.min(48, Number(e.target.value) || 0)),
                      })
                    }
                    className="w-full px-2 py-1 text-[11px] bg-white border border-[#DCE5EF] rounded-md"
                  />
                </div>
              )}
            </div>
          )}

          {(isVisible('konten.field.sliderKecepatan') ||
            isVisible('konten.field.sliderTransisi')) && (
            <div className="grid grid-cols-2 gap-2">
              {isVisible('konten.field.sliderKecepatan') && (
                <div>
                  <label className="text-[11px] font-semibold text-[#51637D] block mb-0.5">
                    {label('konten.field.sliderKecepatan', 'Kecepatan')}
                  </label>
                  <input
                    type="number"
                    min={100}
                    max={3000}
                    step={50}
                    value={selectedBlock.content.sliderSpeedMs ?? 350}
                    onChange={(e) =>
                      patchContent({
                        sliderSpeedMs: Math.max(100, Math.min(3000, Number(e.target.value) || 350)),
                      })
                    }
                    className="w-full px-2 py-1 text-[11px] bg-white border border-[#DCE5EF] rounded-md"
                  />
                </div>
              )}
              {isVisible('konten.field.sliderTransisi') && (
                <div>
                  <label className="text-[11px] font-semibold text-[#51637D] block mb-0.5">
                    {label('konten.field.sliderTransisi', 'Transisi')}
                  </label>
                  <select
                    value={selectedBlock.content.sliderTransition ?? 'smooth'}
                    onChange={(e) =>
                      patchContent({
                        sliderTransition: e.target.value as 'smooth' | 'fade' | 'instant',
                      })
                    }
                    className="w-full px-2 py-1 text-[11px] bg-white border border-[#DCE5EF] rounded-md"
                  >
                    <option value="smooth">Halus</option>
                    <option value="fade">Pudar</option>
                    <option value="instant">Instan</option>
                  </select>
                </div>
              )}
            </div>
          )}

          {isVisible('konten.field.sliderLuapan') && (
            <div>
              <label className="text-[11px] font-semibold text-[#51637D] block mb-0.5">
                {label('konten.field.sliderLuapan', 'Luapan')}
              </label>
              <select
                value={selectedBlock.content.sliderOverflow ?? 'hidden'}
                onChange={(e) =>
                  patchContent({
                    sliderOverflow: e.target.value as 'hidden' | 'visible' | 'auto',
                  })
                }
                className="w-full px-2 py-1 text-[11px] bg-white border border-[#DCE5EF] rounded-md"
              >
                <option value="hidden">Rapi</option>
                <option value="visible">Terlihat</option>
                <option value="auto">Otomatis</option>
              </select>
            </div>
          )}

          <div className="grid grid-cols-2 gap-1.5 pt-1 text-[11px]">
            {isVisible('konten.field.sliderTombolNav') && (
              <label className="flex items-center gap-1.5 text-[#17243D] cursor-pointer">
                <input
                  type="checkbox"
                  checked={selectedBlock.content.sliderShowArrows !== false}
                  onChange={(e) => patchContent({ sliderShowArrows: e.target.checked })}
                  className="accent-[#00C98A]"
                />
                <span>{label('konten.field.sliderTombolNav', 'Panah')}</span>
              </label>
            )}
            {isVisible('konten.field.sliderTitikNav') && (
              <label className="flex items-center gap-1.5 text-[#17243D] cursor-pointer">
                <input
                  type="checkbox"
                  checked={selectedBlock.content.sliderShowDots !== false}
                  onChange={(e) => patchContent({ sliderShowDots: e.target.checked })}
                  className="accent-[#00C98A]"
                />
                <span>{label('konten.field.sliderTitikNav', 'Titik')}</span>
              </label>
            )}
            <label className="flex items-center gap-1.5 text-[#17243D] cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(selectedBlock.content.sliderShowScrollbar)}
                onChange={(e) => patchContent({ sliderShowScrollbar: e.target.checked })}
                className="accent-[#00C98A]"
              />
              <span>{label('konten.field.sliderScrollbar', 'Scrollbar')}</span>
            </label>
            {isVisible('konten.field.sliderLoop') && (
              <label className="flex items-center gap-1.5 text-[#17243D] cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(selectedBlock.content.sliderLoop)}
                  onChange={(e) => patchContent({ sliderLoop: e.target.checked })}
                  className="accent-[#00C98A]"
                />
                <span>{label('konten.field.sliderLoop', 'Ulang')}</span>
              </label>
            )}
            {isVisible('konten.field.sliderAutoplay') && (
              <label className="flex items-center gap-1.5 text-[#17243D] cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(selectedBlock.content.sliderAutoplay)}
                  onChange={(e) => patchContent({ sliderAutoplay: e.target.checked })}
                  className="accent-[#00C98A]"
                />
                <span>{label('konten.field.sliderAutoplay', 'Otomatis')}</span>
              </label>
            )}
            {isVisible('konten.field.sliderTouchSwipe') && (
              <label className="flex items-center gap-1.5 text-[#17243D] cursor-pointer">
                <input
                  type="checkbox"
                  checked={selectedBlock.content.sliderTouchSwipe !== false}
                  onChange={(e) => patchContent({ sliderTouchSwipe: e.target.checked })}
                  className="accent-[#00C98A]"
                />
                <span>{label('konten.field.sliderTouchSwipe', 'Sentuh')}</span>
              </label>
            )}
            {isVisible('konten.field.sliderMouseDrag') && (
              <label className="flex items-center gap-1.5 text-[#17243D] cursor-pointer">
                <input
                  type="checkbox"
                  checked={selectedBlock.content.sliderMouseDrag !== false}
                  onChange={(e) => patchContent({ sliderMouseDrag: e.target.checked })}
                  className="accent-[#00C98A]"
                />
                <span>{label('konten.field.sliderMouseDrag', 'Mouse')}</span>
              </label>
            )}
            {isVisible('konten.field.sliderSnap') && (
              <label className="flex items-center gap-1.5 text-[#17243D] cursor-pointer col-span-2">
                <input
                  type="checkbox"
                  checked={selectedBlock.content.sliderSnap !== false}
                  onChange={(e) => patchContent({ sliderSnap: e.target.checked })}
                  className="accent-[#00C98A]"
                />
                <span>{label('konten.field.sliderSnap', 'Pas Item')}</span>
              </label>
            )}
          </div>

          <SlideIndicatorControls
            compact
            title="Indikator Slide"
            showDots={selectedBlock.content.sliderShowDots !== false}
            onToggleShowDots={(v) => patchContent({ sliderShowDots: v })}
            dotsPosition={selectedBlock.content.sliderDotsPosition ?? 'below'}
            onChangeDotsPosition={(pos) => patchContent({ sliderDotsPosition: pos })}
            config={selectedBlock.content.slideIndicator}
            onChangeConfig={(slideIndicator) => patchContent({ slideIndicator })}
          />

          {selectedBlock.content.sliderAutoplay && isVisible('konten.field.sliderInterval') && (
            <div>
              <label className="text-[11px] font-semibold text-[#51637D] block mb-0.5">
                {label('konten.field.sliderInterval', 'Interval (ms)')}
              </label>
              <input
                type="number"
                min={1000}
                max={20000}
                step={500}
                value={selectedBlock.content.sliderAutoplayIntervalMs ?? 3500}
                onChange={(e) =>
                  patchContent({
                    sliderAutoplayIntervalMs: Math.max(
                      1000,
                      Math.min(20000, Number(e.target.value) || 3500)
                    ),
                  })
                }
                className="w-full px-2 py-1 text-[11px] bg-white border border-[#DCE5EF] rounded-md"
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
