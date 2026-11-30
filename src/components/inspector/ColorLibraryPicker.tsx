import React, { useEffect, useMemo, useState } from 'react';
import { Bookmark, BookmarkPlus, Check, ChevronUp, Palette, Trash2 } from 'lucide-react';
import {
  getAllAppGradients,
  getAllAppSolidColors,
  getSavedCustomColors,
  getSavedCustomGradients,
  normalizeHexColor,
  removeCustomColor,
  removeCustomGradient,
  saveCustomColor,
  saveCustomGradient,
  subscribeColorLibrary,
  toSafeHexInput,
  type SavedCustomColor,
  type SavedCustomGradient,
} from '../../utils/colorLibrary.ts';
import type { GradientPreset } from '../../utils/gradientHelpers.ts';

export interface ColorLibraryPickerProps {
  value: string;
  onChange: (hex: string) => void;
  fallback?: string;
  label?: string;
  compact?: boolean;
  /** Optional callback to apply a gradient preset directly from Pustaka Warna */
  onSelectGradient?: (gradient: {
    color1: string;
    color2: string;
    color3?: string;
    angle: number;
    suggestedTextColor: string;
  }) => void;
  /** Extra colors (e.g. active theme or canvas colors) to highlight at the top */
  recommendedColors?: string[];
  className?: string;
}

export function ColorLibraryPicker({
  value,
  onChange,
  fallback = '#0F172A',
  label,
  compact = false,
  onSelectGradient,
  recommendedColors,
  className = '',
}: ColorLibraryPickerProps) {
  const safeHex = toSafeHexInput(value, fallback);
  const [hexDraft, setHexDraft] = useState(safeHex);
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'solid' | 'gradient' | 'saved'>('solid');
  const [savedColors, setSavedColors] = useState<SavedCustomColor[]>(() => getSavedCustomColors());
  const [savedGradients, setSavedGradients] = useState<SavedCustomGradient[]>(() =>
    getSavedCustomGradients()
  );
  const [justSaved, setJustSaved] = useState(false);

  useEffect(() => {
    setHexDraft(safeHex);
  }, [safeHex]);

  useEffect(() => {
    return subscribeColorLibrary(() => {
      setSavedColors(getSavedCustomColors());
      setSavedGradients(getSavedCustomGradients());
    });
  }, []);

  const appColors = useMemo(() => getAllAppSolidColors(), []);
  const appGradients = useMemo(() => getAllAppGradients(), []);

  const groupedSolid = useMemo(() => {
    const accent = appColors.filter((c) => c.category === 'accent');
    const surface = appColors.filter((c) => c.category === 'surface');
    const dark = appColors.filter((c) => c.category === 'dark');
    return { accent, surface, dark };
  }, [appColors]);

  const uniqueRecommended = useMemo(() => {
    if (!recommendedColors?.length) return [];
    const seen = new Set<string>();
    const out: string[] = [];
    for (const raw of recommendedColors) {
      const hex = normalizeHexColor(raw);
      if (hex && !seen.has(hex)) {
        seen.add(hex);
        out.push(hex);
      }
    }
    return out;
  }, [recommendedColors]);

  const isAlreadySaved = savedColors.some((c) => c.hex.toUpperCase() === safeHex.toUpperCase());

  const handleHexInputChange = (raw: string) => {
    const cleaned = raw.startsWith('#') ? raw : `#${raw.replace(/^#+/, '')}`;
    setHexDraft(cleaned.toUpperCase().slice(0, 7));
    const valid = normalizeHexColor(cleaned);
    if (valid) {
      onChange(valid);
    }
  };

  const handleHexBlur = () => {
    const valid = normalizeHexColor(hexDraft);
    if (valid) {
      setHexDraft(valid);
      onChange(valid);
    } else {
      setHexDraft(safeHex);
    }
  };

  const handleSaveCurrentColor = () => {
    saveCustomColor(safeHex);
    setJustSaved(true);
    window.setTimeout(() => setJustSaved(false), 1200);
  };

  return (
    <div className={`space-y-1.5 ${className}`}>
      {label && (
        <label className="block text-[10.5px] font-semibold text-[#17243D]">{label}</label>
      )}

      {/* Baris Input Manual: Kotak Warna + #codewarna + Simpan + Pustaka Warna ^ */}
      <div className="flex items-center gap-1 flex-wrap">
        <div className="flex items-center gap-1 flex-1 min-w-[110px] rounded-lg border border-[#DCE5EF] bg-white px-1 py-0.5 focus-within:border-[#00C98A]">
          <input
            type="color"
            value={safeHex}
            onChange={(e) => {
              const next = e.target.value.toUpperCase();
              setHexDraft(next);
              onChange(next);
            }}
            title="Pilih warna manual"
            className={`${
              compact ? 'w-5 h-5' : 'w-6 h-6'
            } rounded border border-[#DCE5EF] p-0 cursor-pointer bg-transparent shrink-0`}
          />
          <input
            type="text"
            value={hexDraft}
            onChange={(e) => handleHexInputChange(e.target.value)}
            onBlur={handleHexBlur}
            placeholder="#codewarna"
            aria-label="Kode warna hex"
            spellCheck={false}
            className="w-full min-w-0 bg-transparent font-mono text-[10.5px] font-semibold text-[#17243D] uppercase outline-none px-0.5"
          />
          <button
            type="button"
            onClick={handleSaveCurrentColor}
            title={isAlreadySaved ? 'Warna sudah tersimpan' : 'Simpan warna ini ke Pustaka Warna'}
            className={`p-1 rounded transition-colors cursor-pointer shrink-0 ${
              justSaved || isAlreadySaved
                ? 'text-emerald-600 bg-emerald-50'
                : 'text-[#8FA4BF] hover:text-[#17243D] hover:bg-[#F0F5FA]'
            }`}
          >
            {justSaved ? <Check className="w-3 h-3" /> : <Bookmark className="w-3 h-3" />}
          </button>
        </div>

        <button
          type="button"
          onClick={() => setIsOpen((v) => !v)}
          title="Buka Pustaka Warna & Gradasi"
          className={`inline-flex items-center gap-1 px-2 ${
            compact ? 'h-[26px] text-[10px]' : 'h-[30px] text-[10.5px]'
          } rounded-lg border font-semibold transition-colors cursor-pointer shrink-0 ${
            isOpen
              ? 'bg-[#17243D] text-white border-[#17243D]'
              : 'bg-[#F8FBFE] text-[#17243D] border-[#DCE5EF] hover:border-[#00C98A] hover:bg-[#ECFDF6]'
          }`}
        >
          <Palette className="w-3 h-3 shrink-0" />
          <span>Pustaka Warna</span>
          <ChevronUp
            className={`w-3 h-3 shrink-0 transition-transform duration-150 ${
              isOpen ? 'rotate-180' : ''
            }`}
          />
        </button>
      </div>

      {/* Panel Pustaka Warna */}
      {isOpen && (
        <div className="p-2 rounded-xl border border-[#DCE5EF] bg-white shadow-sm space-y-2">
          {/* Tab Switcher + Icon-Only Simpan */}
          <div className="flex items-center justify-between gap-1.5">
            <div className="flex-1 min-w-0 grid grid-cols-3 gap-0.5 p-0.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF]">
              <button
                type="button"
                onClick={() => setActiveTab('solid')}
                className={`px-1 py-0.5 rounded-md text-[10px] font-semibold cursor-pointer transition-colors truncate ${
                  activeTab === 'solid'
                    ? 'bg-[#17243D] text-white'
                    : 'text-[#51637D] hover:text-[#17243D]'
                }`}
              >
                Warna
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('gradient')}
                className={`px-1 py-0.5 rounded-md text-[10px] font-semibold cursor-pointer transition-colors truncate ${
                  activeTab === 'gradient'
                    ? 'bg-[#17243D] text-white'
                    : 'text-[#51637D] hover:text-[#17243D]'
                }`}
              >
                Gradasi
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('saved')}
                className={`px-1 py-0.5 rounded-md text-[10px] font-semibold cursor-pointer transition-colors truncate ${
                  activeTab === 'saved'
                    ? 'bg-[#17243D] text-white'
                    : 'text-[#51637D] hover:text-[#17243D]'
                }`}
              >
                Simpan{savedColors.length > 0 ? ` (${savedColors.length})` : ''}
              </button>
            </div>

            <button
              type="button"
              onClick={handleSaveCurrentColor}
              className={`w-6 h-6 shrink-0 inline-flex items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                justSaved
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200'
              }`}
              title={`Simpan warna ${safeHex}`}
              aria-label={`Simpan warna ${safeHex}`}
            >
              {justSaved ? (
                <Check className="w-3.5 h-3.5" />
              ) : (
                <BookmarkPlus className="w-3.5 h-3.5" />
              )}
            </button>
          </div>

          {activeTab === 'solid' && (
            <div className="space-y-2 max-h-48 overflow-y-auto pr-0.5">
              {uniqueRecommended.length > 0 && (
                <div>
                  <div className="text-[9.5px] font-bold text-[#51637D] uppercase tracking-wide mb-1">
                    Warna Halaman Ini
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {uniqueRecommended.map((hex) => (
                      <button
                        key={`rec-${hex}`}
                        type="button"
                        title={hex}
                        onClick={() => onChange(hex)}
                        style={{ backgroundColor: hex }}
                        className={`w-5 h-5 rounded-md border cursor-pointer transition-transform hover:scale-110 ${
                          safeHex === hex
                            ? 'ring-2 ring-[#00C98A] border-white'
                            : 'border-slate-300/80'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              )}

              {savedColors.length > 0 && (
                <div>
                  <div className="text-[9.5px] font-bold text-emerald-700 uppercase tracking-wide mb-1">
                    Warna Tersimpan
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {savedColors.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        title={`${item.name} (${item.hex})`}
                        onClick={() => onChange(item.hex)}
                        style={{ backgroundColor: item.hex }}
                        className={`w-5 h-5 rounded-md border cursor-pointer transition-transform hover:scale-110 ${
                          safeHex === item.hex.toUpperCase()
                            ? 'ring-2 ring-[#00C98A] border-white'
                            : 'border-slate-300/80'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              )}

              <div>
                <div className="text-[9.5px] font-bold text-[#51637D] uppercase tracking-wide mb-1">
                  Aksen &amp; Populer
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {groupedSolid.accent.map((item) => (
                    <button
                      key={item.hex}
                      type="button"
                      title={`${item.name} (${item.hex})`}
                      onClick={() => onChange(item.hex)}
                      style={{ backgroundColor: item.hex }}
                      className={`w-5 h-5 rounded-md border cursor-pointer transition-transform hover:scale-110 ${
                        safeHex === item.hex
                          ? 'ring-2 ring-[#00C98A] border-white'
                          : 'border-slate-300/70'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div>
                <div className="text-[9.5px] font-bold text-[#51637D] uppercase tracking-wide mb-1">
                  Latar &amp; Lembut
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {groupedSolid.surface.map((item) => (
                    <button
                      key={item.hex}
                      type="button"
                      title={`${item.name} (${item.hex})`}
                      onClick={() => onChange(item.hex)}
                      style={{ backgroundColor: item.hex }}
                      className={`w-5 h-5 rounded-md border cursor-pointer transition-transform hover:scale-110 ${
                        safeHex === item.hex
                          ? 'ring-2 ring-[#00C98A] border-white'
                          : 'border-slate-300/80'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div>
                <div className="text-[9.5px] font-bold text-[#51637D] uppercase tracking-wide mb-1">
                  Gelap &amp; Netral
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {groupedSolid.dark.map((item) => (
                    <button
                      key={item.hex}
                      type="button"
                      title={`${item.name} (${item.hex})`}
                      onClick={() => onChange(item.hex)}
                      style={{ backgroundColor: item.hex }}
                      className={`w-5 h-5 rounded-md border cursor-pointer transition-transform hover:scale-110 ${
                        safeHex === item.hex
                          ? 'ring-2 ring-[#00C98A] border-white'
                          : 'border-slate-300/70'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'gradient' && (
            <div className="space-y-2 max-h-48 overflow-y-auto pr-0.5">
              {!onSelectGradient && (
                <div className="text-[10px] text-[#51637D] bg-[#F8FBFE] rounded-md px-2 py-1 border border-[#DCE5EF]">
                  Klik gradasi untuk mengambil warna utamanya.
                </div>
              )}

              {savedGradients.length > 0 && (
                <div>
                  <div className="text-[9.5px] font-bold text-emerald-700 uppercase tracking-wide mb-1">
                    Gradasi Tersimpan
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {savedGradients.map((gp) => (
                      <div key={gp.id} className="relative group">
                        <button
                          type="button"
                          title={gp.name}
                          onClick={() => {
                            if (onSelectGradient) {
                              onSelectGradient(gp);
                            } else {
                              onChange(gp.color1);
                            }
                          }}
                          style={{
                            backgroundImage: gp.color3
                              ? `linear-gradient(${gp.angle}deg, ${gp.color1}, ${gp.color2}, ${gp.color3})`
                              : `linear-gradient(${gp.angle}deg, ${gp.color1}, ${gp.color2})`,
                          }}
                          className="w-full h-6 rounded-md border border-slate-200 shadow-2xs cursor-pointer hover:scale-[1.03] transition-transform"
                        />
                        <button
                          type="button"
                          onClick={() => removeCustomGradient(gp.id)}
                          title="Hapus gradasi tersimpan"
                          className="hidden group-hover:flex absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-600 text-white items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-2.5 h-2.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-4 gap-1.5">
                {appGradients.map((gp: GradientPreset) => (
                  <button
                    key={gp.id}
                    type="button"
                    title={`${gp.name} (${gp.color1} → ${gp.color2})`}
                    onClick={() => {
                      if (onSelectGradient) {
                        onSelectGradient(gp);
                      } else {
                        onChange(gp.color1);
                      }
                    }}
                    style={{
                      backgroundImage: gp.color3
                        ? `linear-gradient(${gp.angle}deg, ${gp.color1}, ${gp.color2}, ${gp.color3})`
                        : `linear-gradient(${gp.angle}deg, ${gp.color1}, ${gp.color2})`,
                    }}
                    className="w-full h-6 rounded-md border border-slate-200 shadow-2xs cursor-pointer hover:scale-[1.03] transition-transform"
                  />
                ))}
              </div>
            </div>
          )}

          {activeTab === 'saved' && (
            <div className="space-y-1.5 max-h-44 overflow-y-auto pr-0.5">
              {savedColors.length === 0 ? (
                <div className="text-[10.5px] text-[#51637D] text-center py-3">
                  Belum ada warna tersimpan. Klik ikon simpan di pojok kanan atas untuk menyimpan{' '}
                  <span className="font-mono">{safeHex}</span>.
                </div>
              ) : (
                <div className="space-y-1">
                  {savedColors.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 px-1.5 py-1 rounded-lg border border-[#DCE5EF] bg-[#F8FBFE]"
                    >
                      <button
                        type="button"
                        onClick={() => onChange(item.hex)}
                        className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
                      >
                        <span
                          style={{ backgroundColor: item.hex }}
                          className="w-4 h-4 rounded border border-slate-300 shrink-0"
                        />
                        <span className="font-mono text-[10.5px] font-semibold text-[#17243D] truncate">
                          {item.hex}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => removeCustomColor(item.id)}
                        title="Hapus warna tersimpan"
                        className="p-1 rounded text-[#8FA4BF] hover:text-red-600 hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export interface GradientLibraryBarProps {
  color1: string;
  color2: string;
  color3?: string;
  angle: number;
  onApplyGradient: (gradient: {
    color1: string;
    color2: string;
    color3?: string;
    angle: number;
    suggestedTextColor: string;
  }) => void;
}

export function GradientLibraryBar({
  color1,
  color2,
  color3,
  angle,
  onApplyGradient,
}: GradientLibraryBarProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [savedGradients, setSavedGradients] = useState<SavedCustomGradient[]>(() =>
    getSavedCustomGradients()
  );
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    return subscribeColorLibrary(() => {
      setSavedGradients(getSavedCustomGradients());
    });
  }, []);

  const appGradients = useMemo(() => getAllAppGradients(), []);

  const handleSaveCurrentGradient = () => {
    saveCustomGradient({ color1, color2, color3, angle });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1200);
  };

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-1.5">
        <button
          type="button"
          onClick={() => setIsOpen((v) => !v)}
          className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[10.5px] font-semibold cursor-pointer transition-colors ${
            isOpen
              ? 'bg-[#17243D] text-white border-[#17243D]'
              : 'bg-white text-[#17243D] border-[#DCE5EF] hover:border-[#00C98A]'
          }`}
        >
          <Palette className="w-3 h-3" />
          <span>Pustaka Warna</span>
          <ChevronUp
            className={`w-3 h-3 transition-transform duration-150 ${isOpen ? 'rotate-180' : ''}`}
          />
        </button>

        <button
          type="button"
          onClick={handleSaveCurrentGradient}
          title={savedNotice ? 'Gradasi tersimpan' : 'Simpan gradasi saat ini'}
          aria-label="Simpan gradasi saat ini"
          className={`w-7 h-7 shrink-0 inline-flex items-center justify-center rounded-lg border transition-colors cursor-pointer ${
            savedNotice
              ? 'bg-emerald-600 text-white border-emerald-600'
              : 'border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700'
          }`}
        >
          {savedNotice ? <Check className="w-3.5 h-3.5" /> : <BookmarkPlus className="w-3.5 h-3.5" />}
        </button>
      </div>

      {isOpen && (
        <div className="p-2 rounded-xl border border-[#DCE5EF] bg-white space-y-2">
          {savedGradients.length > 0 && (
            <div>
              <div className="text-[9.5px] font-bold text-emerald-700 uppercase tracking-wide mb-1">
                Gradasi Tersimpan
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {savedGradients.map((gp) => (
                  <div key={gp.id} className="relative group">
                    <button
                      type="button"
                      title={gp.name}
                      onClick={() => onApplyGradient(gp)}
                      style={{
                        backgroundImage: gp.color3
                          ? `linear-gradient(${gp.angle}deg, ${gp.color1}, ${gp.color2}, ${gp.color3})`
                          : `linear-gradient(${gp.angle}deg, ${gp.color1}, ${gp.color2})`,
                      }}
                      className="w-full h-6 rounded-md border border-slate-200 cursor-pointer hover:scale-[1.03] transition-transform"
                    />
                    <button
                      type="button"
                      onClick={() => removeCustomGradient(gp.id)}
                      title="Hapus gradasi"
                      className="hidden group-hover:flex absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-600 text-white items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-2.5 h-2.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div>
            <div className="text-[9.5px] font-bold text-[#51637D] uppercase tracking-wide mb-1">
              Gradasi Aplikasi
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {appGradients.map((gp) => (
                <button
                  key={gp.id}
                  type="button"
                  title={gp.name}
                  onClick={() => onApplyGradient(gp)}
                  style={{
                    backgroundImage: gp.color3
                      ? `linear-gradient(${gp.angle}deg, ${gp.color1}, ${gp.color2}, ${gp.color3})`
                      : `linear-gradient(${gp.angle}deg, ${gp.color1}, ${gp.color2})`,
                  }}
                  className="w-full h-6 rounded-md border border-slate-200 cursor-pointer hover:scale-[1.03] transition-transform"
                />
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
