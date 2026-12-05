import type {
  BlockContent,
  BlockStyle,
  BuilderBlock,
  BuilderProject,
  ConsultFormField,
  ConsultQuestionItem,
  PageTheme,
  WebTemplateSnapshot,
} from '../types/builder.ts';
import {
  BLOCK_TYPE_NAMES,
  DEFAULT_ADVANCE_OPTIONS,
  DEFAULT_STYLE,
  THEMES,
} from '../data/presets.ts';
import {
  cloneDefaultCatalogShippingOptions,
  getDefaultCustomerFields,
  getDefaultTrainingFormFields,
} from './cartHelpers.ts';
import { MULTI_ITEM_CONTENT_KEYS } from './treeHelpers.ts';

/**
 * Schema & renderer compatibility version.
 * Bump this whenever legacy block defaults, layer structures, or runtime rendering
 * behaviors are upgraded so server ETags and public page caches auto-invalidate.
 */
export const CURRENT_BLOCK_SCHEMA_VERSION = '20261204-u2';

const FALLBACK_CONSULT_QUESTIONS: ConsultQuestionItem[] = [
  { id: 'cq_1', text: 'Tanya harga & daftar paket', tag: 'Harga' },
  { id: 'cq_2', text: 'Cek ketersediaan / jadwal', tag: 'Jadwal' },
  { id: 'cq_3', text: 'Konsultasi kebutuhan saya', tag: 'Konsultasi' },
  { id: 'cq_4', text: 'Cara pemesanan & pengiriman', tag: 'Pesan' },
];

const FALLBACK_CONSULT_FORM_FIELDS: ConsultFormField[] = [
  { id: 'cf_name', label: 'Nama Lengkap', placeholder: 'Masukkan nama Anda', type: 'text', required: true },
  { id: 'cf_phone', label: 'Nomor WhatsApp', placeholder: 'Contoh: 0812xxxx', type: 'tel', required: false },
  {
    id: 'cf_note',
    label: 'Pertanyaan / Catatan Tambahan',
    placeholder: 'Tulis detail kebutuhan atau pertanyaan Anda...',
    type: 'textarea',
    required: false,
  },
];

const DEFAULT_SHOWCASE_BASE_LAYERS = ['card_header', 'card_media', 'card_body', 'card_footer'] as const;

interface ItemWithOptionalId {
  id?: string;
  extraBlocks?: BuilderBlock[];
  [key: string]: unknown;
}

const ITEM_ARRAY_ID_PREFIXES: Array<[keyof BlockContent, string]> = [
  ['fnbItems', 'fnb'],
  ['catalogItems', 'item'],
  ['fnbSliderItems', 'fnbs'],
  ['culinarySpinItems', 'culs'],
  ['floatingStudioItems', 'fstd'],
  ['boxShowcaseItems', 'ibs'],
  ['boxRevealItems', 'pbr'],
  ['mixRasaFlavors', 'mix'],
  ['slideMixFlavors', 'smix'],
  ['carouselItems', 'slide'],
  ['trainingPrograms', 'trp'],
  ['trainingCustomBoxes', 'trb'],
  ['trainingMedia', 'trm'],
  ['trainingFormFields', 'tf'],
  ['socialItems', 'soc'],
  ['socialFollowerAccounts', 'sfa'],
  ['socialFeedPosts', 'sfp'],
  ['categoryButtons', 'catbtn'],
  ['formFields', 'ff'],
  ['catalogCustomerFields', 'cf'],
  ['cardFeeItems', 'fee'],
  ['consultQuestions', 'cq'],
  ['consultFormFields', 'cff'],
];

const MULTI_ITEM_KEY_SET = new Set<string>(MULTI_ITEM_CONTENT_KEYS);

/**
 * Safely fills missing PageTheme properties without overriding any user-configured values.
 */
export function normalizeTheme(raw?: Partial<PageTheme> | null): PageTheme {
  const base = THEMES[0];
  if (!raw || typeof raw !== 'object') {
    return { ...base };
  }
  return {
    ...base,
    ...raw,
    id: typeof raw.id === 'string' && raw.id.trim() ? raw.id : base.id,
    name: typeof raw.name === 'string' && raw.name.trim() ? raw.name : base.name,
    canvasBg: typeof raw.canvasBg === 'string' && raw.canvasBg.trim() ? raw.canvasBg : base.canvasBg,
    cardBg: typeof raw.cardBg === 'string' && raw.cardBg.trim() ? raw.cardBg : base.cardBg,
    textColor: typeof raw.textColor === 'string' && raw.textColor.trim() ? raw.textColor : base.textColor,
    accentColor:
      typeof raw.accentColor === 'string' && raw.accentColor.trim() ? raw.accentColor : base.accentColor,
    borderColor:
      typeof raw.borderColor === 'string' && raw.borderColor.trim() ? raw.borderColor : base.borderColor,
  };
}

function upgradeBlockStyle(rawStyle: Partial<BlockStyle> | undefined, theme: PageTheme): BlockStyle {
  const s = rawStyle && typeof rawStyle === 'object' ? rawStyle : {};
  const next: BlockStyle = {
    ...DEFAULT_STYLE,
    textColor: theme.textColor,
    borderColor: theme.borderColor,
    ...s,
  };

  if (typeof next.widthPercent !== 'number' || !Number.isFinite(next.widthPercent)) {
    next.widthPercent = DEFAULT_STYLE.widthPercent;
  }
  if (next.align !== 'left' && next.align !== 'center' && next.align !== 'right') {
    next.align = DEFAULT_STYLE.align;
  }
  if (typeof next.padding !== 'number' || !Number.isFinite(next.padding)) {
    next.padding = DEFAULT_STYLE.padding;
  }
  if (typeof next.marginBottom !== 'number' || !Number.isFinite(next.marginBottom)) {
    next.marginBottom = DEFAULT_STYLE.marginBottom;
  }
  if (typeof next.borderRadius !== 'number' || !Number.isFinite(next.borderRadius)) {
    next.borderRadius = DEFAULT_STYLE.borderRadius;
  }
  if (typeof next.borderWidth !== 'number' || !Number.isFinite(next.borderWidth)) {
    next.borderWidth = DEFAULT_STYLE.borderWidth;
  }
  if (typeof next.minHeight !== 'number' || !Number.isFinite(next.minHeight)) {
    next.minHeight = DEFAULT_STYLE.minHeight;
  }
  if (typeof next.backgroundColor !== 'string' || !next.backgroundColor.trim()) {
    next.backgroundColor = DEFAULT_STYLE.backgroundColor;
  }
  if (typeof next.textColor !== 'string' || !next.textColor.trim()) {
    next.textColor = theme.textColor;
  }
  if (typeof next.borderColor !== 'string' || !next.borderColor.trim()) {
    next.borderColor = theme.borderColor;
  }
  if (
    next.shadow !== 'none' &&
    next.shadow !== 'sm' &&
    next.shadow !== 'md' &&
    next.shadow !== 'lg'
  ) {
    next.shadow = DEFAULT_STYLE.shadow;
  }

  return next;
}

function ensureCheckoutDefaults(
  c: BlockContent,
  productType: 'physical' | 'digital' = 'physical'
): void {
  if (c.catalogAskCustomerInfo === undefined) {
    c.catalogAskCustomerInfo = true;
  }
  if (
    c.catalogAskCustomerInfo !== false &&
    (!Array.isArray(c.catalogCustomerFields) || c.catalogCustomerFields.length === 0)
  ) {
    c.catalogCustomerFields = getDefaultCustomerFields(productType);
  }
  if (c.catalogShippingEnabled === undefined) {
    c.catalogShippingEnabled = productType !== 'digital';
  }
  if (
    c.catalogShippingEnabled !== false &&
    (!Array.isArray(c.catalogShippingOptions) || c.catalogShippingOptions.length === 0)
  ) {
    c.catalogShippingOptions = cloneDefaultCatalogShippingOptions();
  }
}

function reconcileFnbItemOrder(block: BuilderBlock, c: BlockContent): void {
  if (!Array.isArray(c.fnbItemOrder) || c.fnbItemOrder.length === 0) return;
  const menuKeys = (Array.isArray(c.fnbItems) ? c.fnbItems : [])
    .map((it) => `menu:${it.id}`)
    .filter((k) => k !== 'menu:');
  const childKeys = (Array.isArray(block.children) ? block.children : [])
    .map((ch) => `block:${ch.id}`)
    .filter((k) => k !== 'block:');
  const validSet = new Set<string>([...menuKeys, ...childKeys]);
  const deduped: string[] = [];
  const seen = new Set<string>();
  for (const key of c.fnbItemOrder) {
    if (typeof key === 'string' && validSet.has(key) && !seen.has(key)) {
      deduped.push(key);
      seen.add(key);
    }
  }
  for (const key of [...menuKeys, ...childKeys]) {
    if (!seen.has(key)) {
      deduped.push(key);
      seen.add(key);
    }
  }
  c.fnbItemOrder = deduped;
}

function reconcileCardLayerOrder(block: BuilderBlock, c: BlockContent): void {
  if (!Array.isArray(c.cardLayerOrder) || c.cardLayerOrder.length === 0) return;
  const childKeys = (Array.isArray(block.children) ? block.children : [])
    .map((ch) => `child:${ch.id}`)
    .filter((k) => k !== 'child:');
  const validSet = new Set<string>([...DEFAULT_SHOWCASE_BASE_LAYERS, ...childKeys]);
  const deduped: string[] = [];
  const seen = new Set<string>();
  for (const key of c.cardLayerOrder) {
    if (typeof key === 'string' && validSet.has(key) && !seen.has(key)) {
      deduped.push(key);
      seen.add(key);
    }
  }
  for (const key of childKeys) {
    if (!seen.has(key)) {
      deduped.push(key);
      seen.add(key);
    }
  }
  c.cardLayerOrder = deduped;
}

/**
 * Pure, idempotent, non-destructive upgrader for a single block (and all nested blocks/slots).
 * Guarantees legacy saved cards automatically inherit every latest feature, layer, and style default
 * while preserving 100% of user text, images, colors, links, prices, and explicit overrides.
 */
export function upgradeSingleBlock(
  rawBlock: BuilderBlock,
  themeInput?: Partial<PageTheme> | null,
  fallbackId = 'blk_legacy'
): BuilderBlock {
  const theme = normalizeTheme(themeInput);
  const blockId =
    typeof rawBlock.id === 'string' && rawBlock.id.trim() ? rawBlock.id : fallbackId;
  const label =
    typeof rawBlock.label === 'string' && rawBlock.label.trim()
      ? rawBlock.label
      : BLOCK_TYPE_NAMES[rawBlock.type] || 'Blok';

  const nextStyle = upgradeBlockStyle(rawBlock.style, theme);
  const nextContent: BlockContent =
    rawBlock.content && typeof rawBlock.content === 'object' ? { ...rawBlock.content } : {};

  // 1. Upgrade nested block slots (children, topSlotBlocks / Zona A, cardFooterBlocks, actionSheetBlocks)
  const nextChildren = Array.isArray(rawBlock.children)
    ? rawBlock.children.map((child, idx) =>
        upgradeSingleBlock(child, theme, `${blockId}_ch_${idx}`)
      )
    : rawBlock.children;

  if (Array.isArray(nextContent.topSlotBlocks)) {
    nextContent.topSlotBlocks = nextContent.topSlotBlocks.map((slotBlk, idx) =>
      upgradeSingleBlock(slotBlk, theme, `${blockId}_top_${idx}`)
    );
  }
  if (Array.isArray(nextContent.cardFooterBlocks)) {
    nextContent.cardFooterBlocks = nextContent.cardFooterBlocks.map((footBlk, idx) =>
      upgradeSingleBlock(footBlk, theme, `${blockId}_ft_${idx}`)
    );
  }
  if (Array.isArray(nextContent.actionSheetBlocks)) {
    nextContent.actionSheetBlocks = nextContent.actionSheetBlocks.map((sheetBlk, idx) =>
      upgradeSingleBlock(sheetBlk, theme, `${blockId}_sh_${idx}`)
    );
  }

  // 2. Ensure deterministic stable IDs on all item arrays & upgrade item.extraBlocks (Zona B)
  const contentRec = nextContent as Record<string, unknown>;
  for (const [key, prefix] of ITEM_ARRAY_ID_PREFIXES) {
    const rawArr = contentRec[key as string];
    if (!Array.isArray(rawArr)) continue;
    const isMultiItemWithExtra = MULTI_ITEM_KEY_SET.has(key as string);
    contentRec[key as string] = (rawArr as ItemWithOptionalId[]).map((item, idx) => {
      if (!item || typeof item !== 'object') return item;
      const stableId =
        typeof item.id === 'string' && item.id.trim()
          ? item.id
          : `${blockId}_${prefix}_${idx}`;
      const nextItem: ItemWithOptionalId =
        stableId !== item.id ? { ...item, id: stableId } : { ...item };

      if (isMultiItemWithExtra && Array.isArray(item.extraBlocks)) {
        nextItem.extraBlocks = item.extraBlocks.map((exBlk, exIdx) =>
          upgradeSingleBlock(exBlk, theme, `${stableId}_ex_${exIdx}`)
        );
      }
      return nextItem;
    });
  }

  // 3. Backfill missing type-specific feature/behavior defaults (ONLY when undefined)
  switch (rawBlock.type) {
    case 'container': {
      const mode = nextContent.containerLayoutMode;
      if (mode === 'card_stack_3d') {
        if (nextContent.cardStackPeekGap === undefined) nextContent.cardStackPeekGap = 16;
        if (nextContent.cardStackScaleStep === undefined) nextContent.cardStackScaleStep = 6;
        if (nextContent.cardStackVisibleCount === undefined) nextContent.cardStackVisibleCount = 4;
        if (nextContent.cardStackDirection === undefined) nextContent.cardStackDirection = 'top';
        if (nextContent.cardAnimCardWidthPct === undefined) nextContent.cardAnimCardWidthPct = 92;
        if (nextContent.cardAnimHeightPx === undefined) nextContent.cardAnimHeightPx = 420;
        if (nextContent.cardAnimInnerScroll === undefined) nextContent.cardAnimInnerScroll = true;
        if (nextContent.cardAnimFloatingShadow === undefined) nextContent.cardAnimFloatingShadow = true;
        if (nextContent.sliderLoop === undefined) nextContent.sliderLoop = true;
        if (nextContent.sliderTouchSwipe === undefined) nextContent.sliderTouchSwipe = true;
        if (nextContent.sliderMouseDrag === undefined) nextContent.sliderMouseDrag = true;
        if (nextContent.sliderShowDots === undefined) nextContent.sliderShowDots = true;
        if (nextContent.sliderSpeedMs === undefined) nextContent.sliderSpeedMs = 420;
      } else if (mode === 'widget_3d_slider' || mode === 'widget_3d_single') {
        if (nextContent.cardAnimCardWidthPct === undefined) {
          nextContent.cardAnimCardWidthPct = mode === 'widget_3d_single' ? 92 : 84;
        }
        if (nextContent.cardAnimHeightPx === undefined) nextContent.cardAnimHeightPx = 380;
        if (nextContent.cardAnimInnerScroll === undefined) nextContent.cardAnimInnerScroll = true;
        if (nextContent.cardAnimFloatingShadow === undefined) nextContent.cardAnimFloatingShadow = true;
        if (nextContent.sliderTouchSwipe === undefined) nextContent.sliderTouchSwipe = true;
        if (nextContent.sliderMouseDrag === undefined) nextContent.sliderMouseDrag = true;
        if (nextContent.sliderShowDots === undefined) nextContent.sliderShowDots = true;
        if (nextContent.sliderSpeedMs === undefined) nextContent.sliderSpeedMs = 420;
      } else if (mode === 'slider_horizontal' || mode === 'slider_vertical') {
        if (nextContent.sliderTouchSwipe === undefined) nextContent.sliderTouchSwipe = true;
        if (nextContent.sliderMouseDrag === undefined) nextContent.sliderMouseDrag = true;
        if (nextContent.sliderShowDots === undefined) nextContent.sliderShowDots = true;
        if (nextContent.sliderSpeedMs === undefined) nextContent.sliderSpeedMs = 420;
      }
      break;
    }

    case 'showcase_card': {
      if (nextContent.cardVariant === undefined) nextContent.cardVariant = 'quote_banner';
      reconcileCardLayerOrder({ ...rawBlock, id: blockId, children: nextChildren }, nextContent);
      break;
    }

    case 'fnb_catalog': {
      if (nextContent.fnbFloatingCartEnabled === undefined) nextContent.fnbFloatingCartEnabled = true;
      if (nextContent.fnbButtonLabel === undefined) nextContent.fnbButtonLabel = 'Pesan';
      ensureCheckoutDefaults(nextContent, 'physical');
      reconcileFnbItemOrder({ ...rawBlock, id: blockId, children: nextChildren }, nextContent);
      break;
    }

    case 'catalog': {
      const prodType = nextContent.catalogProductType === 'digital' ? 'digital' : 'physical';
      if (nextContent.catalogProductType === undefined) nextContent.catalogProductType = prodType;
      if (nextContent.catalogDetailEnabled === undefined) nextContent.catalogDetailEnabled = true;
      if (nextContent.catalogCartEnabled === undefined) nextContent.catalogCartEnabled = true;
      ensureCheckoutDefaults(nextContent, prodType);
      break;
    }

    case 'fnb_hero_slider': {
      if (nextContent.fnbSliderEnableDetail === undefined) nextContent.fnbSliderEnableDetail = true;
      if (nextContent.fnbSliderEnableCart === undefined) nextContent.fnbSliderEnableCart = true;
      if (nextContent.fnbSliderFloatingCartEnabled === undefined) {
        nextContent.fnbSliderFloatingCartEnabled = true;
      }
      if (nextContent.fnbSliderShowHeader === undefined) nextContent.fnbSliderShowHeader = true;
      if (nextContent.fnbSliderShowSearch === undefined) nextContent.fnbSliderShowSearch = true;
      if (nextContent.fnbSliderShowCart === undefined) nextContent.fnbSliderShowCart = true;
      if (nextContent.fnbSliderShowDots === undefined) nextContent.fnbSliderShowDots = true;
      ensureCheckoutDefaults(nextContent, 'physical');
      break;
    }

    case 'culinary_spin_slider': {
      if (nextContent.culinaryEnableDetail === undefined) nextContent.culinaryEnableDetail = true;
      if (nextContent.culinaryShowCartButton === undefined) nextContent.culinaryShowCartButton = true;
      if (nextContent.culinaryFloatingCartEnabled === undefined) {
        nextContent.culinaryFloatingCartEnabled = true;
      }
      if (nextContent.culinaryShowInfo === undefined) nextContent.culinaryShowInfo = true;
      if (nextContent.culinaryShowPrice === undefined) nextContent.culinaryShowPrice = true;
      if (nextContent.culinaryShowDots === undefined) nextContent.culinaryShowDots = true;
      ensureCheckoutDefaults(nextContent, 'physical');
      break;
    }

    case 'floating_product_studio': {
      if (nextContent.studioShowCartButton === undefined) nextContent.studioShowCartButton = true;
      if (nextContent.studioFloatingCartEnabled === undefined) {
        nextContent.studioFloatingCartEnabled = true;
      }
      if (nextContent.studioShowInfo === undefined) nextContent.studioShowInfo = true;
      if (nextContent.studioShowPrice === undefined) nextContent.studioShowPrice = true;
      if (nextContent.studioShowDots === undefined) nextContent.studioShowDots = true;
      if (nextContent.studioLevitateEnabled === undefined) nextContent.studioLevitateEnabled = true;
      if (nextContent.studioGroundShadow === undefined) nextContent.studioGroundShadow = true;
      ensureCheckoutDefaults(nextContent, 'physical');
      break;
    }

    case 'interactive_box_showcase': {
      if (nextContent.boxShowcaseSlideMode === undefined) nextContent.boxShowcaseSlideMode = 'manual';
      if (nextContent.boxShowcaseShowCartButton === undefined) {
        nextContent.boxShowcaseShowCartButton = true;
      }
      if (nextContent.boxShowcaseFloatingCartEnabled === undefined) {
        nextContent.boxShowcaseFloatingCartEnabled = true;
      }
      if (nextContent.boxShowcaseShowRating === undefined) nextContent.boxShowcaseShowRating = true;
      if (nextContent.boxShowcaseShowFavorite === undefined) nextContent.boxShowcaseShowFavorite = true;
      ensureCheckoutDefaults(nextContent, 'physical');
      break;
    }

    case 'product_box_reveal': {
      if (nextContent.boxRevealSlideMode === undefined) nextContent.boxRevealSlideMode = 'manual';
      if (nextContent.boxRevealVerticalSwipeEnabled === undefined) {
        nextContent.boxRevealVerticalSwipeEnabled = true;
      }
      if (nextContent.boxRevealZoomEffectEnabled === undefined) {
        nextContent.boxRevealZoomEffectEnabled = true;
      }
      if (nextContent.boxRevealBoxSize === undefined) nextContent.boxRevealBoxSize = 196;
      if (nextContent.boxRevealBorderThickness === undefined) nextContent.boxRevealBorderThickness = 12;
      if (nextContent.boxRevealBoxShape === undefined) nextContent.boxRevealBoxShape = 'rounded';
      if (nextContent.boxRevealLidOpenStyle === undefined) nextContent.boxRevealLidOpenStyle = 'hinge_top';
      if (nextContent.boxRevealTransitionEffect === undefined) {
        nextContent.boxRevealTransitionEffect = 'slide_vertical';
      }
      if (nextContent.boxRevealShowCartButton === undefined) nextContent.boxRevealShowCartButton = true;
      if (nextContent.boxRevealFloatingCartEnabled === undefined) {
        nextContent.boxRevealFloatingCartEnabled = true;
      }
      if (nextContent.boxRevealShowDots === undefined) nextContent.boxRevealShowDots = true;
      ensureCheckoutDefaults(nextContent, 'physical');
      break;
    }

    case 'mix_rasa': {
      if (nextContent.mixRasaAllowSliceSwitch === undefined) nextContent.mixRasaAllowSliceSwitch = true;
      if (nextContent.mixRasaFloatingCartEnabled === undefined) {
        nextContent.mixRasaFloatingCartEnabled = true;
      }
      ensureCheckoutDefaults(nextContent, 'physical');
      break;
    }

    case 'slide_mix_rasa': {
      if (nextContent.slideMixLoop === undefined) nextContent.slideMixLoop = true;
      if (nextContent.slideMixShowDiceButton === undefined) nextContent.slideMixShowDiceButton = true;
      if (nextContent.slideMixFloatingCartEnabled === undefined) {
        nextContent.slideMixFloatingCartEnabled = true;
      }
      ensureCheckoutDefaults(nextContent, 'physical');
      break;
    }

    case 'orbit_menu_showcase': {
      if (nextContent.orbitMenuShowTrack === undefined) nextContent.orbitMenuShowTrack = true;
      if (nextContent.orbitMenuShowInfo === undefined) nextContent.orbitMenuShowInfo = true;
      if (nextContent.orbitMenuShowPrice === undefined) nextContent.orbitMenuShowPrice = true;
      if (nextContent.orbitMenuShowDescription === undefined) nextContent.orbitMenuShowDescription = true;
      if (nextContent.orbitMenuShowCartButton === undefined) nextContent.orbitMenuShowCartButton = true;
      if (nextContent.orbitMenuFloatingCartEnabled === undefined) {
        nextContent.orbitMenuFloatingCartEnabled = true;
      }
      ensureCheckoutDefaults(nextContent, 'physical');
      break;
    }

    case 'training_catalog': {
      if (!Array.isArray(nextContent.trainingFormFields) || nextContent.trainingFormFields.length === 0) {
        nextContent.trainingFormFields = getDefaultTrainingFormFields();
      }
      break;
    }

    case 'category_tabs': {
      if (nextContent.categoryFilterFnbOnClick === undefined) {
        nextContent.categoryFilterFnbOnClick = true;
      }
      break;
    }

    case 'consult_button': {
      if (nextContent.consultFloatingEnabled === undefined) {
        nextContent.consultFloatingEnabled = true;
      }
      if (!Array.isArray(nextContent.consultQuestions) || nextContent.consultQuestions.length === 0) {
        nextContent.consultQuestions = FALLBACK_CONSULT_QUESTIONS.map((q) => ({ ...q }));
      }
      if (!Array.isArray(nextContent.consultFormFields) || nextContent.consultFormFields.length === 0) {
        nextContent.consultFormFields = FALLBACK_CONSULT_FORM_FIELDS.map((f) => ({ ...f }));
      }
      break;
    }

    case 'button': {
      if (nextContent.buttonOpenInNewTab === undefined) {
        nextContent.buttonOpenInNewTab = true;
      }
      break;
    }

    case 'carousel': {
      if (nextContent.carouselShowDots === undefined) nextContent.carouselShowDots = true;
      if (nextContent.carouselShowArrows === undefined) nextContent.carouselShowArrows = true;
      break;
    }

    case 'row': {
      if (nextContent.rowColumns === undefined) nextContent.rowColumns = 2;
      if (nextContent.rowGap === undefined) nextContent.rowGap = 10;
      break;
    }

    default:
      break;
  }

  return {
    ...rawBlock,
    id: blockId,
    label,
    style: nextStyle,
    content: nextContent,
    ...(nextChildren !== undefined ? { children: nextChildren } : {}),
  };
}

export function upgradeBlockTree(
  blocks: BuilderBlock[] | undefined,
  themeInput?: Partial<PageTheme> | null,
  prefix = 'blk'
): BuilderBlock[] {
  if (!Array.isArray(blocks)) return [];
  const theme = normalizeTheme(themeInput);
  return blocks
    .filter((b): b is BuilderBlock => Boolean(b && typeof b === 'object' && typeof b.type === 'string'))
    .map((blk, idx) => upgradeSingleBlock(blk, theme, `${prefix}_${idx}`));
}

/**
 * Upgrades an entire BuilderProject (main blocks, sub-pages, bottomNavbar children, theme, advanceOptions)
 * to the latest schema and behavioral defaults. 100% pure, idempotent, and non-destructive.
 */
export function upgradeProjectToLatest(project: BuilderProject): BuilderProject {
  const theme = normalizeTheme(project.theme);
  const upgradedBlocks = upgradeBlockTree(project.blocks, theme, 'main');
  const upgradedPages = Array.isArray(project.pages)
    ? project.pages.map((pg, idx) => ({
        ...pg,
        blocks: upgradeBlockTree(pg.blocks, theme, `pg_${pg.id || idx}`),
      }))
    : project.pages;

  const upgradedBottomNavbar = project.bottomNavbar
    ? {
        ...project.bottomNavbar,
        items: Array.isArray(project.bottomNavbar.items)
          ? project.bottomNavbar.items.map((item, idx) => ({
              ...item,
              children: upgradeBlockTree(item.children, theme, `nav_${item.id || idx}`),
            }))
          : [],
      }
    : project.bottomNavbar;

  return {
    ...project,
    theme,
    advanceOptions: {
      ...DEFAULT_ADVANCE_OPTIONS,
      ...(project.advanceOptions ?? {}),
    },
    blocks: upgradedBlocks,
    ...(upgradedPages !== undefined ? { pages: upgradedPages } : {}),
    ...(upgradedBottomNavbar !== undefined ? { bottomNavbar: upgradedBottomNavbar } : {}),
  };
}

/**
 * Upgrades a SavedWebTemplate's snapshot so legacy saved templates also automatically
 * inherit all block, layer, and function updates without mutating user content or media.
 */
export function upgradeWebTemplateSnapshot(snapshot: WebTemplateSnapshot): WebTemplateSnapshot {
  const theme = normalizeTheme(snapshot.theme);
  return {
    ...snapshot,
    theme,
    advanceOptions: {
      ...DEFAULT_ADVANCE_OPTIONS,
      ...(snapshot.advanceOptions ?? {}),
    },
    blocks: upgradeBlockTree(snapshot.blocks, theme, 'tpl_main'),
    pages: Array.isArray(snapshot.pages)
      ? snapshot.pages.map((pg, idx) => ({
          ...pg,
          blocks: upgradeBlockTree(pg.blocks, theme, `tpl_pg_${pg.id || idx}`),
        }))
      : [],
    ...(snapshot.bottomNavbar
      ? {
          bottomNavbar: {
            ...snapshot.bottomNavbar,
            items: Array.isArray(snapshot.bottomNavbar.items)
              ? snapshot.bottomNavbar.items.map((item, idx) => ({
                  ...item,
                  children: upgradeBlockTree(item.children, theme, `tpl_nav_${item.id || idx}`),
                }))
              : [],
          },
        }
      : {}),
  };
}
