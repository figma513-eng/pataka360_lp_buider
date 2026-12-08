import { useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  ExternalLink,
  Eye,
  EyeOff,
  Image as ImageIcon,
  LayoutGrid,
  MessageCircle,
  Package,
  Plus,
  Repeat,
  Search,
  ShoppingBag,
  Smartphone,
  Tag,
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
  insertDefaultCategoryTabsBlock,
  inspectCategoryBlocksInProject,
  toggleProductCategoriesInProject,
  updateCanvasProductInProject,
} from '../../utils/canvasProductEditor';
import {
  buildFocusedRealCardProject,
  resolveGlobalCartCheckout,
  resolveItemOrderButton,
  resolveItemWaContact,
  resolveOrderCanvasButtons,
  resolveOrderTypeCheckoutConfig,
  resolveOrderWaContacts,
  resolvePrimaryOrderWaContact,
} from '../../utils/cartCheckoutCenter';
import { normalizeWhatsappNumber } from '../../utils/cartHelpers';
import { resolveWhatsappCenter } from '../../utils/whatsappBuilder';
import { PageRuntimeRenderer } from '../PageRuntimeRenderer';

export type ProductPreviewScope = 'focused' | 'full_page';
type ProductEditorSubTab = 'detail' | 'order_wa';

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
  onOpenOrderTypesTab?: () => void;
  onOpenWaContactsTab?: () => void;
  onNotify?: (msg: string) => void;
}

export function CanvasProductsHubLeft({
  project,
  selectedProductKey,
  onSelectProductKey,
  onUpdateProject,
  onJumpToBlock,
  onOpenOrderTypesTab,
  onOpenWaContactsTab,
  onNotify,
}: CanvasProductsHubLeftProps) {
  const [search, setSearch] = useState('');
  const [blockFilter, setBlockFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [newCategoryInput, setNewCategoryInput] = useState('');
  const [editorSubTab, setEditorSubTab] = useState<ProductEditorSubTab>('detail');
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const uploadTargetRef = useRef<EditableCanvasProduct | null>(null);

  const allProducts = useMemo(() => extractEditableCanvasProducts(project), [project]);
  const checkout = useMemo(() => resolveGlobalCartCheckout(project), [project]);
  const waCenter = useMemo(() => resolveWhatsappCenter(project), [project]);
  const orderButtons = useMemo(
    () => resolveOrderCanvasButtons(checkout).filter((b) => b.enabled),
    [checkout]
  );
  const primaryOrderButton = useMemo(
    () => orderButtons.find((b) => b.isPrimary) ?? orderButtons[0] ?? null,
    [orderButtons]
  );
  const waContacts = useMemo(
    () => resolveOrderWaContacts(checkout, waCenter.mainPhone),
    [checkout, waCenter.mainPhone]
  );
  const primaryWaContact = useMemo(
    () => resolvePrimaryOrderWaContact(checkout, waCenter.mainPhone),
    [checkout, waCenter.mainPhone]
  );
  const categoryBlocksSummary = useMemo(
    () => inspectCategoryBlocksInProject(project),
    [project]
  );
  const hasHiddenCategoryBlock = useMemo(
    () =>
      categoryBlocksSummary.categoryTabsBlocks.some((b) => b.hidden) ||
      categoryBlocksSummary.fnbCatalogBlocks.some((b) => !b.showCategories),
    [categoryBlocksSummary]
  );

  // Combine saved custom product categories + categories found on existing canvas products
  const managedCategories = useMemo(() => {
    const saved = (checkout.productCategories ?? [])
      .map((c) => c.trim())
      .filter(Boolean);
    const seen = new Set<string>();
    const list: Array<{ name: string; count: number; isCustom: boolean }> = [];

    const countByNorm = new Map<string, number>();
    for (const p of allProducts) {
      const cat = (p.category ?? '').trim();
      if (!cat) continue;
      const norm = cat.toLowerCase();
      countByNorm.set(norm, (countByNorm.get(norm) ?? 0) + 1);
    }

    for (const name of saved) {
      const norm = name.toLowerCase();
      if (seen.has(norm)) continue;
      seen.add(norm);
      list.push({ name, count: countByNorm.get(norm) ?? 0, isCustom: true });
    }
    for (const p of allProducts) {
      const name = (p.category ?? '').trim();
      if (!name) continue;
      const norm = name.toLowerCase();
      if (seen.has(norm)) continue;
      seen.add(norm);
      list.push({ name, count: countByNorm.get(norm) ?? 0, isCustom: false });
    }
    return list;
  }, [checkout.productCategories, allProducts]);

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
    const catNorm = categoryFilter === 'all' ? '' : categoryFilter.toLowerCase();
    const bucketMap = new Map<string, ProductGroupBucket>();

    for (const prod of allProducts) {
      if (blockFilter !== 'all' && prod.blockId !== blockFilter) continue;
      if (catNorm && (prod.category ?? '').trim().toLowerCase() !== catNorm) continue;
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
  }, [allProducts, search, blockFilter, categoryFilter]);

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

  const handleAddCategory = () => {
    const cleaned = newCategoryInput.trim();
    if (!cleaned) return;
    const exists = managedCategories.some(
      (c) => c.name.toLowerCase() === cleaned.toLowerCase()
    );
    if (!exists) {
      onUpdateProject((prev) => {
        const cur = resolveGlobalCartCheckout(prev);
        const existingSaved = (cur.productCategories ?? []).map((x) => x.trim()).filter(Boolean);
        return {
          ...prev,
          cartCheckout: {
            ...cur,
            productCategories: [...existingSaved, cleaned],
          },
        };
      });
      onNotify?.(`Kategori "${cleaned}" ditambahkan.`);
    }
    setNewCategoryInput('');
    setIsAddingCategory(false);
  };

  const handleRemoveCustomCategory = (catName: string) => {
    onUpdateProject((prev) => {
      const cur = resolveGlobalCartCheckout(prev);
      const nextSaved = (cur.productCategories ?? []).filter(
        (c) => c.trim().toLowerCase() !== catName.toLowerCase()
      );
      return {
        ...prev,
        cartCheckout: {
          ...cur,
          productCategories: nextSaved,
        },
      };
    });
    if (categoryFilter.toLowerCase() === catName.toLowerCase()) {
      setCategoryFilter('all');
    }
    onNotify?.(`Kategori "${catName}" dihapus dari daftar.`);
  };

  const handleAssignItemOrderButton = (prod: EditableCanvasProduct, buttonId: string) => {
    onUpdateProject((prev) => {
      const cur = resolveGlobalCartCheckout(prev);
      const nextMap = { ...(cur.itemOrderButtonMap ?? {}) };
      if (!buttonId) {
        delete nextMap[prod.key];
      } else {
        nextMap[prod.key] = buttonId;
      }
      return {
        ...prev,
        cartCheckout: {
          ...cur,
          itemOrderButtonMap: nextMap,
        },
      };
    });
    const label =
      orderButtons.find((b) => b.id === buttonId)?.label ||
      primaryOrderButton?.label ||
      'Tipe Utama';
    onNotify?.(`Tipe order "${prod.title || 'Produk'}" diubah ke ${label}.`);
  };

  const handleAssignItemWaContact = (prod: EditableCanvasProduct, contactTarget: string) => {
    onUpdateProject((prev) => {
      const cur = resolveGlobalCartCheckout(prev);
      const nextMap = { ...(cur.itemWaPhoneMap ?? {}) };
      const cleaned = contactTarget.trim();
      if (!cleaned) {
        delete nextMap[prod.key];
      } else {
        nextMap[prod.key] = cleaned;
      }
      return {
        ...prev,
        cartCheckout: {
          ...cur,
          itemWaPhoneMap: nextMap,
        },
      };
    });
    onNotify?.(`WA tujuan "${prod.title || 'Produk'}" diperbarui.`);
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
      setEditorSubTab('detail');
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
    <section className="order-hub-admin-panel flex flex-col lg:flex-1 min-h-0 overflow-hidden">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Header Profil Usaha Style — Ringkas di atas kanvas */}
      <div className="px-1 pt-0.5 pb-3 shrink-0 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-white border border-[#C5DCDC] shadow-[0_2px_4px_-1px_rgba(31,29,72,0.06)] text-[#1F9D97] flex items-center justify-center shrink-0">
              <Package className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-[12.5px] font-bold text-[#1F1D48] tracking-[-0.01em] truncate">
                  Produk Kamu
                </h2>
                <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-white border border-[#C5DCDC] text-[#1F9D97] text-[10.5px] font-bold tabular-nums shrink-0">
                  {allProducts.length} produk · {managedCategories.length} kategori
                </span>
              </div>
            </div>
          </div>
          {onOpenOrderTypesTab && (
            <button
              type="button"
              onClick={onOpenOrderTypesTab}
              className="inline-flex items-center gap-1 h-8 px-3 rounded-full border border-[#C5DCDC] bg-white hover:border-[#1F9D97] hover:bg-[#E4F7F6] text-[12px] font-semibold text-[#1F1D48] hover:text-[#1F9D97] shadow-[0_2px_4px_-1px_rgba(31,29,72,0.06)] cursor-pointer whitespace-nowrap transition-colors"
            >
              <span>Tipe &amp; Tombol</span>
              <ArrowRight className="w-3 h-3 text-[#1F9D97]" />
            </button>
          )}
        </div>

        {/* Floating Search & Category Filter Card */}
        <div className="rounded-2xl border border-[#C5DCDC] bg-white shadow-[0_2px_4px_-1px_rgba(31,29,72,0.06)] p-3 space-y-2.5">
        {/* Search & Block Filter */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[160px]">
            <Search className="w-3.5 h-3.5 text-[#1F9D97] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama produk, harga, atau kategori..."
              className="w-full h-9 pl-8.5 pr-3 rounded-xl border border-[#C5DCDC] bg-[#F4FAFA] focus:bg-white text-[12px] text-[#1F1D48] placeholder:text-[#8FA8A8] outline-none focus:border-[#1F9D97]"
            />
          </div>
          {blockOptions.length > 1 && (
            <select
              value={blockFilter}
              onChange={(e) => setBlockFilter(e.target.value)}
              aria-label="Filter blok produk"
              className="h-9 px-3 rounded-xl border border-[#C5DCDC] bg-[#F4FAFA] focus:bg-white text-[12px] font-semibold text-[#1F1D48] outline-none focus:border-[#1F9D97] max-w-[200px] cursor-pointer"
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

        {/* Kategori Produk Filter & Quick-Add Bar */}
        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
          <button
            type="button"
            onClick={() => setCategoryFilter('all')}
            className={`h-7 px-3 rounded-full text-[12px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              categoryFilter === 'all'
                ? 'bg-[#1F9D97] text-white shadow-[0_2px_4px_-1px_rgba(31,29,72,0.12)]'
                : 'bg-[#DCEAEA]/70 text-[#1F1D48]/80 hover:text-[#1F1D48] hover:bg-[#E4F7F6]'
            }`}
          >
            Semua ({allProducts.length})
          </button>

          {managedCategories.map((cat) => {
            const isActive = categoryFilter.toLowerCase() === cat.name.toLowerCase();
            return (
              <div
                key={cat.name}
                className={`inline-flex items-center h-7 rounded-lg border transition-colors ${
                  isActive
                    ? 'bg-[#ECFDF6] border-[#00C98A] text-[#059669]'
                    : 'bg-white border-[#DCE5EF] text-[#17243D] hover:border-[#BFD0E2]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setCategoryFilter(isActive ? 'all' : cat.name)}
                  className="h-full px-2.5 text-[11px] font-semibold cursor-pointer whitespace-nowrap tabular-nums"
                >
                  {cat.name} ({cat.count})
                </button>
                {cat.isCustom && (
                  <button
                    type="button"
                    onClick={() => handleRemoveCustomCategory(cat.name)}
                    title={`Hapus kategori ${cat.name}`}
                    className="h-full px-1.5 text-[#8FA4BF] hover:text-red-500 cursor-pointer border-l border-[#EEF3F8]"
                  >
                    <X className="w-2.5 h-2.5" />
                  </button>
                )}
              </div>
            );
          })}

          {isAddingCategory ? (
            <div className="inline-flex items-center gap-1 h-7">
              <input
                type="text"
                autoFocus
                value={newCategoryInput}
                onChange={(e) => setNewCategoryInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddCategory();
                  } else if (e.key === 'Escape') {
                    setIsAddingCategory(false);
                    setNewCategoryInput('');
                  }
                }}
                placeholder="Nama kategori..."
                className="h-7 w-32 px-2 rounded-lg border border-[#00C98A] bg-white text-[11px] text-[#17243D] outline-none"
              />
              <button
                type="button"
                onClick={handleAddCategory}
                title="Simpan kategori"
                className="h-7 px-2 rounded-lg bg-[#00C98A] hover:bg-[#00B37B] text-white text-[10.5px] font-semibold cursor-pointer"
              >
                <Check className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsAddingCategory(false);
                  setNewCategoryInput('');
                }}
                title="Batal"
                className="h-7 px-1.5 rounded-lg border border-[#DCE5EF] bg-white text-[#5B708B] hover:text-[#17243D] cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setIsAddingCategory(true)}
              className="inline-flex items-center gap-1 h-7 px-2.5 rounded-lg border border-dashed border-[#00C98A]/70 bg-[#ECFDF6]/40 hover:bg-[#ECFDF6] text-[11px] font-semibold text-[#059669] cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3 h-3" />
              <span>Kategori</span>
            </button>
          )}
        </div>

        {/* Status & Sinkron Blok Kategori Kanvas (Pindahan dari Usaha & WA) */}
        <div className="pt-2 border-t border-[#EEF3F8] flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-[#5B708B]">
          <span className="truncate">
            {categoryBlocksSummary.totalConnected > 0
              ? `Blok Kategori Kanvas aktif · ${categoryBlocksSummary.categoryTabsBlocks.length} Tombol Kategori · ${categoryBlocksSummary.fnbCatalogBlocks.length} Katalog F&B`
              : 'Blok Tombol Kategori belum terpasang di kanvas'}
          </span>
          <div className="flex items-center gap-1.5 shrink-0">
            {hasHiddenCategoryBlock && (
              <button
                type="button"
                onClick={() => {
                  onUpdateProject((prev) => toggleProductCategoriesInProject(prev, true));
                  onNotify?.('Seluruh alat dan blok Kategori Produk di kanvas telah ditampilkan.');
                }}
                className="inline-flex items-center gap-1 h-6 px-2 rounded-md bg-[#00C98A] hover:bg-[#00B37B] text-white text-[10px] font-semibold cursor-pointer whitespace-nowrap"
              >
                <Check className="w-3 h-3" />
                <span>Tampilkan Semua</span>
              </button>
            )}
            {categoryBlocksSummary.firstBlockId ? (
              <button
                type="button"
                onClick={() => onJumpToBlock(categoryBlocksSummary.firstBlockId!)}
                className="inline-flex items-center gap-1 h-6 px-2 rounded-md border border-[#DCE5EF] bg-white hover:border-[#00C98A] text-[10px] font-semibold text-[#17243D] cursor-pointer whitespace-nowrap"
              >
                <ExternalLink className="w-2.5 h-2.5 text-[#00A873]" />
                <span>Atur Blok Kategori</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onUpdateProject((prev) => insertDefaultCategoryTabsBlock(prev).project);
                  onNotify?.('Blok Tombol Kategori ditambahkan ke kanvas dan terhubung aktif.');
                }}
                className="inline-flex items-center gap-1 h-6 px-2 rounded-md border border-[#00C98A]/50 bg-[#ECFDF6]/40 hover:bg-[#ECFDF6] text-[10px] font-semibold text-[#059669] cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-2.5 h-2.5" />
                <span>Pasang Blok Kategori</span>
              </button>
            )}
          </div>
        </div>
        </div>
      </div>

      {/* Floating Product Group Cards */}
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain pr-1 pb-2 space-y-3">
        {allProducts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#C5DCDC] bg-white p-7 text-center space-y-2 shadow-[0_2px_4px_-1px_rgba(31,29,72,0.06)]">
            <Package className="w-6 h-6 text-[#1F9D97] mx-auto" />
            <div className="text-[12px] font-bold text-[#1F1D48]">
              Belum ada produk nih
            </div>
            <p className="text-[12px] text-[#5A7575] max-w-xs mx-auto leading-relaxed">
              Yuk, tambahin blok Menu F&amp;B, Katalog Produk, Hero Slider, atau Kartu Produk di Editor dulu biar bisa kamu atur di sini.
            </p>
          </div>
        ) : groups.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#C5DCDC] bg-white p-6 text-center space-y-2 shadow-[0_2px_4px_-1px_rgba(31,29,72,0.06)]">
            <div className="text-[12px] text-[#5A7575]">
              Produk yang dicari nggak ketemu. Coba kata kunci atau kategori lain ya.
            </div>
            {categoryFilter !== 'all' && (
              <button
                type="button"
                onClick={() => setCategoryFilter('all')}
                className="h-8 px-3 rounded-full border border-[#C5DCDC] bg-white text-[12px] font-semibold text-[#1F1D48] cursor-pointer"
              >
                Lihat Semua Kategori
              </button>
            )}
          </div>
        ) : (
          groups.map((grp) => {
            const isCollapsed =
              Boolean(collapsedGroups[grp.blockId]) &&
              search.trim().length === 0 &&
              categoryFilter === 'all';
            return (
              <div
                key={grp.blockId}
                className="rounded-2xl border border-[#C5DCDC] bg-white shadow-[0_2px_4px_-1px_rgba(31,29,72,0.06)] overflow-hidden"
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
                    <span className="text-[10.5px] text-[#5B708B] truncate shrink-0">
                      · {grp.blockTypeLabel} ·{' '}
                      <span className="font-semibold text-[#00A873] tabular-nums">
                        {grp.items.length}
                      </span>
                    </span>
                  </button>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {grp.canAddSibling && (
                      <button
                        type="button"
                        onClick={() => handleAddProduct(grp.blockId, grp.groupTitle)}
                        className="inline-flex items-center gap-1 h-6 px-2 rounded-md bg-[#00C98A] hover:bg-[#00B37B] text-white text-[10.5px] font-semibold cursor-pointer whitespace-nowrap"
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
                      const explicitOrderBtnId = checkout.itemOrderButtonMap?.[prod.key] ?? '';
                      const resolvedBtn =
                        resolveItemOrderButton(checkout, prod.key) ?? primaryOrderButton;
                      const explicitWaTarget = checkout.itemWaPhoneMap?.[prod.key] ?? '';
                      const resolvedWa = resolveItemWaContact(
                        checkout,
                        prod.key,
                        waCenter.mainPhone,
                        prod.blockId,
                        resolvedBtn?.id
                      );

                      return (
                        <div
                          key={prod.key}
                          className={`transition-colors ${
                            isSelected ? 'bg-[#ECFDF6]/35' : 'bg-white hover:bg-[#FAFBFD]'
                          }`}
                        >
                          {/* Compact Row Header with clean unboxed metadata */}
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
                              <div className="flex items-center gap-2 min-w-0">
                                <span
                                  className={`text-[12px] font-bold truncate ${
                                    prod.hidden ? 'text-[#94A3B8] line-through' : 'text-[#17243D]'
                                  }`}
                                >
                                  {prod.title || 'Tanpa Nama'}
                                </span>
                                <span className="text-[11.5px] font-bold text-[#059669] tabular-nums shrink-0">
                                  {prod.price || 'Harga kosong'}
                                </span>
                                {prod.originalPrice && (
                                  <span className="text-[#94A3B8] line-through tabular-nums text-[10px] shrink-0">
                                    {prod.originalPrice}
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-1.5 mt-0.5 text-[10.5px] text-[#5B708B] truncate">
                                {prod.category && (
                                  <>
                                    <span className="font-medium text-[#334155]">
                                      {prod.category}
                                    </span>
                                    <span aria-hidden="true">·</span>
                                  </>
                                )}
                                <span>{resolvedBtn?.label || 'Pesanan'}</span>
                                <span aria-hidden="true">·</span>
                                <span className="truncate">
                                  {resolvedWa.label || primaryWaContact.name || 'WA Utama'}
                                </span>
                                {prod.hidden && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="text-amber-700 font-semibold">
                                      Disembunyikan
                                    </span>
                                  </>
                                )}
                              </div>
                            </div>

                            <span
                              className={`px-2 py-0.5 rounded-md text-[10px] font-semibold shrink-0 whitespace-nowrap ${
                                isSelected
                                  ? 'bg-[#00C98A] text-white'
                                  : 'bg-[#F0F5FA] text-[#51637D]'
                              }`}
                            >
                              {isSelected ? 'Diedit' : 'Edit'}
                            </span>
                          </div>

                          {/* Expanded Inline Update Produk Form — 2 Clean Sub-Tabs */}
                          {isSelected && (
                            <div className="px-3.5 pb-3.5 pt-2.5 border-t border-[#DCE5EF] bg-white space-y-3">
                              {/* Mini Segmented Sub-Tab inside Product Editor */}
                              <div className="flex items-center justify-between gap-2">
                                <div className="inline-flex items-center p-0.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] gap-0.5">
                                  <button
                                    type="button"
                                    onClick={() => setEditorSubTab('detail')}
                                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                                      editorSubTab === 'detail'
                                        ? 'bg-white text-[#17243D] shadow-2xs'
                                        : 'text-[#51637D] hover:text-[#17243D]'
                                    }`}
                                  >
                                    Detail Produk
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setEditorSubTab('order_wa')}
                                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                                      editorSubTab === 'order_wa'
                                        ? 'bg-white text-[#17243D] shadow-2xs'
                                        : 'text-[#51637D] hover:text-[#17243D]'
                                    }`}
                                  >
                                    Order &amp; Tujuan WA
                                  </button>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => onJumpToBlock(prod.blockId)}
                                  className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-[#5B708B] hover:text-[#00A873] cursor-pointer whitespace-nowrap"
                                >
                                  <ExternalLink className="w-3 h-3" />
                                  <span>Desain Kanvas</span>
                                </button>
                              </div>

                              {editorSubTab === 'detail' ? (
                                <div className="space-y-2.5">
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
                                        onChange={(e) =>
                                          handlePatch(prod, { title: e.target.value })
                                        }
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
                                        onChange={(e) =>
                                          handlePatch(prod, { price: e.target.value })
                                        }
                                        placeholder="Contoh: Rp 35.000"
                                        className="w-full h-8 px-2.5 rounded-md border border-[#DCE5EF] bg-[#F8FBFE] focus:bg-white text-[11.5px] font-semibold text-[#17243D] outline-none focus:border-[#00C98A]"
                                      />
                                    </div>
                                  </div>

                                  {/* Kategori Produk (Select from managed list or custom) + Badge / Harga Coret */}
                                  {(prod.supportsCategory ||
                                    prod.supportsBadge ||
                                    prod.supportsOriginalPrice) && (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                      {prod.supportsCategory && (
                                        <div>
                                          <label className="block text-[10.5px] font-semibold text-[#5B708B] mb-1">
                                            Kategori Produk
                                          </label>
                                          <div className="flex items-center gap-1">
                                            {managedCategories.length > 0 ? (
                                              <select
                                                value={prod.category ?? ''}
                                                onChange={(e) =>
                                                  handlePatch(prod, { category: e.target.value })
                                                }
                                                className="flex-1 min-w-0 h-7 px-2 rounded-md border border-[#DCE5EF] bg-[#F8FBFE] focus:bg-white text-[11px] font-semibold text-[#17243D] outline-none focus:border-[#00C98A] cursor-pointer"
                                              >
                                                <option value="">Tanpa Kategori</option>
                                                {managedCategories.map((c) => (
                                                  <option key={c.name} value={c.name}>
                                                    {c.name}
                                                  </option>
                                                ))}
                                              </select>
                                            ) : (
                                              <input
                                                type="text"
                                                value={prod.category ?? ''}
                                                onChange={(e) =>
                                                  handlePatch(prod, { category: e.target.value })
                                                }
                                                placeholder="Contoh: Makanan, Minuman..."
                                                className="flex-1 min-w-0 h-7 px-2.5 rounded-md border border-[#DCE5EF] bg-[#F8FBFE] focus:bg-white text-[11px] text-[#17243D] outline-none focus:border-[#00C98A]"
                                              />
                                            )}
                                            <button
                                              type="button"
                                              onClick={() => setIsAddingCategory(true)}
                                              title="Tambah kategori baru"
                                              className="inline-flex items-center justify-center w-7 h-7 rounded-md border border-[#DCE5EF] bg-white hover:border-[#00C98A] text-[#059669] cursor-pointer shrink-0"
                                            >
                                              <Plus className="w-3 h-3" />
                                            </button>
                                          </div>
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
                                              handlePatch(prod, {
                                                originalPrice: e.target.value,
                                              })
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
                                </div>
                              ) : (
                                /* Sub-Tab 2: Order & Tujuan WA */
                                <div className="space-y-2.5">
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                    {/* Tipe Order Produk */}
                                    <div className="p-2.5 rounded-lg border border-[#DCE5EF] bg-[#F8FBFE] space-y-1.5">
                                      <div className="flex items-center justify-between gap-1">
                                        <label className="text-[10.5px] font-bold text-[#17243D] flex items-center gap-1">
                                          <Tag className="w-3 h-3 text-[#00A873]" />
                                          <span>Tipe Order Produk</span>
                                        </label>
                                        {resolvedBtn && (
                                          <span className="text-[10px] font-semibold text-[#5B708B]">
                                            {resolvedBtn.destination === 'loop_pesanan'
                                              ? 'Pop-Up'
                                              : 'Langsung WA'}
                                          </span>
                                        )}
                                      </div>
                                      <select
                                        value={explicitOrderBtnId}
                                        onChange={(e) =>
                                          handleAssignItemOrderButton(prod, e.target.value)
                                        }
                                        className="w-full h-8 px-2 rounded-md border border-[#DCE5EF] bg-white text-[11px] font-semibold text-[#17243D] outline-none focus:border-[#00C98A] cursor-pointer"
                                      >
                                        <option value="">
                                          Ikut Utama ({primaryOrderButton?.label || 'Bawaan'})
                                        </option>
                                        {orderButtons.map((btn) => (
                                          <option key={btn.id} value={btn.id}>
                                            {btn.label} (
                                            {btn.destination === 'loop_pesanan'
                                              ? 'Pop-Up Pesanan'
                                              : 'Langsung WA'}
                                            )
                                          </option>
                                        ))}
                                      </select>
                                      {onOpenOrderTypesTab && (
                                        <button
                                          type="button"
                                          onClick={onOpenOrderTypesTab}
                                          className="text-[10px] font-semibold text-[#059669] hover:underline cursor-pointer"
                                        >
                                          Ubah warna, ikon &amp; daftar tipe →
                                        </button>
                                      )}
                                    </div>

                                    {/* WA Tujuan Produk (Progressive Disclosure) */}
                                    <div className="p-2.5 rounded-lg border border-[#DCE5EF] bg-[#F8FBFE] space-y-1.5">
                                      <div className="flex items-center justify-between gap-1">
                                        <label className="text-[10.5px] font-bold text-[#17243D] flex items-center gap-1">
                                          <MessageCircle className="w-3 h-3 text-[#00A873]" />
                                          <span>WA Tujuan</span>
                                        </label>
                                        <span className="text-[10px] font-mono text-[#059669] tabular-nums">
                                          {resolvedWa.phone
                                            ? `+${normalizeWhatsappNumber(resolvedWa.phone)}`
                                            : 'Belum diisi'}
                                        </span>
                                      </div>
                                      {waContacts.length > 1 ? (
                                        <select
                                          value={explicitWaTarget}
                                          onChange={(e) =>
                                            handleAssignItemWaContact(prod, e.target.value)
                                          }
                                          className="w-full h-8 px-2 rounded-md border border-[#DCE5EF] bg-white text-[11px] font-semibold text-[#17243D] outline-none focus:border-[#00C98A] cursor-pointer"
                                        >
                                          <option value="">
                                            Ikut Bawaan (
                                            {primaryWaContact.name || 'WA Utama'})
                                          </option>
                                          {waContacts.map((c) => (
                                            <option key={c.id} value={`contact:${c.id}`}>
                                              {c.name}
                                              {c.phone ? ` (${c.phone})` : ''}
                                            </option>
                                          ))}
                                        </select>
                                      ) : (
                                        <div className="h-8 px-2.5 rounded-md border border-[#DCE5EF] bg-white flex items-center justify-between gap-2 text-[11px]">
                                          <span className="font-semibold text-[#17243D] truncate">
                                            {primaryWaContact.name || 'WA Utama'}
                                          </span>
                                          {onOpenWaContactsTab && (
                                            <button
                                              type="button"
                                              onClick={onOpenWaContactsTab}
                                              className="text-[10px] font-semibold text-[#059669] hover:underline cursor-pointer shrink-0 whitespace-nowrap"
                                            >
                                              + Admin WA
                                            </button>
                                          )}
                                        </div>
                                      )}
                                      <p className="text-[10px] text-[#64748B]">
                                        {waContacts.length > 1
                                          ? 'Pesanan produk ini otomatis dikirim ke admin terpilih.'
                                          : 'Tambah nomor WA di Usaha & WA jika ingin memecah pesanan per admin.'}
                                      </p>
                                    </div>
                                  </div>
                                </div>
                              )}

                              {/* Footer Controls */}
                              <div className="pt-2 border-t border-[#EEF3F8] flex flex-wrap items-center justify-between gap-2">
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
  const checkout = useMemo(() => resolveGlobalCartCheckout(project), [project]);
  const waCenter = useMemo(() => resolveWhatsappCenter(project), [project]);

  const activeProduct = useMemo(
    () => allProducts.find((p) => p.key === selectedProductKey) ?? allProducts[0] ?? null,
    [allProducts, selectedProductKey]
  );

  const activeProductMeta = useMemo(() => {
    if (!activeProduct) return null;
    const buttons = resolveOrderCanvasButtons(checkout).filter((b) => b.enabled);
    const primaryBtn = buttons.find((b) => b.isPrimary) ?? buttons[0] ?? null;
    const resolvedBtn =
      resolveItemOrderButton(checkout, activeProduct.key) ?? primaryBtn;
    const resolvedWa = resolveItemWaContact(
      checkout,
      activeProduct.key,
      waCenter.mainPhone,
      activeProduct.blockId,
      resolvedBtn?.id
    );
    const cfg = resolvedBtn
      ? resolveOrderTypeCheckoutConfig(checkout, resolvedBtn)
      : null;
    return {
      orderLabel: resolvedBtn?.label || 'Pesanan',
      isLoop: (resolvedBtn?.destination ?? 'loop_pesanan') === 'loop_pesanan',
      waLabel: resolvedWa.label || 'WA Utama',
      waPhone: resolvedWa.phone ? `+${normalizeWhatsappNumber(resolvedWa.phone)}` : '',
      unitLabel: cfg?.unitLabel || 'produk',
    };
  }, [activeProduct, checkout, waCenter.mainPhone]);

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
      <div className="px-4 py-3 border-b border-[#D5E6E6] bg-white shrink-0 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 min-w-0">
            <h3 className="text-[13px] font-bold text-[#1F1D48] truncate">Tampilan Produk</h3>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#E4F7F6] text-[10px] font-bold text-[#1F9D97] shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-[#1F9D97]" aria-hidden="true" />
              Langsung
            </span>
          </div>
          <p className="text-[11px] text-[#5A7575] truncate mt-0.5">
            {scope === 'full_page'
              ? `Halaman Penuh · ${project.title || 'Kanvas'}`
              : activeProduct
              ? `${activeProduct.title || 'Produk'} · ${activeProduct.groupTitle}`
              : 'Belum ada produk nih'}
          </p>
        </div>

        <div className="inline-flex items-center p-0.5 rounded-full bg-[#E4F7F6]/80 border border-[#C5DCDC] shrink-0">
          <button
            type="button"
            onClick={() => setScope('focused')}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              scope === 'focused'
                ? 'bg-white text-[#1F9D97] shadow-2xs'
                : 'text-[#1F1D48]/70 hover:text-[#1F1D48]'
            }`}
          >
            <LayoutGrid className="w-3 h-3" />
            <span>Kartu</span>
          </button>
          <button
            type="button"
            onClick={() => setScope('full_page')}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              scope === 'full_page'
                ? 'bg-white text-[#1F9D97] shadow-2xs'
                : 'text-[#1F1D48]/70 hover:text-[#1F1D48]'
            }`}
          >
            <Smartphone className="w-3 h-3" />
            <span>Halaman</span>
          </button>
        </div>
      </div>

      <div className="flex-1 min-h-0 bg-[#EFF6F6] p-3 flex flex-col items-center justify-center overflow-hidden">
        {previewProject.blocks.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#C5DCDC] bg-white px-5 py-8 text-center max-w-[280px] space-y-1.5">
            <Package className="w-6 h-6 text-[#1F9D97] mx-auto" />
            <div className="text-[12px] font-bold text-[#1F1D48]">Belum ada produk buat ditampilin</div>
            <p className="text-[11px] text-[#5A7575] leading-relaxed">
              Tambah blok produk dulu di Editor biar tampilannya langsung muncul di sini.
            </p>
          </div>
        ) : (
          <div className="order-hub-preview-isolation w-full max-w-[380px] h-full rounded-2xl border border-[#C5DCDC] bg-white shadow-xs overflow-hidden flex flex-col relative">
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

      {/* Live Footer Summary Strip for Focused Product */}
      {activeProductMeta && (
        <div className="px-3.5 py-2 border-t border-[#D5E6E6] bg-white shrink-0 flex items-center justify-between gap-2 text-[10.5px] text-[#5A7575]">
          <div className="flex items-center gap-1.5 min-w-0 truncate">
            {activeProductMeta.isLoop ? (
              <Repeat className="w-3 h-3 text-[#1F9D97] shrink-0" />
            ) : (
              <MessageCircle className="w-3 h-3 text-[#1F9D97] shrink-0" />
            )}
            <span className="font-semibold text-[#1F1D48] truncate">
              {activeProductMeta.orderLabel}
            </span>
            <span aria-hidden="true">·</span>
            <span className="truncate">
              {activeProductMeta.waLabel}
              {activeProductMeta.waPhone ? ` (${activeProductMeta.waPhone})` : ''}
            </span>
          </div>
          <span className="shrink-0 tabular-nums font-semibold text-[#1F1D48]">
            Satuan: {activeProductMeta.unitLabel}
          </span>
        </div>
      )}
    </div>
  );
}
