import { useState } from 'react';
import { Eye, EyeOff, Plus, RotateCcw } from 'lucide-react';
import type {
  ExtraActionButtonConfig,
  ExtraActionButtonKind,
  MultiButtonLayoutMode,
  OrderButtonIconId,
  OrderCanvasButton,
} from '../types/builder';
import { createDefaultExtraActionButton } from '../utils/cardActionResolver';
import {
  ORDER_BUTTON_COLOR_PRESETS,
  ORDER_BUTTON_FG_COLOR_PRESETS,
  ORDER_BUTTON_ICON_OPTIONS,
  OrderButtonIcon,
} from './OrderButtonIcon';

const EXTRA_KIND_OPTIONS: Array<{
  id: ExtraActionButtonKind;
  label: string;
  hint: string;
  defaultLabel: string;
  defaultIcon: OrderButtonIconId;
}> = [
  {
    id: 'order_type',
    label: 'Tipe Order / Keranjang',
    hint: 'Terhubung ke Daftar Tipe Order (Keranjang Pop-Up atau WA Langsung)',
    defaultLabel: 'Pre-Order',
    defaultIcon: 'shopping-cart',
  },
  {
    id: 'whatsapp',
    label: 'Chat WhatsApp',
    hint: 'Buka chat WhatsApp langsung dengan pesan otomatis produk',
    defaultLabel: 'Tanya WA',
    defaultIcon: 'message-circle',
  },
  {
    id: 'detail',
    label: 'Detail Produk',
    hint: 'Buka rincian foto, varian & deskripsi produk',
    defaultLabel: 'Detail',
    defaultIcon: 'eye',
  },
  {
    id: 'url',
    label: 'Buka Tautan (URL)',
    hint: 'Arahkan ke Shopee, Tokopedia, GoFood, Maps, atau web lain',
    defaultLabel: 'Lihat Link',
    defaultIcon: 'external-link',
  },
  {
    id: 'call',
    label: 'Telepon Langsung',
    hint: 'Hubungi nomor telepon/admin secara langsung',
    defaultLabel: 'Telepon',
    defaultIcon: 'phone',
  },
];

const LAYOUT_MODE_OPTIONS: Array<{ id: MultiButtonLayoutMode; label: string }> = [
  { id: 'grid', label: 'Grid Rapi' },
  { id: 'row', label: 'Sejajar' },
  { id: 'stack', label: 'Tumpuk' },
];

export interface MultiButtonConfigPanelProps {
  /** Extra buttons array (slots 2, 3, 4; length 0..3 -> total 1..4 buttons) */
  extraButtons?: ExtraActionButtonConfig[];
  buttonsLayout?: MultiButtonLayoutMode;
  orderButtons: OrderCanvasButton[];
  primaryOrderButtonId?: string;
  /** Compact mode for narrower inspector sidebar */
  compact?: boolean;
  /** Optional title prefix (e.g. "Jumlah Tombol" or "Jumlah Tombol Grup") */
  title?: string;
  onChange: (patch: {
    extraButtons?: ExtraActionButtonConfig[];
    buttonsLayout?: MultiButtonLayoutMode;
  }) => void;
}

/**
 * Shared 1 / 2 / 3 / 4 button configurator used in BOTH:
 * - Pusat Atur Pesanan -> Pasang & Gaya Tombol (per-item & per-group Atur Serentak)
 * - Inspector Panel for Blok Produk & Alat Standalone (cart_button, consult_button, button, universalCart)
 */
export function MultiButtonConfigPanel({
  extraButtons = [],
  buttonsLayout,
  orderButtons,
  primaryOrderButtonId,
  compact = false,
  title = 'Jumlah & Fungsi Tombol (1–4)',
  onChange,
}: MultiButtonConfigPanelProps) {
  const currentCount = Math.min(4, 1 + extraButtons.length) as 1 | 2 | 3 | 4;
  const [activeSlotIdx, setActiveSlotIdx] = useState<number>(0);

  const safeActiveIdx =
    extraButtons.length > 0 ? Math.min(activeSlotIdx, extraButtons.length - 1) : 0;
  const activeExtra = extraButtons[safeActiveIdx];

  const handleSetCount = (targetCount: 1 | 2 | 3 | 4) => {
    const neededExtras = targetCount - 1;
    if (neededExtras <= 0) {
      onChange({ extraButtons: undefined, buttonsLayout: undefined });
      return;
    }
    const next = [...extraButtons.slice(0, neededExtras)];
    const usedIds: string[] = primaryOrderButtonId ? [primaryOrderButtonId] : [];
    for (const ex of next) {
      if (ex.kind === 'order_type' && ex.orderButtonId) usedIds.push(ex.orderButtonId);
    }
    while (next.length < neededExtras) {
      const slot = (next.length + 1) as 1 | 2 | 3;
      const created = createDefaultExtraActionButton(slot, orderButtons, usedIds);
      if (created.kind === 'order_type' && created.orderButtonId) {
        usedIds.push(created.orderButtonId);
      }
      next.push(created);
    }
    setActiveSlotIdx(Math.max(0, next.length - 1));
    onChange({
      extraButtons: next,
      buttonsLayout: buttonsLayout || 'grid',
    });
  };

  const updateSlot = (idx: number, patch: Partial<ExtraActionButtonConfig>) => {
    const next = extraButtons.map((item, i) => (i === idx ? { ...item, ...patch } : item));
    onChange({ extraButtons: next, buttonsLayout: buttonsLayout || 'grid' });
  };

  const iconChoices = ORDER_BUTTON_ICON_OPTIONS.filter((o) => o.id !== 'none');

  return (
    <div className="rounded-lg border border-[#DCE5EF] bg-white p-2.5 space-y-2.5">
      {/* Header + Count Selector (1, 2, 3, 4 Tombol) */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-[10.5px] font-bold text-[#17243D]">{title}</div>
        <div className="inline-flex items-center rounded-lg border border-[#DCE5EF] bg-[#F8FBFE] p-0.5 gap-0.5">
          {([1, 2, 3, 4] as const).map((cnt) => {
            const active = currentCount === cnt;
            return (
              <button
                key={cnt}
                type="button"
                onClick={() => handleSetCount(cnt)}
                className={`px-2 py-1 rounded-md text-[10px] font-bold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#17243D] text-white shadow-2xs'
                    : 'text-[#51637D] hover:bg-white hover:text-[#17243D]'
                }`}
              >
                {cnt} Tombol
              </button>
            );
          })}
        </div>
      </div>

      {/* Layout & Slot Tabs (shown when 2, 3, or 4 buttons active) */}
      {extraButtons.length > 0 && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#EBF1F6]">
            <div className="flex flex-wrap items-center gap-1">
              {extraButtons.map((ex, idx) => {
                const isActive = idx === safeActiveIdx;
                const kindMeta = EXTRA_KIND_OPTIONS.find((k) => k.id === ex.kind);
                return (
                  <button
                    key={ex.id || idx}
                    type="button"
                    onClick={() => setActiveSlotIdx(idx)}
                    className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md border text-[10px] font-semibold transition-colors cursor-pointer ${
                      isActive
                        ? 'border-[#00C98A] bg-[#ECFDF6] text-[#065F46]'
                        : 'border-[#DCE5EF] bg-[#F8FBFE] text-[#51637D] hover:border-[#94A3B8]'
                    } ${!ex.enabled ? 'opacity-55' : ''}`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0 border border-black/10"
                      style={{ backgroundColor: ex.bgColor || '#17243D' }}
                    />
                    <span>Tombol {idx + 2}</span>
                    <span className="text-[9px] opacity-75 truncate max-w-[68px]">
                      · {ex.label?.trim() || kindMeta?.defaultLabel || 'Aksi'}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="inline-flex items-center rounded-md border border-[#DCE5EF] bg-[#F8FBFE] p-0.5 gap-0.5">
              {LAYOUT_MODE_OPTIONS.map((lm) => {
                const active = (buttonsLayout || 'grid') === lm.id;
                return (
                  <button
                    key={lm.id}
                    type="button"
                    onClick={() => onChange({ extraButtons, buttonsLayout: lm.id })}
                    className={`px-1.5 py-0.5 rounded text-[9.5px] font-semibold cursor-pointer transition-colors ${
                      active ? 'bg-[#059669] text-white' : 'text-[#51637D] hover:text-[#17243D]'
                    }`}
                  >
                    {lm.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Extra Button Slot Editor */}
          {activeExtra && (
            <div className="rounded-lg border border-[#DCE5EF] bg-[#F8FBFE] p-2.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="text-[10.5px] font-bold text-[#17243D]">
                    Atur Tombol {safeActiveIdx + 2}
                  </span>
                  <span
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9.5px] font-bold shadow-2xs"
                    style={{
                      backgroundColor: activeExtra.bgColor || '#17243D',
                      color: activeExtra.textColor || '#FFFFFF',
                    }}
                  >
                    {activeExtra.icon !== 'none' && (
                      <OrderButtonIcon
                        icon={activeExtra.icon || 'message-circle'}
                        className="w-2.5 h-2.5"
                        style={{ color: activeExtra.iconColor || activeExtra.textColor || '#FFFFFF' }}
                      />
                    )}
                    {!activeExtra.iconOnly && (
                      <span className="truncate max-w-[90px]">
                        {activeExtra.label?.trim() || `Tombol ${safeActiveIdx + 2}`}
                      </span>
                    )}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => updateSlot(safeActiveIdx, { enabled: !activeExtra.enabled })}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-semibold cursor-pointer transition-colors ${
                    activeExtra.enabled
                      ? 'border-[#A7F3D0] bg-[#ECFDF6] text-[#059669]'
                      : 'border-[#DCE5EF] bg-white text-[#64748B]'
                  }`}
                >
                  {activeExtra.enabled ? (
                    <>
                      <Eye className="w-3 h-3" />
                      <span>Tampil</span>
                    </>
                  ) : (
                    <>
                      <EyeOff className="w-3 h-3" />
                      <span>Sembunyi</span>
                    </>
                  )}
                </button>
              </div>

              {/* Fungsi Tombol */}
              <div className={`grid ${compact ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'} gap-2`}>
                <div className="space-y-1">
                  <label className="block text-[10px] font-semibold text-[#5B708B]">
                    Fungsi Tombol {safeActiveIdx + 2}
                  </label>
                  <select
                    value={activeExtra.kind}
                    onChange={(e) => {
                      const nextKind = e.target.value as ExtraActionButtonKind;
                      const meta = EXTRA_KIND_OPTIONS.find((k) => k.id === nextKind);
                      if (nextKind === 'order_type') {
                        const firstOrder =
                          orderButtons.find(
                            (b) => b.enabled && b.id !== primaryOrderButtonId
                          ) || orderButtons.find((b) => b.enabled);
                        updateSlot(safeActiveIdx, {
                          kind: nextKind,
                          orderButtonId: firstOrder?.id,
                          label: firstOrder?.label || meta?.defaultLabel,
                          icon:
                            firstOrder?.destination === 'direct_wa'
                              ? 'message-circle'
                              : 'shopping-cart',
                        });
                      } else {
                        updateSlot(safeActiveIdx, {
                          kind: nextKind,
                          label: meta?.defaultLabel,
                          icon: meta?.defaultIcon,
                        });
                      }
                    }}
                    className="w-full h-7 px-2 rounded-md border border-[#DCE5EF] bg-white text-[11px] font-semibold text-[#17243D] outline-none focus:border-[#00C98A]"
                  >
                    {EXTRA_KIND_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Target sesuai Fungsi */}
                {activeExtra.kind === 'order_type' && (
                  <div className="space-y-1">
                    <label className="block text-[10px] font-semibold text-[#5B708B]">
                      Hubungkan Tipe Order / Keranjang
                    </label>
                    <select
                      value={activeExtra.orderButtonId || ''}
                      onChange={(e) => {
                        const chosen = orderButtons.find((b) => b.id === e.target.value);
                        updateSlot(safeActiveIdx, {
                          orderButtonId: e.target.value || undefined,
                          ...(chosen ? { label: chosen.label } : {}),
                        });
                      }}
                      className="w-full h-7 px-2 rounded-md border border-[#DCE5EF] bg-white text-[11px] font-semibold text-[#17243D] outline-none focus:border-[#00C98A]"
                    >
                      {orderButtons
                        .filter((b) => b.enabled)
                        .map((ob) => (
                          <option key={ob.id} value={ob.id}>
                            {ob.label} ({ob.destination === 'direct_wa' ? 'WA Langsung' : 'Keranjang Pop-Up'})
                          </option>
                        ))}
                    </select>
                  </div>
                )}

                {activeExtra.kind === 'url' && (
                  <div className="space-y-1">
                    <label className="block text-[10px] font-semibold text-[#5B708B]">
                      URL Tujuan (Shopee / Maps / Web)
                    </label>
                    <input
                      type="url"
                      value={activeExtra.url || ''}
                      onChange={(e) => updateSlot(safeActiveIdx, { url: e.target.value })}
                      placeholder="https://shopee.co.id/..."
                      className="w-full h-7 px-2 rounded-md border border-[#DCE5EF] bg-white text-[11px] text-[#17243D] outline-none focus:border-[#00C98A]"
                    />
                  </div>
                )}

                {activeExtra.kind === 'whatsapp' && (
                  <div className="space-y-1">
                    <label className="block text-[10px] font-semibold text-[#5B708B]">
                      Pesan WA Khusus (Opsional)
                    </label>
                    <input
                      type="text"
                      value={activeExtra.waMessage || ''}
                      onChange={(e) => updateSlot(safeActiveIdx, { waMessage: e.target.value })}
                      placeholder="Halo, saya ingin tanya tentang {produk}..."
                      className="w-full h-7 px-2 rounded-md border border-[#DCE5EF] bg-white text-[11px] text-[#17243D] outline-none focus:border-[#00C98A]"
                    />
                  </div>
                )}

                {activeExtra.kind === 'call' && (
                  <div className="space-y-1">
                    <label className="block text-[10px] font-semibold text-[#5B708B]">
                      Nomor Telepon (Kosong = WA Utama)
                    </label>
                    <input
                      type="tel"
                      value={activeExtra.phone || ''}
                      onChange={(e) => updateSlot(safeActiveIdx, { phone: e.target.value })}
                      placeholder="081234567890"
                      className="w-full h-7 px-2 rounded-md border border-[#DCE5EF] bg-white text-[11px] text-[#17243D] outline-none focus:border-[#00C98A]"
                    />
                  </div>
                )}

                {activeExtra.kind === 'detail' && (
                  <div className="flex items-end">
                    <div className="text-[10px] text-[#5B708B] bg-white border border-[#DCE5EF] rounded-md px-2 py-1.5 w-full">
                      Klik tombol ini otomatis membuka halaman/pop-up detail produk.
                    </div>
                  </div>
                )}
              </div>

              {/* Tampilan Mode & Label */}
              <div className={`grid ${compact ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'} gap-2`}>
                <div className="space-y-1">
                  <label className="block text-[10px] font-semibold text-[#5B708B]">
                    Mode Tampilan
                  </label>
                  <div className="grid grid-cols-3 gap-1">
                    {(
                      [
                        { id: 'icon_text', label: 'Ikon+Teks' },
                        { id: 'icon_only', label: 'Ikon Saja' },
                        { id: 'text_only', label: 'Teks Saja' },
                      ] as const
                    ).map((m) => {
                      const curMode = activeExtra.iconOnly
                        ? 'icon_only'
                        : activeExtra.icon === 'none'
                        ? 'text_only'
                        : 'icon_text';
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => {
                            if (m.id === 'icon_only') {
                              updateSlot(safeActiveIdx, {
                                iconOnly: true,
                                icon:
                                  !activeExtra.icon || activeExtra.icon === 'none'
                                    ? 'message-circle'
                                    : activeExtra.icon,
                              });
                            } else if (m.id === 'text_only') {
                              updateSlot(safeActiveIdx, { iconOnly: false, icon: 'none' });
                            } else {
                              updateSlot(safeActiveIdx, {
                                iconOnly: false,
                                icon:
                                  !activeExtra.icon || activeExtra.icon === 'none'
                                    ? 'shopping-cart'
                                    : activeExtra.icon,
                              });
                            }
                          }}
                          className={`px-1.5 py-1 rounded border text-[9.5px] font-semibold cursor-pointer ${
                            curMode === m.id
                              ? 'bg-[#17243D] text-white border-[#17243D]'
                              : 'bg-white text-[#51637D] border-[#DCE5EF]'
                          }`}
                        >
                          {m.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {!activeExtra.iconOnly && (
                  <div className="space-y-1">
                    <label className="block text-[10px] font-semibold text-[#5B708B]">
                      Teks Tombol {safeActiveIdx + 2}
                    </label>
                    <input
                      type="text"
                      value={activeExtra.label || ''}
                      onChange={(e) => updateSlot(safeActiveIdx, { label: e.target.value })}
                      placeholder={`Label Tombol ${safeActiveIdx + 2}...`}
                      className="w-full h-7 px-2 rounded-md border border-[#DCE5EF] bg-white text-[11px] text-[#17243D] outline-none focus:border-[#00C98A]"
                    />
                  </div>
                )}
              </div>

              {/* Ikon */}
              {activeExtra.icon !== 'none' && (
                <div className="flex flex-wrap items-center gap-1">
                  {iconChoices.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      title={opt.label}
                      onClick={() => updateSlot(safeActiveIdx, { icon: opt.id })}
                      className={`w-6 h-6 rounded border inline-flex items-center justify-center cursor-pointer transition-colors ${
                        activeExtra.icon === opt.id
                          ? 'border-[#00C98A] bg-[#ECFDF6] text-[#059669]'
                          : 'border-[#DCE5EF] bg-white text-[#51637D] hover:border-[#8FA4BF]'
                      }`}
                    >
                      <OrderButtonIcon icon={opt.id} className="w-3 h-3" />
                    </button>
                  ))}
                </div>
              )}

              {/* Warna Tombol & Warna Ikon/Teks */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="flex items-center gap-1.5 flex-wrap bg-white rounded-md border border-[#DCE5EF] px-2 py-1.5">
                  <span className="text-[9.5px] font-semibold text-[#5B708B] mr-1">Warna:</span>
                  <input
                    type="color"
                    value={activeExtra.bgColor || '#17243D'}
                    onChange={(e) => updateSlot(safeActiveIdx, { bgColor: e.target.value })}
                    className="w-5 h-5 rounded border border-[#DCE5EF] bg-white cursor-pointer"
                  />
                  {ORDER_BUTTON_COLOR_PRESETS.map((p) => (
                    <button
                      key={p.hex}
                      type="button"
                      title={p.label}
                      onClick={() => updateSlot(safeActiveIdx, { bgColor: p.hex })}
                      style={{ backgroundColor: p.hex }}
                      className="w-4 h-4 rounded-full border border-black/15 cursor-pointer hover:scale-110 transition-transform"
                    />
                  ))}
                </div>
                <div className="flex items-center gap-1.5 flex-wrap bg-white rounded-md border border-[#DCE5EF] px-2 py-1.5">
                  <span className="text-[9.5px] font-semibold text-[#5B708B] mr-1">Teks/Ikon:</span>
                  <input
                    type="color"
                    value={activeExtra.textColor || '#FFFFFF'}
                    onChange={(e) =>
                      updateSlot(safeActiveIdx, {
                        textColor: e.target.value,
                        iconColor: e.target.value,
                      })
                    }
                    className="w-5 h-5 rounded border border-[#DCE5EF] bg-white cursor-pointer"
                  />
                  {ORDER_BUTTON_FG_COLOR_PRESETS.slice(0, 5).map((p) => (
                    <button
                      key={p.hex}
                      type="button"
                      title={p.label}
                      onClick={() =>
                        updateSlot(safeActiveIdx, { textColor: p.hex, iconColor: p.hex })
                      }
                      style={{ backgroundColor: p.hex }}
                      className="w-4 h-4 rounded-full border border-black/15 cursor-pointer hover:scale-110 transition-transform"
                    />
                  ))}
                </div>
              </div>

              {extraButtons.length < 3 && (
                <div className="flex items-center justify-between pt-1 border-t border-[#E6EEF6]">
                  <button
                    type="button"
                    onClick={() => handleSetCount((currentCount + 1) as 2 | 3 | 4)}
                    className="inline-flex items-center gap-1 text-[10px] font-bold text-[#059669] hover:underline cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Tambah Tombol {currentCount + 1}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSetCount(1)}
                    className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#64748B] hover:text-[#DC2626] cursor-pointer"
                  >
                    <RotateCcw className="w-2.5 h-2.5" />
                    <span>Kembali 1 Tombol</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
