import { useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ExternalLink,
  Eye,
  EyeOff,
  Image as ImageIcon,
  LayoutGrid,
  Package,
  Plus,
  Search,
  ShoppingBag,
  Smartphone,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { BuilderProject } from '../../types/builder';
import {
  type CanvasProductPatch,
  type EditableCanvasProduct,
  addCanvasProductToBlock,
  deleteCanvasProductFromBlock,
  extractEditableCanvasProducts,
  updateCanvasProductInProject,
} from '../../utils/canvasProductEditor';
import { buildFocusedRealCardProject } from '../../utils/cartCheckoutCenter';
import { PageRuntimeRenderer } from '../PageRuntimeRenderer';

export type ProductPreviewScope = 'focused' | 'full_page';

interface ProductGroupBucket {
  groupId: string;
  blockId: string;
  blockTypeLabel: string;
  groupTitle: string;
  locationLabel: string;
  canAddSibling: boolean;
  items: EditableCanvasProduct[];
}

interface CanvasProductsHubLeftProps {
  project: BuilderProject;
  selectedProductKey: string;
  onSelectProductKey: (key: string) => void;
  onUpdateProject: (updater: (prev: BuilderProject) => BuilderProject) => void;
  onJumpToBlock: (blockId: string) => void;
  onNotify?: (msg: string) => void;
}

export function CanvasProductsHubLeft({
  project,
  selectedProductKey,
  onSelectProductKey,
  onUpdateProject,
  onJumpToBlock,
  onNotify,
}: CanvasProductsHubLeftProps) {
  const [search, setSearch] = useState('');
  const [blockFilter, setBlockFilter] = useState<string>('all');
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const uploadTargetRef = useRef<EditableCanvasProduct | null>(null);

  const allProducts = useMemo(() => extractEditableCanvasProducts(project), [project]);

  const blockOptions = useMemo(() => {
    const map = new Map<string, { blockId: string; label: string; count: number }>();
    for (const p of allProducts) {
      const existing = map.get(p.blockId);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(p.blockId, {
          blockId: p.blockId,
          label: `${p.groupTitle} (${p.blockTypeLabel})`,
          count: 1,
        });
      }
    }
    return Array.from(map.values());
  }, [allProducts]);

  const groups = useMemo<ProductGroupBucket[]>(() => {
    const q = search.trim().toLowerCase();
    const bucketMap = new Map<string, ProductGroupBucket>();

    for (const prod of allProducts) {
      if (blockFilter !== 'all' && prod.blockId !== blockFilter) continue;
      if (q) {
        const hay = `${prod.title} ${prod.price} ${prod.category || ''} ${prod.badge || ''} ${prod.description || ''} ${prod.groupTitle} ${prod.blockTypeLabel}`.toLowerCase();
        if (!hay.includes(q)) continue;
      }
      let bucket = bucketMap.get(prod.blockId);
      if (!bucket) {
        bucket = {
          groupId: prod.layerGroupId,
          blockId: prod.blockId,
          blockTypeLabel: prod.blockTypeLabel,
          groupTitle: prod.groupTitle,
          locationLabel: prod.locationLabel,
          canAddSibling: prod.canAddSibling,
          items: [],
        };
        bucketMap.set(prod.blockId, bucket);
      }
      bucket.items.push(prod);
    }

    return Array.from(bucketMap.values());
  }, [allProducts, search, blockFilter]);

  const activeProduct = useMemo(
    () => allProducts.find((p) => p.key === selectedProductKey) ?? allProducts[0] ?? null,
    [allProducts, selectedProductKey]
  );

  const handlePatch = (prod: EditableCanvasProduct, patch: CanvasProductPatch) => {
    onUpdateProject((prev) =>
      updateCanvasProductInProject(
        prev,
        { blockId: prod.blockId, blockType: prod.blockType, itemId: prod.itemId },
        patch
      )
    );
  };

  const handleAddProduct = (blockId: string, groupTitle: string) => {
    let createdKey: string | null = null;
    onUpdateProject((prev) => {
      const res = addCanvasProductToBlock(prev, blockId);
      createdKey = res.newKey;
      return res.project;
    });
    if (createdKey) {
      onSelectProductKey(createdKey);
    }
    setCollapsedGroups((prev) => ({ ...prev, [blockId]: false }));
    onNotify?.(`Produk baru ditambahkan ke "${groupTitle}".`);
  };

  const handleDeleteProduct = (prod: EditableCanvasProduct) => {
    if (!prod.itemId) return;
    onUpdateProject((prev) => deleteCanvasProductFromBlock(prev, prod.blockId, prod.itemId!));
    setConfirmDeleteKey(null);
    onNotify?.(`Produk "${prod.title || 'Item'}" dihapus dari kanvas.`);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const target = uploadTargetRef.current;
    e.target.value = '';
    if (!file || !target) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        handlePatch(target, { image: reader.result });
        onNotify?.(`Foto produk "${target.title || 'Produk'}" diperbarui.`);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <section className="bg-white rounded-xl border border-[#DCE5EF] flex flex-col lg:flex-1 min-h-0 overflow-hidden">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Header */}
      <div className="px-4 py-3 border-b border-[#EEF3F8] shrink-0 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <h2 className="text-[13px] font-bold text-[#17243D] truncate">
              Update Produk Kanvas
            </h2>
            <span className="px-1.5 py-0.5 rounded bg-[#F0F5FA] border border-[#DCE5EF] text-[10.5px] font-semibold text-[#5B708B] tabular-nums shrink-0">
              {allProducts.length} produk
            </span>
          </div>
          <span className="text-[10.5px] text-[#00A873] font-semibold">
            Perubahan langsung sinkron ke Kanvas
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[160px]">
            <Search className="w-3.5 h-3.5 text-[#8FA4BF] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama produk, harga, atau kategori..."
              className="w-full h-8 pl-8 pr-2.5 rounded-lg border border-[#DCE5EF] bg-[#F8FBFE] focus:bg-white text-[11.5px] text-[#17243D] placeholder:text-[#94A3B8] outline-none focus:border-[#00C98A]"
            />
          </div>
          {blockOptions.length > 1 && (
            <select
              value={blockFilter}
              onChange={(e) => setBlockFilter(e.target.value)}
              aria-label="Filter blok produk"
              className="h-8 px-2.5 rounded-lg border border-[#DCE5EF] bg-[#F8FBFE] focus:bg-white text-[11.5px] font-semibold text-[#17243D] outline-none focus:border-[#00C98A] max-w-[220px] cursor-pointer"
            >
              <option value="all">Semua Blok ({allProducts.length})</option>
              {blockOptions.map((opt) => (
                <option key={opt.blockId} value={opt.blockId}>
                  {opt.label} ({opt.count})
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Product Groups & Inline Product Editor */}
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3.5 space-y-2.5">
        {allProducts.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FBFE] p-7 text-center space-y-2">
            <Package className="w-6 h-6 text-[#8FA4BF] mx-auto" />
            <div className="text-[12.5px] font-bold text-[#17243D]">
              Belum ada produk di kanvas
            </div>
            <p className="text-[11px] text-[#64748B] max-w-xs mx-auto leading-relaxed">
              Tambahkan blok Katalog Menu F&B, Katalog Produk, Hero Slider, Slide Piring Kuliner, atau Kartu Produk di Editor untuk mengelola & mengedit produk di sini.
            </p>
          </div>
        ) : groups.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FBFE] p-6 text-center text-[11.5px] text-[#5B708B]">
            Tidak ada produk yang cocok dengan pencarian Anda.
          </div>
        ) : (
          groups.map((grp) => {
            const isCollapsed = Boolean(collapsedGroups[grp.blockId]) && search.trim().length === 0;
            return (
              <div
                key={grp.blockId}
                className="rounded-xl border border-[#DCE5EF] bg-white overflow-hidden"
              >
                {/* Group Header */}
                <div className="px-3 py-2 bg-[#F8FBFE] border-b border-[#EEF3F8] flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setCollapsedGroups((prev) => ({
                        ...prev,
                        [grp.blockId]: !isCollapsed,
                      }))
                    }
                    className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
                  >
                    <ChevronDown
                      className={`w-3.5 h-3.5 text-[#51637D] shrink-0 transition-transform ${
                        isCollapsed ? '-rotate-90' : 'rotate-0'
                      }`}
                    />
                    <span className="text-[12px] font-bold text-[#17243D] truncate">
                      {grp.groupTitle}
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-white border border-[#DCE5EF] text-[10px] font-semibold text-[#51637D] shrink-0">
                      {grp.blockTypeLabel}
                    </span>
                    <span className="text-[10.5px] font-bold text-[#00A873] tabular-nums shrink-0">
                      {grp.items.length}
                    </span>
                  </button>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {grp.canAddSibling && (
                      <button
                        type="button"
                        onClick={() => handleAddProduct(grp.blockId, grp.groupTitle)}
                        className="inline-flex items-center gap-1 h-6 px-2 rounded-md bg-[#00C98A] hover:bg-[#00B37B] text-white text-[10.5px] font-semibold cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                        <span>Produk</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onJumpToBlock(grp.blockId)}
                      title="Buka blok ini di Editor Kanvas"
                      className="inline-flex items-center justify-center w-6 h-6 rounded-md border border-[#DCE5EF] bg-white text-[#5B708B] hover:text-[#17243D] hover:border-[#00C98A] cursor-pointer"
                    >
                      <ExternalLink className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                {/* Product Items */}
                {!isCollapsed && (
                  <div className="divide-y divide-[#EEF3F8]">
                    {grp.items.map((prod) => {
                      const isSelected = activeProduct?.key === prod.key;
                      const isConfirmDel = confirmDeleteKey === prod.key;

                      return (
                        <div
                          key={prod.key}
                          className={`transition-colors ${
                            isSelected
                              ? 'bg-[#ECFDF6]/45 border-l-[3px] border-l-[#00C98A]'
                              : 'bg-white hover:bg-[#FAFBFD] border-l-[3px] border-l-transparent'
                          }`}
                        >
                          {/* Compact Row Header */}
                          <div
                            onClick={() => onSelectProductKey(prod.key)}
                            role="button"
                            tabIndex={0}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                onSelectProductKey(prod.key);
                              }
                            }}
                            className="px-3 py-2.5 flex items-center gap-2.5 cursor-pointer outline-none"
                          >
                            {prod.image ? (
                              <img
                                src={prod.image}
                                alt={prod.title || 'Produk'}
                                className="w-10 h-10 rounded-lg object-cover border border-[#DCE5EF] shrink-0 bg-[#F8FBFE]"
                              />
                            ) : (
                              <div className="w-10 h-10 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] flex items-center justify-center shrink-0">
                                <ShoppingBag className="w-4 h-4 text-[#8FA4BF]" />
                              </div>
                            )}

                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span
                                  className={`text-[12px] font-bold truncate ${
                                    prod.hidden ? 'text-[#94A3B8] line-through' : 'text-[#17243D]'
                                  }`}
                                >
                                  {prod.title || 'Tanpa Nama'}
                                </span>
                                {(prod.category || prod.badge) && (
                                  <span className="px-1.5 py-0.5 rounded bg-[#F0F5FA] text-[9.5px] font-semibold text-[#51637D] shrink-0">
                                    {prod.category || prod.badge}
                                  </span>
                                )}
                                {prod.hidden && (
                                  <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 text-[9.5px] font-semibold shrink-0">
                                    Disembunyikan
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-2 mt-0.5 text-[11px]">
                                <span className="font-bold text-[#059669] tabular-nums">
                                  {prod.price || 'Harga belum diisi'}
                                </span>
                                {prod.originalPrice && (
                                  <span className="text-[#94A3B8] line-through tabular-nums text-[10px]">
                                    {prod.originalPrice}
                                  </span>
                                )}
                                {prod.description && (
                                  <span className="text-[#64748B] truncate hidden sm:inline">
                                    · {prod.description}
                                  </span>
                                )}
                              </div>
                            </div>

                            <span
                              className={`px-2 py-0.5 rounded-md text-[10px] font-semibold shrink-0 ${
                                isSelected
                                  ? 'bg-[#00C98A] text-white'
                                  : 'bg-[#F0F5FA] text-[#51637D]'
                              }`}
                            >
                              {isSelected ? 'Sedang Diedit' : 'Edit'}
                            </span>
                          </div>

                          {/* Expanded Inline Update Produk Form */}
                          {isSelected && (
                            <div className="px-3.5 pb-3.5 pt-2 border-t border-[#00C98A]/20 bg-white space-y-2.5">
                              {/* Foto Produk */}
                              {prod.supportsImage && (
                                <div className="flex items-center gap-2.5">
                                  <div className="w-12 h-12 rounded-lg border border-[#DCE5EF] bg-[#F8FBFE] overflow-hidden flex items-center justify-center shrink-0">
                                    {prod.image ? (
                                      <img
                                        src={prod.image}
                                        alt={prod.title}
                                        className="w-full h-full object-cover"
                                      />
                                    ) : (
                                      <ImageIcon className="w-4 h-4 text-[#94A3B8]" />
                                    )}
                                  </div>
                                  <div className="flex-1 min-w-0 space-y-1">
                                    <label className="block text-[10.5px] font-semibold text-[#5B708B]">
                                      Foto Produk (Unggah atau URL)
                                    </label>
                                    <div className="flex items-center gap-1.5">
                                      <input
                                        type="text"
                                        value={prod.image ?? ''}
                                        onChange={(e) =>
                                          handlePatch(prod, { image: e.target.value })
                                        }
                                        placeholder="https://... atau unggah foto"
                                        className="flex-1 min-w-0 h-7 px-2 rounded-md border border-[#DCE5EF] bg-[#F8FBFE] focus:bg-white text-[11px] text-[#17243D] outline-none focus:border-[#00C98A]"
                                      />
                                      <button
                                        type="button"
                                        onClick={() => {
                                          uploadTargetRef.current = prod;
                                          fileInputRef.current?.click();
                                        }}
                                        className="inline-flex items-center gap-1 h-7 px-2 rounded-md border border-[#DCE5EF] bg-[#F8FBFE] hover:bg-white hover:border-[#00C98A] text-[10.5px] font-semibold text-[#17243D] cursor-pointer shrink-0"
                                      >
                                        <Upload className="w-3 h-3 text-[#00A873]" />
                                        <span>Unggah</span>
                                      </button>
                                      {prod.image && (
                                        <button
                                          type="button"
                                          title="Hapus foto"
                                          onClick={() => handlePatch(prod, { image: '' })}
                                          className="inline-flex items-center justify-center w-7 h-7 rounded-md border border-[#DCE5EF] bg-white text-[#8FA4BF] hover:text-red-500 cursor-pointer shrink-0"
                                        >
                                          <X className="w-3 h-3" />
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              )}

                              {/* Nama & Harga */}
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                <div>
                                  <label className="block text-[10.5px] font-semibold text-[#5B708B] mb-1">
                                    Nama Produk
                                  </label>
                                  <input
                                    type="text"
                                    value={prod.title}
                                    onChange={(e) => handlePatch(prod, { title: e.target.value })}
                                    placeholder="Nama produk..."
                                    className="w-full h-8 px-2.5 rounded-md border border-[#DCE5EF] bg-[#F8FBFE] focus:bg-white text-[11.5px] font-semibold text-[#17243D] outline-none focus:border-[#00C98A]"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[10.5px] font-semibold text-[#5B708B] mb-1">
                                    Harga
                                  </label>
                                  <input
                                    type="text"
                                    value={prod.price}
                                    onChange={(e) => handlePatch(prod, { price: e.target.value })}
                                    placeholder="Contoh: Rp 35.000"
                                    className="w-full h-8 px-2.5 rounded-md border border-[#DCE5EF] bg-[#F8FBFE] focus:bg-white text-[11.5px] font-semibold text-[#17243D] outline-none focus:border-[#00C98A]"
                                  />
                                </div>
                              </div>

                              {/* Optional row: Kategori / Badge / Harga Coret */}
                              {(prod.supportsCategory ||
                                prod.supportsBadge ||
                                prod.supportsOriginalPrice) && (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                  {prod.supportsCategory && (
                                    <div>
                                      <label className="block text-[10.5px] font-semibold text-[#5B708B] mb-1">
                                        Kategori Produk
                                      </label>
                                      <input
                                        type="text"
                                        value={prod.category ?? ''}
                                        onChange={(e) =>
                                          handlePatch(prod, { category: e.target.value })
                                        }
                                        placeholder="Contoh: Makanan, Minuman..."
                                        className="w-full h-7 px-2.5 rounded-md border border-[#DCE5EF] bg-[#F8FBFE] focus:bg-white text-[11px] text-[#17243D] outline-none focus:border-[#00C98A]"
                                      />
                                    </div>
                                  )}
                                  {prod.supportsBadge && (
                                    <div>
                                      <label className="block text-[10.5px] font-semibold text-[#5B708B] mb-1">
                                        Label / Badge (Opsional)
                                      </label>
                                      <input
                                        type="text"
                                        value={prod.badge ?? ''}
                                        onChange={(e) =>
                                          handlePatch(prod, { badge: e.target.value })
                                        }
                                        placeholder="Contoh: Terlaris, Baru, Promo"
                                        className="w-full h-7 px-2.5 rounded-md border border-[#DCE5EF] bg-[#F8FBFE] focus:bg-white text-[11px] text-[#17243D] outline-none focus:border-[#00C98A]"
                                      />
                                    </div>
                                  )}
                                  {prod.supportsOriginalPrice && (
                                    <div>
                                      <label className="block text-[10.5px] font-semibold text-[#5B708B] mb-1">
                                        Harga Coret (Opsional)
                                      </label>
                                      <input
                                        type="text"
                                        value={prod.originalPrice ?? ''}
                                        onChange={(e) =>
                                          handlePatch(prod, { originalPrice: e.target.value })
                                        }
                                        placeholder="Contoh: Rp 45.000"
                                        className="w-full h-7 px-2.5 rounded-md border border-[#DCE5EF] bg-[#F8FBFE] focus:bg-white text-[11px] text-[#17243D] outline-none focus:border-[#00C98A]"
                                      />
                                    </div>
                                  )}
                                </div>
                              )}

                              {/* Subjudul & Varian */}
                              {(prod.supportsSubtitle || prod.supportsVariants) && (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                  {prod.supportsSubtitle && (
                                    <div>
                                      <label className="block text-[10.5px] font-semibold text-[#5B708B] mb-1">
                                        Subjudul / Keterangan Singkat
                                      </label>
                                      <input
                                        type="text"
                                        value={prod.subtitle ?? ''}
                                        onChange={(e) =>
                                          handlePatch(prod, { subtitle: e.target.value })
                                        }
                                        placeholder="Subjudul singkat..."
                                        className="w-full h-7 px-2.5 rounded-md border border-[#DCE5EF] bg-[#F8FBFE] focus:bg-white text-[11px] text-[#17243D] outline-none focus:border-[#00C98A]"
                                      />
                                    </div>
                                  )}
                                  {prod.supportsVariants && (
                                    <div>
                                      <label className="block text-[10.5px] font-semibold text-[#5B708B] mb-1">
                                        Varian (pisahkan koma)
                                      </label>
                                      <input
                                        type="text"
                                        value={prod.variants ?? ''}
                                        onChange={(e) =>
                                          handlePatch(prod, { variants: e.target.value })
                                        }
                                        placeholder="Contoh: Regular, Large, Pedas"
                                        className="w-full h-7 px-2.5 rounded-md border border-[#DCE5EF] bg-[#F8FBFE] focus:bg-white text-[11px] text-[#17243D] outline-none focus:border-[#00C98A]"
                                      />
                                    </div>
                                  )}
                                </div>
                              )}

                              {/* Deskripsi */}
                              {prod.supportsDescription && (
                                <div>
                                  <label className="block text-[10.5px] font-semibold text-[#5B708B] mb-1">
                                    Deskripsi Produk
                                  </label>
                                  <textarea
                                    rows={2}
                                    value={prod.description ?? ''}
                                    onChange={(e) =>
                                      handlePatch(prod, { description: e.target.value })
                                    }
                                    placeholder="Deskripsi lengkap produk..."
                                    className="w-full px-2.5 py-1.5 rounded-md border border-[#DCE5EF] bg-[#F8FBFE] focus:bg-white text-[11px] text-[#17243D] outline-none focus:border-[#00C98A] resize-none"
                                  />
                                </div>
                              )}

                              {/* Footer Controls */}
                              <div className="pt-1.5 border-t border-[#EEF3F8] flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-1.5">
                                  {prod.supportsHidden && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handlePatch(prod, { hidden: !prod.hidden })
                                      }
                                      className={`inline-flex items-center gap-1 h-7 px-2.5 rounded-md border text-[10.5px] font-semibold cursor-pointer ${
                                        prod.hidden
                                          ? 'border-amber-200 bg-amber-50 text-amber-700'
                                          : 'border-[#DCE5EF] bg-[#F8FBFE] text-[#51637D] hover:text-[#17243D]'
                                      }`}
                                    >
                                      {prod.hidden ? (
                                        <>
                                          <Eye className="w-3 h-3" />
                                          <span>Tampilkan Lagi</span>
                                        </>
                                      ) : (
                                        <>
                                          <EyeOff className="w-3 h-3" />
                                          <span>Sembunyikan</span>
                                        </>
                                      )}
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => onJumpToBlock(prod.blockId)}
                                    className="inline-flex items-center gap-1 h-7 px-2.5 rounded-md border border-[#DCE5EF] bg-[#F8FBFE] hover:bg-white text-[10.5px] font-semibold text-[#51637D] hover:text-[#17243D] cursor-pointer"
                                  >
                                    <ExternalLink className="w-3 h-3" />
                                    <span>Edit Desain di Kanvas</span>
                                  </button>
                                </div>

                                {prod.canDelete && prod.itemId && (
                                  <div className="flex items-center gap-1.5">
                                    {isConfirmDel ? (
                                      <>
                                        <button
                                          type="button"
                                          onClick={() => setConfirmDeleteKey(null)}
                                          className="h-7 px-2 rounded-md border border-[#DCE5EF] bg-white text-[10.5px] font-semibold text-[#51637D] cursor-pointer"
                                        >
                                          Batal
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => handleDeleteProduct(prod)}
                                          className="h-7 px-2.5 rounded-md bg-red-600 hover:bg-red-700 text-white text-[10.5px] font-bold cursor-pointer"
                                        >
                                          Hapus Permanen
                                        </button>
                                      </>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteKey(prod.key)}
                                        className="inline-flex items-center gap-1 h-7 px-2 rounded-md border border-[#DCE5EF] bg-white text-[#8FA4BF] hover:text-red-600 hover:border-red-200 text-[10.5px] font-semibold cursor-pointer"
                                      >
                                        <Trash2 className="w-3 h-3" />
                                        <span>Hapus</span>
                                      </button>
                                    )}
                                  </div>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}

interface CanvasProductsHubPreviewProps {
  project: BuilderProject;
  activeProjectId: string;
  selectedProductKey: string;
}

export function CanvasProductsHubPreview({
  project,
  activeProjectId,
  selectedProductKey,
}: CanvasProductsHubPreviewProps) {
  const [scope, setScope] = useState<ProductPreviewScope>('focused');

  const allProducts = useMemo(() => extractEditableCanvasProducts(project), [project]);
  const activeProduct = useMemo(
    () => allProducts.find((p) => p.key === selectedProductKey) ?? allProducts[0] ?? null,
    [allProducts, selectedProductKey]
  );

  const previewProject = useMemo<BuilderProject>(() => {
    if (scope === 'full_page' || !activeProduct) {
      return project;
    }
    const focused = buildFocusedRealCardProject(project, {
      type: 'item',
      groupId: activeProduct.layerGroupId,
      item: {
        key: activeProduct.key,
        blockId: activeProduct.blockId,
        itemId: activeProduct.itemId,
      },
    });
    return focused.blocks.length > 0 ? focused : project;
  }, [project, scope, activeProduct]);

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-white">
      <div className="px-4 py-3 border-b border-[#EEF3F8] bg-white shrink-0 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 min-w-0">
            <h3 className="text-[13px] font-bold text-[#17243D] truncate">Live Preview Produk</h3>
            <span className="text-[10.5px] font-semibold text-[#00A873] shrink-0">
              · Real-time
            </span>
          </div>
          <p className="text-[11px] text-[#5B708B] truncate mt-0.5">
            {scope === 'full_page'
              ? `Halaman Penuh · ${project.title || 'Kanvas'}`
              : activeProduct
              ? `${activeProduct.title || 'Produk'} · ${activeProduct.groupTitle}`
              : 'Belum ada produk di kanvas'}
          </p>
        </div>

        <div className="inline-flex items-center p-0.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] shrink-0">
          <button
            type="button"
            onClick={() => setScope('focused')}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10.5px] font-semibold transition-colors cursor-pointer ${
              scope === 'focused'
                ? 'bg-white text-[#17243D] shadow-2xs'
                : 'text-[#5B708B] hover:text-[#17243D]'
            }`}
          >
            <LayoutGrid className="w-3 h-3" />
            <span>Kartu</span>
          </button>
          <button
            type="button"
            onClick={() => setScope('full_page')}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10.5px] font-semibold transition-colors cursor-pointer ${
              scope === 'full_page'
                ? 'bg-white text-[#17243D] shadow-2xs'
                : 'text-[#5B708B] hover:text-[#17243D]'
            }`}
          >
            <Smartphone className="w-3 h-3" />
            <span>Halaman</span>
          </button>
        </div>
      </div>

      <div className="flex-1 min-h-0 bg-[#F8FBFE] p-3 flex flex-col items-center justify-center overflow-hidden">
        {previewProject.blocks.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-white px-5 py-8 text-center max-w-[280px] space-y-1.5">
            <Package className="w-6 h-6 text-[#8FA4BF] mx-auto" />
            <div className="text-[12px] font-bold text-[#17243D]">Belum ada tampilan produk</div>
            <p className="text-[11px] text-[#64748B] leading-relaxed">
              Tambahkan blok produk di Editor agar live preview kartu muncul otomatis di sini.
            </p>
          </div>
        ) : (
          <div className="w-full max-w-[380px] h-full rounded-2xl border border-[#DCE5EF] bg-white shadow-xs overflow-hidden flex flex-col relative">
            <PageRuntimeRenderer
              key={`produk-live-${activeProjectId || 'preview'}-${scope}-${
                scope === 'focused' ? activeProduct?.key || 'none' : 'full'
              }`}
              projectId={activeProjectId || 'preview'}
              project={previewProject}
              mode="item_preview"
              viewportWidth={370}
            />
          </div>
        )}
      </div>
    </div>
  );
}
