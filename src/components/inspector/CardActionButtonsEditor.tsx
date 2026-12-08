import { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Layers,
  MessageCircle,
  Palette,
  Plus,
  Repeat,
  RotateCcw,
  ShoppingBag,
} from 'lucide-react';
import type {
  BlockContent,
  CardActionButtonsConfig,
  CardActionLayoutStyle,
  CardActionSecondaryKind,
  GlobalCartCheckoutConfig,
  ItemOrderButtonStyle,
  OrderButtonDestination,
  OrderButtonIconId,
  PageTheme,
} from '../../types/builder';
import {
  getBusinessCategoryMeta,
  resolveBlockOrderButton,
  resolveBusinessCategory,
  resolveOrderCanvasButtons,
  resolvePrimaryOrderButton,
  resolveTrackPrimaryButtonDefaults,
} from '../../utils/cartCheckoutCenter';
import {
  appendOrderCanvasButton,
  resolveCenterDefaultButtonStyle,
} from '../../utils/cardActionResolver';
import { OrderButtonIcon } from '../OrderButtonIcon';
import { CardButtonPositionPicker } from '../CardButtonPositionPicker';
import { MultiButtonConfigPanel } from '../MultiButtonConfigPanel';
import { ToggleSwitch } from './InspectorPrimitives';

interface CardActionButtonsEditorProps {
  content: BlockContent;
  theme?: PageTheme;
  cartCheckout?: GlobalCartCheckoutConfig;
  onChange: (patch: Partial<BlockContent>) => void;
  onUpdateCartCheckout?: (
    updater: (prev: GlobalCartCheckoutConfig) => GlobalCartCheckoutConfig
  ) => void;
  onOpenWaCheckoutCenter?: (tab?: 'wa' | 'checkout' | 'jalur' | 'kapsul' | 'terhubung') => void;
}

const SECONDARY_MODE_OPTIONS: {
  id: 'order_type' | 'detail' | 'url';
  label: string;
  defaultLabel: string;
}[] = [
  { id: 'order_type', label: 'Tipe Pesanan', defaultLabel: 'Tanya Admin' },
  { id: 'detail', label: 'Lihat Detail', defaultLabel: 'Lihat Detail' },
  { id: 'url', label: 'Buka Tautan', defaultLabel: 'Selengkapnya' },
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

const ICON_CHOICES: { id: OrderButtonIconId; label: string }[] = [
  { id: 'shopping-bag', label: 'Tas' },
  { id: 'shopping-cart', label: 'Keranjang' },
  { id: 'message-circle', label: 'WA' },
  { id: 'utensils', label: 'Menu' },
  { id: 'package', label: 'Paket' },
  { id: 'calendar', label: 'Jadwal' },
  { id: 'zap', label: 'Cepat' },
  { id: 'plus', label: 'Tambah' },
  { id: 'none', label: 'Tanpa' },
];

function InlineNewOrderTypeForm({
  onCancel,
  onCreate,
}: {
  onCancel: () => void;
  onCreate: (label: string, destination: OrderButtonDestination) => void;
}) {
  const [label, setLabel] = useState('');
  const [destination, setDestination] = useState<OrderButtonDestination>('loop_pesanan');

  return (
    <div className="p-2.5 rounded-lg border border-[#00C98A]/50 bg-[#ECFDF6] space-y-2">
      <div className="text-[11px] font-bold text-[#065F46]">
        + Tambah ke Tipe dan Aksi Pesanan
      </div>
      <input
        type="text"
        value={label}
        onChange={(e) => setLabel(e.target.value)}
        placeholder="Contoh: Pre-Order, Booking VIP, Tanya Reseller"
        className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#A7F3D0] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
      />
      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={() => setDestination('loop_pesanan')}
          className={`px-2 py-1.5 rounded-lg text-[10.5px] font-semibold border cursor-pointer ${
            destination === 'loop_pesanan'
              ? 'bg-[#059669] text-white border-[#059669]'
              : 'bg-white text-[#334155] border-[#DCE5EF]'
          }`}
        >
          Pop-Up Pesanan
        </button>
        <button
          type="button"
          onClick={() => setDestination('direct_wa')}
          className={`px-2 py-1.5 rounded-lg text-[10.5px] font-semibold border cursor-pointer ${
            destination === 'direct_wa'
              ? 'bg-[#17243D] text-white border-[#17243D]'
              : 'bg-white text-[#334155] border-[#DCE5EF]'
          }`}
        >
          Langsung ke WA
        </button>
      </div>
      <div className="flex items-center justify-end gap-1.5">
        <button
          type="button"
          onClick={onCancel}
          className="px-2 py-1 rounded-md text-[11px] font-semibold text-[#64748B] hover:bg-white cursor-pointer"
        >
          Batal
        </button>
        <button
          type="button"
          disabled={!label.trim()}
          onClick={() => {
            if (!label.trim()) return;
            onCreate(label.trim(), destination);
          }}
          className="px-2.5 py-1 rounded-md text-[11px] font-bold bg-[#059669] text-white disabled:opacity-45 cursor-pointer"
        >
          Simpan &amp; Hubungkan
        </button>
      </div>
    </div>
  );
}

function ManualButtonStyleEditor({
  override,
  defaultBg,
  defaultIcon,
  onChange,
  onReset,
}: {
  override?: ItemOrderButtonStyle;
  defaultBg: string;
  defaultIcon: OrderButtonIconId;
  onChange: (next: ItemOrderButtonStyle) => void;
  onReset: () => void;
}) {
  const hasCustom = Boolean(
    override?.bgColor ||
      override?.icon ||
      override?.textColor ||
      override?.iconOnly ||
      override?.paddingX !== undefined ||
      override?.paddingY !== undefined
  );
  const currentBg = override?.bgColor || defaultBg;
  const currentIcon: OrderButtonIconId = override?.icon ?? defaultIcon;
  const displayMode: 'icon_text' | 'icon_only' | 'text_only' = override?.iconOnly
    ? 'icon_only'
    : currentIcon === 'none'
    ? 'text_only'
    : 'icon_text';

  return (
    <div className="p-2 rounded-lg bg-white border border-[#DCE5EF] space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10.5px] font-semibold text-[#51637D]">
          {hasCustom ? 'Warna & Ikon Manual' : 'Mengikuti Default Pusat'}
        </span>
        {hasCustom && (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-[#059669] hover:underline cursor-pointer"
          >
            <RotateCcw className="w-2.5 h-2.5" />
            <span>Reset Default</span>
          </button>
        )}
      </div>
      <div className="grid grid-cols-3 gap-1">
        {(
          [
            { id: 'icon_text', label: 'Ikon + Teks' },
            { id: 'icon_only', label: 'Hanya Ikon' },
            { id: 'text_only', label: 'Teks Saja' },
          ] as const
        ).map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => {
              if (m.id === 'icon_only') {
                onChange({
                  ...(override ?? {}),
                  iconOnly: true,
                  icon: currentIcon === 'none' ? defaultIcon : currentIcon,
                });
              } else if (m.id === 'text_only') {
                onChange({
                  ...(override ?? {}),
                  iconOnly: false,
                  icon: 'none',
                });
              } else {
                onChange({
                  ...(override ?? {}),
                  iconOnly: false,
                  icon: currentIcon === 'none' ? defaultIcon : currentIcon,
                });
              }
            }}
            className={`px-1.5 py-1 rounded-md border text-[10px] font-semibold cursor-pointer transition-colors ${
              displayMode === m.id
                ? 'bg-[#17243D] text-white border-[#17243D]'
                : 'bg-[#F8FAFC] text-[#51637D] border-[#DCE5EF] hover:border-[#8FA4BF]'
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-2">
        <label className="text-[10.5px] font-medium text-[#51637D] shrink-0">Warna</label>
        <input
          type="color"
          value={/^#[0-9a-fA-F]{6}$/.test(currentBg) ? currentBg : '#059669'}
          onChange={(e) => onChange({ ...(override ?? {}), bgColor: e.target.value })}
          className="w-8 h-6 rounded border border-[#DCE5EF] p-0.5 cursor-pointer bg-white"
        />
        <span className="text-[10.5px] font-mono text-[#64748B]">{currentBg}</span>
      </div>
      {displayMode !== 'text_only' && (
        <div>
          <div className="text-[10.5px] font-medium text-[#51637D] mb-1">Ikon</div>
          <div className="flex flex-wrap gap-1">
            {ICON_CHOICES.filter((ic) => ic.id !== 'none').map((ic) => {
              const active = currentIcon === ic.id;
              return (
                <button
                  key={ic.id}
                  type="button"
                  title={ic.label}
                  onClick={() => onChange({ ...(override ?? {}), icon: ic.id })}
                  className={`px-1.5 py-1 rounded-md border text-[10px] font-semibold inline-flex items-center gap-1 cursor-pointer ${
                    active
                      ? 'bg-[#17243D] text-white border-[#17243D]'
                      : 'bg-[#F8FAFC] text-[#475569] border-[#DCE5EF] hover:border-[#8FA4BF]'
                  }`}
                >
                  <OrderButtonIcon
                    icon={ic.id}
                    color={active ? '#FFFFFF' : '#475569'}
                    size={11}
                  />
                  <span>{ic.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
      <div className="pt-1.5 border-t border-[#EEF3F8] space-y-1.5">
        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-0.5">
            <div className="flex items-center justify-between text-[10px] text-[#51637D]">
              <span>Kiri / Kanan</span>
              <span className="font-mono font-semibold text-[#17243D]">
                {override?.paddingX !== undefined ? `${override.paddingX}px` : 'Auto'}
              </span>
            </div>
            <input
              type="range"
              min={4}
              max={72}
              step={1}
              value={override?.paddingX ?? 20}
              onChange={(e) =>
                onChange({ ...(override ?? {}), paddingX: Number(e.target.value) })
              }
              className="w-full h-1.5 accent-[#059669] cursor-pointer"
            />
          </div>
          <div className="space-y-0.5">
            <div className="flex items-center justify-between text-[10px] text-[#51637D]">
              <span>Atas / Bawah</span>
              <span className="font-mono font-semibold text-[#17243D]">
                {override?.paddingY !== undefined ? `${override.paddingY}px` : 'Auto'}
              </span>
            </div>
            <input
              type="range"
              min={2}
              max={24}
              step={1}
              value={override?.paddingY ?? 9}
              onChange={(e) =>
                onChange({ ...(override ?? {}), paddingY: Number(e.target.value) })
              }
              className="w-full h-1.5 accent-[#059669] cursor-pointer"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export function CardActionButtonsEditor({
  content,
  theme,
  cartCheckout,
  onChange,
  onUpdateCartCheckout,
  onOpenWaCheckoutCenter,
}: CardActionButtonsEditorProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [addingFor, setAddingFor] = useState<'primary' | 'secondary' | null>(null);
  const [showPrimaryStyle, setShowPrimaryStyle] = useState(false);
  const [showSecondaryStyle, setShowSecondaryStyle] = useState(false);

  const cfg: CardActionButtonsConfig = content.cardActionButtons ?? {};
  const categoryMeta = getBusinessCategoryMeta(resolveBusinessCategory(cartCheckout));
  const trackDefaults = resolveTrackPrimaryButtonDefaults(cartCheckout);
  const activeOrderButtons = resolveOrderCanvasButtons(cartCheckout).filter((b) => b.enabled);
  const primaryOrderBtn = resolvePrimaryOrderButton(cartCheckout);
  const effectivePrimaryBtn = resolveBlockOrderButton(cartCheckout, cfg.orderButtonId);
  const defaultBtnLabel = effectivePrimaryBtn?.label?.trim() || trackDefaults.label;

  const fallbackTheme: PageTheme = theme ?? {
    id: 'default',
    name: 'Default',
    canvasBg: '#F8FAFC',
    cardBg: '#FFFFFF',
    textColor: '#0F172A',
    accentColor: '#059669',
    borderColor: '#E2E8F0',
    fontFamily: 'Inter',
  };
  const centerDefaultStyle = resolveCenterDefaultButtonStyle(cartCheckout, fallbackTheme);

  const primaryEnabled = cfg.primaryEnabled !== false;
  const secondaryEnabled = Boolean(cfg.secondaryEnabled);
  const rawSecondaryKind: CardActionSecondaryKind = cfg.secondaryKind ?? 'order_type';
  const secondaryMode: 'order_type' | 'detail' | 'url' =
    rawSecondaryKind === 'detail'
      ? 'detail'
      : rawSecondaryKind === 'url'
      ? 'url'
      : 'order_type';
  const effectiveSecondaryBtn =
    secondaryMode === 'order_type'
      ? resolveBlockOrderButton(cartCheckout, cfg.secondaryOrderButtonId)
      : null;
  const layout: CardActionLayoutStyle = cfg.layout ?? 'full';

  const patchCfg = (patch: Partial<CardActionButtonsConfig>) => {
    const nextCfg: CardActionButtonsConfig = {
      ...cfg,
      ...patch,
    };
    const nextContentPatch: Partial<BlockContent> = {
      cardActionButtons: nextCfg,
    };
    if (Array.isArray(content.hiddenSubLayers) && content.hiddenSubLayers.length > 0) {
      let nextHidden = content.hiddenSubLayers;
      if (patch.primaryEnabled === true) {
        nextHidden = nextHidden.filter(
          (id) => !['pbr_cart_action', 'fhs_cart', 'css_cart', 'fps_cart'].includes(id)
        );
      }
      if (patch.secondaryEnabled === true) {
        nextHidden = nextHidden.filter(
          (id) =>
            !['pbr_admin_cta', 'ibs_admin_cta', 'fhs_admin_cta', 'css_admin_cta', 'fps_admin_cta'].includes(
              id
            )
        );
      }
      if (nextHidden.length !== content.hiddenSubLayers.length) {
        nextContentPatch.hiddenSubLayers = nextHidden;
      }
    }
    onChange(nextContentPatch);
  };

  const handleCreateOrderType = (
    target: 'primary' | 'secondary',
    label: string,
    destination: OrderButtonDestination
  ) => {
    if (!onUpdateCartCheckout) return;
    let createdId = '';
    onUpdateCartCheckout((prev) => {
      const { nextCheckout, created } = appendOrderCanvasButton(prev, {
        label,
        destination,
      });
      createdId = created.id;
      return nextCheckout;
    });
    if (createdId) {
      if (target === 'primary') {
        patchCfg({
          primaryEnabled: true,
          orderButtonId: createdId,
          primaryLabel: '',
        });
      } else {
        patchCfg({
          secondaryEnabled: true,
          secondaryKind: 'order_type',
          secondaryOrderButtonId: createdId,
          secondaryLabel: '',
        });
      }
    }
    setAddingFor(null);
  };

  return (
    <div className="rounded-xl border border-[#DCE5EF] bg-[#F8FBFE] overflow-hidden">
      <div className="flex items-center justify-between gap-2 px-3 py-2.5">
        <button
          type="button"
          onClick={() => setIsExpanded((prev) => !prev)}
          aria-expanded={isExpanded}
          className="flex-1 min-w-0 flex items-center gap-2 text-left cursor-pointer group"
        >
          <ShoppingBag className="w-3.5 h-3.5 text-[#00A873] shrink-0" />
          <div className="min-w-0 flex-1">
            <div className="text-xs font-bold text-[#17243D] truncate group-hover:text-[#059669] transition-colors">
              Opsi Tombol Kartu
            </div>
            {!isExpanded && (
              <div className="text-[10.5px] text-[#64748B] truncate leading-tight mt-0.5">
                {primaryEnabled
                  ? cfg.primaryLabel?.trim() || defaultBtnLabel
                  : 'Tombol utama nonaktif'}
                {secondaryEnabled ? ' + Pendamping' : ''}
              </div>
            )}
          </div>
        </button>

        <div className="flex items-center gap-1.5 shrink-0">
          {onOpenWaCheckoutCenter && (
            <button
              type="button"
              onClick={() => onOpenWaCheckoutCenter('jalur')}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[#00C98A]/40 bg-[#ECFDF6] hover:bg-[#D1FAE5] text-[10.5px] font-semibold text-[#059669] shrink-0 cursor-pointer"
            >
              <span>Atur Order</span>
              <ExternalLink className="w-2.5 h-2.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setIsExpanded((prev) => !prev)}
            aria-label={isExpanded ? 'Tutup Opsi Tombol Kartu' : 'Buka Opsi Tombol Kartu'}
            className="inline-flex items-center justify-center w-6 h-6 rounded-md border border-[#DCE5EF] bg-white hover:border-[#00C98A] text-[#51637D] hover:text-[#17243D] transition-colors cursor-pointer"
          >
            {isExpanded ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </div>

      {isExpanded && (
        <div className="px-3 pb-3 pt-2.5 border-t border-[#DCE5EF] space-y-3">
          <p data-guide-desc="true" className="text-[11px] text-[#51637D] leading-snug">
            Terkoneksi ke <strong className="text-[#17243D]">Tipe &amp; Aksi Pesanan</strong> ({categoryMeta.label}).
          </p>

      {/* Primary Button */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[11px] font-bold text-[#17243D]">Tombol Utama</div>
            <div className="text-[11px] text-[#8FA4BF] truncate">
              Aktif: &ldquo;{cfg.primaryLabel?.trim() || defaultBtnLabel}&rdquo;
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
            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <label className="text-[11px] font-semibold text-[#51637D]">
                  Tipe &amp; Aksi Pesanan
                </label>
                {onUpdateCartCheckout && (
                  <button
                    type="button"
                    onClick={() => setAddingFor(addingFor === 'primary' ? null : 'primary')}
                    className="inline-flex items-center gap-0.5 text-[10.5px] font-bold text-[#059669] hover:underline cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Tipe Baru</span>
                  </button>
                )}
              </div>
              <select
                value={cfg.orderButtonId ?? ''}
                onChange={(e) => patchCfg({ orderButtonId: e.target.value || undefined })}
                className="w-full px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A] cursor-pointer"
              >
                <option value="">
                  Ikuti Tipe Utama ({primaryOrderBtn?.label || defaultBtnLabel})
                </option>
                {activeOrderButtons.map((btn) => (
                  <option key={btn.id} value={btn.id}>
                    {btn.label} →{' '}
                    {btn.destination === 'loop_pesanan' ? 'Pop-Up Pesanan' : 'Langsung ke WA'}
                  </option>
                ))}
              </select>
              {effectivePrimaryBtn && (
                <div className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold">
                  {effectivePrimaryBtn.destination === 'loop_pesanan' ? (
                    <span className="inline-flex items-center gap-1 text-[#059669]">
                      <Repeat className="w-3 h-3" />
                      Pop-Up Pesanan → Checkout
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[#17243D]">
                      <MessageCircle className="w-3 h-3" />
                      Langsung ke WA
                    </span>
                  )}
                </div>
              )}
            </div>

            {addingFor === 'primary' && (
              <InlineNewOrderTypeForm
                onCancel={() => setAddingFor(null)}
                onCreate={(lbl, dest) => handleCreateOrderType('primary', lbl, dest)}
              />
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

            <button
              type="button"
              onClick={() => setShowPrimaryStyle((v) => !v)}
              className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-[#51637D] hover:text-[#17243D] cursor-pointer"
            >
              <Palette className="w-3 h-3 text-[#00A873]" />
              <span>
                {showPrimaryStyle ? 'Tutup Edit Warna & Ikon' : 'Edit Warna & Ikon Manual'}
              </span>
              {Boolean(cfg.primaryStyleOverride?.bgColor || cfg.primaryStyleOverride?.icon) && (
                <span className="px-1.5 py-0.2 rounded bg-[#ECFDF6] text-[#059669] text-[9.5px] font-bold">
                  Kustom
                </span>
              )}
            </button>
            {showPrimaryStyle && (
              <ManualButtonStyleEditor
                override={cfg.primaryStyleOverride}
                defaultBg={centerDefaultStyle.bgColor}
                defaultIcon={
                  effectivePrimaryBtn?.destination === 'direct_wa'
                    ? 'message-circle'
                    : centerDefaultStyle.icon
                }
                onChange={(next) => patchCfg({ primaryStyleOverride: next })}
                onReset={() => patchCfg({ primaryStyleOverride: undefined })}
              />
            )}
          </div>
        )}
      </div>

      {/* Secondary Button (2-Way Synced with Tipe & Aksi Pesanan) */}
      <div className="pt-2.5 border-t border-[#DCE5EF] space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[11px] font-bold text-[#17243D] flex items-center gap-1">
              <MessageCircle className="w-3 h-3 text-[#00A873]" />
              <span>Tombol Kedua (Pendamping)</span>
            </div>
            <div className="text-[11px] text-[#8FA4BF]">
              Pilih Tipe Pesanan (atau buat baru) / Detail / Tautan
            </div>
          </div>
          <ToggleSwitch
            checked={secondaryEnabled}
            onChange={(val) =>
              patchCfg({
                secondaryEnabled: val,
                secondaryKind: cfg.secondaryKind ?? 'order_type',
              })
            }
            label="Aktifkan Tombol Pendamping"
          />
        </div>

        {secondaryEnabled && (
          <div className="space-y-2">
            <div>
              <label className="block text-[11px] font-semibold text-[#51637D] mb-1">
                Jenis Tombol Pendamping
              </label>
              <div className="grid grid-cols-3 gap-1">
                {SECONDARY_MODE_OPTIONS.map((opt) => {
                  const active = secondaryMode === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        patchCfg({
                          secondaryKind: opt.id,
                          ...(opt.id !== 'order_type'
                            ? {
                                secondaryLabel:
                                  !cfg.secondaryLabel?.trim() ||
                                  SECONDARY_MODE_OPTIONS.some(
                                    (x) => x.defaultLabel === cfg.secondaryLabel
                                  )
                                    ? opt.defaultLabel
                                    : cfg.secondaryLabel,
                              }
                            : {}),
                        })
                      }
                      className={`px-2 py-1.5 rounded-lg text-[10.5px] font-semibold border transition-colors cursor-pointer text-center truncate ${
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

            {secondaryMode === 'order_type' && (
              <div className="space-y-2">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label className="text-[11px] font-semibold text-[#51637D]">
                      Pilih dari Tipe &amp; Aksi Pesanan
                    </label>
                    {onUpdateCartCheckout && (
                      <button
                        type="button"
                        onClick={() =>
                          setAddingFor(addingFor === 'secondary' ? null : 'secondary')
                        }
                        className="inline-flex items-center gap-0.5 text-[10.5px] font-bold text-[#059669] hover:underline cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                        <span>Tambah Tipe Baru</span>
                      </button>
                    )}
                  </div>
                  <select
                    value={cfg.secondaryOrderButtonId ?? ''}
                    onChange={(e) =>
                      patchCfg({
                        secondaryKind: 'order_type',
                        secondaryOrderButtonId: e.target.value || undefined,
                      })
                    }
                    className="w-full px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A] cursor-pointer"
                  >
                    <option value="">
                      Pilih Tipe Pesanan ({primaryOrderBtn?.label || 'Default'})
                    </option>
                    {activeOrderButtons.map((btn) => (
                      <option key={btn.id} value={btn.id}>
                        {btn.label} →{' '}
                        {btn.destination === 'loop_pesanan' ? 'Pop-Up Pesanan' : 'Langsung ke WA'}
                      </option>
                    ))}
                  </select>
                  {effectiveSecondaryBtn && (
                    <div className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold">
                      {effectiveSecondaryBtn.destination === 'loop_pesanan' ? (
                        <span className="inline-flex items-center gap-1 text-[#059669]">
                          <Repeat className="w-3 h-3" />
                          Pop-Up Pesanan → Checkout
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[#17243D]">
                          <MessageCircle className="w-3 h-3" />
                          Langsung ke WA
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {addingFor === 'secondary' && (
                  <InlineNewOrderTypeForm
                    onCancel={() => setAddingFor(null)}
                    onCreate={(lbl, dest) => handleCreateOrderType('secondary', lbl, dest)}
                  />
                )}
              </div>
            )}

            <div>
              <label className="block text-[11px] font-semibold text-[#51637D] mb-1">
                Label Tombol Kedua{' '}
                {secondaryMode === 'order_type' && effectiveSecondaryBtn
                  ? `(Kosong = ikut "${effectiveSecondaryBtn.label}")`
                  : ''}
              </label>
              <input
                type="text"
                value={cfg.secondaryLabel ?? ''}
                onChange={(e) => patchCfg({ secondaryLabel: e.target.value })}
                placeholder={
                  secondaryMode === 'order_type'
                    ? effectiveSecondaryBtn?.label || 'Tanya Admin'
                    : secondaryMode === 'detail'
                    ? 'Lihat Detail'
                    : 'Selengkapnya'
                }
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
              />
            </div>

            {secondaryMode === 'url' && (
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

            {secondaryMode === 'order_type' &&
              (!effectiveSecondaryBtn || effectiveSecondaryBtn.destination === 'direct_wa') && (
                <div>
                  <label className="block text-[11px] font-semibold text-[#51637D] mb-1">
                    Pesan WA Khusus (Opsional)
                  </label>
                  <input
                    type="text"
                    value={cfg.secondaryWhatsappMessage ?? ''}
                    onChange={(e) => patchCfg({ secondaryWhatsappMessage: e.target.value })}
                    placeholder="Kosongkan agar ikut template Tipe Pesanan"
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
                  />
                </div>
              )}

            <button
              type="button"
              onClick={() => setShowSecondaryStyle((v) => !v)}
              className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-[#51637D] hover:text-[#17243D] cursor-pointer"
            >
              <Palette className="w-3 h-3 text-[#00A873]" />
              <span>
                {showSecondaryStyle ? 'Tutup Edit Warna & Ikon' : 'Edit Warna & Ikon Manual'}
              </span>
              {Boolean(cfg.secondaryStyleOverride?.bgColor || cfg.secondaryStyleOverride?.icon) && (
                <span className="px-1.5 py-0.2 rounded bg-[#ECFDF6] text-[#059669] text-[9.5px] font-bold">
                  Kustom
                </span>
              )}
            </button>
            {showSecondaryStyle && (
              <ManualButtonStyleEditor
                override={cfg.secondaryStyleOverride}
                defaultBg={
                  secondaryMode === 'order_type' &&
                  effectiveSecondaryBtn?.destination === 'direct_wa'
                    ? '#16A34A'
                    : '#17243D'
                }
                defaultIcon={
                  secondaryMode === 'detail'
                    ? 'check-circle'
                    : secondaryMode === 'url'
                    ? 'zap'
                    : 'message-circle'
                }
                onChange={(next) => patchCfg({ secondaryStyleOverride: next })}
                onReset={() => patchCfg({ secondaryStyleOverride: undefined })}
              />
            )}
          </div>
        )}
      </div>

      {/* Opsi 1, 2, 3, 4 Tombol dengan Fungsi Berbeda */}
      <div className="pt-2.5 border-t border-[#DCE5EF]">
        <MultiButtonConfigPanel
          compact
          title="Jumlah & Fungsi Tombol (1–4)"
          extraButtons={cfg.extraButtons}
          buttonsLayout={cfg.buttonsLayout}
          orderButtons={activeOrderButtons}
          primaryOrderButtonId={cfg.orderButtonId}
          onChange={(multiPatch) =>
            patchCfg({
              extraButtons: multiPatch.extraButtons,
              buttonsLayout: multiPatch.buttonsLayout,
            })
          }
        />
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
        {layout !== 'card_click' && (
          <div className="pt-2">
            <CardButtonPositionPicker
              label="Posisi Tombol / Ikon di Kartu"
              value={cfg.buttonPosition}
              onChange={(pos) => patchCfg({ buttonPosition: pos })}
              onReset={() => patchCfg({ buttonPosition: undefined })}
            />
          </div>
        )}
      </div>
        </div>
      )}
    </div>
  );
}
