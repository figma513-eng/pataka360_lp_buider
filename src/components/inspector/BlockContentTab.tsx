import React, { useEffect, useState, type CSSProperties } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ArrowUpRight,
  CheckCircle2,
  ChevronLeft,
  Copy,
  Eye,
  EyeOff,
  FileText,
  Image as ImageIcon,
  ListOrdered,
  Loader2,
  MessageCircle,
  MousePointerClick,
  Plus,
  RotateCcw,
  Settings2,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Trash2,
  Type,
  Upload,
  Video,
  Wand2,
  X,
} from 'lucide-react';
import {
  AdvanceOptions,
  BlockStyle,
  BlockType,
  BottomNavbarConfig,
  BuilderBlock,
  BuilderSubPage,
  CarouselItem,
  CatalogItem,
  CatalogProductType,
  CategoryJumpItem,
  CategoryLineIconKey,
  ConsultFormField,
  ConsultQuestionItem,
  CustomFieldInputType,
  FloatingCartPosition,
  FnbHeroSlideItem,
  FnbImageShape,
  FnbMenuItem,
  GlobalCartCheckoutConfig,
  InteractiveBoxItem,
  MenuIconAction,
  MenuIconSheetPosition,
  MixRasaFlavorItem,
  OrbitMenuItem,
  PageTheme,
  ProductBoxRevealItem,
  ShowcaseCardVariant,
  ShowcaseFeeItem,
  SocialFollowerAccount,
  SocialLinkItem,
  SocialPlatform,
  SocialPostItem,
  TextAlign,
  TrainingCustomBox,
  TrainingMediaItem,
  TrainingProgramItem,
  UniversalActionType,
  WhatsappCenterConfig,
} from '../../types/builder';
import { CATEGORY_LINE_ICONS, CATEGORY_QUICK_EMOJIS } from '../../utils/categoryIcons';
import {
  FNB_IMAGE_SHAPE_OPTIONS,
  makeFnbBlockKey,
  makeFnbMenuKey,
  moveFnbCatalogEntry,
  resolveFnbItemImageGeometry,
} from '../../utils/fnbHelpers';
import { DynamicFormBuilderEditor } from './DynamicFormBuilderEditor';
import { UniversalClickActionEditor } from './UniversalClickActionEditor';
import {
  BLOCK_TYPE_NAMES,
  BOX_REVEAL_WATCH_ROSE_SVG,
  BOX_SHOE_PRESTO_SVG,
  CAROUSEL_SAMPLE_1_SVG,
  CAROUSEL_SAMPLE_2_SVG,
  CAROUSEL_SAMPLE_3_SVG,
  CULINARY_DISH_NOODLE_SVG,
  DEFAULT_ORBIT_MENU_ITEMS,
  DEFAULT_STYLE,
  FNB_CUP_CARAMEL_SVG,
  MAPS_LOCATION_SVG,
  MIX_RASA_PEPPERONI_SVG,
  PRODUCT_CARD_SVG,
  STUDIO_JACKET_GREY_SVG,
  createBlock,
  createId,
} from '../../data/presets';
import {
  getDefaultCustomerFields,
  getDefaultTrainingFormFields,
  isDigitalProductType,
  resolveCatalogCustomerFields,
  resolveTrainingFormFields,
} from '../../utils/cartHelpers';
import { SOCIAL_PLATFORMS, SOCIAL_PLATFORM_LIST } from '../../utils/socialIcons';
import {
  readVideoFileSafe,
  removeSolidBackgroundFromImage,
  uploadCompressedImageOrFallback,
} from '../../utils/imageHelpers';
import { FONT_OPTIONS } from '../../utils/fontHelpers';
import { cloneBlockDeep } from '../../utils/treeHelpers';
import { removeSelectedItemByIdOrIndex } from '../../utils/itemListHelpers';
import { ButtonGlyph } from '../ButtonIcon';
import { IconPicker } from '../IconPicker';
import { CardButtonPositionPicker } from '../CardButtonPositionPicker';
import { MultiButtonConfigPanel } from '../MultiButtonConfigPanel';
import { RichTextEditor } from '../RichTextEditor';
import { SocialGlyph } from '../SocialIcon';
import { useUiLabel } from '../../contexts/UiLabelsContext';
import { ThemeOverrideTokenKey, withLocalThemeTokenPatch } from '../../utils/blockThemeHelpers';
import {
  ContentSectionKey,
  ExtractedSubLayer,
  isSubLayerDeleted,
  isSubLayerHidden,
  resolveShowcaseCardUnifiedEntries,
  restoreSubLayer,
  toggleSubLayerVisibility,
} from '../../utils/layerStructure';
import {
  isShowAllCategoryButton,
  listCategoryTargets,
} from '../../utils/categoryMatching';
import {
  AccordionSection,
  ItemOverflowMenu,
  MediaSourceInput,
  SectionEmptyNote,
  SegmentedControl,
  SliderRow,
  ToggleSwitch,
} from './InspectorPrimitives';
import { ColorLibraryPicker } from './ColorLibraryPicker';
import { CardActionButtonsEditor } from './CardActionButtonsEditor';
import { ProductElementsEditor } from './ProductElementsEditor';
import {
  canConfigureProductElements,
  resolveProductElementsVisibility,
} from '../../utils/productElements';
import {
  resolveItemOrderButton,
  resolveOrderCanvasButtons,
} from '../../utils/cartCheckoutCenter';
import { resolveStandaloneToolButtonStyle } from '../../utils/cardActionResolver';
import { resolveBlockAction } from '../../utils/universalLayerHelpers';
import {
  DEFAULT_CONSULT_FORM_FIELDS,
  DEFAULT_CONSULT_QUESTIONS,
} from '../ConsultFloatingWidget';

interface BlockContentTabProps {
  selectedBlock: BuilderBlock;
  selectedSubLayer?: ExtractedSubLayer | null;
  onClearSubLayer?: () => void;
  onSelectSubLayer?: (blockId: string, subLayerId: string | null) => void;
  allBlocks?: BuilderBlock[];
  pages?: BuilderSubPage[];
  bottomNavbar?: BottomNavbarConfig;
  activeSubPageId?: string | null;
  whatsappCenter?: WhatsappCenterConfig;
  cartCheckout?: GlobalCartCheckoutConfig;
  onUpdateCartCheckout?: (
    updater: (prev: GlobalCartCheckoutConfig) => GlobalCartCheckoutConfig
  ) => void;
  theme: PageTheme;
  advanceOptions: AdvanceOptions;
  onUpdateAdvanceOptions: (patch: Partial<AdvanceOptions>) => void;
  onUpdateBlock: (id: string, updater: (block: BuilderBlock) => BuilderBlock) => void;
  onDuplicateBlock: (id: string) => void;
  onAddChildToContainer: (containerId: string, type: BlockType) => void;
  onAddChildToActionSheet?: (ownerId: string, type: BlockType) => void;
  onAddChildToCardFooter?: (cardId: string, type: BlockType) => void;
  onSelectSubPage?: (pageId: string | null) => void;
  onAddSubPage?: () => string | null;
  onSelectBlock?: (id: string) => void;
  onSetUploadError: (msg: string | null) => void;
  onOpenWaCheckoutCenter?: (
    tab?: 'produk' | 'wa' | 'checkout' | 'jalur' | 'kapsul' | 'terhubung' | 'catatan_stok'
  ) => void;
}

type ContentSectionId = ContentSectionKey;

function rangeProgressStyle(current: number, min: number, max: number): CSSProperties {
  const span = max - min;
  const pct = span > 0 ? Math.max(0, Math.min(100, ((current - min) / span) * 100)) : 0;
  return {
    backgroundImage: `linear-gradient(to right, #94A3B8 0%, #94A3B8 ${pct}%, #E2E8F0 ${pct}%, #E2E8F0 100%)`,
  };
}

const SAMPLE_CAROUSEL_IMAGES = [
  CAROUSEL_SAMPLE_1_SVG,
  CAROUSEL_SAMPLE_2_SVG,
  CAROUSEL_SAMPLE_3_SVG,
];

function getImgSourceLabel(val?: string) {
  if (!val?.trim()) return 'Tanpa Foto';
  if (val.startsWith('data:image/svg+xml')) return 'Gambar Bawaan';
  if (val.startsWith('data:image/')) return 'Upload Lokal';
  if (val.startsWith('/api/media/') || val.startsWith('/assets/')) return 'Upload Server';
  return 'Link URL';
}

function flattenTargetBlocks(
  blocks: BuilderBlock[],
  excludeId: string,
  depth = 0
): { id: string; label: string; type: BlockType; depth: number }[] {
  const result: { id: string; label: string; type: BlockType; depth: number }[] = [];
  for (const blk of blocks) {
    if (blk.id !== excludeId) {
      result.push({
        id: blk.id,
        label: blk.label?.trim() || BLOCK_TYPE_NAMES[blk.type] || blk.type,
        type: blk.type,
        depth,
      });
    }
    if (blk.children && blk.children.length > 0) {
      result.push(...flattenTargetBlocks(blk.children, excludeId, depth + 1));
    }
    if (blk.content?.cardFooterBlocks && blk.content.cardFooterBlocks.length > 0) {
      result.push(...flattenTargetBlocks(blk.content.cardFooterBlocks, excludeId, depth + 1));
    }
    if (blk.content?.actionSheetBlocks && blk.content.actionSheetBlocks.length > 0) {
      result.push(...flattenTargetBlocks(blk.content.actionSheetBlocks, excludeId, depth + 1));
    }
  }
  return result;
}

export function BlockContentTab({
  selectedBlock,
  selectedSubLayer = null,
  onClearSubLayer,
  onSelectSubLayer,
  allBlocks = [],
  pages = [],
  bottomNavbar,
  activeSubPageId = null,
  whatsappCenter,
  cartCheckout,
  onUpdateCartCheckout,
  theme,
  advanceOptions,
  onUpdateAdvanceOptions,
  onUpdateBlock,
  onDuplicateBlock,
  onAddChildToContainer,
  onAddChildToActionSheet,
  onAddChildToCardFooter,
  onSelectSubPage,
  onAddSubPage,
  onSelectBlock,
  onSetUploadError,
  onOpenWaCheckoutCenter,
}: BlockContentTabProps) {
  const { label, isVisible } = useUiLabel();
  const resolvePrimaryContentSection = (): ContentSectionId => {
    if (selectedSubLayer && selectedSubLayer.contentSections.length > 0) {
      return selectedSubLayer.contentSections[0];
    }
    if (
      selectedBlock.type === 'carousel' ||
      selectedBlock.type === 'catalog' ||
      selectedBlock.type === 'fnb_catalog' ||
      selectedBlock.type === 'fnb_hero_slider' ||
      selectedBlock.type === 'culinary_spin_slider' ||
      selectedBlock.type === 'floating_product_studio' ||
      selectedBlock.type === 'interactive_box_showcase' ||
      selectedBlock.type === 'product_box_reveal' ||
      selectedBlock.type === 'orbit_menu_showcase' ||
      selectedBlock.type === 'training_catalog' ||
      selectedBlock.type === 'category_tabs' ||
      selectedBlock.type === 'social' ||
      selectedBlock.type === 'social_follower' ||
      selectedBlock.type === 'social_feed' ||
      selectedBlock.type === 'container' ||
      selectedBlock.type === 'row'
    ) {
      return 'items';
    }
    if (selectedBlock.type === 'divider') return 'general';
    return 'main';
  };
  const [activeOpenSection, setActiveOpenSection] = useState<ContentSectionId | null>(() =>
    resolvePrimaryContentSection()
  );
  const openSections: Record<ContentSectionId, boolean> = {
    general: activeOpenSection === 'general',
    main: activeOpenSection === 'main',
    typo: activeOpenSection === 'typo',
    items: activeOpenSection === 'items',
    nav: activeOpenSection === 'nav',
    actions: activeOpenSection === 'actions',
    extra: activeOpenSection === 'extra',
  };
  // Drill-down key: e.g., "catalog:item_1", "fnb:fnb_1"
  const [editingItemKey, setEditingItemKey] = useState<string | null>(null);
  const [fnbSubList, setFnbSubList] = useState<'menu' | 'cards'>('menu');
  const [trainingSubList, setTrainingSubList] = useState<
    'programs' | 'boxes' | 'media' | 'checklist' | 'form'
  >('programs');

  const [newSocialPlatform, setNewSocialPlatform] = useState<SocialPlatform>('instagram');
  const [newSocialFollowerPlatform, setNewSocialFollowerPlatform] =
    useState<SocialPlatform>('tiktok');
  const [uploadingHeroCover, setUploadingHeroCover] = useState(false);
  const [uploadingHeroPhoto, setUploadingHeroPhoto] = useState(false);

  useEffect(() => {
    setActiveOpenSection(resolvePrimaryContentSection());
    if (!selectedSubLayer) {
      setEditingItemKey(null);
      return;
    }

    if (selectedSubLayer.subListTab) {
      if (selectedBlock.type === 'fnb_catalog') {
        if (selectedSubLayer.subListTab === 'menu') {
          setFnbSubList('menu');
        }
      } else if (selectedBlock.type === 'training_catalog') {
        if (
          selectedSubLayer.subListTab === 'programs' ||
          selectedSubLayer.subListTab === 'boxes' ||
          selectedSubLayer.subListTab === 'media' ||
          selectedSubLayer.subListTab === 'checklist' ||
          selectedSubLayer.subListTab === 'form'
        ) {
          setTrainingSubList(selectedSubLayer.subListTab);
        }
      }
    }

    setEditingItemKey(selectedSubLayer.itemKey ?? null);
  }, [selectedBlock.id, selectedBlock.type, selectedSubLayer?.id, selectedSubLayer?.itemKey, selectedSubLayer?.subListTab]);

  const isContentSectionAllowed = (sec: ContentSectionId) =>
    !selectedSubLayer || selectedSubLayer.contentSections.includes(sec);

  // Single-accordion discipline: opening one section cleanly collapses others
  const toggleSection = (id: ContentSectionId) => {
    setActiveOpenSection((prev) => (prev === id ? null : id));
  };

  const c = selectedBlock.content;
  const s = selectedBlock.style;
  const isCustomTextColor = s.useThemeTextColor === false;

  const updateContent = (patch: Partial<BuilderBlock['content']>) => {
    onUpdateBlock(selectedBlock.id, (blk) => ({
      ...blk,
      content: { ...blk.content, ...patch },
    }));
  };

  const updateStyle = (patch: Partial<BlockStyle>) => {
    onUpdateBlock(selectedBlock.id, (blk) => ({
      ...blk,
      style: { ...blk.style, ...patch },
    }));
  };

  const updateStyleWithToken = (
    patch: Partial<BlockStyle>,
    tokenKeys: ThemeOverrideTokenKey[]
  ) => {
    onUpdateBlock(selectedBlock.id, (blk) =>
      withLocalThemeTokenPatch(blk, patch, undefined, tokenKeys)
    );
  };

  const updateAccentContent = (patch: Partial<BuilderBlock['content']>) => {
    onUpdateBlock(selectedBlock.id, (blk) =>
      withLocalThemeTokenPatch(blk, {}, patch, ['accentColor'])
    );
  };



  const [bgRemoveTolerance, setBgRemoveTolerance] = useState<number>(42);
  const [bgRemoveMode, setBgRemoveMode] = useState<'auto_corners' | 'white'>('auto_corners');
  const [isRemovingBg, setIsRemovingBg] = useState<boolean>(false);

  const handleCompressAndSet = async (
    file: File,
    opts: { maxDimension: number; quality: number; format?: 'webp' | 'jpeg' | 'png' },
    applyUrl: (blk: BuilderBlock, url: string) => BuilderBlock
  ) => {
    const targetBlockId = selectedBlock.id;
    onSetUploadError(null);
    try {
      const url = await uploadCompressedImageOrFallback(file, opts);
      onUpdateBlock(targetBlockId, (blk) => applyUrl(blk, url));
    } catch (err) {
      onSetUploadError(err instanceof Error ? err.message : 'Gagal memproses gambar.');
    }
  };

  const handleRemoveSolidBg = async (
    currentSrc: string | undefined,
    applyUrl: (blk: BuilderBlock, url: string) => BuilderBlock
  ) => {
    if (!currentSrc?.trim()) {
      onSetUploadError('Upload atau masukkan gambar terlebih dahulu sebelum menghapus background.');
      return;
    }
    const targetBlockId = selectedBlock.id;
    onSetUploadError(null);
    setIsRemovingBg(true);
    try {
      const transparentUrl = await removeSolidBackgroundFromImage(currentSrc, {
        tolerance: bgRemoveTolerance,
        edgeFeather: 16,
        mode: bgRemoveMode,
        maxDimension: 1080,
      });
      onUpdateBlock(targetBlockId, (blk) => applyUrl(blk, transparentUrl));
    } catch (err) {
      onSetUploadError(
        err instanceof Error ? err.message : 'Gagal menghapus background gambar.'
      );
    } finally {
      setIsRemovingBg(false);
    }
  };

  const moveArrayItem = <T,>(arr: T[], idx: number, dir: -1 | 1): T[] => {
    const target = idx + dir;
    if (target < 0 || target >= arr.length) return arr;
    const copy = [...arr];
    const [moved] = copy.splice(idx, 1);
    copy.splice(target, 0, moved);
    return copy;
  };

  const renderAdminCtaControls = (
    defaultWaFallback?: string,
    opts?: {
      heading?: string;
      defaultLabel?: string;
      defaultMessage?: string;
      toggleLabel?: string;
    }
  ) => {
    const enabled = Boolean(c.adminCtaEnabled);
    const actionType = c.adminCtaActionType ?? 'whatsapp';
    const heading = opts?.heading ?? 'Tombol Tanya Admin (Opsional)';
    const defaultLabel = opts?.defaultLabel ?? 'Tanya Admin';
    const defaultMessage =
      opts?.defaultMessage ?? 'Halo Admin, saya ingin bertanya tentang {produk}.';
    const toggleLabel = opts?.toggleLabel ?? 'Aktifkan Tombol Tanya Admin';
    const sheetPos: MenuIconSheetPosition = c.actionSheetPosition ?? 'bottom';
    const sheetBlocks = c.actionSheetBlocks ?? [];
    const sheetQuickTypes: { type: BlockType; label: string }[] = [
      { type: 'text', label: '+ Teks' },
      { type: 'image', label: '+ Gambar' },
      { type: 'button', label: '+ Tombol' },
      { type: 'showcase_card', label: '+ Kartu' },
      { type: 'cart_button', label: '+ Keranjang' },
      { type: 'consult_button', label: '+ Konsultasi' },
      { type: 'form', label: '+ Formulir' },
      { type: 'maps_place', label: '+ Maps' },
      { type: 'back_button', label: '+ Back' },
    ];
    return (
      <div className="p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold text-[#17243D]">{heading}</span>
          <ToggleSwitch
            checked={enabled}
            onChange={(val) =>
              updateContent({
                adminCtaEnabled: val,
                ...(val && !c.adminCtaLabel ? { adminCtaLabel: defaultLabel } : {}),
                ...(val && !c.adminCtaActionType ? { adminCtaActionType: 'whatsapp' } : {}),
                ...(val && !c.adminCtaWhatsappMessage
                  ? { adminCtaWhatsappMessage: defaultMessage }
                  : {}),
              })
            }
            label={toggleLabel}
          />
        </div>

        {enabled && (
          <div className="space-y-2.5 pt-2 border-t border-[#DCE5EF]">
            <div>
              <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                Teks Tombol (Bisa Diubah)
              </label>
              <input
                type="text"
                value={c.adminCtaLabel ?? defaultLabel}
                placeholder={defaultLabel}
                onChange={(e) => updateContent({ adminCtaLabel: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                Tujuan Tombol
              </label>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    { id: 'whatsapp', label: 'Link WA' },
                    { id: 'page', label: 'Page Lain' },
                    { id: 'sheet', label: 'Bottom Sheet' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      updateContent({
                        adminCtaActionType: opt.id,
                        ...(opt.id === 'sheet' && !c.actionSheetPosition
                          ? { actionSheetPosition: 'bottom' }
                          : {}),
                        ...(opt.id === 'sheet' && !c.actionSheetTitle
                          ? { actionSheetTitle: c.adminCtaLabel?.trim() || defaultLabel }
                          : {}),
                      })
                    }
                    className={`py-1.5 px-1.5 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                      actionType === opt.id
                        ? 'bg-[#17243D] text-white border-[#17243D]'
                        : 'bg-white text-[#51637D] border-[#DCE5EF] hover:border-[#00C98A]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {actionType === 'whatsapp' && (
              <div className="p-2 rounded-lg bg-white border border-[#DCE5EF] space-y-1.5">
                <p className="text-[11px] text-[#51637D] leading-snug">
                  Nomor tujuan &amp; template pesan WhatsApp tombol ini diatur di{' '}
                  <strong className="text-[#17243D]">Pusat Atur Pesanan</strong>.
                </p>
                {onOpenWaCheckoutCenter && (
                  <button
                    type="button"
                    onClick={() => onOpenWaCheckoutCenter('wa')}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-[#00A873] hover:underline cursor-pointer"
                  >
                    <span>Atur di Pusat Atur Pesanan</span>
                    <ArrowUpRight className="w-3 h-3" />
                  </button>
                )}
              </div>
            )}

            {actionType === 'page' && (
              <div className="space-y-2">
                <label className="block text-[11px] font-semibold text-[#17243D]">
                  Pilih Halaman Tujuan
                </label>
                <select
                  value={c.adminCtaTargetPageId ?? ''}
                  onChange={(e) => updateContent({ adminCtaTargetPageId: e.target.value })}
                  className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white text-[#17243D]"
                >
                  <option value="">-- Pilih Halaman --</option>
                  <option value="home">Beranda (Halaman Utama)</option>
                  {pages.map((pg) => (
                    <option key={pg.id} value={pg.id}>
                      {pg.title} {activeSubPageId === pg.id ? '(Sedang Dibuka)' : ''}
                    </option>
                  ))}
                </select>
                <div className="flex gap-1.5">
                  {onAddSubPage && (
                    <button
                      type="button"
                      onClick={() => {
                        const createdId = onAddSubPage();
                        if (createdId) updateContent({ adminCtaTargetPageId: createdId });
                      }}
                      className="flex-1 py-1.5 px-2 rounded-lg border border-dashed border-[#00C98A] bg-[#ECFDF6] text-[11px] font-bold text-[#0F766E] cursor-pointer"
                    >
                      + Buat Halaman Baru
                    </button>
                  )}
                  {c.adminCtaTargetPageId &&
                    c.adminCtaTargetPageId !== 'home' &&
                    onSelectSubPage && (
                      <button
                        type="button"
                        onClick={() => onSelectSubPage(c.adminCtaTargetPageId || null)}
                        className="py-1.5 px-2 rounded-lg border border-[#DCE5EF] bg-white text-[11px] font-semibold text-[#17243D] cursor-pointer"
                      >
                        Edit Halaman
                      </button>
                    )}
                </div>
              </div>
            )}

            {actionType === 'sheet' && (
              <div className="p-2 rounded-lg bg-white border border-[#DCE5EF] space-y-2">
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
                      ] as const
                    ).map((pos) => (
                      <button
                        key={pos.id}
                        type="button"
                        onClick={() => updateContent({ actionSheetPosition: pos.id })}
                        className={`py-1 rounded text-[11px] font-semibold border cursor-pointer ${
                          sheetPos === pos.id
                            ? 'bg-[#17243D] text-white border-[#17243D]'
                            : 'bg-[#F8FAFC] text-[#17243D] border-[#DCE5EF]'
                        }`}
                      >
                        {pos.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                    Judul Panel Sheet
                  </label>
                  <input
                    type="text"
                    value={c.actionSheetTitle ?? ''}
                    placeholder="Tanya Admin"
                    onChange={(e) => updateContent({ actionSheetTitle: e.target.value })}
                    className="w-full px-2 py-1.5 text-xs rounded border border-[#DCE5EF] bg-white"
                  />
                </div>
                <div className="space-y-1.5 pt-1 border-t border-[#DCE5EF]">
                  <span className="block text-[11px] font-bold text-[#17243D]">
                    Isi Komponen Sheet ({sheetBlocks.length})
                  </span>
                  {sheetBlocks.length === 0 ? (
                    <p className="text-[11px] text-[#8FA4BF]">
                      Belum ada isi di panel sheet. Tambahkan elemen di bawah ini:
                    </p>
                  ) : (
                    <div className="space-y-1">
                      {sheetBlocks.map((child) => (
                        <div
                          key={child.id}
                          className="flex items-center justify-between gap-1.5 px-2 py-1 rounded bg-[#F8FAFC] border border-[#DCE5EF]"
                        >
                          <button
                            type="button"
                            onClick={() => onSelectBlock?.(child.id)}
                            className="flex-1 text-left truncate text-[11px] font-semibold text-[#17243D] hover:text-[#00A873] cursor-pointer"
                          >
                            {child.label || BLOCK_TYPE_NAMES[child.type]}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateContent({
                                actionSheetBlocks: sheetBlocks.filter((b) => b.id !== child.id),
                              })
                            }
                            className="p-0.5 text-[#8FA4BF] hover:text-red-600 cursor-pointer"
                            title="Hapus elemen sheet"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                  {onAddChildToActionSheet && (
                    <div className="grid grid-cols-2 gap-1 pt-1">
                      {sheetQuickTypes.map((qt) => (
                        <button
                          key={qt.type}
                          type="button"
                          onClick={() => onAddChildToActionSheet(selectedBlock.id, qt.type)}
                          className="py-1 px-2 rounded border border-dashed border-[#00C98A] bg-white hover:bg-[#ECFDF6] text-[11px] font-semibold text-[#17243D] cursor-pointer text-left"
                        >
                          {qt.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2 pt-1 border-t border-[#DCE5EF]">
              <div>
                <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                  Warna Tombol
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="color"
                    value={c.adminCtaBgColor || '#16A34A'}
                    onChange={(e) => updateContent({ adminCtaBgColor: e.target.value })}
                    className="w-7 h-7 rounded border border-[#DCE5EF] cursor-pointer bg-white p-0.5"
                  />
                  <span className="text-[11px] font-mono text-[#51637D] uppercase">
                    {c.adminCtaBgColor || '#16A34A'}
                  </span>
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                  Warna Teks
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="color"
                    value={c.adminCtaTextColor || '#FFFFFF'}
                    onChange={(e) => updateContent({ adminCtaTextColor: e.target.value })}
                    className="w-7 h-7 rounded border border-[#DCE5EF] cursor-pointer bg-white p-0.5"
                  />
                  <span className="text-[11px] font-mono text-[#51637D] uppercase">
                    {c.adminCtaTextColor || '#FFFFFF'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  // --- 2. KONTEN UTAMA ---
  const renderMainContent = () => {
    switch (selectedBlock.type) {
      case 'text':
        return (
          <div className="space-y-2.5">
            <div>
              <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                Jenis Teks (Semantik)
              </label>
              <select
                value={c.variant ?? 'body'}
                onChange={(e) =>
                  updateContent({ variant: e.target.value as 'h1' | 'h2' | 'body' })
                }
                className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
              >
                <option value="h1">Judul Besar (H1)</option>
                <option value="h2">Subjudul (H2)</option>
                <option value="body">Paragraf</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[#17243D]">
                {label('konten.field.isiTeks', 'Isi Teks')}
              </label>
              <textarea
                rows={4}
                value={c.text ?? ''}
                placeholder="Tulis teks (kosongkan jika tidak digunakan)"
                onChange={(e) => updateContent({ text: e.target.value })}
                className="w-full px-2.5 py-2 text-xs rounded-lg border border-[#DCE5EF] bg-white focus:border-[#00C98A] outline-none resize-y"
              />
              {!(c.text ?? '').trim() && isVisible('konten.desc.teksKosong') && (
                <p className="text-[11px] text-[#8FA4BF]">
                  {label(
                    'konten.desc.teksKosong',
                    'Teks kosong otomatis disembunyikan di pratinjau & halaman publik.'
                  )}
                </p>
              )}
            </div>
          </div>
        );

      case 'image':
        return (
          <div className="space-y-2.5">
            <MediaSourceInput
              label={
                c.imagePngMode
                  ? 'Sumber Gambar PNG / Transparan (Upload PNG atau Foto)'
                  : label('konten.field.gambarUtama', 'Sumber Gambar (Upload WebP / PNG / URL)')
              }
              value={c.src ?? ''}
              onChangeUrl={(url) => updateContent({ src: url })}
              onSavePreparedUrl={(url, meta) =>
                updateContent({
                  src: url,
                  imageName: c.imageName?.trim() ? c.imageName : meta.fileName,
                })
              }
              onUploadFile={(file) => {
                const preservePng =
                  Boolean(c.imagePngMode) ||
                  file.type === 'image/png' ||
                  file.name.toLowerCase().endsWith('.png');
                handleCompressAndSet(
                  file,
                  {
                    maxDimension: 1080,
                    quality: preservePng ? 0.92 : 0.82,
                    format: preservePng ? 'png' : 'webp',
                  },
                  (blk, url) => ({
                    ...blk,
                    content: {
                      ...blk.content,
                      src: url,
                      imageName: blk.content.imageName?.trim()
                        ? blk.content.imageName
                        : file.name,
                    },
                  })
                );
              }}
              onClear={c.src ? () => updateContent({ src: '' }) : undefined}
            />

            {/* Mode PNG Transparan & Hapus Background Putih / Polos */}
            <div className="p-2.5 rounded-xl bg-[#ECFDF6]/70 border border-[#00C98A]/35 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <Sparkles className="w-3.5 h-3.5 text-[#00A873] shrink-0" />
                  <span className="text-[11px] font-bold text-[#17243D] truncate">
                    Mode PNG &amp; Hapus Background Polos
                  </span>
                </div>
                <ToggleSwitch
                  checked={Boolean(c.imagePngMode || c.imagePopoutEnabled)}
                  onChange={(enabled) =>
                    onUpdateBlock(selectedBlock.id, (blk) => ({
                      ...blk,
                      style: {
                        ...blk.style,
                        backgroundColor: enabled ? 'transparent' : blk.style.backgroundColor,
                        overflow: enabled ? 'visible' : 'hidden',
                      },
                      content: {
                        ...blk.content,
                        imagePngMode: enabled,
                        imagePopoutEnabled: enabled,
                        objectFit: enabled ? 'contain' : blk.content.objectFit ?? 'cover',
                        imageDropShadowEnabled: enabled
                          ? blk.content.imageDropShadowEnabled ?? true
                          : false,
                        imageHoverFloat3D: enabled
                          ? blk.content.imageHoverFloat3D ?? true
                          : false,
                      },
                    }))
                  }
                  label="Aktifkan mode PNG transparan & anti-potong"
                />
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setBgRemoveMode('auto_corners')}
                  className={`px-2 py-1 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer ${
                    bgRemoveMode === 'auto_corners'
                      ? 'bg-[#17243D] text-white border-[#17243D]'
                      : 'bg-white text-[#51637D] border-[#DCE5EF] hover:border-[#00C98A]'
                  }`}
                >
                  Deteksi Warna Sudut
                </button>
                <button
                  type="button"
                  onClick={() => setBgRemoveMode('white')}
                  className={`px-2 py-1 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer ${
                    bgRemoveMode === 'white'
                      ? 'bg-[#17243D] text-white border-[#17243D]'
                      : 'bg-white text-[#51637D] border-[#DCE5EF] hover:border-[#00C98A]'
                  }`}
                >
                  Hapus Latar Putih
                </button>
              </div>

              <SliderRow
                label="Toleransi Warna Background"
                value={`${bgRemoveTolerance}`}
                min={15}
                max={95}
                step={1}
                current={bgRemoveTolerance}
                onChange={setBgRemoveTolerance}
              />

              <button
                type="button"
                disabled={!c.src?.trim() || isRemovingBg}
                onClick={() =>
                  handleRemoveSolidBg(c.src, (blk, transparentUrl) => ({
                    ...blk,
                    style: {
                      ...blk.style,
                      backgroundColor: 'transparent',
                      overflow: 'visible',
                    },
                    content: {
                      ...blk.content,
                      src: transparentUrl,
                      imagePngMode: true,
                      imagePopoutEnabled: true,
                      objectFit: 'contain',
                      imageDropShadowEnabled: blk.content.imageDropShadowEnabled ?? true,
                      imageHoverFloat3D: blk.content.imageHoverFloat3D ?? true,
                    },
                  }))
                }
                className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg bg-[#00C98A] hover:bg-[#00B078] disabled:bg-[#CBD5E1] text-white text-[11px] font-bold transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                {isRemovingBg ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Menghapus Background...</span>
                  </>
                ) : (
                  <>
                    <Wand2 className="w-3.5 h-3.5" />
                    <span>Hapus Background Putih / Polos → PNG</span>
                  </>
                )}
              </button>
              <p className="text-[11px] text-[#51637D] leading-snug">
                Cocok untuk foto produk berlatar putih/polos. Atur bayangan siluet &amp; posisi pop-out di tab <strong>Desain</strong>.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                  Nama Gambar
                </label>
                <input
                  type="text"
                  value={c.imageName ?? ''}
                  placeholder="banner-utama.webp"
                  onChange={(e) => updateContent({ imageName: e.target.value })}
                  className="w-full px-2 py-1 text-[11px] rounded-lg border border-[#DCE5EF] bg-white focus:border-[#00C98A] outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                  Teks Alt (SEO / Aksesibilitas)
                </label>
                <input
                  type="text"
                  value={c.alt ?? ''}
                  placeholder="Deskripsi gambar"
                  onChange={(e) => updateContent({ alt: e.target.value })}
                  className="w-full px-2 py-1 text-[11px] rounded-lg border border-[#DCE5EF] bg-white focus:border-[#00C98A] outline-none"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                  Object Fit
                </label>
                <select
                  value={c.objectFit ?? 'cover'}
                  onChange={(e) =>
                    updateContent({
                      objectFit: e.target.value as 'cover' | 'contain' | 'fill' | 'none' | 'scale-down',
                    })
                  }
                  className="w-full px-2 py-1 text-[11px] rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                >
                  <option value="cover">Cover (Penuh)</option>
                  <option value="contain">Contain (Utuh)</option>
                  <option value="fill">Fill (Regang)</option>
                  <option value="scale-down">Scale Down</option>
                  <option value="none">None (Asli)</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                  Posisi Fokus
                </label>
                <select
                  value={c.objectPosition ?? 'center'}
                  onChange={(e) => updateContent({ objectPosition: e.target.value })}
                  className="w-full px-2 py-1 text-[11px] rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                >
                  <option value="center">Tengah</option>
                  <option value="top">Atas</option>
                  <option value="bottom">Bawah</option>
                  <option value="left">Kiri</option>
                  <option value="right">Kanan</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                Rasio Aspek
              </label>
              <SegmentedControl<'auto' | '16/9' | '4/3' | '1/1'>
                columns={4}
                value={c.aspectRatio ?? 'auto'}
                onChange={(val) => updateContent({ aspectRatio: val })}
                options={[
                  { id: 'auto', label: 'Auto' },
                  { id: '16/9', label: '16:9' },
                  { id: '4/3', label: '4:3' },
                  { id: '1/1', label: '1:1' },
                ]}
              />
            </div>
          </div>
        );

      case 'hero_profile': {
        const heroVariant = c.heroVariant ?? 'compact';
        const coverTitleShown =
          c.heroCoverTitleEnabled !== false && c.heroCoverFontFamily !== '__none__';
        const coverHeightPx = Math.max(100, Math.min(340, c.heroCoverHeight ?? 170));
        const photoSizePx = Math.max(
          40,
          Math.min(140, c.heroLogoSize ?? (heroVariant === 'banner' ? 78 : 72))
        );

        const uploadHeroCover = async (file: File) => {
          const targetBlockId = selectedBlock.id;
          onSetUploadError(null);
          setUploadingHeroCover(true);
          try {
            const url = await uploadCompressedImageOrFallback(file, {
              maxDimension: 1200,
              quality: 0.84,
            });
            onUpdateBlock(targetBlockId, (blk) => ({
              ...blk,
              content: { ...blk.content, heroCoverImage: url },
            }));
          } catch (err) {
            onSetUploadError(err instanceof Error ? err.message : 'Gagal memproses gambar cover.');
          } finally {
            setUploadingHeroCover(false);
          }
        };

        const uploadHeroPhoto = async (file: File) => {
          const targetBlockId = selectedBlock.id;
          onSetUploadError(null);
          setUploadingHeroPhoto(true);
          try {
            const url = await uploadCompressedImageOrFallback(file, {
              maxDimension: 480,
              quality: 0.84,
            });
            onUpdateBlock(targetBlockId, (blk) => ({
              ...blk,
              content: { ...blk.content, heroLogoImage: url },
            }));
          } catch (err) {
            onSetUploadError(err instanceof Error ? err.message : 'Gagal memproses foto profil.');
          } finally {
            setUploadingHeroPhoto(false);
          }
        };

        const subId = selectedSubLayer?.id;
        const showHeroCoverPanel = !subId || subId === 'hero_cover';
        const showHeroPhotoPanel = !subId || subId === 'hero_avatar' || subId === 'hero_profile_card';
        const showHeroInfoPanel = !subId || subId === 'hero_profile_card';

        if (heroVariant === 'brand_bar') {
          const barRole = c.heroBarRole ?? 'primary';
          const brandDisplay = c.heroBrandDisplay ?? 'logo_text';
          const rightAction = c.heroBarRightAction ?? 'auto';
          const barLogoSize = Math.max(18, Math.min(72, c.heroLogoSize ?? 30));
          return (
            <div className="space-y-3">
              {/* Peran Hero: Utama vs Sekunder (Muncul saat Scroll) */}
              <div className="p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-2.5">
                <div className="text-xs font-bold text-[#17243D]">Mode Hero Brand Bar</div>
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      { id: 'primary', label: 'Hero Utama' },
                      { id: 'secondary', label: 'Hero Sekunder (Scroll)' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateContent({ heroBarRole: opt.id })}
                      className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                        barRole === opt.id
                          ? 'bg-[#17243D] text-white border-[#17243D]'
                          : 'bg-white text-[#51637D] border-[#DCE5EF] hover:bg-[#E7EEF7]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                {barRole === 'primary' ? (
                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#DCE5EF]">
                    <span className="text-[11px] font-semibold text-[#17243D]">
                      Tempel di Atas saat Scroll
                    </span>
                    <ToggleSwitch
                      checked={Boolean(c.heroBarSticky)}
                      onChange={(val) => updateContent({ heroBarSticky: val })}
                      label="Sticky di atas"
                    />
                  </div>
                ) : (
                  <div className="pt-1 border-t border-[#DCE5EF]">
                    <SliderRow
                      label="Muncul Setelah Scroll"
                      value={`${c.heroBarScrollThreshold ?? 120}px`}
                      min={40}
                      max={400}
                      step={10}
                      current={c.heroBarScrollThreshold ?? 120}
                      onChange={(v) => updateContent({ heroBarScrollThreshold: v })}
                    />
                  </div>
                )}
              </div>

              {/* Tampilan Brand: Logo + Teks / Gambar Saja / Teks Saja */}
              <div className="p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-2.5">
                <div className="text-xs font-bold text-[#17243D]">Logo &amp; Nama Usaha</div>
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      { id: 'logo_text', label: 'Logo + Teks' },
                      { id: 'image_only', label: 'Gambar' },
                      { id: 'text_only', label: 'Teks' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateContent({ heroBrandDisplay: opt.id })}
                      className={`py-1.5 px-1.5 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                        brandDisplay === opt.id
                          ? 'bg-[#17243D] text-white border-[#17243D]'
                          : 'bg-white text-[#51637D] border-[#DCE5EF] hover:bg-[#E7EEF7]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                {brandDisplay !== 'text_only' && (
                  <div className="space-y-2 pt-1 border-t border-[#DCE5EF]">
                    <MediaSourceInput
                      label={brandDisplay === 'image_only' ? 'Gambar Logo / Wordmark' : 'Logo Usaha'}
                      value={c.heroLogoImage ?? ''}
                      placeholder="https://contoh.com/logo.png"
                      uploading={uploadingHeroPhoto}
                      onChangeUrl={(url) => updateContent({ heroLogoImage: url })}
                      onUploadFile={uploadHeroPhoto}
                      onClear={
                        c.heroLogoImage ? () => updateContent({ heroLogoImage: '' }) : undefined
                      }
                    />
                    <SliderRow
                      label={brandDisplay === 'image_only' ? 'Tinggi Gambar Logo' : 'Ukuran Logo'}
                      value={`${barLogoSize}px`}
                      min={18}
                      max={72}
                      current={barLogoSize}
                      onChange={(v) => updateContent({ heroLogoSize: v })}
                    />
                  </div>
                )}

                {brandDisplay !== 'image_only' && (
                  <div className="space-y-2 pt-1 border-t border-[#DCE5EF]">
                    <div>
                      <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                        Nama Usaha
                      </label>
                      <input
                        type="text"
                        value={c.heroTitle ?? ''}
                        onChange={(e) => updateContent({ heroTitle: e.target.value })}
                        placeholder="Contoh: Nama Usaha Anda"
                        className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                      />
                    </div>
                    <SliderRow
                      label="Ukuran Teks Nama"
                      value={`${c.heroTitleSize ?? 20}px`}
                      min={12}
                      max={36}
                      current={c.heroTitleSize ?? 20}
                      onChange={(v) => updateContent({ heroTitleSize: v })}
                    />
                  </div>
                )}
              </div>

              {/* Ikon Kanan: Profil Usaha / Keranjang + Angka (Terhubung Pop-up) / WA / Konsultasi */}
              <div className="p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-bold text-[#17243D]">
                    Ikon Kanan (Profil / Keranjang)
                  </div>
                  {(rightAction === 'cart' || rightAction === 'both' || rightAction === 'auto') && (
                    <div
                      style={{
                        backgroundColor: c.heroBarBg || '#0F172A',
                        color: c.heroBarIconColor || c.heroBarTextColor || '#FFFFFF',
                      }}
                      className="relative w-7 h-7 rounded-full flex items-center justify-center shrink-0"
                      title="Pratinjau Ikon Keranjang + Badge Angka"
                    >
                      <ButtonGlyph icon={c.heroBarCartIcon || 'shopping-cart'} className="w-3.5 h-3.5" />
                      <span
                        style={{ backgroundColor: c.heroBarBadgeBg || theme.accentColor || '#00C98A' }}
                        className="absolute -top-1 -right-1 min-w-[14px] h-[14px] px-0.5 rounded-full text-[9px] font-black text-white flex items-center justify-center leading-none"
                      >
                        2
                      </span>
                    </div>
                  )}
                </div>

                <select
                  value={rightAction}
                  onChange={(e) =>
                    updateContent({
                      heroBarRightAction: e.target.value as
                        | 'auto'
                        | 'profile'
                        | 'cart'
                        | 'wa'
                        | 'consult'
                        | 'both'
                        | 'none',
                    })
                  }
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white font-semibold text-[#17243D] outline-none focus:border-[#00C98A]"
                >
                  <option value="auto">Otomatis (Profil Usaha → Keranjang saat ada item)</option>
                  <option value="profile">Profil Usaha (Buka Halaman Profil)</option>
                  <option value="cart">Keranjang + Angka (Terhubung Pop-up)</option>
                  <option value="wa">WhatsApp / Chat</option>
                  <option value="consult">Konsultasi</option>
                  <option value="both">Chat/WA + Keranjang</option>
                  <option value="none">Tanpa Ikon</option>
                </select>

                {(rightAction === 'profile' || rightAction === 'auto') && (
                  <div className="space-y-1.5 pt-1 border-t border-[#DCE5EF]">
                    <label className="block text-[11px] font-semibold text-[#17243D]">
                      Halaman Profil Usaha
                    </label>
                    <select
                      value={c.heroBarProfilePageId ?? ''}
                      onChange={(e) =>
                        updateContent({ heroBarProfilePageId: e.target.value || undefined })
                      }
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
                    >
                      <option value="">Halaman Profil Usaha Otomatis</option>
                      {pages.map((pg) => (
                        <option key={pg.id} value={pg.id}>
                          Sub-Halaman: {pg.title || 'Tanpa Judul'}
                        </option>
                      ))}
                    </select>
                    <p className="text-[10px] text-[#64748B] leading-snug">
                      {rightAction === 'auto'
                        ? 'Saat keranjang kosong & belum ada nomor WA khusus, tombol membuka Halaman Profil Usaha. Saat item ditambah ke keranjang, otomatis berubah menjadi ikon keranjang + angka.'
                        : 'Klik ikon untuk membuka Halaman Profil Usaha (Logo, Alamat, Jam Buka & Kontak WA).'}
                    </p>
                  </div>
                )}

                {(rightAction === 'auto' ||
                  rightAction === 'profile' ||
                  rightAction === 'wa' ||
                  rightAction === 'consult' ||
                  rightAction === 'both') && (
                  <div className="pt-1 border-t border-[#DCE5EF] space-y-1.5">
                    <label className="block text-[11px] font-semibold text-[#17243D]">
                      {rightAction === 'profile'
                        ? 'Pilih Ikon Profil Usaha'
                        : rightAction === 'auto'
                        ? 'Ikon Utama (Profil / Chat saat Kosong)'
                        : 'Pilih Ikon Utama'}
                    </label>
                    <IconPicker
                      selectedIcon={
                        c.heroBarRightIcon ||
                        (rightAction === 'profile' ? 'store' : 'message-circle')
                      }
                      iconUrl=""
                      accentVariant="emerald"
                      onSelectIcon={(icon) => updateContent({ heroBarRightIcon: icon })}
                      onChangeIconUrl={() => {}}
                    />
                  </div>
                )}

                {(rightAction === 'cart' || rightAction === 'both' || rightAction === 'auto') && (
                  <div className="space-y-2 pt-1.5 border-t border-[#DCE5EF]">
                    <label className="block text-[11px] font-semibold text-[#17243D]">
                      Pilih Ikon Keranjang (+ Badge Angka)
                    </label>
                    <IconPicker
                      selectedIcon={c.heroBarCartIcon || 'shopping-cart'}
                      iconUrl=""
                      accentVariant="emerald"
                      onSelectIcon={(icon) => updateContent({ heroBarCartIcon: icon })}
                      onChangeIconUrl={() => {}}
                    />
                    {onOpenWaCheckoutCenter && (
                      <button
                        type="button"
                        onClick={() => onOpenWaCheckoutCenter('kapsul')}
                        className="w-full py-1.5 px-2.5 rounded-lg border border-[#00C98A]/45 bg-[#ECFDF6] hover:bg-[#D1FAE5] text-[11px] font-bold text-[#047857] flex items-center justify-between gap-2 transition-colors cursor-pointer"
                      >
                        <span>Terhubung ke Tampilan &amp; Style Pop-up</span>
                        <span>Atur →</span>
                      </button>
                    )}
                  </div>
                )}

                {rightAction !== 'none' && (
                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#DCE5EF]">
                    <span className="text-[11px] font-medium text-[#17243D]">
                      Tampil hanya saat ada item dipilih
                    </span>
                    <ToggleSwitch
                      checked={Boolean(c.heroBarRightOnlyWhenActive)}
                      onChange={(val) => updateContent({ heroBarRightOnlyWhenActive: val })}
                      label="Hanya saat keranjang terisi"
                    />
                  </div>
                )}

                {(rightAction === 'wa' || rightAction === 'both' || rightAction === 'auto') && (
                  <div className="space-y-1.5 pt-1 border-t border-[#DCE5EF]">
                    <input
                      type="text"
                      value={c.heroBarWaNumber ?? ''}
                      onChange={(e) => updateContent({ heroBarWaNumber: e.target.value })}
                      placeholder="No. WA (kosong = buka Profil Usaha / WA Utama)"
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                    />
                    <input
                      type="text"
                      value={c.heroBarWaMessage ?? ''}
                      onChange={(e) => updateContent({ heroBarWaMessage: e.target.value })}
                      placeholder="Pesan awal WA (opsional)"
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                    />
                  </div>
                )}
              </div>
            </div>
          );
        }

        return (
          <div className="space-y-3">
            {/* PENGATURAN COVER (TERPISAH & INDEPENDEN) */}
            {showHeroCoverPanel && (
            <div
              data-hero-setting="cover"
              className="p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#17243D]">Atur Cover</span>
                <span className="px-2 py-0.5 rounded bg-white border border-[#DCE5EF] text-[11px] font-semibold text-[#8FA4BF]">
                  {getImgSourceLabel(c.heroCoverImage)} · {coverHeightPx}px
                </span>
              </div>

              <div className="w-full h-20 rounded-lg border border-[#DCE5EF] bg-white overflow-hidden flex items-center justify-center">
                {c.heroCoverImage ? (
                  <img
                    src={c.heroCoverImage}
                    alt="Preview Cover"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-[11px] font-medium text-[#8FA4BF]">
                    Belum ada cover
                  </span>
                )}
              </div>

              <MediaSourceInput
                label="Atur Cover"
                value={c.heroCoverImage ?? ''}
                placeholder="https://..."
                uploading={uploadingHeroCover}
                onChangeUrl={(url) => updateContent({ heroCoverImage: url })}
                onUploadFile={uploadHeroCover}
                onClear={
                  c.heroCoverImage ? () => updateContent({ heroCoverImage: '' }) : undefined
                }
              />

              <SliderRow
                label="Tinggi Cover"
                value={`${coverHeightPx}px`}
                min={100}
                max={340}
                current={coverHeightPx}
                onChange={(v) => updateContent({ heroCoverHeight: v })}
              />

              {heroVariant === 'compact' && isVisible('konten.desc.heroBannerOverlap') && (
                <p className="text-[11px] text-[#8FA4BF] leading-snug">
                  {label(
                    'konten.desc.heroBannerOverlap',
                    'Pilih model Banner Overlap di tab Desain untuk menampilkan cover di bagian atas profil.'
                  )}
                </p>
              )}

              <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#DCE5EF]">
                <span className="text-xs font-medium text-[#17243D]">
                  Teks di Tengah Banner
                </span>
                <ToggleSwitch
                  checked={coverTitleShown}
                  onChange={(val) => updateContent({ heroCoverTitleEnabled: val })}
                  label="Tampilkan teks di banner"
                />
              </div>
              {coverTitleShown && (
                <input
                  type="text"
                  value={c.heroCoverTitle ?? ''}
                  onChange={(e) => updateContent({ heroCoverTitle: e.target.value })}
                  placeholder="Contoh: Nama Usaha Anda"
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                />
              )}
            </div>
            )}

            {/* PENGATURAN FOTO (TERPISAH & INDEPENDEN) */}
            {showHeroPhotoPanel && (
            <div
              data-hero-setting="foto"
              className="p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#17243D]">Atur Foto</span>
                <span className="px-2 py-0.5 rounded bg-white border border-[#DCE5EF] text-[11px] font-semibold text-[#8FA4BF]">
                  {c.heroLogoImage ? getImgSourceLabel(c.heroLogoImage) : 'Inisial'} · {photoSizePx}px
                </span>
              </div>

              <div className="flex items-center gap-3 p-2 rounded-lg bg-white border border-[#DCE5EF]">
                <div
                  style={{
                    width: `${Math.min(56, Math.max(36, Math.round(photoSizePx * 0.6)))}px`,
                    height: `${Math.min(56, Math.max(36, Math.round(photoSizePx * 0.6)))}px`,
                    backgroundColor: c.heroLogoImage ? '#FFFFFF' : c.heroLogoBg ?? '#FFEDD5',
                    color: c.heroLogoColor ?? '#C2410C',
                  }}
                  className="rounded-full border border-[#DCE5EF] overflow-hidden shrink-0 flex items-center justify-center text-xs font-bold"
                >
                  {c.heroLogoImage ? (
                    <img
                      src={c.heroLogoImage}
                      alt="Preview Foto"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span>{(c.heroLogoMonogram || 'WB').slice(0, 2).toUpperCase()}</span>
                  )}
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold text-[#17243D]">Foto Profil</div>
                  <div className="text-[11px] text-[#8FA4BF] tabular-nums">
                    {photoSizePx}px × {photoSizePx}px
                  </div>
                </div>
              </div>

              <MediaSourceInput
                label="Atur Foto"
                value={c.heroLogoImage ?? ''}
                placeholder="https://... (kosong = inisial)"
                uploading={uploadingHeroPhoto}
                onChangeUrl={(url) => updateContent({ heroLogoImage: url })}
                onUploadFile={uploadHeroPhoto}
                onClear={
                  c.heroLogoImage ? () => updateContent({ heroLogoImage: '' }) : undefined
                }
              />

              <SliderRow
                label="Ukuran Foto"
                value={`${photoSizePx}px`}
                min={40}
                max={140}
                current={photoSizePx}
                onChange={(v) => updateContent({ heroLogoSize: v })}
              />

              <div className="grid grid-cols-3 gap-1.5">
                <div>
                  <label className="block text-[11px] font-medium text-[#8FA4BF] mb-0.5">
                    Inisial
                  </label>
                  <input
                    type="text"
                    maxLength={2}
                    value={c.heroLogoMonogram ?? 'WB'}
                    onChange={(e) => updateContent({ heroLogoMonogram: e.target.value })}
                    className="w-full px-2 py-1 text-xs rounded border border-[#DCE5EF] bg-white uppercase"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#8FA4BF] mb-0.5">
                    Latar
                  </label>
                  <input
                    type="color"
                    value={c.heroLogoBg ?? '#FFEDD5'}
                    onChange={(e) => updateContent({ heroLogoBg: e.target.value })}
                    className="w-full h-7 rounded border border-[#DCE5EF] p-0.5 cursor-pointer bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#8FA4BF] mb-0.5">
                    Teks
                  </label>
                  <input
                    type="color"
                    value={c.heroLogoColor ?? '#C2410C'}
                    onChange={(e) => updateContent({ heroLogoColor: e.target.value })}
                    className="w-full h-7 rounded border border-[#DCE5EF] p-0.5 cursor-pointer bg-white"
                  />
                </div>
              </div>
            </div>
            )}

            {showHeroInfoPanel && (
            <div className="space-y-2">
              <div>
                <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                  {label('konten.main.label.namaUsaha', 'Nama Usaha / Judul')}
                </label>
                <input
                  type="text"
                  value={c.heroTitle ?? ''}
                  onChange={(e) => updateContent({ heroTitle: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                  {label('konten.main.label.taglineUsaha', 'Tagline / Deskripsi')}
                </label>
                <textarea
                  rows={2}
                  value={c.heroSubtitle ?? ''}
                  onChange={(e) => updateContent({ heroSubtitle: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                    Rating
                  </label>
                  <input
                    type="text"
                    value={c.heroRating ?? ''}
                    placeholder="4.9"
                    onChange={(e) => updateContent({ heroRating: e.target.value })}
                    className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                    {label('konten.main.label.jamBuka', 'Jam Buka')}
                  </label>
                  <input
                    type="text"
                    value={c.heroHours ?? ''}
                    placeholder="09.00-21.00 WIB"
                    onChange={(e) => updateContent({ heroHours: e.target.value })}
                    className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                  {label('konten.main.label.lokasiAlamat', 'Lokasi / Alamat')}
                </label>
                <input
                  type="text"
                  value={c.heroLocation ?? ''}
                  onChange={(e) => updateContent({ heroLocation: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                />
              </div>
            </div>
            )}
          </div>
        );
      }

      case 'fnb_hero_slider':
        return (
          <div className="space-y-2.5">
            <div>
              <label className="block text-xs font-semibold text-[#17243D] mb-1">
                Nama Brand / Kafe F&B
              </label>
              <input
                type="text"
                value={c.fnbSliderStoreName ?? 'Nusantara Coffee Bar'}
                onChange={(e) => updateContent({ fnbSliderStoreName: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
              />
            </div>
            <div className="p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-2">
              <div className="text-[11px] font-bold text-[#17243D]">
                Elemen Interaktif Header & Slide
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#17243D]">Header Minimalis Atas</span>
                <ToggleSwitch
                  checked={c.fnbSliderShowHeader !== false}
                  onChange={(val) => updateContent({ fnbSliderShowHeader: val })}
                  label="Header Minimalis Atas"
                />
              </div>
              {c.fnbSliderShowHeader !== false && (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[#17243D]">Tombol Cari Produk</span>
                    <ToggleSwitch
                      checked={c.fnbSliderShowSearch !== false}
                      onChange={(val) => updateContent({ fnbSliderShowSearch: val })}
                      label="Tombol Cari Produk"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[#17243D]">Ikon Keranjang Header</span>
                    <ToggleSwitch
                      checked={c.fnbSliderShowCart !== false}
                      onChange={(val) => updateContent({ fnbSliderShowCart: val })}
                      label="Ikon Keranjang Header"
                    />
                  </div>
                </>
              )}
              <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#DCE5EF]">
                <span className="text-xs font-medium text-[#17243D]">
                  Tap Produk Buka Detail (Expand)
                </span>
                <ToggleSwitch
                  checked={c.fnbSliderEnableDetail !== false}
                  onChange={(val) => updateContent({ fnbSliderEnableDetail: val })}
                  label="Tap Produk Buka Detail"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#17243D]">
                  Tombol Tambah ke Keranjang
                </span>
                <ToggleSwitch
                  checked={c.fnbSliderEnableCart !== false}
                  onChange={(val) => updateContent({ fnbSliderEnableCart: val })}
                  label="Tombol Tambah ke Keranjang"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#17243D]">
                  Autoplay Slide Otomatis
                </span>
                <ToggleSwitch
                  checked={Boolean(c.fnbSliderAutoplay)}
                  onChange={(val) => updateContent({ fnbSliderAutoplay: val })}
                  label="Autoplay Slide Otomatis"
                />
              </div>
            </div>
            {renderAdminCtaControls(c.fnbSliderWhatsappNumber)}
          </div>
        );

      case 'culinary_spin_slider':
        return (
          <div className="space-y-2.5">
            <div>
              <label className="block text-xs font-semibold text-[#17243D] mb-1">
                Nama Brand / Resto Kuliner
              </label>
              <input
                type="text"
                value={c.culinaryStoreName ?? 'Dapur Nusantara'}
                onChange={(e) => updateContent({ culinaryStoreName: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
              />
            </div>
            <div className="p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-2">
              <div className="text-[11px] font-bold text-[#17243D]">
                Tampil / Sembunyi Elemen Slide
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#17243D]">Tombol Panah Kiri (←)</span>
                <ToggleSwitch
                  checked={c.culinaryShowHeader !== false && c.culinaryShowBackButton !== false}
                  onChange={(val) =>
                    updateContent(
                      val
                        ? { culinaryShowHeader: true, culinaryShowBackButton: true }
                        : { culinaryShowBackButton: false }
                    )
                  }
                  label="Tombol Panah Kiri"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#17243D]">Tombol Keranjang Kanan</span>
                <ToggleSwitch
                  checked={c.culinaryShowHeader !== false && c.culinaryShowCartBadge !== false}
                  onChange={(val) =>
                    updateContent(
                      val
                        ? { culinaryShowHeader: true, culinaryShowCartBadge: true }
                        : { culinaryShowCartBadge: false }
                    )
                  }
                  label="Tombol Keranjang Kanan"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#17243D]">Latar Ambient Blur Cermin</span>
                <ToggleSwitch
                  checked={c.culinaryShowAmbientBlur !== false}
                  onChange={(val) => updateContent({ culinaryShowAmbientBlur: val })}
                  label="Latar Ambient Blur Cermin"
                />
              </div>
              <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#DCE5EF]">
                <span className="text-xs font-medium text-[#17243D]">Judul & Badge Menu</span>
                <ToggleSwitch
                  checked={c.culinaryShowInfo !== false}
                  onChange={(val) => updateContent({ culinaryShowInfo: val })}
                  label="Judul & Badge Menu"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#17243D]">Harga Menu</span>
                <ToggleSwitch
                  checked={c.culinaryShowPrice !== false}
                  onChange={(val) => updateContent({ culinaryShowPrice: val })}
                  label="Harga Menu"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#17243D]">Deskripsi & Varian Langsung</span>
                <ToggleSwitch
                  checked={Boolean(c.culinaryShowDescription)}
                  onChange={(val) => updateContent({ culinaryShowDescription: val })}
                  label="Deskripsi & Varian Langsung"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#17243D]">Tombol Tambah ke Keranjang</span>
                <ToggleSwitch
                  checked={c.culinaryShowCartButton !== false}
                  onChange={(val) => updateContent({ culinaryShowCartButton: val })}
                  label="Tombol Tambah ke Keranjang"
                />
              </div>
              <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#DCE5EF]">
                <span className="text-xs font-medium text-[#17243D]">Tap Piring Buka Detail</span>
                <ToggleSwitch
                  checked={c.culinaryEnableDetail !== false}
                  onChange={(val) => updateContent({ culinaryEnableDetail: val })}
                  label="Tap Piring Buka Detail"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#17243D]">Autoplay Slide Otomatis</span>
                <ToggleSwitch
                  checked={Boolean(c.culinaryAutoplay)}
                  onChange={(val) => updateContent({ culinaryAutoplay: val })}
                  label="Autoplay Slide Otomatis"
                />
              </div>
            </div>
            {renderAdminCtaControls(c.culinaryWhatsappNumber)}
          </div>
        );

      case 'floating_product_studio':
        return (
          <div className="space-y-2.5">
            <div>
              <label className="block text-xs font-semibold text-[#17243D] mb-1">
                Nama Brand / Studio Koleksi
              </label>
              <input
                type="text"
                value={c.studioStoreName ?? 'NORDIC STUDIO'}
                onChange={(e) => updateContent({ studioStoreName: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
              />
            </div>
            <div className="p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-2">
              <div className="text-[11px] font-bold text-[#17243D]">
                Tampil / Sembunyi Elemen Studio
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#17243D]">Miniatur Produk Berikutnya (Sudut)</span>
                <ToggleSwitch
                  checked={c.studioShowCornerPreview !== false}
                  onChange={(val) => updateContent({ studioShowCornerPreview: val })}
                  label="Miniatur Produk Berikutnya"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#17243D]">Header Brand & Ikon Keranjang</span>
                <ToggleSwitch
                  checked={Boolean(c.studioShowHeader)}
                  onChange={(val) => updateContent({ studioShowHeader: val })}
                  label="Header Brand & Ikon Keranjang"
                />
              </div>
              <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#DCE5EF]">
                <span className="text-xs font-medium text-[#17243D]">Nama Produk & Badge</span>
                <ToggleSwitch
                  checked={c.studioShowInfo !== false}
                  onChange={(val) => updateContent({ studioShowInfo: val })}
                  label="Nama Produk & Badge"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#17243D]">Harga Produk</span>
                <ToggleSwitch
                  checked={c.studioShowPrice !== false}
                  onChange={(val) => updateContent({ studioShowPrice: val })}
                  label="Harga Produk"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#17243D]">Pemilih Warna (Swatches)</span>
                <ToggleSwitch
                  checked={c.studioShowSwatches !== false}
                  onChange={(val) => updateContent({ studioShowSwatches: val })}
                  label="Pemilih Warna"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#17243D]">Deskripsi & Ukuran</span>
                <ToggleSwitch
                  checked={Boolean(c.studioShowDescription)}
                  onChange={(val) => updateContent({ studioShowDescription: val })}
                  label="Deskripsi & Ukuran"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#17243D]">Tombol Tambah ke Keranjang</span>
                <ToggleSwitch
                  checked={c.studioShowCartButton !== false}
                  onChange={(val) => updateContent({ studioShowCartButton: val })}
                  label="Tombol Tambah ke Keranjang"
                />
              </div>
              <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#DCE5EF]">
                <span className="text-xs font-medium text-[#17243D]">Autoplay Slide Otomatis</span>
                <ToggleSwitch
                  checked={Boolean(c.studioAutoplay)}
                  onChange={(val) => updateContent({ studioAutoplay: val })}
                  label="Autoplay Slide Otomatis"
                />
              </div>
            </div>
            {renderAdminCtaControls(c.studioWhatsappNumber, {
              heading: 'Tombol Konsultasi WA (Opsional)',
              defaultLabel: 'Konsultasi',
              defaultMessage: 'Halo Admin, saya ingin konsultasi tentang {produk}.',
              toggleLabel: 'Aktifkan Tombol Konsultasi WA',
            })}
          </div>
        );

      case 'interactive_box_showcase': {
        const slideMode = c.boxShowcaseSlideMode === 'auto' ? 'auto' : 'manual';
        const intervalSec = c.boxShowcaseAutoIntervalSec ?? 2.5;
        const lidLogoSize = c.boxShowcaseLidLogoSize ?? 44;
        const lidLogoPadding = c.boxShowcaseLidLogoPadding ?? 12;
        const lidLogoFit = c.boxShowcaseLidLogoFit ?? 'contain';
        return (
          <div className="space-y-2.5">
            <div>
              <label className="block text-xs font-semibold text-[#17243D] mb-1">
                Label Brand Header (Opsional)
              </label>
              <input
                type="text"
                value={c.boxShowcaseBrandLabel ?? ''}
                placeholder="Kosongkan untuk menyembunyikan header atas"
                onChange={(e) => updateContent({ boxShowcaseBrandLabel: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
              />
            </div>

            {/* Logo / Foto Cover Tutup Box (Global - seperti Kotak Hadiah) */}
            <div className="p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#17243D]">Foto / Cover Tutup Box</span>
                {c.boxShowcaseLidLogoImage && (
                  <button
                    type="button"
                    onClick={() =>
                      updateContent({
                        boxShowcaseLidLogoPadding: 0,
                        boxShowcaseLidLogoSize: 100,
                        boxShowcaseLidLogoFit: 'cover',
                      })
                    }
                    className="text-[11px] font-bold text-[#00A872] hover:underline cursor-pointer"
                  >
                    Penuh (0px)
                  </button>
                )}
              </div>
              <MediaSourceInput
                label="Foto / Logo Tutup (Default Semua Box)"
                value={c.boxShowcaseLidLogoImage ?? ''}
                placeholder="Upload atau tempel URL foto tutup box"
                onChangeUrl={(url) => updateContent({ boxShowcaseLidLogoImage: url })}
                onUploadFile={(f) =>
                  handleCompressAndSet(f, { maxDimension: 512, quality: 0.9 }, (blk, url) => ({
                    ...blk,
                    content: { ...blk.content, boxShowcaseLidLogoImage: url },
                  }))
                }
                onClear={
                  c.boxShowcaseLidLogoImage
                    ? () => updateContent({ boxShowcaseLidLogoImage: '' })
                    : undefined
                }
              />
              {c.boxShowcaseLidLogoImage && (
                <div className="space-y-2 pt-1 border-t border-[#DCE5EF]">
                  <div>
                    <div className="flex items-center justify-between text-[11px] font-semibold text-[#51637D] mb-1">
                      <span>Jarak Tepi Tutup (0px = Penuh)</span>
                      <span className="tabular-nums">{lidLogoPadding}px</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={48}
                      step={1}
                      value={lidLogoPadding}
                      onChange={(e) =>
                        updateContent({ boxShowcaseLidLogoPadding: Number(e.target.value) })
                      }
                      className="w-full accent-[#00C98A]"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between text-[11px] font-semibold text-[#51637D] mb-1">
                      <span>Ukuran Gambar Tutup</span>
                      <span className="tabular-nums">{lidLogoSize}%</span>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={100}
                      step={2}
                      value={lidLogoSize}
                      onChange={(e) =>
                        updateContent({ boxShowcaseLidLogoSize: Number(e.target.value) })
                      }
                      className="w-full accent-[#00C98A]"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        { id: 'contain', label: 'Utuh (Contain)' },
                        { id: 'cover', label: 'Penuhi (Cover)' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => updateContent({ boxShowcaseLidLogoFit: opt.id })}
                        className={`py-1 px-2 rounded-lg text-[11px] font-bold border cursor-pointer transition-colors ${
                          lidLogoFit === opt.id
                            ? 'bg-[#17243D] text-white border-[#17243D]'
                            : 'bg-white text-[#51637D] border-[#DCE5EF] hover:border-[#00C98A]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Jarak Antar Card / Box */}
            <div className="p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-[#17243D]">Jarak Antar Card</span>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-mono font-semibold text-[#51637D] tabular-nums">
                    {c.boxShowcaseCardGap != null ? `${c.boxShowcaseCardGap}px` : 'Otomatis'}
                  </span>
                  {c.boxShowcaseCardGap != null && (
                    <button
                      type="button"
                      onClick={() => updateContent({ boxShowcaseCardGap: undefined })}
                      className="text-[11px] font-bold text-[#00A872] hover:underline cursor-pointer"
                    >
                      Auto
                    </button>
                  )}
                </div>
              </div>
              <input
                type="range"
                min={8}
                max={220}
                step={2}
                value={c.boxShowcaseCardGap ?? 56}
                onChange={(e) => updateContent({ boxShowcaseCardGap: Number(e.target.value) })}
                className="w-full accent-[#00C98A]"
              />
            </div>

            <div className="p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-2">
              <div className="text-[11px] font-bold text-[#17243D]">Mode Slide Animasi</div>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: 'manual', label: 'Manual Slide' },
                    { id: 'auto', label: 'Auto Slide' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateContent({ boxShowcaseSlideMode: opt.id })}
                    className={`py-1.5 px-2 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                      slideMode === opt.id
                        ? 'bg-[#17243D] text-white border-[#17243D]'
                        : 'bg-white text-[#51637D] border-[#DCE5EF] hover:border-[#00C98A]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              {slideMode === 'auto' && (
                <div>
                  <div className="flex items-center justify-between text-[11px] mb-1">
                    <span className="font-semibold text-[#17243D]">Jeda Auto Slide</span>
                    <span className="font-mono font-semibold text-[#17243D] tabular-nums">
                      {intervalSec.toFixed(1)} dtk
                    </span>
                  </div>
                  <input
                    type="range"
                    min={1.5}
                    max={6.0}
                    step={0.5}
                    value={intervalSec}
                    onChange={(e) =>
                      updateContent({ boxShowcaseAutoIntervalSec: Number(e.target.value) })
                    }
                    className="w-full cursor-pointer"
                  />
                </div>
              )}
            </div>

            <div className="p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#17243D]">Tampilkan Rating</span>
                <ToggleSwitch
                  checked={c.boxShowcaseShowRating !== false}
                  onChange={(val) => updateContent({ boxShowcaseShowRating: val })}
                  label="Tampilkan Rating"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#17243D]">Tombol Keranjang (Tas)</span>
                <ToggleSwitch
                  checked={c.boxShowcaseShowCartButton !== false}
                  onChange={(val) => updateContent({ boxShowcaseShowCartButton: val })}
                  label="Tombol Keranjang"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#17243D]">Tombol Favorit (Hati)</span>
                <ToggleSwitch
                  checked={c.boxShowcaseShowFavorite !== false}
                  onChange={(val) => updateContent({ boxShowcaseShowFavorite: val })}
                  label="Tombol Favorit"
                />
              </div>
            </div>
            {renderAdminCtaControls(c.boxShowcaseWhatsappNumber)}
          </div>
        );
      }

      case 'orbit_menu_showcase': {
        const autoplay = Boolean(c.orbitMenuAutoplay);
        const autoplaySec = c.orbitMenuAutoplaySec ?? 3.5;
        return (
          <div className="space-y-2.5">
            <div className="p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#17243D]">Garis Orbit Putus-Putus</span>
                <ToggleSwitch
                  checked={c.orbitMenuShowTrack !== false}
                  onChange={(val) => updateContent({ orbitMenuShowTrack: val })}
                  label="Garis Orbit Putus-Putus"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#17243D]">Tampilkan Nama & Badge</span>
                <ToggleSwitch
                  checked={c.orbitMenuShowInfo !== false}
                  onChange={(val) => updateContent({ orbitMenuShowInfo: val })}
                  label="Tampilkan Nama Menu"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#17243D]">Tampilkan Harga</span>
                <ToggleSwitch
                  checked={c.orbitMenuShowPrice !== false}
                  onChange={(val) => updateContent({ orbitMenuShowPrice: val })}
                  label="Tampilkan Harga"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#17243D]">Tampilkan Deskripsi</span>
                <ToggleSwitch
                  checked={c.orbitMenuShowDescription !== false}
                  onChange={(val) => updateContent({ orbitMenuShowDescription: val })}
                  label="Tampilkan Deskripsi"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#17243D]">Tombol Pesan / Keranjang</span>
                <ToggleSwitch
                  checked={c.orbitMenuShowCartButton !== false}
                  onChange={(val) => updateContent({ orbitMenuShowCartButton: val })}
                  label="Tombol Keranjang"
                />
              </div>
            </div>

            <div className="p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#17243D]">Putar Otomatis (Autoplay)</span>
                <ToggleSwitch
                  checked={autoplay}
                  onChange={(val) => updateContent({ orbitMenuAutoplay: val })}
                  label="Putar Otomatis"
                />
              </div>
              {autoplay && (
                <div>
                  <div className="flex items-center justify-between text-[11px] mb-1">
                    <span className="font-semibold text-[#51637D]">Jeda Putar</span>
                    <span className="font-mono font-semibold text-[#17243D] tabular-nums">
                      {autoplaySec.toFixed(1)} dtk
                    </span>
                  </div>
                  <input
                    type="range"
                    min={2.0}
                    max={8.0}
                    step={0.5}
                    value={autoplaySec}
                    onChange={(e) =>
                      updateContent({ orbitMenuAutoplaySec: Number(e.target.value) })
                    }
                    className="w-full accent-[#00C98A]"
                  />
                </div>
              )}
            </div>

            {renderAdminCtaControls(c.orbitMenuWhatsappNumber)}
          </div>
        );
      }

      case 'product_box_reveal': {
        const showDots = c.boxRevealShowDots !== false;
        const dotsPos = c.boxRevealDotsPosition || 'right';
        const verticalSwipe = c.boxRevealVerticalSwipeEnabled !== false;
        const slideMode = c.boxRevealSlideMode === 'auto' ? 'auto' : 'manual';
        const autoIntervalSec = c.boxRevealAutoIntervalSec ?? 4;
        const transitionEff = c.boxRevealTransitionEffect || 'slide_vertical';
        const transitionMs = c.boxRevealTransitionDurationMs ?? 520;
        const zoomEnabled = c.boxRevealZoomEffectEnabled !== false;
        const zoomStart = c.boxRevealProductZoomStart ?? 118;
        const zoomEnd = c.boxRevealProductZoomEnd ?? 100;
        const lidLogoSize = c.boxRevealLidLogoSize ?? 44;
        const lidLogoPadding = c.boxRevealLidLogoPadding ?? 12;
        const lidLogoFit = c.boxRevealLidLogoFit ?? 'contain';
        const boxShape = c.boxRevealBoxShape || 'square';
        const cornerRadius = c.boxRevealBoxCornerRadius ?? 24;
        const lidOpenStyle = c.boxRevealLidOpenStyle || 'hinge_top';
        const isCartActive =
          c.boxRevealShowCartButton !== false && c.boxRevealFloatingCartEnabled !== false;
        const boxColor = c.boxRevealColor || '#5C3626';
        return (
          <div className="space-y-2.5">
            {/* Bentuk Box (Kotak / Melengkung / Bulat) */}
            <div className="p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-2">
              <div className="text-xs font-bold text-[#17243D]">Bentuk Box & Gaya Tutup</div>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'square', label: 'Kotak' },
                    { id: 'rounded', label: 'Melengkung' },
                    { id: 'circle', label: 'Bulat' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateContent({ boxRevealBoxShape: opt.id })}
                    className={`py-1.5 px-2 rounded-lg text-[11px] font-bold border cursor-pointer transition-colors ${
                      boxShape === opt.id
                        ? 'bg-[#17243D] text-white border-[#17243D]'
                        : 'bg-white text-[#51637D] border-[#DCE5EF] hover:border-[#00C98A]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              {boxShape === 'rounded' && (
                <div>
                  <div className="flex items-center justify-between text-[11px] font-semibold text-[#51637D] mb-1">
                    <span>Kelengkungan Sudut</span>
                    <span className="tabular-nums">{cornerRadius}px</span>
                  </div>
                  <input
                    type="range"
                    min={4}
                    max={90}
                    step={2}
                    value={cornerRadius}
                    onChange={(e) =>
                      updateContent({ boxRevealBoxCornerRadius: Number(e.target.value) })
                    }
                    className="w-full accent-[#00C98A]"
                  />
                </div>
              )}
              <div>
                <label className="block text-[11px] font-semibold text-[#51637D] mb-1">
                  Gaya / Arah Buka Tutup
                </label>
                <select
                  value={lidOpenStyle}
                  onChange={(e) =>
                    updateContent({
                      boxRevealLidOpenStyle: e.target.value as
                        | 'hinge_top'
                        | 'hinge_left'
                        | 'hinge_right'
                        | 'lift'
                        | 'spin_lift',
                    })
                  }
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                >
                  <option value="hinge_top">Engsel Atas (Buka ke Atas)</option>
                  <option value="hinge_left">Engsel Kiri (Buka ke Kiri)</option>
                  <option value="hinge_right">Engsel Kanan (Buka ke Kanan)</option>
                  <option value="lift">Angkat / Lepas Tutup (Cocok Box Bulat)</option>
                  <option value="spin_lift">Putar & Angkat (Tutup Bulat Elegan)</option>
                </select>
              </div>
            </div>

            {/* Logo / Gambar Tutup Kotak (Global) */}
            <div className="p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#17243D]">Gambar / Logo Tutup Kotak</span>
                {c.boxRevealLidLogoImage && (
                  <button
                    type="button"
                    onClick={() =>
                      updateContent({
                        boxRevealLidLogoPadding: 0,
                        boxRevealLidLogoSize: 100,
                        boxRevealLidLogoFit: 'cover',
                      })
                    }
                    className="text-[11px] font-bold text-[#00A872] hover:underline cursor-pointer"
                  >
                    Penuh (0px)
                  </button>
                )}
              </div>
              <MediaSourceInput
                label="Logo / Gambar Tutup (Default Semua Kotak)"
                value={c.boxRevealLidLogoImage ?? ''}
                placeholder="Upload atau tempel URL logo tutup kotak"
                onChangeUrl={(url) => updateContent({ boxRevealLidLogoImage: url })}
                onUploadFile={(f) =>
                  handleCompressAndSet(f, { maxDimension: 512, quality: 0.9 }, (blk, url) => ({
                    ...blk,
                    content: { ...blk.content, boxRevealLidLogoImage: url },
                  }))
                }
                onClear={
                  c.boxRevealLidLogoImage
                    ? () => updateContent({ boxRevealLidLogoImage: '' })
                    : undefined
                }
              />
              {c.boxRevealLidLogoImage && (
                <div className="space-y-2 pt-1 border-t border-[#DCE5EF]">
                  <div>
                    <div className="flex items-center justify-between text-[11px] font-semibold text-[#51637D] mb-1">
                      <span>Jarak Tepi Tutup (0px = Penuh)</span>
                      <span className="tabular-nums">{lidLogoPadding}px</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={48}
                      step={1}
                      value={lidLogoPadding}
                      onChange={(e) =>
                        updateContent({ boxRevealLidLogoPadding: Number(e.target.value) })
                      }
                      className="w-full accent-[#00C98A]"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between text-[11px] font-semibold text-[#51637D] mb-1">
                      <span>Ukuran Gambar Tutup</span>
                      <span className="tabular-nums">{lidLogoSize}%</span>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={100}
                      step={2}
                      value={lidLogoSize}
                      onChange={(e) =>
                        updateContent({ boxRevealLidLogoSize: Number(e.target.value) })
                      }
                      className="w-full accent-[#00C98A]"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        { id: 'contain', label: 'Utuh (Contain)' },
                        { id: 'cover', label: 'Penuhi (Cover)' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => updateContent({ boxRevealLidLogoFit: opt.id })}
                        className={`py-1 px-2 rounded-lg text-[11px] font-bold border cursor-pointer transition-colors ${
                          lidLogoFit === opt.id
                            ? 'bg-[#17243D] text-white border-[#17243D]'
                            : 'bg-white text-[#51637D] border-[#DCE5EF] hover:border-[#00C98A]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Slide Vertical & Indikator (...) + Manual / Auto Slide */}
            <div className="p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-2">
              <div className="text-xs font-bold text-[#17243D]">Slide Vertikal & Indikator (•••)</div>
              <div>
                <label className="block text-[11px] font-semibold text-[#51637D] mb-1">
                  Mode Slide Kotak
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      { id: 'manual', label: 'Manual Slide' },
                      { id: 'auto', label: 'Auto Slide' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateContent({ boxRevealSlideMode: opt.id })}
                      className={`py-1.5 px-2 rounded-lg text-[11px] font-bold border cursor-pointer transition-colors ${
                        slideMode === opt.id
                          ? 'bg-[#17243D] text-white border-[#17243D]'
                          : 'bg-white text-[#51637D] border-[#DCE5EF] hover:border-[#00C98A]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
              {slideMode === 'auto' && (
                <div>
                  <div className="flex items-center justify-between text-[11px] font-semibold text-[#51637D] mb-1">
                    <span>Waktu Auto Slide</span>
                    <span className="tabular-nums">{autoIntervalSec.toFixed(1)} detik</span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={10}
                    step={0.5}
                    value={autoIntervalSec}
                    onChange={(e) =>
                      updateContent({ boxRevealAutoIntervalSec: Number(e.target.value) })
                    }
                    className="w-full accent-[#00C98A]"
                  />
                </div>
              )}
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-[#51637D]">
                  Aktifkan Geser Vertikal
                </span>
                <ToggleSwitch
                  checked={verticalSwipe}
                  onChange={(val) => updateContent({ boxRevealVerticalSwipeEnabled: val })}
                  label="Aktifkan Geser Vertikal"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-[#51637D]">
                  Tampilkan Tanda (•••)
                </span>
                <ToggleSwitch
                  checked={showDots}
                  onChange={(val) => updateContent({ boxRevealShowDots: val })}
                  label="Tampilkan Tanda Titik Slide"
                />
              </div>
              {showDots && (
                <div>
                  <label className="block text-[11px] font-semibold text-[#51637D] mb-1">
                    Posisi Indikator (•••)
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        { id: 'right', label: 'Kanan (Vertikal)' },
                        { id: 'left', label: 'Kiri (Vertikal)' },
                        { id: 'bottom', label: 'Bawah (Horizontal)' },
                        { id: 'top', label: 'Atas (Horizontal)' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => updateContent({ boxRevealDotsPosition: opt.id })}
                        className={`py-1.5 px-2 rounded-lg text-[11px] font-bold border cursor-pointer transition-colors ${
                          dotsPos === opt.id
                            ? 'bg-[#17243D] text-white border-[#17243D]'
                            : 'bg-white text-[#51637D] border-[#DCE5EF] hover:border-[#00C98A]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Transisi Antar Box & Zoom Out Produk */}
            <div className="p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-2">
              <div className="text-xs font-bold text-[#17243D]">
                Transisi Antar Box & Zoom Out Produk
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#51637D] mb-1">
                  Animasi Perpindahan Box
                </label>
                <select
                  value={transitionEff}
                  onChange={(e) =>
                    updateContent({
                      boxRevealTransitionEffect: e.target.value as
                        | 'slide_vertical'
                        | 'fade'
                        | 'zoom_out'
                        | 'flip',
                    })
                  }
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                >
                  <option value="slide_vertical">Slide Vertikal (Atas / Bawah)</option>
                  <option value="fade">Fade Halus</option>
                  <option value="zoom_out">Zoom Out Masuk</option>
                  <option value="flip">Flip 3D</option>
                </select>
              </div>
              <div>
                <div className="flex items-center justify-between text-[11px] font-semibold text-[#51637D] mb-1">
                  <span>Durasi Transisi</span>
                  <span className="tabular-nums">{transitionMs} ms</span>
                </div>
                <input
                  type="range"
                  min={250}
                  max={1200}
                  step={30}
                  value={transitionMs}
                  onChange={(e) =>
                    updateContent({ boxRevealTransitionDurationMs: Number(e.target.value) })
                  }
                  className="w-full accent-[#00C98A]"
                />
              </div>

              <div className="pt-1 border-t border-[#DCE5EF] space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-[#17243D]">
                    Efek Zoom Out Produk dalam Box
                  </span>
                  <ToggleSwitch
                    checked={zoomEnabled}
                    onChange={(val) => updateContent({ boxRevealZoomEffectEnabled: val })}
                    label="Efek Zoom Out Produk"
                  />
                </div>
                {zoomEnabled && (
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <div className="flex items-center justify-between text-[11px] font-semibold text-[#51637D] mb-0.5">
                        <span>Set Awal</span>
                        <span className="tabular-nums">{zoomStart}%</span>
                      </div>
                      <input
                        type="range"
                        min={60}
                        max={170}
                        step={2}
                        value={zoomStart}
                        onChange={(e) =>
                          updateContent({ boxRevealProductZoomStart: Number(e.target.value) })
                        }
                        className="w-full accent-[#00C98A]"
                      />
                    </div>
                    <div>
                      <div className="flex items-center justify-between text-[11px] font-semibold text-[#51637D] mb-0.5">
                        <span>Set Akhir</span>
                        <span className="tabular-nums">{zoomEnd}%</span>
                      </div>
                      <input
                        type="range"
                        min={50}
                        max={150}
                        step={2}
                        value={zoomEnd}
                        onChange={(e) =>
                          updateContent({ boxRevealProductZoomEnd: Number(e.target.value) })
                        }
                        className="w-full accent-[#00C98A]"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Toggle Tombol Keranjang */}
            <div className="p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#17243D]">
                  Tampilkan Tombol Keranjang
                </span>
                <ToggleSwitch
                  checked={isCartActive}
                  onChange={(val) =>
                    updateContent({
                      boxRevealShowCartButton: val,
                      boxRevealFloatingCartEnabled: val,
                      catalogCartEnabled: val,
                    })
                  }
                  label="Tampilkan Tombol Keranjang"
                />
              </div>
              {isCartActive && onOpenWaCheckoutCenter && (
                <button
                  type="button"
                  onClick={() => onOpenWaCheckoutCenter('checkout')}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-[#00A873] hover:underline cursor-pointer"
                >
                  <span>Atur Keranjang Mengambang &amp; Checkout</span>
                  <ArrowUpRight className="w-3 h-3" />
                </button>
              )}
            </div>
            {renderAdminCtaControls(c.boxRevealWhatsappNumber)}
          </div>
        );
      }

      case 'mix_rasa': {
        const flavors: MixRasaFlavorItem[] = c.mixRasaFlavors ?? [];
        const sliceCount: 2 | 3 | 4 =
          c.mixRasaSliceCount === 3 || c.mixRasaSliceCount === 4 ? c.mixRasaSliceCount : 2;
        const allowSliceSwitch = c.mixRasaAllowSliceSwitch !== false;
        const showProductSize = c.mixRasaShowProductSize !== false;
        const showDescription = Boolean(c.mixRasaShowDescription);
        const previewSize = Math.max(150, Math.min(320, Number(c.mixRasaPreviewSize ?? 232)));
        const dividerWidth = Math.max(0, Math.min(20, Number(c.mixRasaDividerWidth ?? 4)));
        const dividerColor = c.mixRasaDividerColor || '#FFFFFF';
        const showBack = c.mixRasaShowBackButton !== false;
        const centerHeader = Boolean(c.mixRasaCenterHeader);
        const backActionType = c.mixRasaBackActionType || 'back';
        const defaultIds = Array.isArray(c.mixRasaDefaultSelectionIds)
          ? c.mixRasaDefaultSelectionIds
          : [];
        const sizePresets = ['Pizza 25 cm', 'Pizza 30 cm', 'Pizza 35 cm', 'Pizza 40 cm', 'Loyang 20 cm'];

        return (
          <div className="space-y-3">
            {/* Jumlah Bagian (2 / 3 / 4 Rasa) */}
            <div className="p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-2">
              <label className="block text-[11px] font-bold text-[#17243D]">
                Jumlah Bagian Awal (2 / 3 / 4 Rasa)
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {([2, 3, 4] as const).map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => updateContent({ mixRasaSliceCount: cnt })}
                    className={`py-1.5 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                      sliceCount === cnt
                        ? 'bg-[#EA6314] text-white border-[#EA6314] shadow-xs'
                        : 'bg-white text-[#51637D] border-[#DCE5EF] hover:border-[#EA6314]/50'
                    }`}
                  >
                    {cnt} Rasa
                  </button>
                ))}
              </div>
              <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#DCE5EF]/80">
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold text-[#17243D]">
                    Pilihan 2 / 3 / 4 Rasa di Halaman
                  </div>
                  <div className="text-[11px] text-[#51637D]">
                    Pengunjung dapat langsung memilih 2, 3, atau 4 rasa
                  </div>
                </div>
                <ToggleSwitch
                  checked={allowSliceSwitch}
                  onChange={(val) => updateContent({ mixRasaAllowSliceSwitch: val })}
                  label="Pilihan 2 / 3 / 4 Rasa di Halaman"
                />
              </div>
            </div>

            {/* Ukuran Foto Produk Bundar (Perbesar / Perkecil) */}
            <div className="p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-[#17243D]">
                  Ukuran Foto Produk (Bundar)
                </span>
                <span className="text-[11px] font-bold text-[#EA6314] tabular-nums">
                  {previewSize}px
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    updateContent({ mixRasaPreviewSize: Math.max(150, previewSize - 14) })
                  }
                  className="px-2.5 py-1 rounded-md bg-white border border-[#DCE5EF] text-xs font-bold text-[#17243D] hover:bg-slate-50 cursor-pointer shrink-0"
                  title="Perkecil foto bundar"
                >
                  − Perkecil
                </button>
                <input
                  type="range"
                  min={150}
                  max={320}
                  step={2}
                  value={previewSize}
                  onChange={(e) =>
                    updateContent({ mixRasaPreviewSize: Number(e.target.value) })
                  }
                  className="w-full accent-[#EA6314] cursor-pointer"
                />
                <button
                  type="button"
                  onClick={() =>
                    updateContent({ mixRasaPreviewSize: Math.min(320, previewSize + 14) })
                  }
                  className="px-2.5 py-1 rounded-md bg-white border border-[#DCE5EF] text-xs font-bold text-[#17243D] hover:bg-slate-50 cursor-pointer shrink-0"
                  title="Perbesar foto bundar"
                >
                  + Perbesar
                </button>
              </div>
              <div className="space-y-1.5 pt-2 border-t border-[#DCE5EF]/80">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-[#51637D]">
                    Ketebalan Garis Pemisah
                  </span>
                  <span className="text-[11px] font-bold text-[#EA6314] tabular-nums">
                    {dividerWidth === 0 ? '0px (Tanpa Garis)' : `${dividerWidth}px`}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="range"
                    min={0}
                    max={20}
                    step={1}
                    value={dividerWidth}
                    onChange={(e) =>
                      updateContent({ mixRasaDividerWidth: Number(e.target.value) })
                    }
                    className="w-full accent-[#EA6314] cursor-pointer"
                  />
                  <input
                    type="color"
                    title="Warna Garis Pemisah"
                    aria-label="Warna Garis Pemisah"
                    value={dividerColor}
                    onChange={(e) => updateContent({ mixRasaDividerColor: e.target.value })}
                    className="w-8 h-7 rounded border border-[#DCE5EF] p-0.5 cursor-pointer bg-white shrink-0"
                  />
                </div>
              </div>
            </div>

            {/* Judul, Ukuran Produk (Toggle), & Keterangan Produk (Toggle) */}
            <div className="grid grid-cols-1 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                  Judul Produk
                </label>
                <input
                  type="text"
                  value={c.mixRasaTitle ?? 'Pizza Mix Rasa'}
                  onChange={(e) => updateContent({ mixRasaTitle: e.target.value })}
                  placeholder="Pizza Mix Rasa"
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                />
              </div>

              {/* Pilih / Ukuran Produk dengan Toggle Aktif/Nonaktif */}
              <div className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#DCE5EF] space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-[#17243D]">
                      Pilih / Ukuran Produk
                    </div>
                    <div className="text-[11px] text-[#51637D]">
                      {showProductSize
                        ? 'Ditampilkan di bawah judul & detail pesanan'
                        : 'Disembunyikan dari tampilan & detail pesanan'}
                    </div>
                  </div>
                  <ToggleSwitch
                    checked={showProductSize}
                    onChange={(val) => updateContent({ mixRasaShowProductSize: val })}
                    label="Aktifkan Pilih / Ukuran Produk"
                  />
                </div>
                {showProductSize && (
                  <>
                    <input
                      type="text"
                      value={c.mixRasaProductSize ?? 'Pizza 35 cm'}
                      onChange={(e) => updateContent({ mixRasaProductSize: e.target.value })}
                      placeholder="Pizza 35 cm"
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                    />
                    <div className="flex flex-wrap gap-1">
                      {sizePresets.map((sz) => (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => updateContent({ mixRasaProductSize: sz })}
                          className={`px-2 py-0.5 rounded text-[11px] font-semibold border cursor-pointer ${
                            (c.mixRasaProductSize ?? 'Pizza 35 cm') === sz
                              ? 'bg-[#FFF3EC] border-[#EA6314] text-[#C2410C]'
                              : 'bg-white border-[#DCE5EF] text-[#51637D]'
                          }`}
                        >
                          {sz}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>

              {/* Keterangan Produk dengan Toggle Aktif/Nonaktif */}
              <div className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#DCE5EF] space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-[#17243D]">
                      Keterangan Produk
                    </div>
                    <div className="text-[11px] text-[#51637D]">
                      {showDescription
                        ? 'Menampilkan deskripsi singkat di bawah header'
                        : 'Aktifkan untuk menampilkan keterangan produk'}
                    </div>
                  </div>
                  <ToggleSwitch
                    checked={showDescription}
                    onChange={(val) =>
                      updateContent({
                        mixRasaShowDescription: val,
                        ...(val && !c.mixRasaDescription
                          ? {
                              mixRasaDescription:
                                'Pilih kombinasi rasa favorit dalam satu produk segar.',
                            }
                          : {}),
                      })
                    }
                    label="Tampilkan Keterangan Produk"
                  />
                </div>
                {showDescription && (
                  <textarea
                    rows={2}
                    value={c.mixRasaDescription ?? ''}
                    onChange={(e) => updateContent({ mixRasaDescription: e.target.value })}
                    placeholder="Contoh: Pizza panggang segar dengan pilihan topping favorit."
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A] resize-y"
                  />
                )}
              </div>
            </div>

            {/* Opsi Header: Hilangkan Tombol Back & Judul Produk di Tengah */}
            <div className="p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-2.5">
              <div className="text-[11px] font-bold text-[#17243D]">
                Tampilan Header Produk
              </div>
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[#17243D]">
                    Tampilkan Tombol Back
                  </div>
                  <div className="text-[11px] text-[#51637D]">
                    Matikan untuk menghilangkan tombol panah kembali di kiri atas
                  </div>
                </div>
                <ToggleSwitch
                  checked={showBack}
                  onChange={(val) => updateContent({ mixRasaShowBackButton: val })}
                  label="Tampilkan Tombol Back"
                />
              </div>
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#DCE5EF]/80">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[#17243D]">
                    Judul Produk di Tengah
                  </div>
                  <div className="text-[11px] text-[#51637D]">
                    Letakkan teks judul dan ukuran produk tepat di tengah header
                  </div>
                </div>
                <ToggleSwitch
                  checked={centerHeader}
                  onChange={(val) => updateContent({ mixRasaCenterHeader: val })}
                  label="Judul Produk di Tengah"
                />
              </div>
              {showBack && (
                <div className="pt-2 border-t border-[#DCE5EF]/80 space-y-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#51637D] mb-1">
                      Aksi Tombol Back
                    </label>
                    <select
                      value={backActionType}
                      onChange={(e) =>
                        updateContent({
                          mixRasaBackActionType: e.target.value as 'back' | 'page' | 'url',
                        })
                      }
                      className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                    >
                      <option value="back">Kembali ke Halaman Sebelumnya</option>
                      <option value="page">Menuju Halaman Lain</option>
                      <option value="url">Buka Tautan URL</option>
                    </select>
                  </div>
                  {backActionType === 'page' && (
                    <select
                      value={c.mixRasaBackTargetPageId ?? ''}
                      onChange={(e) => updateContent({ mixRasaBackTargetPageId: e.target.value })}
                      className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                    >
                      <option value="">Beranda (Home)</option>
                      {pages.map((pg) => (
                        <option key={pg.id} value={pg.id}>
                          {pg.title}
                        </option>
                      ))}
                    </select>
                  )}
                  {backActionType === 'url' && (
                    <input
                      type="url"
                      value={c.mixRasaBackUrl ?? ''}
                      onChange={(e) => updateContent({ mixRasaBackUrl: e.target.value })}
                      placeholder="https://..."
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                    />
                  )}
                </div>
              )}
            </div>

            {/* Pilihan Rasa Awal per Bagian */}
            {flavors.length > 0 && (
              <div className="p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-2">
                <div className="text-[11px] font-bold text-[#17243D]">
                  Kombinasi Rasa Awal (Default)
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {Array.from({ length: sliceCount }).map((_, slotIdx) => {
                    const currentId =
                      defaultIds[slotIdx] && flavors.some((f) => f.id === defaultIds[slotIdx])
                        ? defaultIds[slotIdx]
                        : flavors[slotIdx % flavors.length]?.id || '';
                    return (
                      <div key={slotIdx}>
                        <label className="block text-[11px] font-semibold text-[#51637D] mb-0.5">
                          {sliceCount === 2
                            ? slotIdx === 0
                              ? 'Bagian Kiri'
                              : 'Bagian Kanan'
                            : `Bagian ${slotIdx + 1}`}
                        </label>
                        <select
                          value={currentId}
                          onChange={(e) => {
                            const next = Array.from({ length: sliceCount }).map(
                              (__, i) =>
                                defaultIds[i] || flavors[i % flavors.length]?.id || ''
                            );
                            next[slotIdx] = e.target.value;
                            updateContent({ mixRasaDefaultSelectionIds: next });
                          }}
                          className="w-full px-2 py-1 text-[11px] rounded-md border border-[#DCE5EF] bg-white"
                        >
                          {flavors.map((flv) => (
                            <option key={flv.id} value={flv.id}>
                              {flv.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        );
      }

      case 'slide_mix_rasa': {
        const flavors: MixRasaFlavorItem[] = c.slideMixFlavors ?? [];
        const showBack = c.slideMixShowBackButton !== false;
        const centerHeader = c.slideMixCenterHeader !== false;
        const showProductSize = c.slideMixShowProductSize !== false;
        const showDescription = Boolean(c.slideMixShowDescription);
        const showDice = c.slideMixShowDiceButton !== false;
        const enableLoop = c.slideMixLoop !== false;
        const autoSlide = Boolean(c.slideMixAutoSlide);
        const autoSlideSec = Math.max(
          1.5,
          Math.min(15, Math.round(((c.slideMixAutoSlideMs ?? 3500) / 1000) * 10) / 10)
        );
        const previewSize = Math.max(150, Math.min(320, Number(c.slideMixPreviewSize ?? 236)));
        const peekSize = Math.max(56, Math.min(160, Number(c.slideMixPeekSize ?? 102)));
        const itemGap = Math.max(0, Math.min(64, Number(c.slideMixItemGap ?? 22)));
        const peekOpacity = Math.max(10, Math.min(100, Number(c.slideMixPeekOpacity ?? 58)));
        const transitionMs = Math.max(180, Math.min(900, Number(c.slideMixTransitionMs ?? 420)));
        const dividerWidth = Math.max(0, Math.min(20, Number(c.slideMixDividerWidth ?? 4)));
        const dividerColor = c.slideMixDividerColor || '#FFFFFF';
        const backActionType = c.slideMixBackActionType || 'back';
        const sizePresets = ['35 cm', '30 cm', '25 cm', '40 cm', 'Loyang 20 cm'];

        return (
          <div className="space-y-3">
            {/* Ukuran Produk, Jarak Antar Produk & Animasi Slide */}
            <div className="p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-2.5">
              <div className="text-[11px] font-bold text-[#17243D]">
                Ukuran Gambar &amp; Jarak Antar Produk
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-[#51637D]">
                    Produk Utama (Tengah)
                  </span>
                  <span className="text-[11px] font-bold text-[#EA6314] tabular-nums">
                    {previewSize}px
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      updateContent({ slideMixPreviewSize: Math.max(150, previewSize - 12) })
                    }
                    className="px-2 py-1 rounded-md bg-white border border-[#DCE5EF] text-[11px] font-bold text-[#17243D] hover:bg-slate-50 cursor-pointer shrink-0"
                  >
                    − Perkecil
                  </button>
                  <input
                    type="range"
                    min={150}
                    max={320}
                    step={2}
                    value={previewSize}
                    onChange={(e) =>
                      updateContent({ slideMixPreviewSize: Number(e.target.value) })
                    }
                    className="w-full accent-[#EA6314] cursor-pointer"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      updateContent({ slideMixPreviewSize: Math.min(320, previewSize + 12) })
                    }
                    className="px-2 py-1 rounded-md bg-white border border-[#DCE5EF] text-[11px] font-bold text-[#17243D] hover:bg-slate-50 cursor-pointer shrink-0"
                  >
                    + Perbesar
                  </button>
                </div>
              </div>

              <div className="space-y-1 pt-2 border-t border-[#DCE5EF]/80">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-[#51637D]">
                    Produk Atas &amp; Bawah
                  </span>
                  <span className="text-[11px] font-bold text-[#EA6314] tabular-nums">
                    {peekSize}px
                  </span>
                </div>
                <input
                  type="range"
                  min={56}
                  max={160}
                  step={2}
                  value={peekSize}
                  onChange={(e) => updateContent({ slideMixPeekSize: Number(e.target.value) })}
                  className="w-full accent-[#EA6314] cursor-pointer"
                />
              </div>

              <div className="space-y-1 pt-2 border-t border-[#DCE5EF]/80">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-[#51637D]">
                    Jarak Antar Produk (Atas &amp; Bawah Sama)
                  </span>
                  <span className="text-[11px] font-bold text-[#EA6314] tabular-nums">
                    {itemGap}px
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={64}
                  step={2}
                  value={itemGap}
                  onChange={(e) => updateContent({ slideMixItemGap: Number(e.target.value) })}
                  className="w-full accent-[#EA6314] cursor-pointer"
                />
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#DCE5EF]/80">
                <div>
                  <div className="flex items-center justify-between text-[11px] font-semibold text-[#51637D] mb-1">
                    <span>Opasitas Atas/Bawah</span>
                    <span className="font-bold text-[#17243D] tabular-nums">{peekOpacity}%</span>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={100}
                    step={2}
                    value={peekOpacity}
                    onChange={(e) => updateContent({ slideMixPeekOpacity: Number(e.target.value) })}
                    className="w-full accent-[#EA6314] cursor-pointer"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between text-[11px] font-semibold text-[#51637D] mb-1">
                    <span>Kehalusan Slide</span>
                    <span className="font-bold text-[#17243D] tabular-nums">{transitionMs}ms</span>
                  </div>
                  <input
                    type="range"
                    min={180}
                    max={900}
                    step={20}
                    value={transitionMs}
                    onChange={(e) => updateContent({ slideMixTransitionMs: Number(e.target.value) })}
                    className="w-full accent-[#EA6314] cursor-pointer"
                  />
                </div>
              </div>

              <div className="space-y-1.5 pt-2 border-t border-[#DCE5EF]/80">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-[#51637D]">
                    Ketebalan Garis Pemisah
                  </span>
                  <span className="text-[11px] font-bold text-[#EA6314] tabular-nums">
                    {dividerWidth === 0 ? '0px (Tanpa Garis)' : `${dividerWidth}px`}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="range"
                    min={0}
                    max={20}
                    step={1}
                    value={dividerWidth}
                    onChange={(e) =>
                      updateContent({ slideMixDividerWidth: Number(e.target.value) })
                    }
                    className="w-full accent-[#EA6314] cursor-pointer"
                  />
                  <input
                    type="color"
                    title="Warna Garis Pemisah"
                    aria-label="Warna Garis Pemisah"
                    value={dividerColor}
                    onChange={(e) => updateContent({ slideMixDividerColor: e.target.value })}
                    className="w-8 h-7 rounded border border-[#DCE5EF] p-0.5 cursor-pointer bg-white shrink-0"
                  />
                </div>
              </div>
            </div>

            {/* Judul, Ukuran, Keterangan & Prefix Harga */}
            <div className="grid grid-cols-1 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                  Judul Produk
                </label>
                <input
                  type="text"
                  value={c.slideMixTitle ?? 'Pizza Mix Rasa'}
                  onChange={(e) => updateContent({ slideMixTitle: e.target.value })}
                  placeholder="Pizza Mix Rasa"
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                />
              </div>

              <div className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#DCE5EF] space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-[#17243D]">
                      Ukuran Produk
                    </div>
                    <div className="text-[11px] text-[#51637D]">
                      {showProductSize
                        ? 'Ditampilkan bersama judul & detail pesanan'
                        : 'Disembunyikan dari tampilan & detail pesanan'}
                    </div>
                  </div>
                  <ToggleSwitch
                    checked={showProductSize}
                    onChange={(val) => updateContent({ slideMixShowProductSize: val })}
                    label="Tampilkan Ukuran Produk"
                  />
                </div>
                {showProductSize && (
                  <>
                    <input
                      type="text"
                      value={c.slideMixProductSize ?? '35 cm'}
                      onChange={(e) => updateContent({ slideMixProductSize: e.target.value })}
                      placeholder="35 cm"
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                    />
                    <div className="flex flex-wrap gap-1">
                      {sizePresets.map((sz) => (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => updateContent({ slideMixProductSize: sz })}
                          className={`px-2 py-0.5 rounded-md text-[11px] font-semibold border cursor-pointer ${
                            (c.slideMixProductSize ?? '35 cm') === sz
                              ? 'bg-[#EA6314] text-white border-[#EA6314]'
                              : 'bg-white text-[#51637D] border-[#DCE5EF] hover:border-[#EA6314]'
                          }`}
                        >
                          {sz}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>

              <div className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#DCE5EF] space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-[#17243D]">
                      Keterangan Produk
                    </div>
                    <div className="text-[11px] text-[#51637D]">
                      Tampilkan catatan singkat di bawah judul produk
                    </div>
                  </div>
                  <ToggleSwitch
                    checked={showDescription}
                    onChange={(val) => updateContent({ slideMixShowDescription: val })}
                    label="Tampilkan Keterangan Produk"
                  />
                </div>
                {showDescription && (
                  <textarea
                    rows={2}
                    value={c.slideMixDescription ?? ''}
                    onChange={(e) => updateContent({ slideMixDescription: e.target.value })}
                    placeholder="Contoh: Geser atas/bawah di sisi kiri atau kanan untuk memilih kombinasi rasa."
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                  />
                )}
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                  Label Harga
                </label>
                <input
                  type="text"
                  value={c.slideMixPricePrefix ?? 'Harga'}
                  onChange={(e) => updateContent({ slideMixPricePrefix: e.target.value })}
                  placeholder="Harga"
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                />
              </div>
            </div>

            {/* Tampilan Header */}
            <div className="p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-2.5">
              <div className="text-[11px] font-bold text-[#17243D]">
                Tampilan Header Produk
              </div>
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[#17243D]">
                    Tampilkan Tombol Kembali
                  </div>
                  <div className="text-[11px] text-[#51637D]">
                    Tombol navigasi di sudut kiri atas (misal: &lt; Menu)
                  </div>
                </div>
                <ToggleSwitch
                  checked={showBack}
                  onChange={(val) => updateContent({ slideMixShowBackButton: val })}
                  label="Tampilkan Tombol Kembali"
                />
              </div>
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#DCE5EF]/80">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[#17243D]">
                    Judul Produk di Tengah
                  </div>
                  <div className="text-[11px] text-[#51637D]">
                    Posisikan teks judul tepat di tengah header
                  </div>
                </div>
                <ToggleSwitch
                  checked={centerHeader}
                  onChange={(val) => updateContent({ slideMixCenterHeader: val })}
                  label="Judul Produk di Tengah"
                />
              </div>
              {showBack && (
                <div className="pt-2 border-t border-[#DCE5EF]/80 space-y-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#51637D] mb-1">
                      Label Tombol Kembali
                    </label>
                    <input
                      type="text"
                      value={c.slideMixBackLabel ?? 'Menu'}
                      onChange={(e) => updateContent({ slideMixBackLabel: e.target.value })}
                      placeholder="Menu"
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#51637D] mb-1">
                      Aksi Tombol Kembali
                    </label>
                    <select
                      value={backActionType}
                      onChange={(e) =>
                        updateContent({
                          slideMixBackActionType: e.target.value as 'back' | 'page' | 'url',
                        })
                      }
                      className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                    >
                      <option value="back">Kembali ke Halaman Sebelumnya</option>
                      <option value="page">Menuju Halaman Lain</option>
                      <option value="url">Buka Tautan URL</option>
                    </select>
                  </div>
                  {backActionType === 'page' && (
                    <select
                      value={c.slideMixBackTargetPageId ?? ''}
                      onChange={(e) => updateContent({ slideMixBackTargetPageId: e.target.value })}
                      className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                    >
                      <option value="">Beranda (Home)</option>
                      {pages.map((pg) => (
                        <option key={pg.id} value={pg.id}>
                          {pg.title}
                        </option>
                      ))}
                    </select>
                  )}
                  {backActionType === 'url' && (
                    <input
                      type="url"
                      value={c.slideMixBackUrl ?? ''}
                      onChange={(e) => updateContent({ slideMixBackUrl: e.target.value })}
                      placeholder="https://..."
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                    />
                  )}
                </div>
              )}
            </div>

            {/* Interaksi Slide & Acak Rasa */}
            <div className="p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-2.5">
              <div className="text-[11px] font-bold text-[#17243D]">
                Interaksi Slide Vertikal
              </div>
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[#17243D]">
                    Tombol Acak Rasa (Dadu)
                  </div>
                  <div className="text-[11px] text-[#51637D]">
                    Tombol bulat di kanan bawah untuk mengacak kombinasi rasa
                  </div>
                </div>
                <ToggleSwitch
                  checked={showDice}
                  onChange={(val) => updateContent({ slideMixShowDiceButton: val })}
                  label="Tombol Acak Rasa"
                />
              </div>
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#DCE5EF]/80">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[#17243D]">
                    Putar Tanpa Batas (Loop)
                  </div>
                  <div className="text-[11px] text-[#51637D]">
                    Geser terus menerus kembali ke rasa pertama
                  </div>
                </div>
                <ToggleSwitch
                  checked={enableLoop}
                  onChange={(val) => updateContent({ slideMixLoop: val })}
                  label="Putar Tanpa Batas"
                />
              </div>
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#DCE5EF]/80">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[#17243D]">
                    Slide Otomatis (Auto Slide)
                  </div>
                  <div className="text-[11px] text-[#51637D]">
                    Ganti rasa secara berkala otomatis di halaman publik
                  </div>
                </div>
                <ToggleSwitch
                  checked={autoSlide}
                  onChange={(val) => updateContent({ slideMixAutoSlide: val })}
                  label="Slide Otomatis"
                />
              </div>
              {autoSlide && (
                <div className="pt-1.5 space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-[#51637D]">
                    <span>Interval Slide Otomatis</span>
                    <span className="font-bold text-[#EA6314] tabular-nums">{autoSlideSec} detik</span>
                  </div>
                  <input
                    type="range"
                    min={1500}
                    max={10000}
                    step={500}
                    value={c.slideMixAutoSlideMs ?? 3500}
                    onChange={(e) => updateContent({ slideMixAutoSlideMs: Number(e.target.value) })}
                    className="w-full accent-[#EA6314] cursor-pointer"
                  />
                </div>
              )}
            </div>

            {/* Kombinasi Rasa Awal Kiri & Kanan */}
            {flavors.length > 0 && (
              <div className="p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-2">
                <div className="text-[11px] font-bold text-[#17243D]">
                  Rasa Awal (Sisi Kiri &amp; Sisi Kanan)
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#51637D] mb-0.5">
                      Sisi Kiri
                    </label>
                    <select
                      value={c.slideMixDefaultLeftId || flavors[0]?.id || ''}
                      onChange={(e) => updateContent({ slideMixDefaultLeftId: e.target.value })}
                      className="w-full px-2 py-1 text-[11px] rounded-md border border-[#DCE5EF] bg-white"
                    >
                      {flavors.map((flv) => (
                        <option key={flv.id} value={flv.id}>
                          {flv.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#51637D] mb-0.5">
                      Sisi Kanan
                    </label>
                    <select
                      value={c.slideMixDefaultRightId || flavors[1]?.id || flavors[0]?.id || ''}
                      onChange={(e) => updateContent({ slideMixDefaultRightId: e.target.value })}
                      className="w-full px-2 py-1 text-[11px] rounded-md border border-[#DCE5EF] bg-white"
                    >
                      {flavors.map((flv) => (
                        <option key={flv.id} value={flv.id}>
                          {flv.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      }

      case 'fnb_catalog':
        return (
          <div>
            <label className="block text-xs font-semibold text-[#17243D] mb-1">
              {label('konten.main.label.namaTokoFnb', 'Nama Toko / Warung F&B')}
            </label>
            <input
              type="text"
              value={c.catalogStoreName ?? 'Nama Usaha Anda'}
              onChange={(e) => updateContent({ catalogStoreName: e.target.value })}
              className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
            />
          </div>
        );

      case 'training_catalog':
        return (
          <div className="space-y-2.5">
            <div>
              <label className="block text-xs font-semibold text-[#17243D] mb-1">
                {label('konten.main.label.namaPelatihan', 'Nama Pelatihan')}
              </label>
              <input
                type="text"
                value={c.trainingHeading ?? ''}
                placeholder="Contoh: Kelas Bisnis & Keterampilan"
                onChange={(e) => updateContent({ trainingHeading: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                  Angkatan
                </label>
                <input
                  type="text"
                  value={c.trainingBatch ?? ''}
                  placeholder="Angkatan 200"
                  onChange={(e) => updateContent({ trainingBatch: e.target.value })}
                  className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                  Jadwal
                </label>
                <input
                  type="text"
                  value={c.trainingSchedule ?? ''}
                  placeholder="17 - 24 Agustus 2026"
                  onChange={(e) => updateContent({ trainingSchedule: e.target.value })}
                  className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                />
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                Deskripsi Singkat
              </label>
              <textarea
                rows={2}
                value={c.trainingSubheading ?? ''}
                placeholder="Deskripsi singkat pelatihan..."
                onChange={(e) => updateContent({ trainingSubheading: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
              />
            </div>
          </div>
        );

      case 'social_feed': {
        const platform = c.socialFeedPlatform ?? 'instagram';
        const meta = SOCIAL_PLATFORMS[platform] ?? SOCIAL_PLATFORMS.instagram;
        return (
          <div className="space-y-2.5">
            <div>
              <label className="block text-xs font-semibold text-[#17243D] mb-1">
                Platform Sosial Media
              </label>
              <select
                value={platform}
                onChange={(e) => {
                  const nextPlat = e.target.value as SocialPlatform;
                  const nextMeta = SOCIAL_PLATFORMS[nextPlat];
                  const curLabel = platform === 'youtube' ? 'Subscriber' : 'Follower';
                  const nxtLabel = nextPlat === 'youtube' ? 'Subscriber' : 'Follower';
                  updateContent({
                    socialFeedPlatform: nextPlat,
                    socialFeedAccountUrl:
                      !c.socialFeedAccountUrl || c.socialFeedAccountUrl === meta.placeholderUrl
                        ? nextMeta.placeholderUrl
                        : c.socialFeedAccountUrl,
                    socialFeedFollowersLabel:
                      !c.socialFeedFollowersLabel || c.socialFeedFollowersLabel === curLabel
                        ? nxtLabel
                        : c.socialFeedFollowersLabel,
                  });
                }}
                className="w-full px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
              >
                {SOCIAL_PLATFORM_LIST.map((plat) => (
                  <option key={plat.id} value={plat.id}>
                    {plat.label}
                  </option>
                ))}
              </select>
            </div>
            <MediaSourceInput
              label="Foto Profil Akun"
              value={c.socialFeedAvatar ?? ''}
              placeholder="URL Foto Profil (opsional)"
              onChangeUrl={(url) => updateContent({ socialFeedAvatar: url })}
              onUploadFile={(f) =>
                handleCompressAndSet(f, { maxDimension: 480, quality: 0.84 }, (blk, url) => ({
                  ...blk,
                  content: { ...blk.content, socialFeedAvatar: url },
                }))
              }
              onClear={
                c.socialFeedAvatar ? () => updateContent({ socialFeedAvatar: '' }) : undefined
              }
            />
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                  Nama Akun
                </label>
                <input
                  type="text"
                  value={c.socialFeedAccountName ?? ''}
                  placeholder="Nama Usaha"
                  onChange={(e) => updateContent({ socialFeedAccountName: e.target.value })}
                  className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                  Username / Handle
                </label>
                <input
                  type="text"
                  value={c.socialFeedHandle ?? ''}
                  placeholder="@namausaha"
                  onChange={(e) => updateContent({ socialFeedHandle: e.target.value })}
                  className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                />
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                Bio Singkat Akun (Opsional)
              </label>
              <textarea
                rows={2}
                value={c.socialFeedBio ?? ''}
                placeholder="Kosongkan jika tidak ingin menampilkan bio..."
                onChange={(e) => updateContent({ socialFeedBio: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
              />
            </div>
          </div>
        );
      }

      case 'maps_place': {
        const subId = selectedSubLayer?.id;
        const showMapsPhoto = !subId || subId === 'maps_photo';
        const showMapsInfo = !subId || subId === 'maps_info';
        return (
          <div className="space-y-2.5">
            {showMapsPhoto && (
              <>
                <MediaSourceInput
                  label="Foto Lokasi Maps"
                  value={c.mapsPhotoUrl ?? ''}
                  previewFallback={MAPS_LOCATION_SVG}
                  onChangeUrl={(url) =>
                    updateContent({ mapsPhotoUrl: url || MAPS_LOCATION_SVG })
                  }
                  onUploadFile={(f) =>
                    handleCompressAndSet(f, { maxDimension: 1080, quality: 0.82 }, (blk, url) => ({
                      ...blk,
                      content: { ...blk.content, mapsPhotoUrl: url },
                    }))
                  }
                />
                <div>
                  <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                    Badge Foto (opsional)
                  </label>
                  <input
                    type="text"
                    value={c.mapsPhotoBadgeLabel ?? 'Lihat foto'}
                    placeholder="Lihat foto"
                    onChange={(e) => updateContent({ mapsPhotoBadgeLabel: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                  />
                </div>
              </>
            )}
            {showMapsInfo && (
              <>
                <div>
                  <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                    {label('konten.main.label.namaTempatMaps', 'Nama Tempat / Lokasi')}
                  </label>
                  <input
                    type="text"
                    value={c.mapsTitle ?? ''}
                    placeholder="Lokasi Usaha"
                    onChange={(e) => updateContent({ mapsTitle: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                      Rating (0–5)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={5}
                      step={0.1}
                      value={c.mapsRating ?? 4.9}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value);
                        updateContent({
                          mapsRating: Number.isFinite(val) ? Math.max(0, Math.min(5, val)) : 0,
                        });
                      }}
                      className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                      Jumlah Ulasan
                    </label>
                    <input
                      type="text"
                      value={c.mapsReviewCount ?? ''}
                      placeholder="1.643"
                      onChange={(e) => updateContent({ mapsReviewCount: e.target.value })}
                      className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none tabular-nums"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                    Kategori / Layanan Utama
                  </label>
                  <input
                    type="text"
                    value={c.mapsService ?? ''}
                    onChange={(e) => updateContent({ mapsService: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none"
                  />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#17243D]">
                    Ikon Aksesibilitas (Kursi Roda)
                  </span>
                  <ToggleSwitch
                    checked={c.mapsAccessible ?? true}
                    onChange={(next) => updateContent({ mapsAccessible: next })}
                    label="Ikon Aksesibilitas"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                    Layanan Tambahan (pisah koma)
                  </label>
                  <input
                    type="text"
                    value={c.mapsServicesList ?? ''}
                    placeholder="Parkir Luas, WiFi Gratis"
                    onChange={(e) => updateContent({ mapsServicesList: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                    Alamat / Jam Operasional
                  </label>
                  <input
                    type="text"
                    value={c.mapsAddress ?? ''}
                    placeholder="Jl. Merdeka No. 10 · 08.00–17.00"
                    onChange={(e) => updateContent({ mapsAddress: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none"
                  />
                </div>
              </>
            )}
          </div>
        );
      }

      case 'button': {
        const subId = selectedSubLayer?.id;
        const iconDeleted = isSubLayerDeleted(selectedBlock, 'button_icon');
        const textDeleted = isSubLayerDeleted(selectedBlock, 'button_text');
        const iconHidden = isSubLayerHidden(selectedBlock, 'button_icon');
        const textHidden = isSubLayerHidden(selectedBlock, 'button_text');

        // Sub-Layer 1: Ikon Tombol
        if (subId === 'button_icon') {
          return (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-[#F8FBFE] border border-[#DCE5EF]">
                <span className="text-[11px] font-semibold text-[#17243D]">
                  Ikon Tombol
                </span>
                <ToggleSwitch
                  checked={!iconHidden}
                  onChange={(show) => updateContent({ buttonHideIcon: !show })}
                  label="Ikon Tombol"
                />
              </div>
              <IconPicker
                selectedIcon={c.buttonIcon ?? 'none'}
                iconUrl={c.buttonIconUrl ?? ''}
                allowNone
                accentVariant="emerald"
                onSelectIcon={(icon) =>
                  updateContent({ buttonIcon: icon, buttonHideIcon: icon === 'none' })
                }
                onChangeIconUrl={(url) =>
                  updateContent({ buttonIconUrl: url, buttonHideIcon: false })
                }
              />
              <div>
                <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                  Tooltip Ikon
                </label>
                <input
                  type="text"
                  value={c.buttonIconTooltip ?? ''}
                  placeholder="Contoh: Buka tautan resmi"
                  onChange={(e) => updateContent({ buttonIconTooltip: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white focus:border-[#00C98A] outline-none"
                />
              </div>
            </div>
          );
        }

        // Sub-Layer 2: Teks Tombol
        if (subId === 'button_text') {
          return (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-[#F8FBFE] border border-[#DCE5EF]">
                <span className="text-[11px] font-semibold text-[#17243D]">
                  Teks Tombol
                </span>
                <ToggleSwitch
                  checked={!textHidden}
                  onChange={(show) => updateContent({ buttonHideText: !show })}
                  label="Teks Tombol"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#17243D] mb-1">
                  {label('konten.field.teksTombol', 'Teks Tombol')}
                </label>
                <input
                  type="text"
                  value={c.label ?? ''}
                  placeholder="Contoh: Pesan Sekarang"
                  onChange={(e) => updateContent({ label: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white focus:border-[#00C98A] outline-none"
                />
              </div>
            </div>
          );
        }

        // Parent Layer: Tampilan Tombol (Teks + Ikon) & Perilaku Klik Universal
        const showText = !textHidden && !textDeleted;
        const showIcon = !iconHidden && !iconDeleted && (c.buttonIcon && c.buttonIcon !== 'none' || Boolean(c.buttonIconUrl));
        const btnClickAction = resolveBlockAction(selectedBlock);
        const isCartConnected =
          btnClickAction.type === 'order_type' || btnClickAction.type === 'cart';
        const linkedBtnOrder = isCartConnected
          ? resolveItemOrderButton(cartCheckout, selectedBlock.id, btnClickAction.orderButtonId)
          : null;
        const mappedBtnOrderId =
          cartCheckout?.itemOrderButtonMap?.[selectedBlock.id] || c.actionOrderButtonId || '';
        const syncCartStyle = c.buttonSyncCartStyle !== false;
        const activeOrderTypes = resolveOrderCanvasButtons(cartCheckout).filter((b) => b.enabled);
        return (
          <div className="space-y-3">
            {/* Koneksi Pengaturan Keranjang */}
            <div
              className={`p-2.5 rounded-xl border space-y-2 ${
                isCartConnected
                  ? 'bg-[#ECFDF5] border-[#A7F3D0]'
                  : 'bg-[#F8FAFC] border-[#DCE5EF]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <ShoppingBag
                    className={`w-3.5 h-3.5 shrink-0 ${
                      isCartConnected ? 'text-[#059669]' : 'text-[#64748B]'
                    }`}
                  />
                  <span className="text-xs font-bold text-[#17243D] truncate">
                    Hubungkan ke Keranjang
                  </span>
                </div>
                <ToggleSwitch
                  checked={isCartConnected}
                  onChange={(val) => {
                    if (val) {
                      updateContent({
                        actionType: 'order_type',
                        buttonSyncCartStyle: true,
                      });
                    } else {
                      updateContent({ actionType: 'url' });
                    }
                  }}
                  label="Hubungkan ke Pengaturan Keranjang"
                />
              </div>
              {isCartConnected ? (
                <div className="space-y-2 pt-1.5 border-t border-[#A7F3D0]/80">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="text-[#065F46] font-semibold truncate">
                      {linkedBtnOrder?.label || 'Order Sekarang'} →{' '}
                      {linkedBtnOrder?.destination === 'direct_wa'
                        ? 'Langsung WA'
                        : 'Pop-Up Pesanan'}
                    </span>
                    {onOpenWaCheckoutCenter && (
                      <button
                        type="button"
                        onClick={() => onOpenWaCheckoutCenter('terhubung')}
                        className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-[#6EE7B7] text-[10px] font-bold text-[#047857] hover:bg-[#D1FAE5] transition-colors cursor-pointer"
                      >
                        <Settings2 className="w-3 h-3" />
                        Pengaturan Keranjang
                      </button>
                    )}
                  </div>
                  <select
                    value={mappedBtnOrderId}
                    onChange={(e) => {
                      const nextId = e.target.value || undefined;
                      updateContent({
                        actionType: 'order_type',
                        actionOrderButtonId: nextId,
                      });
                      if (
                        onUpdateCartCheckout &&
                        cartCheckout?.itemOrderButtonMap?.[selectedBlock.id]
                      ) {
                        onUpdateCartCheckout((prev) => {
                          const nextMap = { ...(prev.itemOrderButtonMap ?? {}) };
                          if (nextId) nextMap[selectedBlock.id] = nextId;
                          else delete nextMap[selectedBlock.id];
                          return { ...prev, itemOrderButtonMap: nextMap };
                        });
                      }
                    }}
                    className="w-full px-2 py-1.5 text-xs font-semibold rounded-lg border border-[#A7F3D0] bg-white text-[#17243D]"
                  >
                    <option value="">Ikuti Tipe Utama Pusat</option>
                    {activeOrderTypes.map((btn) => (
                      <option key={btn.id} value={btn.id}>
                        {btn.label} →{' '}
                        {btn.destination === 'loop_pesanan' ? 'Pop-Up Pesanan' : 'Langsung WA'}
                      </option>
                    ))}
                  </select>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-medium text-[#065F46]">
                      Ikuti Gaya, Ikon &amp; Ukuran Pusat
                    </span>
                    <ToggleSwitch
                      checked={syncCartStyle}
                      onChange={(val) => updateContent({ buttonSyncCartStyle: val })}
                      label="Ikuti Gaya & Ukuran Pusat"
                    />
                  </div>
                </div>
              ) : (
                <p data-guide-desc="true" className="text-[11px] text-[#51637D] leading-snug">
                  Aktifkan agar tombol ini otomatis mengikuti tipe pesanan, warna, ikon, dan ukuran dari Pengaturan Keranjang.
                </p>
              )}
            </div>

            {/* Teks Tombol */}
            <div className="p-2.5 rounded-xl bg-white border border-[#DCE5EF] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#17243D]">
                  {label('konten.field.teksTombol', 'Teks Tombol')}
                </span>
                <ToggleSwitch
                  checked={showText}
                  onChange={(val) => {
                    if (val && textDeleted) {
                      onUpdateBlock(selectedBlock.id, (blk) => ({
                        ...restoreSubLayer(blk, 'button_text'),
                        content: { ...restoreSubLayer(blk, 'button_text').content, buttonHideText: false },
                      }));
                    } else {
                      updateContent({ buttonHideText: !val });
                    }
                  }}
                  label="Tampilkan Teks Tombol"
                />
              </div>
              {showText && (
                <input
                  type="text"
                  value={c.label ?? ''}
                  placeholder={
                    isCartConnected && syncCartStyle
                      ? `Kosongkan = ikuti "${linkedBtnOrder?.label || 'Order Sekarang'}"`
                      : 'Contoh: Lihat Semua'
                  }
                  onChange={(e) => updateContent({ label: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white focus:border-[#00C98A] outline-none"
                />
              )}
            </div>

            {/* Opsi 1, 2, 3, 4 Tombol dengan Fungsi Berbeda (Alat Tombol) */}
            <MultiButtonConfigPanel
              compact
              title="Jumlah & Fungsi Tombol (1–4)"
              extraButtons={c.cardActionButtons?.extraButtons}
              buttonsLayout={c.cardActionButtons?.buttonsLayout}
              orderButtons={resolveOrderCanvasButtons(cartCheckout)}
              primaryOrderButtonId={c.actionOrderButtonId || c.cardActionButtons?.orderButtonId}
              onChange={(multiPatch) =>
                updateContent({
                  cardActionButtons: {
                    ...(c.cardActionButtons ?? {}),
                    extraButtons: multiPatch.extraButtons,
                    buttonsLayout: multiPatch.buttonsLayout,
                  },
                })
              }
            />

            {/* Ikon Tombol */}
            <div className="p-2.5 rounded-xl bg-white border border-[#DCE5EF] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#17243D]">Ikon Tombol</span>
                <ToggleSwitch
                  checked={showIcon}
                  onChange={(val) => {
                    if (val) {
                      onUpdateBlock(selectedBlock.id, (blk) => {
                        const restored = iconDeleted ? restoreSubLayer(blk, 'button_icon') : blk;
                        return {
                          ...restored,
                          content: {
                            ...restored.content,
                            buttonHideIcon: false,
                            buttonIcon:
                              !restored.content.buttonIcon || restored.content.buttonIcon === 'none'
                                ? 'external-link'
                                : restored.content.buttonIcon,
                          },
                        };
                      });
                    } else {
                      updateContent({ buttonHideIcon: true });
                    }
                  }}
                  label="Tampilkan Ikon Tombol"
                />
              </div>
              {showIcon && (
                <IconPicker
                  selectedIcon={c.buttonIcon ?? 'external-link'}
                  iconUrl={c.buttonIconUrl ?? ''}
                  allowNone
                  accentVariant="emerald"
                  onSelectIcon={(icon) =>
                    updateContent({ buttonIcon: icon, buttonHideIcon: icon === 'none' })
                  }
                  onChangeIconUrl={(url) =>
                    updateContent({ buttonIconUrl: url, buttonHideIcon: false })
                  }
                />
              )}
            </div>

            {/* Perilaku Klik Universal (Default Sistem IDEA) */}
            <UniversalClickActionEditor
              block={selectedBlock}
              allBlocks={allBlocks}
              pages={pages}
              activeSubPageId={activeSubPageId}
              cartCheckout={cartCheckout}
              defaultActiveAction="order_type"
              onUpdateContent={updateContent}
              onUpdateCartCheckout={onUpdateCartCheckout}
              onSelectBlock={onSelectBlock}
              onSelectSubPage={onSelectSubPage}
              onAddSubPage={onAddSubPage}
              onAddChildToActionSheet={onAddChildToActionSheet}
              onAddChildToContainer={onAddChildToContainer}
              onOpenWaCheckoutCenter={onOpenWaCheckoutCenter}
            />
          </div>
        );
      }

      case 'form':
        return (
          <DynamicFormBuilderEditor
            selectedBlock={selectedBlock}
            whatsappCenter={whatsappCenter}
            onUpdateBlock={onUpdateBlock}
          />
        );

      case 'youtube':
      case 'facebook_video':
      case 'tiktok_video':
      case 'instagram_video': {
        const isYt = selectedBlock.type === 'youtube';
        const isFb = selectedBlock.type === 'facebook_video';
        const isIg = selectedBlock.type === 'instagram_video';
        const currentUrl = isYt ? c.youtubeUrl ?? '' : c.videoUrl ?? '';
        const currentAuto = c.videoAutoplay ?? c.youtubeAutoplay ?? true;
        const currentMuted = Boolean(c.videoMuted);
        const currentVol = c.videoVolume ?? c.youtubeVolume ?? 75;
        return (
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-[#17243D] mb-1">
                {isYt
                  ? 'URL Video YouTube'
                  : isFb
                  ? 'URL Video Facebook'
                  : isIg
                  ? 'URL Video / Reels Instagram'
                  : 'URL Video TikTok'}
              </label>
              <input
                type="url"
                value={currentUrl}
                placeholder="https://..."
                onChange={(e) =>
                  updateContent(
                    isYt ? { youtubeUrl: e.target.value } : { videoUrl: e.target.value }
                  )
                }
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white focus:border-[#00C98A] outline-none"
              />
            </div>
            {!isYt && (
              <div>
                <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                  {label('konten.main.label.urlSampulVideo', 'URL Gambar Sampul (Opsional)')}
                </label>
                <input
                  type="url"
                  value={c.videoPoster ?? ''}
                  placeholder="https://..."
                  onChange={(e) => updateContent({ videoPoster: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white focus:border-[#00C98A] outline-none"
                />
              </div>
            )}
            <div className="p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-2.5">
              <div className="text-[11px] font-bold text-[#17243D]">Perilaku Pemutaran Video</div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-medium text-[#17243D]">Putar Otomatis (Autoplay)</span>
                <ToggleSwitch
                  checked={currentAuto}
                  onChange={(checked) =>
                    updateContent(
                      isYt
                        ? { youtubeAutoplay: checked, videoAutoplay: checked }
                        : { videoAutoplay: checked }
                    )
                  }
                  label="Putar Otomatis Video"
                />
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-medium text-[#17243D]">Bisukan Audio (Mute)</span>
                <ToggleSwitch
                  checked={currentMuted}
                  onChange={(checked) => updateContent({ videoMuted: checked })}
                  label="Bisukan Audio"
                />
              </div>
              {!currentMuted && (
                <SliderRow
                  label="Volume Audio"
                  value={`${currentVol}%`}
                  min={0}
                  max={100}
                  current={currentVol}
                  onChange={(val) =>
                    updateContent(
                      isYt ? { youtubeVolume: val, videoVolume: val } : { videoVolume: val }
                    )
                  }
                />
              )}
            </div>
          </div>
        );
      }

      case 'menu_icon': {
        const subId = selectedSubLayer?.id;
        const showIconVisual = !subId || subId === 'menu_icon_visual';
        const showIconLabel = !subId || subId === 'menu_icon_label';
        return (
          <div className="space-y-3">
            {showIconVisual && (
              <MediaSourceInput
                label="Gambar / Ikon Menu (Upload atau Link URL)"
                value={c.menuIconImage ?? ''}
                placeholder="https://.../icon.png"
                onChangeUrl={(url) => updateContent({ menuIconImage: url })}
                onUploadFile={(file) =>
                  handleCompressAndSet(
                    file,
                    { maxDimension: 640, quality: 0.85 },
                    (blk, url) => ({
                      ...blk,
                      content: { ...blk.content, menuIconImage: url },
                    })
                  )
                }
                onClear={() => updateContent({ menuIconImage: '' })}
              />
            )}

            {showIconLabel && (
              <>
                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <span className="text-[11px] font-semibold text-[#17243D]">
                    Tampilkan Label Teks
                  </span>
                  <ToggleSwitch
                    label="Tampilkan Label Teks"
                    checked={c.menuIconShowLabel !== false}
                    onChange={(checked) => updateContent({ menuIconShowLabel: checked })}
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                    {label('konten.main.label.labelMenuIcon', 'Label Menu Icon')}
                  </label>
                  <input
                    type="text"
                    value={c.menuIconLabel ?? 'Menu Icon'}
                    onChange={(e) => updateContent({ menuIconLabel: e.target.value })}
                    placeholder="Contoh: Promo, Lokasi, Menu"
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white focus:border-[#00C98A] outline-none"
                  />
                </div>
              </>
            )}
          </div>
        );
      }

      case 'cart_button': {
        const subId = selectedSubLayer?.id;
        const showCartProduct = !subId || subId === 'cart_product';
        const showCartAction = !subId || subId === 'cart_action';
        const showProductCard = c.cartShowProductInfo !== false;
        const resolvedCartBtn = resolveStandaloneToolButtonStyle({
          blockId: selectedBlock.id,
          blockOrderButtonId: c.actionOrderButtonId,
          cartCheckout,
          theme,
          fallbackLabel: c.cartButtonLabel,
          fallbackBg: c.cartAccentColor,
          preferBlockBgOverCenter: Boolean(c.cartAccentColor?.trim()),
        });
        const linkedCartOrder = resolvedCartBtn.linkedOrderBtn;
        const mappedCartOrderId =
          cartCheckout?.itemOrderButtonMap?.[selectedBlock.id] || c.actionOrderButtonId || '';
        const hasCustomCartColor = Boolean(c.cartAccentColor?.trim());
        return (
          <div className="space-y-3">
            {/* Status Terhubung ke Pengaturan Keranjang */}
            <div className="p-2.5 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <ShoppingBag className="w-3.5 h-3.5 text-[#059669] shrink-0" />
                  <span className="text-[11px] font-bold text-[#065F46] truncate">
                    Terhubung ke Pengaturan Keranjang
                  </span>
                </div>
                {onOpenWaCheckoutCenter && (
                  <button
                    type="button"
                    onClick={() => onOpenWaCheckoutCenter('terhubung')}
                    className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-[#6EE7B7] text-[10px] font-bold text-[#047857] hover:bg-[#D1FAE5] transition-colors cursor-pointer"
                  >
                    <Settings2 className="w-3 h-3" />
                    Atur Pusat
                  </button>
                )}
              </div>
              <div className="text-[11px] text-[#065F46]/90 leading-snug">
                Aktif: <span className="font-bold">{linkedCartOrder?.label || 'Order Sekarang'}</span>{' '}
                → {linkedCartOrder?.destination === 'direct_wa' ? 'Langsung WA' : 'Pop-Up Pesanan'}
              </div>
            </div>

            {/* Mode Tampilan: Tombol Saja vs Kartu Produk + Tombol */}
            <div>
              <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                Mode Tampilan
              </label>
              <SegmentedControl
                value={showProductCard ? 'card' : 'button_only'}
                options={[
                  { id: 'button_only', label: 'Tombol Saja' },
                  { id: 'card', label: 'Kartu + Tombol' },
                ]}
                onChange={(mode) => updateContent({ cartShowProductInfo: mode === 'card' })}
              />
            </div>

            {showCartAction && (
              <div className="p-2.5 rounded-xl bg-white border border-[#DCE5EF] space-y-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                    Tipe &amp; Aksi Pesanan
                  </label>
                  <select
                    value={mappedCartOrderId}
                    onChange={(e) => {
                      const nextId = e.target.value || undefined;
                      updateContent({ actionOrderButtonId: nextId });
                      if (
                        onUpdateCartCheckout &&
                        cartCheckout?.itemOrderButtonMap?.[selectedBlock.id]
                      ) {
                        onUpdateCartCheckout((prev) => {
                          const nextMap = { ...(prev.itemOrderButtonMap ?? {}) };
                          if (nextId) nextMap[selectedBlock.id] = nextId;
                          else delete nextMap[selectedBlock.id];
                          return { ...prev, itemOrderButtonMap: nextMap };
                        });
                      }
                    }}
                    className="w-full px-2 py-1.5 text-xs font-semibold rounded-lg border border-[#DCE5EF] bg-white text-[#17243D]"
                  >
                    <option value="">Ikuti Tipe Utama Pusat</option>
                    {resolveOrderCanvasButtons(cartCheckout)
                      .filter((b) => b.enabled)
                      .map((btn) => (
                        <option key={btn.id} value={btn.id}>
                          {btn.label} →{' '}
                          {btn.destination === 'loop_pesanan' ? 'Pop-Up Pesanan' : 'Langsung WA'}
                        </option>
                      ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                    Label Tombol (Opsional)
                  </label>
                  <input
                    type="text"
                    value={c.cartButtonLabel ?? ''}
                    placeholder={`Otomatis: ${linkedCartOrder?.label || 'Order Sekarang'}`}
                    onChange={(e) => updateContent({ cartButtonLabel: e.target.value })}
                    className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white"
                  />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-[#17243D]">
                      {hasCustomCartColor ? 'Warna Tombol (Kustom)' : 'Warna Tombol (Ikuti Pusat)'}
                    </span>
                    {hasCustomCartColor && (
                      <button
                        type="button"
                        onClick={() => updateContent({ cartAccentColor: undefined })}
                        className="inline-flex items-center gap-1 text-[10px] font-bold text-[#059669] hover:text-[#047857] cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        Reset Gaya Pusat
                      </button>
                    )}
                  </div>
                  <ColorLibraryPicker
                    label=""
                    compact
                    value={resolvedCartBtn.bgColor}
                    fallback={theme.accentColor || '#059669'}
                    recommendedColors={[theme.accentColor, '#059669', '#EA580C', '#2563EB']}
                    onChange={(hex) => updateContent({ cartAccentColor: hex })}
                  />
                </div>
              </div>
            )}

            {showCartProduct && (
              <div className="p-2.5 rounded-xl bg-white border border-[#DCE5EF] space-y-2">
                <span className="block text-[11px] font-bold text-[#17243D]">
                  {showProductCard ? 'Info Produk di Kartu' : 'Produk Cepat (Opsional)'}
                </span>
                {!showProductCard && (
                  <p data-guide-desc="true" className="text-[11px] text-[#51637D] leading-snug">
                    Kosongkan nama produk untuk langsung membuka keranjang saat diklik, atau isi agar langsung menambahkan item pesanan.
                  </p>
                )}
                {showProductCard && (
                  <MediaSourceInput
                    label="Foto Produk (Opsional)"
                    value={c.cartProductImage ?? ''}
                    placeholder="https://..."
                    onChangeUrl={(url) => updateContent({ cartProductImage: url })}
                    onUploadFile={(f) =>
                      handleCompressAndSet(f, { maxDimension: 640, quality: 0.84 }, (blk, url) => ({
                        ...blk,
                        content: { ...blk.content, cartProductImage: url },
                      }))
                    }
                    onClear={c.cartProductImage ? () => updateContent({ cartProductImage: '' }) : undefined}
                  />
                )}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                      Nama Produk
                    </label>
                    <input
                      type="text"
                      value={c.cartProductName ?? ''}
                      placeholder={showProductCard ? 'Produk Pilihan' : 'Kosong = Buka Keranjang'}
                      onChange={(e) => updateContent({ cartProductName: e.target.value })}
                      className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                      Harga
                    </label>
                    <input
                      type="text"
                      value={c.cartProductPrice ?? ''}
                      placeholder="Rp 50.000"
                      onChange={(e) => updateContent({ cartProductPrice: e.target.value })}
                      className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white tabular-nums"
                    />
                  </div>
                </div>
                {showProductCard && (
                  <div>
                    <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                      Keterangan Produk
                    </label>
                    <textarea
                      rows={2}
                      value={c.cartProductDesc ?? ''}
                      placeholder="Deskripsi singkat produk..."
                      onChange={(e) => updateContent({ cartProductDesc: e.target.value })}
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white resize-y"
                    />
                  </div>
                )}
              </div>
            )}

            {/* Opsi 1, 2, 3, 4 Tombol dengan Fungsi Berbeda (Alat Keranjang) */}
            <MultiButtonConfigPanel
              compact
              title="Jumlah & Fungsi Tombol (1–4)"
              extraButtons={c.cardActionButtons?.extraButtons}
              buttonsLayout={c.cardActionButtons?.buttonsLayout}
              orderButtons={resolveOrderCanvasButtons(cartCheckout)}
              primaryOrderButtonId={c.actionOrderButtonId || c.cardActionButtons?.orderButtonId}
              onChange={(multiPatch) =>
                updateContent({
                  cardActionButtons: {
                    ...(c.cardActionButtons ?? {}),
                    extraButtons: multiPatch.extraButtons,
                    buttonsLayout: multiPatch.buttonsLayout,
                  },
                })
              }
            />
          </div>
        );
      }

      case 'consult_button': {
        const questions: ConsultQuestionItem[] = c.consultQuestions ?? DEFAULT_CONSULT_QUESTIONS;
        const formFields: ConsultFormField[] = c.consultFormFields ?? DEFAULT_CONSULT_FORM_FIELDS;
        const resolvedConsultBtn = resolveStandaloneToolButtonStyle({
          blockId: selectedBlock.id,
          blockOrderButtonId: c.actionOrderButtonId,
          cartCheckout,
          theme,
          fallbackLabel: c.consultButtonLabel?.trim() || 'Tanya Admin',
          fallbackBg: c.consultAccentColor,
          fallbackIcon: 'message-circle',
          preferBlockBgOverCenter: Boolean(c.consultAccentColor?.trim()),
        });
        const accent = resolvedConsultBtn.bgColor;
        const floatingBg = c.consultFloatingBg || accent;
        const mappedConsultOrderId =
          cartCheckout?.itemOrderButtonMap?.[selectedBlock.id] || c.actionOrderButtonId || '';
        const hasCustomConsultColor = Boolean(c.consultAccentColor?.trim());
        return (
          <div className="space-y-3">
            {/* Info & Tombol Utama */}
            <div className="space-y-2">
              <MediaSourceInput
                label="Foto / Avatar Admin (Opsional)"
                value={c.consultImage ?? ''}
                placeholder="https://..."
                onChangeUrl={(url) => updateContent({ consultImage: url })}
                onUploadFile={(f) =>
                  handleCompressAndSet(f, { maxDimension: 360, quality: 0.84 }, (blk, url) => ({
                    ...blk,
                    content: { ...blk.content, consultImage: url },
                  }))
                }
                onClear={c.consultImage ? () => updateContent({ consultImage: '' }) : undefined}
              />
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                    Judul
                  </label>
                  <input
                    type="text"
                    value={c.consultTitle ?? 'Konsultasi & Tanya Admin'}
                    onChange={(e) => updateContent({ consultTitle: e.target.value })}
                    className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                    Label Tombol
                  </label>
                  <input
                    type="text"
                    value={c.consultButtonLabel ?? ''}
                    onChange={(e) => updateContent({ consultButtonLabel: e.target.value })}
                    placeholder={`Otomatis: ${resolvedConsultBtn.linkedOrderBtn?.label || 'Tanya Admin'}`}
                    className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white"
                  />
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-[11px] font-bold text-[#065F46]">
                    Hubungkan ke Tipe &amp; Aksi Pesanan
                  </label>
                  {onOpenWaCheckoutCenter && (
                    <button
                      type="button"
                      onClick={() => onOpenWaCheckoutCenter('terhubung')}
                      className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-[#6EE7B7] text-[10px] font-bold text-[#047857] hover:bg-[#D1FAE5] transition-colors cursor-pointer"
                    >
                      <Settings2 className="w-3 h-3" />
                      Pengaturan Keranjang
                    </button>
                  )}
                </div>
                <select
                  value={mappedConsultOrderId}
                  onChange={(e) => {
                    const nextId = e.target.value || undefined;
                    updateContent({ actionOrderButtonId: nextId });
                    if (
                      onUpdateCartCheckout &&
                      cartCheckout?.itemOrderButtonMap?.[selectedBlock.id]
                    ) {
                      onUpdateCartCheckout((prev) => {
                        const nextMap = { ...(prev.itemOrderButtonMap ?? {}) };
                        if (nextId) nextMap[selectedBlock.id] = nextId;
                        else delete nextMap[selectedBlock.id];
                        return { ...prev, itemOrderButtonMap: nextMap };
                      });
                    }
                  }}
                  className="w-full px-2 py-1.5 text-xs font-semibold rounded-lg border border-[#A7F3D0] bg-white text-[#17243D]"
                >
                  <option value="">Ikuti WA Utama / Pusat Atur Pesanan</option>
                  {resolveOrderCanvasButtons(cartCheckout)
                    .filter((b) => b.enabled)
                    .map((btn) => (
                      <option key={btn.id} value={btn.id}>
                        {btn.label} →{' '}
                        {btn.destination === 'loop_pesanan' ? 'Pop-Up Pesanan' : 'Langsung WA'}
                      </option>
                    ))}
                </select>
              </div>
              <MultiButtonConfigPanel
                compact
                title="Jumlah & Fungsi Tombol (1–4)"
                extraButtons={c.cardActionButtons?.extraButtons}
                buttonsLayout={c.cardActionButtons?.buttonsLayout}
                orderButtons={resolveOrderCanvasButtons(cartCheckout)}
                primaryOrderButtonId={c.actionOrderButtonId || c.cardActionButtons?.orderButtonId}
                onChange={(multiPatch) =>
                  updateContent({
                    cardActionButtons: {
                      ...(c.cardActionButtons ?? {}),
                      extraButtons: multiPatch.extraButtons,
                      buttonsLayout: multiPatch.buttonsLayout,
                    },
                  })
                }
              />
              <div>
                <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                  Keterangan Singkat
                </label>
                <input
                  type="text"
                  value={c.consultSubtitle ?? ''}
                  onChange={(e) => updateContent({ consultSubtitle: e.target.value })}
                  placeholder="Pilih pertanyaan atau isi formulir..."
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#17243D]">Tampilkan Info Admin</span>
                <ToggleSwitch
                  checked={c.consultShowInfo !== false}
                  onChange={(val) => updateContent({ consultShowInfo: val })}
                  label="Tampilkan Info Admin"
                />
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-[#17243D]">
                    {hasCustomConsultColor ? 'Warna Tombol (Kustom)' : 'Warna Tombol (Ikuti Pusat)'}
                  </span>
                  {hasCustomConsultColor && (
                    <button
                      type="button"
                      onClick={() => updateContent({ consultAccentColor: undefined })}
                      className="inline-flex items-center gap-1 text-[10px] font-bold text-[#059669] hover:text-[#047857] cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Reset Gaya Pusat
                    </button>
                  )}
                </div>
                <ColorLibraryPicker
                  label=""
                  compact
                  value={accent}
                  fallback="#059669"
                  recommendedColors={[theme.accentColor, '#059669', '#2563EB', '#EA580C']}
                  onChange={(hex) => updateContent({ consultAccentColor: hex })}
                />
              </div>
            </div>

            {/* Tombol Melayang (Floating Bar seperti Keranjang Melayang) */}
            <div className="p-2.5 rounded-xl bg-[#F0F5FA] border border-[#DCE5EF] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-[#17243D]">Tombol Melayang</span>
                <ToggleSwitch
                  checked={c.consultFloatingEnabled !== false}
                  onChange={(val) => updateContent({ consultFloatingEnabled: val })}
                  label="Aktifkan Tombol Melayang"
                />
              </div>
              {c.consultFloatingEnabled !== false && (
                <div className="space-y-2 pt-1.5 border-t border-[#DCE5EF]">
                  <p data-guide-desc="true" className="text-[11px] text-[#51637D] leading-snug">
                    Tampil sebagai pil melayang gaya keranjang. Pengaturan global juga tersedia di Pusat Atur Pesanan.
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                        Judul Bar
                      </label>
                      <input
                        type="text"
                        value={c.consultFloatingLabel ?? 'Tanya Admin'}
                        onChange={(e) => updateContent({ consultFloatingLabel: e.target.value })}
                        placeholder="Tanya Admin / Konsultasi"
                        className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                        Subjudul Kecil
                      </label>
                      <input
                        type="text"
                        value={c.consultFloatingSubtitle ?? ''}
                        onChange={(e) => updateContent({ consultFloatingSubtitle: e.target.value })}
                        placeholder="4 topik siap tanya"
                        className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                        Teks Tombol Kanan
                      </label>
                      <input
                        type="text"
                        value={c.consultFloatingActionLabel ?? 'Lihat Konsultasi'}
                        onChange={(e) =>
                          updateContent({ consultFloatingActionLabel: e.target.value })
                        }
                        placeholder="Lihat Konsultasi"
                        className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                        Posisi
                      </label>
                      <select
                        value={c.consultFloatingPosition ?? 'bottom-floating'}
                        onChange={(e) =>
                          updateContent({
                            consultFloatingPosition: e.target.value as FloatingCartPosition,
                          })
                        }
                        className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white"
                      >
                        <option value="bottom-floating">Bawah Tengah</option>
                        <option value="bottom-docked">Bawah Penuh</option>
                        <option value="bottom-right">Bawah Kanan</option>
                        <option value="bottom-left">Bawah Kiri</option>
                        <option value="top-floating">Atas Tengah</option>
                        <option value="top-right">Atas Kanan</option>
                        <option value="top-left">Atas Kiri</option>
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <ColorLibraryPicker
                      label="Warna Latar"
                      compact
                      value={floatingBg}
                      fallback="#059669"
                      recommendedColors={[accent, theme.accentColor, '#17243D', '#059669']}
                      onChange={(hex) => updateContent({ consultFloatingBg: hex })}
                    />
                    <ColorLibraryPicker
                      label="Warna Teks"
                      compact
                      value={c.consultFloatingTextColor || '#FFFFFF'}
                      fallback="#FFFFFF"
                      recommendedColors={['#FFFFFF', '#0F172A', '#FEF08A']}
                      onChange={(hex) => updateContent({ consultFloatingTextColor: hex })}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Tampilan Halaman Penuh Konsultasi (Tanpa Pop-up) */}
            <div className="p-2.5 rounded-xl bg-[#F0F5FA] border border-[#DCE5EF] space-y-2">
              <div className="text-[11px] font-bold text-[#17243D]">Halaman Konsultasi (Tanpa Pop-up)</div>
              <p data-guide-desc="true" className="text-[11px] text-[#51637D] leading-snug">
                Saat diklik, pengunjung masuk ke halaman konsultasi penuh dengan tombol Kembali.
              </p>
              <input
                type="text"
                value={c.consultModalTitle ?? 'Konsultasi & Tanya Admin'}
                onChange={(e) => updateContent({ consultModalTitle: e.target.value })}
                placeholder="Judul halaman konsultasi"
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white"
              />
              <input
                type="text"
                value={c.consultModalSubtitle ?? ''}
                onChange={(e) => updateContent({ consultModalSubtitle: e.target.value })}
                placeholder="Keterangan singkat di bagian atas modal"
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white"
              />
            </div>

            {/* Daftar Pertanyaan */}
            <div className="p-2.5 rounded-xl bg-[#F0F5FA] border border-[#DCE5EF] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-[#17243D]">
                  Daftar Pertanyaan ({questions.length})
                </span>
                <button
                  type="button"
                  onClick={() =>
                    updateContent({
                      consultQuestions: [
                        ...questions,
                        { id: createId('cq'), text: 'Pertanyaan baru...' },
                      ],
                    })
                  }
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-[#DCE5EF] hover:border-[#00C98A] text-[11px] font-semibold text-[#17243D] cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                  <span>Tambah</span>
                </button>
              </div>
              <div className="space-y-1.5">
                {questions.map((q, idx) => (
                  <div key={q.id} className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={q.text}
                      onChange={(e) => {
                        const next = questions.map((item, i) =>
                          i === idx ? { ...item, text: e.target.value } : item
                        );
                        updateContent({ consultQuestions: next });
                      }}
                      placeholder={`Pertanyaan ${idx + 1}`}
                      className="flex-1 min-w-0 px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        updateContent({
                          consultQuestions: questions.filter((item) => item.id !== q.id),
                        })
                      }
                      title="Hapus pertanyaan"
                      className="p-1.5 rounded-lg bg-white border border-[#DCE5EF] text-[#8FA4BF] hover:text-red-600 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Formulir Konsultasi */}
            <div className="p-2.5 rounded-xl bg-[#F0F5FA] border border-[#DCE5EF] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-[#17243D]">
                  Formulir ({formFields.length})
                </span>
                <button
                  type="button"
                  onClick={() =>
                    updateContent({
                      consultFormFields: [
                        ...formFields,
                        {
                          id: createId('cf'),
                          label: 'Kolom Baru',
                          placeholder: 'Tulis jawaban...',
                          type: 'text',
                          required: false,
                        },
                      ],
                    })
                  }
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-[#DCE5EF] hover:border-[#00C98A] text-[11px] font-semibold text-[#17243D] cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                  <span>Kolom</span>
                </button>
              </div>
              <div className="space-y-2">
                {formFields.map((field, idx) => (
                  <div
                    key={field.id}
                    className="p-2 rounded-lg bg-white border border-[#DCE5EF] space-y-1.5"
                  >
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={field.label}
                        onChange={(e) => {
                          const next = formFields.map((f, i) =>
                            i === idx ? { ...f, label: e.target.value } : f
                          );
                          updateContent({ consultFormFields: next });
                        }}
                        placeholder="Nama kolom"
                        className="flex-1 min-w-0 px-2 py-1 text-xs rounded border border-[#DCE5EF] bg-[#F8FBFE]"
                      />
                      <select
                        value={field.type}
                        onChange={(e) => {
                          const next = formFields.map((f, i) =>
                            i === idx
                              ? { ...f, type: e.target.value as ConsultFormField['type'] }
                              : f
                          );
                          updateContent({ consultFormFields: next });
                        }}
                        className="px-1.5 py-1 text-[11px] rounded border border-[#DCE5EF] bg-white"
                      >
                        <option value="text">Teks</option>
                        <option value="tel">No. HP</option>
                        <option value="textarea">Panjang</option>
                      </select>
                      <button
                        type="button"
                        onClick={() =>
                          updateContent({
                            consultFormFields: formFields.filter((f) => f.id !== field.id),
                          })
                        }
                        title="Hapus kolom"
                        className="p-1 rounded text-[#8FA4BF] hover:text-red-600 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <input
                        type="text"
                        value={field.placeholder ?? ''}
                        onChange={(e) => {
                          const next = formFields.map((f, i) =>
                            i === idx ? { ...f, placeholder: e.target.value } : f
                          );
                          updateContent({ consultFormFields: next });
                        }}
                        placeholder="Placeholder..."
                        className="flex-1 min-w-0 px-2 py-1 text-[11px] rounded border border-[#DCE5EF] bg-white"
                      />
                      <label className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#51637D] cursor-pointer shrink-0">
                        <input
                          type="checkbox"
                          checked={Boolean(field.required)}
                          onChange={(e) => {
                            const next = formFields.map((f, i) =>
                              i === idx ? { ...f, required: e.target.checked } : f
                            );
                            updateContent({ consultFormFields: next });
                          }}
                          className="accent-[#00C98A]"
                        />
                        <span>Wajib</span>
                      </label>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Info Lainnya & Tujuan WhatsApp */}
            <div className="p-2.5 rounded-xl bg-[#F0F5FA] border border-[#DCE5EF] space-y-2">
              <div className="text-[11px] font-bold text-[#17243D]">Info Lainnya &amp; Kirim WA</div>
              <input
                type="text"
                value={c.consultExtraInfoTitle ?? ''}
                onChange={(e) => updateContent({ consultExtraInfoTitle: e.target.value })}
                placeholder="Judul info tambahan (misal: Jam Layanan)"
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white"
              />
              <textarea
                rows={2}
                value={c.consultExtraInfoText ?? ''}
                onChange={(e) => updateContent({ consultExtraInfoText: e.target.value })}
                placeholder="Catatan layanan, jam buka, atau info lainnya (kosongkan jika tidak perlu)"
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white resize-y"
              />
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                    Nomor WA Tujuan
                  </label>
                  <input
                    type="text"
                    value={c.consultWaNumber ?? ''}
                    onChange={(e) => updateContent({ consultWaNumber: e.target.value })}
                    placeholder={whatsappCenter?.mainPhone || '6281234567890'}
                    className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                    Tombol Kirim WA
                  </label>
                  <input
                    type="text"
                    value={c.consultSendButtonLabel ?? 'Kirim ke WhatsApp'}
                    onChange={(e) => updateContent({ consultSendButtonLabel: e.target.value })}
                    className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                  Pesan Pembuka WA
                </label>
                <input
                  type="text"
                  value={c.consultWaIntro ?? 'Halo Admin, saya ingin berkonsultasi:'}
                  onChange={(e) => updateContent({ consultWaIntro: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white"
                />
              </div>
            </div>
          </div>
        );
      }

      case 'showcase_card': {
        const variant: ShowcaseCardVariant = c.cardVariant ?? 'quote_banner';
        const galleryImages = c.cardGalleryImages ?? [];
        const feeItems: ShowcaseFeeItem[] = c.cardFeeItems ?? [
          { id: 'fee_1', label: 'Pendaftaran', value: 'Rp. 100.000' },
          { id: 'fee_2', label: 'Iuran Anggota', value: 'Rp. 400.000' },
        ];
        const hasMainImage =
          variant === 'quote_banner' ||
          variant === 'news_banner' ||
          variant === 'event_poster' ||
          variant === 'badge_tile' ||
          variant === 'store_card' ||
          variant === 'popout_product' ||
          variant === 'activity_post';

        const bodyChildren = selectedBlock.children ?? [];
        const footerChildren = c.cardFooterBlocks ?? [];
        const topQuickTypes: { type: BlockType; label: string }[] = [
          { type: 'image', label: '+ Gambar' },
          { type: 'text', label: '+ Teks' },
          { type: 'menu_icon', label: '+ Icon' },
          { type: 'button', label: '+ Tombol' },
          { type: 'cart_button', label: '+ Keranjang' },
          { type: 'consult_button', label: '+ Konsultasi' },
          { type: 'row', label: '+ Kolom' },
        ];
        const footerQuickTypes: { type: BlockType; label: string }[] = [
          { type: 'cart_button', label: '+ Keranjang' },
          { type: 'consult_button', label: '+ Konsultasi' },
          { type: 'button', label: '+ Tombol' },
          { type: 'menu_icon', label: '+ Icon' },
          { type: 'text', label: '+ Teks' },
          { type: 'row', label: '+ Kolom' },
        ];

        const subId = selectedSubLayer?.id;

        // Dedicated Sub-Layer: Header Kartu (independent of media, body, footer)
        if (subId === 'card_header') {
          return (
            <div className="space-y-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                  Judul Header Kartu
                </label>
                <input
                  type="text"
                  value={c.cardHeaderTitle ?? ''}
                  placeholder="Contoh: Info Terbaru"
                  onChange={(e) => updateContent({ cardHeaderTitle: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white focus:border-[#00C98A] outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                  Label Tautan Header (Opsional)
                </label>
                <input
                  type="text"
                  value={c.cardMoreLabel ?? ''}
                  placeholder="Contoh: Selengkapnya"
                  onChange={(e) => updateContent({ cardMoreLabel: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white focus:border-[#00C98A] outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                  URL Tautan Header
                </label>
                <input
                  type="url"
                  value={c.cardMoreUrl ?? ''}
                  placeholder="https://..."
                  onChange={(e) => updateContent({ cardMoreUrl: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white focus:border-[#00C98A] outline-none"
                />
              </div>
            </div>
          );
        }

        const showCardTypePicker = !subId;
        const showCardTopZone = !subId || subId === 'card_body';
        const showCardFooterZone = !subId || subId === 'card_footer';
        const showCardTextFields = !subId || subId === 'card_body';
        const showCardMediaFields = !subId || subId === 'card_media';
        const showCardFeeFields =
          !subId || subId === 'card_body' || subId === 'card_footer' || subId.startsWith('card_fee_');
        const showCardColorsAndLink = !subId || subId === 'card_body' || subId === 'card_footer';

        const hasHeaderNow =
          Boolean(c.cardHeaderTitle?.trim() || c.cardMoreLabel?.trim()) &&
          !isSubLayerDeleted(selectedBlock, 'card_header');
        const deletedParts = (c.deletedSubLayers ?? []).filter((id) =>
          ['card_header', 'card_media', 'card_body', 'card_footer'].includes(id)
        );

        return (
          <div className="space-y-2.5">
            {!subId && (
              <div className="p-2 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-1.5">
                <div className="text-[11px] font-bold text-[#51637D] uppercase tracking-wide">
                  Struktur Bagian Kartu
                </div>
                <div className="flex flex-wrap gap-1">
                  {!hasHeaderNow ? (
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateBlock(selectedBlock.id, (blk) => restoreSubLayer(blk, 'card_header'));
                        onSelectSubLayer?.(selectedBlock.id, 'card_header');
                      }}
                      className="px-2 py-1 rounded-md border border-dashed border-[#00C98A] bg-white text-[11px] font-semibold text-[#008F63] hover:bg-[#ECFDF6] cursor-pointer"
                    >
                      + Tambah Header
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onSelectSubLayer?.(selectedBlock.id, 'card_header')}
                      className="px-2 py-1 rounded-md border border-[#DCE5EF] bg-white hover:border-[#00C98A] text-[11px] font-semibold text-[#17243D] cursor-pointer"
                    >
                      Header →
                    </button>
                  )}
                  {deletedParts
                    .filter((id) => id !== 'card_header')
                    .map((id) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() =>
                          onUpdateBlock(selectedBlock.id, (blk) => restoreSubLayer(blk, id))
                        }
                        className="px-2 py-1 rounded-md border border-dashed border-amber-400 bg-amber-50 text-[11px] font-semibold text-amber-800 hover:bg-amber-100 cursor-pointer"
                      >
                        + Pulihkan{' '}
                        {id === 'card_media'
                          ? 'Gambar'
                          : id === 'card_body'
                          ? 'Konten'
                          : 'Footer'}
                      </button>
                    ))}
                </div>
              </div>
            )}

            {/* Isi Komponen Kartu — Sederhana: Nama Layer (klik untuk edit) + Toggle ON/OFF */}
            {(() => {
              const unifiedEntries = resolveShowcaseCardUnifiedEntries(selectedBlock);
              return (
                <div className="space-y-1.5">
                  <div className="text-[11px] font-bold text-[#17243D]">
                    Isi Komponen ({unifiedEntries.length})
                  </div>
                  {unifiedEntries.length === 0 ? (
                    <SectionEmptyNote message="Belum ada elemen di dalam kartu. Tambah dari Tab Layer (+ Anak) atau seret komponen ke kartu." />
                  ) : (
                    <div className="space-y-1">
                      {unifiedEntries.map((entry) => {
                        if (entry.kind === 'part') {
                          const partVisible = !entry.subLayer.isHidden;
                          return (
                            <div
                              key={entry.key}
                              className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border border-[#DCE5EF] bg-white hover:border-[#00C98A] transition-colors"
                            >
                              <button
                                type="button"
                                onClick={() => onSelectSubLayer?.(selectedBlock.id, entry.subLayer.id)}
                                title={entry.subLayer.label}
                                className={`min-w-0 flex-1 text-left text-xs font-semibold truncate cursor-pointer ${
                                  partVisible
                                    ? 'text-[#17243D] hover:text-[#00A873]'
                                    : 'text-[#8FA4BF] line-through'
                                }`}
                              >
                                {entry.subLayer.label}
                              </button>
                              <ToggleSwitch
                                checked={partVisible}
                                onChange={() =>
                                  onUpdateBlock(selectedBlock.id, (blk) =>
                                    toggleSubLayerVisibility(blk, entry.subLayer.id)
                                  )
                                }
                                label={`Tampilkan ${entry.subLayer.label}`}
                              />
                            </div>
                          );
                        }
                        const child = entry.block;
                        const childVisible = child.style?.visibility !== 'hidden';
                        const childName =
                          child.label?.trim() ||
                          label(`komponen.type.${child.type}`, BLOCK_TYPE_NAMES[child.type]);
                        return (
                          <div
                            key={entry.key}
                            className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border border-[#DCE5EF] bg-white hover:border-[#00C98A] transition-colors"
                          >
                            <button
                              type="button"
                              onClick={() => onSelectBlock?.(child.id)}
                              title={childName}
                              className={`min-w-0 flex-1 text-left text-xs font-semibold truncate cursor-pointer ${
                                childVisible
                                  ? 'text-[#17243D] hover:text-[#00A873]'
                                  : 'text-[#8FA4BF] line-through'
                              }`}
                            >
                              {childName}
                            </button>
                            <ToggleSwitch
                              checked={childVisible}
                              onChange={(visible) =>
                                onUpdateBlock(child.id, (blk) => ({
                                  ...blk,
                                  style: {
                                    ...blk.style,
                                    visibility: visible ? 'visible' : 'hidden',
                                  },
                                }))
                              }
                              label={`Tampilkan ${childName}`}
                            />
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })()}

            {showCardTextFields && (
              <>
            <div>
              <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                {variant === 'quote_banner'
                  ? 'Nama Tokoh'
                  : variant === 'activity_post'
                  ? 'Nama Penulis / Pejabat'
                  : 'Judul Kartu'}
              </label>
              <input
                type="text"
                value={c.cardTitle ?? ''}
                onChange={(e) => updateContent({ cardTitle: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white"
              />
            </div>

            {resolveProductElementsVisibility(c, 'showcase_card').category && (
              <div>
                <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                  Kategori
                </label>
                <input
                  type="text"
                  value={c.productElements?.defaults?.category ?? ''}
                  placeholder="Kategori"
                  onChange={(e) =>
                    updateContent({
                      productElements: {
                        ...(c.productElements ?? {}),
                        defaults: {
                          ...(c.productElements?.defaults ?? {}),
                          category: e.target.value,
                        },
                      },
                    })
                  }
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white"
                />
              </div>
            )}

            <div>
              <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                {variant === 'activity_post' ? 'Jabatan / Subjudul' : 'Subjudul / Keterangan (Opsional)'}
              </label>
              <input
                type="text"
                value={c.cardSubtitle ?? ''}
                placeholder="Tambahkan keterangan atau paragraf ke-2..."
                onChange={(e) => updateContent({ cardSubtitle: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white"
              />
            </div>

            {(variant === 'quote_banner' || variant === 'activity_post') && (
              <div>
                <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                  {variant === 'quote_banner' ? 'Teks Kutipan' : 'Judul Kegiatan'}
                </label>
                <textarea
                  rows={2}
                  value={c.cardQuote ?? ''}
                  onChange={(e) => updateContent({ cardQuote: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white resize-y"
                />
              </div>
            )}
              </>
            )}

            {showCardMediaFields && variant === 'quote_banner' && (
              <div>
                <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                  Posisi Foto
                </label>
                <SegmentedControl<'left' | 'right'>
                  columns={2}
                  value={c.cardImagePosition ?? 'right'}
                  onChange={(pos) => updateContent({ cardImagePosition: pos })}
                  options={[
                    {
                      id: 'left',
                      title: 'Kiri',
                      label: (
                        <svg viewBox="0 0 20 20" className="w-4 h-4" aria-hidden="true">
                          <rect x="2.5" y="4.5" width="6.5" height="11" rx="1.5" fill="currentColor" opacity="0.35" stroke="currentColor" strokeWidth="1.5" />
                          <line x1="11.5" y1="7" x2="17.5" y2="7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                          <line x1="11.5" y1="10.5" x2="17.5" y2="10.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                        </svg>
                      ),
                    },
                    {
                      id: 'right',
                      title: 'Kanan',
                      label: (
                        <svg viewBox="0 0 20 20" className="w-4 h-4" aria-hidden="true">
                          <rect x="11" y="4.5" width="6.5" height="11" rx="1.5" fill="currentColor" opacity="0.35" stroke="currentColor" strokeWidth="1.5" />
                          <line x1="2.5" y1="7" x2="8.5" y2="7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                          <line x1="2.5" y1="10.5" x2="8.5" y2="10.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                        </svg>
                      ),
                    },
                  ]}
                />
              </div>
            )}

            {showCardMediaFields && hasMainImage && (
              <div className="space-y-2">
                <MediaSourceInput
                  label={
                    variant === 'activity_post'
                      ? 'Foto Profil Penulis'
                      : variant === 'popout_product'
                      ? 'Foto Produk PNG Transparan (atau Foto Latar Polos)'
                      : 'Gambar / Foto Kartu'
                  }
                  value={c.cardImage ?? ''}
                  placeholder="https://..."
                  onChangeUrl={(url) => updateContent({ cardImage: url })}
                  onUploadFile={(f) => {
                    const preservePng =
                      variant === 'popout_product' ||
                      f.type === 'image/png' ||
                      f.name.toLowerCase().endsWith('.png');
                    handleCompressAndSet(
                      f,
                      {
                        maxDimension: 960,
                        quality: preservePng ? 0.92 : 0.85,
                        format: preservePng ? 'png' : 'webp',
                      },
                      (blk, url) => ({
                        ...blk,
                        content: { ...blk.content, cardImage: url },
                      })
                    );
                  }}
                  onClear={c.cardImage ? () => updateContent({ cardImage: '' }) : undefined}
                />

                {variant === 'popout_product' && (
                  <div className="p-2.5 rounded-xl bg-[#ECFDF6]/70 border border-[#00C98A]/35 space-y-2">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#17243D]">
                      <Wand2 className="w-3.5 h-3.5 text-[#00A873]" />
                      <span>Hapus Background Putih / Polos (PNG)</span>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => setBgRemoveMode('auto_corners')}
                        className={`px-2 py-1 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer ${
                          bgRemoveMode === 'auto_corners'
                            ? 'bg-[#17243D] text-white border-[#17243D]'
                            : 'bg-white text-[#51637D] border-[#DCE5EF] hover:border-[#00C98A]'
                        }`}
                      >
                        Deteksi Warna Sudut
                      </button>
                      <button
                        type="button"
                        onClick={() => setBgRemoveMode('white')}
                        className={`px-2 py-1 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer ${
                          bgRemoveMode === 'white'
                            ? 'bg-[#17243D] text-white border-[#17243D]'
                            : 'bg-white text-[#51637D] border-[#DCE5EF] hover:border-[#00C98A]'
                        }`}
                      >
                        Hapus Latar Putih
                      </button>
                    </div>
                    <SliderRow
                      label="Toleransi Warna"
                      value={`${bgRemoveTolerance}`}
                      min={15}
                      max={95}
                      step={1}
                      current={bgRemoveTolerance}
                      onChange={setBgRemoveTolerance}
                    />
                    <button
                      type="button"
                      disabled={!c.cardImage?.trim() || isRemovingBg}
                      onClick={() =>
                        handleRemoveSolidBg(c.cardImage, (blk, transparentUrl) => ({
                          ...blk,
                          content: {
                            ...blk.content,
                            cardImage: transparentUrl,
                            cardImageFit: 'contain',
                            imageDropShadowEnabled: blk.content.imageDropShadowEnabled ?? true,
                          },
                        }))
                      }
                      className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#00C98A] hover:bg-[#00B078] disabled:bg-[#CBD5E1] text-white text-[11px] font-bold transition-colors cursor-pointer disabled:cursor-not-allowed"
                    >
                      {isRemovingBg ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Memproses PNG Transparan...</span>
                        </>
                      ) : (
                        <>
                          <Wand2 className="w-3.5 h-3.5" />
                          <span>Hapus Background Polos → PNG</span>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Ukuran Box Foto & Perbesar/Perkecil Foto di Dalam Card */}
            {showCardMediaFields && hasMainImage && (
              <div className="p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-2">
                <div data-guide-title="true" className="text-[11px] font-bold text-[#17243D]">
                  Foto &amp; Zoom
                </div>
                {(variant === 'badge_tile' ||
                  variant === 'store_card' ||
                  variant === 'popout_product' ||
                  variant === 'quote_banner' ||
                  variant === 'activity_post') && (
                  <SliderRow
                    label={
                      variant === 'activity_post'
                        ? 'Ukuran Profil'
                        : variant === 'quote_banner'
                        ? 'Lebar Foto'
                        : variant === 'popout_product'
                        ? 'Ukuran Produk'
                        : 'Ukuran Foto'
                    }
                    value={`${c.cardMediaSize ?? (variant === 'badge_tile' ? 56 : variant === 'store_card' ? 80 : variant === 'popout_product' ? 152 : variant === 'quote_banner' ? 112 : 42)}px`}
                    min={variant === 'popout_product' ? 84 : 32}
                    max={variant === 'popout_product' ? 240 : 200}
                    step={2}
                    current={
                      c.cardMediaSize ??
                      (variant === 'badge_tile'
                        ? 56
                        : variant === 'store_card'
                        ? 80
                        : variant === 'popout_product'
                        ? 152
                        : variant === 'quote_banner'
                        ? 112
                        : 42)
                    }
                    onChange={(val) => updateContent({ cardMediaSize: val })}
                  />
                )}
                {(variant === 'news_banner' ||
                  variant === 'event_poster' ||
                  variant === 'quote_banner' ||
                  variant === 'activity_post') && (
                  <SliderRow
                    label="Tinggi Foto"
                    value={`${c.cardMediaHeight ?? (variant === 'news_banner' ? 156 : variant === 'event_poster' ? 190 : variant === 'quote_banner' ? 132 : 84)}px`}
                    min={64}
                    max={360}
                    step={4}
                    current={
                      c.cardMediaHeight ??
                      (variant === 'news_banner'
                        ? 156
                        : variant === 'event_poster'
                        ? 190
                        : variant === 'quote_banner'
                        ? 132
                        : 84)
                    }
                    onChange={(val) => updateContent({ cardMediaHeight: val })}
                  />
                )}
                <div>
                  <div className="flex items-center justify-between text-[11px] mb-1">
                    <span className="font-medium text-[#17243D]">Zoom Foto</span>
                    <div className="flex items-center gap-1.5">
                      {(c.cardImageZoom ?? 100) !== 100 && (
                        <button
                          type="button"
                          onClick={() => updateContent({ cardImageZoom: 100 })}
                          className="px-1.5 py-0.5 rounded bg-white border border-[#DCE5EF] text-[11px] font-semibold text-[#17243D] cursor-pointer"
                        >
                          100%
                        </button>
                      )}
                      <span className="font-mono text-[11px] font-semibold text-[#17243D] tabular-nums">
                        {c.cardImageZoom ?? 100}%
                      </span>
                    </div>
                  </div>
                  <input
                    type="range"
                    min={50}
                    max={250}
                    step={5}
                    value={c.cardImageZoom ?? 100}
                    onChange={(e) => updateContent({ cardImageZoom: Number(e.target.value) })}
                    style={rangeProgressStyle(c.cardImageZoom ?? 100, 50, 250)}
                    className="w-full cursor-pointer"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#51637D] mb-1">
                      Fit Foto
                    </label>
                    <SegmentedControl<'cover' | 'contain'>
                      columns={2}
                      value={
                        c.cardImageFit ??
                        (variant === 'badge_tile' ||
                        variant === 'store_card' ||
                        variant === 'popout_product'
                          ? 'contain'
                          : 'cover')
                      }
                      onChange={(fit) => updateContent({ cardImageFit: fit })}
                      options={[
                        {
                          id: 'cover',
                          title: 'Penuh (Cover)',
                          label: (
                            <svg viewBox="0 0 20 20" className="w-4 h-4" aria-hidden="true">
                              <rect x="3" y="4" width="14" height="12" rx="2" fill="currentColor" opacity="0.25" stroke="currentColor" strokeWidth="1.6" />
                              <path d="M5 13l3-3 2.5 2.5L13 10l2 3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                          ),
                        },
                        {
                          id: 'contain',
                          title: 'Utuh (Contain)',
                          label: (
                            <svg viewBox="0 0 20 20" className="w-4 h-4" aria-hidden="true">
                              <rect x="2.5" y="4" width="15" height="12" rx="2" fill="none" stroke="currentColor" strokeWidth="1.4" strokeDasharray="2 1.5" />
                              <rect x="6" y="6.5" width="8" height="7" rx="1" fill="currentColor" opacity="0.3" stroke="currentColor" strokeWidth="1.4" />
                            </svg>
                          ),
                        },
                      ]}
                    />
                  </div>
                  <div>
                    <SliderRow
                      label="Sudut Foto"
                      value={`${c.cardImageRadius ?? 12}px`}
                      min={0}
                      max={48}
                      current={c.cardImageRadius ?? 12}
                      onChange={(val) => updateContent({ cardImageRadius: val })}
                    />
                  </div>
                </div>
              </div>
            )}

            {showCardTextFields && variant === 'store_card' && (
              <div className="space-y-2 p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF]">
                <div>
                  <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                    Harga Produk
                  </label>
                  <input
                    type="text"
                    value={c.cardPrice ?? 'Rp. 80.000,-'}
                    onChange={(e) => updateContent({ cardPrice: e.target.value })}
                    className="w-full px-2 py-1.5 text-xs rounded border border-[#DCE5EF] bg-white tabular-nums"
                  />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-[#17243D]">
                    Ikon Play Pojok Kanan
                  </span>
                  <ToggleSwitch
                    checked={c.cardShowPlayIcon !== false}
                    onChange={(val) => updateContent({ cardShowPlayIcon: val })}
                    label="Ikon Play"
                  />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-[#17243D]">
                    Tombol Keranjang (- 1 +)
                  </span>
                  <ToggleSwitch
                    checked={Boolean(c.cardEnableCart)}
                    onChange={(val) => updateContent({ cardEnableCart: val })}
                    label="Aktifkan Keranjang"
                  />
                </div>
              </div>
            )}

            {showCardTextFields && variant === 'popout_product' && (
              <div className="space-y-2.5 p-2.5 rounded-xl bg-[#F0F5FA] border border-[#DCE5EF]">
                <div data-guide-title="true" className="flex items-center gap-1.5 text-[11px] font-bold text-[#17243D]">
                  <Sparkles className="w-3.5 h-3.5 text-[#00A873]" />
                  <span>Kartu Produk 3D</span>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                    Harga
                  </label>
                  <input
                    type="text"
                    value={c.cardPrice ?? 'Rp 1.499.000'}
                    onChange={(e) => updateContent({ cardPrice: e.target.value })}
                    className="w-full px-2 py-1.5 text-xs rounded border border-[#DCE5EF] bg-white tabular-nums"
                  />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-[#17243D]">
                    Garis Kiri
                  </span>
                  <ToggleSwitch
                    checked={c.cardPopoutAccentLine !== false}
                    onChange={(val) => updateContent({ cardPopoutAccentLine: val })}
                    label="Garis Aksen Vertikal"
                  />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-[#17243D]">
                    Efek 3D
                  </span>
                  <ToggleSwitch
                    checked={c.imageHoverFloat3D !== false}
                    onChange={(val) => updateContent({ imageHoverFloat3D: val })}
                    label="Efek Floating 3D Hover"
                  />
                </div>
                <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#DCE5EF]">
                  <span className="text-[11px] font-semibold text-[#17243D]">
                    Tombol Keranjang
                  </span>
                  <ToggleSwitch
                    checked={Boolean(c.cardEnableCart)}
                    onChange={(val) => updateContent({ cardEnableCart: val })}
                    label="Aktifkan Tombol Keranjang Sudut"
                  />
                </div>
                {c.cardEnableCart && (
                  <div className="space-y-2.5">
                    <CardButtonPositionPicker
                      label="Posisi Tombol / Ikon"
                      value={c.cardActionButtons?.buttonPosition ?? c.cardPopoutCartPosition ?? 'bottom-left'}
                      onChange={(pos) =>
                        updateContent({
                          cardPopoutCartPosition: pos,
                          cardActionButtons: {
                            ...(c.cardActionButtons ?? {}),
                            buttonPosition: pos,
                          },
                        })
                      }
                    />
                    <div>
                      <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                        Arah
                      </label>
                      <SegmentedControl<'horizontal' | 'vertical'>
                        columns={2}
                        value={c.cardPopoutCartLayout ?? 'horizontal'}
                        onChange={(layout) => updateContent({ cardPopoutCartLayout: layout })}
                        options={[
                          {
                            id: 'horizontal',
                            title: 'Horizontal',
                            label: (
                              <svg viewBox="0 0 20 20" className="w-4 h-4" aria-hidden="true">
                                <rect x="3" y="7" width="14" height="6" rx="2" fill="none" stroke="currentColor" strokeWidth="1.6" />
                              </svg>
                            ),
                          },
                          {
                            id: 'vertical',
                            title: 'Vertikal',
                            label: (
                              <svg viewBox="0 0 20 20" className="w-4 h-4" aria-hidden="true">
                                <rect x="7" y="3" width="6" height="14" rx="2" fill="none" stroke="currentColor" strokeWidth="1.6" />
                              </svg>
                            ),
                          },
                        ]}
                      />
                    </div>
                  </div>
                )}
                <p data-guide-desc="true" className="text-[11px] text-[#51637D] leading-snug">
                  Klik kartu mendukung <strong>Aksi Universal</strong> (Buka Link, Bottom Sheet, Halaman, atau Keranjang) di seksi <strong>Aksi</strong> di bawah.
                </p>
              </div>
            )}

            {variant === 'activity_post' && (
              <div className="space-y-2 p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF]">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                      Tanggal
                    </label>
                    <input
                      type="text"
                      value={c.cardDate ?? '18/02/2026'}
                      onChange={(e) => updateContent({ cardDate: e.target.value })}
                      className="w-full px-2 py-1 text-xs rounded border border-[#DCE5EF] bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                      Jumlah Views
                    </label>
                    <input
                      type="text"
                      value={c.cardViews ?? '200'}
                      onChange={(e) => updateContent({ cardViews: e.target.value })}
                      className="w-full px-2 py-1 text-xs rounded border border-[#DCE5EF] bg-white tabular-nums"
                    />
                  </div>
                </div>
                <div className="space-y-1.5 pt-1 border-t border-[#DCE5EF]">
                  <div className="text-[11px] font-bold text-[#17243D]">
                    Galeri Foto ({galleryImages.length})
                  </div>
                  {galleryImages.map((imgUrl, idx) => (
                    <div key={idx} className="flex items-center gap-1.5">
                      <input
                        type="url"
                        value={imgUrl}
                        placeholder="URL gambar..."
                        onChange={(e) => {
                          const next = [...galleryImages];
                          next[idx] = e.target.value;
                          updateContent({ cardGalleryImages: next });
                        }}
                        className="flex-1 min-w-0 px-2 py-1 text-[11px] rounded border border-[#DCE5EF] bg-white"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updateContent({
                            cardGalleryImages: galleryImages.filter((_, i) => i !== idx),
                          })
                        }
                        className="p-1 text-[#8FA4BF] hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() =>
                      updateContent({
                        cardGalleryImages: [
                          ...galleryImages,
                          SAMPLE_CAROUSEL_IMAGES[galleryImages.length % SAMPLE_CAROUSEL_IMAGES.length],
                        ],
                      })
                    }
                    className="w-full py-1 rounded border border-dashed border-[#00C98A] text-[11px] font-semibold text-[#17243D] cursor-pointer"
                  >
                    + Tambah Foto Galeri
                  </button>
                </div>
              </div>
            )}

            {showCardFeeFields && variant === 'membership_ticket' && (
              <div className="space-y-2 p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF]">
                <div className="text-[11px] font-bold text-[#17243D]">Rincian Biaya</div>
                {feeItems.map((fee, idx) => (
                  <div key={idx} className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={fee.label}
                      placeholder="Label"
                      onChange={(e) => {
                        const next = feeItems.map((it, i) =>
                          i === idx ? { ...it, label: e.target.value } : it
                        );
                        updateContent({ cardFeeItems: next });
                      }}
                      className="flex-1 min-w-0 px-2 py-1 text-[11px] rounded border border-[#DCE5EF] bg-white"
                    />
                    <input
                      type="text"
                      value={fee.value}
                      placeholder="Rp. 100.000"
                      onChange={(e) => {
                        const next = feeItems.map((it, i) =>
                          i === idx ? { ...it, value: e.target.value } : it
                        );
                        updateContent({ cardFeeItems: next });
                      }}
                      className="w-24 px-2 py-1 text-[11px] rounded border border-[#DCE5EF] bg-white tabular-nums"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        updateContent({ cardFeeItems: feeItems.filter((_, i) => i !== idx) })
                      }
                      className="p-1 text-[#8FA4BF] hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() =>
                    updateContent({
                      cardFeeItems: [
                        ...feeItems,
                        { id: createId('fee'), label: 'Biaya Lain', value: 'Rp. 50.000' },
                      ],
                    })
                  }
                  className="w-full py-1 rounded border border-dashed border-[#00C98A] text-[11px] font-semibold text-[#17243D] cursor-pointer"
                >
                  + Tambah Baris Biaya
                </button>
                <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-[#DCE5EF]">
                  <input
                    type="text"
                    value={c.cardTotalLabel ?? 'Total'}
                    placeholder="Label Total"
                    onChange={(e) => updateContent({ cardTotalLabel: e.target.value })}
                    className="px-2 py-1 text-[11px] font-semibold rounded border border-[#DCE5EF] bg-white"
                  />
                  <input
                    type="text"
                    value={c.cardTotalValue ?? 'Rp. 500.000,-'}
                    placeholder="Nilai Total"
                    onChange={(e) => updateContent({ cardTotalValue: e.target.value })}
                    className="px-2 py-1 text-[11px] font-bold rounded border border-[#DCE5EF] bg-white tabular-nums"
                  />
                </div>
              </div>
            )}

            {showCardColorsAndLink && (
              <>
            <div className="p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-2">
              <div className="text-[11px] font-bold text-[#17243D]">Warna & Gradasi Kartu</div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-[#8FA4BF] mb-0.5">
                    Gradasi Awal / Utama
                  </label>
                  <input
                    type="color"
                    value={c.cardGradientFrom ?? '#F59E0B'}
                    onChange={(e) => updateContent({ cardGradientFrom: e.target.value })}
                    className="w-full h-7 rounded border border-[#DCE5EF] p-0.5 cursor-pointer bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#8FA4BF] mb-0.5">
                    Gradasi Akhir
                  </label>
                  <input
                    type="color"
                    value={c.cardGradientTo ?? '#D97706'}
                    onChange={(e) => updateContent({ cardGradientTo: e.target.value })}
                    className="w-full h-7 rounded border border-[#DCE5EF] p-0.5 cursor-pointer bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#8FA4BF] mb-0.5">
                    Warna Aksen / Strip
                  </label>
                  <input
                    type="color"
                    value={c.cardAccentColor ?? '#2563EB'}
                    onChange={(e) => updateContent({ cardAccentColor: e.target.value })}
                    className="w-full h-7 rounded border border-[#DCE5EF] p-0.5 cursor-pointer bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#8FA4BF] mb-0.5">
                    Warna Teks
                  </label>
                  <input
                    type="color"
                    value={c.cardTextColor ?? '#FFFFFF'}
                    onChange={(e) => updateContent({ cardTextColor: e.target.value })}
                    className="w-full h-7 rounded border border-[#DCE5EF] p-0.5 cursor-pointer bg-white"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                  Label Tautan
                </label>
                <input
                  type="text"
                  value={c.cardMoreLabel ?? 'Selengkapnya'}
                  onChange={(e) => updateContent({ cardMoreLabel: e.target.value })}
                  className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                  URL Tautan (Opsional)
                </label>
                <input
                  type="url"
                  value={c.cardActionUrl ?? ''}
                  placeholder="https://..."
                  onChange={(e) => updateContent({ cardActionUrl: e.target.value })}
                  className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white"
                />
              </div>
            </div>
              </>
            )}
          </div>
        );
      }

      case 'back_button':
        return (
          <div className="space-y-2.5">
            <div>
              <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                {label('konten.main.label.labelTombolKembali', 'Label Tombol Kembali')}
              </label>
              <input
                type="text"
                value={c.backButtonLabel ?? 'Kembali'}
                onChange={(e) => updateContent({ backButtonLabel: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                Ikon Tombol Kembali
              </label>
              <IconPicker
                selectedIcon={c.backButtonIcon ?? 'arrow-left'}
                iconUrl={c.buttonIconUrl ?? ''}
                accentVariant="emerald"
                onSelectIcon={(icon) => updateContent({ backButtonIcon: icon })}
                onChangeIconUrl={(url) => updateContent({ buttonIconUrl: url })}
              />
            </div>
            <UniversalClickActionEditor
              block={selectedBlock}
              allBlocks={allBlocks}
              pages={pages}
              activeSubPageId={activeSubPageId}
              cartCheckout={cartCheckout}
              defaultActiveAction="back"
              onUpdateContent={updateContent}
              onUpdateCartCheckout={onUpdateCartCheckout}
              onSelectBlock={onSelectBlock}
              onSelectSubPage={onSelectSubPage}
              onAddSubPage={onAddSubPage}
              onAddChildToActionSheet={onAddChildToActionSheet}
              onAddChildToContainer={onAddChildToContainer}
              onOpenWaCheckoutCenter={onOpenWaCheckoutCenter}
            />
          </div>
        );

      default:
        return null;
    }
  };

  // --- 3. DATA & DAFTAR ITEM (MULTI-ITEM DRILL-DOWN) ---
  const renderDrillHeader = (
    title: string,
    onDeleteSelected?: () => void,
    deleteDisabled?: boolean
  ) => (
    <div className="sticky top-0 z-10 -mx-3.5 px-3.5 py-2 mb-2.5 bg-[#F0F5FA] border-y border-[#DCE5EF] flex items-center justify-between gap-2">
      <button
        type="button"
        onClick={() => setEditingItemKey(null)}
        className="inline-flex items-center gap-1.5 text-xs font-bold text-[#17243D] hover:text-[#00C98A] cursor-pointer shrink-0"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Kembali ke Daftar</span>
      </button>
      <div className="flex items-center gap-1.5 min-w-0">
        <span className="text-[11px] font-semibold text-[#8FA4BF] truncate max-w-[110px]">
          {title}
        </span>
        {onDeleteSelected && (
          <button
            type="button"
            disabled={deleteDisabled}
            onClick={() => {
              if (deleteDisabled) return;
              onDeleteSelected();
              setEditingItemKey(null);
            }}
            title="Hapus item ini"
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-red-200 bg-white text-red-600 hover:bg-red-50 disabled:opacity-35 disabled:pointer-events-none text-[11px] font-semibold cursor-pointer shrink-0 transition-colors"
          >
            <Trash2 className="w-3 h-3" />
            <span>Hapus</span>
          </button>
        )}
      </div>
    </div>
  );

  const renderDataItemsSection = (): { badge?: string | number; body: React.ReactNode } | null => {
    // --- CATALOG ---
    if (selectedBlock.type === 'catalog') {
      const items = c.catalogItems ?? [];
      const cartEnabled = c.catalogCartEnabled ?? true;
      const rawProductType = c.catalogProductType ?? 'physical';
      const normalizedProductType: 'physical' | 'digital' = isDigitalProductType(rawProductType)
        ? 'digital'
        : 'physical';

      const updateCatalogItem = (itemId: string, patch: Partial<CatalogItem>) => {
        updateContent({
          catalogItems: items.map((it) => (it.id === itemId ? { ...it, ...patch } : it)),
        });
      };

      // Drill-down: Product detail
      if (editingItemKey?.startsWith('catalog:')) {
        const targetId = editingItemKey.slice('catalog:'.length);
        const item = items.find((it) => it.id === targetId);
        if (!item) {
          return {
            badge: items.length,
            body: (
              <div className="space-y-2">
                {renderDrillHeader('Produk')}
                {isVisible('konten.desc.produkKosong') && (
                  <SectionEmptyNote
                    message={label('konten.desc.produkKosong', 'Item produk tidak ditemukan.')}
                  />
                )}
              </div>
            ),
          };
        }
        const isPhys =
          item.productType === 'physical' ||
          ((!item.productType || item.productType === 'inherit') &&
            normalizedProductType === 'physical');
        return {
          badge: items.length,
          body: (
            <div className="space-y-3">
              {renderDrillHeader(item.title || 'Detail Produk', () =>
                updateContent({
                  catalogItems: removeSelectedItemByIdOrIndex(items, item.id),
                })
              )}
              <div>
                <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                  {label('konten.items.label.namaProduk', 'Nama Produk')}
                </label>
                <input
                  type="text"
                  value={item.title}
                  onChange={(e) => updateCatalogItem(item.id, { title: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white"
                />
              </div>
              {resolveProductElementsVisibility(c, 'catalog').category && (
                <div>
                  <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                    Kategori
                  </label>
                  <input
                    type="text"
                    value={item.category ?? ''}
                    placeholder="Kategori"
                    onChange={(e) => updateCatalogItem(item.id, { category: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white"
                  />
                </div>
              )}
              <div>
                <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                  {label('konten.items.label.ringkasanItem', 'Ringkasan')}
                </label>
                <input
                  type="text"
                  value={item.subtitle}
                  onChange={(e) => updateCatalogItem(item.id, { subtitle: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                    {label('konten.items.label.hargaItem', 'Harga')}
                  </label>
                  <input
                    type="text"
                    value={item.price}
                    onChange={(e) => updateCatalogItem(item.id, { price: e.target.value })}
                    className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                    Terjual
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={item.unitSold}
                    onChange={(e) =>
                      updateCatalogItem(item.id, {
                        unitSold: Math.max(0, Number(e.target.value)),
                      })
                    }
                    className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white tabular-nums"
                  />
                </div>
              </div>

              <MediaSourceInput
                label="Foto Utama Produk"
                value={item.image}
                previewFallback={PRODUCT_CARD_SVG}
                onChangeUrl={(url) =>
                  updateCatalogItem(item.id, { image: url || PRODUCT_CARD_SVG })
                }
                onUploadFile={(f) =>
                  handleCompressAndSet(f, { maxDimension: 1080, quality: 0.82 }, (blk, url) => ({
                    ...blk,
                    content: {
                      ...blk.content,
                      catalogItems: (blk.content.catalogItems ?? []).map((it) =>
                        it.id === item.id ? { ...it, image: url } : it
                      ),
                    },
                  }))
                }
              />

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-medium text-[#17243D] mb-1">
                    Rasio Foto
                  </label>
                  <select
                    value={item.imageAspectRatio ?? 'auto'}
                    onChange={(e) =>
                      updateCatalogItem(item.id, {
                        imageAspectRatio: e.target.value as 'auto' | '16/9' | '4/3' | '1/1',
                      })
                    }
                    className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white"
                  >
                    <option value="auto">Otomatis</option>
                    <option value="16/9">16:9</option>
                    <option value="4/3">4:3</option>
                    <option value="1/1">1:1 Kotak</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#17243D] mb-1">
                    Tampilan Foto
                  </label>
                  <select
                    value={item.imageObjectFit ?? 'cover'}
                    onChange={(e) =>
                      updateCatalogItem(item.id, {
                        imageObjectFit: e.target.value as 'cover' | 'contain',
                      })
                    }
                    className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white"
                  >
                    <option value="cover">Penuh</option>
                    <option value="contain">Utuh</option>
                  </select>
                </div>
              </div>

              <div className="p-2 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-[#17243D]">
                    Galeri Foto ({(item.gallery ?? []).length})
                  </span>
                  <label className="inline-flex items-center gap-1 text-[11px] font-bold text-[#00C98A] cursor-pointer">
                    <Plus className="w-3 h-3" />
                    <span>Tambah Foto</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (file) {
                          handleCompressAndSet(
                            file,
                            { maxDimension: 1080, quality: 0.82 },
                            (blk, url) => ({
                              ...blk,
                              content: {
                                ...blk.content,
                                catalogItems: (blk.content.catalogItems ?? []).map((it) =>
                                  it.id === item.id
                                    ? { ...it, gallery: [...(it.gallery ?? []), url] }
                                    : it
                                ),
                              },
                            })
                          );
                        }
                      }}
                    />
                  </label>
                </div>
                {(item.gallery ?? []).length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {(item.gallery ?? []).map((gSrc, gIdx) => (
                      <div
                        key={`${item.id}_gal_${gIdx}`}
                        className="relative w-10 h-10 rounded-lg border border-[#DCE5EF] bg-white overflow-hidden"
                      >
                        <img
                          src={gSrc}
                          alt={`Galeri ${gIdx + 1}`}
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateCatalogItem(item.id, {
                              gallery: (item.gallery ?? []).filter((_, i) => i !== gIdx),
                            })
                          }
                          className="absolute top-0.5 right-0.5 w-3.5 h-3.5 rounded-full bg-[#17243D]/80 text-white flex items-center justify-center hover:bg-red-600 cursor-pointer"
                        >
                          <X className="w-2.5 h-2.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-medium text-[#17243D] mb-1">
                    Teks Tombol
                  </label>
                  <input
                    type="text"
                    value={item.ctaLabel}
                    onChange={(e) => updateCatalogItem(item.id, { ctaLabel: e.target.value })}
                    className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#17243D] mb-1">
                    Link Tujuan
                  </label>
                  <input
                    type="url"
                    value={item.url}
                    onChange={(e) => updateCatalogItem(item.id, { url: e.target.value })}
                    className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#17243D] mb-1">
                    Badge
                  </label>
                  <input
                    type="text"
                    value={item.badge ?? ''}
                    placeholder="Promo"
                    onChange={(e) => updateCatalogItem(item.id, { badge: e.target.value })}
                    className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#17243D] mb-1">
                    Varian
                  </label>
                  <input
                    type="text"
                    value={item.variants ?? ''}
                    placeholder="Reguler, VIP"
                    onChange={(e) => updateCatalogItem(item.id, { variants: e.target.value })}
                    className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#17243D] mb-1">
                  Deskripsi Detail
                </label>
                <textarea
                  rows={3}
                  value={item.description ?? ''}
                  onChange={(e) => updateCatalogItem(item.id, { description: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white resize-y"
                />
              </div>

              {cartEnabled && (
                <div className="p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                      Jenis Produk
                    </label>
                    <select
                      value={item.productType ?? 'inherit'}
                      onChange={(e) =>
                        updateCatalogItem(item.id, {
                          productType: e.target.value as 'inherit' | CatalogProductType,
                        })
                      }
                      className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white"
                    >
                      <option value="inherit">
                        Ikuti Katalog ({normalizedProductType === 'digital' ? 'Digital' : 'Fisik'})
                      </option>
                      <option value="physical">Produk Fisik</option>
                      <option value="digital">Produk Digital</option>
                    </select>
                  </div>
                  {isPhys && (
                    <div>
                      <label className="block text-[11px] font-medium text-[#17243D] mb-1">
                        Catatan Ambil di Lokasi
                      </label>
                      <input
                        type="text"
                        value={item.pickupNote ?? ''}
                        placeholder="Misal: Masak ± 30 menit"
                        onChange={(e) => updateCatalogItem(item.id, { pickupNote: e.target.value })}
                        className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white"
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
          ),
        };
      }

      // Main List View for Catalog
      return {
        badge: items.length,
        body: (
          <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    const nextItem: CatalogItem = {
                      id: createId('item'),
                      title: `Produk #${items.length + 1}`,
                      subtitle: 'Deskripsi singkat produk Anda',
                      description: 'Tuliskan detail lengkap produk di sini.',
                      variants: 'Reguler, Paket Lengkap',
                      price: 'Rp 75.000',
                      ctaLabel: 'Lihat Detail',
                      url: 'https://example.com',
                      image: PRODUCT_CARD_SVG,
                      imageAspectRatio: '4/3',
                      imageObjectFit: 'cover',
                      unitSold: 12,
                    };
                    updateContent({ catalogItems: [...items, nextItem] });
                    setEditingItemKey(`catalog:${nextItem.id}`);
                  }}
                  className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg bg-[#17243D] hover:bg-[#17243D]/90 text-white text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5 text-[#00C98A]" />
                  <span>Tambah Produk</span>
                </button>

                {items.map((item, idx) => (
                  <div
                    key={item.id}
                    onClick={() => setEditingItemKey(`catalog:${item.id}`)}
                    className="p-2 rounded-lg border border-[#DCE5EF] bg-white hover:border-[#00C98A] flex items-center gap-2 cursor-pointer transition-colors"
                  >
                    <div className="w-8 h-8 rounded border border-[#DCE5EF] bg-[#F0F5FA] overflow-hidden shrink-0">
                      <img
                        src={item.image || PRODUCT_CARD_SVG}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-[#17243D] truncate">
                        {item.title || `Produk #${idx + 1}`}
                      </div>
                      <div className="text-[11px] text-[#8FA4BF] truncate tabular-nums">
                        {item.price || 'Tanpa harga'} · {item.unitSold} terjual
                      </div>
                    </div>
                    <ItemOverflowMenu
                      onEdit={() => setEditingItemKey(`catalog:${item.id}`)}
                      onDuplicate={() => {
                        const dup: CatalogItem = {
                          ...item,
                          id: createId('item'),
                          title: `${item.title} Salinan`,
                        };
                        const copy = [...items];
                        copy.splice(idx + 1, 0, dup);
                        updateContent({ catalogItems: copy });
                      }}
                      onMoveUp={() => updateContent({ catalogItems: moveArrayItem(items, idx, -1) })}
                      onMoveDown={() => updateContent({ catalogItems: moveArrayItem(items, idx, 1) })}
                      disableMoveUp={idx === 0}
                      disableMoveDown={idx === items.length - 1}
                      onDelete={() => {
                        updateContent({
                          catalogItems: removeSelectedItemByIdOrIndex(items, item.id, idx),
                        });
                        if (editingItemKey === `catalog:${item.id}`) setEditingItemKey(null);
                      }}
                    />
                  </div>
                ))}
          </div>
        ),
      };
    }

    // --- SLIDE PRODUK F&B (HERO CAROUSEL) ---
    if (selectedBlock.type === 'fnb_hero_slider') {
      const items: FnbHeroSlideItem[] = c.fnbSliderItems ?? [];
      const updateSlideItem = (id: string, patch: Partial<FnbHeroSlideItem>) => {
        updateContent({
          fnbSliderItems: items.map((it) => (it.id === id ? { ...it, ...patch } : it)),
        });
      };

      const FNB_GRADIENT_PRESETS = [
        { name: 'Caramel', from: '#FF7C76', to: '#F8B088' },
        { name: 'Matcha', from: '#16A34A', to: '#A3E635' },
        { name: 'Espresso', from: '#3B2316', to: '#9A6343' },
        { name: 'Berry', from: '#E11D48', to: '#FB7185' },
        { name: 'Taro', from: '#7C3AED', to: '#C084FC' },
        { name: 'Ocean', from: '#0284C7', to: '#38BDF8' },
      ];

      if (editingItemKey?.startsWith('fhs:')) {
        const targetId = editingItemKey.slice('fhs:'.length);
        const item = items.find((it) => it.id === targetId);
        if (!item) return { badge: items.length, body: renderDrillHeader('Slide Produk F&B') };

        return {
          badge: items.length,
          body: (
            <div className="space-y-2.5">
              {renderDrillHeader(item.title || 'Detail Produk Slide', () =>
                updateContent({
                  fnbSliderItems: removeSelectedItemByIdOrIndex(items, item.id),
                })
              )}

              <MediaSourceInput
                label="Foto Produk PNG Transparan"
                value={item.image ?? ''}
                placeholder="Upload PNG / tempel URL foto produk"
                onChangeUrl={(url) => updateSlideItem(item.id, { image: url })}
                onUploadFile={(f) =>
                  handleCompressAndSet(
                    f,
                    { maxDimension: 900, quality: 0.92, format: 'png' },
                    (blk, url) => ({
                      ...blk,
                      content: {
                        ...blk.content,
                        fnbSliderItems: (blk.content.fnbSliderItems ?? []).map((it) =>
                          it.id === item.id ? { ...it, image: url } : it
                        ),
                      },
                    })
                  )
                }
                onClear={item.image ? () => updateSlideItem(item.id, { image: '' }) : undefined}
              />

              <div className="p-2 rounded-lg bg-[#ECFDF6] border border-[#00C98A]/35 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-[#0F5132]">
                    Foto Masih Ada Background Polos?
                  </span>
                </div>
                <button
                  type="button"
                  disabled={!item.image?.trim() || isRemovingBg}
                  onClick={() =>
                    handleRemoveSolidBg(item.image, (blk, transparentUrl) => ({
                      ...blk,
                      content: {
                        ...blk.content,
                        fnbSliderItems: (blk.content.fnbSliderItems ?? []).map((it) =>
                          it.id === item.id ? { ...it, image: transparentUrl } : it
                        ),
                      },
                    }))
                  }
                  className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#00C98A] hover:bg-[#00B078] disabled:bg-[#CBD5E1] text-white text-[11px] font-bold transition-colors cursor-pointer disabled:cursor-not-allowed"
                >
                  {isRemovingBg ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Menghapus Background...</span>
                    </>
                  ) : (
                    <>
                      <Wand2 className="w-3.5 h-3.5" />
                      <span>Hapus Background Polos → PNG</span>
                    </>
                  )}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                    Nama Produk
                  </label>
                  <input
                    type="text"
                    value={item.title}
                    onChange={(e) => updateSlideItem(item.id, { title: e.target.value })}
                    className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                    Harga
                  </label>
                  <input
                    type="text"
                    value={item.price}
                    placeholder="Rp 32.000"
                    onChange={(e) => updateSlideItem(item.id, { price: e.target.value })}
                    className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A] tabular-nums"
                  />
                </div>
              </div>

              {resolveProductElementsVisibility(c, 'fnb_hero_slider').category && (
                <div>
                  <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                    Kategori
                  </label>
                  <input
                    type="text"
                    value={item.category ?? ''}
                    placeholder="Kategori"
                    onChange={(e) => updateSlideItem(item.id, { category: e.target.value })}
                    className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                    Badge / Label
                  </label>
                  <input
                    type="text"
                    value={item.badge ?? ''}
                    placeholder="Best Seller"
                    onChange={(e) => updateSlideItem(item.id, { badge: e.target.value })}
                    className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                    Subjudul Singkat
                  </label>
                  <input
                    type="text"
                    value={item.subtitle ?? ''}
                    placeholder="Signature Iced Latte"
                    onChange={(e) => updateSlideItem(item.id, { subtitle: e.target.value })}
                    className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                  Deskripsi Detail (Saat Di-Expand)
                </label>
                <textarea
                  rows={2}
                  value={item.description ?? ''}
                  placeholder="Jelaskan cita rasa dan bahan utama minuman/makanan ini..."
                  onChange={(e) => updateSlideItem(item.id, { description: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A] resize-y"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                  Pilihan Varian (pisahkan dengan koma)
                </label>
                <input
                  type="text"
                  value={item.variants ?? ''}
                  placeholder="Regular, Large, Less Sugar"
                  onChange={(e) =>
                    updateSlideItem(item.id, {
                      variants: e.target.value,
                    })
                  }
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                />
              </div>

              <div className="p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-2">
                <div className="text-[11px] font-bold text-[#17243D]">
                  Warna Gradasi Lengkungan Produk Ini
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {FNB_GRADIENT_PRESETS.map((preset) => (
                    <button
                      key={preset.name}
                      type="button"
                      onClick={() =>
                        updateSlideItem(item.id, {
                          gradientFrom: preset.from,
                          gradientTo: preset.to,
                        })
                      }
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-white border border-[#DCE5EF] hover:border-[#00C98A] text-[11px] font-semibold text-[#17243D] cursor-pointer"
                    >
                      <span
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{
                          backgroundImage: `linear-gradient(135deg, ${preset.from}, ${preset.to})`,
                        }}
                      />
                      <span>{preset.name}</span>
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[11px] font-medium text-[#64748B] mb-1">
                      Gradasi Awal
                    </label>
                    <input
                      type="color"
                      value={item.gradientFrom || '#FF7C76'}
                      onChange={(e) => updateSlideItem(item.id, { gradientFrom: e.target.value })}
                      className="w-full h-7 rounded border border-[#DCE5EF] p-0.5 cursor-pointer bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-[#64748B] mb-1">
                      Gradasi Akhir
                    </label>
                    <input
                      type="color"
                      value={item.gradientTo || '#F8B088'}
                      onChange={(e) => updateSlideItem(item.id, { gradientTo: e.target.value })}
                      className="w-full h-7 rounded border border-[#DCE5EF] p-0.5 cursor-pointer bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-[#64748B] mb-1">
                      Warna Judul
                    </label>
                    <input
                      type="color"
                      value={item.titleColor || '#1E293B'}
                      onChange={(e) => updateSlideItem(item.id, { titleColor: e.target.value })}
                      className="w-full h-7 rounded border border-[#DCE5EF] p-0.5 cursor-pointer bg-white"
                    />
                  </div>
                </div>
              </div>
            </div>
          ),
        };
      }

      return {
        badge: items.length,
        body: (
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => {
                const palette = FNB_GRADIENT_PRESETS[items.length % FNB_GRADIENT_PRESETS.length];
                const nextItem: FnbHeroSlideItem = {
                  id: createId('fhs'),
                  title: `Menu Signature ${items.length + 1}`,
                  price: 'Rp 30.000',
                  subtitle: 'Minuman Favorit',
                  description: 'Racikan spesial dengan bahan pilihan segar.',
                  badge: 'Baru',
                  image: FNB_CUP_CARAMEL_SVG,
                  gradientFrom: palette.from,
                  gradientTo: palette.to,
                  titleColor: '#1E293B',
                  variants: 'Regular, Large, Less Sugar',
                };
                updateContent({ fnbSliderItems: [...items, nextItem] });
                setEditingItemKey(`fhs:${nextItem.id}`);
              }}
              className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg bg-[#17243D] text-white text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-[#00C98A]" />
              <span>Tambah Produk Slide</span>
            </button>

            {items.map((item, idx) => (
              <div
                key={item.id}
                onClick={() => setEditingItemKey(`fhs:${item.id}`)}
                className="p-2 rounded-lg border border-[#DCE5EF] bg-white hover:border-[#00C98A] flex items-center gap-2 cursor-pointer"
              >
                <div
                  style={{
                    backgroundImage: `linear-gradient(135deg, ${item.gradientFrom || '#FF7C76'}, ${item.gradientTo || '#F8B088'})`,
                  }}
                  className="w-9 h-9 rounded-lg border border-black/5 overflow-hidden shrink-0 flex items-center justify-center p-1"
                >
                  {item.image ? (
                    <img
                      src={item.image}
                      alt={item.title}
                      className="w-full h-full object-contain drop-shadow"
                    />
                  ) : (
                    <span className="text-[11px] font-bold text-white">F&B</span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-[#17243D] truncate">{item.title}</div>
                  <div className="text-[11px] text-[#8FA4BF] truncate tabular-nums">
                    {item.price}
                    {item.badge ? ` · ${item.badge}` : ''}
                  </div>
                </div>
                <ItemOverflowMenu
                  onEdit={() => setEditingItemKey(`fhs:${item.id}`)}
                  onDuplicate={() => {
                    const dup: FnbHeroSlideItem = {
                      ...item,
                      id: createId('fhs'),
                      title: `${item.title} Salinan`,
                    };
                    const copy = [...items];
                    copy.splice(idx + 1, 0, dup);
                    updateContent({ fnbSliderItems: copy });
                  }}
                  onMoveUp={() =>
                    updateContent({ fnbSliderItems: moveArrayItem(items, idx, -1) })
                  }
                  onMoveDown={() =>
                    updateContent({ fnbSliderItems: moveArrayItem(items, idx, 1) })
                  }
                  disableMoveUp={idx === 0}
                  disableMoveDown={idx === items.length - 1}
                  onDelete={() => {
                    updateContent({
                      fnbSliderItems: removeSelectedItemByIdOrIndex(items, item.id, idx),
                    });
                    if (editingItemKey === `fhs:${item.id}`) setEditingItemKey(null);
                  }}
                />
              </div>
            ))}
          </div>
        ),
      };
    }

    // --- SLIDE KULINER PUTAR (AMBIENT BLUR + SPIN-ARC ROTATIONAL SWIPE) ---
    if (selectedBlock.type === 'culinary_spin_slider') {
      const items: FnbHeroSlideItem[] = c.culinarySpinItems ?? [];
      const updateSpinItem = (id: string, patch: Partial<FnbHeroSlideItem>) => {
        updateContent({
          culinarySpinItems: items.map((it) => (it.id === id ? { ...it, ...patch } : it)),
        });
      };

      if (editingItemKey?.startsWith('css:')) {
        const targetId = editingItemKey.slice('css:'.length);
        const item = items.find((it) => it.id === targetId);
        if (!item) return { badge: items.length, body: renderDrillHeader('Slide Kuliner Putar') };

        return {
          badge: items.length,
          body: (
            <div className="space-y-2.5">
              {renderDrillHeader(item.title || 'Detail Menu Putar', () =>
                updateContent({
                  culinarySpinItems: removeSelectedItemByIdOrIndex(items, item.id),
                })
              )}

              <MediaSourceInput
                label="Foto Piring / Menu PNG (Top-Down)"
                value={item.image ?? ''}
                placeholder="Upload PNG piring transparan / URL"
                onChangeUrl={(url) => updateSpinItem(item.id, { image: url })}
                onUploadFile={(f) =>
                  handleCompressAndSet(
                    f,
                    { maxDimension: 900, quality: 0.92, format: 'png' },
                    (blk, url) => ({
                      ...blk,
                      content: {
                        ...blk.content,
                        culinarySpinItems: (blk.content.culinarySpinItems ?? []).map((it) =>
                          it.id === item.id ? { ...it, image: url } : it
                        ),
                      },
                    })
                  )
                }
                onClear={item.image ? () => updateSpinItem(item.id, { image: '' }) : undefined}
              />

              <div className="p-2 rounded-lg bg-[#ECFDF6] border border-[#00C98A]/35 space-y-1.5">
                <div className="text-[11px] font-bold text-[#0F5132]">
                  Foto Masih Ada Background Polos?
                </div>
                <button
                  type="button"
                  disabled={!item.image?.trim() || isRemovingBg}
                  onClick={() =>
                    handleRemoveSolidBg(item.image, (blk, transparentUrl) => ({
                      ...blk,
                      content: {
                        ...blk.content,
                        culinarySpinItems: (blk.content.culinarySpinItems ?? []).map((it) =>
                          it.id === item.id ? { ...it, image: transparentUrl } : it
                        ),
                      },
                    }))
                  }
                  className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#00C98A] hover:bg-[#00B078] disabled:bg-[#CBD5E1] text-white text-[11px] font-bold transition-colors cursor-pointer disabled:cursor-not-allowed"
                >
                  {isRemovingBg ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Menghapus Background...</span>
                    </>
                  ) : (
                    <>
                      <Wand2 className="w-3.5 h-3.5" />
                      <span>Hapus Background Polos → PNG</span>
                    </>
                  )}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                    Nama Hidangan
                  </label>
                  <input
                    type="text"
                    value={item.title}
                    onChange={(e) => updateSpinItem(item.id, { title: e.target.value })}
                    className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                    Harga
                  </label>
                  <input
                    type="text"
                    value={item.price}
                    placeholder="Rp 42.000"
                    onChange={(e) => updateSpinItem(item.id, { price: e.target.value })}
                    className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A] tabular-nums"
                  />
                </div>
              </div>

              {resolveProductElementsVisibility(c, 'culinary_spin_slider').category && (
                <div>
                  <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                    Kategori
                  </label>
                  <input
                    type="text"
                    value={item.category ?? ''}
                    placeholder="Kategori"
                    onChange={(e) => updateSpinItem(item.id, { category: e.target.value })}
                    className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                    Badge / Label
                  </label>
                  <input
                    type="text"
                    value={item.badge ?? ''}
                    placeholder="Chef Special"
                    onChange={(e) => updateSpinItem(item.id, { badge: e.target.value })}
                    className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                    Subjudul Singkat
                  </label>
                  <input
                    type="text"
                    value={item.subtitle ?? ''}
                    placeholder="Kuah Gurih & Pedas"
                    onChange={(e) => updateSpinItem(item.id, { subtitle: e.target.value })}
                    className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                  Deskripsi Menu
                </label>
                <textarea
                  rows={2}
                  value={item.description ?? ''}
                  placeholder="Jelaskan komposisi dan cita rasa hidangan..."
                  onChange={(e) => updateSpinItem(item.id, { description: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A] resize-y"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2">
                  <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                    Pilihan Varian (pisahkan koma)
                  </label>
                  <input
                    type="text"
                    value={item.variants ?? ''}
                    placeholder="Original, Pedas, Extra Topping"
                    onChange={(e) => updateSpinItem(item.id, { variants: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                    Warna Judul
                  </label>
                  <input
                    type="color"
                    value={item.titleColor || '#1E293B'}
                    onChange={(e) => updateSpinItem(item.id, { titleColor: e.target.value })}
                    className="w-full h-8 rounded border border-[#DCE5EF] p-0.5 cursor-pointer bg-white"
                  />
                </div>
              </div>
            </div>
          ),
        };
      }

      return {
        badge: items.length,
        body: (
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => {
                const nextItem: FnbHeroSlideItem = {
                  id: createId('css'),
                  title: `Hidangan Spesial ${items.length + 1}`,
                  price: 'Rp 45.000',
                  subtitle: 'Menu Signature Chef',
                  description: 'Disajikan hangat dengan bumbu rempah pilihan.',
                  badge: 'Favorit',
                  image: CULINARY_DISH_NOODLE_SVG,
                  gradientFrom: '#FFFFFF',
                  gradientTo: '#F8FAFC',
                  titleColor: '#1E293B',
                  variants: 'Original, Pedas, Extra Topping',
                };
                updateContent({ culinarySpinItems: [...items, nextItem] });
                setEditingItemKey(`css:${nextItem.id}`);
              }}
              className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg bg-[#17243D] text-white text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-[#00C98A]" />
              <span>Tambah Menu Putar</span>
            </button>

            {items.map((item, idx) => (
              <div
                key={item.id}
                onClick={() => setEditingItemKey(`css:${item.id}`)}
                className="p-2 rounded-lg border border-[#DCE5EF] bg-white hover:border-[#00C98A] flex items-center gap-2 cursor-pointer"
              >
                <div className="w-9 h-9 rounded-lg border border-[#DCE5EF] bg-[#F8FAFC] overflow-hidden shrink-0 flex items-center justify-center p-1">
                  {item.image ? (
                    <img
                      src={item.image}
                      alt={item.title}
                      className="w-full h-full object-contain drop-shadow"
                    />
                  ) : (
                    <span className="text-[11px] font-bold text-[#64748B]">PNG</span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-[#17243D] truncate">{item.title}</div>
                  <div className="text-[11px] text-[#8FA4BF] truncate tabular-nums">
                    {item.price}
                    {item.badge ? ` · ${item.badge}` : ''}
                  </div>
                </div>
                <ItemOverflowMenu
                  onEdit={() => setEditingItemKey(`css:${item.id}`)}
                  onDuplicate={() => {
                    const dup: FnbHeroSlideItem = {
                      ...item,
                      id: createId('css'),
                      title: `${item.title} Salinan`,
                    };
                    const copy = [...items];
                    copy.splice(idx + 1, 0, dup);
                    updateContent({ culinarySpinItems: copy });
                  }}
                  onMoveUp={() =>
                    updateContent({ culinarySpinItems: moveArrayItem(items, idx, -1) })
                  }
                  onMoveDown={() =>
                    updateContent({ culinarySpinItems: moveArrayItem(items, idx, 1) })
                  }
                  disableMoveUp={idx === 0}
                  disableMoveDown={idx === items.length - 1}
                  onDelete={() => {
                    updateContent({
                      culinarySpinItems: removeSelectedItemByIdOrIndex(items, item.id, idx),
                    });
                    if (editingItemKey === `css:${item.id}`) setEditingItemKey(null);
                  }}
                />
              </div>
            ))}
          </div>
        ),
      };
    }

    // --- STUDIO PRODUK MELAYANG (FULL-BLEED COLOR STUDIO + LEVITATING CORNER SWITCHER) ---
    if (selectedBlock.type === 'floating_product_studio') {
      const items: FnbHeroSlideItem[] = c.floatingStudioItems ?? [];
      const updateStudioItem = (id: string, patch: Partial<FnbHeroSlideItem>) => {
        updateContent({
          floatingStudioItems: items.map((it) => (it.id === id ? { ...it, ...patch } : it)),
        });
      };

      const STUDIO_COLOR_PRESETS = [
        { name: 'Slate Mist', from: '#A3A8B2', to: '#828894' },
        { name: 'Obsidian', from: '#3B3F46', to: '#23262B' },
        { name: 'Sunset', from: '#FF7048', to: '#F54B24' },
        { name: 'Crimson', from: '#B92C31', to: '#8F191E' },
        { name: 'Forest', from: '#2A6F56', to: '#184A38' },
        { name: 'Cobalt', from: '#3358B8', to: '#1E3A8A' },
      ];

      if (editingItemKey?.startsWith('fps:')) {
        const targetId = editingItemKey.slice('fps:'.length);
        const item = items.find((it) => it.id === targetId);
        if (!item) return { badge: items.length, body: renderDrillHeader('Studio Produk Melayang') };

        return {
          badge: items.length,
          body: (
            <div className="space-y-2.5">
              {renderDrillHeader(item.title || 'Detail Produk Studio', () =>
                updateContent({
                  floatingStudioItems: removeSelectedItemByIdOrIndex(items, item.id),
                })
              )}

              <MediaSourceInput
                label="Foto Produk Melayang PNG Transparan"
                value={item.image ?? ''}
                placeholder="Upload PNG produk transparan / URL"
                onChangeUrl={(url) => updateStudioItem(item.id, { image: url })}
                onUploadFile={(f) =>
                  handleCompressAndSet(
                    f,
                    { maxDimension: 900, quality: 0.92, format: 'png' },
                    (blk, url) => ({
                      ...blk,
                      content: {
                        ...blk.content,
                        floatingStudioItems: (blk.content.floatingStudioItems ?? []).map((it) =>
                          it.id === item.id ? { ...it, image: url } : it
                        ),
                      },
                    })
                  )
                }
                onClear={item.image ? () => updateStudioItem(item.id, { image: '' }) : undefined}
              />

              <div className="p-2 rounded-lg bg-[#ECFDF6] border border-[#00C98A]/35 space-y-1.5">
                <div className="text-[11px] font-bold text-[#0F5132]">
                  Foto Masih Ada Background Polos?
                </div>
                <button
                  type="button"
                  disabled={!item.image?.trim() || isRemovingBg}
                  onClick={() =>
                    handleRemoveSolidBg(item.image, (blk, transparentUrl) => ({
                      ...blk,
                      content: {
                        ...blk.content,
                        floatingStudioItems: (blk.content.floatingStudioItems ?? []).map((it) =>
                          it.id === item.id ? { ...it, image: transparentUrl } : it
                        ),
                      },
                    }))
                  }
                  className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#00C98A] hover:bg-[#00B078] disabled:bg-[#CBD5E1] text-white text-[11px] font-bold transition-colors cursor-pointer disabled:cursor-not-allowed"
                >
                  {isRemovingBg ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Menghapus Background...</span>
                    </>
                  ) : (
                    <>
                      <Wand2 className="w-3.5 h-3.5" />
                      <span>Hapus Background Polos → PNG</span>
                    </>
                  )}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                    Nama Produk / Varian
                  </label>
                  <input
                    type="text"
                    value={item.title}
                    onChange={(e) => updateStudioItem(item.id, { title: e.target.value })}
                    className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                    Harga
                  </label>
                  <input
                    type="text"
                    value={item.price}
                    placeholder="Rp 899.000"
                    onChange={(e) => updateStudioItem(item.id, { price: e.target.value })}
                    className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A] tabular-nums"
                  />
                </div>
              </div>

              {resolveProductElementsVisibility(c, 'floating_product_studio').category && (
                <div>
                  <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                    Kategori
                  </label>
                  <input
                    type="text"
                    value={item.category ?? ''}
                    placeholder="Kategori"
                    onChange={(e) => updateStudioItem(item.id, { category: e.target.value })}
                    className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                    Badge / Label
                  </label>
                  <input
                    type="text"
                    value={item.badge ?? ''}
                    placeholder="Limited Edition"
                    onChange={(e) => updateStudioItem(item.id, { badge: e.target.value })}
                    className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                    Subjudul Singkat
                  </label>
                  <input
                    type="text"
                    value={item.subtitle ?? ''}
                    placeholder="Bahan nyaman & tahan air"
                    onChange={(e) => updateStudioItem(item.id, { subtitle: e.target.value })}
                    className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                  Deskripsi Produk
                </label>
                <textarea
                  rows={2}
                  value={item.description ?? ''}
                  placeholder="Jelaskan material dan keunggulan produk..."
                  onChange={(e) => updateStudioItem(item.id, { description: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A] resize-y"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                  Pilihan Ukuran / Varian (pisahkan koma)
                </label>
                <input
                  type="text"
                  value={item.variants ?? ''}
                  placeholder="S, M, L, XL"
                  onChange={(e) => updateStudioItem(item.id, { variants: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                />
              </div>

              <div className="p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-2">
                <div className="text-[11px] font-bold text-[#17243D]">
                  Warna Latar Studio Produk Ini
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {STUDIO_COLOR_PRESETS.map((preset) => (
                    <button
                      key={preset.name}
                      type="button"
                      onClick={() =>
                        updateStudioItem(item.id, {
                          gradientFrom: preset.from,
                          gradientTo: preset.to,
                        })
                      }
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-white border border-[#DCE5EF] hover:border-[#00C98A] text-[11px] font-semibold text-[#17243D] cursor-pointer"
                    >
                      <span
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{
                          backgroundImage: `radial-gradient(circle, ${preset.from}, ${preset.to})`,
                        }}
                      />
                      <span>{preset.name}</span>
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-medium text-[#64748B] mb-1">
                      Spotlight Tengah
                    </label>
                    <input
                      type="color"
                      value={item.gradientFrom || '#A3A8B2'}
                      onChange={(e) => updateStudioItem(item.id, { gradientFrom: e.target.value })}
                      className="w-full h-7 rounded border border-[#DCE5EF] p-0.5 cursor-pointer bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-[#64748B] mb-1">
                      Latar Tepi Studio
                    </label>
                    <input
                      type="color"
                      value={item.gradientTo || '#828894'}
                      onChange={(e) => updateStudioItem(item.id, { gradientTo: e.target.value })}
                      className="w-full h-7 rounded border border-[#DCE5EF] p-0.5 cursor-pointer bg-white"
                    />
                  </div>
                </div>
              </div>
            </div>
          ),
        };
      }

      return {
        badge: items.length,
        body: (
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => {
                const palette = STUDIO_COLOR_PRESETS[items.length % STUDIO_COLOR_PRESETS.length];
                const nextItem: FnbHeroSlideItem = {
                  id: createId('fps'),
                  title: `Studio Koleksi ${items.length + 1}`,
                  price: 'Rp 899.000',
                  subtitle: 'Edisi Studio Terbaru',
                  description: 'Desain ergonomis dengan material premium tahan cuaca.',
                  badge: 'Baru',
                  image: STUDIO_JACKET_GREY_SVG,
                  gradientFrom: palette.from,
                  gradientTo: palette.to,
                  titleColor: '#FFFFFF',
                  variants: 'S, M, L, XL',
                };
                updateContent({ floatingStudioItems: [...items, nextItem] });
                setEditingItemKey(`fps:${nextItem.id}`);
              }}
              className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg bg-[#17243D] text-white text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-[#00C98A]" />
              <span>Tambah Produk Studio</span>
            </button>

            {items.map((item, idx) => (
              <div
                key={item.id}
                onClick={() => setEditingItemKey(`fps:${item.id}`)}
                className="p-2 rounded-lg border border-[#DCE5EF] bg-white hover:border-[#00C98A] flex items-center gap-2 cursor-pointer"
              >
                <div
                  style={{
                    backgroundImage: `radial-gradient(circle, ${item.gradientFrom || '#A3A8B2'}, ${item.gradientTo || '#828894'})`,
                  }}
                  className="w-9 h-9 rounded-lg border border-black/10 overflow-hidden shrink-0 flex items-center justify-center p-1"
                >
                  {item.image ? (
                    <img
                      src={item.image}
                      alt={item.title}
                      className="w-full h-full object-contain drop-shadow"
                    />
                  ) : (
                    <span className="text-[11px] font-bold text-white">PNG</span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-[#17243D] truncate">{item.title}</div>
                  <div className="text-[11px] text-[#8FA4BF] truncate tabular-nums">
                    {item.price}
                    {item.badge ? ` · ${item.badge}` : ''}
                  </div>
                </div>
                <ItemOverflowMenu
                  onEdit={() => setEditingItemKey(`fps:${item.id}`)}
                  onDuplicate={() => {
                    const dup: FnbHeroSlideItem = {
                      ...item,
                      id: createId('fps'),
                      title: `${item.title} Salinan`,
                    };
                    const copy = [...items];
                    copy.splice(idx + 1, 0, dup);
                    updateContent({ floatingStudioItems: copy });
                  }}
                  onMoveUp={() =>
                    updateContent({ floatingStudioItems: moveArrayItem(items, idx, -1) })
                  }
                  onMoveDown={() =>
                    updateContent({ floatingStudioItems: moveArrayItem(items, idx, 1) })
                  }
                  disableMoveUp={idx === 0}
                  disableMoveDown={idx === items.length - 1}
                  onDelete={() => {
                    updateContent({
                      floatingStudioItems: removeSelectedItemByIdOrIndex(items, item.id, idx),
                    });
                    if (editingItemKey === `fps:${item.id}`) setEditingItemKey(null);
                  }}
                />
              </div>
            ))}
          </div>
        ),
      };
    }

    // --- INTERACTIVE BOX SHOWCASE ---
    if (selectedBlock.type === 'interactive_box_showcase') {
      const items: InteractiveBoxItem[] = c.boxShowcaseItems ?? [];
      const slideMode = c.boxShowcaseSlideMode === 'auto' ? 'auto' : 'manual';
      const boxColor = c.boxShowcaseColor || '#F46A1F';
      const BOX_COLOR_PRESETS = [
        { hex: '#F46A1F', label: 'Oranye Klasik' },
        { hex: '#DC2626', label: 'Merah' },
        { hex: '#2563EB', label: 'Biru' },
        { hex: '#059669', label: 'Hijau' },
        { hex: '#1F2937', label: 'Hitam' },
        { hex: '#D97706', label: 'Amber' },
      ];

      const updateBoxItem = (id: string, patch: Partial<InteractiveBoxItem>) => {
        updateContent({
          boxShowcaseItems: items.map((it) => (it.id === id ? { ...it, ...patch } : it)),
        });
      };

      if (editingItemKey?.startsWith('ibs:')) {
        const targetId = editingItemKey.slice('ibs:'.length);
        const item = items.find((it) => it.id === targetId);
        if (!item) return { badge: items.length, body: renderDrillHeader('Box Produk') };
        return {
          badge: items.length,
          body: (
            <div className="space-y-2.5">
              {renderDrillHeader(
                item.title || 'Detail Box Produk',
                items.length > 1
                  ? () => {
                      updateContent({
                        boxShowcaseItems: removeSelectedItemByIdOrIndex(items, item.id),
                      });
                      setEditingItemKey(null);
                    }
                  : undefined
              )}
              <MediaSourceInput
                label="Foto Produk di Dalam Box (PNG / Foto)"
                value={item.image ?? ''}
                placeholder="https://... atau upload foto produk"
                onChangeUrl={(url) => updateBoxItem(item.id, { image: url })}
                onUploadFile={(f) =>
                  handleCompressAndSet(f, { maxDimension: 720, quality: 0.88 }, (blk, url) => ({
                    ...blk,
                    content: {
                      ...blk.content,
                      boxShowcaseItems: (blk.content.boxShowcaseItems ?? []).map((it) =>
                        it.id === item.id ? { ...it, image: url } : it
                      ),
                    },
                  }))
                }
                onClear={item.image ? () => updateBoxItem(item.id, { image: '' }) : undefined}
              />
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                    Nama Produk
                  </label>
                  <input
                    type="text"
                    value={item.title}
                    onChange={(e) => updateBoxItem(item.id, { title: e.target.value })}
                    className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                    Harga
                  </label>
                  <input
                    type="text"
                    value={item.price}
                    onChange={(e) => updateBoxItem(item.id, { price: e.target.value })}
                    className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white tabular-nums"
                  />
                </div>
                {resolveProductElementsVisibility(c, 'interactive_box_showcase').category && (
                  <div>
                    <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                      Kategori
                    </label>
                    <input
                      type="text"
                      value={item.category ?? ''}
                      placeholder="Kategori"
                      onChange={(e) => updateBoxItem(item.id, { category: e.target.value })}
                      className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white"
                    />
                  </div>
                )}
                <div>
                  <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                    Rating
                  </label>
                  <input
                    type="text"
                    value={item.rating ?? ''}
                    placeholder="4.5"
                    onChange={(e) => updateBoxItem(item.id, { rating: e.target.value })}
                    className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white tabular-nums"
                  />
                </div>
              </div>
              <div className="p-2 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-[#17243D]">
                    Warna Khusus Box Ini
                  </span>
                  {item.boxColorOverride && (
                    <button
                      type="button"
                      onClick={() => updateBoxItem(item.id, { boxColorOverride: undefined })}
                      className="text-[11px] font-semibold text-[#00A872] hover:underline cursor-pointer"
                    >
                      Ikut Warna Utama
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={item.boxColorOverride || boxColor}
                    onChange={(e) => updateBoxItem(item.id, { boxColorOverride: e.target.value })}
                    className="w-9 h-7 rounded border border-[#DCE5EF] p-0.5 cursor-pointer bg-white"
                  />
                  <span className="text-[11px] text-[#51637D] font-mono">
                    {item.boxColorOverride || `${boxColor} (Utama)`}
                  </span>
                </div>
              </div>
              <div className="p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-[#17243D]">
                    Foto / Cover Tutup Box (Opsional per Box)
                  </span>
                  {(item.lidLogoImage || c.boxShowcaseLidLogoImage) && (
                    <button
                      type="button"
                      onClick={() =>
                        updateBoxItem(item.id, {
                          lidLogoPadding: 0,
                          lidLogoSize: 100,
                          lidLogoFit: 'cover',
                        })
                      }
                      className="text-[11px] font-bold text-[#00A872] hover:underline cursor-pointer shrink-0"
                    >
                      Penuh (0px)
                    </button>
                  )}
                </div>
                <MediaSourceInput
                  label="Foto / Logo Tutup Box"
                  value={item.lidLogoImage ?? ''}
                  placeholder="Kosongkan untuk pakai foto tutup global"
                  onChangeUrl={(url) => updateBoxItem(item.id, { lidLogoImage: url })}
                  onUploadFile={(f) =>
                    handleCompressAndSet(f, { maxDimension: 512, quality: 0.9 }, (blk, url) => ({
                      ...blk,
                      content: {
                        ...blk.content,
                        boxShowcaseItems: (blk.content.boxShowcaseItems ?? []).map((it) =>
                          it.id === item.id ? { ...it, lidLogoImage: url } : it
                        ),
                      },
                    }))
                  }
                  onClear={
                    item.lidLogoImage ? () => updateBoxItem(item.id, { lidLogoImage: '' }) : undefined
                  }
                />
                {(item.lidLogoImage || c.boxShowcaseLidLogoImage) && (
                  <div className="space-y-2 pt-1.5 border-t border-[#DCE5EF]">
                    <div>
                      <div className="flex items-center justify-between text-[11px] font-semibold text-[#51637D] mb-0.5">
                        <span>Jarak Tepi Tutup (0px = Penuh)</span>
                        <span className="tabular-nums">
                          {item.lidLogoPadding ?? c.boxShowcaseLidLogoPadding ?? 12}px
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={48}
                        step={1}
                        value={item.lidLogoPadding ?? c.boxShowcaseLidLogoPadding ?? 12}
                        onChange={(e) =>
                          updateBoxItem(item.id, { lidLogoPadding: Number(e.target.value) })
                        }
                        className="w-full accent-[#00C98A]"
                      />
                    </div>
                    <div>
                      <div className="flex items-center justify-between text-[11px] font-semibold text-[#51637D] mb-0.5">
                        <span>Ukuran Gambar dalam Tutup</span>
                        <span className="tabular-nums">
                          {item.lidLogoSize ?? c.boxShowcaseLidLogoSize ?? 44}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={10}
                        max={100}
                        step={2}
                        value={item.lidLogoSize ?? c.boxShowcaseLidLogoSize ?? 44}
                        onChange={(e) =>
                          updateBoxItem(item.id, { lidLogoSize: Number(e.target.value) })
                        }
                        className="w-full accent-[#00C98A]"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {(
                        [
                          { id: 'contain', label: 'Utuh (Contain)' },
                          { id: 'cover', label: 'Penuhi (Cover)' },
                        ] as const
                      ).map((opt) => {
                        const activeFit = item.lidLogoFit ?? c.boxShowcaseLidLogoFit ?? 'contain';
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => updateBoxItem(item.id, { lidLogoFit: opt.id })}
                            className={`py-1 px-2 rounded-lg text-[11px] font-bold border cursor-pointer transition-colors ${
                              activeFit === opt.id
                                ? 'bg-[#17243D] text-white border-[#17243D]'
                                : 'bg-white text-[#51637D] border-[#DCE5EF] hover:border-[#00C98A]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                    {(item.lidLogoPadding !== undefined ||
                      item.lidLogoSize !== undefined ||
                      item.lidLogoFit !== undefined) && (
                      <button
                        type="button"
                        onClick={() =>
                          updateBoxItem(item.id, {
                            lidLogoPadding: undefined,
                            lidLogoSize: undefined,
                            lidLogoFit: undefined,
                          })
                        }
                        className="w-full py-1 px-2 rounded-lg border border-[#DCE5EF] bg-white text-[11px] font-semibold text-[#51637D] hover:border-[#00C98A] hover:text-[#17243D] cursor-pointer"
                      >
                        Ikuti Pengaturan Tutup Global
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          ),
        };
      }

      return {
        badge: items.length,
        body: (
          <div className="space-y-2.5">
            {/* Quick Controls: Mode Slide & Warna Box */}
            <div className="p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-2">
              <div>
                <div className="text-[11px] font-bold text-[#17243D] mb-1">Mode Slide</div>
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      { id: 'manual', label: 'Manual Slide' },
                      { id: 'auto', label: 'Auto Slide' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateContent({ boxShowcaseSlideMode: opt.id })}
                      className={`py-1.5 px-2 rounded-md text-[11px] font-bold border transition-colors cursor-pointer ${
                        slideMode === opt.id
                          ? 'bg-[#17243D] text-white border-[#17243D]'
                          : 'bg-white text-[#51637D] border-[#DCE5EF] hover:border-[#00C98A]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[11px] font-bold text-[#17243D]">Warna Box</span>
                  <span className="text-[11px] font-mono text-[#51637D]">{boxColor}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <input
                    type="color"
                    value={boxColor}
                    onChange={(e) => updateContent({ boxShowcaseColor: e.target.value })}
                    className="w-8 h-7 rounded border border-[#DCE5EF] p-0.5 cursor-pointer bg-white shrink-0"
                  />
                  <div className="flex items-center gap-1 flex-1 justify-end">
                    {BOX_COLOR_PRESETS.map((preset) => (
                      <button
                        key={preset.hex}
                        type="button"
                        title={preset.label}
                        onClick={() => updateContent({ boxShowcaseColor: preset.hex })}
                        style={{ backgroundColor: preset.hex }}
                        className={`w-6 h-6 rounded-full border-2 cursor-pointer transition-transform hover:scale-105 ${
                          boxColor.toLowerCase() === preset.hex.toLowerCase()
                            ? 'border-[#17243D] scale-105'
                            : 'border-white shadow-2xs'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                const nextItem: InteractiveBoxItem = {
                  id: createId('ibs_it'),
                  category: 'PRODUK PILIHAN',
                  title: `Produk Baru #${items.length + 1}`,
                  price: 'Rp 299.000',
                  rating: '4.7',
                  image: BOX_SHOE_PRESTO_SVG,
                  variants: '40, 41, 42, 43, 44',
                };
                updateContent({ boxShowcaseItems: [...items, nextItem] });
                setEditingItemKey(`ibs:${nextItem.id}`);
              }}
              className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg bg-[#17243D] text-white text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-[#00C98A]" />
              <span>Tambah Box ({items.length})</span>
            </button>

            {items.map((item, idx) => (
              <div
                key={item.id}
                onClick={() => setEditingItemKey(`ibs:${item.id}`)}
                className="p-2 rounded-lg border border-[#DCE5EF] bg-white hover:border-[#00C98A] flex items-center gap-2 cursor-pointer"
              >
                <div
                  style={{
                    borderColor: item.boxColorOverride || boxColor,
                    backgroundColor: '#E5CAAA',
                  }}
                  className="w-10 h-9 rounded-md border-2 overflow-hidden shrink-0 flex items-center justify-center p-1"
                >
                  {item.image ? (
                    <img
                      src={item.image}
                      alt={item.title}
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <span className="text-[11px] font-bold text-[#7C5B3A]">BOX</span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-[#17243D] truncate">{item.title}</div>
                  <div className="text-[11px] text-[#8FA4BF] truncate tabular-nums">
                    {item.price}
                    {item.rating ? ` · ★ ${item.rating}` : ''}
                  </div>
                </div>
                <ItemOverflowMenu
                  onEdit={() => setEditingItemKey(`ibs:${item.id}`)}
                  onDuplicate={() => {
                    const dup: InteractiveBoxItem = {
                      ...item,
                      id: createId('ibs_it'),
                      title: `${item.title} Salinan`,
                    };
                    const copy = [...items];
                    copy.splice(idx + 1, 0, dup);
                    updateContent({ boxShowcaseItems: copy });
                  }}
                  onMoveUp={() =>
                    updateContent({ boxShowcaseItems: moveArrayItem(items, idx, -1) })
                  }
                  onMoveDown={() =>
                    updateContent({ boxShowcaseItems: moveArrayItem(items, idx, 1) })
                  }
                  disableMoveUp={idx === 0}
                  disableMoveDown={idx === items.length - 1}
                  onDelete={() => {
                    if (items.length <= 1) return;
                    updateContent({
                      boxShowcaseItems: removeSelectedItemByIdOrIndex(items, item.id, idx),
                    });
                    if (editingItemKey === `ibs:${item.id}`) setEditingItemKey(null);
                  }}
                />
              </div>
            ))}
          </div>
        ),
      };
    }

    // --- ORBIT MENU SHOWCASE (CIRCULAR ORBIT CAROUSEL) ---
    if (selectedBlock.type === 'orbit_menu_showcase') {
      const items: OrbitMenuItem[] = c.orbitMenuItems ?? [];
      const accentCol = c.orbitMenuAccentColor || '#E16B8C';

      const updateOrbitItem = (id: string, patch: Partial<OrbitMenuItem>) => {
        updateContent({
          orbitMenuItems: items.map((it) => (it.id === id ? { ...it, ...patch } : it)),
        });
      };

      if (editingItemKey?.startsWith('oms:')) {
        const targetId = editingItemKey.slice('oms:'.length);
        const item = items.find((it) => it.id === targetId);
        if (!item) return { badge: items.length, body: renderDrillHeader('Menu Orbit') };
        return {
          badge: items.length,
          body: (
            <div className="space-y-2.5">
              {renderDrillHeader(
                item.title || 'Detail Menu Orbit',
                items.length > 1
                  ? () => {
                      updateContent({
                        orbitMenuItems: removeSelectedItemByIdOrIndex(items, item.id),
                      });
                      setEditingItemKey(null);
                    }
                  : undefined
              )}
              <MediaSourceInput
                label="Foto Piring / Menu (Disarankan PNG / Bulat)"
                value={item.image ?? ''}
                placeholder="https://... atau upload foto menu"
                onChangeUrl={(url) => updateOrbitItem(item.id, { image: url })}
                onUploadFile={(f) =>
                  handleCompressAndSet(f, { maxDimension: 720, quality: 0.88 }, (blk, url) => ({
                    ...blk,
                    content: {
                      ...blk.content,
                      orbitMenuItems: (blk.content.orbitMenuItems ?? []).map((it) =>
                        it.id === item.id ? { ...it, image: url } : it
                      ),
                    },
                  }))
                }
                onClear={item.image ? () => updateOrbitItem(item.id, { image: '' }) : undefined}
              />
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                    Nama Menu
                  </label>
                  <input
                    type="text"
                    value={item.title}
                    onChange={(e) => updateOrbitItem(item.id, { title: e.target.value })}
                    className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                    Harga
                  </label>
                  <input
                    type="text"
                    value={item.price}
                    onChange={(e) => updateOrbitItem(item.id, { price: e.target.value })}
                    className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white tabular-nums"
                  />
                </div>
                {resolveProductElementsVisibility(c, 'orbit_menu_showcase').category && (
                  <div>
                    <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                      Kategori
                    </label>
                    <input
                      type="text"
                      value={item.category ?? ''}
                      placeholder="Kategori"
                      onChange={(e) => updateOrbitItem(item.id, { category: e.target.value })}
                      className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white"
                    />
                  </div>
                )}
                <div>
                  <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                    Badge / Label
                  </label>
                  <input
                    type="text"
                    value={item.badge ?? ''}
                    placeholder="Terlaris"
                    onChange={(e) => updateOrbitItem(item.id, { badge: e.target.value })}
                    className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                  Deskripsi Singkat
                </label>
                <textarea
                  rows={2}
                  value={item.description ?? ''}
                  placeholder="Tulis deskripsi singkat menu..."
                  onChange={(e) => updateOrbitItem(item.id, { description: e.target.value })}
                  className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white resize-y outline-none focus:border-[#00C98A]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                  Varian / Pilihan (pisahkan koma)
                </label>
                <input
                  type="text"
                  value={item.variants ?? ''}
                  placeholder="Contoh: Regular, Large, Extra Sauce"
                  onChange={(e) => updateOrbitItem(item.id, { variants: e.target.value })}
                  className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                />
              </div>
            </div>
          ),
        };
      }

      return {
        badge: items.length,
        body: (
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => {
                const sample =
                  DEFAULT_ORBIT_MENU_ITEMS[items.length % DEFAULT_ORBIT_MENU_ITEMS.length];
                const nextItem: OrbitMenuItem = {
                  id: createId('om_it'),
                  category: sample?.category || 'MENU SPESIAL',
                  title: `Menu Orbit #${items.length + 1}`,
                  price: 'Rp 48.000',
                  badge: 'Baru',
                  description: sample?.description || 'Deskripsi singkat menu pilihan.',
                  image: sample?.image || CULINARY_DISH_NOODLE_SVG,
                  variants: 'Regular, Large',
                  accentColor: accentCol,
                };
                updateContent({ orbitMenuItems: [...items, nextItem] });
                setEditingItemKey(`oms:${nextItem.id}`);
              }}
              className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg bg-[#17243D] text-white text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-[#00C98A]" />
              <span>Tambah Menu ({items.length})</span>
            </button>

            {items.map((item, idx) => (
              <div
                key={item.id}
                onClick={() => setEditingItemKey(`oms:${item.id}`)}
                className="p-2 rounded-lg border border-[#DCE5EF] bg-white hover:border-[#00C98A] flex items-center gap-2 cursor-pointer"
              >
                <div
                  style={{ backgroundColor: c.orbitMenuBackdropColor || '#FBEAE0' }}
                  className="w-10 h-10 rounded-full border border-[#DCE5EF] overflow-hidden shrink-0 flex items-center justify-center p-0.5"
                >
                  {item.image ? (
                    <img
                      src={item.image}
                      alt={item.title}
                      className="w-full h-full object-contain rounded-full"
                    />
                  ) : (
                    <span className="text-[10px] font-bold text-[#64748B]">MENU</span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-[#17243D] truncate">{item.title}</div>
                  <div className="text-[11px] text-[#8FA4BF] truncate tabular-nums">
                    {item.price}
                    {item.badge ? ` · ${item.badge}` : ''}
                  </div>
                </div>
                <ItemOverflowMenu
                  onEdit={() => setEditingItemKey(`oms:${item.id}`)}
                  onDuplicate={() => {
                    const dup: OrbitMenuItem = {
                      ...item,
                      id: createId('om_it'),
                      title: `${item.title} Salinan`,
                    };
                    const copy = [...items];
                    copy.splice(idx + 1, 0, dup);
                    updateContent({ orbitMenuItems: copy });
                  }}
                  onMoveUp={() =>
                    updateContent({ orbitMenuItems: moveArrayItem(items, idx, -1) })
                  }
                  onMoveDown={() =>
                    updateContent({ orbitMenuItems: moveArrayItem(items, idx, 1) })
                  }
                  disableMoveUp={idx === 0}
                  disableMoveDown={idx === items.length - 1}
                  onDelete={() => {
                    if (items.length <= 1) return;
                    updateContent({
                      orbitMenuItems: removeSelectedItemByIdOrIndex(items, item.id, idx),
                    });
                    if (editingItemKey === `oms:${item.id}`) setEditingItemKey(null);
                  }}
                />
              </div>
            ))}
          </div>
        ),
      };
    }

    // --- ANIMATED PRODUCT BOX REVEAL ---
    if (selectedBlock.type === 'product_box_reveal') {
      const items: ProductBoxRevealItem[] = c.boxRevealItems ?? [];
      const boxColor = c.boxRevealColor || '#5C3626';
      const WOOD_PRESETS = [
        { hex: '#5C3626', label: 'Walnut' },
        { hex: '#4A3F36', label: 'Espresso' },
        { hex: '#A9866A', label: 'Teak' },
        { hex: '#2D2927', label: 'Ebony' },
        { hex: '#6E2C22', label: 'Mahogany' },
        { hex: '#C2A88D', label: 'Natural Oak' },
      ];

      const updateRevealItem = (id: string, patch: Partial<ProductBoxRevealItem>) => {
        updateContent({
          boxRevealItems: items.map((it) => (it.id === id ? { ...it, ...patch } : it)),
        });
      };

      const duplicateRevealItem = (
        source: ProductBoxRevealItem,
        atIndex?: number,
        openAfter = false
      ) => {
        const baseTitle = (source.title || 'Produk Kotak')
          .replace(/\s*\(Salinan(?:\s+\d+)?\)$/i, '')
          .trim();
        const cloned: ProductBoxRevealItem = {
          ...source,
          id: createId('pbr_it'),
          title: `${baseTitle} (Salinan)`,
        };
        const nextList = [...items];
        const insertAt =
          typeof atIndex === 'number' && atIndex >= 0 && atIndex < nextList.length
            ? atIndex + 1
            : nextList.length;
        nextList.splice(insertAt, 0, cloned);
        updateContent({ boxRevealItems: nextList });
        if (openAfter) {
          setEditingItemKey(`pbr:${cloned.id}`);
        }
      };

      if (editingItemKey?.startsWith('pbr:')) {
        const targetId = editingItemKey.slice('pbr:'.length);
        const itemIdx = items.findIndex((it) => it.id === targetId);
        const item = itemIdx >= 0 ? items[itemIdx] : undefined;
        if (!item) return { badge: items.length, body: renderDrillHeader('Kotak Produk') };
        return {
          badge: items.length,
          body: (
            <div className="space-y-2.5">
              {renderDrillHeader(
                item.title || 'Kotak Produk',
                items.length > 1
                  ? () => {
                      updateContent({
                        boxRevealItems: removeSelectedItemByIdOrIndex(items, item.id),
                      });
                      setEditingItemKey(null);
                    }
                  : undefined
              )}
              <button
                type="button"
                onClick={() => duplicateRevealItem(item, itemIdx, true)}
                className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-lg border border-[#00C98A]/40 bg-[#ECFDF6] text-[11px] font-bold text-[#008A5E] hover:bg-[#D8FAEC] transition-colors cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                Duplikat Kotak &amp; Foto Produk
              </button>
              <MediaSourceInput
                label="Foto Produk"
                value={item.image ?? ''}
                placeholder="Upload atau tempel URL foto produk"
                onChangeUrl={(url) => updateRevealItem(item.id, { image: url })}
                onUploadFile={(f) =>
                  handleCompressAndSet(f, { maxDimension: 720, quality: 0.88 }, (blk, url) => ({
                    ...blk,
                    content: {
                      ...blk.content,
                      boxRevealItems: (blk.content.boxRevealItems ?? []).map((it) =>
                        it.id === item.id ? { ...it, image: url } : it
                      ),
                    },
                  }))
                }
                onClear={item.image ? () => updateRevealItem(item.id, { image: '' }) : undefined}
              />
              {item.image && (
                <button
                  type="button"
                  onClick={() => updateRevealItem(item.id, { image: '' })}
                  className="w-full py-1.5 px-2.5 rounded-lg border border-rose-200 bg-rose-50 text-[11px] font-semibold text-rose-700 hover:bg-rose-100 transition-colors cursor-pointer"
                >
                  Hapus Foto
                </button>
              )}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                    Nama Produk
                  </label>
                  <input
                    type="text"
                    value={item.title}
                    onChange={(e) => updateRevealItem(item.id, { title: e.target.value })}
                    className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                    Harga
                  </label>
                  <input
                    type="text"
                    value={item.price}
                    onChange={(e) => updateRevealItem(item.id, { price: e.target.value })}
                    className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white tabular-nums"
                  />
                </div>
              </div>
              {resolveProductElementsVisibility(c, 'product_box_reveal').category && (
                <div>
                  <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                    Kategori
                  </label>
                  <input
                    type="text"
                    value={item.category ?? ''}
                    placeholder="Kategori"
                    onChange={(e) => updateRevealItem(item.id, { category: e.target.value })}
                    className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white"
                  />
                </div>
              )}
              <div>
                <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                  Deskripsi Produk
                </label>
                <textarea
                  rows={2}
                  value={item.description ?? ''}
                  placeholder="Tulis deskripsi singkat produk..."
                  onChange={(e) => updateRevealItem(item.id, { description: e.target.value })}
                  className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white resize-y outline-none focus:border-[#00C98A]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                  Varian Produk (pisahkan dengan koma)
                </label>
                <input
                  type="text"
                  value={item.variants ?? ''}
                  placeholder="Contoh: 38mm, 40mm, 42mm"
                  onChange={(e) => updateRevealItem(item.id, { variants: e.target.value })}
                  className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                />
              </div>
              <div className="p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-[#17243D]">
                    Logo / Gambar Tutup Kotak (Opsional per Kotak)
                  </span>
                  {(item.lidLogoImage || c.boxRevealLidLogoImage) && (
                    <button
                      type="button"
                      onClick={() =>
                        updateRevealItem(item.id, {
                          lidLogoPadding: 0,
                          lidLogoSize: 100,
                          lidLogoFit: 'cover',
                        })
                      }
                      className="text-[11px] font-bold text-[#00A872] hover:underline cursor-pointer shrink-0"
                    >
                      Penuh (0px)
                    </button>
                  )}
                </div>
                <MediaSourceInput
                  label="Foto / Logo Tutup Kotak"
                  value={item.lidLogoImage ?? ''}
                  placeholder="Kosongkan untuk pakai logo tutup global"
                  onChangeUrl={(url) => updateRevealItem(item.id, { lidLogoImage: url })}
                  onUploadFile={(f) =>
                    handleCompressAndSet(f, { maxDimension: 512, quality: 0.9 }, (blk, url) => ({
                      ...blk,
                      content: {
                        ...blk.content,
                        boxRevealItems: (blk.content.boxRevealItems ?? []).map((it) =>
                          it.id === item.id ? { ...it, lidLogoImage: url } : it
                        ),
                      },
                    }))
                  }
                  onClear={
                    item.lidLogoImage
                      ? () => updateRevealItem(item.id, { lidLogoImage: '' })
                      : undefined
                  }
                />
                {(item.lidLogoImage || c.boxRevealLidLogoImage) && (
                  <div className="space-y-2 pt-1.5 border-t border-[#DCE5EF]">
                    <div>
                      <div className="flex items-center justify-between text-[11px] font-semibold text-[#51637D] mb-0.5">
                        <span>Jarak Tepi Tutup (0px = Penuh)</span>
                        <span className="tabular-nums">
                          {item.lidLogoPadding ?? c.boxRevealLidLogoPadding ?? 12}px
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={48}
                        step={1}
                        value={item.lidLogoPadding ?? c.boxRevealLidLogoPadding ?? 12}
                        onChange={(e) =>
                          updateRevealItem(item.id, { lidLogoPadding: Number(e.target.value) })
                        }
                        className="w-full accent-[#00C98A]"
                      />
                    </div>
                    <div>
                      <div className="flex items-center justify-between text-[11px] font-semibold text-[#51637D] mb-0.5">
                        <span>Ukuran Gambar dalam Tutup</span>
                        <span className="tabular-nums">
                          {item.lidLogoSize ?? c.boxRevealLidLogoSize ?? 44}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={10}
                        max={100}
                        step={2}
                        value={item.lidLogoSize ?? c.boxRevealLidLogoSize ?? 44}
                        onChange={(e) =>
                          updateRevealItem(item.id, { lidLogoSize: Number(e.target.value) })
                        }
                        className="w-full accent-[#00C98A]"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {(
                        [
                          { id: 'contain', label: 'Utuh (Contain)' },
                          { id: 'cover', label: 'Penuhi (Cover)' },
                        ] as const
                      ).map((opt) => {
                        const activeFit = item.lidLogoFit ?? c.boxRevealLidLogoFit ?? 'contain';
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => updateRevealItem(item.id, { lidLogoFit: opt.id })}
                            className={`py-1 px-2 rounded-lg text-[11px] font-bold border cursor-pointer transition-colors ${
                              activeFit === opt.id
                                ? 'bg-[#17243D] text-white border-[#17243D]'
                                : 'bg-white text-[#51637D] border-[#DCE5EF] hover:border-[#00C98A]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                    {(item.lidLogoPadding !== undefined ||
                      item.lidLogoSize !== undefined ||
                      item.lidLogoFit !== undefined) && (
                      <button
                        type="button"
                        onClick={() =>
                          updateRevealItem(item.id, {
                            lidLogoPadding: undefined,
                            lidLogoSize: undefined,
                            lidLogoFit: undefined,
                          })
                        }
                        className="text-[11px] font-semibold text-[#00A872] hover:underline cursor-pointer"
                      >
                        Ikuti Pengaturan Global Tutup
                      </button>
                    )}
                  </div>
                )}
              </div>
              <div className="p-2 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-[#17243D]">
                    Bentuk Box (Opsional per Kotak)
                  </span>
                  {item.boxShapeOverride && (
                    <button
                      type="button"
                      onClick={() => updateRevealItem(item.id, { boxShapeOverride: undefined })}
                      className="text-[11px] font-semibold text-[#00A872] hover:underline cursor-pointer"
                    >
                      Ikuti Global
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'square', label: 'Kotak' },
                      { id: 'rounded', label: 'Melengkung' },
                      { id: 'circle', label: 'Bulat' },
                    ] as const
                  ).map((opt) => {
                    const effectiveShape =
                      item.boxShapeOverride || c.boxRevealBoxShape || 'square';
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => updateRevealItem(item.id, { boxShapeOverride: opt.id })}
                        className={`py-1 px-2 rounded-lg text-[11px] font-bold border cursor-pointer transition-colors ${
                          effectiveShape === opt.id
                            ? 'bg-[#17243D] text-white border-[#17243D]'
                            : 'bg-white text-[#51637D] border-[#DCE5EF] hover:border-[#00C98A]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="p-2 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-[#17243D]">Warna Kotak</span>
                  {item.boxColorOverride && (
                    <button
                      type="button"
                      onClick={() => updateRevealItem(item.id, { boxColorOverride: undefined })}
                      className="text-[11px] font-semibold text-[#00A872] hover:underline cursor-pointer"
                    >
                      Reset
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-6 gap-1.5">
                  {WOOD_PRESETS.map((p) => (
                    <button
                      key={p.hex}
                      type="button"
                      title={p.label}
                      onClick={() => updateRevealItem(item.id, { boxColorOverride: p.hex })}
                      style={{ backgroundColor: p.hex }}
                      className={`h-6 rounded-md border-2 cursor-pointer transition-transform hover:scale-105 ${
                        (item.boxColorOverride || boxColor).toLowerCase() === p.hex.toLowerCase()
                          ? 'border-[#17243D] scale-105'
                          : 'border-white shadow-2xs'
                      }`}
                    />
                  ))}
                </div>
                <div className="flex items-center gap-2 pt-0.5">
                  <input
                    type="color"
                    value={item.boxColorOverride || boxColor}
                    onChange={(e) =>
                      updateRevealItem(item.id, { boxColorOverride: e.target.value })
                    }
                    className="w-9 h-7 rounded border border-[#DCE5EF] p-0.5 cursor-pointer bg-white"
                  />
                  <span className="text-[11px] text-[#51637D] font-mono">
                    {item.boxColorOverride || boxColor}
                  </span>
                </div>
              </div>
            </div>
          ),
        };
      }

      return {
        badge: items.length,
        body: (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-[#51637D]">
                {items.length} kotak aktif
              </span>
              <button
                type="button"
                onClick={() => {
                  const nextIdx = items.length + 1;
                  const presetColor = WOOD_PRESETS[(nextIdx - 1) % WOOD_PRESETS.length].hex;
                  const nextItem: ProductBoxRevealItem = {
                    id: createId('pbr_it'),
                    title: `Produk Kotak ${nextIdx}`,
                    price: 'Rp 1.250.000',
                    description: 'Produk pilihan dalam kotak kayu eksklusif.',
                    variants: 'Standar, Premium',
                    image: BOX_REVEAL_WATCH_ROSE_SVG,
                    boxColorOverride: presetColor,
                  };
                  updateContent({ boxRevealItems: [...items, nextItem] });
                  setEditingItemKey(`pbr:${nextItem.id}`);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#00C98A] text-white text-[11px] font-bold hover:bg-[#00B27A] transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Tambah Kotak
              </button>
            </div>

            {items.map((item, idx) => (
              <div
                key={item.id}
                className="flex items-center gap-2 p-2 rounded-lg bg-white border border-[#DCE5EF] hover:border-[#00C98A] transition-colors"
              >
                <button
                  type="button"
                  onClick={() => setEditingItemKey(`pbr:${item.id}`)}
                  className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
                >
                  <div
                    className="w-10 h-10 rounded-lg shrink-0 flex items-center justify-center overflow-hidden border border-black/10 p-1"
                    style={{ backgroundColor: item.boxColorOverride || boxColor }}
                  >
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={item.title}
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <span className="text-[11px] font-bold text-white/70">Kosong</span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-[#17243D] truncate">
                      {item.title || `Kotak ${idx + 1}`}
                    </div>
                    <div className="text-[11px] text-[#51637D] truncate tabular-nums">
                      {item.price || 'Ganti foto produk'}
                    </div>
                  </div>
                </button>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => setEditingItemKey(`pbr:${item.id}`)}
                    className="px-2 py-1 rounded-md bg-[#F0F5FA] text-[11px] font-semibold text-[#17243D] hover:bg-[#E2ECF5] cursor-pointer"
                  >
                    Ganti Foto
                  </button>
                  <button
                    type="button"
                    title="Duplikat Kotak & Foto Produk"
                    aria-label="Duplikat Kotak & Foto Produk"
                    onClick={() => duplicateRevealItem(item, idx, false)}
                    className="p-1.5 rounded-md text-[#00996B] hover:bg-[#ECFDF6] cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  {items.length > 1 && (
                    <button
                      type="button"
                      title="Hapus Kotak"
                      aria-label="Hapus Kotak"
                      onClick={() => {
                        updateContent({
                          boxRevealItems: removeSelectedItemByIdOrIndex(items, item.id, idx),
                        });
                        if (editingItemKey === `pbr:${item.id}`) setEditingItemKey(null);
                      }}
                      className="p-1.5 rounded-md text-rose-600 hover:bg-rose-50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        ),
      };
    }

    // --- MIX RASA: DAFTAR RASA ---
    if (selectedBlock.type === 'mix_rasa') {
      const flavors: MixRasaFlavorItem[] = c.mixRasaFlavors ?? [];
      const updateFlavor = (id: string, patch: Partial<MixRasaFlavorItem>) => {
        updateContent({
          mixRasaFlavors: flavors.map((f) => (f.id === id ? { ...f, ...patch } : f)),
        });
      };

      const editingId = editingItemKey?.startsWith('mixr:')
        ? editingItemKey.slice('mixr:'.length)
        : null;
      const editingFlavor = editingId ? flavors.find((f) => f.id === editingId) : null;

      if (editingFlavor) {
        return {
          badge: 'Edit Rasa',
          body: (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#DCE5EF]">
                <button
                  type="button"
                  onClick={() => setEditingItemKey(null)}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-[#17243D] hover:text-[#EA6314] cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Kembali ke Daftar Rasa</span>
                </button>
              </div>
              <MediaSourceInput
                label="Foto / Gambar Rasa (Bundar)"
                value={editingFlavor.image ?? ''}
                placeholder="Upload foto atau tempel URL gambar..."
                onChangeUrl={(url) => updateFlavor(editingFlavor.id, { image: url })}
                onUploadFile={(file) =>
                  handleCompressAndSet(file, { maxDimension: 720, quality: 0.86 }, (blk, url) => ({
                    ...blk,
                    content: {
                      ...blk.content,
                      mixRasaFlavors: (blk.content.mixRasaFlavors ?? []).map((f) =>
                        f.id === editingFlavor.id ? { ...f, image: url } : f
                      ),
                    },
                  }))
                }
                onClear={
                  editingFlavor.image
                    ? () => updateFlavor(editingFlavor.id, { image: '' })
                    : undefined
                }
              />
              {/* Perbesar / Perkecil Foto Gambar Rasa (Bundar) */}
              {(() => {
                const flvScale = Math.max(
                  50,
                  Math.min(200, Number(editingFlavor.imageScale ?? 100))
                );
                return (
                  <div className="p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-[#17243D]">
                        Skala Foto Rasa (Perbesar / Perkecil)
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] font-bold text-[#EA6314] tabular-nums">
                          {flvScale}%
                        </span>
                        {flvScale !== 100 && (
                          <button
                            type="button"
                            onClick={() => updateFlavor(editingFlavor.id, { imageScale: 100 })}
                            className="text-[11px] font-semibold text-[#51637D] hover:text-[#17243D] underline cursor-pointer"
                          >
                            Reset
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-11 h-11 rounded-full overflow-hidden bg-white border border-[#DCE5EF] shrink-0">
                        {editingFlavor.image ? (
                          <img
                            src={editingFlavor.image}
                            alt={editingFlavor.name}
                            className="w-full h-full object-cover"
                            style={{
                              transform: `scale(${flvScale / 100})`,
                              transformOrigin: 'center center',
                            }}
                          />
                        ) : (
                          <div
                            className="w-full h-full"
                            style={{ backgroundColor: editingFlavor.accentColor || '#EA6314' }}
                          />
                        )}
                      </div>
                      <div className="flex-1 space-y-1.5">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              updateFlavor(editingFlavor.id, {
                                imageScale: Math.max(50, flvScale - 10),
                              })
                            }
                            className="px-2 py-1 rounded-md bg-white border border-[#DCE5EF] text-[11px] font-bold text-[#17243D] hover:bg-slate-50 cursor-pointer shrink-0"
                            title="Perkecil foto rasa"
                          >
                            − Perkecil
                          </button>
                          <input
                            type="range"
                            min={50}
                            max={200}
                            step={5}
                            value={flvScale}
                            onChange={(e) =>
                              updateFlavor(editingFlavor.id, {
                                imageScale: Number(e.target.value),
                              })
                            }
                            className="w-full accent-[#EA6314] cursor-pointer"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              updateFlavor(editingFlavor.id, {
                                imageScale: Math.min(200, flvScale + 10),
                              })
                            }
                            className="px-2 py-1 rounded-md bg-white border border-[#DCE5EF] text-[11px] font-bold text-[#17243D] hover:bg-slate-50 cursor-pointer shrink-0"
                            title="Perbesar foto rasa"
                          >
                            + Perbesar
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}
              <div>
                <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                  Nama Rasa
                </label>
                <input
                  type="text"
                  value={editingFlavor.name}
                  onChange={(e) => updateFlavor(editingFlavor.id, { name: e.target.value })}
                  placeholder="Contoh: Pepperoni"
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                    Harga Rasa
                  </label>
                  <input
                    type="text"
                    value={editingFlavor.price}
                    onChange={(e) => updateFlavor(editingFlavor.id, { price: e.target.value })}
                    placeholder="Rp410.000"
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                    Warna Cadangan
                  </label>
                  <input
                    type="color"
                    value={editingFlavor.accentColor || '#EA6314'}
                    onChange={(e) =>
                      updateFlavor(editingFlavor.id, { accentColor: e.target.value })
                    }
                    className="w-full h-[30px] rounded border border-[#DCE5EF] p-0.5 cursor-pointer bg-white"
                  />
                </div>
              </div>
            </div>
          ),
        };
      }

      return {
        badge: `${flavors.length} Rasa`,
        body: (
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => {
                const nextFlavor: MixRasaFlavorItem = {
                  id: createId('mr_flv'),
                  name: `Rasa Baru ${flavors.length + 1}`,
                  price: 'Rp350.000',
                  image: MIX_RASA_PEPPERONI_SVG,
                  accentColor: '#EA6314',
                };
                updateContent({ mixRasaFlavors: [...flavors, nextFlavor] });
                setEditingItemKey(`mixr:${nextFlavor.id}`);
              }}
              className="w-full py-2 px-3 rounded-lg bg-[#EA6314] hover:bg-[#D4550E] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Pilihan Rasa</span>
            </button>
            <div className="space-y-1.5">
              {flavors.map((flv, idx) => (
                <div
                  key={flv.id}
                  className="flex items-center gap-2 p-2 rounded-lg bg-white border border-[#DCE5EF]"
                >
                  <div className="w-9 h-9 rounded-full overflow-hidden bg-slate-100 shrink-0 border border-slate-200">
                    {flv.image ? (
                      <img
                        src={flv.image}
                        alt={flv.name}
                        className="w-full h-full object-cover"
                        style={
                          (flv.imageScale ?? 100) !== 100
                            ? {
                                transform: `scale(${
                                  Math.max(50, Math.min(200, Number(flv.imageScale ?? 100))) / 100
                                })`,
                                transformOrigin: 'center center',
                              }
                            : undefined
                        }
                      />
                    ) : (
                      <div
                        className="w-full h-full"
                        style={{ backgroundColor: flv.accentColor || '#EA6314' }}
                      />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-[#17243D] truncate">{flv.name}</div>
                    <div className="text-[11px] font-semibold text-[#51637D] tabular-nums">
                      {flv.price}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEditingItemKey(`mixr:${flv.id}`)}
                    className="px-2 py-1 rounded-md bg-[#F0F5FA] text-[11px] font-semibold text-[#17243D] hover:bg-[#E2ECF5] cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    title="Duplikat Rasa"
                    aria-label="Duplikat Rasa"
                    onClick={() => {
                      const clone: MixRasaFlavorItem = {
                        ...flv,
                        id: createId('mr_flv'),
                        name: `${flv.name} (Salinan)`,
                      };
                      const next = [...flavors];
                      next.splice(idx + 1, 0, clone);
                      updateContent({ mixRasaFlavors: next });
                    }}
                    className="p-1.5 rounded-md text-[#00996B] hover:bg-[#ECFDF6] cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  {flavors.length > 1 && (
                    <button
                      type="button"
                      title="Hapus Rasa"
                      aria-label="Hapus Rasa"
                      onClick={() => {
                        updateContent({
                          mixRasaFlavors: removeSelectedItemByIdOrIndex(flavors, flv.id, idx),
                        });
                      }}
                      className="p-1.5 rounded-md text-rose-600 hover:bg-rose-50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        ),
      };
    }

    // --- SLIDE MIX RASA: DAFTAR RASA ---
    if (selectedBlock.type === 'slide_mix_rasa') {
      const flavors: MixRasaFlavorItem[] = c.slideMixFlavors ?? [];
      const updateFlavor = (id: string, patch: Partial<MixRasaFlavorItem>) => {
        updateContent({
          slideMixFlavors: flavors.map((f) => (f.id === id ? { ...f, ...patch } : f)),
        });
      };

      const editingId = editingItemKey?.startsWith('smr:')
        ? editingItemKey.slice('smr:'.length)
        : null;
      const editingFlavor = editingId ? flavors.find((f) => f.id === editingId) : null;

      if (editingFlavor) {
        return {
          badge: 'Edit Rasa',
          body: (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#DCE5EF]">
                <button
                  type="button"
                  onClick={() => setEditingItemKey(null)}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-[#17243D] hover:text-[#EA6314] cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Kembali ke Daftar Rasa</span>
                </button>
              </div>
              <MediaSourceInput
                label="Foto / Gambar Rasa (Bundar)"
                value={editingFlavor.image ?? ''}
                placeholder="Upload foto atau tempel URL gambar..."
                onChangeUrl={(url) => updateFlavor(editingFlavor.id, { image: url })}
                onUploadFile={(file) =>
                  handleCompressAndSet(file, { maxDimension: 720, quality: 0.86 }, (blk, url) => ({
                    ...blk,
                    content: {
                      ...blk.content,
                      slideMixFlavors: (blk.content.slideMixFlavors ?? []).map((f) =>
                        f.id === editingFlavor.id ? { ...f, image: url } : f
                      ),
                    },
                  }))
                }
                onClear={
                  editingFlavor.image
                    ? () => updateFlavor(editingFlavor.id, { image: '' })
                    : undefined
                }
              />
              {(() => {
                const flvScale = Math.max(
                  50,
                  Math.min(200, Number(editingFlavor.imageScale ?? 100))
                );
                return (
                  <div className="p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-[#17243D]">
                        Skala Foto Rasa (Perbesar / Perkecil)
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] font-bold text-[#EA6314] tabular-nums">
                          {flvScale}%
                        </span>
                        {flvScale !== 100 && (
                          <button
                            type="button"
                            onClick={() => updateFlavor(editingFlavor.id, { imageScale: 100 })}
                            className="text-[11px] font-semibold text-[#51637D] hover:text-[#17243D] underline cursor-pointer"
                          >
                            Reset
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-11 h-11 rounded-full overflow-hidden bg-white border border-[#DCE5EF] shrink-0">
                        {editingFlavor.image ? (
                          <img
                            src={editingFlavor.image}
                            alt={editingFlavor.name}
                            className="w-full h-full object-cover"
                            style={{
                              transform: `scale(${flvScale / 100})`,
                              transformOrigin: 'center center',
                            }}
                          />
                        ) : (
                          <div
                            className="w-full h-full"
                            style={{ backgroundColor: editingFlavor.accentColor || '#EA6314' }}
                          />
                        )}
                      </div>
                      <div className="flex-1 flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            updateFlavor(editingFlavor.id, {
                              imageScale: Math.max(50, flvScale - 10),
                            })
                          }
                          className="px-2 py-1 rounded-md bg-white border border-[#DCE5EF] text-[11px] font-bold text-[#17243D] hover:bg-slate-50 cursor-pointer shrink-0"
                        >
                          − Perkecil
                        </button>
                        <input
                          type="range"
                          min={50}
                          max={200}
                          step={5}
                          value={flvScale}
                          onChange={(e) =>
                            updateFlavor(editingFlavor.id, {
                              imageScale: Number(e.target.value),
                            })
                          }
                          className="w-full accent-[#EA6314] cursor-pointer"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateFlavor(editingFlavor.id, {
                              imageScale: Math.min(200, flvScale + 10),
                            })
                          }
                          className="px-2 py-1 rounded-md bg-white border border-[#DCE5EF] text-[11px] font-bold text-[#17243D] hover:bg-slate-50 cursor-pointer shrink-0"
                        >
                          + Perbesar
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })()}
              <div>
                <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                  Nama Rasa
                </label>
                <input
                  type="text"
                  value={editingFlavor.name}
                  onChange={(e) => updateFlavor(editingFlavor.id, { name: e.target.value })}
                  placeholder="Contoh: Hawaiian"
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                  Subjudul (Tampil Saat Kiri &amp; Kanan Sama)
                </label>
                <input
                  type="text"
                  value={editingFlavor.subtitle ?? ''}
                  onChange={(e) => updateFlavor(editingFlavor.id, { subtitle: e.target.value })}
                  placeholder="Resep asli"
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                    Harga per Setengah
                  </label>
                  <input
                    type="text"
                    value={editingFlavor.price}
                    onChange={(e) => updateFlavor(editingFlavor.id, { price: e.target.value })}
                    placeholder="Rp390.000"
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                    Warna Cadangan
                  </label>
                  <input
                    type="color"
                    value={editingFlavor.accentColor || '#EA6314'}
                    onChange={(e) =>
                      updateFlavor(editingFlavor.id, { accentColor: e.target.value })
                    }
                    className="w-full h-[30px] rounded border border-[#DCE5EF] p-0.5 cursor-pointer bg-white"
                  />
                </div>
              </div>
            </div>
          ),
        };
      }

      return {
        badge: `${flavors.length} Rasa`,
        body: (
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => {
                const nextFlavor: MixRasaFlavorItem = {
                  id: createId('smr_flv'),
                  name: `Rasa Baru ${flavors.length + 1}`,
                  subtitle: 'Resep asli',
                  price: 'Rp350.000',
                  image: MIX_RASA_PEPPERONI_SVG,
                  accentColor: '#EA6314',
                };
                updateContent({ slideMixFlavors: [...flavors, nextFlavor] });
                setEditingItemKey(`smr:${nextFlavor.id}`);
              }}
              className="w-full py-2 px-3 rounded-lg bg-[#EA6314] hover:bg-[#D4550E] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Pilihan Rasa</span>
            </button>
            <div className="space-y-1.5">
              {flavors.map((flv, idx) => (
                <div
                  key={flv.id}
                  className="flex items-center gap-1.5 p-2 rounded-lg bg-white border border-[#DCE5EF]"
                >
                  <div className="w-9 h-9 rounded-full overflow-hidden bg-slate-100 shrink-0 border border-slate-200">
                    {flv.image ? (
                      <img
                        src={flv.image}
                        alt={flv.name}
                        className="w-full h-full object-cover"
                        style={
                          (flv.imageScale ?? 100) !== 100
                            ? {
                                transform: `scale(${
                                  Math.max(50, Math.min(200, Number(flv.imageScale ?? 100))) / 100
                                })`,
                                transformOrigin: 'center center',
                              }
                            : undefined
                        }
                      />
                    ) : (
                      <div
                        className="w-full h-full"
                        style={{ backgroundColor: flv.accentColor || '#EA6314' }}
                      />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-[#17243D] truncate">{flv.name}</div>
                    <div className="text-[11px] font-semibold text-[#51637D] tabular-nums">
                      {flv.price}
                    </div>
                  </div>
                  <div className="flex flex-col gap-0.5 shrink-0">
                    <button
                      type="button"
                      disabled={idx === 0}
                      title="Geser ke atas"
                      onClick={() =>
                        updateContent({ slideMixFlavors: moveArrayItem(flavors, idx, -1) })
                      }
                      className="p-0.5 rounded text-[#51637D] hover:bg-[#F0F5FA] disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === flavors.length - 1}
                      title="Geser ke bawah"
                      onClick={() =>
                        updateContent({ slideMixFlavors: moveArrayItem(flavors, idx, 1) })
                      }
                      className="p-0.5 rounded text-[#51637D] hover:bg-[#F0F5FA] disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowDown className="w-3 h-3" />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEditingItemKey(`smr:${flv.id}`)}
                    className="px-2 py-1 rounded-md bg-[#F0F5FA] text-[11px] font-semibold text-[#17243D] hover:bg-[#E2ECF5] cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    title="Duplikat Rasa"
                    aria-label="Duplikat Rasa"
                    onClick={() => {
                      const clone: MixRasaFlavorItem = {
                        ...flv,
                        id: createId('smr_flv'),
                        name: `${flv.name} (Salinan)`,
                      };
                      const next = [...flavors];
                      next.splice(idx + 1, 0, clone);
                      updateContent({ slideMixFlavors: next });
                    }}
                    className="p-1.5 rounded-md text-[#00996B] hover:bg-[#ECFDF6] cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  {flavors.length > 1 && (
                    <button
                      type="button"
                      title="Hapus Rasa"
                      aria-label="Hapus Rasa"
                      onClick={() => {
                        updateContent({
                          slideMixFlavors: removeSelectedItemByIdOrIndex(flavors, flv.id, idx),
                        });
                      }}
                      className="p-1.5 rounded-md text-rose-600 hover:bg-rose-50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        ),
      };
    }

    // Helper bersama: tombol ringkas "+ Item" untuk menambah ruang kosong (empty space) ke dalam wadah di kanvas
    const renderAddEmptySpaceButton = (opts?: {
      disabled?: boolean;
      maxItems?: number;
      zeroMarginBottom?: boolean;
    }) => {
      const handleAddEmptySpace = () => {
        if (opts?.disabled) return;
        onUpdateBlock(selectedBlock.id, (blk) => {
          const current = blk.children ?? [];
          if (typeof opts?.maxItems === 'number' && current.length >= opts.maxItems) {
            return blk;
          }
          const nextIdx = current.length + 1;
          const emptySpace: BuilderBlock = {
            id: createId('cnt'),
            type: 'container',
            label: `Ruang Kosong ${nextIdx}`,
            style: {
              ...DEFAULT_STYLE,
              widthPercent: 100,
              minHeight: 84,
              padding: 12,
              marginBottom: opts?.zeroMarginBottom ? 0 : 8,
              borderRadius: 14,
              borderWidth: 1,
              borderColor: theme.borderColor,
              backgroundColor: theme.cardBg,
              textColor: theme.textColor,
              shadow: 'none',
              hoverLift: false,
              align: 'left',
            },
            content: {},
            children: [],
          };
          return {
            ...blk,
            children: [...current, emptySpace],
          };
        });
      };

      return (
        <div className="pt-1 space-y-1.5">
          <button
            type="button"
            disabled={opts?.disabled}
            onClick={handleAddEmptySpace}
            className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-[#17243D] hover:bg-[#223456] text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Plus className="w-3.5 h-3.5 text-[#00C98A]" />
            <span>Item</span>
          </button>
          <p className="text-[11px] text-[#8FA4BF] leading-snug text-center">
            Menambahkan ruang kosong ke wadah — tarik elemen atau blok dari panel kiri ke ruang tersebut.
          </p>
        </div>
      );
    };

    // --- FNB CATALOG ---
    if (selectedBlock.type === 'fnb_catalog') {
      const items = c.fnbItems ?? [];
      const fnbChildren = selectedBlock.children ?? [];
      const updateFnbChildren = (nextChildren: BuilderBlock[]) =>
        onUpdateBlock(selectedBlock.id, (blk) => ({ ...blk, children: nextChildren }));
      const updateFnbItem = (id: string, patch: Partial<FnbMenuItem>) => {
        updateContent({
          fnbItems: items.map((it) => (it.id === id ? { ...it, ...patch } : it)),
        });
      };

      if (editingItemKey?.startsWith('fnb:')) {
        const targetId = editingItemKey.slice('fnb:'.length);
        const item = items.find((it) => it.id === targetId);
        if (!item) return { badge: items.length, body: renderDrillHeader('Menu F&B') };
        return {
          badge: items.length,
          body: (
            <div className="space-y-2.5">
              {renderDrillHeader(item.title || 'Detail Menu', () =>
                updateContent({
                  fnbItems: removeSelectedItemByIdOrIndex(items, item.id),
                })
              )}
              <MediaSourceInput
                label="Foto Menu (Upload atau URL)"
                value={item.image ?? ''}
                placeholder="https://... (kosongkan pakai inisial)"
                onChangeUrl={(url) => updateFnbItem(item.id, { image: url })}
                onUploadFile={(f) =>
                  handleCompressAndSet(f, { maxDimension: 640, quality: 0.84 }, (blk, url) => ({
                    ...blk,
                    content: {
                      ...blk.content,
                      fnbItems: (blk.content.fnbItems ?? []).map((it) =>
                        it.id === item.id ? { ...it, image: url } : it
                      ),
                    },
                  }))
                }
                onClear={item.image ? () => updateFnbItem(item.id, { image: '' }) : undefined}
              />
              {(() => {
                const geo = resolveFnbItemImageGeometry(
                  item,
                  c,
                  c.fnbAccentColor ?? '#EA580C'
                );
                return (
                  <div className="p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-[#17243D]">
                        Pengaturan Gambar dalam Shape
                      </span>
                      <span className="text-[11px] font-mono text-[#51637D] tabular-nums">
                        {geo.baseSize}px · {geo.zoom}%
                      </span>
                    </div>
                    <div className="grid grid-cols-5 gap-1">
                      {FNB_IMAGE_SHAPE_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            updateFnbItem(item.id, { imageShape: opt.id as FnbImageShape })
                          }
                          className={`py-1 px-1 rounded text-[11px] font-semibold border transition-colors cursor-pointer ${
                            geo.shape === opt.id
                              ? 'bg-[#ECFDF6] text-[#047857] border-[#00C98A]'
                              : 'bg-white text-[#51637D] border-[#DCE5EF] hover:border-[#94A3B8]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                    <div>
                      <div className="flex items-center justify-between text-[11px] mb-1">
                        <span className="font-semibold text-[#17243D]">
                          Besar Gambar dalam Shape
                        </span>
                        <div className="flex items-center gap-1.5">
                          {geo.zoom !== 100 && (
                            <button
                              type="button"
                              onClick={() => updateFnbItem(item.id, { imageZoom: 100 })}
                              className="text-[11px] font-semibold text-[#00A872] hover:underline cursor-pointer"
                            >
                              100%
                            </button>
                          )}
                          <span className="font-mono font-semibold text-[#17243D] tabular-nums">
                            {geo.zoom}%
                          </span>
                        </div>
                      </div>
                      <input
                        type="range"
                        min={40}
                        max={260}
                        step={5}
                        value={geo.zoom}
                        onChange={(e) =>
                          updateFnbItem(item.id, { imageZoom: Number(e.target.value) })
                        }
                        className="w-full cursor-pointer"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {(
                        [
                          { id: 'cover', label: 'Penuh (Cover)' },
                          { id: 'contain', label: 'Utuh (Contain)' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => updateFnbItem(item.id, { imageFit: opt.id })}
                          className={`py-1 px-2 rounded text-[11px] font-semibold border transition-colors cursor-pointer ${
                            geo.fit === opt.id
                              ? 'bg-[#ECFDF6] text-[#047857] border-[#00C98A]'
                              : 'bg-white text-[#51637D] border-[#DCE5EF]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                    <div>
                      <div className="flex items-center justify-between text-[11px] mb-1">
                        <span className="font-semibold text-[#17243D]">Ukuran Frame Shape</span>
                        <span className="font-mono font-semibold text-[#17243D] tabular-nums">
                          {geo.baseSize}px
                        </span>
                      </div>
                      <input
                        type="range"
                        min={44}
                        max={160}
                        step={2}
                        value={geo.baseSize}
                        onChange={(e) =>
                          updateFnbItem(item.id, { imageSize: Number(e.target.value) })
                        }
                        className="w-full cursor-pointer"
                      />
                    </div>
                    <div className="text-[11px] text-[#51637D]">
                      Pengaturan posisi X/Y, padding, bingkai & warna kartu tersedia di tab <strong>Desain</strong>.
                    </div>
                  </div>
                );
              })()}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                    {label('konten.items.label.namaMenu', 'Nama Menu')}
                  </label>
                  <input
                    type="text"
                    value={item.title}
                    onChange={(e) => updateFnbItem(item.id, { title: e.target.value })}
                    className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                    {label('konten.items.label.hargaItem', 'Harga')}
                  </label>
                  <input
                    type="text"
                    value={item.price}
                    onChange={(e) => updateFnbItem(item.id, { price: e.target.value })}
                    className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white tabular-nums"
                  />
                </div>
                {resolveProductElementsVisibility(c, 'fnb_catalog').category && (
                  <div>
                    <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                      Kategori
                    </label>
                    <input
                      type="text"
                      value={item.category}
                      placeholder="Kategori"
                      onChange={(e) => updateFnbItem(item.id, { category: e.target.value })}
                      className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white"
                    />
                  </div>
                )}
                <div>
                  <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                    Badge
                  </label>
                  <input
                    type="text"
                    value={item.badge ?? ''}
                    placeholder="Best seller"
                    onChange={(e) => updateFnbItem(item.id, { badge: e.target.value })}
                    className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                  Deskripsi Singkat
                </label>
                <textarea
                  rows={2}
                  value={item.description}
                  onChange={(e) => updateFnbItem(item.id, { description: e.target.value })}
                  className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white"
                />
              </div>
              {!item.image && (
                <div className="grid grid-cols-3 gap-1.5 pt-1">
                  <input
                    type="text"
                    maxLength={2}
                    value={item.monogram ?? ''}
                    placeholder="Inisial"
                    onChange={(e) => updateFnbItem(item.id, { monogram: e.target.value })}
                    className="px-2 py-1 text-xs rounded border border-[#DCE5EF] uppercase bg-white"
                  />
                  <input
                    type="color"
                    value={item.monogramBg ?? '#FFEDD5'}
                    onChange={(e) => updateFnbItem(item.id, { monogramBg: e.target.value })}
                    className="w-full h-7 rounded border border-[#DCE5EF] p-0.5 cursor-pointer bg-white"
                  />
                  <input
                    type="color"
                    value={item.monogramColor ?? '#C2410C'}
                    onChange={(e) => updateFnbItem(item.id, { monogramColor: e.target.value })}
                    className="w-full h-7 rounded border border-[#DCE5EF] p-0.5 cursor-pointer bg-white"
                  />
                </div>
              )}
              <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-[#F8FAFC] border border-[#DCE5EF]">
                <span className="text-[11px] font-semibold text-[#17243D]">
                  Sembunyikan Item Ini
                </span>
                <ToggleSwitch
                  checked={Boolean(item.hidden)}
                  onChange={(val) => updateFnbItem(item.id, { hidden: val })}
                  label="Sembunyikan item ini"
                />
              </div>
            </div>
          ),
        };
      }

      return {
        badge: items.length + fnbChildren.length,
        body: (
          <div className="space-y-2.5">
            <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF]">
              {(
                [
                  { id: 'menu', label: `Menu (${items.length})` },
                  { id: 'cards', label: `Card & Blok (${fnbChildren.length})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFnbSubList(tab.id)}
                  className={`py-1 px-1.5 rounded text-[11px] font-semibold cursor-pointer truncate ${
                    fnbSubList === tab.id
                      ? 'bg-[#17243D] text-white'
                      : 'text-[#8FA4BF] hover:text-[#17243D]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {fnbSubList === 'cards' && (
              <div className="space-y-3">
                <div className="p-2 rounded-lg bg-[#F8FBFE] border border-[#DCE5EF] space-y-2">
                  <div>
                    <div className="text-[11px] font-semibold text-[#17243D] mb-1">
                      Posisi Card &amp; Blok
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          updateContent({ fnbChildrenPosition: 'below', fnbItemOrder: undefined })
                        }
                        className={`py-1 px-2 rounded-lg text-[11px] font-bold border cursor-pointer ${
                          (c.fnbChildrenPosition ?? 'below') === 'below' &&
                          !(Array.isArray(c.fnbItemOrder) && c.fnbItemOrder.length > 0)
                            ? 'bg-[#17243D] text-white border-[#17243D]'
                            : 'bg-white text-[#51637D] border-[#DCE5EF]'
                        }`}
                      >
                        Di Bawah Menu
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateContent({ fnbChildrenPosition: 'above', fnbItemOrder: undefined })
                        }
                        className={`py-1 px-2 rounded-lg text-[11px] font-bold border cursor-pointer ${
                          c.fnbChildrenPosition === 'above' &&
                          !(Array.isArray(c.fnbItemOrder) && c.fnbItemOrder.length > 0)
                            ? 'bg-[#17243D] text-white border-[#17243D]'
                            : 'bg-white text-[#51637D] border-[#DCE5EF]'
                        }`}
                      >
                        Di Atas Menu
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#E2E8F0]">
                    <span className="text-[11px] font-semibold text-[#17243D]">
                      Sembunyikan Daftar Menu Bawaan
                    </span>
                    <ToggleSwitch
                      checked={Boolean(c.fnbHideDefaultMenu)}
                      onChange={(v) => updateContent({ fnbHideDefaultMenu: v })}
                      label="Sembunyikan daftar menu standar dan tampilkan hanya card/blok tambahan"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-[#17243D]">
                      Card &amp; Blok di Dalam Katalog ({fnbChildren.length})
                    </span>
                  </div>
                  {fnbChildren.length === 0 ? (
                    <div className="p-2.5 rounded-lg border border-dashed border-[#DCE5EF] bg-[#F8FBFE] text-[11px] text-[#64748B] text-center">
                      Belum ada card tambahan. Pilih elemen atau template blok di bawah, atau seret
                      card langsung ke dalam Katalog Menu F&amp;B.
                    </div>
                  ) : (
                    fnbChildren.map((child, idx) => (
                      <div
                        key={child.id}
                        onClick={() => onSelectBlock?.(child.id)}
                        className="p-2 rounded-lg border border-[#DCE5EF] bg-white hover:border-[#00C98A] flex items-center justify-between gap-2 cursor-pointer transition-colors"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#17243D] truncate">
                            {idx + 1}.{' '}
                            {child.label ||
                              label(`komponen.type.${child.type}`, BLOCK_TYPE_NAMES[child.type])}
                          </div>
                          <div className="text-[11px] text-[#8FA4BF] truncate">
                            {label(`komponen.type.${child.type}`, BLOCK_TYPE_NAMES[child.type])} ·
                            Klik untuk edit
                          </div>
                        </div>
                        <div
                          className="flex items-center gap-0.5 shrink-0"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <ItemOverflowMenu
                            onEdit={() => onSelectBlock?.(child.id)}
                            editLabel="Buka & Edit Card"
                            onDuplicate={() => {
                              const dup = cloneBlockDeep(child);
                              dup.label = `${
                                child.label ||
                                label(`komponen.type.${child.type}`, BLOCK_TYPE_NAMES[child.type])
                              } Salinan`;
                              const next = [...fnbChildren];
                              next.splice(idx + 1, 0, dup);
                              updateFnbChildren(next);
                            }}
                            onMoveUp={() =>
                              onUpdateBlock(selectedBlock.id, (prev) =>
                                moveFnbCatalogEntry(prev, makeFnbBlockKey(child.id), 'up')
                              )
                            }
                            onMoveDown={() =>
                              onUpdateBlock(selectedBlock.id, (prev) =>
                                moveFnbCatalogEntry(prev, makeFnbBlockKey(child.id), 'down')
                              )
                            }
                            disableMoveUp={false}
                            disableMoveDown={false}
                            onDelete={() =>
                              updateFnbChildren(
                                removeSelectedItemByIdOrIndex(fnbChildren, child.id, idx)
                              )
                            }
                          />
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {renderAddEmptySpaceButton()}
              </div>
            )}

            {fnbSubList === 'menu' && (
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    const nextItem: FnbMenuItem = {
                      id: createId('fnb'),
                      title: `Menu Baru ${items.length + 1}`,
                      description: 'Deskripsi singkat menu pilihan.',
                      category: 'Makanan',
                      badge: '',
                      price: 'Rp 25.000',
                      image: '',
                      monogram: 'MN',
                      monogramBg: '#FFEDD5',
                      monogramColor: '#C2410C',
                    };
                    updateContent({ fnbItems: [...items, nextItem] });
                    setEditingItemKey(`fnb:${nextItem.id}`);
                  }}
                  className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg bg-[#17243D] text-white text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5 text-[#00C98A]" />
                  <span>Tambah Menu</span>
                </button>

                {items.map((item, idx) => (
                  <div
                    key={item.id}
                    onClick={() => setEditingItemKey(`fnb:${item.id}`)}
                    className="p-2 rounded-lg border border-[#DCE5EF] bg-white hover:border-[#00C98A] flex items-center gap-2 cursor-pointer"
                  >
                    <div
                      style={{
                        backgroundColor: item.image ? '#FFFFFF' : item.monogramBg ?? '#FFEDD5',
                        color: item.monogramColor ?? '#C2410C',
                      }}
                      className="w-8 h-8 rounded border border-[#DCE5EF] overflow-hidden shrink-0 flex items-center justify-center text-[11px] font-bold"
                    >
                      {item.image ? (
                        <img src={item.image} alt={item.title} className="w-full h-full object-cover" />
                      ) : (
                        <span>{(item.monogram || item.title.slice(0, 2)).toUpperCase()}</span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-[#17243D] truncate">{item.title}</div>
                      <div className="text-[11px] text-[#8FA4BF] truncate tabular-nums">
                        {item.category} · {item.price}
                      </div>
                    </div>
                    <ItemOverflowMenu
                      onEdit={() => setEditingItemKey(`fnb:${item.id}`)}
                      onDuplicate={() => {
                        const dup: FnbMenuItem = {
                          ...item,
                          id: createId('fnb'),
                          title: `${item.title} Salinan`,
                        };
                        const copy = [...items];
                        copy.splice(idx + 1, 0, dup);
                        updateContent({ fnbItems: copy });
                      }}
                      onMoveUp={() =>
                        onUpdateBlock(selectedBlock.id, (prev) =>
                          moveFnbCatalogEntry(prev, makeFnbMenuKey(String(item.id || idx)), 'up')
                        )
                      }
                      onMoveDown={() =>
                        onUpdateBlock(selectedBlock.id, (prev) =>
                          moveFnbCatalogEntry(prev, makeFnbMenuKey(String(item.id || idx)), 'down')
                        )
                      }
                      disableMoveUp={false}
                      disableMoveDown={false}
                      onDelete={() => {
                        updateContent({
                          fnbItems: removeSelectedItemByIdOrIndex(items, item.id, idx),
                        });
                        if (editingItemKey === `fnb:${item.id}`) setEditingItemKey(null);
                      }}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        ),
      };
    }

    // --- TRAINING CATALOG ---
    if (selectedBlock.type === 'training_catalog') {
      const programs = c.trainingPrograms ?? [];
      const customBoxes = c.trainingCustomBoxes ?? [];
      const mediaList = c.trainingMedia ?? [];
      const checklistItems = c.trainingChecklistItems ?? [];
      const formFields = resolveTrainingFormFields(c);

      const updateProgram = (id: string, patch: Partial<TrainingProgramItem>) =>
        updateContent({
          trainingPrograms: programs.map((p) => (p.id === id ? { ...p, ...patch } : p)),
        });
      const updateCustomBox = (id: string, patch: Partial<TrainingCustomBox>) =>
        updateContent({
          trainingCustomBoxes: customBoxes.map((b) => (b.id === id ? { ...b, ...patch } : b)),
        });
      const updateMedia = (id: string, patch: Partial<TrainingMediaItem>) =>
        updateContent({
          trainingMedia: mediaList.map((m) => (m.id === id ? { ...m, ...patch } : m)),
        });

      if (editingItemKey?.startsWith('tr_prog:')) {
        const id = editingItemKey.slice('tr_prog:'.length);
        const prog = programs.find((p) => p.id === id);
        if (!prog) return { badge: programs.length, body: renderDrillHeader('Program') };
        return {
          badge: programs.length,
          body: (
            <div className="space-y-2.5">
              {renderDrillHeader(
                prog.title || 'Program',
                () =>
                  updateContent({
                    trainingPrograms: removeSelectedItemByIdOrIndex(programs, prog.id),
                  }),
                programs.length <= 1
              )}
              <input
                type="text"
                value={prog.title}
                placeholder="Nama program"
                onChange={(e) => updateProgram(prog.id, { title: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-[#DCE5EF] bg-white"
              />
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  type="text"
                  value={prog.badge ?? ''}
                  placeholder="Badge"
                  onChange={(e) => updateProgram(prog.id, { badge: e.target.value })}
                  className="px-2 py-1 text-[11px] rounded border border-[#DCE5EF] bg-white"
                />
                <input
                  type="text"
                  value={prog.subtitle ?? ''}
                  placeholder="Sub-judul"
                  onChange={(e) => updateProgram(prog.id, { subtitle: e.target.value })}
                  className="px-2 py-1 text-[11px] rounded border border-[#DCE5EF] bg-white"
                />
              </div>
              <RichTextEditor
                value={prog.description}
                placeholder="Deskripsi lengkap program..."
                onChangeHtml={(html) => updateProgram(prog.id, { description: html })}
                showStyleControls={false}
              />
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  type="text"
                  value={prog.originalPrice ?? ''}
                  placeholder="Harga Coret"
                  onChange={(e) => updateProgram(prog.id, { originalPrice: e.target.value })}
                  className="px-2 py-1 text-[11px] rounded border border-[#DCE5EF] bg-white tabular-nums"
                />
                <input
                  type="text"
                  value={prog.price}
                  placeholder="Biaya Pelatihan"
                  onChange={(e) => updateProgram(prog.id, { price: e.target.value })}
                  className="px-2 py-1 text-[11px] font-semibold rounded border border-[#DCE5EF] bg-white tabular-nums"
                />
                <input
                  type="text"
                  value={prog.discountLabel ?? ''}
                  placeholder="Potongan"
                  onChange={(e) => updateProgram(prog.id, { discountLabel: e.target.value })}
                  className="px-2 py-1 text-[11px] rounded border border-[#DCE5EF] bg-white"
                />
                <input
                  type="text"
                  value={prog.cashbackLabel ?? ''}
                  placeholder="Cashback"
                  onChange={(e) => updateProgram(prog.id, { cashbackLabel: e.target.value })}
                  className="px-2 py-1 text-[11px] rounded border border-[#DCE5EF] bg-white"
                />
              </div>
            </div>
          ),
        };
      }

      if (editingItemKey?.startsWith('tr_box:')) {
        const id = editingItemKey.slice('tr_box:'.length);
        const box = customBoxes.find((b) => b.id === id);
        if (!box) return { badge: programs.length, body: renderDrillHeader('Box Konten') };
        return {
          badge: programs.length,
          body: (
            <div className="space-y-2.5">
              {renderDrillHeader(box.title || 'Box Konten', () =>
                updateContent({
                  trainingCustomBoxes: removeSelectedItemByIdOrIndex(customBoxes, box.id),
                })
              )}
              <label className="inline-flex items-center gap-2 text-xs font-medium text-[#17243D] cursor-pointer">
                <input
                  type="checkbox"
                  checked={box.showBorder !== false}
                  onChange={(e) => updateCustomBox(box.id, { showBorder: e.target.checked })}
                  className="accent-[#00C98A]"
                />
                <span>Tampilkan Bingkai Kotak</span>
              </label>
              <input
                type="text"
                value={box.title ?? ''}
                placeholder="Judul Box (opsional)"
                onChange={(e) => updateCustomBox(box.id, { title: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-[#DCE5EF] bg-white"
              />
              <RichTextEditor
                value={box.contentHtml}
                placeholder="Tulis isi box..."
                defaultFontWeight={box.defaultFontWeight ?? 'normal'}
                defaultFontStyle={box.defaultFontStyle ?? 'normal'}
                textColor={box.textColor ?? ''}
                lineHeight={box.lineHeight ?? 1.6}
                paragraphGap={box.paragraphGap ?? 6}
                onChangeHtml={(html) => updateCustomBox(box.id, { contentHtml: html })}
                onChangeStyle={(patch) => updateCustomBox(box.id, patch)}
                showStyleControls
              />
            </div>
          ),
        };
      }

      if (editingItemKey?.startsWith('tr_media:')) {
        const id = editingItemKey.slice('tr_media:'.length);
        const media = mediaList.find((m) => m.id === id);
        if (!media) return { badge: programs.length, body: renderDrillHeader('Foto') };
        return {
          badge: programs.length,
          body: (
            <div className="space-y-2.5">
              {renderDrillHeader('Foto Pelatihan', () =>
                updateContent({
                  trainingMedia: removeSelectedItemByIdOrIndex(mediaList, media.id),
                })
              )}
              <MediaSourceInput
                label="Foto Dokumentasi"
                value={media.imageUrl}
                onChangeUrl={(url) => updateMedia(media.id, { imageUrl: url })}
                onUploadFile={(f) =>
                  handleCompressAndSet(f, { maxDimension: 1080, quality: 0.82 }, (blk, url) => ({
                    ...blk,
                    content: {
                      ...blk.content,
                      trainingMedia: (blk.content.trainingMedia ?? []).map((m) =>
                        m.id === media.id ? { ...m, imageUrl: url } : m
                      ),
                    },
                  }))
                }
              />
              <div>
                <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                  Keterangan Foto
                </label>
                <input
                  type="text"
                  value={media.caption}
                  onChange={(e) => updateMedia(media.id, { caption: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white"
                />
              </div>
            </div>
          ),
        };
      }

      return {
        badge: programs.length,
        body: (
          <div className="space-y-2.5">
            <div className="flex flex-wrap gap-1 p-1 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF]">
              {(
                [
                  { id: 'programs', label: `Program (${programs.length})` },
                  { id: 'boxes', label: `Box (${customBoxes.length})` },
                  { id: 'media', label: `Foto (${mediaList.length})` },
                  { id: 'checklist', label: `Berkas (${checklistItems.length})` },
                  { id: 'form', label: `Form (${formFields.length})` },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTrainingSubList(t.id)}
                  className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                    trainingSubList === t.id
                      ? 'bg-[#17243D] text-white'
                      : 'text-[#8FA4BF] hover:text-[#17243D]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {trainingSubList === 'programs' && (
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    const nextProg: TrainingProgramItem = {
                      id: createId('trp'),
                      badge: 'Program Baru',
                      title: `Program Pelatihan #${programs.length + 1}`,
                      subtitle: 'Penjelasan singkat program',
                      description: '<div>Tuliskan deskripsi lengkap, materi, dan fasilitas.</div>',
                      originalPrice: 'Rp 1.500.000',
                      price: 'Rp 1.150.000',
                      discountLabel: 'Potongan Rp 350.000',
                      cashbackLabel: 'Cashback Rp 100.000',
                    };
                    updateContent({ trainingPrograms: [...programs, nextProg] });
                    setEditingItemKey(`tr_prog:${nextProg.id}`);
                  }}
                  className="w-full inline-flex items-center justify-center gap-1 py-1.5 rounded-lg bg-[#17243D] text-white text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5 text-[#00C98A]" />
                  <span>Tambah Program</span>
                </button>
                {programs.map((prog, idx) => (
                  <div
                    key={prog.id}
                    onClick={() => setEditingItemKey(`tr_prog:${prog.id}`)}
                    className="p-2 rounded-lg border border-[#DCE5EF] bg-white hover:border-[#00C98A] flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#17243D] truncate">{prog.title}</div>
                      <div className="text-[11px] text-[#8FA4BF] truncate tabular-nums">
                        {prog.price}
                      </div>
                    </div>
                    <ItemOverflowMenu
                      onEdit={() => setEditingItemKey(`tr_prog:${prog.id}`)}
                      onMoveUp={() =>
                        updateContent({ trainingPrograms: moveArrayItem(programs, idx, -1) })
                      }
                      onMoveDown={() =>
                        updateContent({ trainingPrograms: moveArrayItem(programs, idx, 1) })
                      }
                      disableMoveUp={idx === 0}
                      disableMoveDown={idx === programs.length - 1}
                      disableDelete={programs.length <= 1}
                      onDelete={() => {
                        updateContent({
                          trainingPrograms: removeSelectedItemByIdOrIndex(programs, prog.id, idx),
                        });
                        if (editingItemKey === `tr_prog:${prog.id}`) setEditingItemKey(null);
                      }}
                    />
                  </div>
                ))}
              </div>
            )}

            {trainingSubList === 'boxes' && (
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    const nextBox: TrainingCustomBox = {
                      id: createId('trb'),
                      title: `Box Informasi #${customBoxes.length + 1}`,
                      contentHtml: '<div>Tulis informasi materi, fasilitas, atau catatan di sini.</div>',
                      defaultFontWeight: 'normal',
                      defaultFontStyle: 'normal',
                      textColor: '',
                      lineHeight: 1.6,
                      paragraphGap: 6,
                      showBorder: true,
                    };
                    updateContent({ trainingCustomBoxes: [...customBoxes, nextBox] });
                    setEditingItemKey(`tr_box:${nextBox.id}`);
                  }}
                  className="w-full inline-flex items-center justify-center gap-1 py-1.5 rounded-lg bg-[#17243D] text-white text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5 text-[#00C98A]" />
                  <span>Tambah Box Deskripsi</span>
                </button>
                {customBoxes.map((box, idx) => (
                  <div
                    key={box.id}
                    onClick={() => setEditingItemKey(`tr_box:${box.id}`)}
                    className="p-2 rounded-lg border border-[#DCE5EF] bg-white hover:border-[#00C98A] flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#17243D] truncate">
                        {box.title || `Box #${idx + 1}`}
                      </div>
                      <div className="text-[11px] text-[#8FA4BF]">
                        {box.showBorder !== false ? 'Dengan Bingkai' : 'Tanpa Bingkai'}
                      </div>
                    </div>
                    <ItemOverflowMenu
                      onEdit={() => setEditingItemKey(`tr_box:${box.id}`)}
                      onMoveUp={() =>
                        updateContent({
                          trainingCustomBoxes: moveArrayItem(customBoxes, idx, -1),
                        })
                      }
                      onMoveDown={() =>
                        updateContent({
                          trainingCustomBoxes: moveArrayItem(customBoxes, idx, 1),
                        })
                      }
                      disableMoveUp={idx === 0}
                      disableMoveDown={idx === customBoxes.length - 1}
                      onDelete={() => {
                        updateContent({
                          trainingCustomBoxes: removeSelectedItemByIdOrIndex(
                            customBoxes,
                            box.id,
                            idx
                          ),
                        });
                        if (editingItemKey === `tr_box:${box.id}`) setEditingItemKey(null);
                      }}
                    />
                  </div>
                ))}
              </div>
            )}

            {trainingSubList === 'media' && (
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    const nextM: TrainingMediaItem = {
                      id: createId('trm'),
                      type: 'image',
                      imageUrl: CAROUSEL_SAMPLE_1_SVG,
                      caption: 'Dokumentasi kegiatan pelatihan.',
                      linkUrl: '',
                      linkLabel: '',
                    };
                    updateContent({ trainingMedia: [...mediaList, nextM] });
                    setEditingItemKey(`tr_media:${nextM.id}`);
                  }}
                  className="w-full inline-flex items-center justify-center gap-1 py-1.5 rounded-lg bg-[#17243D] text-white text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5 text-[#00C98A]" />
                  <span>Tambah Foto</span>
                </button>
                {mediaList.map((m, idx) => (
                  <div
                    key={m.id}
                    onClick={() => setEditingItemKey(`tr_media:${m.id}`)}
                    className="p-2 rounded-lg border border-[#DCE5EF] bg-white hover:border-[#00C98A] flex items-center gap-2 cursor-pointer"
                  >
                    <img
                      src={m.imageUrl}
                      alt={`Foto ${idx + 1}`}
                      className="w-8 h-8 rounded border border-[#DCE5EF] object-cover shrink-0"
                    />
                    <div className="min-w-0 flex-1 text-xs font-semibold text-[#17243D] truncate">
                      {m.caption || `Foto #${idx + 1}`}
                    </div>
                    <ItemOverflowMenu
                      onEdit={() => setEditingItemKey(`tr_media:${m.id}`)}
                      onDelete={() => {
                        updateContent({
                          trainingMedia: removeSelectedItemByIdOrIndex(mediaList, m.id, idx),
                        });
                        if (editingItemKey === `tr_media:${m.id}`) setEditingItemKey(null);
                      }}
                    />
                  </div>
                ))}
              </div>
            )}

            {trainingSubList === 'checklist' && (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF]">
                  <span className="text-[11px] font-semibold text-[#17243D]">
                    Status Checklist Berkas
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      updateContent({ trainingChecklistRequired: !c.trainingChecklistRequired })
                    }
                    className={`px-2 py-0.5 rounded text-[11px] font-bold border cursor-pointer transition-colors ${
                      c.trainingChecklistRequired
                        ? 'bg-[#17243D] text-white border-[#17243D]'
                        : 'bg-white text-[#64748B] border-[#DCE5EF]'
                    }`}
                  >
                    {c.trainingChecklistRequired ? 'Wajib Dicentang' : 'Tidak Wajib'}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    updateContent({
                      trainingChecklistItems: [...checklistItems, 'Syarat berkas baru'],
                    })
                  }
                  className="w-full inline-flex items-center justify-center gap-1 py-1.5 rounded-lg bg-[#17243D] text-white text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5 text-[#00C98A]" />
                  <span>Tambah Berkas</span>
                </button>
                {checklistItems.map((txt, idx) => (
                  <div key={idx} className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={txt}
                      onChange={(e) => {
                        const next = [...checklistItems];
                        next[idx] = e.target.value;
                        updateContent({ trainingChecklistItems: next });
                      }}
                      className="flex-1 px-2 py-1 text-xs rounded border border-[#DCE5EF] bg-white"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        updateContent({
                          trainingChecklistItems: checklistItems.filter((_, i) => i !== idx),
                        })
                      }
                      className="p-1 text-[#8FA4BF] hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {trainingSubList === 'form' && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() =>
                      updateContent({ trainingFormFields: getDefaultTrainingFormFields() })
                    }
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#8FA4BF] hover:text-[#17243D] cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reset</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateContent({
                        trainingFormFields: [
                          ...formFields,
                          {
                            id: createId('tf'),
                            label: `Kolom #${formFields.length + 1}`,
                            placeholder: 'Isi di sini',
                            type: 'text',
                            required: false,
                          },
                        ],
                      })
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#17243D] text-white text-[11px] font-semibold cursor-pointer"
                  >
                    <Plus className="w-3 h-3 text-[#00C98A]" />
                    <span>Tambah Kolom</span>
                  </button>
                </div>
                {formFields.map((field, fIdx) => (
                  <div
                    key={field.id}
                    className="p-2 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-1.5"
                  >
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={field.label}
                        onChange={(e) =>
                          updateContent({
                            trainingFormFields: formFields.map((it, i) =>
                              i === fIdx ? { ...it, label: e.target.value } : it
                            ),
                          })
                        }
                        className="flex-1 min-w-0 px-2 py-1 text-[11px] font-semibold rounded border border-[#DCE5EF] bg-white"
                      />
                      <select
                        value={field.type}
                        onChange={(e) =>
                          updateContent({
                            trainingFormFields: formFields.map((it, i) =>
                              i === fIdx
                                ? { ...it, type: e.target.value as CustomFieldInputType }
                                : it
                            ),
                          })
                        }
                        className="px-1.5 py-1 text-[11px] rounded border border-[#DCE5EF] bg-white"
                      >
                        <option value="text">Teks</option>
                        <option value="tel">No. WA</option>
                        <option value="email">Email</option>
                        <option value="textarea">Paragraf</option>
                        <option value="number">Angka</option>
                      </select>
                      <button
                        type="button"
                        onClick={() =>
                          updateContent({
                            trainingFormFields: formFields.filter((_, i) => i !== fIdx),
                          })
                        }
                        className="p-1 text-[#8FA4BF] hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={field.placeholder}
                        onChange={(e) =>
                          updateContent({
                            trainingFormFields: formFields.map((it, i) =>
                              i === fIdx ? { ...it, placeholder: e.target.value } : it
                            ),
                          })
                        }
                        className="flex-1 min-w-0 px-2 py-1 text-[11px] rounded border border-[#DCE5EF] bg-white"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updateContent({
                            trainingFormFields: formFields.map((it, i) =>
                              i === fIdx ? { ...it, required: !it.required } : it
                            ),
                          })
                        }
                        className={`shrink-0 px-2 py-1 rounded text-[11px] font-bold border cursor-pointer transition-colors ${
                          field.required
                            ? 'bg-[#17243D] text-white border-[#17243D]'
                            : 'bg-white text-[#64748B] border-[#DCE5EF]'
                        }`}
                      >
                        {field.required ? 'Wajib Isi' : 'Tidak Wajib'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ),
      };
    }

    // --- CAROUSEL ---
    if (selectedBlock.type === 'carousel') {
      const items = c.carouselItems ?? [];
      const updateSlide = (id: string, patch: Partial<CarouselItem>) =>
        updateContent({
          carouselItems: items.map((it) => (it.id === id ? { ...it, ...patch } : it)),
        });
      const makeSlide = (index: number): CarouselItem => ({
        id: createId('slide'),
        image: SAMPLE_CAROUSEL_IMAGES[index % SAMPLE_CAROUSEL_IMAGES.length],
        title: `Foto #${index + 1}`,
        caption: 'Tambahkan keterangan singkat di bawah foto ini.',
        url: '',
      });
      const setSlideCount = (targetCount: number) => {
        if (Number.isNaN(targetCount)) return;
        const clamped = Math.max(1, Math.min(20, Math.round(targetCount)));
        if (clamped === items.length) return;
        if (clamped < items.length) {
          updateContent({ carouselItems: items.slice(0, clamped) });
        } else {
          const additions: CarouselItem[] = [];
          for (let i = items.length; i < clamped; i++) additions.push(makeSlide(i));
          updateContent({ carouselItems: [...items, ...additions] });
        }
      };

      if (editingItemKey?.startsWith('slide:')) {
        const id = editingItemKey.slice('slide:'.length);
        const idx = items.findIndex((s) => s.id === id);
        const item = items[idx];
        if (!item) return { badge: items.length, body: renderDrillHeader('Foto Carousel') };
        return {
          badge: items.length,
          body: (
            <div className="space-y-2.5">
              {renderDrillHeader(
                item.title || `Foto #${idx + 1}`,
                () =>
                  updateContent({
                    carouselItems: removeSelectedItemByIdOrIndex(items, item.id, idx),
                  }),
                items.length <= 1
              )}
              <MediaSourceInput
                label="Gambar Slide (Upload atau URL)"
                value={item.image}
                previewFallback={CAROUSEL_SAMPLE_1_SVG}
                onChangeUrl={(url) =>
                  updateSlide(item.id, {
                    image: url || SAMPLE_CAROUSEL_IMAGES[idx % SAMPLE_CAROUSEL_IMAGES.length],
                  })
                }
                onUploadFile={(f) =>
                  handleCompressAndSet(f, { maxDimension: 1080, quality: 0.82 }, (blk, url) => ({
                    ...blk,
                    content: {
                      ...blk.content,
                      carouselItems: (blk.content.carouselItems ?? []).map((it) =>
                        it.id === item.id ? { ...it, image: url } : it
                      ),
                    },
                  }))
                }
              />
              <div>
                <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                  {label('konten.items.label.judulFoto', 'Judul Foto')}
                </label>
                <input
                  type="text"
                  value={item.title}
                  onChange={(e) => updateSlide(item.id, { title: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                  Keterangan
                </label>
                <textarea
                  rows={2}
                  value={item.caption}
                  onChange={(e) => updateSlide(item.id, { caption: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                  Link Tujuan (Opsional)
                </label>
                <input
                  type="url"
                  value={item.url ?? ''}
                  placeholder="https://..."
                  onChange={(e) => updateSlide(item.id, { url: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white"
                />
              </div>
            </div>
          ),
        };
      }

      return {
        badge: items.length,
        body: (
          <div className="space-y-2">
            <div className="p-2 rounded-lg bg-[#F8FBFE] border border-[#DCE5EF] space-y-1.5">
              <div className="text-[11px] font-bold text-[#5B708B]">
                Atur Slide
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-[#17243D]">
                  Titik Slide
                </span>
                <ToggleSwitch
                  checked={c.carouselShowDots !== false}
                  onChange={(v) => updateContent({ carouselShowDots: v })}
                  label="Titik Slide"
                />
              </div>
              {c.carouselShowDots !== false && (
                <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                  {([
                    { id: 'below', label: 'Di Bawah' },
                    { id: 'overlay', label: 'Di Atas Foto' },
                  ] as const).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateContent({ carouselDotsPosition: opt.id })}
                      className={`py-1 px-2 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                        (c.carouselDotsPosition ?? 'below') === opt.id
                          ? 'bg-[#17243D] text-white border-[#17243D]'
                          : 'bg-white text-[#17243D] border-[#DCE5EF] hover:bg-[#F0F5FA]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-[#17243D]">
                  Tombol Panah
                </span>
                <ToggleSwitch
                  checked={c.carouselShowArrows !== false}
                  onChange={(v) => updateContent({ carouselShowArrows: v })}
                  label="Tombol Panah"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-[#17243D]">
                  Scrollbar
                </span>
                <ToggleSwitch
                  checked={Boolean(c.carouselShowScrollbar)}
                  onChange={(v) => updateContent({ carouselShowScrollbar: v })}
                  label="Scrollbar"
                />
              </div>
            </div>
            <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF]">
              <span className="text-xs font-semibold text-[#17243D]">Jumlah Foto</span>
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setSlideCount(items.length - 1)}
                  disabled={items.length <= 1}
                  className="w-6 h-6 rounded border border-[#DCE5EF] bg-white text-xs font-bold cursor-pointer disabled:opacity-40"
                >
                  -
                </button>
                <span className="w-8 text-center text-xs font-bold tabular-nums">
                  {items.length}
                </span>
                <button
                  type="button"
                  onClick={() => setSlideCount(items.length + 1)}
                  disabled={items.length >= 20}
                  className="w-6 h-6 rounded border border-[#DCE5EF] bg-white text-xs font-bold cursor-pointer disabled:opacity-40"
                >
                  +
                </button>
              </div>
            </div>
            <button
              type="button"
              disabled={items.length >= 20}
              onClick={() => {
                const nextSlide = makeSlide(items.length);
                updateContent({ carouselItems: [...items, nextSlide] });
                setEditingItemKey(`slide:${nextSlide.id}`);
              }}
              className="w-full inline-flex items-center justify-center gap-1 py-1.5 rounded-lg bg-[#17243D] text-white text-xs font-semibold cursor-pointer disabled:opacity-45"
            >
              <Plus className="w-3.5 h-3.5 text-[#00C98A]" />
              <span>Tambah Slide ({items.length}/20)</span>
            </button>

            {items.map((item, idx) => (
              <div
                key={item.id}
                onClick={() => setEditingItemKey(`slide:${item.id}`)}
                className="p-2 rounded-lg border border-[#DCE5EF] bg-white hover:border-[#00C98A] flex items-center gap-2 cursor-pointer"
              >
                <img
                  src={item.image || CAROUSEL_SAMPLE_1_SVG}
                  alt={item.title}
                  className="w-8 h-8 rounded border border-[#DCE5EF] object-cover shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-[#17243D] truncate">
                    {item.title || `Foto #${idx + 1}`}
                  </div>
                  <div className="text-[11px] text-[#8FA4BF] truncate">{item.caption}</div>
                </div>
                <ItemOverflowMenu
                  onEdit={() => setEditingItemKey(`slide:${item.id}`)}
                  onMoveUp={() =>
                    updateContent({ carouselItems: moveArrayItem(items, idx, -1) })
                  }
                  onMoveDown={() =>
                    updateContent({ carouselItems: moveArrayItem(items, idx, 1) })
                  }
                  disableMoveUp={idx === 0}
                  disableMoveDown={idx === items.length - 1}
                  disableDelete={items.length <= 1}
                  onDelete={() => {
                    updateContent({
                      carouselItems: removeSelectedItemByIdOrIndex(items, item.id, idx),
                    });
                    if (editingItemKey === `slide:${item.id}`) setEditingItemKey(null);
                  }}
                />
              </div>
            ))}
          </div>
        ),
      };
    }

    // --- SOCIAL LINKS ---
    if (selectedBlock.type === 'social') {
      const items = c.socialItems ?? [];
      const updateSocial = (id: string, patch: Partial<SocialLinkItem>) =>
        updateContent({
          socialItems: items.map((it) => (it.id === id ? { ...it, ...patch } : it)),
        });

      if (editingItemKey?.startsWith('soc:')) {
        const id = editingItemKey.slice('soc:'.length);
        const item = items.find((i) => i.id === id);
        if (!item) return { badge: items.length, body: renderDrillHeader('Ikon Sosmed') };
        const meta = SOCIAL_PLATFORMS[item.platform];
        return {
          badge: items.length,
          body: (
            <div className="space-y-2.5">
              {renderDrillHeader(meta.label, () =>
                updateContent({
                  socialItems: removeSelectedItemByIdOrIndex(items, item.id),
                })
              )}
              <div>
                <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                  {label('konten.items.label.platformSosmed', 'Platform')}
                </label>
                <select
                  value={item.platform}
                  onChange={(e) => {
                    const nextPlat = e.target.value as SocialPlatform;
                    const nextMeta = SOCIAL_PLATFORMS[nextPlat];
                    updateSocial(item.id, {
                      platform: nextPlat,
                      url:
                        !item.url || item.url === meta.placeholderUrl
                          ? nextMeta.placeholderUrl
                          : item.url,
                    });
                  }}
                  className="w-full px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-[#DCE5EF] bg-white"
                >
                  {SOCIAL_PLATFORM_LIST.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                  URL Profil
                </label>
                <input
                  type="url"
                  value={item.url}
                  placeholder={meta.placeholderUrl}
                  onChange={(e) => updateSocial(item.id, { url: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white"
                />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#17243D]">Tampilkan Ikon</span>
                <ToggleSwitch
                  checked={item.visible}
                  onChange={(v) => updateSocial(item.id, { visible: v })}
                  label="Tampilkan Ikon"
                />
              </div>
            </div>
          ),
        };
      }

      return {
        badge: items.length,
        body: (
          <div className="space-y-2">
            <div className="flex items-center gap-1.5">
              <select
                value={newSocialPlatform}
                onChange={(e) => setNewSocialPlatform(e.target.value as SocialPlatform)}
                className="flex-1 min-w-0 px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white"
              >
                {SOCIAL_PLATFORM_LIST.map((plat) => (
                  <option key={plat.id} value={plat.id}>
                    {plat.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => {
                  const meta = SOCIAL_PLATFORMS[newSocialPlatform];
                  const next: SocialLinkItem = {
                    id: createId(`soc_${newSocialPlatform}`),
                    platform: newSocialPlatform,
                    url: meta.placeholderUrl,
                    visible: true,
                  };
                  updateContent({ socialItems: [...items, next] });
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#17243D] text-white text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-[#00C98A]" />
                <span>Tambah</span>
              </button>
            </div>
            {items.map((item, idx) => {
              const meta = SOCIAL_PLATFORMS[item.platform];
              return (
                <div
                  key={item.id}
                  onClick={() => setEditingItemKey(`soc:${item.id}`)}
                  className="p-2 rounded-lg border border-[#DCE5EF] bg-white hover:border-[#00C98A] flex items-center gap-2 cursor-pointer"
                >
                  <span
                    style={{ backgroundColor: meta.brandColor }}
                    className="w-7 h-7 rounded-md text-white inline-flex items-center justify-center shrink-0"
                  >
                    <SocialGlyph platform={item.platform} className="w-3.5 h-3.5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-[#17243D] truncate">{meta.label}</div>
                    <div className="text-[11px] text-[#8FA4BF] truncate">{item.url}</div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      updateSocial(item.id, { visible: !item.visible });
                    }}
                    className="p-1 text-[#8FA4BF] hover:text-[#17243D] cursor-pointer"
                    title={item.visible ? 'Sembunyikan' : 'Tampilkan'}
                  >
                    {item.visible ? (
                      <Eye className="w-3.5 h-3.5 text-[#00C98A]" />
                    ) : (
                      <EyeOff className="w-3.5 h-3.5" />
                    )}
                  </button>
                  <ItemOverflowMenu
                    onEdit={() => setEditingItemKey(`soc:${item.id}`)}
                    onMoveUp={() => updateContent({ socialItems: moveArrayItem(items, idx, -1) })}
                    onMoveDown={() => updateContent({ socialItems: moveArrayItem(items, idx, 1) })}
                    disableMoveUp={idx === 0}
                    disableMoveDown={idx === items.length - 1}
                    onDelete={() => {
                      updateContent({
                        socialItems: removeSelectedItemByIdOrIndex(items, item.id, idx),
                      });
                      if (editingItemKey === `soc:${item.id}`) setEditingItemKey(null);
                    }}
                  />
                </div>
              );
            })}
          </div>
        ),
      };
    }

    // --- SOCIAL FOLLOWER ---
    if (selectedBlock.type === 'social_follower') {
      const accounts = c.socialFollowerAccounts ?? [];
      const makeAcc = (platform: SocialPlatform): SocialFollowerAccount => {
        const meta = SOCIAL_PLATFORMS[platform] ?? SOCIAL_PLATFORMS.instagram;
        return {
          id: createId(`sfa_${platform}`),
          platform,
          avatar: '',
          accountName: 'Nama Usaha Anda',
          handle: '@namausaha',
          accountUrl: meta.placeholderUrl,
          verified: true,
          postsCount: '128',
          postsLabel: 'Postingan',
          followers: '45,8 rb',
          followersLabel: 'Follower',
          following: '312',
          followingLabel: 'Mengikuti',
          bio: '',
          followLabel: 'Ikuti',
        };
      };
      const updateAcc = (id: string, patch: Partial<SocialFollowerAccount>) =>
        updateContent({
          socialFollowerAccounts: accounts.map((a) => (a.id === id ? { ...a, ...patch } : a)),
        });

      if (editingItemKey?.startsWith('sfa:')) {
        const id = editingItemKey.slice('sfa:'.length);
        const acc = accounts.find((a) => a.id === id);
        if (!acc) return { badge: accounts.length, body: renderDrillHeader('Akun Sosmed') };
        const meta = SOCIAL_PLATFORMS[acc.platform] ?? SOCIAL_PLATFORMS.instagram;
        return {
          badge: accounts.length,
          body: (
            <div className="space-y-2.5">
              {renderDrillHeader(acc.accountName || meta.label, () =>
                updateContent({
                  socialFollowerAccounts: removeSelectedItemByIdOrIndex(accounts, acc.id),
                })
              )}
              <div>
                <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                  Platform
                </label>
                <select
                  value={acc.platform}
                  onChange={(e) => {
                    const nextPlat = e.target.value as SocialPlatform;
                    const nextMeta = SOCIAL_PLATFORMS[nextPlat];
                    updateAcc(acc.id, {
                      platform: nextPlat,
                      accountUrl:
                        !acc.accountUrl || acc.accountUrl === meta.placeholderUrl
                          ? nextMeta.placeholderUrl
                          : acc.accountUrl,
                    });
                  }}
                  className="w-full px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-[#DCE5EF] bg-white"
                >
                  {SOCIAL_PLATFORM_LIST.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>
              <MediaSourceInput
                label="Foto Profil Akun"
                value={acc.avatar ?? ''}
                placeholder="URL Foto Profil (opsional)"
                onChangeUrl={(url) => updateAcc(acc.id, { avatar: url })}
                onUploadFile={(f) =>
                  handleCompressAndSet(f, { maxDimension: 512, quality: 0.85 }, (blk, url) => ({
                    ...blk,
                    content: {
                      ...blk.content,
                      socialFollowerAccounts: (blk.content.socialFollowerAccounts ?? []).map((a) =>
                        a.id === acc.id ? { ...a, avatar: url } : a
                      ),
                    },
                  }))
                }
                onClear={acc.avatar ? () => updateAcc(acc.id, { avatar: '' }) : undefined}
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={acc.accountName}
                  placeholder="Nama Akun"
                  onChange={(e) => updateAcc(acc.id, { accountName: e.target.value })}
                  className="px-2 py-1.5 text-xs font-semibold rounded border border-[#DCE5EF] bg-white"
                />
                <input
                  type="text"
                  value={acc.handle}
                  placeholder="@handle"
                  onChange={(e) => updateAcc(acc.id, { handle: e.target.value })}
                  className="px-2 py-1.5 text-xs rounded border border-[#DCE5EF] bg-white"
                />
                <input
                  type="text"
                  value={acc.followLabel ?? 'Ikuti'}
                  placeholder="Teks Tombol"
                  onChange={(e) => updateAcc(acc.id, { followLabel: e.target.value })}
                  className="px-2 py-1.5 text-xs rounded border border-[#DCE5EF] bg-white"
                />
                <input
                  type="url"
                  value={acc.accountUrl ?? ''}
                  placeholder={meta.placeholderUrl}
                  onChange={(e) => updateAcc(acc.id, { accountUrl: e.target.value })}
                  className="px-2 py-1.5 text-xs rounded border border-[#DCE5EF] bg-white"
                />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#17243D]">Centang Verifikasi</span>
                <ToggleSwitch
                  checked={acc.verified ?? true}
                  onChange={(v) => updateAcc(acc.id, { verified: v })}
                  label="Centang Verifikasi"
                />
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                <div className="space-y-1">
                  <input
                    type="text"
                    value={acc.postsCount ?? ''}
                    placeholder="128"
                    onChange={(e) => updateAcc(acc.id, { postsCount: e.target.value })}
                    className="w-full px-1.5 py-1 text-[11px] font-bold text-center rounded border border-[#DCE5EF] bg-white"
                  />
                  <input
                    type="text"
                    value={acc.postsLabel ?? 'Postingan'}
                    onChange={(e) => updateAcc(acc.id, { postsLabel: e.target.value })}
                    className="w-full px-1 py-0.5 text-[11px] text-center rounded border border-[#DCE5EF] bg-white"
                  />
                </div>
                <div className="space-y-1">
                  <input
                    type="text"
                    value={acc.followers ?? ''}
                    placeholder="45,8 rb"
                    onChange={(e) => updateAcc(acc.id, { followers: e.target.value })}
                    className="w-full px-1.5 py-1 text-[11px] font-bold text-center rounded border border-[#DCE5EF] bg-white"
                  />
                  <input
                    type="text"
                    value={acc.followersLabel ?? 'Follower'}
                    onChange={(e) => updateAcc(acc.id, { followersLabel: e.target.value })}
                    className="w-full px-1 py-0.5 text-[11px] text-center rounded border border-[#DCE5EF] bg-white"
                  />
                </div>
                <div className="space-y-1">
                  <input
                    type="text"
                    value={acc.following ?? ''}
                    placeholder="312"
                    onChange={(e) => updateAcc(acc.id, { following: e.target.value })}
                    className="w-full px-1.5 py-1 text-[11px] font-bold text-center rounded border border-[#DCE5EF] bg-white"
                  />
                  <input
                    type="text"
                    value={acc.followingLabel ?? 'Mengikuti'}
                    onChange={(e) => updateAcc(acc.id, { followingLabel: e.target.value })}
                    className="w-full px-1 py-0.5 text-[11px] text-center rounded border border-[#DCE5EF] bg-white"
                  />
                </div>
              </div>
              <textarea
                rows={2}
                value={acc.bio ?? ''}
                placeholder="Bio singkat (opsional)..."
                onChange={(e) => updateAcc(acc.id, { bio: e.target.value })}
                className="w-full px-2 py-1 text-xs rounded border border-[#DCE5EF] bg-white resize-y"
              />

              {/* Opsi Tombol Dropdown Postingan (Foto / Video Embed) */}
              <div className="p-2.5 rounded-lg bg-[#F8FBFE] border border-[#DCE5EF] space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-bold text-[#17243D]">
                      Tombol Dropdown Postingan
                    </div>
                    <div className="text-[11px] text-[#64748B]">
                      Tampilkan / embed postingan foto atau video di dalam kartu
                    </div>
                  </div>
                  <ToggleSwitch
                    checked={Boolean(acc.showPostsDropdown)}
                    onChange={(v) => {
                      const existingPosts = acc.posts ?? [];
                      updateAcc(acc.id, {
                        showPostsDropdown: v,
                        postsDropdownLabel: acc.postsDropdownLabel || 'Lihat Postingan',
                        posts:
                          v && existingPosts.length === 0
                            ? [
                                {
                                  id: createId('sfap'),
                                  mediaType: 'image',
                                  imageUrl: SAMPLE_CAROUSEL_IMAGES[0],
                                  videoUrl: '',
                                  caption: 'Contoh postingan terbaru dari akun ini.',
                                  url: acc.accountUrl || '',
                                },
                              ]
                            : existingPosts,
                      });
                    }}
                    label="Aktifkan tombol dropdown postingan"
                  />
                </div>

                {acc.showPostsDropdown && (() => {
                  const accPosts = acc.posts ?? [];
                  const updateAccPost = (postId: string, patch: Partial<SocialPostItem>) => {
                    updateAcc(acc.id, {
                      posts: accPosts.map((p) => (p.id === postId ? { ...p, ...patch } : p)),
                    });
                  };
                  const addAccPost = (mediaType: 'image' | 'video') => {
                    const nextPost: SocialPostItem = {
                      id: createId('sfap'),
                      mediaType,
                      imageUrl:
                        SAMPLE_CAROUSEL_IMAGES[accPosts.length % SAMPLE_CAROUSEL_IMAGES.length],
                      videoUrl: '',
                      caption:
                        mediaType === 'video'
                          ? `Video embed #${accPosts.length + 1}`
                          : `Postingan foto #${accPosts.length + 1}`,
                      url: '',
                    };
                    updateAcc(acc.id, { posts: [...accPosts, nextPost] });
                  };
                  return (
                    <div className="space-y-2 pt-1.5 border-t border-[#DCE5EF]">
                      <div className="grid grid-cols-2 gap-1.5">
                        <div className="space-y-1">
                          <label className="block text-[11px] font-semibold text-[#5B708B]">
                            Teks Tombol Dropdown
                          </label>
                          <input
                            type="text"
                            value={acc.postsDropdownLabel ?? 'Lihat Postingan'}
                            placeholder="Lihat Postingan"
                            onChange={(e) =>
                              updateAcc(acc.id, { postsDropdownLabel: e.target.value })
                            }
                            className="w-full px-2 py-1 text-[11px] rounded border border-[#DCE5EF] bg-white"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="block text-[11px] font-semibold text-[#5B708B]">
                            Rasio Media
                          </label>
                          <select
                            value={acc.postsRatio ?? '4/5'}
                            onChange={(e) =>
                              updateAcc(acc.id, {
                                postsRatio: e.target.value as
                                  | '1/1'
                                  | '4/5'
                                  | '3/4'
                                  | '16/9'
                                  | '9/16',
                              })
                            }
                            className="w-full px-2 py-1 text-[11px] rounded border border-[#DCE5EF] bg-white"
                          >
                            <option value="1/1">1:1 (Persegi)</option>
                            <option value="4/5">4:5 (Potret IG)</option>
                            <option value="3/4">3:4 (Potret)</option>
                            <option value="16/9">16:9 (Video / YouTube)</option>
                            <option value="9/16">9:16 (Reels / TikTok)</option>
                          </select>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold text-[#17243D]">
                          Terbuka secara Default
                        </span>
                        <ToggleSwitch
                          checked={Boolean(acc.postsDefaultOpen)}
                          onChange={(v) => updateAcc(acc.id, { postsDefaultOpen: v })}
                          label="Buka dropdown postingan secara default"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => addAccPost('image')}
                          className="inline-flex items-center justify-center gap-1 py-1.5 rounded-lg bg-[#17243D] text-white text-[11px] font-semibold cursor-pointer"
                        >
                          <ImageIcon className="w-3.5 h-3.5 text-[#00C98A]" />
                          <span>+ Foto</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => addAccPost('video')}
                          className="inline-flex items-center justify-center gap-1 py-1.5 rounded-lg bg-[#0F172A] text-white text-[11px] font-semibold cursor-pointer"
                        >
                          <Video className="w-3.5 h-3.5 text-[#00C98A]" />
                          <span>+ Video Embed</span>
                        </button>
                      </div>

                      {accPosts.length === 0 ? (
                        <div className="text-[11px] text-[#64748B] text-center py-2 bg-white rounded border border-dashed border-[#CBD5E1]">
                          Belum ada postingan. Klik + Foto atau + Video Embed di atas.
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {accPosts.map((post, pIdx) => (
                            <div
                              key={post.id}
                              className="p-2 rounded-lg bg-white border border-[#DCE5EF] space-y-2"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[11px] font-bold text-[#17243D]">
                                  Postingan #{pIdx + 1}
                                </span>
                                <div className="inline-flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateAccPost(post.id, { mediaType: 'image' })
                                    }
                                    className={`px-2 py-0.5 rounded text-[11px] font-semibold border cursor-pointer ${
                                      (post.mediaType ?? 'image') === 'image'
                                        ? 'bg-[#17243D] text-white border-[#17243D]'
                                        : 'bg-[#F8FBFE] text-[#475569] border-[#DCE5EF]'
                                    }`}
                                  >
                                    Foto
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateAccPost(post.id, { mediaType: 'video' })
                                    }
                                    className={`px-2 py-0.5 rounded text-[11px] font-semibold border cursor-pointer ${
                                      post.mediaType === 'video'
                                        ? 'bg-[#17243D] text-white border-[#17243D]'
                                        : 'bg-[#F8FBFE] text-[#475569] border-[#DCE5EF]'
                                    }`}
                                  >
                                    Video
                                  </button>
                                  <button
                                    type="button"
                                    title="Hapus postingan"
                                    onClick={() =>
                                      updateAcc(acc.id, {
                                        posts: accPosts.filter((p) => p.id !== post.id),
                                      })
                                    }
                                    className="p-1 rounded text-rose-500 hover:bg-rose-50 cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>

                              {post.mediaType === 'video' && (
                                <input
                                  type="url"
                                  value={post.videoUrl ?? ''}
                                  placeholder="URL Video (YouTube, TikTok, Reels, FB, atau MP4)"
                                  onChange={(e) =>
                                    updateAccPost(post.id, { videoUrl: e.target.value })
                                  }
                                  className="w-full px-2 py-1 text-[11px] rounded border border-[#DCE5EF] bg-[#F8FBFE]"
                                />
                              )}

                              <MediaSourceInput
                                label={
                                  post.mediaType === 'video'
                                    ? 'Thumbnail Video (Opsional)'
                                    : 'Foto Postingan'
                                }
                                value={post.imageUrl}
                                previewFallback={CAROUSEL_SAMPLE_1_SVG}
                                onChangeUrl={(url) =>
                                  updateAccPost(post.id, {
                                    imageUrl:
                                      url ||
                                      SAMPLE_CAROUSEL_IMAGES[
                                        pIdx % SAMPLE_CAROUSEL_IMAGES.length
                                      ],
                                  })
                                }
                                onUploadFile={(f) =>
                                  handleCompressAndSet(
                                    f,
                                    { maxDimension: 1080, quality: 0.82 },
                                    (blk, url) => ({
                                      ...blk,
                                      content: {
                                        ...blk.content,
                                        socialFollowerAccounts: (
                                          blk.content.socialFollowerAccounts ?? []
                                        ).map((a) =>
                                          a.id === acc.id
                                            ? {
                                                ...a,
                                                posts: (a.posts ?? []).map((p) =>
                                                  p.id === post.id
                                                    ? { ...p, imageUrl: url }
                                                    : p
                                                ),
                                              }
                                            : a
                                        ),
                                      },
                                    })
                                  )
                                }
                              />

                              <input
                                type="text"
                                value={post.caption}
                                placeholder="Caption singkat (opsional)..."
                                onChange={(e) =>
                                  updateAccPost(post.id, { caption: e.target.value })
                                }
                                className="w-full px-2 py-1 text-[11px] rounded border border-[#DCE5EF] bg-white"
                              />
                              <input
                                type="url"
                                value={post.url ?? ''}
                                placeholder="Tautan ke postingan asli (opsional)"
                                onChange={(e) =>
                                  updateAccPost(post.id, { url: e.target.value })
                                }
                                className="w-full px-2 py-1 text-[11px] rounded border border-[#DCE5EF] bg-white"
                              />
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
            </div>
          ),
        };
      }

      return {
        badge: accounts.length,
        body: (
          <div className="space-y-2">
            <div className="flex items-center gap-1.5">
              <select
                value={newSocialFollowerPlatform}
                onChange={(e) => setNewSocialFollowerPlatform(e.target.value as SocialPlatform)}
                className="flex-1 min-w-0 px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white"
              >
                {SOCIAL_PLATFORM_LIST.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => {
                  const next = makeAcc(newSocialFollowerPlatform);
                  updateContent({ socialFollowerAccounts: [...accounts, next] });
                  setEditingItemKey(`sfa:${next.id}`);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#17243D] text-white text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-[#00C98A]" />
                <span>Tambah</span>
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                const existing = new Set(accounts.map((a) => a.platform));
                const popular: SocialPlatform[] = [
                  'instagram',
                  'tiktok',
                  'facebook',
                  'youtube',
                  'threads',
                  'twitter',
                  'telegram',
                ];
                const additions = popular.filter((p) => !existing.has(p)).map(makeAcc);
                if (additions.length > 0) {
                  updateContent({ socialFollowerAccounts: [...accounts, ...additions] });
                }
              }}
              className="w-full py-1.5 px-2.5 rounded-lg border border-[#DCE5EF] bg-[#F0F5FA] hover:border-[#00C98A] text-[11px] font-semibold text-[#17243D] cursor-pointer"
            >
              + Tambah Cepat Sosmed Populer
            </button>

            {accounts.map((acc, idx) => {
              const meta = SOCIAL_PLATFORMS[acc.platform] ?? SOCIAL_PLATFORMS.instagram;
              return (
                <div
                  key={acc.id}
                  onClick={() => setEditingItemKey(`sfa:${acc.id}`)}
                  className="p-2 rounded-lg border border-[#DCE5EF] bg-white hover:border-[#00C98A] flex items-center gap-2 cursor-pointer"
                >
                  <span
                    style={{ backgroundColor: meta.brandColor }}
                    className="w-7 h-7 rounded-md text-white inline-flex items-center justify-center shrink-0"
                  >
                    <SocialGlyph platform={acc.platform} className="w-3.5 h-3.5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-[#17243D] truncate">
                      {acc.accountName || meta.label}
                    </div>
                    <div className="text-[11px] text-[#8FA4BF] truncate">
                      {acc.handle} · {acc.followers} {acc.followersLabel || 'Follower'}
                    </div>
                  </div>
                  <ItemOverflowMenu
                    onEdit={() => setEditingItemKey(`sfa:${acc.id}`)}
                    onMoveUp={() =>
                      updateContent({
                        socialFollowerAccounts: moveArrayItem(accounts, idx, -1),
                      })
                    }
                    onMoveDown={() =>
                      updateContent({
                        socialFollowerAccounts: moveArrayItem(accounts, idx, 1),
                      })
                    }
                    disableMoveUp={idx === 0}
                    disableMoveDown={idx === accounts.length - 1}
                    onDelete={() => {
                      updateContent({
                        socialFollowerAccounts: removeSelectedItemByIdOrIndex(
                          accounts,
                          acc.id,
                          idx
                        ),
                      });
                      if (editingItemKey === `sfa:${acc.id}`) setEditingItemKey(null);
                    }}
                  />
                </div>
              );
            })}
          </div>
        ),
      };
    }

    // --- SOCIAL FEED POSTS ---
    if (selectedBlock.type === 'social_feed') {
      const posts = c.socialFeedPosts ?? [];
      const updatePost = (id: string, patch: Partial<SocialPostItem>) =>
        updateContent({
          socialFeedPosts: posts.map((p) => (p.id === id ? { ...p, ...patch } : p)),
        });
      const makePost = (index: number): SocialPostItem => ({
        id: createId('sfp'),
        mediaType: 'image',
        imageUrl: SAMPLE_CAROUSEL_IMAGES[index % SAMPLE_CAROUSEL_IMAGES.length],
        videoUrl: '',
        caption: `Postingan #${index + 1} — tambahkan cerita atau detail konten Anda di sini.`,
        likes: '245',
        comments: '18',
        url: '',
      });
      const setPostCount = (target: number) => {
        const clamped = Math.max(1, Math.min(20, Math.round(target)));
        if (clamped === posts.length) return;
        if (clamped < posts.length) {
          updateContent({ socialFeedPosts: posts.slice(0, clamped) });
        } else {
          const additions: SocialPostItem[] = [];
          for (let i = posts.length; i < clamped; i++) additions.push(makePost(i));
          updateContent({ socialFeedPosts: [...posts, ...additions] });
        }
      };

      if (editingItemKey?.startsWith('sfp:')) {
        const id = editingItemKey.slice('sfp:'.length);
        const idx = posts.findIndex((p) => p.id === id);
        const post = posts[idx];
        if (!post) return { badge: posts.length, body: renderDrillHeader('Postingan') };
        return {
          badge: posts.length,
          body: (
            <div className="space-y-2.5">
              {renderDrillHeader(
                `Postingan #${idx + 1}`,
                () =>
                  updateContent({
                    socialFeedPosts: removeSelectedItemByIdOrIndex(posts, post.id, idx),
                  }),
                posts.length <= 1
              )}
              <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF]">
                <button
                  type="button"
                  onClick={() => updatePost(post.id, { mediaType: 'image' })}
                  className={`py-1 rounded text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer ${
                    post.mediaType === 'image' ? 'bg-[#17243D] text-white' : 'text-[#8FA4BF]'
                  }`}
                >
                  <ImageIcon className="w-3 h-3" />
                  <span>Gambar</span>
                </button>
                <button
                  type="button"
                  onClick={() => updatePost(post.id, { mediaType: 'video' })}
                  className={`py-1 rounded text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer ${
                    post.mediaType === 'video' ? 'bg-[#17243D] text-white' : 'text-[#8FA4BF]'
                  }`}
                >
                  <Video className="w-3 h-3" />
                  <span>Video</span>
                </button>
              </div>

              {post.mediaType === 'video' && (
                <div className="space-y-1.5">
                  <label className="block text-[11px] font-semibold text-[#17243D]">
                    Link Video atau Upload
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="url"
                      value={post.videoUrl?.startsWith('data:') ? '' : post.videoUrl ?? ''}
                      placeholder="https://..."
                      onChange={(e) => updatePost(post.id, { videoUrl: e.target.value })}
                      className="flex-1 min-w-0 px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white"
                    />
                    <label className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#DCE5EF] bg-[#F0F5FA] text-[11px] font-semibold text-[#17243D] cursor-pointer">
                      <Upload className="w-3.5 h-3.5 text-[#00C98A]" />
                      <span>Video</span>
                      <input
                        type="file"
                        accept="video/*"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          e.target.value = '';
                          if (!file) return;
                          onSetUploadError(null);
                          try {
                            const videoData = await readVideoFileSafe(file, 12);
                            updatePost(post.id, { videoUrl: videoData, mediaType: 'video' });
                          } catch (err) {
                            onSetUploadError(
                              err instanceof Error ? err.message : 'Gagal membaca file video.'
                            );
                          }
                        }}
                      />
                    </label>
                  </div>
                </div>
              )}

              <MediaSourceInput
                label={post.mediaType === 'video' ? 'Thumbnail Video' : 'Foto Postingan'}
                value={post.imageUrl}
                previewFallback={CAROUSEL_SAMPLE_1_SVG}
                onChangeUrl={(url) =>
                  updatePost(post.id, {
                    imageUrl: url || SAMPLE_CAROUSEL_IMAGES[idx % SAMPLE_CAROUSEL_IMAGES.length],
                  })
                }
                onUploadFile={(f) =>
                  handleCompressAndSet(f, { maxDimension: 1080, quality: 0.82 }, (blk, url) => ({
                    ...blk,
                    content: {
                      ...blk.content,
                      socialFeedPosts: (blk.content.socialFeedPosts ?? []).map((p) =>
                        p.id === post.id ? { ...p, imageUrl: url } : p
                      ),
                    },
                  }))
                }
              />

              <textarea
                rows={2}
                value={post.caption}
                placeholder="Caption postingan..."
                onChange={(e) => updatePost(post.id, { caption: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white resize-y"
              />
              <div className="grid grid-cols-3 gap-1.5">
                <input
                  type="text"
                  value={post.likes ?? ''}
                  placeholder="Suka"
                  onChange={(e) => updatePost(post.id, { likes: e.target.value })}
                  className="px-2 py-1 text-xs rounded border border-[#DCE5EF] bg-white tabular-nums"
                />
                <input
                  type="text"
                  value={post.comments ?? ''}
                  placeholder="Komen"
                  onChange={(e) => updatePost(post.id, { comments: e.target.value })}
                  className="px-2 py-1 text-xs rounded border border-[#DCE5EF] bg-white tabular-nums"
                />
                <input
                  type="url"
                  value={post.url ?? ''}
                  placeholder="Link"
                  onChange={(e) => updatePost(post.id, { url: e.target.value })}
                  className="px-2 py-1 text-xs rounded border border-[#DCE5EF] bg-white"
                />
              </div>
            </div>
          ),
        };
      }

      return {
        badge: posts.length,
        body: (
          <div className="space-y-2">
            <div className="p-2 rounded-lg bg-[#F8FBFE] border border-[#DCE5EF] space-y-1.5">
              <div className="text-[11px] font-bold text-[#5B708B]">
                Opsi Titik Slide (Dots)
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-[#17243D]">
                  Tampilkan Titik Slide
                </span>
                <ToggleSwitch
                  checked={c.socialFeedShowDots !== false}
                  onChange={(v) => updateContent({ socialFeedShowDots: v })}
                  label="Tampilkan atau sembunyikan titik indikator slide postingan"
                />
              </div>
              {c.socialFeedShowDots !== false && (
                <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                  {([
                    { id: 'below', label: 'Di Bawah Foto' },
                    { id: 'overlay', label: 'Mengambang di Atas Foto' },
                  ] as const).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateContent({ socialFeedDotsPosition: opt.id })}
                      className={`py-1 px-2 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                        (c.socialFeedDotsPosition ?? 'below') === opt.id
                          ? 'bg-[#17243D] text-white border-[#17243D]'
                          : 'bg-white text-[#17243D] border-[#DCE5EF] hover:bg-[#F0F5FA]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF]">
              <span className="text-xs font-semibold text-[#17243D]">Jumlah Postingan</span>
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setPostCount(posts.length - 1)}
                  disabled={posts.length <= 1}
                  className="w-6 h-6 rounded border border-[#DCE5EF] bg-white text-xs font-bold cursor-pointer disabled:opacity-40"
                >
                  -
                </button>
                <span className="w-8 text-center text-xs font-bold tabular-nums">
                  {posts.length}
                </span>
                <button
                  type="button"
                  onClick={() => setPostCount(posts.length + 1)}
                  disabled={posts.length >= 20}
                  className="w-6 h-6 rounded border border-[#DCE5EF] bg-white text-xs font-bold cursor-pointer disabled:opacity-40"
                >
                  +
                </button>
              </div>
            </div>
            <button
              type="button"
              disabled={posts.length >= 20}
              onClick={() => {
                const next = makePost(posts.length);
                updateContent({ socialFeedPosts: [...posts, next] });
                setEditingItemKey(`sfp:${next.id}`);
              }}
              className="w-full inline-flex items-center justify-center gap-1 py-1.5 rounded-lg bg-[#17243D] text-white text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-[#00C98A]" />
              <span>Tambah Postingan ({posts.length}/20)</span>
            </button>
            {posts.map((post, idx) => (
              <div
                key={post.id}
                onClick={() => setEditingItemKey(`sfp:${post.id}`)}
                className="p-2 rounded-lg border border-[#DCE5EF] bg-white hover:border-[#00C98A] flex items-center gap-2 cursor-pointer"
              >
                <img
                  src={post.imageUrl || CAROUSEL_SAMPLE_1_SVG}
                  alt={`Post ${idx + 1}`}
                  className="w-8 h-8 rounded border border-[#DCE5EF] object-cover shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-[#17243D] truncate">
                    Postingan #{idx + 1} · {post.mediaType === 'video' ? 'Video' : 'Gambar'}
                  </div>
                  <div className="text-[11px] text-[#8FA4BF] truncate">{post.caption}</div>
                </div>
                <ItemOverflowMenu
                  onEdit={() => setEditingItemKey(`sfp:${post.id}`)}
                  onMoveUp={() =>
                    updateContent({ socialFeedPosts: moveArrayItem(posts, idx, -1) })
                  }
                  onMoveDown={() =>
                    updateContent({ socialFeedPosts: moveArrayItem(posts, idx, 1) })
                  }
                  disableMoveUp={idx === 0}
                  disableMoveDown={idx === posts.length - 1}
                  disableDelete={posts.length <= 1}
                  onDelete={() => {
                    updateContent({
                      socialFeedPosts: removeSelectedItemByIdOrIndex(posts, post.id, idx),
                    });
                    if (editingItemKey === `sfp:${post.id}`) setEditingItemKey(null);
                  }}
                />
              </div>
            ))}
          </div>
        ),
      };
    }

    // --- CATEGORY TABS ---
    if (selectedBlock.type === 'category_tabs') {
      const buttons = c.categoryButtons ?? [];
      const actionMode = c.categoryActionMode ?? 'filter';
      const updateBtn = (id: string, patch: Partial<CategoryJumpItem>) =>
        updateContent({
          categoryButtons: buttons.map((b) => (b.id === id ? { ...b, ...patch } : b)),
        });

      if (editingItemKey?.startsWith('cat:')) {
        const id = editingItemKey.slice('cat:'.length);
        const btn = buttons.find((b) => b.id === id);
        if (!btn) return { badge: buttons.length, body: renderDrillHeader('Tombol Kategori') };
        const selectedTargetIds = Array.isArray(btn.targetIds) ? btn.targetIds : [];
        const selectedTargetSet = new Set(selectedTargetIds);
        const targetGroups = listCategoryTargets(allBlocks, selectedBlock.id);
        const toggleTargetKey = (key: string) => {
          const next = selectedTargetSet.has(key)
            ? selectedTargetIds.filter((k) => k !== key)
            : [...selectedTargetIds, key];
          updateBtn(btn.id, { targetIds: next });
        };

        return {
          badge: buttons.length,
          body: (
            <div className="space-y-2.5">
              {renderDrillHeader(btn.label || 'Kategori', () =>
                updateContent({
                  categoryButtons: removeSelectedItemByIdOrIndex(buttons, btn.id),
                })
              )}
              <div>
                <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                  {label('konten.items.label.labelTombolKategori', 'Label Tombol')}
                </label>
                <input
                  type="text"
                  value={btn.label}
                  onChange={(e) => {
                    const prevSync = !btn.targetTitle || btn.targetTitle === btn.label;
                    updateBtn(btn.id, {
                      label: e.target.value,
                      ...(prevSync ? { targetTitle: e.target.value } : {}),
                    });
                  }}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white"
                />
              </div>

              <div className="rounded-lg border border-[#DCE5EF] bg-[#F8FBFE] p-2 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-[#17243D]">
                    Ikon / Emoji Kategori
                  </span>
                  {(btn.emoji || btn.image) && (
                    <button
                      type="button"
                      onClick={() => updateBtn(btn.id, { emoji: '', image: '' })}
                      className="text-[11px] font-semibold text-rose-600 hover:underline cursor-pointer"
                    >
                      Reset ke Ikon Garis
                    </button>
                  )}
                </div>

                <div>
                  <label className="block text-[10px] font-semibold text-[#64748B] mb-1">
                    Ikon Garis Minimalis (untuk Kartu Vertikal)
                  </label>
                  <div className="grid grid-cols-7 gap-1">
                    {CATEGORY_LINE_ICONS.map((iconItem) => {
                      const activeIcon = (btn.iconKey || 'flame') === iconItem.key && !btn.emoji && !btn.image;
                      return (
                        <button
                          key={iconItem.key}
                          type="button"
                          title={iconItem.label}
                          onClick={() =>
                            updateBtn(btn.id, {
                              iconKey: iconItem.key as CategoryLineIconKey,
                              emoji: '',
                              image: '',
                            })
                          }
                          className={`h-8 rounded-md border flex items-center justify-center cursor-pointer transition-colors ${
                            activeIcon
                              ? 'border-[#00C98A] bg-[#ECFDF5] text-[#17243D]'
                              : 'border-[#DCE5EF] bg-white text-[#64748B] hover:border-[#94A3B8]'
                          }`}
                        >
                          <svg
                            viewBox="0 0 24 24"
                            width="16"
                            height="16"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.75"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            dangerouslySetInnerHTML={{ __html: iconItem.svgInner }}
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-semibold text-[#64748B] mb-1">
                    Emoji Berwarna (untuk Chip Horizontal / Pil)
                  </label>
                  <div className="flex flex-wrap gap-1 mb-1.5">
                    {CATEGORY_QUICK_EMOJIS.map((em) => {
                      const activeEm = btn.emoji === em;
                      return (
                        <button
                          key={em}
                          type="button"
                          onClick={() => updateBtn(btn.id, { emoji: em, image: '' })}
                          className={`w-7 h-7 rounded-md border text-sm flex items-center justify-center cursor-pointer transition-colors ${
                            activeEm
                              ? 'border-[#FB923C] bg-[#FFF1EB]'
                              : 'border-[#DCE5EF] bg-white hover:border-[#94A3B8]'
                          }`}
                        >
                          {em}
                        </button>
                      );
                    })}
                  </div>
                  <input
                    type="text"
                    value={btn.emoji ?? ''}
                    onChange={(e) => updateBtn(btn.id, { emoji: e.target.value })}
                    placeholder="Ketik emoji lain (mis. 🍜, 🧋, 🍰) atau kosongkan..."
                    className="w-full px-2 py-1 text-xs rounded-md border border-[#DCE5EF] bg-white"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-semibold text-[#64748B] mb-1">
                    URL Gambar Ikon Kustom (Opsional)
                  </label>
                  <input
                    type="url"
                    value={btn.image ?? ''}
                    onChange={(e) => updateBtn(btn.id, { image: e.target.value })}
                    placeholder="https://.../icon.png"
                    className="w-full px-2 py-1 text-xs rounded-md border border-[#DCE5EF] bg-white"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-[#F8FBFE] border border-[#DCE5EF]">
                <div>
                  <div className="text-[11px] font-semibold text-[#17243D]">
                    Tombol &ldquo;Tampilkan Semua&rdquo;
                  </div>
                  <div className="text-[11px] text-[#64748B]">
                    Menampilkan kembali semua card &amp; blok di halaman
                  </div>
                </div>
                <ToggleSwitch
                  checked={Boolean(btn.isShowAll)}
                  onChange={(v) => updateBtn(btn.id, { isShowAll: v })}
                  label="Jadikan tombol ini untuk menampilkan semua card dan blok"
                />
              </div>

              {!btn.isShowAll && (
                <>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                      {label(
                        'konten.items.label.tujuanGulirKategori',
                        'Kata Kunci Pencocokan Otomatis'
                      )}
                    </label>
                    <input
                      type="text"
                      value={btn.targetTitle ?? btn.label}
                      onChange={(e) => updateBtn(btn.id, { targetTitle: e.target.value })}
                      placeholder="Contoh: Serabi, Minuman, Kambing..."
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white"
                    />
                    <p className="mt-1 text-[11px] text-[#64748B] leading-snug">
                      Cocok otomatis dengan judul card/blok bila tidak ada item yang dicentang di
                      bawah.
                    </p>
                  </div>

                  <div className="rounded-lg border border-[#DCE5EF] bg-[#F8FBFE] p-2 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-[#17243D]">
                        Card &amp; Blok Terhubung ({selectedTargetIds.length})
                      </span>
                      {selectedTargetIds.length > 0 && (
                        <button
                          type="button"
                          onClick={() => updateBtn(btn.id, { targetIds: [] })}
                          className="text-[11px] font-semibold text-rose-600 hover:underline cursor-pointer"
                        >
                          Bersihkan
                        </button>
                      )}
                    </div>

                    {targetGroups.length === 0 ? (
                      <div className="text-[11px] text-[#64748B] py-1">
                        Belum ada blok atau card lain di halaman ini.
                      </div>
                    ) : (
                      <div className="max-h-60 overflow-y-auto space-y-1.5 pr-0.5">
                        {targetGroups.map((grp) => {
                          const blockChecked = selectedTargetSet.has(grp.blockId);
                          const typeLabel = BLOCK_TYPE_NAMES[grp.type] || grp.type;
                          return (
                            <div
                              key={grp.blockId}
                              style={{ marginLeft: grp.depth > 0 ? `${Math.min(grp.depth, 3) * 10}px` : undefined }}
                              className="rounded-lg border border-[#E2E8F0] bg-white p-1.5 space-y-1"
                            >
                              <label className="flex items-start gap-2 cursor-pointer select-none">
                                <input
                                  type="checkbox"
                                  checked={blockChecked}
                                  onChange={() => toggleTargetKey(grp.blockId)}
                                  className="mt-0.5 accent-[#00C98A] rounded cursor-pointer"
                                />
                                <div className="min-w-0 flex-1">
                                  <div className="text-xs font-bold text-[#17243D] truncate">
                                    {grp.label}
                                  </div>
                                  <div className="text-[11px] text-[#64748B] truncate">
                                    {typeLabel}
                                    {grp.cards.length > 0
                                      ? ` · ${grp.cards.length} card di dalam blok`
                                      : ''}
                                  </div>
                                </div>
                              </label>

                              {grp.cards.length > 0 && (
                                <div className="pl-5 pt-1 border-t border-slate-100 space-y-1">
                                  {grp.cards.map((card) => {
                                    const cardChecked =
                                      blockChecked || selectedTargetSet.has(card.key);
                                    return (
                                      <label
                                        key={card.key}
                                        className={`flex items-center gap-1.5 text-[11px] ${
                                          blockChecked
                                            ? 'opacity-60 cursor-not-allowed'
                                            : 'cursor-pointer'
                                        }`}
                                      >
                                        <input
                                          type="checkbox"
                                          checked={cardChecked}
                                          disabled={blockChecked}
                                          onChange={() => toggleTargetKey(card.key)}
                                          className="accent-[#00C98A] rounded cursor-pointer"
                                        />
                                        <span className="truncate font-medium text-[#1E293B]">
                                          {card.title}
                                        </span>
                                        {card.subtitle && (
                                          <span className="text-[11px] text-[#8FA4BF] truncate ml-auto">
                                            {card.subtitle}
                                          </span>
                                        )}
                                      </label>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          ),
        };
      }

      const hasShowAllBtn = buttons.some((b) => isShowAllCategoryButton(b));

      return {
        badge: buttons.length,
        body: (
          <div className="space-y-2">
            <div className="p-2 rounded-lg bg-[#F8FBFE] border border-[#DCE5EF] space-y-1.5">
              <div className="text-[11px] font-bold text-[#17243D]">
                Mode Aksi Tombol Kategori
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => updateContent({ categoryActionMode: 'filter' })}
                  className={`py-1.5 px-2 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                    actionMode === 'filter'
                      ? 'bg-[#17243D] text-white border-[#17243D]'
                      : 'bg-white text-[#475569] border-[#DCE5EF] hover:border-[#94A3B8]'
                  }`}
                >
                  Filter Card &amp; Blok
                </button>
                <button
                  type="button"
                  onClick={() => updateContent({ categoryActionMode: 'jump' })}
                  className={`py-1.5 px-2 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                    actionMode === 'jump'
                      ? 'bg-[#17243D] text-white border-[#17243D]'
                      : 'bg-white text-[#475569] border-[#DCE5EF] hover:border-[#94A3B8]'
                  }`}
                >
                  Lompat ke Card/Blok
                </button>
              </div>
              <p className="text-[11px] text-[#64748B] leading-snug">
                {actionMode === 'filter'
                  ? 'Saat kategori diklik, hanya card & blok yang terhubung atau cocok yang ditampilkan.'
                  : 'Saat kategori diklik, layar menggulir otomatis dan menyorot card/blok tujuan.'}
              </p>
            </div>

            <div className="p-2 rounded-lg bg-[#F8FBFE] border border-[#DCE5EF] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-[11px] font-bold text-[#17243D]">
                    Tetap di Atas Saat Scroll (Header)
                  </div>
                  <div className="text-[11px] text-[#64748B] leading-snug">
                    Tombol kategori tidak ikut tergulir dan menempel menjadi header di atas layar.
                  </div>
                </div>
                <ToggleSwitch
                  checked={Boolean(c.categoryStickyHeader)}
                  onChange={(v) => updateContent({ categoryStickyHeader: v })}
                  label="Jadikan tombol kategori menempel sebagai header saat halaman digulir"
                />
              </div>

              {c.categoryStickyHeader && (
                <div className="pt-2 border-t border-[#E2E8F0] space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-[#17243D]">
                      Warna Latar Header
                    </span>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="color"
                        value={
                          c.categoryStickyBg && /^#[0-9a-fA-F]{6}$/.test(c.categoryStickyBg)
                            ? c.categoryStickyBg
                            : '#FFFFFF'
                        }
                        onChange={(e) => updateContent({ categoryStickyBg: e.target.value })}
                        className="w-6 h-6 rounded border border-[#DCE5EF] cursor-pointer bg-white p-0.5"
                      />
                      {c.categoryStickyBg && (
                        <button
                          type="button"
                          onClick={() => updateContent({ categoryStickyBg: '' })}
                          className="text-[11px] font-semibold text-[#64748B] hover:text-[#17243D] underline cursor-pointer"
                        >
                          Otomatis
                        </button>
                      )}
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center justify-between text-[11px] mb-1">
                      <span className="font-semibold text-[#17243D]">Jarak dari Atas</span>
                      <span className="font-mono text-[11px] text-[#64748B]">
                        {c.categoryStickyTopOffset ?? 0}px
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={80}
                      step={2}
                      value={c.categoryStickyTopOffset ?? 0}
                      onChange={(e) =>
                        updateContent({ categoryStickyTopOffset: Number(e.target.value) })
                      }
                      className="w-full accent-[#00C98A] cursor-pointer"
                    />
                  </div>
                </div>
              )}
            </div>

            {(c.categoryScrollMode ?? 'vertical') !== 'wrap' && (
              <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-[#F8FBFE] border border-[#DCE5EF]">
                <span className="text-[11px] font-semibold text-[#17243D]">
                  Tampilkan Scrollbar
                </span>
                <ToggleSwitch
                  checked={Boolean(c.categoryShowScrollbar)}
                  onChange={(v) => updateContent({ categoryShowScrollbar: v })}
                  label="Tampilkan atau sembunyikan garis scrollbar daftar kategori"
                />
              </div>
            )}

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  const variant = c.categoryVisualVariant ?? 'pill';
                  const fallbackIcons: CategoryLineIconKey[] = [
                    'flame',
                    'burger',
                    'pizza',
                    'fries',
                    'drink',
                    'coffee',
                    'ice_cream',
                    'donut',
                    'hotdog',
                    'chicken',
                  ];
                  const nextBtn: CategoryJumpItem = {
                    id: createId('catbtn'),
                    label: `Kategori ${buttons.length + 1}`,
                    targetTitle: `Kategori ${buttons.length + 1}`,
                    iconKey: fallbackIcons[buttons.length % fallbackIcons.length],
                    ...(variant === 'horizontal_icon_chip'
                      ? { emoji: CATEGORY_QUICK_EMOJIS[buttons.length % CATEGORY_QUICK_EMOJIS.length] }
                      : {}),
                  };
                  updateContent({ categoryButtons: [...buttons, nextBtn] });
                  setEditingItemKey(`cat:${nextBtn.id}`);
                }}
                className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded-lg bg-[#17243D] text-white text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-[#00C98A]" />
                <span>Tambah Kategori</span>
              </button>
              {actionMode === 'filter' && !hasShowAllBtn && (
                <button
                  type="button"
                  onClick={() => {
                    const variant = c.categoryVisualVariant ?? 'pill';
                    const allBtn: CategoryJumpItem = {
                      id: createId('catbtn'),
                      label: 'Semua',
                      targetTitle: 'Semua',
                      isShowAll: true,
                      iconKey: 'flame',
                      ...(variant === 'horizontal_icon_chip' ? { emoji: '✨' } : {}),
                    };
                    updateContent({
                      categoryButtons: [allBtn, ...buttons],
                      categoryActiveId: allBtn.id,
                    });
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0] text-[11px] font-bold hover:bg-[#D1FAE5] cursor-pointer whitespace-nowrap"
                >
                  + Semua
                </button>
              )}
            </div>

            {buttons.map((btn, idx) => {
              const targetCount = Array.isArray(btn.targetIds) ? btn.targetIds.length : 0;
              const isAll = isShowAllCategoryButton(btn);
              return (
                <div
                  key={btn.id}
                  onClick={() => setEditingItemKey(`cat:${btn.id}`)}
                  className="p-2 rounded-lg border border-[#DCE5EF] bg-white hover:border-[#00C98A] flex items-center justify-between gap-2 cursor-pointer"
                >
                  <div className="min-w-0 flex items-center gap-2">
                    {btn.image ? (
                      <img src={btn.image} alt="" className="w-5 h-5 rounded object-contain shrink-0" />
                    ) : btn.emoji ? (
                      <span className="text-sm leading-none shrink-0">{btn.emoji}</span>
                    ) : null}
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#17243D] truncate">{btn.label}</div>
                      <div className="text-[11px] text-[#8FA4BF] truncate">
                        {isAll
                          ? 'Tampilkan Semua Card & Blok'
                          : targetCount > 0
                          ? `${targetCount} card/blok terhubung`
                          : `Otomatis: ${btn.targetTitle || btn.label}`}
                      </div>
                    </div>
                  </div>
                  <ItemOverflowMenu
                    onEdit={() => setEditingItemKey(`cat:${btn.id}`)}
                    onMoveUp={() =>
                      updateContent({ categoryButtons: moveArrayItem(buttons, idx, -1) })
                    }
                    onMoveDown={() =>
                      updateContent({ categoryButtons: moveArrayItem(buttons, idx, 1) })
                    }
                    disableMoveUp={idx === 0}
                    disableMoveDown={idx === buttons.length - 1}
                    onDelete={() => {
                      updateContent({
                        categoryButtons: removeSelectedItemByIdOrIndex(buttons, btn.id, idx),
                      });
                      if (editingItemKey === `cat:${btn.id}`) setEditingItemKey(null);
                    }}
                  />
                </div>
              );
            })}
          </div>
        ),
      };
    }

    // --- ROW ---
    if (selectedBlock.type === 'row') {
      const rowChildren = selectedBlock.children ?? [];
      const rowColMinH = Math.max(0, Math.min(360, c.rowColumnMinHeight ?? 0));
      const updateRowChildren = (nextChildren: BuilderBlock[]) =>
        onUpdateBlock(selectedBlock.id, (blk) => ({ ...blk, children: nextChildren }));

      const makeColCard = (idx: number): BuilderBlock => ({
        id: createId('cnt'),
        type: 'container',
        label: `Kotak ${idx}`,
        style: {
          ...DEFAULT_STYLE,
          widthPercent: 100,
          minHeight: Math.max(100, rowColMinH || 112),
          padding: 12,
          marginBottom: 0,
          borderRadius: 16,
          borderWidth: 1,
          borderColor: theme.borderColor,
          backgroundColor: theme.cardBg,
          textColor: theme.textColor,
          shadow: 'sm',
          hoverLift: true,
          align: 'left',
        },
        content: {},
        children: [
          {
            id: createId('txt'),
            type: 'text',
            label: `Judul Kolom ${idx}`,
            style: {
              ...DEFAULT_STYLE,
              padding: 0,
              marginBottom: 4,
              minHeight: 20,
              fontSize: 13,
              textColor: theme.textColor,
              align: 'left',
            },
            content: { text: `Kolom ${idx}`, variant: 'h2', fontWeight: 'bold' },
          },
          {
            id: createId('txt'),
            type: 'text',
            label: `Isi Kolom ${idx}`,
            style: {
              ...DEFAULT_STYLE,
              padding: 0,
              marginBottom: 0,
              minHeight: 16,
              fontSize: 11,
              textColor: theme.textColor,
              align: 'left',
            },
            content: { text: 'Keterangan singkat item.', variant: 'body', fontWeight: 'normal' },
          },
        ],
      });

      const makeEmptySlide = (idx: number): BuilderBlock => ({
        id: createId('slide'),
        type: 'container',
        label: `Slide ${idx}`,
        style: {
          ...DEFAULT_STYLE,
          widthPercent: 100,
          minHeight: Math.max(96, rowColMinH || 110),
          padding: 12,
          marginBottom: 0,
          borderRadius: 16,
          borderWidth: 1,
          borderColor: theme.borderColor,
          backgroundColor: theme.cardBg,
          textColor: theme.textColor,
          shadow: 'sm',
          hoverLift: false,
          align: 'left',
        },
        content: {},
        children: [],
      });

      const canAddMore = rowChildren.length < 20;
      const isRowHorizontal = (c.rowLayoutMode ?? 'grid') === 'horizontal';

      return {
        badge: rowChildren.length,
        body: (
          <div className="space-y-2.5">
            {/* Opsi Tampilan Slide Horizontal: Hide/Show Scrollbar & Titik Indikator (Dots) */}
            {isRowHorizontal && (
              <div className="p-2 rounded-lg bg-[#F8FBFE] border border-[#DCE5EF] space-y-1.5">
                <div className="text-[11px] font-bold text-[#5B708B]">
                  Opsi Tampilan Slide
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-[#17243D]">
                    Tampilkan Scrollbar
                  </span>
                  <ToggleSwitch
                    checked={Boolean(c.rowShowScrollbar)}
                    onChange={(v) => updateContent({ rowShowScrollbar: v })}
                    label="Tampilkan atau sembunyikan garis scrollbar horizontal"
                  />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-[#17243D]">
                    Tampilkan Titik Slide (Dots)
                  </span>
                  <ToggleSwitch
                    checked={c.rowShowDots !== false}
                    onChange={(v) => updateContent({ rowShowDots: v })}
                    label="Tampilkan atau sembunyikan 3 titik indikator progress slide"
                  />
                </div>
                {c.rowShowDots !== false && (
                  <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                    {([
                      { id: 'below', label: 'Di Bawah' },
                      { id: 'overlay', label: 'Mengambang di Atas' },
                    ] as const).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => updateContent({ rowDotsPosition: opt.id })}
                        className={`py-1 px-2 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                          (c.rowDotsPosition ?? 'below') === opt.id
                            ? 'bg-[#17243D] text-white border-[#17243D]'
                            : 'bg-white text-[#17243D] border-[#DCE5EF] hover:bg-[#F0F5FA]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Buat Slide Kosong Horizontal / Vertikal */}
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => {
                  const next = [...rowChildren];
                  const desired = Math.min(20, Math.max(3, next.length === 0 ? 3 : next.length));
                  while (next.length < desired) next.push(makeEmptySlide(next.length + 1));
                  onUpdateBlock(selectedBlock.id, (blk) => ({
                    ...blk,
                    content: {
                      ...blk.content,
                      rowLayoutMode: 'horizontal',
                      rowColumnWidth: blk.content.rowColumnWidth ?? 160,
                      rowGap: blk.content.rowGap ?? 10,
                    },
                    children: next,
                  }));
                }}
                className="py-1.5 px-2 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] hover:border-[#00C98A] text-[11px] font-bold text-[#17243D] cursor-pointer text-center"
              >
                Slide Kosong Horizontal
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = [...rowChildren];
                  const desired = Math.min(20, Math.max(2, next.length === 0 ? 2 : next.length));
                  while (next.length < desired) next.push(makeEmptySlide(next.length + 1));
                  onUpdateBlock(selectedBlock.id, (blk) => ({
                    ...blk,
                    content: {
                      ...blk.content,
                      rowLayoutMode: 'vertical',
                      rowGap: blk.content.rowGap ?? 10,
                    },
                    children: next,
                  }));
                }}
                className="py-1.5 px-2 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] hover:border-[#00C98A] text-[11px] font-bold text-[#17243D] cursor-pointer text-center"
              >
                Slide Kosong Vertikal
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                disabled={!canAddMore}
                onClick={() =>
                  updateRowChildren([...rowChildren, makeEmptySlide(rowChildren.length + 1)])
                }
                className="inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg bg-[#17243D] text-white text-[11px] font-semibold disabled:opacity-40 cursor-pointer"
              >
                <Plus className="w-3 h-3 text-[#00C98A]" />
                <span>Slide Kosong</span>
              </button>
              <button
                type="button"
                disabled={!canAddMore}
                onClick={() =>
                  updateRowChildren([...rowChildren, makeColCard(rowChildren.length + 1)])
                }
                className="inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg bg-white border border-[#DCE5EF] text-[11px] font-semibold text-[#17243D] disabled:opacity-40 cursor-pointer"
              >
                <Plus className="w-3 h-3 text-[#00C98A]" />
                <span>Kolom Kotak</span>
              </button>
            </div>

            <div className="space-y-1.5">
              {isVisible('konten.items.title.isiWadah') && (
                <div className="text-[11px] font-semibold text-[#17243D]">
                  {label('konten.items.title.isiWadah', 'Isi Komponen Wadah')} ({rowChildren.length}/20)
                </div>
              )}
              {rowChildren.length === 0 ? (
                <SectionEmptyNote message="Baris ini masih kosong. Tambah komponen di bawah atau dari Tab Layer." />
              ) : (
                rowChildren.map((child) => {
                  const isChildVisible = child.style?.visibility !== 'hidden';
                  const childName =
                    child.label?.trim() ||
                    label(`komponen.type.${child.type}`, BLOCK_TYPE_NAMES[child.type]);
                  return (
                    <div
                      key={child.id}
                      className="px-2.5 py-1.5 rounded-lg border border-[#DCE5EF] bg-white hover:border-[#00C98A] flex items-center justify-between gap-2 transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => onSelectBlock?.(child.id)}
                        title={childName}
                        className={`min-w-0 flex-1 text-left text-xs font-semibold truncate cursor-pointer ${
                          isChildVisible
                            ? 'text-[#17243D] hover:text-[#00A873]'
                            : 'text-[#8FA4BF] line-through'
                        }`}
                      >
                        {childName}
                      </button>
                      <ToggleSwitch
                        checked={isChildVisible}
                        onChange={(visible) =>
                          onUpdateBlock(child.id, (blk) => ({
                            ...blk,
                            style: { ...blk.style, visibility: visible ? 'visible' : 'hidden' },
                          }))
                        }
                        label={`Tampilkan ${childName}`}
                      />
                    </div>
                  );
                })
              )}
            </div>

            {renderAddEmptySpaceButton({
              disabled: !canAddMore,
              maxItems: 20,
              zeroMarginBottom: true,
            })}
          </div>
        ),
      };
    }

    // --- HERO_PROFILE (COMPOSABLE CONTAINER: ISI WADAH) ---
    if (selectedBlock.type === 'hero_profile') {
      const children = selectedBlock.children ?? [];
      const heroVariant = c.heroVariant ?? 'compact';
      const rawChildrenPos = c.heroChildrenPosition ?? 'on_cover';
      const childrenPos: 'on_cover' | 'inside_card' | 'below_card' =
        rawChildrenPos === 'overlap_cover' ? 'on_cover' : rawChildrenPos;

      return {
        badge: children.length,
        body: (
          <div className="space-y-3" data-hero-container-panel="true">
            {/* Pengaturan Tampilan Isi Wadah Hero */}
            <div className="p-2 rounded-lg bg-[#F8FBFE] border border-[#DCE5EF] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-[#17243D]">
                  Info Profil
                </span>
                <ToggleSwitch
                  checked={!c.heroHideDefaultContent}
                  onChange={(show) => updateContent({ heroHideDefaultContent: !show })}
                  label="Info Profil"
                />
              </div>

              {heroVariant === 'banner' && (
                <div className="pt-1.5 border-t border-[#E6EEF6] space-y-1">
                  <div className="text-[11px] font-semibold text-[#5B708B]">
                    Posisi Isi Wadah
                  </div>
                  <SegmentedControl<'on_cover' | 'inside_card' | 'below_card'>
                    value={childrenPos}
                    onChange={(val) => updateContent({ heroChildrenPosition: val })}
                    options={[
                      { id: 'on_cover', label: 'Di Atas Cover' },
                      { id: 'inside_card', label: 'Dalam Kartu' },
                      { id: 'below_card', label: 'Bawah Kartu' },
                    ]}
                  />
                  {childrenPos === 'on_cover' && (
                    <p className="text-[11px] text-[#5B708B] leading-snug">
                      Lapisan 1: Cover (Background) · Lapisan 2: Data &amp; Daftar Item di atas cover.
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* 1. Isi Komponen Wadah */}
            <div className="space-y-1.5">
              {isVisible('konten.items.title.isiWadah') && (
                <div className="text-[11px] font-semibold text-[#17243D]">
                  {label('konten.items.title.isiWadah', 'Isi Komponen Wadah')}
                </div>
              )}
              {children.length === 0 ? (
                <SectionEmptyNote message="Wadah Profile Hero masih kosong. Pilih elemen atau template blok di bawah untuk menambah isi." />
              ) : (
                children.map((child, idx) => (
                  <div
                    key={child.id}
                    onClick={() => onSelectBlock?.(child.id)}
                    className="p-2 rounded-lg border border-[#DCE5EF] bg-white hover:border-[#00C98A] flex items-center justify-between gap-2 cursor-pointer transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#17243D] truncate">
                        {idx + 1}.{' '}
                        {child.label.trim() ||
                          label(`komponen.type.${child.type}`, BLOCK_TYPE_NAMES[child.type])}
                      </div>
                      <div className="text-[11px] text-[#8FA4BF]">
                        {label(`komponen.type.${child.type}`, BLOCK_TYPE_NAMES[child.type])} · Klik
                        untuk edit
                      </div>
                    </div>
                    <div
                      className="flex items-center gap-0.5 shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <ItemOverflowMenu
                        onEdit={() => onSelectBlock?.(child.id)}
                        editLabel="Buka Komponen"
                        onMoveUp={() =>
                          onUpdateBlock(selectedBlock.id, (blk) => ({
                            ...blk,
                            children: moveArrayItem(blk.children ?? [], idx, -1),
                          }))
                        }
                        onMoveDown={() =>
                          onUpdateBlock(selectedBlock.id, (blk) => ({
                            ...blk,
                            children: moveArrayItem(blk.children ?? [], idx, 1),
                          }))
                        }
                        disableMoveUp={idx === 0}
                        disableMoveDown={idx === children.length - 1}
                        onDelete={() =>
                          onUpdateBlock(selectedBlock.id, (blk) => ({
                            ...blk,
                            children: removeSelectedItemByIdOrIndex(
                              blk.children ?? [],
                              child.id,
                              idx
                            ),
                          }))
                        }
                      />
                    </div>
                  </div>
                ))
              )}
            </div>

            {renderAddEmptySpaceButton()}
          </div>
        ),
      };
    }

    // --- CONTAINER / TOGGLE_CONTAINER / BOTTOM_SHEET / MENU_ICON (SHEET MODE) ---
    if (
      selectedBlock.type === 'container' ||
      selectedBlock.type === 'toggle_container' ||
      selectedBlock.type === 'bottom_sheet' ||
      (selectedBlock.type === 'menu_icon' &&
        (selectedBlock.content.menuIconAction ?? 'sheet') === 'sheet')
    ) {
      const children = selectedBlock.children ?? [];

      const applySheetTemplate = (tplId: 'maps' | 'contact' | 'promo' | 'form') => {
        let nextTitle = 'Lokasi & Ulasan';
        let nextChildren: BuilderBlock[] = [];
        if (tplId === 'maps') {
          nextTitle = 'Lokasi & Ulasan';
          const blk = createBlock('maps_place', theme);
          nextChildren = [{ ...blk, style: { ...blk.style, marginBottom: 0 } }];
        } else if (tplId === 'contact') {
          nextTitle = 'Hubungi Kami';
          const txt = createBlock('text', theme);
          const btn = createBlock('button', theme);
          const soc = createBlock('social', theme);
          nextChildren = [
            {
              ...txt,
              label: 'Info Kontak',
              style: { ...txt.style, align: 'left', marginBottom: 8 },
              content: {
                text: 'Pilih saluran tercepat untuk terhubung langsung dengan tim kami.',
                variant: 'body',
                fontWeight: 'normal',
              },
            },
            {
              ...btn,
              label: 'Tombol WhatsApp',
              style: { ...btn.style, marginBottom: 12 },
              content: {
                label: 'Chat via WhatsApp',
                url: 'https://wa.me/6281234567890',
                buttonBg: '#059669',
                buttonText: '#FFFFFF',
                buttonIcon: 'phone',
              },
            },
            { ...soc, style: { ...soc.style, marginBottom: 0 } },
          ];
        } else if (tplId === 'promo') {
          nextTitle = 'Info & Promo Spesial';
          const img = createBlock('image', theme);
          const txt = createBlock('text', theme);
          const btn = createBlock('button', theme);
          nextChildren = [
            { ...img, style: { ...img.style, marginBottom: 10 } },
            {
              ...txt,
              label: 'Judul Promo',
              style: { ...txt.style, align: 'left', marginBottom: 10 },
              content: {
                text: 'Penawaran terbatas minggu ini — klik tombol di bawah untuk klaim langsung.',
                variant: 'body',
                fontWeight: 'normal',
              },
            },
            {
              ...btn,
              style: { ...btn.style, marginBottom: 0 },
              content: {
                label: 'Ambil Promo Sekarang',
                url: 'https://example.com/promo',
                buttonBg: theme.accentColor,
                buttonText: '#FFFFFF',
                buttonIcon: 'shopping-bag',
              },
            },
          ];
        } else {
          nextTitle = 'Formulir Pendaftaran';
          const frm = createBlock('form', theme);
          nextChildren = [{ ...frm, style: { ...frm.style, marginBottom: 0 } }];
        }
        onUpdateBlock(selectedBlock.id, (blk) => ({
          ...blk,
          content: { ...blk.content, sheetTitle: nextTitle },
          children: nextChildren,
        }));
      };

      return {
        badge: children.length,
        body: (
          <div className="space-y-3">
            {(selectedBlock.type === 'bottom_sheet' || selectedBlock.type === 'menu_icon') && (
              <div>
                <div className="text-[11px] font-semibold text-[#17243D] mb-1.5">
                  Isi Cepat Template Sheet
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      { id: 'maps', label: 'Maps & Ulasan' },
                      { id: 'contact', label: 'Kontak & WA' },
                      { id: 'promo', label: 'Promo / Info' },
                      { id: 'form', label: 'Form Isian' },
                    ] as const
                  ).map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => applySheetTemplate(tpl.id)}
                      className="py-1.5 px-2 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] hover:border-[#00C98A] text-[11px] font-semibold text-[#17243D] text-left truncate cursor-pointer"
                    >
                      {tpl.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              {isVisible('konten.items.title.isiWadah') && (
                <div className="text-[11px] font-semibold text-[#17243D]">
                  {label('konten.items.title.isiWadah', 'Isi Komponen Wadah')}
                </div>
              )}
              {children.length === 0 ? (
                isVisible('konten.desc.wadahKosong') ? (
                  <SectionEmptyNote
                    message={label(
                      'konten.desc.wadahKosong',
                      'Wadah ini masih kosong. Tambahkan komponen di bawah.'
                    )}
                  />
                ) : null
              ) : (
                children.map((child) => {
                  const isChildVisible = child.style?.visibility !== 'hidden';
                  const childName =
                    child.label.trim() ||
                    label(`komponen.type.${child.type}`, BLOCK_TYPE_NAMES[child.type]);
                  return (
                    <div
                      key={child.id}
                      className="px-2.5 py-1.5 rounded-lg border border-[#DCE5EF] bg-white hover:border-[#00C98A] flex items-center justify-between gap-2 transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => onSelectBlock?.(child.id)}
                        title={childName}
                        className={`min-w-0 flex-1 text-left text-xs font-semibold truncate cursor-pointer ${
                          isChildVisible
                            ? 'text-[#17243D] hover:text-[#00A873]'
                            : 'text-[#8FA4BF] line-through'
                        }`}
                      >
                        {childName}
                      </button>
                      <ToggleSwitch
                        checked={isChildVisible}
                        onChange={(visible) =>
                          onUpdateBlock(child.id, (blk) => ({
                            ...blk,
                            style: { ...blk.style, visibility: visible ? 'visible' : 'hidden' },
                          }))
                        }
                        label={`Tampilkan ${childName}`}
                      />
                    </div>
                  );
                })
              )}
            </div>

            {renderAddEmptySpaceButton()}
          </div>
        ),
      };
    }

    return null;
  };

  // --- 4. TAUTAN & NAVIGASI ---
  const renderNavSection = () => {
    switch (selectedBlock.type) {
      case 'maps_place':
        return (
          <div className="space-y-2.5">
            <div>
              <label className="block text-xs font-semibold text-[#17243D] mb-1">
                {label('konten.field.linkGoogleMaps', 'Link Google Maps (Opsional)')}
              </label>
              <input
                type="url"
                value={c.mapsUrl ?? ''}
                placeholder="https://maps.google.com/..."
                onChange={(e) => updateContent({ mapsUrl: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#17243D] mb-1">
                {label('konten.field.labelTombolMaps', 'Label Tombol Maps')}
              </label>
              <input
                type="text"
                value={c.mapsButtonLabel ?? 'Buka di Google Maps'}
                onChange={(e) => updateContent({ mapsButtonLabel: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
              />
            </div>
          </div>
        );

      case 'social_feed': {
        const platform = c.socialFeedPlatform ?? 'instagram';
        const meta = SOCIAL_PLATFORMS[platform] ?? SOCIAL_PLATFORMS.instagram;
        return (
          <div className="space-y-2.5">
            <div>
              <label className="block text-xs font-semibold text-[#17243D] mb-1">
                {label('konten.nav.label.teksTombolIkuti', 'Teks Tombol Ikuti')}
              </label>
              <input
                type="text"
                value={c.socialFeedFollowLabel ?? 'Ikuti'}
                onChange={(e) => updateContent({ socialFeedFollowLabel: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#17243D] mb-1">
                {label('konten.nav.label.linkProfilAkun', 'Link Profil Akun')}
              </label>
              <input
                type="url"
                value={c.socialFeedAccountUrl ?? ''}
                placeholder={meta.placeholderUrl}
                onChange={(e) => updateContent({ socialFeedAccountUrl: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white"
              />
            </div>
          </div>
        );
      }

      case 'category_tabs':
        return null;

      case 'menu_icon': {
        return (
          <UniversalClickActionEditor
            block={selectedBlock}
            allBlocks={allBlocks}
            pages={pages}
            activeSubPageId={activeSubPageId}
            cartCheckout={cartCheckout}
            defaultActiveAction="sheet"
            onUpdateContent={updateContent}
            onUpdateCartCheckout={onUpdateCartCheckout}
            onSelectBlock={onSelectBlock}
            onSelectSubPage={onSelectSubPage}
            onAddSubPage={onAddSubPage}
            onAddChildToActionSheet={onAddChildToActionSheet}
            onAddChildToContainer={onAddChildToContainer}
            onOpenWaCheckoutCenter={onOpenWaCheckoutCenter}
          />
        );
      }

      default:
        return null;
    }
  };

  // --- 5. AKSI & INTERAKSI ---
  const renderActionsSection = () => {
    switch (selectedBlock.type) {
      case 'catalog': {
        const cartEnabled = c.catalogCartEnabled ?? true;
        const detailEnabled = c.catalogDetailEnabled ?? true;
        const rawProductType = c.catalogProductType ?? 'physical';
        const normalizedProductType: 'physical' | 'digital' = isDigitalProductType(rawProductType)
          ? 'digital'
          : 'physical';
        const customerFields = resolveCatalogCustomerFields(c);

        const switchCatalogKind = (nextKind: 'physical' | 'digital') => {
          const prevDefaultIds = getDefaultCustomerFields(normalizedProductType)
            .map((f) => f.id)
            .join('|');
          const currentIds = customerFields.map((f) => f.id).join('|');
          const shouldReplaceDefaults =
            !c.catalogCustomerFields || currentIds === prevDefaultIds;
          updateContent({
            catalogProductType: nextKind,
            catalogShippingEnabled: nextKind === 'physical',
            ...(shouldReplaceDefaults
              ? { catalogCustomerFields: getDefaultCustomerFields(nextKind) }
              : {}),
          });
        };

        return (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#17243D]">
                {label('konten.field.halamanDetailProduk', 'Halaman Detail Produk')}
              </span>
              <ToggleSwitch
                checked={detailEnabled}
                onChange={(checked) => updateContent({ catalogDetailEnabled: checked })}
                label="Halaman Detail"
              />
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#17243D]">
                {label('konten.field.keranjangWhatsapp', 'Keranjang Belanja')}
              </span>
              <ToggleSwitch
                checked={cartEnabled}
                onChange={(checked) => updateContent({ catalogCartEnabled: checked })}
                label="Keranjang Belanja"
              />
            </div>

            {cartEnabled && (
              <div className="space-y-2 pt-2 border-t border-[#DCE5EF]">
                <div>
                  <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                    Jenis Katalog Produk
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        { id: 'physical', label: 'Produk Fisik' },
                        { id: 'digital', label: 'Produk Digital' },
                      ] as const
                    ).map((pt) => (
                      <button
                        key={pt.id}
                        type="button"
                        onClick={() => switchCatalogKind(pt.id)}
                        className={`py-1.5 px-2 rounded-lg text-xs font-semibold border cursor-pointer ${
                          normalizedProductType === pt.id
                            ? 'bg-[#17243D] text-white border-[#17243D]'
                            : 'bg-white text-[#17243D] border-[#DCE5EF]'
                        }`}
                      >
                        {pt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      }

      case 'mix_rasa': {
        const floatingCartEnabled = c.mixRasaFloatingCartEnabled !== false;
        const waEnabled = Boolean(c.mixRasaWaEnabled);
        const waIncludeDetails = c.mixRasaWaIncludeDetails !== false;

        return (
          <div className="space-y-2.5">
            <div className="p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#17243D]">
                    Tombol Tambah ke Keranjang
                  </div>
                  <div className="text-[11px] text-[#51637D]">
                    Masukkan kombinasi rasa terpilih ke keranjang belanja
                  </div>
                </div>
                <ToggleSwitch
                  checked={floatingCartEnabled}
                  onChange={(val) =>
                    updateContent({
                      mixRasaFloatingCartEnabled: val,
                      catalogCartEnabled: val,
                    })
                  }
                  label="Tombol Tambah ke Keranjang"
                />
              </div>
              {floatingCartEnabled && (
                <div className="pt-1.5 border-t border-[#DCE5EF]/80">
                  <label className="block text-[11px] font-semibold text-[#51637D] mb-1">
                    Label Tombol Utama
                  </label>
                  <input
                    type="text"
                    value={c.mixRasaCartButtonLabel ?? 'Gabungkan Rasa'}
                    onChange={(e) =>
                      updateContent({ mixRasaCartButtonLabel: e.target.value })
                    }
                    placeholder="Gabungkan Rasa"
                    className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                  />
                </div>
              )}
            </div>

            <div className="p-2.5 rounded-lg bg-[#ECFDF5] border border-[#BBF7D0] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#14532D]">
                    Tombol Pesan Langsung WA
                  </div>
                  <div className="text-[11px] text-[#166534]">
                    Nomor &amp; pesan diatur di Pusat Atur Pesanan
                  </div>
                </div>
                <ToggleSwitch
                  checked={waEnabled}
                  onChange={(val) => updateContent({ mixRasaWaEnabled: val })}
                  label="Tombol Pesan Langsung WA"
                />
              </div>
              {waEnabled && (
                <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#BBF7D0]">
                  <span className="text-[11px] font-semibold text-[#14532D]">
                    Sertakan Detail Kombinasi Rasa
                  </span>
                  <ToggleSwitch
                    checked={waIncludeDetails}
                    onChange={(val) => updateContent({ mixRasaWaIncludeDetails: val })}
                    label="Sertakan Detail Kombinasi Rasa"
                  />
                </div>
              )}
            </div>

            {!floatingCartEnabled && !waEnabled && (
              <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-800 font-medium">
                Kedua aksi nonaktif — tidak ada tombol pemesanan tambahan yang ditampilkan pada halaman publik.
              </div>
            )}
          </div>
        );
      }

      case 'slide_mix_rasa': {
        const floatingCartEnabled = c.slideMixFloatingCartEnabled !== false;
        const waEnabled = Boolean(c.slideMixWaEnabled);
        const waIncludeDetails = c.slideMixWaIncludeDetails !== false;
        const adminEnabled = Boolean(c.adminCtaEnabled);

        const buttonSize =
          c.slideMixButtonSize === 'sm' || c.slideMixButtonSize === 'lg'
            ? c.slideMixButtonSize
            : 'md';
        const buttonDisplay =
          c.slideMixButtonDisplay === 'icon_only' ? 'icon_only' : 'icon_text';
        const buttonLayout = c.slideMixButtonLayout === 'row' ? 'row' : 'stack';

        return (
          <div className="space-y-3">
            {/* GAYA & UKURAN TOMBOL AKSI (Gabung Rasa / WA / Admin) */}
            <div className="p-2.5 rounded-lg bg-[#FFF7ED] border border-[#FED7AA] space-y-2.5">
              <div className="text-[11px] font-bold text-[#9A3412]">
                Ukuran &amp; Tampilan Tombol (Gabung Rasa / WA)
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#9A3412] mb-1">
                  Tampilan Isi Tombol
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      { id: 'icon_text', label: 'Ikon + Teks' },
                      { id: 'icon_only', label: 'Ikon Saja' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateContent({ slideMixButtonDisplay: opt.id })}
                      className={`py-1.5 px-2 rounded-lg text-[11px] font-bold border cursor-pointer transition-all ${
                        buttonDisplay === opt.id
                          ? 'bg-[#EA6314] text-white border-[#EA6314]'
                          : 'bg-white text-[#51637D] border-[#FED7AA] hover:border-[#EA6314]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#9A3412] mb-1">
                  Ukuran Tombol
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'sm', label: 'Kecil' },
                      { id: 'md', label: 'Sedang' },
                      { id: 'lg', label: 'Besar' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateContent({ slideMixButtonSize: opt.id })}
                      className={`py-1.5 px-2 rounded-lg text-[11px] font-bold border cursor-pointer transition-all ${
                        buttonSize === opt.id
                          ? 'bg-[#EA6314] text-white border-[#EA6314]'
                          : 'bg-white text-[#51637D] border-[#FED7AA] hover:border-[#EA6314]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
              {buttonDisplay === 'icon_text' && (
                <div>
                  <label className="block text-[11px] font-semibold text-[#9A3412] mb-1">
                    Susunan Tombol
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        { id: 'stack', label: 'Tumpuk Vertikal' },
                        { id: 'row', label: 'Sejajar Horizontal' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => updateContent({ slideMixButtonLayout: opt.id })}
                        className={`py-1.5 px-2 rounded-lg text-[11px] font-bold border cursor-pointer transition-all ${
                          buttonLayout === opt.id
                            ? 'bg-[#EA6314] text-white border-[#EA6314]'
                            : 'bg-white text-[#51637D] border-[#FED7AA] hover:border-[#EA6314]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#17243D]">
                    Tombol Tambah ke Keranjang
                  </div>
                  <div className="text-[11px] text-[#51637D]">
                    Masukkan kombinasi kiri &amp; kanan ke keranjang belanja
                  </div>
                </div>
                <ToggleSwitch
                  checked={floatingCartEnabled}
                  onChange={(val) =>
                    updateContent({
                      slideMixFloatingCartEnabled: val,
                      catalogCartEnabled: val,
                    })
                  }
                  label="Tombol Tambah ke Keranjang"
                />
              </div>
              {floatingCartEnabled && (
                <div className="pt-1.5 border-t border-[#DCE5EF]/80">
                  <label className="block text-[11px] font-semibold text-[#51637D] mb-1">
                    Label Tombol Utama
                  </label>
                  <input
                    type="text"
                    value={c.slideMixCartButtonLabel ?? 'Gabungkan Rasa'}
                    onChange={(e) =>
                      updateContent({ slideMixCartButtonLabel: e.target.value })
                    }
                    placeholder="Gabungkan Rasa"
                    className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                  />
                </div>
              )}
            </div>

            <div className="p-2.5 rounded-lg bg-[#ECFDF5] border border-[#BBF7D0] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#14532D]">
                    Tombol Pesan Langsung WA
                  </div>
                  <div className="text-[11px] text-[#166534]">
                    Nomor &amp; pesan diatur di Pusat Atur Pesanan
                  </div>
                </div>
                <ToggleSwitch
                  checked={waEnabled}
                  onChange={(val) => updateContent({ slideMixWaEnabled: val })}
                  label="Tombol Pesan Langsung WA"
                />
              </div>
              {waEnabled && (
                <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#BBF7D0]">
                  <span className="text-[11px] font-semibold text-[#14532D]">
                    Sertakan Detail Kombinasi Rasa
                  </span>
                  <ToggleSwitch
                    checked={waIncludeDetails}
                    onChange={(val) => updateContent({ slideMixWaIncludeDetails: val })}
                    label="Sertakan Detail Kombinasi Rasa"
                  />
                </div>
              )}
            </div>

            {/* TOMBOL TANYA ADMIN (WHATSAPP / HALAMAN / BOTTOM SHEET) */}
            {renderAdminCtaControls(
              c.slideMixWaNumber || c.catalogWhatsappNumber || '6281234567890'
            )}

            {!floatingCartEnabled && !waEnabled && !adminEnabled && (
              <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-800 font-medium">
                Semua aksi nonaktif — tidak ada tombol pemesanan tambahan yang ditampilkan pada halaman publik.
              </div>
            )}
          </div>
        );
      }

      case 'fnb_hero_slider':
      case 'culinary_spin_slider':
      case 'floating_product_studio':
      case 'interactive_box_showcase':
      case 'orbit_menu_showcase':
      case 'cart_button':
      case 'consult_button':
        return null;

      case 'fnb_catalog':
        return (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#17243D]">Kolom Pencarian</span>
              <ToggleSwitch
                checked={c.fnbShowSearch !== false}
                onChange={(val) => updateContent({ fnbShowSearch: val })}
                label="Kolom Pencarian"
              />
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#17243D]">Tab Kategori Bawaan</span>
              <ToggleSwitch
                checked={Boolean(c.fnbShowCategories)}
                onChange={(val) => updateContent({ fnbShowCategories: val })}
                label="Tab Kategori Bawaan"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#17243D] mb-1">
                Teks Placeholder Pencarian
              </label>
              <input
                type="text"
                value={c.fnbSearchPlaceholder ?? 'Cari makanan dan minuman...'}
                onChange={(e) => updateContent({ fnbSearchPlaceholder: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#17243D] mb-1">
                Teks Tombol Tambah Item
              </label>
              <input
                type="text"
                value={c.fnbButtonLabel ?? 'Tambah'}
                onChange={(e) => updateContent({ fnbButtonLabel: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white"
              />
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#17243D]">Kelompokkan per Kategori</span>
              <ToggleSwitch
                checked={c.fnbGroupByCategory !== false}
                onChange={(val) => updateContent({ fnbGroupByCategory: val })}
                label="Kelompokkan per Kategori"
              />
            </div>
          </div>
        );

      case 'training_catalog':
        return (
          <div className="space-y-2.5">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                  Label Tombol Buka
                </label>
                <input
                  type="text"
                  value={c.trainingExpandLabel ?? 'Selengkapnya'}
                  onChange={(e) => updateContent({ trainingExpandLabel: e.target.value })}
                  className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                  Label Tombol Tutup
                </label>
                <input
                  type="text"
                  value={c.trainingCollapseLabel ?? 'Tutup Detail'}
                  onChange={(e) => updateContent({ trainingCollapseLabel: e.target.value })}
                  className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white"
                />
              </div>
            </div>
            <label className="flex items-center gap-2 p-2 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(c.trainingDefaultExpanded)}
                onChange={(e) => updateContent({ trainingDefaultExpanded: e.target.checked })}
                className="accent-[#00C98A]"
              />
              <span className="text-[11px] font-medium text-[#17243D]">
                Buka wadah detail secara default
              </span>
            </label>
          </div>
        );

      case 'toggle_container':
        return (
          <div className="space-y-2.5">
            <div>
              <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                {label('konten.actions.label.tombolShowHideBuka', 'Teks Tombol saat Sembunyi')}
              </label>
              <input
                type="text"
                value={c.toggleShowLabel ?? 'Tampilkan Konten'}
                onChange={(e) => updateContent({ toggleShowLabel: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                {label('konten.actions.label.tombolShowHideTutup', 'Teks Tombol saat Tampil')}
              </label>
              <input
                type="text"
                value={c.toggleHideLabel ?? 'Sembunyikan Konten'}
                onChange={(e) => updateContent({ toggleHideLabel: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                Kondisi Awal Halaman Dibuka
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => updateContent({ toggleDefaultOpen: false })}
                  className={`py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                    !c.toggleDefaultOpen
                      ? 'bg-[#17243D] text-white border-[#17243D]'
                      : 'bg-white text-[#17243D] border-[#DCE5EF]'
                  }`}
                >
                  Hide (Default)
                </button>
                <button
                  type="button"
                  onClick={() => updateContent({ toggleDefaultOpen: true })}
                  className={`py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                    c.toggleDefaultOpen
                      ? 'bg-[#17243D] text-white border-[#17243D]'
                      : 'bg-white text-[#17243D] border-[#DCE5EF]'
                  }`}
                >
                  Show (Terbuka)
                </button>
              </div>
            </div>
          </div>
        );

      case 'bottom_sheet':
        return (
          <div className="space-y-2.5">
            <div>
              <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                {label('konten.actions.label.labelPemicuSheet', 'Label Pemicu')}
              </label>
              <input
                type="text"
                value={c.sheetTriggerLabel ?? 'Lokasi Maps'}
                onChange={(e) => updateContent({ sheetTriggerLabel: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white"
              />
            </div>
            {(c.sheetTriggerStyle ?? 'icon') !== 'button' && (
              <div>
                <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                  Keterangan Tambahan (Opsional)
                </label>
                <input
                  type="text"
                  value={c.sheetTriggerSublabel ?? ''}
                  placeholder="Lihat lokasi & ulasan"
                  onChange={(e) => updateContent({ sheetTriggerSublabel: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white"
                />
              </div>
            )}
            <div>
              <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                {label('konten.actions.label.judulBottomSheet', 'Judul Bottom Sheet')}
              </label>
              <input
                type="text"
                value={c.sheetTitle ?? 'Lokasi & Ulasan'}
                onChange={(e) => updateContent({ sheetTitle: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                Arah Buka Sheet
              </label>
              <div className="grid grid-cols-4 gap-1">
                {(
                  [
                    { id: 'bottom', label: 'Bawah' },
                    { id: 'top', label: 'Atas' },
                    { id: 'right', label: 'Kanan' },
                    { id: 'left', label: 'Kiri' },
                  ] as const
                ).map((pos) => (
                  <button
                    key={pos.id}
                    type="button"
                    onClick={() => updateContent({ sheetPosition: pos.id })}
                    className={`py-1 px-1.5 rounded-md border text-[11px] font-semibold cursor-pointer transition-colors ${
                      (c.sheetPosition ?? 'bottom') === pos.id
                        ? 'bg-[#17243D] text-white border-[#17243D]'
                        : 'bg-[#F0F5FA] text-[#51637D] border-[#DCE5EF] hover:border-[#00C98A]'
                    }`}
                  >
                    {pos.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        );

      case 'form':
        return (
          <div>
            <label className="block text-xs font-semibold text-[#17243D] mb-1">
              {label('konten.field.labelTombolKirim', 'Label Tombol Kirim')}
            </label>
            <input
              type="text"
              value={c.submitLabel ?? ''}
              onChange={(e) => updateContent({ submitLabel: e.target.value })}
              className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white"
            />
          </div>
        );

      default:
        return null;
    }
  };

  // --- 6. PENGATURAN TAMBAHAN ---
  const renderExtraSection = () => {
    switch (selectedBlock.type) {
      case 'catalog':
        return (
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#17243D]">
              Jumlah Terjual
            </span>
            <ToggleSwitch
              checked={advanceOptions.showUnitSold}
              onChange={(checked) => onUpdateAdvanceOptions({ showUnitSold: checked })}
              label="Jumlah Terjual"
            />
          </div>
        );

      case 'hero_profile': {
        const isCompactHero = (c.heroVariant ?? 'compact') === 'compact';
        const statusActive = isCompactHero
          ? c.heroStatusEnabled !== false
          : Boolean(c.heroStatusEnabled);
        return (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#17243D]">
                Atur Badge
              </span>
              <ToggleSwitch
                checked={statusActive}
                onChange={(val) => updateContent({ heroStatusEnabled: val })}
                label="Atur Badge"
              />
            </div>
            {statusActive && (
              <div className="p-2.5 rounded-lg bg-[#F0F5FA]/70 border border-[#DCE5EF] space-y-2.5">
                <div>
                  <label className="block text-[11px] font-medium text-[#5B708B] mb-1">
                    Teks Status
                  </label>
                  <input
                    type="text"
                    value={c.heroStatusText ?? 'Buka sekarang'}
                    onChange={(e) => updateContent({ heroStatusText: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                  />
                </div>
                <SliderRow
                  label="Ukuran Teks Status"
                  value={`${c.heroStatusFontSize ?? 11}px`}
                  min={9}
                  max={22}
                  current={c.heroStatusFontSize ?? 11}
                  onChange={(val) => updateContent({ heroStatusFontSize: val })}
                />
                <div className="grid grid-cols-3 gap-1.5">
                  <div>
                    <label className="block text-[11px] font-medium text-[#5B708B] mb-0.5">
                      Warna Teks
                    </label>
                    <input
                      type="color"
                      value={c.heroStatusTextColor || c.heroStatusColor || '#16A34A'}
                      onChange={(e) => updateContent({ heroStatusTextColor: e.target.value })}
                      className="w-full h-7 rounded border border-[#DCE5EF] p-0.5 cursor-pointer bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-[#5B708B] mb-0.5">
                      Warna Titik
                    </label>
                    <input
                      type="color"
                      value={c.heroStatusColor ?? '#16A34A'}
                      onChange={(e) => updateContent({ heroStatusColor: e.target.value })}
                      className="w-full h-7 rounded border border-[#DCE5EF] p-0.5 cursor-pointer bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-[#5B708B] mb-0.5">
                      Warna Latar
                    </label>
                    <input
                      type="color"
                      value={
                        c.heroStatusBgColor &&
                        c.heroStatusBgColor !== 'transparent' &&
                        c.heroStatusBgColor.startsWith('#')
                          ? c.heroStatusBgColor
                          : '#DCFCE7'
                      }
                      onChange={(e) => updateContent({ heroStatusBgColor: e.target.value })}
                      className="w-full h-7 rounded border border-[#DCE5EF] p-0.5 cursor-pointer bg-white"
                    />
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => updateContent({ heroStatusBgColor: '' })}
                    className={`flex-1 py-1 px-2 rounded text-[11px] font-semibold border cursor-pointer transition-colors ${
                      !c.heroStatusBgColor
                        ? 'bg-[#17243D] text-white border-[#17243D]'
                        : 'bg-white text-[#5B708B] border-[#DCE5EF] hover:bg-[#F0F5FA]'
                    }`}
                  >
                    Latar Otomatis
                  </button>
                  <button
                    type="button"
                    onClick={() => updateContent({ heroStatusBgColor: 'transparent' })}
                    className={`flex-1 py-1 px-2 rounded text-[11px] font-semibold border cursor-pointer transition-colors ${
                      c.heroStatusBgColor === 'transparent'
                        ? 'bg-[#17243D] text-white border-[#17243D]'
                        : 'bg-white text-[#5B708B] border-[#DCE5EF] hover:bg-[#F0F5FA]'
                    }`}
                  >
                    Tanpa Latar
                  </button>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-[#17243D]">
                    Tampilkan Titik (•)
                  </span>
                  <ToggleSwitch
                    checked={c.heroStatusShowDot !== false}
                    onChange={(val) => updateContent({ heroStatusShowDot: val })}
                    label="Tampilkan titik indikator status"
                  />
                </div>
                <SegmentedControl<'bold' | 'normal' | 'italic-bold'>
                  columns={3}
                  value={c.heroStatusFontStyle ?? 'bold'}
                  onChange={(st) => updateContent({ heroStatusFontStyle: st })}
                  options={[
                    { id: 'bold', title: 'Tebal', label: <span className="font-bold">B</span> },
                    { id: 'normal', title: 'Normal', label: <span className="font-normal">T</span> },
                    { id: 'italic-bold', title: 'Tebal Miring', label: <span className="italic font-bold">BI</span> },
                  ]}
                />
              </div>
            )}
            {(c.heroVariant ?? 'compact') === 'banner' && (
              <div>
                <label className="block text-[11px] font-medium text-[#17243D] mb-1">
                  Font Judul Banner
                </label>
                <select
                  value={
                    c.heroCoverTitleEnabled !== false && c.heroCoverFontFamily !== '__none__'
                      ? c.heroCoverFontFamily ?? 'Pacifico'
                      : '__none__'
                  }
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === '__none__') {
                      updateContent({ heroCoverTitleEnabled: false });
                    } else {
                      updateContent({ heroCoverTitleEnabled: true, heroCoverFontFamily: val });
                    }
                  }}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white"
                >
                  <option value="__none__">Tidak ditampilkan</option>
                  <option value="">Ikuti Font Kartu</option>
                  {(['Sans', 'Display', 'Serif', 'Script', 'Mono'] as const).map((cat) => (
                    <optgroup key={cat} label={cat}>
                      {FONT_OPTIONS.filter((f) => f.category === cat).map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.label}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>
            )}
          </div>
        );
      }

      case 'social_feed': {
        const platform = c.socialFeedPlatform ?? 'instagram';
        return (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#17243D] flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#00C98A]" />
                <span>Centang Verifikasi Akun</span>
              </span>
              <ToggleSwitch
                checked={c.socialFeedVerified ?? true}
                onChange={(checked) => updateContent({ socialFeedVerified: checked })}
                label="Centang Verifikasi"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-medium text-[#8FA4BF] mb-1">
                  Jumlah Follower
                </label>
                <input
                  type="text"
                  value={c.socialFeedFollowers ?? ''}
                  placeholder="45,8 rb"
                  onChange={(e) => updateContent({ socialFeedFollowers: e.target.value })}
                  className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#8FA4BF] mb-1">
                  Label Statistik
                </label>
                <input
                  type="text"
                  value={
                    c.socialFeedFollowersLabel ??
                    (platform === 'youtube' ? 'Subscriber' : 'Follower')
                  }
                  onChange={(e) => updateContent({ socialFeedFollowersLabel: e.target.value })}
                  className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white"
                />
              </div>
            </div>
          </div>
        );
      }

      case 'training_catalog':
        return (
          <div className="space-y-2">
            <div>
              <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                Judul Syarat Berkas
              </label>
              <input
                type="text"
                value={c.trainingChecklistTitle ?? 'Checklist Syarat Berkas'}
                onChange={(e) => updateContent({ trainingChecklistTitle: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                Judul Formulir Pendaftaran
              </label>
              <input
                type="text"
                value={c.trainingFormTitle ?? 'Formulir Pendaftaran / Konsultasi'}
                onChange={(e) => updateContent({ trainingFormTitle: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white"
              />
            </div>
          </div>
        );

      case 'button':
      case 'menu_icon':
      case 'back_button':
      case 'form':
      case 'divider':
      case 'bottom_sheet':
      case 'category_tabs':
        return null;

      default:
        return (
          <UniversalClickActionEditor
            block={selectedBlock}
            allBlocks={allBlocks}
            pages={pages}
            activeSubPageId={activeSubPageId}
            cartCheckout={cartCheckout}
            defaultActiveAction="order_type"
            onUpdateContent={updateContent}
            onUpdateCartCheckout={onUpdateCartCheckout}
            onSelectBlock={onSelectBlock}
            onSelectSubPage={onSelectSubPage}
            onAddSubPage={onAddSubPage}
            onAddChildToActionSheet={onAddChildToActionSheet}
            onAddChildToContainer={onAddChildToContainer}
            onOpenWaCheckoutCenter={onOpenWaCheckoutCenter}
          />
        );
    }
  };



  const mainContent = renderMainContent();
  const extraContent = renderExtraSection();
  const specificNavContent = renderNavSection();
  const combinedMainContent =
    mainContent || extraContent || specificNavContent ? (
      <div className="space-y-3">
        {mainContent}
        {extraContent}
        {specificNavContent}
      </div>
    ) : null;
  const itemsInfo = renderDataItemsSection();

  const actionsContent = renderActionsSection();

  const isProductBoxReveal = selectedBlock.type === 'product_box_reveal';
  const isMixRasa = selectedBlock.type === 'mix_rasa';
  const isSlideMixRasa = selectedBlock.type === 'slide_mix_rasa';
  const isMixFamily = isMixRasa || isSlideMixRasa;
  const hasSocialWaIcon =
    selectedBlock.type === 'social' &&
    Array.isArray(c.socialItems) &&
    c.socialItems.some((soc) => soc.platform === 'whatsapp' && soc.visible !== false);

  const supportsConsultationShortcut =
    hasSocialWaIcon ||
    selectedBlock.type === 'consult_button' ||
    selectedBlock.type === 'button' ||
    selectedBlock.type === 'training_catalog' ||
    selectedBlock.type === 'form' ||
    c.actionType === 'whatsapp' ||
    ((selectedBlock.type === 'fnb_hero_slider' ||
      selectedBlock.type === 'culinary_spin_slider' ||
      selectedBlock.type === 'floating_product_studio' ||
      selectedBlock.type === 'interactive_box_showcase' ||
      selectedBlock.type === 'product_box_reveal' ||
      selectedBlock.type === 'slide_mix_rasa' ||
      selectedBlock.type === 'orbit_menu_showcase') &&
      Boolean(c.adminCtaEnabled));

  const supportsGlobalCartShortcut =
    selectedBlock.type === 'catalog' ||
    selectedBlock.type === 'fnb_catalog' ||
    selectedBlock.type === 'fnb_hero_slider' ||
    selectedBlock.type === 'culinary_spin_slider' ||
    selectedBlock.type === 'floating_product_studio' ||
    selectedBlock.type === 'interactive_box_showcase' ||
    (selectedBlock.type === 'product_box_reveal' && c.boxRevealShowCartButton !== false) ||
    selectedBlock.type === 'mix_rasa' ||
    selectedBlock.type === 'slide_mix_rasa' ||
    (selectedBlock.type === 'orbit_menu_showcase' && c.orbitMenuShowCartButton !== false) ||
    (selectedBlock.type === 'showcase_card' && Boolean(c.cardEnableCart)) ||
    selectedBlock.type === 'cart_button' ||
    c.actionType === 'cart' ||
    Boolean(c.universalCartEnabled);

  const supportsWaCenterIntegration = supportsConsultationShortcut || supportsGlobalCartShortcut;

  const supportsUniformCardButtons =
    selectedBlock.type === 'floating_product_studio' ||
    selectedBlock.type === 'showcase_card' ||
    selectedBlock.type === 'catalog' ||
    selectedBlock.type === 'fnb_catalog' ||
    selectedBlock.type === 'fnb_hero_slider' ||
    selectedBlock.type === 'culinary_spin_slider' ||
    selectedBlock.type === 'interactive_box_showcase' ||
    selectedBlock.type === 'product_box_reveal' ||
    selectedBlock.type === 'mix_rasa' ||
    selectedBlock.type === 'slide_mix_rasa' ||
    selectedBlock.type === 'orbit_menu_showcase';

  return (
    <div className="px-2.5 pt-2 pb-1 space-y-2 bg-[#F4F7FB]">
      {onOpenWaCheckoutCenter && supportsWaCenterIntegration && (
        <div className="rounded-xl border border-[#DCE5EF] bg-white px-2.5 py-2 shadow-2xs space-y-1.5">
          <div data-guide-title="true" className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-[#17243D]">
              Pusat Atur Pesanan
            </span>
            <span data-guide-desc="true" className="text-[11px] text-[#5B708B]">Atur terpusat</span>
          </div>
          <div
            className={`grid gap-1.5 ${
              supportsConsultationShortcut && supportsGlobalCartShortcut
                ? 'grid-cols-2'
                : 'grid-cols-1'
            }`}
          >
            {supportsGlobalCartShortcut && (
              <button
                type="button"
                onClick={() => onOpenWaCheckoutCenter('jalur')}
                className="inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg border border-[#DCE5EF] bg-[#F8FBFE] hover:border-[#00C98A] hover:bg-[#ECFDF6] text-[11px] font-semibold text-[#17243D] transition-colors cursor-pointer"
              >
                <ShoppingCart className="w-3 h-3 text-[#00A873] shrink-0" />
                <span className="truncate">Tipe &amp; Pop-Up Pesanan</span>
                <ArrowUpRight className="w-3 h-3 text-[#8FA4BF] shrink-0" />
              </button>
            )}
            {supportsConsultationShortcut && (
              <button
                type="button"
                onClick={() => onOpenWaCheckoutCenter('kapsul')}
                className="inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg border border-[#DCE5EF] bg-[#F8FBFE] hover:border-[#00C98A] hover:bg-[#ECFDF6] text-[11px] font-semibold text-[#17243D] transition-colors cursor-pointer"
              >
                <MessageCircle className="w-3 h-3 text-[#00A873] shrink-0" />
                <span className="truncate">Pop-Up Pesanan &amp; WA</span>
                <ArrowUpRight className="w-3 h-3 text-[#8FA4BF] shrink-0" />
              </button>
            )}
          </div>
        </div>
      )}

      {supportsUniformCardButtons && (
        <CardActionButtonsEditor
          content={c}
          theme={theme}
          cartCheckout={cartCheckout}
          onChange={updateContent}
          onUpdateCartCheckout={onUpdateCartCheckout}
          onOpenWaCheckoutCenter={onOpenWaCheckoutCenter}
        />
      )}

      {canConfigureProductElements(selectedBlock) && (
        <ProductElementsEditor
          block={selectedBlock}
          onChange={updateContent}
          onOpenWaCheckoutCenter={onOpenWaCheckoutCenter}
        />
      )}

      {/* 1. DATA & DAFTAR ITEM — Tampil paling atas jika tersedia */}
      {itemsInfo && isVisible('konten.sec.items') && isContentSectionAllowed('items') && (
        <AccordionSection
          id="items"
          title={
            isProductBoxReveal
              ? 'Kotak & Foto'
              : isMixFamily
              ? 'Daftar Rasa'
              : label('konten.sec.items', 'Daftar Item')
          }
          icon={<ListOrdered className="w-3.5 h-3.5" />}
          badge={itemsInfo.badge}
          isOpen={openSections.items}
          onToggle={() => toggleSection('items')}
        >
          {itemsInfo.body}
        </AccordionSection>
      )}

      {/* 2. KONTEN UTAMA (termasuk opsi tambahan blok) */}
      {combinedMainContent && isVisible('konten.sec.main') && isContentSectionAllowed('main') && (
        <AccordionSection
          id="main"
          title={
            isProductBoxReveal
              ? 'Aksi Produk'
              : isSlideMixRasa
              ? 'Slide Mix Rasa'
              : isMixRasa
              ? 'Mix Rasa'
              : label('konten.sec.main', 'Utama')
          }
          icon={<FileText className="w-3.5 h-3.5" />}
          isOpen={openSections.main}
          onToggle={() => toggleSection('main')}
        >
          {combinedMainContent}
        </AccordionSection>
      )}

      {/* 2b. AKSI PEMESANAN KHUSUS MIX RASA & SLIDE MIX RASA */}
      {isMixFamily && actionsContent && (
        <AccordionSection
          id="actions"
          title="Aksi"
          icon={<MousePointerClick className="w-3.5 h-3.5" />}
          isOpen={openSections.actions}
          onToggle={() => toggleSection('actions')}
        >
          {actionsContent}
        </AccordionSection>
      )}

      {/* 3. PENGATURAN UMUM DIHAPUS — Nama & Visibilitas dikelola langsung di Tab Layer, Mode Wadah dipindah ke Desain -> Khusus */}

      {/* 5. AKSI & INTERAKSI */}
      {!isProductBoxReveal &&
        !isMixFamily &&
        actionsContent &&
        isVisible('konten.sec.actions') &&
        isContentSectionAllowed('actions') && (
          <AccordionSection
            id="actions"
            title={
              selectedBlock.type === 'catalog' ||
              selectedBlock.type === 'fnb_catalog' ||
              selectedBlock.type === 'social_feed' ||
              selectedBlock.type === 'training_catalog'
                ? label('konten.sec.actions', 'Aksi')
                : label('konten.sec.clickBehavior', 'Perilaku Klik')
            }
            icon={<MousePointerClick className="w-3.5 h-3.5" />}
            isOpen={openSections.actions}
            onToggle={() => toggleSection('actions')}
          >
            {actionsContent}
          </AccordionSection>
        )}

      {selectedSubLayer && onClearSubLayer && (
        <button
          type="button"
          onClick={onClearSubLayer}
          className="w-full py-2 px-3 rounded-lg border border-dashed border-[#00C98A]/60 bg-white text-[11px] font-semibold text-[#008F63] hover:bg-[#ECFDF6] transition-colors cursor-pointer"
        >
          Semua Pengaturan
        </button>
      )}
    </div>
  );
}
