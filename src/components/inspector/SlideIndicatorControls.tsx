import React from 'react';
import { RotateCcw } from 'lucide-react';
import type {
  SlideDotsPosition,
  SlideIndicatorConfig,
  SlideIndicatorModel,
  SlideIndicatorSize,
} from '../../types/builder';
import { resolveSlideIndicator } from '../../utils/slideIndicatorStyle';

export interface SlideIndicatorControlsProps {
  showDots: boolean;
  onToggleShowDots: (show: boolean) => void;
  /** Standard 2-way position ('below' | 'overlay'). Omit if using customPositionNode. */
  dotsPosition?: SlideDotsPosition;
  onChangeDotsPosition?: (pos: SlideDotsPosition) => void;
  /** Optional custom position selector (e.g., 4-way for ProductBoxReveal) */
  customPositionNode?: React.ReactNode;
  config?: SlideIndicatorConfig;
  onChangeConfig: (next: SlideIndicatorConfig | undefined) => void;
  accentColor?: string;
  title?: string;
  compact?: boolean;
}

const INDICATOR_MODELS: Array<{ id: SlideIndicatorModel; label: string }> = [
  { id: 'pill', label: 'Kapsul' },
  { id: 'dots', label: 'Titik' },
  { id: 'dash', label: 'Garis' },
  { id: 'ring', label: 'Cincin' },
  { id: 'number', label: 'Angka' },
  { id: 'bar', label: 'Progress' },
];

const INDICATOR_SIZES: Array<{ id: SlideIndicatorSize; label: string }> = [
  { id: 'sm', label: 'Kecil' },
  { id: 'md', label: 'Sedang' },
  { id: 'lg', label: 'Besar' },
];

const BACKDROP_PRESETS = [
  { label: 'Gelap', color: '#0F172A' },
  { label: 'Putih', color: '#FFFFFF' },
];

function ModelMiniPreview({
  model,
  active,
}: {
  model: SlideIndicatorModel;
  active: boolean;
}) {
  const actCol = active ? '#FFFFFF' : '#1F8A7F';
  const inactCol = active ? 'rgba(255,255,255,0.45)' : '#CBD5E1';

  if (model === 'dots') {
    return (
      <div className="flex items-center justify-center gap-1 h-3">
        <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: actCol }} />
        <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: inactCol }} />
        <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: inactCol }} />
      </div>
    );
  }
  if (model === 'dash') {
    return (
      <div className="flex items-center justify-center gap-1 h-3">
        <span className="w-3.5 h-1 rounded-full" style={{ backgroundColor: actCol }} />
        <span className="w-2.5 h-1 rounded-full" style={{ backgroundColor: inactCol }} />
        <span className="w-2.5 h-1 rounded-full" style={{ backgroundColor: inactCol }} />
      </div>
    );
  }
  if (model === 'ring') {
    return (
      <div className="flex items-center justify-center gap-1 h-3">
        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: actCol }} />
        <span
          className="w-2 h-2 rounded-full border-[1.5px]"
          style={{ borderColor: inactCol }}
        />
        <span
          className="w-2 h-2 rounded-full border-[1.5px]"
          style={{ borderColor: inactCol }}
        />
      </div>
    );
  }
  if (model === 'number') {
    return (
      <div
        className="flex items-center justify-center h-3 text-[9.5px] font-bold tabular-nums leading-none"
        style={{ color: actCol }}
      >
        1/4
      </div>
    );
  }
  if (model === 'bar') {
    return (
      <div className="flex items-center justify-center h-3">
        <div
          className="w-10 h-1 rounded-full overflow-hidden"
          style={{ backgroundColor: inactCol }}
        >
          <div className="w-1/2 h-full rounded-full" style={{ backgroundColor: actCol }} />
        </div>
      </div>
    );
  }
  // pill
  return (
    <div className="flex items-center justify-center gap-1 h-3">
      <span className="w-3.5 h-1.5 rounded-full" style={{ backgroundColor: actCol }} />
      <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: inactCol }} />
      <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: inactCol }} />
    </div>
  );
}

export function SlideIndicatorControls({
  showDots,
  onToggleShowDots,
  dotsPosition = 'below',
  onChangeDotsPosition,
  customPositionNode,
  config,
  onChangeConfig,
  accentColor = '#00C98A',
  title = 'Indikator Slide',
  compact = false,
}: SlideIndicatorControlsProps) {
  const resolved = resolveSlideIndicator(config, dotsPosition, accentColor);

  const patch = (partial: Partial<SlideIndicatorConfig>) => {
    onChangeConfig({
      ...(config ?? {}),
      ...partial,
    });
  };

  const hasCustom = Boolean(config && Object.keys(config).length > 0);

  return (
    <div
      className={`${
        compact ? 'p-2' : 'p-2.5'
      } rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-2.5`}
    >
      {/* Header + Master Toggle */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-[#17243D]">{title}</span>
        <div className="flex items-center gap-1.5">
          {showDots && hasCustom && (
            <button
              type="button"
              title="Reset gaya indikator"
              onClick={() => onChangeConfig(undefined)}
              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded border border-[#DCE5EF] bg-white hover:border-[#1F8A7F] text-[10px] font-semibold text-[#51637D] cursor-pointer"
            >
              <RotateCcw className="w-2.5 h-2.5" />
              <span>Reset</span>
            </button>
          )}
          <button
            type="button"
            role="switch"
            aria-checked={showDots}
            aria-label={`Tampilkan ${title}`}
            onClick={() => onToggleShowDots(!showDots)}
            className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
              showDots ? 'bg-[#1F8A7F]' : 'bg-[#CBD5E1]'
            }`}
          >
            <span
              className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${
                showDots ? 'translate-x-4.5' : 'translate-x-1'
              }`}
            />
          </button>
        </div>
      </div>

      {showDots && (
        <div className="space-y-2.5 pt-1 border-t border-[#DCE5EF]">
          {/* Posisi */}
          {customPositionNode ? (
            customPositionNode
          ) : onChangeDotsPosition ? (
            <div>
              <label className="block text-[10.5px] font-semibold text-[#51637D] mb-1">
                Posisi Indikator
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: 'below', label: 'Di Bawah' },
                    { id: 'overlay', label: 'Mengambang Atas' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeDotsPosition(opt.id)}
                    className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold border cursor-pointer transition-colors ${
                      dotsPosition === opt.id
                        ? 'bg-[#17243D] text-white border-[#17243D]'
                        : 'bg-white text-[#51637D] border-[#DCE5EF] hover:border-[#1F8A7F]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {/* Pilihan Model Indikator (6 model dengan preview mini) */}
          <div>
            <label className="block text-[10.5px] font-semibold text-[#51637D] mb-1">
              Model Indikator
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {INDICATOR_MODELS.map((m) => {
                const isActive = resolved.model === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => patch({ model: m.id })}
                    className={`flex flex-col items-center justify-center gap-1 py-1.5 px-1.5 rounded-lg border text-[10px] font-bold transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#1F8A7F] text-white border-[#1F8A7F] shadow-2xs'
                        : 'bg-white text-[#334155] border-[#DCE5EF] hover:border-[#1F8A7F]'
                    }`}
                  >
                    <ModelMiniPreview model={m.id} active={isActive} />
                    <span>{m.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Ukuran */}
          <div>
            <label className="block text-[10.5px] font-semibold text-[#51637D] mb-1">
              Ukuran
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {INDICATOR_SIZES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => patch({ size: s.id })}
                  className={`py-1 px-2 rounded-md text-[10.5px] font-semibold border cursor-pointer transition-colors ${
                    resolved.size === s.id
                      ? 'bg-[#17243D] text-white border-[#17243D]'
                      : 'bg-white text-[#51637D] border-[#DCE5EF] hover:border-[#1F8A7F]'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          {/* Transparansi Indikator (%) */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[10.5px]">
              <span className="font-semibold text-[#51637D]">Opasitas Indikator</span>
              <span className="font-bold text-[#17243D] tabular-nums">
                {resolved.opacityPct}%
              </span>
            </div>
            <input
              type="range"
              min={10}
              max={100}
              step={5}
              value={resolved.opacityPct}
              onChange={(e) => patch({ opacity: Number(e.target.value) })}
              className="w-full accent-[#1F8A7F] cursor-pointer"
            />
          </div>

          {/* Latar Belakang Kapsul (Backdrop) + % Transparan + Blur */}
          <div className="p-2 rounded-lg bg-white border border-[#DCE5EF] space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10.5px] font-bold text-[#17243D]">
                Latar Kapsul (Backdrop)
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={resolved.showBackdrop}
                aria-label="Toggle latar kapsul indikator"
                onClick={() => {
                  const next = !resolved.showBackdrop;
                  patch({
                    showBackdrop: next,
                    backdropOpacity: next
                      ? Math.max(20, config?.backdropOpacity ?? 45)
                      : 0,
                  });
                }}
                className={`relative inline-flex h-4 w-7 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                  resolved.showBackdrop ? 'bg-[#1F8A7F]' : 'bg-[#CBD5E1]'
                }`}
              >
                <span
                  className={`inline-block h-3 w-3 transform rounded-full bg-white shadow transition-transform ${
                    resolved.showBackdrop ? 'translate-x-3.5' : 'translate-x-0.5'
                  }`}
                />
              </button>
            </div>

            {resolved.showBackdrop && (
              <div className="space-y-2 pt-1 border-t border-[#EEF3F8]">
                {/* % Opasitas Latar */}
                <div className="space-y-0.5">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="font-semibold text-[#51637D]">Opasitas Latar</span>
                    <span className="font-bold text-[#17243D] tabular-nums">
                      {resolved.backdropOpacityPct}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={resolved.backdropOpacityPct}
                    onChange={(e) => patch({ backdropOpacity: Number(e.target.value) })}
                    className="w-full accent-[#1F8A7F] cursor-pointer"
                  />
                </div>

                {/* Blur Kaca */}
                <div className="space-y-0.5">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="font-semibold text-[#51637D]">Blur Kaca</span>
                    <span className="font-bold text-[#17243D] tabular-nums">
                      {resolved.backdropBlur}px
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={16}
                    step={1}
                    value={resolved.backdropBlur}
                    onChange={(e) => patch({ backdropBlur: Number(e.target.value) })}
                    className="w-full accent-[#1F8A7F] cursor-pointer"
                  />
                </div>

                {/* Warna Latar */}
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-[10px] font-semibold text-[#51637D]">Warna Latar</span>
                  <div className="flex items-center gap-1">
                    {BACKDROP_PRESETS.map((bp) => (
                      <button
                        key={bp.color}
                        type="button"
                        onClick={() => patch({ backdropColor: bp.color })}
                        className={`px-1.5 py-0.5 rounded text-[10px] font-semibold border cursor-pointer ${
                          resolved.backdropColor.toLowerCase() === bp.color.toLowerCase()
                            ? 'border-[#1F8A7F] bg-[#E6F4F2] text-[#0F5C54]'
                            : 'border-[#DCE5EF] bg-white text-[#51637D]'
                        }`}
                      >
                        {bp.label}
                      </button>
                    ))}
                    <input
                      type="color"
                      aria-label="Pilih warna latar indikator"
                      value={
                        resolved.backdropColor.startsWith('#') &&
                        resolved.backdropColor.length === 7
                          ? resolved.backdropColor
                          : '#0F172A'
                      }
                      onChange={(e) => patch({ backdropColor: e.target.value })}
                      className="w-6 h-5 rounded border border-[#DCE5EF] cursor-pointer bg-white p-0"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Warna Aktif & Nonaktif */}
          <div className="grid grid-cols-2 gap-1.5">
            <div className="p-1.5 rounded-lg bg-white border border-[#DCE5EF] flex items-center justify-between gap-1">
              <div className="min-w-0">
                <span className="block text-[10px] font-semibold text-[#51637D] truncate">
                  Warna Aktif
                </span>
                {config?.activeColor && (
                  <button
                    type="button"
                    onClick={() => patch({ activeColor: undefined })}
                    className="text-[9.5px] font-semibold text-[#1F8A7F] hover:underline cursor-pointer"
                  >
                    Auto
                  </button>
                )}
              </div>
              <input
                type="color"
                aria-label="Warna indikator aktif"
                value={
                  resolved.activeColor.startsWith('#') && resolved.activeColor.length === 7
                    ? resolved.activeColor
                    : '#00C98A'
                }
                onChange={(e) => patch({ activeColor: e.target.value })}
                className="w-6 h-6 rounded border border-[#DCE5EF] cursor-pointer bg-white p-0 shrink-0"
              />
            </div>

            <div className="p-1.5 rounded-lg bg-white border border-[#DCE5EF] flex items-center justify-between gap-1">
              <div className="min-w-0">
                <span className="block text-[10px] font-semibold text-[#51637D] truncate">
                  Nonaktif
                </span>
                {config?.inactiveColor && (
                  <button
                    type="button"
                    onClick={() => patch({ inactiveColor: undefined })}
                    className="text-[9.5px] font-semibold text-[#1F8A7F] hover:underline cursor-pointer"
                  >
                    Auto
                  </button>
                )}
              </div>
              <input
                type="color"
                aria-label="Warna indikator nonaktif"
                value={
                  config?.inactiveColor &&
                  config.inactiveColor.startsWith('#') &&
                  config.inactiveColor.length === 7
                    ? config.inactiveColor
                    : '#CBD5E1'
                }
                onChange={(e) => patch({ inactiveColor: e.target.value })}
                className="w-6 h-6 rounded border border-[#DCE5EF] cursor-pointer bg-white p-0 shrink-0"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
