import { useState } from 'react';
import { ArrowUpRight, MessageCircle, MousePointerClick, Plus, Repeat, RotateCcw, Trash2 } from 'lucide-react';
import {
  BlockContent,
  BlockType,
  BuilderBlock,
  BuilderSubPage,
  GlobalCartCheckoutConfig,
  MenuIconSheetPosition,
  OrderButtonDestination,
  UniversalActionType,
} from '../../types/builder';
import { BLOCK_TYPE_NAMES } from '../../data/presets';
import {
  resolveBlockOrderButton,
  resolveOrderCanvasButtons,
  resolvePrimaryOrderButton,
} from '../../utils/cartCheckoutCenter';
import { appendOrderCanvasButton } from '../../utils/cardActionResolver';
import { resolveBlockAction } from '../../utils/universalLayerHelpers';
import { ToggleSwitch } from './InspectorPrimitives';

interface UniversalClickActionEditorProps {
  block: BuilderBlock;
  allBlocks: BuilderBlock[];
  pages: BuilderSubPage[];
  activeSubPageId?: string | null;
  cartCheckout?: GlobalCartCheckoutConfig;
  defaultActiveAction?: Exclude<UniversalActionType, 'none'>;
  onUpdateContent: (patch: Partial<BlockContent>) => void;
  onUpdateCartCheckout?: (
    updater: (prev: GlobalCartCheckoutConfig) => GlobalCartCheckoutConfig
  ) => void;
  onSelectBlock?: (id: string) => void;
  onSelectSubPage?: (pageId: string | null) => void;
  onAddSubPage?: () => string | null;
  onAddChildToActionSheet?: (ownerId: string, type: BlockType) => void;
  onAddChildToContainer?: (ownerId: string, type: BlockType) => void;
  onOpenWaCheckoutCenter?: (tab?: 'wa' | 'checkout' | 'jalur' | 'kapsul' | 'terhubung') => void;
}

const CLICK_ACTION_OPTIONS: Array<{
  id: Exclude<UniversalActionType, 'none'>;
  label: string;
}> = [
  { id: 'order_type', label: 'Tipe & Aksi Pesanan (Pusat)' },
  { id: 'url', label: 'Buka Tautan (URL)' },
  { id: 'page', label: 'Pindah Halaman' },
  { id: 'sheet', label: 'Buka Panel / Sheet' },
  { id: 'card', label: 'Gulir ke Bagian / Kartu' },
  { id: 'whatsapp', label: 'Chat WhatsApp Manual' },
  { id: 'cart', label: 'Tambah ke Keranjang Manual' },
  { id: 'back', label: 'Kembali ke Halaman Sebelumnya' },
];

const SHEET_QUICK_TYPES: Array<{ type: BlockType; label: string }> = [
  { type: 'text', label: '+ Teks' },
  { type: 'image', label: '+ Gambar' },
  { type: 'button', label: '+ Tombol' },
  { type: 'maps_place', label: '+ Maps' },
];

function flattenBlocksForJump(
  blocks: BuilderBlock[],
  excludeId: string,
  depth = 0
): Array<{ id: string; label: string; type: BlockType; depth: number }> {
  const out: Array<{ id: string; label: string; type: BlockType; depth: number }> = [];
  for (const b of blocks) {
    if (b.id !== excludeId) {
      out.push({
        id: b.id,
        label: b.label?.trim() || BLOCK_TYPE_NAMES[b.type] || b.type,
        type: b.type,
        depth,
      });
    }
    if (b.children?.length) {
      out.push(...flattenBlocksForJump(b.children, excludeId, depth + 1));
    }
  }
  return out;
}

export function UniversalClickActionEditor({
  block,
  allBlocks,
  pages,
  activeSubPageId,
  cartCheckout,
  defaultActiveAction = 'order_type',
  onUpdateContent,
  onUpdateCartCheckout,
  onSelectBlock,
  onSelectSubPage,
  onAddSubPage,
  onAddChildToActionSheet,
  onAddChildToContainer,
  onOpenWaCheckoutCenter,
}: UniversalClickActionEditorProps) {
  const [showNewTypeForm, setShowNewTypeForm] = useState(false);
  const [newTypeLabel, setNewTypeLabel] = useState('');
  const [newTypeDest, setNewTypeDest] = useState<OrderButtonDestination>('loop_pesanan');

  const c = block.content;
  const resolved = resolveBlockAction(block);
  const isEnabled = resolved.type !== 'none';
  const activeType: Exclude<UniversalActionType, 'none'> =
    resolved.type === 'none' ? defaultActiveAction : resolved.type;

  const activeOrderButtons = resolveOrderCanvasButtons(cartCheckout).filter((b) => b.enabled);
  const primaryOrderBtn = resolvePrimaryOrderButton(cartCheckout);
  const selectedOrderBtn = resolveBlockOrderButton(cartCheckout, c.actionOrderButtonId);

  const isMenuIconSheet = block.type === 'menu_icon';
  const sheetBlocks =
    isMenuIconSheet && (!c.actionSheetBlocks || c.actionSheetBlocks.length === 0)
      ? block.children ?? []
      : c.actionSheetBlocks ?? [];

  const targetCandidates = flattenBlocksForJump(allBlocks, block.id);

  const handleToggleEnabled = (nextOn: boolean) => {
    if (!nextOn) {
      onUpdateContent({
        actionType: 'none',
        ...(block.type === 'button' ? { buttonDisabled: false } : {}),
      });
      return;
    }
    const nextAction = defaultActiveAction;
    onUpdateContent({
      actionType: nextAction,
      ...(block.type === 'menu_icon' &&
      (nextAction === 'sheet' ||
        nextAction === 'card' ||
        nextAction === 'page' ||
        nextAction === 'url' ||
        nextAction === 'back')
        ? { menuIconAction: nextAction }
        : {}),
      ...(nextAction === 'sheet' && !c.actionSheetPosition ? { actionSheetPosition: 'bottom' } : {}),
    });
  };

  const handleResetAction = () => {
    onUpdateContent({
      actionType: 'none',
      actionUrl: '',
      url: block.type === 'button' ? '' : c.url,
      actionWhatsappNumber: '',
      actionWhatsappMessage: '',
      actionTargetPageId: '',
      actionTargetBlockId: '',
      menuIconTargetBlockId: block.type === 'menu_icon' ? '' : c.menuIconTargetBlockId,
      backTargetPageId: block.type === 'back_button' ? '' : c.backTargetPageId,
      buttonDisabled: false,
    });
  };

  const handleSelectActionType = (nextType: Exclude<UniversalActionType, 'none'>) => {
    onUpdateContent({
      actionType: nextType,
      ...(block.type === 'button'
        ? {
            buttonActionKind:
              nextType === 'url' || nextType === 'whatsapp' || nextType === 'page'
                ? nextType
                : nextType === 'card'
                ? 'scroll'
                : nextType === 'sheet'
                ? 'form'
                : 'action',
          }
        : {}),
      ...(block.type === 'menu_icon' &&
      (nextType === 'sheet' ||
        nextType === 'card' ||
        nextType === 'page' ||
        nextType === 'url' ||
        nextType === 'back')
        ? { menuIconAction: nextType }
        : {}),
      ...(nextType === 'sheet' && !c.actionSheetPosition ? { actionSheetPosition: 'bottom' } : {}),
      ...(nextType === 'sheet' && !c.actionSheetTitle
        ? { actionSheetTitle: c.sheetTitle || c.label || block.label || 'Detail Informasi' }
        : {}),
    });
  };

  return (
    <div className="p-2.5 rounded-xl bg-[#F8FBFE] border border-[#DCE5EF] space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <MousePointerClick className="w-3.5 h-3.5 text-[#00A873] shrink-0" />
          <span className="text-xs font-bold text-[#17243D] truncate">Perilaku Klik</span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {isEnabled && (
            <button
              type="button"
              onClick={handleResetAction}
              title="Hapus & reset perilaku klik"
              className="p-1 rounded-md text-[#8FA4BF] hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
          )}
          <ToggleSwitch
            checked={isEnabled}
            onChange={handleToggleEnabled}
            label="Aktifkan Perilaku Klik"
          />
        </div>
      </div>

      {!isEnabled ? (
        <p data-guide-desc="true" className="text-[11px] text-[#64748B] leading-snug">
          Nonaktif — item bersifat pasif dan tidak merespons klik.
        </p>
      ) : (
        <div className="space-y-2.5 pt-2 border-t border-[#DCE5EF]">
          <div>
            <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
              Saat Diklik
            </label>
            <select
              value={activeType}
              onChange={(e) =>
                handleSelectActionType(e.target.value as Exclude<UniversalActionType, 'none'>)
              }
              className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
            >
              {CLICK_ACTION_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {activeType === 'order_type' && (
            <div className="space-y-2">
              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label className="text-[11px] font-semibold text-[#17243D]">
                    Hubungkan ke Tipe Pesanan
                  </label>
                  {onUpdateCartCheckout && (
                    <button
                      type="button"
                      onClick={() => setShowNewTypeForm((v) => !v)}
                      className="inline-flex items-center gap-0.5 text-[10.5px] font-bold text-[#059669] hover:underline cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Tipe Baru</span>
                    </button>
                  )}
                </div>
                <select
                  value={c.actionOrderButtonId ?? ''}
                  onChange={(e) =>
                    onUpdateContent({ actionOrderButtonId: e.target.value || undefined })
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
                >
                  <option value="">
                    Ikuti Tipe Utama ({primaryOrderBtn?.label || 'Order Sekarang'})
                  </option>
                  {activeOrderButtons.map((btn) => (
                    <option key={btn.id} value={btn.id}>
                      {btn.label} →{' '}
                      {btn.destination === 'loop_pesanan' ? 'Pop-Up Pesanan' : 'Langsung ke WA'}
                    </option>
                  ))}
                </select>
                {selectedOrderBtn && (
                  <div className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold">
                    {selectedOrderBtn.destination === 'loop_pesanan' ? (
                      <span className="inline-flex items-center gap-1 text-[#059669]">
                        <Repeat className="w-3 h-3" />
                        Pop-Up Pesanan → Checkout
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[#17243D]">
                        <MessageCircle className="w-3 h-3" />
                        Langsung ke WA (Nomor tujuan tipe ini)
                      </span>
                    )}
                  </div>
                )}
              </div>

              {showNewTypeForm && onUpdateCartCheckout && (
                <div className="p-2.5 rounded-lg border border-[#00C98A]/50 bg-[#ECFDF6] space-y-2">
                  <div className="text-[11px] font-bold text-[#065F46]">
                    + Tambah ke Tipe dan Aksi Pesanan
                  </div>
                  <input
                    type="text"
                    value={newTypeLabel}
                    onChange={(e) => setNewTypeLabel(e.target.value)}
                    placeholder="Contoh: Booking, Pre-Order, Tanya Admin"
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#A7F3D0] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
                  />
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setNewTypeDest('loop_pesanan')}
                      className={`px-2 py-1.5 rounded-lg text-[10.5px] font-semibold border cursor-pointer ${
                        newTypeDest === 'loop_pesanan'
                          ? 'bg-[#059669] text-white border-[#059669]'
                          : 'bg-white text-[#334155] border-[#DCE5EF]'
                      }`}
                    >
                      Pop-Up Pesanan
                    </button>
                    <button
                      type="button"
                      onClick={() => setNewTypeDest('direct_wa')}
                      className={`px-2 py-1.5 rounded-lg text-[10.5px] font-semibold border cursor-pointer ${
                        newTypeDest === 'direct_wa'
                          ? 'bg-[#17243D] text-white border-[#17243D]'
                          : 'bg-white text-[#334155] border-[#DCE5EF]'
                      }`}
                    >
                      Langsung ke WA
                    </button>
                  </div>
                  <div className="flex justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => setShowNewTypeForm(false)}
                      className="px-2 py-1 text-[11px] font-semibold text-[#64748B] cursor-pointer"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      disabled={!newTypeLabel.trim()}
                      onClick={() => {
                        if (!newTypeLabel.trim()) return;
                        let createdId = '';
                        onUpdateCartCheckout((prev) => {
                          const { nextCheckout, created } = appendOrderCanvasButton(prev, {
                            label: newTypeLabel.trim(),
                            destination: newTypeDest,
                          });
                          createdId = created.id;
                          return nextCheckout;
                        });
                        if (createdId) {
                          onUpdateContent({ actionOrderButtonId: createdId });
                        }
                        setNewTypeLabel('');
                        setShowNewTypeForm(false);
                      }}
                      className="px-2.5 py-1 rounded-md text-[11px] font-bold bg-[#059669] text-white disabled:opacity-45 cursor-pointer"
                    >
                      Simpan &amp; Hubungkan
                    </button>
                  </div>
                </div>
              )}

              <div className="p-2 rounded-lg bg-white border border-[#DCE5EF] space-y-1.5">
                <div className="text-[10.5px] font-bold text-[#17243D]">
                  Produk Cepat (Opsional)
                </div>
                <p className="text-[10px] text-[#64748B] leading-snug">
                  Kosongkan untuk langsung buka Pop-Up Pesanan / Chat WA umum. Isi jika tombol ini khusus memesan 1 item.
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    type="text"
                    value={c.actionOrderProductName ?? ''}
                    onChange={(e) => onUpdateContent({ actionOrderProductName: e.target.value })}
                    placeholder="Nama produk..."
                    className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                  />
                  <input
                    type="text"
                    value={c.actionOrderProductPrice ?? ''}
                    onChange={(e) => onUpdateContent({ actionOrderProductPrice: e.target.value })}
                    placeholder="Rp 50.000"
                    className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                  />
                </div>
              </div>

              {selectedOrderBtn?.destination === 'direct_wa' && (
                <div>
                  <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                    Pesan WA Khusus (Opsional)
                  </label>
                  <input
                    type="text"
                    value={c.actionOrderMessage ?? ''}
                    onChange={(e) => onUpdateContent({ actionOrderMessage: e.target.value })}
                    placeholder="Kosongkan agar ikut template Tipe Pesanan"
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                  />
                </div>
              )}

              {onOpenWaCheckoutCenter && (
                <button
                  type="button"
                  onClick={() => onOpenWaCheckoutCenter('jalur')}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-[#00A873] hover:underline cursor-pointer"
                >
                  <span>Kelola di Pusat Atur Pesanan</span>
                  <ArrowUpRight className="w-3 h-3" />
                </button>
              )}
            </div>
          )}

          {activeType === 'url' && (
            <div className="space-y-2">
              <div>
                <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                  URL Tujuan
                </label>
                <input
                  type="url"
                  value={c.actionUrl ?? (block.type === 'button' ? c.url ?? '' : '')}
                  placeholder="https://contoh.com"
                  onChange={(e) =>
                    onUpdateContent({
                      actionUrl: e.target.value,
                      ...(block.type === 'button' ? { url: e.target.value } : {}),
                    })
                  }
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-[#17243D]">Buka di Tab Baru</span>
                <ToggleSwitch
                  checked={c.buttonOpenInNewTab !== false}
                  onChange={(val) => onUpdateContent({ buttonOpenInNewTab: val })}
                  label="Buka di Tab Baru"
                />
              </div>
            </div>
          )}

          {activeType === 'whatsapp' && (
            <div className="space-y-2">
              <div>
                <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                  Nomor WhatsApp (Opsional)
                </label>
                <input
                  type="text"
                  value={c.actionWhatsappNumber ?? c.buttonWhatsappNumber ?? ''}
                  placeholder="Kosongkan agar ikut Pusat WA"
                  onChange={(e) =>
                    onUpdateContent({
                      actionWhatsappNumber: e.target.value,
                      ...(block.type === 'button' ? { buttonWhatsappNumber: e.target.value } : {}),
                    })
                  }
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                  Pesan Otomatis (Opsional)
                </label>
                <textarea
                  rows={2}
                  value={c.actionWhatsappMessage ?? c.buttonWhatsappMessage ?? ''}
                  placeholder="Halo admin, saya ingin tanya..."
                  onChange={(e) =>
                    onUpdateContent({
                      actionWhatsappMessage: e.target.value,
                      ...(block.type === 'button' ? { buttonWhatsappMessage: e.target.value } : {}),
                    })
                  }
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A] resize-y"
                />
              </div>
              {onOpenWaCheckoutCenter && (
                <button
                  type="button"
                  onClick={() => onOpenWaCheckoutCenter('wa')}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-[#00A873] hover:underline cursor-pointer"
                >
                  <span>Atur default di Pusat WA</span>
                  <ArrowUpRight className="w-3 h-3" />
                </button>
              )}
            </div>
          )}

          {activeType === 'page' && (
            <div className="space-y-2">
              <div>
                <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                  Halaman Tujuan
                </label>
                <select
                  value={c.actionTargetPageId ?? ''}
                  onChange={(e) => onUpdateContent({ actionTargetPageId: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white text-[#17243D]"
                >
                  <option value="">-- Pilih halaman --</option>
                  <option value="home">Beranda (Halaman Utama)</option>
                  {pages.map((pg) => (
                    <option key={pg.id} value={pg.id}>
                      {pg.title} {activeSubPageId === pg.id ? '(Sedang Dibuka)' : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex gap-1.5">
                {onAddSubPage && (
                  <button
                    type="button"
                    onClick={() => {
                      const createdId = onAddSubPage();
                      if (createdId) onUpdateContent({ actionTargetPageId: createdId });
                    }}
                    className="flex-1 py-1.5 px-2 rounded-lg border border-dashed border-[#00C98A] bg-[#ECFDF6] text-[11px] font-bold text-[#0F766E] cursor-pointer"
                  >
                    + Halaman Baru
                  </button>
                )}
                {c.actionTargetPageId && c.actionTargetPageId !== 'home' && onSelectSubPage && (
                  <button
                    type="button"
                    onClick={() => onSelectSubPage(c.actionTargetPageId || null)}
                    className="py-1.5 px-2.5 rounded-lg border border-[#DCE5EF] bg-white text-[11px] font-semibold text-[#17243D] cursor-pointer"
                  >
                    Edit Halaman
                  </button>
                )}
              </div>
            </div>
          )}

          {activeType === 'sheet' && (
            <div className="space-y-2">
              <div>
                <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                  Judul Panel Sheet
                </label>
                <input
                  type="text"
                  value={c.actionSheetTitle ?? c.sheetTitle ?? ''}
                  placeholder="Detail Informasi"
                  onChange={(e) =>
                    onUpdateContent({
                      actionSheetTitle: e.target.value,
                      ...(isMenuIconSheet ? { sheetTitle: e.target.value } : {}),
                    })
                  }
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                  Arah Muncul Sheet
                </label>
                <div className="grid grid-cols-4 gap-1">
                  {(
                    [
                      { id: 'bottom' as const, label: 'Bawah' },
                      { id: 'right' as const, label: 'Kanan' },
                      { id: 'left' as const, label: 'Kiri' },
                      { id: 'top' as const, label: 'Atas' },
                    ] as Array<{ id: MenuIconSheetPosition; label: string }>
                  ).map((pos) => (
                    <button
                      key={pos.id}
                      type="button"
                      onClick={() =>
                        onUpdateContent({
                          actionSheetPosition: pos.id,
                          ...(isMenuIconSheet ? { menuIconSheetPosition: pos.id } : {}),
                        })
                      }
                      className={`py-1 rounded-md text-[11px] font-semibold border cursor-pointer ${
                        resolved.sheetPosition === pos.id
                          ? 'bg-[#17243D] text-white border-[#17243D]'
                          : 'bg-white text-[#17243D] border-[#DCE5EF] hover:border-[#00C98A]'
                      }`}
                    >
                      {pos.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-1.5 pt-1 border-t border-[#DCE5EF]">
                <span className="block text-[11px] font-bold text-[#17243D]">
                  Isi Panel Sheet ({sheetBlocks.length})
                </span>
                {sheetBlocks.length > 0 && (
                  <div className="space-y-1">
                    {sheetBlocks.map((child) => (
                      <div
                        key={child.id}
                        className="flex items-center justify-between gap-1.5 px-2 py-1 rounded-md bg-white border border-[#DCE5EF]"
                      >
                        <button
                          type="button"
                          onClick={() => onSelectBlock?.(child.id)}
                          className="flex-1 text-left truncate text-[11px] font-semibold text-[#17243D] hover:text-[#00A873] cursor-pointer"
                        >
                          {child.label || BLOCK_TYPE_NAMES[child.type]}
                        </button>
                        {!isMenuIconSheet && (
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateContent({
                                actionSheetBlocks: sheetBlocks.filter((b) => b.id !== child.id),
                              })
                            }
                            className="p-0.5 text-[#8FA4BF] hover:text-red-600 cursor-pointer"
                            title="Hapus dari sheet"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
                {(onAddChildToActionSheet || (isMenuIconSheet && onAddChildToContainer)) && (
                  <div className="grid grid-cols-2 gap-1 pt-0.5">
                    {SHEET_QUICK_TYPES.map((qt) => (
                      <button
                        key={qt.type}
                        type="button"
                        onClick={() => {
                          if (isMenuIconSheet && onAddChildToContainer) {
                            onAddChildToContainer(block.id, qt.type);
                          } else if (onAddChildToActionSheet) {
                            onAddChildToActionSheet(block.id, qt.type);
                          }
                        }}
                        className="py-1 px-2 rounded-md border border-dashed border-[#00C98A] bg-white hover:bg-[#ECFDF6] text-[11px] font-semibold text-[#17243D] cursor-pointer text-left"
                      >
                        {qt.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeType === 'card' && (
            <div>
              <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                Pilih Bagian / Kartu Tujuan
              </label>
              <select
                value={c.actionTargetBlockId ?? c.menuIconTargetBlockId ?? ''}
                onChange={(e) =>
                  onUpdateContent({
                    actionTargetBlockId: e.target.value,
                    ...(isMenuIconSheet ? { menuIconTargetBlockId: e.target.value } : {}),
                  })
                }
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white text-[#17243D]"
              >
                <option value="">-- Pilih bagian tujuan --</option>
                {targetCandidates.map((cand, idx) => (
                  <option key={cand.id} value={cand.id}>
                    {cand.depth > 0 ? '↳ '.repeat(cand.depth) : `${idx + 1}. `}
                    {cand.label} ({BLOCK_TYPE_NAMES[cand.type]})
                  </option>
                ))}
              </select>
            </div>
          )}

          {activeType === 'cart' && (
            <div className="space-y-2">
              <div>
                <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                  Nama Item / Produk
                </label>
                <input
                  type="text"
                  value={c.universalCartName ?? ''}
                  placeholder={resolved.cartName}
                  onChange={(e) => onUpdateContent({ universalCartName: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                  Harga Produk
                </label>
                <input
                  type="text"
                  value={c.universalCartPrice ?? ''}
                  placeholder={resolved.cartPrice}
                  onChange={(e) => onUpdateContent({ universalCartPrice: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                />
              </div>
              {onOpenWaCheckoutCenter && (
                <button
                  type="button"
                  onClick={() => onOpenWaCheckoutCenter('checkout')}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-[#00A873] hover:underline cursor-pointer"
                >
                  <span>Atur Keranjang &amp; Checkout</span>
                  <ArrowUpRight className="w-3 h-3" />
                </button>
              )}
            </div>
          )}

          {activeType === 'back' && (
            <div>
              <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                Halaman Tujuan Kembali (Opsional)
              </label>
              <select
                value={c.actionTargetPageId ?? c.backTargetPageId ?? ''}
                onChange={(e) =>
                  onUpdateContent({
                    actionTargetPageId: e.target.value,
                    ...(block.type === 'back_button' ? { backTargetPageId: e.target.value } : {}),
                  })
                }
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white text-[#17243D]"
              >
                <option value="">Otomatis (Halaman Sebelumnya)</option>
                <option value="home">Beranda (Halaman Utama)</option>
                {pages.map((pg) => (
                  <option key={pg.id} value={pg.id}>
                    {pg.title}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
