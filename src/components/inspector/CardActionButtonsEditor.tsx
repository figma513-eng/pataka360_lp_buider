import { ExternalLink, Layers, MessageCircle, Repeat, ShoppingBag } from 'lucide-react';
import type {
  BlockContent,
  CardActionButtonsConfig,
  CardActionLayoutStyle,
  CardActionSecondaryKind,
  GlobalCartCheckoutConfig,
} from '../../types/builder';
import {
  getBusinessCategoryMeta,
  resolveBlockOrderButton,
  resolveBusinessCategory,
  resolveOrderCanvasButtons,
  resolvePrimaryOrderButton,
  resolveTrackPrimaryButtonDefaults,
} from '../../utils/cartCheckoutCenter';
import { ToggleSwitch } from './InspectorPrimitives';

interface CardActionButtonsEditorProps {
  content: BlockContent;
  cartCheckout?: GlobalCartCheckoutConfig;
  onChange: (patch: Partial<BlockContent>) => void;
  onOpenWaCheckoutCenter?: (tab?: 'wa' | 'checkout' | 'jalur' | 'kapsul' | 'terhubung') => void;
}

const SECONDARY_KIND_OPTIONS: {
  id: CardActionSecondaryKind;
  label: string;
  defaultLabel: string;
}[] = [
  { id: 'whatsapp', label: 'Tanya Admin WA', defaultLabel: 'Tanya Admin' },
  { id: 'detail', label: 'Lihat Detail', defaultLabel: 'Lihat Detail' },
  { id: 'url', label: 'Buka Tautan', defaultLabel: 'Selengkapnya' },
  { id: 'direct_wa', label: 'Pesan Langsung WA', defaultLabel: 'Pesan via WA' },
];

const LAYOUT_OPTIONS: {
  id: CardActionLayoutStyle;
  label: string;
  hint: string;
}[] = [
  { id: 'full', label: '1 Penuh', hint: 'Tombol utama lebar penuh (tombol ke-2 di bawahnya)' },
  { id: 'side_by_side', label: '2 Sejajar', hint: 'Tombol utama & tombol pendamping berdampingan' },
  { id: 'compact', label: 'Ringkas +', hint: 'Tombol kompak hemat ruang di pojok/bawah' },
  { id: 'card_click', label: 'Klik Kartu', hint: 'Seluruh kartu bisa diklik tanpa tombol besar' },
];

export function CardActionButtonsEditor({
  content,
  cartCheckout,
  onChange,
  onOpenWaCheckoutCenter,
}: CardActionButtonsEditorProps) {
  const cfg: CardActionButtonsConfig = content.cardActionButtons ?? {};
  const categoryMeta = getBusinessCategoryMeta(resolveBusinessCategory(cartCheckout));
  const trackDefaults = resolveTrackPrimaryButtonDefaults(cartCheckout);
  const activeOrderButtons = resolveOrderCanvasButtons(cartCheckout).filter((b) => b.enabled);
  const primaryOrderBtn = resolvePrimaryOrderButton(cartCheckout);
  const effectiveOrderBtn = resolveBlockOrderButton(cartCheckout, cfg.orderButtonId);
  const defaultBtnLabel = effectiveOrderBtn?.label?.trim() || trackDefaults.label;

  const primaryEnabled = cfg.primaryEnabled !== false;
  const secondaryEnabled = Boolean(cfg.secondaryEnabled);
  const secondaryKind: CardActionSecondaryKind = cfg.secondaryKind ?? 'whatsapp';
  const layout: CardActionLayoutStyle = cfg.layout ?? 'full';

  const patchCfg = (patch: Partial<CardActionButtonsConfig>) => {
    onChange({
      cardActionButtons: {
        ...cfg,
        ...patch,
      },
    });
  };

  const selectedSecondaryMeta =
    SECONDARY_KIND_OPTIONS.find((opt) => opt.id === secondaryKind) ?? SECONDARY_KIND_OPTIONS[0];

  return (
    <div className="rounded-xl border border-[#DCE5EF] bg-[#F8FBFE] p-3 space-y-3">
      <div className="flex items-start justify-between gap-2 pb-2 border-b border-[#DCE5EF]">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#17243D]">
            <ShoppingBag className="w-3.5 h-3.5 text-[#00A873] shrink-0" />
            <span>Opsi Tombol Kartu</span>
          </div>
          <p data-guide-desc="true" className="text-[11px] text-[#51637D] mt-0.5 leading-snug">
            Terhubung ke Pusat Atur Pesanan (<strong className="text-[#17243D]">{categoryMeta.label}</strong>). Pilih tombol order untuk kartu ini.
          </p>
        </div>
        {onOpenWaCheckoutCenter && (
          <button
            type="button"
            onClick={() => onOpenWaCheckoutCenter('jalur')}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[#00C98A]/40 bg-[#ECFDF6] hover:bg-[#D1FAE5] text-[11px] font-semibold text-[#059669] shrink-0 cursor-pointer"
          >
            <span>Atur Order</span>
            <ExternalLink className="w-2.5 h-2.5" />
          </button>
        )}
      </div>

      {/* Primary Button */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[11px] font-bold text-[#17243D]">Tombol Utama</div>
            <div className="text-[11px] text-[#8FA4BF] truncate">
              Aktif: &ldquo;{defaultBtnLabel}&rdquo;
            </div>
          </div>
          <ToggleSwitch
            checked={primaryEnabled}
            onChange={(val) => patchCfg({ primaryEnabled: val })}
            label="Aktifkan Tombol Utama"
          />
        </div>

        {primaryEnabled && (
          <div className="space-y-2">
            {activeOrderButtons.length > 0 && (
              <div>
                <label className="block text-[11px] font-semibold text-[#51637D] mb-1">
                  Hubungkan ke Tombol Order
                </label>
                <select
                  value={cfg.orderButtonId ?? ''}
                  onChange={(e) => patchCfg({ orderButtonId: e.target.value || undefined })}
                  className="w-full px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A] cursor-pointer"
                >
                  <option value="">
                    Ikuti Tombol Utama ({primaryOrderBtn?.label || defaultBtnLabel})
                  </option>
                  {activeOrderButtons.map((btn) => (
                    <option key={btn.id} value={btn.id}>
                      {btn.label} →{' '}
                      {btn.destination === 'loop_pesanan' ? 'Pop-Up Pesanan' : 'Langsung ke WA'}
                    </option>
                  ))}
                </select>
                {effectiveOrderBtn && (
                  <div className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold">
                    {effectiveOrderBtn.destination === 'loop_pesanan' ? (
                      <span className="inline-flex items-center gap-1 text-[#059669]">
                        <Repeat className="w-3 h-3" />
                        Pop-Up Pesanan → Checkout
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[#17243D]">
                        <MessageCircle className="w-3 h-3" />
                        Langsung ke WA (tanpa Pop-Up Pesanan)
                      </span>
                    )}
                  </div>
                )}
              </div>
            )}

            <div>
              <label className="block text-[11px] font-semibold text-[#51637D] mb-1">
                Label Kustom (Kosong = ikut &ldquo;{defaultBtnLabel}&rdquo;)
              </label>
              <input
                type="text"
                value={cfg.primaryLabel ?? ''}
                onChange={(e) => patchCfg({ primaryLabel: e.target.value })}
                placeholder={defaultBtnLabel}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
              />
            </div>
          </div>
        )}
      </div>

      {/* Secondary Button */}
      <div className="pt-2.5 border-t border-[#DCE5EF] space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[11px] font-bold text-[#17243D] flex items-center gap-1">
              <MessageCircle className="w-3 h-3 text-[#00A873]" />
              <span>Tombol Kedua (Pendamping)</span>
            </div>
            <div className="text-[11px] text-[#8FA4BF]">
              Tambahkan tombol Tanya WA, Lihat Detail, atau Tautan
            </div>
          </div>
          <ToggleSwitch
            checked={secondaryEnabled}
            onChange={(val) =>
              patchCfg({
                secondaryEnabled: val,
                secondaryKind: cfg.secondaryKind ?? 'whatsapp',
                secondaryLabel: cfg.secondaryLabel ?? selectedSecondaryMeta.defaultLabel,
              })
            }
            label="Aktifkan Tombol Pendamping"
          />
        </div>

        {secondaryEnabled && (
          <div className="space-y-2">
            <div>
              <label className="block text-[11px] font-semibold text-[#51637D] mb-1">
                Fungsi Tombol Kedua
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {SECONDARY_KIND_OPTIONS.map((opt) => {
                  const active = secondaryKind === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        patchCfg({
                          secondaryKind: opt.id,
                          secondaryLabel:
                            !cfg.secondaryLabel?.trim() ||
                            SECONDARY_KIND_OPTIONS.some((x) => x.defaultLabel === cfg.secondaryLabel)
                              ? opt.defaultLabel
                              : cfg.secondaryLabel,
                        })
                      }
                      className={`px-2 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer text-left truncate ${
                        active
                          ? 'bg-[#17243D] text-white border-[#17243D]'
                          : 'bg-white text-[#51637D] border-[#DCE5EF] hover:border-[#8FA4BF]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#51637D] mb-1">
                Label Tombol Kedua
              </label>
              <input
                type="text"
                value={cfg.secondaryLabel ?? ''}
                onChange={(e) => patchCfg({ secondaryLabel: e.target.value })}
                placeholder={selectedSecondaryMeta.defaultLabel}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
              />
            </div>

            {secondaryKind === 'url' && (
              <div>
                <label className="block text-[11px] font-semibold text-[#51637D] mb-1">
                  URL Tujuan
                </label>
                <input
                  type="text"
                  value={cfg.secondaryUrl ?? ''}
                  onChange={(e) => patchCfg({ secondaryUrl: e.target.value })}
                  placeholder="https://..."
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
                />
              </div>
            )}

            {(secondaryKind === 'whatsapp' || secondaryKind === 'direct_wa') && (
              <div>
                <label className="block text-[11px] font-semibold text-[#51637D] mb-1">
                  Pesan WA Khusus (Opsional)
                </label>
                <input
                  type="text"
                  value={cfg.secondaryWhatsappMessage ?? ''}
                  onChange={(e) => patchCfg({ secondaryWhatsappMessage: e.target.value })}
                  placeholder="Halo Admin, saya ingin tanya tentang produk ini..."
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
                />
              </div>
            )}
          </div>
        )}
      </div>

      {/* Layout Style */}
      <div className="pt-2.5 border-t border-[#DCE5EF] space-y-1.5">
        <div className="flex items-center gap-1 text-[11px] font-semibold text-[#51637D]">
          <Layers className="w-3 h-3 text-[#00A873]" />
          <span>Tata Letak Tombol di Kartu</span>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {LAYOUT_OPTIONS.map((opt) => {
            const active = layout === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                title={opt.hint}
                onClick={() => patchCfg({ layout: opt.id })}
                className={`px-2 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#17243D] text-white border-[#17243D]'
                    : 'bg-white text-[#51637D] border-[#DCE5EF] hover:border-[#8FA4BF]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
