import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Layers,
  RotateCcw,
  Sparkles,
  Type,
} from 'lucide-react';
import type {
  BlockContent,
  BuilderBlock,
  ProductElementKey,
  ProductElementsConfig,
  ProductElementsDefaults,
} from '../../types/builder';
import {
  ALL_PRODUCT_ELEMENT_KEYS,
  PRODUCT_ELEMENT_GROUPS,
  buildProductElementTogglePatch,
  isProductCapableBlock,
  resolveProductElementsVisibility,
} from '../../utils/productElements';

interface ProductElementsEditorProps {
  block: BuilderBlock;
  onChange: (patch: Partial<BlockContent>) => void;
  defaultExpanded?: boolean;
  hideProductsShortcut?: boolean;
  onOpenWaCheckoutCenter?: (
    tab?: 'produk' | 'wa' | 'checkout' | 'jalur' | 'kapsul' | 'terhubung' | 'catatan_stok'
  ) => void;
}

export function ProductElementsEditor({
  block,
  onChange,
  defaultExpanded = false,
  hideProductsShortcut = false,
  onOpenWaCheckoutCenter,
}: ProductElementsEditorProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [openGroupId, setOpenGroupId] = useState<string>('identity');

  const c = block.content ?? {};
  const pe: ProductElementsConfig = c.productElements ?? {};
  const vis = resolveProductElementsVisibility(c, block.type);
  const totalCount = ALL_PRODUCT_ELEMENT_KEYS.length;
  const activeCount = ALL_PRODUCT_ELEMENT_KEYS.filter((k) => vis[k]).length;
  const connectTypo = pe.connectBlockTypography !== false;
  const isProductBlock = isProductCapableBlock(block);

  const patchPe = (patch: Partial<ProductElementsConfig>) => {
    onChange({
      productElements: {
        ...pe,
        ...patch,
      },
    });
  };

  const patchDefault = (
    field: keyof ProductElementsDefaults,
    val: string
  ) => {
    patchPe({
      defaults: {
        ...(pe.defaults ?? {}),
        [field]: val,
      },
    });
  };

  const applyAllPreset = (mode: 'all' | 'compact' | 'reset') => {
    if (mode === 'reset') {
      onChange({ productElements: undefined });
      return;
    }
    const nextShow: Partial<Record<ProductElementKey, boolean>> = {};
    ALL_PRODUCT_ELEMENT_KEYS.forEach((k) => {
      if (mode === 'all') {
        nextShow[k] = true;
      } else {
        nextShow[k] = k === 'media' || k === 'title' || k === 'price' || k === 'cta';
      }
    });
    const ctaOn = Boolean(nextShow.cta);
    const ctaPatch = buildProductElementTogglePatch(block, 'cta', ctaOn);
    onChange({
      ...ctaPatch,
      productElements: {
        ...pe,
        connectBlockTypography: true,
        show: nextShow,
      },
    });
  };

  const getOrderHubShortcut = (
    key: ProductElementKey
  ): { label: string; tab: 'catatan_stok' | 'checkout' | 'jalur' } | null => {
    if (key === 'stock') return { label: 'Atur Stok', tab: 'catatan_stok' };
    if (key === 'shipping') return { label: 'Atur Kirim', tab: 'checkout' };
    if (key === 'cta') return { label: 'Atur Tombol', tab: 'jalur' };
    return null;
  };

  return (
    <div className="rounded-xl border border-[#DCE5EF] bg-white shadow-2xs overflow-hidden">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="w-full px-2.5 py-2 flex items-center justify-between gap-2 text-left hover:bg-[#F8FBFE] transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <Layers className="w-3.5 h-3.5 text-[#00A873] shrink-0" />
          <div className="min-w-0">
            <div className="text-[11px] font-bold text-[#17243D] truncate">
              Atur Elemen Produk
            </div>
            <div data-guide-desc="true" className="text-[10px] text-[#5B708B] truncate">
              {activeCount}/{totalCount} aktif · {connectTypo ? 'Tipografi Terhubung' : 'Tipografi Mandiri'}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {!isProductBlock && (
            <span className="px-1.5 py-0.5 rounded bg-[#EEF3F8] text-[#51637D] text-[9.5px] font-bold">
              Alat
            </span>
          )}
          <span className="px-1.5 py-0.5 rounded-full bg-[#ECFDF6] text-[#059669] text-[10px] font-bold tabular-nums">
            {activeCount}/{totalCount}
          </span>
          {expanded ? (
            <ChevronDown className="w-3.5 h-3.5 text-[#64748B]" />
          ) : (
            <ChevronRight className="w-3.5 h-3.5 text-[#64748B]" />
          )}
        </div>
      </button>

      {expanded && (
        <div className="px-2.5 pb-2.5 pt-1.5 border-t border-[#EEF3F8] space-y-2">
          {/* Quick Presets */}
          <div className="flex items-center justify-between gap-1.5 flex-wrap">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => applyAllPreset('all')}
                className="px-2 py-1 rounded-md border border-[#DCE5EF] bg-[#F8FBFE] hover:border-[#00C98A] hover:bg-[#ECFDF6] text-[10px] font-semibold text-[#17243D] cursor-pointer"
              >
                Semua ({totalCount})
              </button>
              <button
                type="button"
                onClick={() => applyAllPreset('compact')}
                className="px-2 py-1 rounded-md border border-[#DCE5EF] bg-[#F8FBFE] hover:border-[#00C98A] hover:bg-[#ECFDF6] text-[10px] font-semibold text-[#17243D] cursor-pointer"
              >
                Ringkas (4)
              </button>
            </div>
            <div className="flex items-center gap-1">
              {c.productElements && (
                <button
                  type="button"
                  onClick={() => applyAllPreset('reset')}
                  title="Reset"
                  className="inline-flex items-center gap-1 px-1.5 py-1 rounded-md border border-[#DCE5EF] bg-white hover:bg-[#F8FAFC] text-[10px] font-semibold text-[#51637D] cursor-pointer"
                >
                  <RotateCcw className="w-2.5 h-2.5" />
                  <span>Reset</span>
                </button>
              )}
              {onOpenWaCheckoutCenter && !hideProductsShortcut && (
                <button
                  type="button"
                  onClick={() => onOpenWaCheckoutCenter('produk')}
                  title="Buka tab Produk di Pusat Pesanan"
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-[#CBEFE2] bg-[#ECFDF6] hover:bg-[#D7F7EB] text-[10px] font-bold text-[#008F63] cursor-pointer"
                >
                  <span>Produk</span>
                  <ExternalLink className="w-2.5 h-2.5" />
                </button>
              )}
            </div>
          </div>

          {/* Konek Tipografi (IDEA Style: 1 baris saat Panduan OFF) */}
          <label className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg bg-[#F0F9F6] border border-[#CBEFE2] cursor-pointer">
            <div className="flex items-center gap-1.5 min-w-0">
              <Type className="w-3.5 h-3.5 text-[#00A873] shrink-0" />
              <div className="min-w-0">
                <div className="text-[10.5px] font-bold text-[#17243D]">
                  Konek Tipografi
                </div>
                <div
                  data-guide-desc="true"
                  className="text-[9.5px] text-[#4B635B] leading-tight mt-0.5"
                >
                  Font, ukuran, tebal, miring, rata &amp; warna di tab Desain → Tipografi otomatis berlaku
                </div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={connectTypo}
              onChange={(e) => patchPe({ connectBlockTypography: e.target.checked })}
              className="w-3.5 h-3.5 accent-[#00A873] cursor-pointer shrink-0"
            />
          </label>

          {/* 5 Standard Product Element Groups */}
          <div className="space-y-1.5">
            {PRODUCT_ELEMENT_GROUPS.map((group) => {
              const isOpen = openGroupId === group.id;
              const groupActive = group.items.filter((it) => vis[it.key]).length;
              return (
                <div
                  key={group.id}
                  className="rounded-lg border border-[#DCE5EF] bg-[#FAFBFD] overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenGroupId(isOpen ? '' : group.id)}
                    className="w-full px-2 py-1.5 flex items-center justify-between gap-2 text-left hover:bg-[#F1F6FA] cursor-pointer"
                  >
                    <span className="text-[10.5px] font-bold text-[#17243D] truncate">
                      {group.number}. {group.title}
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
                      <span className="text-[9.5px] font-bold text-[#059669] tabular-nums">
                        {groupActive}/{group.items.length}
                      </span>
                      {isOpen ? (
                        <ChevronDown className="w-3 h-3 text-[#64748B]" />
                      ) : (
                        <ChevronRight className="w-3 h-3 text-[#64748B]" />
                      )}
                    </div>
                  </button>

                  {isOpen && (
                    <div className="px-2 pb-2 pt-1 space-y-1 border-t border-[#E6EEF6] bg-white">
                      {group.items.map((item) => {
                        const isOn = vis[item.key];
                        const defVal = item.defaultField
                          ? pe.defaults?.[item.defaultField] ?? ''
                          : '';
                        const hubShortcut = getOrderHubShortcut(item.key);
                        return (
                          <div
                            key={item.key}
                            className={`rounded-lg border px-2 py-1.5 transition-colors ${
                              isOn
                                ? 'border-[#CBEFE2] bg-[#F7FCFA]'
                                : 'border-[#E6EEF6] bg-[#FAFBFD]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="min-w-0">
                                <div className="text-[10.5px] font-semibold text-[#17243D] leading-tight">
                                  {item.label}
                                </div>
                                <div
                                  data-guide-desc="true"
                                  className="text-[9.5px] text-[#64748B] leading-tight mt-0.5"
                                >
                                  {item.description}
                                </div>
                              </div>
                              <button
                                type="button"
                                role="switch"
                                aria-checked={isOn}
                                aria-label={`Toggle ${item.label}`}
                                onClick={() =>
                                  onChange(buildProductElementTogglePatch(block, item.key, !isOn))
                                }
                                className={`relative inline-flex h-4.5 w-8 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                                  isOn ? 'bg-[#00A873]' : 'bg-[#CBD5E1]'
                                }`}
                              >
                                <span
                                  className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${
                                    isOn ? 'translate-x-4' : 'translate-x-0.5'
                                  }`}
                                />
                              </button>
                            </div>

                            {isOn && (item.defaultField || (hubShortcut && onOpenWaCheckoutCenter)) && (
                              <div className="mt-1.5 pt-1.5 border-t border-[#E2F3EC] space-y-1">
                                {item.defaultField &&
                                  (item.key === 'extraText' ? (
                                    <>
                                      <label className="block text-[9.5px] font-semibold text-[#4B635B]">
                                        Input Teks
                                      </label>
                                      <textarea
                                        rows={2}
                                        value={defVal}
                                        onChange={(e) =>
                                          patchDefault(item.defaultField!, e.target.value)
                                        }
                                        placeholder={item.defaultPlaceholder || 'Tulis teks...'}
                                        className="w-full px-2 py-1 text-[10.5px] rounded-md border border-[#DCE5EF] bg-white text-[#17243D] placeholder:text-[#94A3B8] outline-none focus:border-[#00A873] resize-y"
                                      />
                                    </>
                                  ) : (
                                    <input
                                      type="text"
                                      value={defVal}
                                      onChange={(e) =>
                                        patchDefault(item.defaultField!, e.target.value)
                                      }
                                      placeholder={item.defaultPlaceholder || 'Isi teks...'}
                                      className="w-full px-2 py-1 text-[10.5px] rounded-md border border-[#DCE5EF] bg-white text-[#17243D] placeholder:text-[#94A3B8] outline-none focus:border-[#00A873]"
                                    />
                                  ))}
                                {item.key === 'rating' && (
                                  <input
                                    type="text"
                                    value={pe.defaults?.reviewCountText ?? ''}
                                    onChange={(e) =>
                                      patchDefault('reviewCountText', e.target.value)
                                    }
                                    placeholder="Ulasan / terjual (mis. 120 ulasan)"
                                    className="w-full px-2 py-1 text-[10.5px] rounded-md border border-[#DCE5EF] bg-white text-[#17243D] placeholder:text-[#94A3B8] outline-none focus:border-[#00A873]"
                                  />
                                )}
                                {hubShortcut && onOpenWaCheckoutCenter && (
                                  <button
                                    type="button"
                                    onClick={() => onOpenWaCheckoutCenter(hubShortcut.tab)}
                                    className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#008F63] hover:text-[#006D4B] cursor-pointer"
                                  >
                                    <span>{hubShortcut.label} (Pusat Pesanan)</span>
                                    <ExternalLink className="w-2.5 h-2.5" />
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div
            data-guide-box="true"
            className="flex items-start gap-1.5 px-2 py-1.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-[9.5px] text-[#51637D] leading-snug"
          >
            <Sparkles className="w-3 h-3 text-[#00A873] shrink-0 mt-0.5" />
            <span>
              Aturan {totalCount} elemen ini berlaku universal di semua Blok Produk &amp; Alat. Ubah gaya huruf tiap elemen di panel <strong>Desain → Tipografi</strong>.
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
