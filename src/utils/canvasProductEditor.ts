import { createBlock, createId } from '../data/presets.ts';
import type {
  BlockContent,
  BlockType,
  BuilderBlock,
  BuilderProject,
  CatalogItem,
  FnbHeroSlideItem,
  FnbMenuItem,
  InteractiveBoxItem,
  MixRasaFlavorItem,
  OrbitMenuItem,
  ProductBoxRevealItem,
} from '../types/builder.ts';
import { resolveGlobalCartCheckout } from './cartCheckoutCenter.ts';

export interface EditableCanvasProduct {
  key: string;
  blockId: string;
  blockType: BlockType;
  blockTypeLabel: string;
  itemId?: string;
  groupTitle: string;
  layerGroupId: string;
  layerGroupTitle: string;
  locationLabel: string;
  title: string;
  price: string;
  originalPrice?: string;
  comparePrice?: string;
  subtitle?: string;
  description?: string;
  extraText?: string;
  category?: string;
  badge?: string;
  promoBadge?: string;
  image?: string;
  imageZoom?: number;
  variants?: string;
  stockText?: string;
  shippingText?: string;
  rating?: string;
  reviewCountText?: string;
  hidden?: boolean;
  supportsOriginalPrice: boolean;
  supportsSubtitle: boolean;
  supportsDescription: boolean;
  supportsCategory: boolean;
  supportsBadge: boolean;
  supportsImage: boolean;
  supportsVariants: boolean;
  supportsHidden: boolean;
  canAddSibling: boolean;
  canDelete: boolean;
}

export interface CanvasProductPatch {
  title?: string;
  price?: string;
  originalPrice?: string;
  comparePrice?: string;
  subtitle?: string;
  description?: string;
  extraText?: string;
  category?: string;
  badge?: string;
  promoBadge?: string;
  image?: string;
  imageZoom?: number;
  variants?: string;
  stockText?: string;
  shippingText?: string;
  rating?: string;
  reviewCountText?: string;
  hidden?: boolean;
}

const PRODUCT_BLOCK_LABELS: Partial<Record<BlockType, string>> = {
  fnb_catalog: 'Katalog Menu F&B',
  catalog: 'Katalog Produk',
  floating_product_studio: 'Studio Produk Melayang',
  fnb_hero_slider: 'Hero Slider F&B',
  culinary_spin_slider: 'Slide Piring Kuliner',
  interactive_box_showcase: 'Etalase Box Interaktif',
  product_box_reveal: 'Box Produk Reveal',
  training_catalog: 'Katalog Pelatihan',
  mix_rasa: 'Mix Rasa',
  slide_mix_rasa: 'Slide Mix Rasa',
  orbit_menu_showcase: 'Orbit Menu Melingkar',
  showcase_card: 'Kartu Produk',
  cart_button: 'Tombol Keranjang',
};

function mapBlocksDeep(
  blocks: BuilderBlock[] | undefined,
  mapper: (blk: BuilderBlock) => BuilderBlock
): BuilderBlock[] {
  if (!Array.isArray(blocks) || blocks.length === 0) return blocks ?? [];
  let changed = false;
  const next = blocks.map((blk) => {
    const mappedSelf = mapper(blk);
    let current = mappedSelf;

    if (Array.isArray(current.children) && current.children.length > 0) {
      const nextChildren = mapBlocksDeep(current.children, mapper);
      if (nextChildren !== current.children) {
        current = { ...current, children: nextChildren };
      }
    }

    const c = current.content;
    if (c) {
      let nextContent = c;
      let contentChanged = false;
      if (Array.isArray(c.topSlotBlocks) && c.topSlotBlocks.length > 0) {
        const nextTop = mapBlocksDeep(c.topSlotBlocks, mapper);
        if (nextTop !== c.topSlotBlocks) {
          nextContent = { ...nextContent, topSlotBlocks: nextTop };
          contentChanged = true;
        }
      }
      if (Array.isArray(c.cardFooterBlocks) && c.cardFooterBlocks.length > 0) {
        const nextFooter = mapBlocksDeep(c.cardFooterBlocks, mapper);
        if (nextFooter !== c.cardFooterBlocks) {
          nextContent = { ...nextContent, cardFooterBlocks: nextFooter };
          contentChanged = true;
        }
      }
      if (Array.isArray(c.actionSheetBlocks) && c.actionSheetBlocks.length > 0) {
        const nextSheet = mapBlocksDeep(c.actionSheetBlocks, mapper);
        if (nextSheet !== c.actionSheetBlocks) {
          nextContent = { ...nextContent, actionSheetBlocks: nextSheet };
          contentChanged = true;
        }
      }
      if (contentChanged) {
        current = { ...current, content: nextContent };
      }
    }

    if (current !== blk) changed = true;
    return current;
  });
  return changed ? next : blocks;
}

function mapAllProjectBlocks(
  project: BuilderProject,
  mapper: (blk: BuilderBlock) => BuilderBlock
): BuilderProject {
  const nextMain = mapBlocksDeep(project.blocks, mapper);
  let pagesChanged = false;
  const nextPages = (project.pages ?? []).map((pg) => {
    const nextPgBlocks = mapBlocksDeep(pg.blocks, mapper);
    if (nextPgBlocks !== pg.blocks) {
      pagesChanged = true;
      return { ...pg, blocks: nextPgBlocks };
    }
    return pg;
  });

  let navChanged = false;
  const nextNavbar = project.bottomNavbar
    ? {
        ...project.bottomNavbar,
        items: (project.bottomNavbar.items ?? []).map((nav) => {
          const nextChildren = mapBlocksDeep(nav.children, mapper);
          if (nextChildren !== nav.children) {
            navChanged = true;
            return { ...nav, children: nextChildren };
          }
          return nav;
        }),
      }
    : project.bottomNavbar;

  if (nextMain === project.blocks && !pagesChanged && !navChanged) {
    return project;
  }

  return {
    ...project,
    blocks: nextMain,
    ...(project.pages ? { pages: pagesChanged ? nextPages : project.pages } : {}),
    ...(project.bottomNavbar
      ? { bottomNavbar: navChanged ? nextNavbar : project.bottomNavbar }
      : {}),
  };
}

function findBlockDeep(blocks: BuilderBlock[] | undefined, blockId: string): BuilderBlock | null {
  if (!Array.isArray(blocks)) return null;
  for (const blk of blocks) {
    if (blk.id === blockId) return blk;
    if (blk.children?.length) {
      const hit = findBlockDeep(blk.children, blockId);
      if (hit) return hit;
    }
    const c = blk.content;
    if (c?.topSlotBlocks?.length) {
      const hit = findBlockDeep(c.topSlotBlocks, blockId);
      if (hit) return hit;
    }
    if (c?.cardFooterBlocks?.length) {
      const hit = findBlockDeep(c.cardFooterBlocks, blockId);
      if (hit) return hit;
    }
    if (c?.actionSheetBlocks?.length) {
      const hit = findBlockDeep(c.actionSheetBlocks, blockId);
      if (hit) return hit;
    }
  }
  return null;
}

/**
 * Finds any block by ID across main canvas, sub-pages, and bottom navbar sheets.
 */
export function findBlockInProject(
  project: BuilderProject,
  blockId: string
): BuilderBlock | null {
  const fromMain = findBlockDeep(project.blocks, blockId);
  if (fromMain) return fromMain;
  for (const pg of project.pages ?? []) {
    const hit = findBlockDeep(pg.blocks, blockId);
    if (hit) return hit;
  }
  for (const nav of project.bottomNavbar?.items ?? []) {
    const hit = findBlockDeep(nav.children, blockId);
    if (hit) return hit;
  }
  return null;
}

/**
 * Immutably patches a block's content (e.g. productElements) across main canvas, sub-pages, or navbar sheets.
 */
export function updateBlockContentInProject(
  project: BuilderProject,
  blockId: string,
  patch: Partial<BlockContent>
): BuilderProject {
  return mapAllProjectBlocks(project, (blk) => {
    if (blk.id !== blockId) return blk;
    return {
      ...blk,
      content: {
        ...(blk.content ?? {}),
        ...patch,
      },
    };
  });
}

/**
 * Extracts all editable products across main canvas, sub-pages, and bottom navbar sheets.
 */
export function extractEditableCanvasProducts(project: BuilderProject): EditableCanvasProduct[] {
  const out: EditableCanvasProduct[] = [];
  const seen = new Set<string>();

  const push = (entry: EditableCanvasProduct) => {
    if (seen.has(entry.key)) return;
    seen.add(entry.key);
    out.push(entry);
  };

  const walk = (
    blocks: BuilderBlock[] | undefined,
    locationLabel: string,
    parentGroup?: { id: string; title: string }
  ) => {
    if (!Array.isArray(blocks)) return;
    for (const blk of blocks) {
      const c = blk.content ?? {};
      const typeLabel = PRODUCT_BLOCK_LABELS[blk.type] || blk.type;
      const groupTitle =
        (typeof c.cardTitle === 'string' && c.cardTitle.trim()) ||
        (typeof c.label === 'string' && c.label.trim()) ||
        (typeof blk.label === 'string' && blk.label.trim()) ||
        typeLabel;
      const layerGroup = parentGroup ?? {
        id: blk.id,
        title: (typeof blk.label === 'string' && blk.label.trim()) || groupTitle,
      };
      const common = {
        blockId: blk.id,
        blockType: blk.type,
        blockTypeLabel: typeLabel,
        groupTitle,
        layerGroupId: layerGroup.id,
        layerGroupTitle: layerGroup.title,
        locationLabel,
      };

      const peDefs = c.productElements?.defaults;

      if (blk.type === 'fnb_catalog' && Array.isArray(c.fnbItems)) {
        for (const it of c.fnbItems) {
          push({
            ...common,
            key: `${blk.id}::${it.id}`,
            itemId: it.id,
            title: it.title ?? '',
            price: it.price ?? '',
            originalPrice: it.comparePrice ?? '',
            comparePrice: it.comparePrice ?? '',
            description: it.description ?? '',
            extraText: it.extraText ?? '',
            category: it.category ?? '',
            badge: it.badge ?? it.promoBadge ?? '',
            promoBadge: it.promoBadge ?? it.badge ?? '',
            image: it.image ?? '',
            imageZoom: it.imageZoom ?? c.imageZoom,
            variants: it.variants ?? '',
            stockText: it.stockText ?? '',
            shippingText: it.shippingText ?? '',
            rating: it.rating ?? '',
            reviewCountText: it.reviewCountText ?? '',
            hidden: Boolean(it.hidden),
            supportsOriginalPrice: true,
            supportsSubtitle: false,
            supportsDescription: true,
            supportsCategory: true,
            supportsBadge: true,
            supportsImage: true,
            supportsVariants: true,
            supportsHidden: true,
            canAddSibling: true,
            canDelete: c.fnbItems.length > 1,
          });
        }
      } else if (blk.type === 'catalog' && Array.isArray(c.catalogItems)) {
        for (const it of c.catalogItems) {
          push({
            ...common,
            key: `${blk.id}::${it.id}`,
            itemId: it.id,
            title: it.title ?? '',
            price: it.price ?? '',
            originalPrice: it.comparePrice ?? '',
            comparePrice: it.comparePrice ?? '',
            subtitle: it.subtitle ?? '',
            description: it.description ?? '',
            extraText: it.extraText ?? '',
            category: it.category ?? '',
            badge: it.badge ?? it.promoBadge ?? '',
            promoBadge: it.promoBadge ?? it.badge ?? '',
            image: it.image ?? '',
            imageZoom: it.imageZoom ?? c.imageZoom,
            variants: it.variants ?? '',
            stockText: it.stockText ?? '',
            shippingText: it.shippingText ?? '',
            rating: it.rating ?? '',
            reviewCountText: it.reviewCountText ?? '',
            supportsOriginalPrice: true,
            supportsSubtitle: true,
            supportsDescription: true,
            supportsCategory: true,
            supportsBadge: true,
            supportsImage: true,
            supportsVariants: true,
            supportsHidden: false,
            canAddSibling: true,
            canDelete: c.catalogItems.length > 1,
          });
        }
      } else if (blk.type === 'floating_product_studio' && Array.isArray(c.floatingStudioItems)) {
        for (const it of c.floatingStudioItems) {
          push({
            ...common,
            key: `${blk.id}::${it.id}`,
            itemId: it.id,
            title: it.title ?? '',
            price: it.price ?? '',
            originalPrice: it.comparePrice ?? '',
            comparePrice: it.comparePrice ?? '',
            subtitle: it.subtitle ?? '',
            description: it.description ?? '',
            extraText: it.extraText ?? '',
            category: it.category ?? '',
            badge: it.badge ?? it.promoBadge ?? '',
            promoBadge: it.promoBadge ?? it.badge ?? '',
            image: it.image ?? '',
            imageZoom: it.imageZoom ?? c.studioImageZoom,
            variants: it.variants ?? '',
            stockText: it.stockText ?? '',
            shippingText: it.shippingText ?? '',
            rating: it.rating ?? '',
            reviewCountText: it.reviewCountText ?? '',
            supportsOriginalPrice: true,
            supportsSubtitle: true,
            supportsDescription: true,
            supportsCategory: true,
            supportsBadge: true,
            supportsImage: true,
            supportsVariants: true,
            supportsHidden: false,
            canAddSibling: true,
            canDelete: c.floatingStudioItems.length > 1,
          });
        }
      } else if (blk.type === 'fnb_hero_slider' && Array.isArray(c.fnbSliderItems)) {
        for (const it of c.fnbSliderItems) {
          push({
            ...common,
            key: `${blk.id}::${it.id}`,
            itemId: it.id,
            title: it.title ?? '',
            price: it.price ?? '',
            originalPrice: it.comparePrice ?? '',
            comparePrice: it.comparePrice ?? '',
            subtitle: it.subtitle ?? '',
            description: it.description ?? '',
            extraText: it.extraText ?? '',
            category: it.category ?? '',
            badge: it.badge ?? it.promoBadge ?? '',
            promoBadge: it.promoBadge ?? it.badge ?? '',
            image: it.image ?? '',
            imageZoom: it.imageZoom ?? c.fnbSliderImageZoom,
            variants: it.variants ?? '',
            stockText: it.stockText ?? '',
            shippingText: it.shippingText ?? '',
            rating: it.rating ?? '',
            reviewCountText: it.reviewCountText ?? '',
            supportsOriginalPrice: true,
            supportsSubtitle: true,
            supportsDescription: true,
            supportsCategory: true,
            supportsBadge: true,
            supportsImage: true,
            supportsVariants: true,
            supportsHidden: false,
            canAddSibling: true,
            canDelete: c.fnbSliderItems.length > 1,
          });
        }
      } else if (blk.type === 'culinary_spin_slider' && Array.isArray(c.culinarySpinItems)) {
        for (const it of c.culinarySpinItems) {
          push({
            ...common,
            key: `${blk.id}::${it.id}`,
            itemId: it.id,
            title: it.title ?? '',
            price: it.price ?? '',
            originalPrice: it.comparePrice ?? '',
            comparePrice: it.comparePrice ?? '',
            subtitle: it.subtitle ?? '',
            description: it.description ?? '',
            extraText: it.extraText ?? '',
            category: it.category ?? '',
            badge: it.badge ?? it.promoBadge ?? '',
            promoBadge: it.promoBadge ?? it.badge ?? '',
            image: it.image ?? '',
            imageZoom: it.imageZoom ?? c.culinaryImageZoom,
            variants: it.variants ?? '',
            stockText: it.stockText ?? '',
            shippingText: it.shippingText ?? '',
            rating: it.rating ?? '',
            reviewCountText: it.reviewCountText ?? '',
            supportsOriginalPrice: true,
            supportsSubtitle: true,
            supportsDescription: true,
            supportsCategory: true,
            supportsBadge: true,
            supportsImage: true,
            supportsVariants: true,
            supportsHidden: false,
            canAddSibling: true,
            canDelete: c.culinarySpinItems.length > 1,
          });
        }
      } else if (blk.type === 'interactive_box_showcase' && Array.isArray(c.boxShowcaseItems)) {
        for (const it of c.boxShowcaseItems) {
          push({
            ...common,
            key: `${blk.id}::${it.id}`,
            itemId: it.id,
            title: it.title ?? '',
            price: it.price ?? '',
            originalPrice: it.comparePrice ?? '',
            comparePrice: it.comparePrice ?? '',
            category: it.category ?? '',
            description: it.description ?? '',
            extraText: it.extraText ?? '',
            badge: it.promoBadge ?? '',
            promoBadge: it.promoBadge ?? '',
            image: it.image ?? '',
            imageZoom: it.imageZoom ?? c.imageZoom,
            variants: it.variants ?? '',
            stockText: it.stockText ?? '',
            shippingText: it.shippingText ?? '',
            rating: it.rating ?? '',
            reviewCountText: it.reviewCountText ?? '',
            supportsOriginalPrice: true,
            supportsSubtitle: false,
            supportsDescription: true,
            supportsCategory: true,
            supportsBadge: true,
            supportsImage: true,
            supportsVariants: true,
            supportsHidden: false,
            canAddSibling: true,
            canDelete: c.boxShowcaseItems.length > 1,
          });
        }
      } else if (blk.type === 'product_box_reveal' && Array.isArray(c.boxRevealItems)) {
        for (const it of c.boxRevealItems) {
          push({
            ...common,
            key: `${blk.id}::${it.id}`,
            itemId: it.id,
            title: it.title ?? '',
            price: it.price ?? '',
            originalPrice: it.comparePrice ?? '',
            comparePrice: it.comparePrice ?? '',
            category: it.category ?? '',
            badge: it.promoBadge ?? '',
            promoBadge: it.promoBadge ?? '',
            description: it.description ?? '',
            extraText: it.extraText ?? '',
            image: it.image ?? '',
            imageZoom: it.imageZoom ?? c.imageZoom,
            variants: it.variants ?? '',
            stockText: it.stockText ?? '',
            shippingText: it.shippingText ?? '',
            rating: it.rating ?? '',
            reviewCountText: it.reviewCountText ?? '',
            supportsOriginalPrice: true,
            supportsSubtitle: false,
            supportsDescription: true,
            supportsCategory: true,
            supportsBadge: true,
            supportsImage: true,
            supportsVariants: true,
            supportsHidden: false,
            canAddSibling: true,
            canDelete: c.boxRevealItems.length > 1,
          });
        }
      } else if (blk.type === 'orbit_menu_showcase' && Array.isArray(c.orbitMenuItems)) {
        for (const it of c.orbitMenuItems) {
          push({
            ...common,
            key: `${blk.id}::${it.id}`,
            itemId: it.id,
            title: it.title ?? '',
            price: it.price ?? '',
            originalPrice: it.comparePrice ?? '',
            comparePrice: it.comparePrice ?? '',
            category: it.category ?? '',
            badge: it.badge ?? it.promoBadge ?? '',
            promoBadge: it.promoBadge ?? it.badge ?? '',
            description: it.description ?? '',
            extraText: it.extraText ?? '',
            image: it.image ?? '',
            imageZoom: it.imageZoom ?? c.imageZoom,
            variants: it.variants ?? '',
            stockText: it.stockText ?? '',
            shippingText: it.shippingText ?? '',
            rating: it.rating ?? '',
            reviewCountText: it.reviewCountText ?? '',
            supportsOriginalPrice: true,
            supportsSubtitle: false,
            supportsDescription: true,
            supportsCategory: true,
            supportsBadge: true,
            supportsImage: true,
            supportsVariants: true,
            supportsHidden: false,
            canAddSibling: true,
            canDelete: c.orbitMenuItems.length > 1,
          });
        }
      } else if (blk.type === 'training_catalog' && Array.isArray(c.trainingPrograms)) {
        for (const it of c.trainingPrograms) {
          push({
            ...common,
            key: `${blk.id}::${it.id}`,
            itemId: it.id,
            title: it.title ?? '',
            price: it.price ?? '',
            originalPrice: it.comparePrice ?? it.originalPrice ?? '',
            comparePrice: it.comparePrice ?? it.originalPrice ?? '',
            category: it.category ?? '',
            description: it.description ?? '',
            extraText: it.extraText ?? '',
            badge: it.badge ?? it.promoBadge ?? '',
            promoBadge: it.promoBadge ?? it.badge ?? '',
            variants: it.variants ?? '',
            stockText: it.stockText ?? '',
            shippingText: it.shippingText ?? '',
            rating: it.rating ?? '',
            reviewCountText: it.reviewCountText ?? '',
            image: c.trainingMedia?.[0]?.imageUrl ?? '',
            imageZoom: it.imageZoom ?? c.imageZoom,
            supportsOriginalPrice: true,
            supportsSubtitle: false,
            supportsDescription: true,
            supportsCategory: true,
            supportsBadge: true,
            supportsImage: false,
            supportsVariants: true,
            supportsHidden: false,
            canAddSibling: false,
            canDelete: false,
          });
        }
      } else if (blk.type === 'mix_rasa' && Array.isArray(c.mixRasaFlavors)) {
        for (const it of c.mixRasaFlavors) {
          push({
            ...common,
            key: `${blk.id}::${it.id}`,
            itemId: it.id,
            title: it.name ?? '',
            price: it.price ?? '',
            originalPrice: it.comparePrice ?? '',
            comparePrice: it.comparePrice ?? '',
            category: it.category ?? '',
            description: it.description ?? '',
            extraText: it.extraText ?? '',
            badge: it.promoBadge ?? '',
            promoBadge: it.promoBadge ?? '',
            variants: it.variants ?? '',
            stockText: it.stockText ?? '',
            shippingText: it.shippingText ?? '',
            rating: it.rating ?? '',
            reviewCountText: it.reviewCountText ?? '',
            image: it.image ?? '',
            imageZoom: it.imageScale,
            supportsOriginalPrice: true,
            supportsSubtitle: false,
            supportsDescription: true,
            supportsCategory: true,
            supportsBadge: true,
            supportsImage: true,
            supportsVariants: true,
            supportsHidden: false,
            canAddSibling: true,
            canDelete: c.mixRasaFlavors.length > 1,
          });
        }
      } else if (blk.type === 'slide_mix_rasa' && Array.isArray(c.slideMixFlavors)) {
        for (const it of c.slideMixFlavors) {
          push({
            ...common,
            key: `${blk.id}::${it.id}`,
            itemId: it.id,
            title: it.name ?? '',
            price: it.price ?? '',
            originalPrice: it.comparePrice ?? '',
            comparePrice: it.comparePrice ?? '',
            category: it.category ?? '',
            description: it.description ?? '',
            extraText: it.extraText ?? '',
            badge: it.promoBadge ?? '',
            promoBadge: it.promoBadge ?? '',
            variants: it.variants ?? '',
            stockText: it.stockText ?? '',
            shippingText: it.shippingText ?? '',
            rating: it.rating ?? '',
            reviewCountText: it.reviewCountText ?? '',
            image: it.image ?? '',
            imageZoom: it.imageScale,
            supportsOriginalPrice: true,
            supportsSubtitle: false,
            supportsDescription: true,
            supportsCategory: true,
            supportsBadge: true,
            supportsImage: true,
            supportsVariants: true,
            supportsHidden: false,
            canAddSibling: true,
            canDelete: c.slideMixFlavors.length > 1,
          });
        }
      } else if (
        blk.type === 'showcase_card' &&
        (c.cardVariant === 'popout_product' || c.cardVariant === 'store_card' || c.cardEnableCart)
      ) {
        push({
          ...common,
          key: blk.id,
          title: c.cardTitle ?? '',
          price: c.cardPrice ?? '',
          originalPrice: peDefs?.comparePrice ?? '',
          comparePrice: peDefs?.comparePrice ?? '',
          subtitle: c.cardSubtitle ?? '',
          description: peDefs?.description ?? '',
          extraText: peDefs?.extraText ?? '',
          category: peDefs?.category ?? '',
          badge: c.cardBadge ?? peDefs?.promoBadge ?? '',
          promoBadge: peDefs?.promoBadge ?? c.cardBadge ?? '',
          variants: peDefs?.variants ?? '',
          stockText: peDefs?.stockText ?? '',
          shippingText: peDefs?.shippingText ?? '',
          rating: peDefs?.ratingText ?? '',
          reviewCountText: peDefs?.reviewCountText ?? '',
          image: c.cardImage ?? '',
          imageZoom: c.cardImageZoom ?? c.imageZoom,
          supportsOriginalPrice: true,
          supportsSubtitle: true,
          supportsDescription: true,
          supportsCategory: true,
          supportsBadge: true,
          supportsImage: true,
          supportsVariants: true,
          supportsHidden: false,
          canAddSibling: false,
          canDelete: false,
        });
      } else if (blk.type === 'cart_button') {
        push({
          ...common,
          key: blk.id,
          title: c.cartProductName ?? c.cartButtonLabel ?? '',
          price: c.cartProductPrice ?? '',
          originalPrice: peDefs?.comparePrice ?? '',
          comparePrice: peDefs?.comparePrice ?? '',
          description: peDefs?.description ?? '',
          extraText: peDefs?.extraText ?? '',
          category: peDefs?.category ?? '',
          badge: peDefs?.promoBadge ?? '',
          promoBadge: peDefs?.promoBadge ?? '',
          variants: peDefs?.variants ?? '',
          stockText: peDefs?.stockText ?? '',
          shippingText: peDefs?.shippingText ?? '',
          rating: peDefs?.ratingText ?? '',
          reviewCountText: peDefs?.reviewCountText ?? '',
          image: c.cartProductImage ?? '',
          imageZoom: c.imageZoom,
          supportsOriginalPrice: true,
          supportsSubtitle: false,
          supportsDescription: true,
          supportsCategory: true,
          supportsBadge: true,
          supportsImage: true,
          supportsVariants: true,
          supportsHidden: false,
          canAddSibling: false,
          canDelete: false,
        });
      } else if (c.universalCartEnabled || c.actionType === 'cart') {
        push({
          ...common,
          key: blk.id,
          title: c.universalCartName ?? c.cardTitle ?? c.label ?? '',
          price: String(c.universalCartPrice ?? c.cardPrice ?? ''),
          originalPrice: peDefs?.comparePrice ?? '',
          comparePrice: peDefs?.comparePrice ?? '',
          description: peDefs?.description ?? '',
          extraText: peDefs?.extraText ?? '',
          category: peDefs?.category ?? '',
          badge: peDefs?.promoBadge ?? '',
          promoBadge: peDefs?.promoBadge ?? '',
          variants: peDefs?.variants ?? '',
          stockText: peDefs?.stockText ?? '',
          shippingText: peDefs?.shippingText ?? '',
          rating: peDefs?.ratingText ?? '',
          reviewCountText: peDefs?.reviewCountText ?? '',
          image: c.universalCartImage ?? c.cardImage ?? c.src ?? '',
          imageZoom: c.imageZoom,
          supportsOriginalPrice: true,
          supportsSubtitle: false,
          supportsDescription: true,
          supportsCategory: true,
          supportsBadge: true,
          supportsImage: true,
          supportsVariants: true,
          supportsHidden: false,
          canAddSibling: false,
          canDelete: false,
        });
      }

      if (blk.children?.length) walk(blk.children, locationLabel, layerGroup);
      if (c.topSlotBlocks?.length) walk(c.topSlotBlocks, `${locationLabel} • Atas Visual`, layerGroup);
      if (c.cardFooterBlocks?.length) walk(c.cardFooterBlocks, locationLabel, layerGroup);
      if (c.actionSheetBlocks?.length) walk(c.actionSheetBlocks, locationLabel, layerGroup);
    }
  };

  walk(project.blocks, 'Halaman Utama');
  for (const pg of project.pages ?? []) {
    walk(pg.blocks, pg.title?.trim() || 'Sub Halaman');
  }
  if (project.bottomNavbar?.enabled) {
    for (const nav of project.bottomNavbar.items ?? []) {
      if (nav.enabled !== false && nav.action === 'sheet') {
        walk(nav.children, `Nav: ${nav.label || 'Sheet'}`);
      }
    }
  }
  return out;
}

/**
 * Immutably updates a product item inside any canvas block so changes reflect immediately on Canvas,
 * Preview, Kategori, Catatan & Stok, Tombol Pesan, and HTML Export.
 */
export function updateCanvasProductInProject(
  project: BuilderProject,
  target: Pick<EditableCanvasProduct, 'blockId' | 'blockType' | 'itemId'>,
  patch: CanvasProductPatch
): BuilderProject {
  return mapAllProjectBlocks(project, (blk) => {
    if (blk.id !== target.blockId) return blk;
    const c = blk.content ?? {};

    const nextCompare =
      patch.comparePrice !== undefined ? patch.comparePrice : patch.originalPrice;
    const nextPromo =
      patch.promoBadge !== undefined ? patch.promoBadge : patch.badge;
    const clampedImageZoom =
      typeof patch.imageZoom === 'number' && Number.isFinite(patch.imageZoom)
        ? Math.max(50, Math.min(250, Math.round(patch.imageZoom)))
        : undefined;
    const sharedItemPePatch = {
      ...(patch.extraText !== undefined ? { extraText: patch.extraText } : {}),
      ...(nextCompare !== undefined ? { comparePrice: nextCompare } : {}),
      ...(nextPromo !== undefined ? { promoBadge: nextPromo } : {}),
      ...(patch.stockText !== undefined ? { stockText: patch.stockText } : {}),
      ...(patch.shippingText !== undefined ? { shippingText: patch.shippingText } : {}),
      ...(patch.rating !== undefined ? { rating: patch.rating } : {}),
      ...(patch.reviewCountText !== undefined ? { reviewCountText: patch.reviewCountText } : {}),
      ...(clampedImageZoom !== undefined ? { imageZoom: clampedImageZoom } : {}),
    };

    const mergeSingleBlockPeDefaults = (
      base: BlockContent
    ): BlockContent['productElements'] => {
      const hasPeChange =
        patch.category !== undefined ||
        patch.description !== undefined ||
        patch.extraText !== undefined ||
        nextCompare !== undefined ||
        nextPromo !== undefined ||
        patch.variants !== undefined ||
        patch.stockText !== undefined ||
        patch.shippingText !== undefined ||
        patch.rating !== undefined ||
        patch.reviewCountText !== undefined;
      if (!hasPeChange) return base.productElements;
      return {
        ...(base.productElements ?? {}),
        defaults: {
          ...(base.productElements?.defaults ?? {}),
          ...(patch.category !== undefined ? { category: patch.category } : {}),
          ...(patch.description !== undefined ? { description: patch.description } : {}),
          ...(patch.extraText !== undefined ? { extraText: patch.extraText } : {}),
          ...(nextCompare !== undefined ? { comparePrice: nextCompare } : {}),
          ...(nextPromo !== undefined ? { promoBadge: nextPromo } : {}),
          ...(patch.variants !== undefined ? { variants: patch.variants } : {}),
          ...(patch.stockText !== undefined ? { stockText: patch.stockText } : {}),
          ...(patch.shippingText !== undefined ? { shippingText: patch.shippingText } : {}),
          ...(patch.rating !== undefined ? { ratingText: patch.rating } : {}),
          ...(patch.reviewCountText !== undefined
            ? { reviewCountText: patch.reviewCountText }
            : {}),
        },
      };
    };

    if (blk.type === 'fnb_catalog' && target.itemId && Array.isArray(c.fnbItems)) {
      return {
        ...blk,
        content: {
          ...c,
          fnbItems: c.fnbItems.map((it) =>
            it.id !== target.itemId
              ? it
              : {
                  ...it,
                  ...sharedItemPePatch,
                  ...(patch.title !== undefined ? { title: patch.title } : {}),
                  ...(patch.price !== undefined ? { price: patch.price } : {}),
                  ...(patch.description !== undefined ? { description: patch.description } : {}),
                  ...(patch.category !== undefined ? { category: patch.category } : {}),
                  ...(patch.badge !== undefined ? { badge: patch.badge } : {}),
                  ...(patch.image !== undefined ? { image: patch.image } : {}),
                  ...(patch.variants !== undefined ? { variants: patch.variants } : {}),
                  ...(patch.hidden !== undefined ? { hidden: patch.hidden } : {}),
                }
          ),
        },
      };
    }

    if (blk.type === 'catalog' && target.itemId && Array.isArray(c.catalogItems)) {
      return {
        ...blk,
        content: {
          ...c,
          catalogItems: c.catalogItems.map((it) =>
            it.id !== target.itemId
              ? it
              : {
                  ...it,
                  ...sharedItemPePatch,
                  ...(patch.title !== undefined ? { title: patch.title } : {}),
                  ...(patch.price !== undefined ? { price: patch.price } : {}),
                  ...(patch.category !== undefined ? { category: patch.category } : {}),
                  ...(patch.subtitle !== undefined ? { subtitle: patch.subtitle } : {}),
                  ...(patch.description !== undefined ? { description: patch.description } : {}),
                  ...(patch.badge !== undefined ? { badge: patch.badge } : {}),
                  ...(patch.image !== undefined ? { image: patch.image } : {}),
                  ...(patch.variants !== undefined ? { variants: patch.variants } : {}),
                }
          ),
        },
      };
    }

    if (blk.type === 'floating_product_studio' && target.itemId && Array.isArray(c.floatingStudioItems)) {
      return {
        ...blk,
        content: {
          ...c,
          floatingStudioItems: c.floatingStudioItems.map((it) =>
            it.id !== target.itemId
              ? it
              : {
                  ...it,
                  ...sharedItemPePatch,
                  ...(patch.title !== undefined ? { title: patch.title } : {}),
                  ...(patch.price !== undefined ? { price: patch.price } : {}),
                  ...(patch.category !== undefined ? { category: patch.category } : {}),
                  ...(patch.subtitle !== undefined ? { subtitle: patch.subtitle } : {}),
                  ...(patch.description !== undefined ? { description: patch.description } : {}),
                  ...(patch.badge !== undefined ? { badge: patch.badge } : {}),
                  ...(patch.image !== undefined ? { image: patch.image } : {}),
                  ...(patch.variants !== undefined ? { variants: patch.variants } : {}),
                }
          ),
        },
      };
    }

    if (blk.type === 'fnb_hero_slider' && target.itemId && Array.isArray(c.fnbSliderItems)) {
      return {
        ...blk,
        content: {
          ...c,
          fnbSliderItems: c.fnbSliderItems.map((it) =>
            it.id !== target.itemId
              ? it
              : {
                  ...it,
                  ...sharedItemPePatch,
                  ...(patch.title !== undefined ? { title: patch.title } : {}),
                  ...(patch.price !== undefined ? { price: patch.price } : {}),
                  ...(patch.category !== undefined ? { category: patch.category } : {}),
                  ...(patch.subtitle !== undefined ? { subtitle: patch.subtitle } : {}),
                  ...(patch.description !== undefined ? { description: patch.description } : {}),
                  ...(patch.badge !== undefined ? { badge: patch.badge } : {}),
                  ...(patch.image !== undefined ? { image: patch.image } : {}),
                  ...(patch.variants !== undefined ? { variants: patch.variants } : {}),
                }
          ),
        },
      };
    }

    if (blk.type === 'culinary_spin_slider' && target.itemId && Array.isArray(c.culinarySpinItems)) {
      return {
        ...blk,
        content: {
          ...c,
          culinarySpinItems: c.culinarySpinItems.map((it) =>
            it.id !== target.itemId
              ? it
              : {
                  ...it,
                  ...sharedItemPePatch,
                  ...(patch.title !== undefined ? { title: patch.title } : {}),
                  ...(patch.price !== undefined ? { price: patch.price } : {}),
                  ...(patch.category !== undefined ? { category: patch.category } : {}),
                  ...(patch.subtitle !== undefined ? { subtitle: patch.subtitle } : {}),
                  ...(patch.description !== undefined ? { description: patch.description } : {}),
                  ...(patch.badge !== undefined ? { badge: patch.badge } : {}),
                  ...(patch.image !== undefined ? { image: patch.image } : {}),
                  ...(patch.variants !== undefined ? { variants: patch.variants } : {}),
                }
          ),
        },
      };
    }

    if (blk.type === 'interactive_box_showcase' && target.itemId && Array.isArray(c.boxShowcaseItems)) {
      return {
        ...blk,
        content: {
          ...c,
          boxShowcaseItems: c.boxShowcaseItems.map((it) =>
            it.id !== target.itemId
              ? it
              : {
                  ...it,
                  ...sharedItemPePatch,
                  ...(patch.title !== undefined ? { title: patch.title } : {}),
                  ...(patch.price !== undefined ? { price: patch.price } : {}),
                  ...(patch.category !== undefined ? { category: patch.category } : {}),
                  ...(patch.description !== undefined ? { description: patch.description } : {}),
                  ...(patch.image !== undefined ? { image: patch.image } : {}),
                  ...(patch.variants !== undefined ? { variants: patch.variants } : {}),
                }
          ),
        },
      };
    }

    if (blk.type === 'product_box_reveal' && target.itemId && Array.isArray(c.boxRevealItems)) {
      return {
        ...blk,
        content: {
          ...c,
          boxRevealItems: c.boxRevealItems.map((it) =>
            it.id !== target.itemId
              ? it
              : {
                  ...it,
                  ...sharedItemPePatch,
                  ...(patch.title !== undefined ? { title: patch.title } : {}),
                  ...(patch.price !== undefined ? { price: patch.price } : {}),
                  ...(patch.category !== undefined ? { category: patch.category } : {}),
                  ...(patch.description !== undefined ? { description: patch.description } : {}),
                  ...(patch.image !== undefined ? { image: patch.image } : {}),
                  ...(patch.variants !== undefined ? { variants: patch.variants } : {}),
                }
          ),
        },
      };
    }

    if (blk.type === 'orbit_menu_showcase' && target.itemId && Array.isArray(c.orbitMenuItems)) {
      return {
        ...blk,
        content: {
          ...c,
          orbitMenuItems: c.orbitMenuItems.map((it) =>
            it.id !== target.itemId
              ? it
              : {
                  ...it,
                  ...sharedItemPePatch,
                  ...(patch.title !== undefined ? { title: patch.title } : {}),
                  ...(patch.price !== undefined ? { price: patch.price } : {}),
                  ...(patch.category !== undefined ? { category: patch.category } : {}),
                  ...(patch.badge !== undefined ? { badge: patch.badge } : {}),
                  ...(patch.description !== undefined ? { description: patch.description } : {}),
                  ...(patch.image !== undefined ? { image: patch.image } : {}),
                  ...(patch.variants !== undefined ? { variants: patch.variants } : {}),
                }
          ),
        },
      };
    }

    if (blk.type === 'training_catalog' && target.itemId && Array.isArray(c.trainingPrograms)) {
      return {
        ...blk,
        content: {
          ...c,
          trainingPrograms: c.trainingPrograms.map((it) =>
            it.id !== target.itemId
              ? it
              : {
                  ...it,
                  ...sharedItemPePatch,
                  ...(nextCompare !== undefined ? { originalPrice: nextCompare } : {}),
                  ...(patch.title !== undefined ? { title: patch.title } : {}),
                  ...(patch.price !== undefined ? { price: patch.price } : {}),
                  ...(patch.category !== undefined ? { category: patch.category } : {}),
                  ...(patch.description !== undefined ? { description: patch.description } : {}),
                  ...(patch.badge !== undefined ? { badge: patch.badge } : {}),
                  ...(patch.variants !== undefined ? { variants: patch.variants } : {}),
                }
          ),
        },
      };
    }

    if (blk.type === 'mix_rasa' && target.itemId && Array.isArray(c.mixRasaFlavors)) {
      return {
        ...blk,
        content: {
          ...c,
          mixRasaFlavors: c.mixRasaFlavors.map((it) =>
            it.id !== target.itemId
              ? it
              : {
                  ...it,
                  ...sharedItemPePatch,
                  ...(patch.title !== undefined ? { name: patch.title } : {}),
                  ...(patch.price !== undefined ? { price: patch.price } : {}),
                  ...(patch.category !== undefined ? { category: patch.category } : {}),
                  ...(patch.description !== undefined ? { description: patch.description } : {}),
                  ...(patch.variants !== undefined ? { variants: patch.variants } : {}),
                  ...(patch.image !== undefined ? { image: patch.image } : {}),
                  ...(clampedImageZoom !== undefined
                    ? { imageScale: Math.min(200, clampedImageZoom) }
                    : {}),
                }
          ),
        },
      };
    }

    if (blk.type === 'slide_mix_rasa' && target.itemId && Array.isArray(c.slideMixFlavors)) {
      return {
        ...blk,
        content: {
          ...c,
          slideMixFlavors: c.slideMixFlavors.map((it) =>
            it.id !== target.itemId
              ? it
              : {
                  ...it,
                  ...sharedItemPePatch,
                  ...(patch.title !== undefined ? { name: patch.title } : {}),
                  ...(patch.price !== undefined ? { price: patch.price } : {}),
                  ...(patch.category !== undefined ? { category: patch.category } : {}),
                  ...(patch.description !== undefined ? { description: patch.description } : {}),
                  ...(patch.variants !== undefined ? { variants: patch.variants } : {}),
                  ...(patch.image !== undefined ? { image: patch.image } : {}),
                  ...(clampedImageZoom !== undefined
                    ? { imageScale: Math.min(200, clampedImageZoom) }
                    : {}),
                }
          ),
        },
      };
    }

    if (blk.type === 'showcase_card') {
      const nextPe = mergeSingleBlockPeDefaults(c);
      return {
        ...blk,
        content: {
          ...c,
          ...(nextPe !== c.productElements ? { productElements: nextPe } : {}),
          ...(patch.title !== undefined ? { cardTitle: patch.title } : {}),
          ...(patch.price !== undefined ? { cardPrice: patch.price } : {}),
          ...(patch.subtitle !== undefined ? { cardSubtitle: patch.subtitle } : {}),
          ...(patch.badge !== undefined ? { cardBadge: patch.badge } : {}),
          ...(patch.image !== undefined ? { cardImage: patch.image } : {}),
          ...(clampedImageZoom !== undefined
            ? { cardImageZoom: clampedImageZoom, imageZoom: clampedImageZoom }
            : {}),
        },
      };
    }

    if (blk.type === 'cart_button') {
      const nextPe = mergeSingleBlockPeDefaults(c);
      return {
        ...blk,
        content: {
          ...c,
          ...(nextPe !== c.productElements ? { productElements: nextPe } : {}),
          ...(patch.title !== undefined ? { cartProductName: patch.title } : {}),
          ...(patch.price !== undefined ? { cartProductPrice: patch.price } : {}),
          ...(patch.image !== undefined ? { cartProductImage: patch.image } : {}),
          ...(clampedImageZoom !== undefined ? { imageZoom: clampedImageZoom } : {}),
        },
      };
    }

    if (c.universalCartEnabled || c.actionType === 'cart') {
      const nextPe = mergeSingleBlockPeDefaults(c);
      return {
        ...blk,
        content: {
          ...c,
          ...(nextPe !== c.productElements ? { productElements: nextPe } : {}),
          ...(patch.title !== undefined ? { universalCartName: patch.title } : {}),
          ...(patch.price !== undefined ? { universalCartPrice: patch.price } : {}),
          ...(patch.image !== undefined ? { universalCartImage: patch.image } : {}),
          ...(clampedImageZoom !== undefined ? { imageZoom: clampedImageZoom } : {}),
        },
      };
    }

    return blk;
  });
}

/**
 * Adds a new product item inside a multi-item product block directly from the Produk tab.
 */
export function addCanvasProductToBlock(
  project: BuilderProject,
  blockId: string
): { project: BuilderProject; newKey: string | null } {
  let createdKey: string | null = null;
  const nextProject = mapAllProjectBlocks(project, (blk) => {
    if (blk.id !== blockId) return blk;
    const c = blk.content ?? {};

    if (blk.type === 'fnb_catalog') {
      const id = createId('fnb');
      createdKey = `${blk.id}::${id}`;
      const existing = c.fnbItems ?? [];
      const templateCat = existing[existing.length - 1]?.category || 'Menu Baru';
      const newItem: FnbMenuItem = {
        id,
        title: `Menu Baru ${existing.length + 1}`,
        description: 'Deskripsi singkat menu pilihan Anda.',
        price: 'Rp 25.000',
        category: templateCat,
        image: existing[0]?.image || '',
      };
      return { ...blk, content: { ...c, fnbItems: [...existing, newItem] } };
    }

    if (blk.type === 'catalog') {
      const id = createId('cat');
      createdKey = `${blk.id}::${id}`;
      const existing = c.catalogItems ?? [];
      const newItem: CatalogItem = {
        id,
        title: `Produk Baru ${existing.length + 1}`,
        subtitle: 'Pilihan unggulan',
        description: 'Deskripsi singkat produk Anda.',
        price: 'Rp 50.000',
        ctaLabel: '+ Keranjang',
        url: '',
        image: existing[0]?.image || '',
        unitSold: 0,
        variants: '',
      };
      return { ...blk, content: { ...c, catalogItems: [...existing, newItem] } };
    }

    if (blk.type === 'floating_product_studio') {
      const id = createId('fstd');
      createdKey = `${blk.id}::${id}`;
      const existing = c.floatingStudioItems ?? [];
      const newItem: FnbHeroSlideItem = {
        id,
        title: `Produk Studio ${existing.length + 1}`,
        price: 'Rp 95.000',
        subtitle: 'Varian terbaru',
        description: 'Deskripsi singkat produk.',
        image: existing[0]?.image || '',
        gradientFrom: existing[0]?.gradientFrom || '#A3A8B2',
        gradientTo: existing[0]?.gradientTo || '#828894',
      };
      return { ...blk, content: { ...c, floatingStudioItems: [...existing, newItem] } };
    }

    if (blk.type === 'fnb_hero_slider') {
      const id = createId('fnbs');
      createdKey = `${blk.id}::${id}`;
      const existing = c.fnbSliderItems ?? [];
      const newItem: FnbHeroSlideItem = {
        id,
        title: `Menu Unggulan ${existing.length + 1}`,
        price: 'Rp 32.000',
        subtitle: 'Menu spesial',
        description: 'Deskripsi singkat menu.',
        image: existing[0]?.image || '',
        gradientFrom: existing[0]?.gradientFrom || '#FF9A7B',
        gradientTo: existing[0]?.gradientTo || '#FFB778',
      };
      return { ...blk, content: { ...c, fnbSliderItems: [...existing, newItem] } };
    }

    if (blk.type === 'culinary_spin_slider') {
      const id = createId('culs');
      createdKey = `${blk.id}::${id}`;
      const existing = c.culinarySpinItems ?? [];
      const newItem: FnbHeroSlideItem = {
        id,
        title: `Hidangan Baru ${existing.length + 1}`,
        price: 'Rp 35.000',
        subtitle: 'Porsi spesial',
        description: 'Deskripsi singkat hidangan.',
        image: existing[0]?.image || '',
        gradientFrom: existing[0]?.gradientFrom || '#FEF2F2',
        gradientTo: existing[0]?.gradientTo || '#FFFFFF',
      };
      return { ...blk, content: { ...c, culinarySpinItems: [...existing, newItem] } };
    }

    if (blk.type === 'interactive_box_showcase') {
      const id = createId('ibs_it');
      createdKey = `${blk.id}::${id}`;
      const existing = c.boxShowcaseItems ?? [];
      const newItem: InteractiveBoxItem = {
        id,
        title: `Paket Box ${existing.length + 1}`,
        price: 'Rp 75.000',
        category: existing[0]?.category || 'Edisi Spesial',
        description: 'Deskripsi singkat paket.',
        image: existing[0]?.image || '',
      };
      return { ...blk, content: { ...c, boxShowcaseItems: [...existing, newItem] } };
    }

    if (blk.type === 'product_box_reveal') {
      const id = createId('pbr_it');
      createdKey = `${blk.id}::${id}`;
      const existing = c.boxRevealItems ?? [];
      const newItem: ProductBoxRevealItem = {
        id,
        title: `Item Box ${existing.length + 1}`,
        price: 'Rp 65.000',
        description: 'Deskripsi singkat produk.',
        image: existing[0]?.image || '',
      };
      return { ...blk, content: { ...c, boxRevealItems: [...existing, newItem] } };
    }

    if (blk.type === 'mix_rasa') {
      const id = createId('flvr');
      createdKey = `${blk.id}::${id}`;
      const existing = c.mixRasaFlavors ?? [];
      const newItem: MixRasaFlavorItem = {
        id,
        name: `Rasa Baru ${existing.length + 1}`,
        price: existing[0]?.price || 'Rp 15.000',
        image: existing[0]?.image || '',
      };
      return { ...blk, content: { ...c, mixRasaFlavors: [...existing, newItem] } };
    }

    if (blk.type === 'slide_mix_rasa') {
      const id = createId('sflvr');
      createdKey = `${blk.id}::${id}`;
      const existing = c.slideMixFlavors ?? [];
      const newItem: MixRasaFlavorItem = {
        id,
        name: `Varian Baru ${existing.length + 1}`,
        price: existing[0]?.price || 'Rp 15.000',
        image: existing[0]?.image || '',
      };
      return { ...blk, content: { ...c, slideMixFlavors: [...existing, newItem] } };
    }

    if (blk.type === 'orbit_menu_showcase') {
      const id = createId('om_it');
      createdKey = `${blk.id}::${id}`;
      const existing = c.orbitMenuItems ?? [];
      const newItem: OrbitMenuItem = {
        id,
        title: `Menu Orbit ${existing.length + 1}`,
        price: 'Rp 48.000',
        category: existing[0]?.category || 'MENU SPESIAL',
        description: 'Deskripsi singkat menu pilihan.',
        image: existing[0]?.image || '',
      };
      return { ...blk, content: { ...c, orbitMenuItems: [...existing, newItem] } };
    }

    return blk;
  });

  return { project: nextProject, newKey: createdKey };
}

/**
 * Deletes a single product item from a multi-item block (preserving at least 1 item).
 */
export function deleteCanvasProductFromBlock(
  project: BuilderProject,
  blockId: string,
  itemId: string
): BuilderProject {
  return mapAllProjectBlocks(project, (blk) => {
    if (blk.id !== blockId) return blk;
    const c = blk.content ?? {};
    if (blk.type === 'fnb_catalog' && Array.isArray(c.fnbItems) && c.fnbItems.length > 1) {
      return { ...blk, content: { ...c, fnbItems: c.fnbItems.filter((it) => it.id !== itemId) } };
    }
    if (blk.type === 'catalog' && Array.isArray(c.catalogItems) && c.catalogItems.length > 1) {
      return {
        ...blk,
        content: { ...c, catalogItems: c.catalogItems.filter((it) => it.id !== itemId) },
      };
    }
    if (
      blk.type === 'floating_product_studio' &&
      Array.isArray(c.floatingStudioItems) &&
      c.floatingStudioItems.length > 1
    ) {
      return {
        ...blk,
        content: {
          ...c,
          floatingStudioItems: c.floatingStudioItems.filter((it) => it.id !== itemId),
        },
      };
    }
    if (blk.type === 'fnb_hero_slider' && Array.isArray(c.fnbSliderItems) && c.fnbSliderItems.length > 1) {
      return {
        ...blk,
        content: { ...c, fnbSliderItems: c.fnbSliderItems.filter((it) => it.id !== itemId) },
      };
    }
    if (
      blk.type === 'culinary_spin_slider' &&
      Array.isArray(c.culinarySpinItems) &&
      c.culinarySpinItems.length > 1
    ) {
      return {
        ...blk,
        content: {
          ...c,
          culinarySpinItems: c.culinarySpinItems.filter((it) => it.id !== itemId),
        },
      };
    }
    if (
      blk.type === 'interactive_box_showcase' &&
      Array.isArray(c.boxShowcaseItems) &&
      c.boxShowcaseItems.length > 1
    ) {
      return {
        ...blk,
        content: { ...c, boxShowcaseItems: c.boxShowcaseItems.filter((it) => it.id !== itemId) },
      };
    }
    if (blk.type === 'product_box_reveal' && Array.isArray(c.boxRevealItems) && c.boxRevealItems.length > 1) {
      return {
        ...blk,
        content: { ...c, boxRevealItems: c.boxRevealItems.filter((it) => it.id !== itemId) },
      };
    }
    if (blk.type === 'mix_rasa' && Array.isArray(c.mixRasaFlavors) && c.mixRasaFlavors.length > 1) {
      return {
        ...blk,
        content: { ...c, mixRasaFlavors: c.mixRasaFlavors.filter((it) => it.id !== itemId) },
      };
    }
    if (
      blk.type === 'slide_mix_rasa' &&
      Array.isArray(c.slideMixFlavors) &&
      c.slideMixFlavors.length > 1
    ) {
      return {
        ...blk,
        content: { ...c, slideMixFlavors: c.slideMixFlavors.filter((it) => it.id !== itemId) },
      };
    }
    if (
      blk.type === 'orbit_menu_showcase' &&
      Array.isArray(c.orbitMenuItems) &&
      c.orbitMenuItems.length > 1
    ) {
      return {
        ...blk,
        content: { ...c, orbitMenuItems: c.orbitMenuItems.filter((it) => it.id !== itemId) },
      };
    }
    return blk;
  });
}

export interface CategoryBlocksSummary {
  categoryTabsBlocks: Array<{ id: string; label: string; hidden: boolean }>;
  fnbCatalogBlocks: Array<{ id: string; label: string; showCategories: boolean }>;
  totalConnected: number;
  firstBlockId: string | null;
}

/**
 * Inspects all category tools & blocks (category_tabs + fnb_catalog) connected to the
 * master "Kategori Produk" toggle in Usaha & WA.
 */
export function inspectCategoryBlocksInProject(project: BuilderProject): CategoryBlocksSummary {
  const categoryTabsBlocks: Array<{ id: string; label: string; hidden: boolean }> = [];
  const fnbCatalogBlocks: Array<{ id: string; label: string; showCategories: boolean }> = [];

  const walk = (blocks: BuilderBlock[] | undefined) => {
    if (!Array.isArray(blocks)) return;
    for (const blk of blocks) {
      if (blk.type === 'category_tabs') {
        categoryTabsBlocks.push({
          id: blk.id,
          label: blk.label?.trim() || 'Tombol Kategori',
          hidden: blk.style?.visibility === 'hidden',
        });
      } else if (blk.type === 'fnb_catalog') {
        fnbCatalogBlocks.push({
          id: blk.id,
          label: blk.label?.trim() || 'Katalog Menu F&B',
          showCategories: Boolean(blk.content?.fnbShowCategories),
        });
      }
      if (blk.children?.length) walk(blk.children);
      if (blk.content?.topSlotBlocks?.length) walk(blk.content.topSlotBlocks);
      if (blk.content?.cardFooterBlocks?.length) walk(blk.content.cardFooterBlocks);
      if (blk.content?.actionSheetBlocks?.length) walk(blk.content.actionSheetBlocks);
    }
  };

  walk(project.blocks);
  for (const pg of project.pages ?? []) walk(pg.blocks);
  if (project.bottomNavbar?.enabled) {
    for (const nav of project.bottomNavbar.items ?? []) {
      walk(nav.children);
    }
  }

  return {
    categoryTabsBlocks,
    fnbCatalogBlocks,
    totalConnected: categoryTabsBlocks.length + fnbCatalogBlocks.length,
    firstBlockId: categoryTabsBlocks[0]?.id ?? fnbCatalogBlocks[0]?.id ?? null,
  };
}

/**
 * Toggles the master "Kategori Produk" ON/OFF switch in Usaha & WA,
 * syncing every category_tabs block's visibility and every fnb_catalog block's fnbShowCategories.
 */
export function toggleProductCategoriesInProject(
  project: BuilderProject,
  enabled: boolean
): BuilderProject {
  const checkout = resolveGlobalCartCheckout(project);
  const syncedBlocksProject = mapAllProjectBlocks(project, (blk) => {
    if (blk.type === 'category_tabs') {
      return {
        ...blk,
        style: {
          ...blk.style,
          visibility: enabled ? ('visible' as const) : ('hidden' as const),
        },
      };
    }
    if (blk.type === 'fnb_catalog') {
      const currentHidden = Array.isArray(blk.content?.hiddenSubLayers)
        ? blk.content.hiddenSubLayers
        : [];
      const nextHidden = enabled
        ? currentHidden.filter((id) => id !== 'fnb_categories')
        : currentHidden;
      return {
        ...blk,
        content: {
          ...blk.content,
          fnbShowCategories: enabled,
          ...(nextHidden !== currentHidden ? { hiddenSubLayers: nextHidden } : {}),
        },
      };
    }
    return blk;
  });

  return {
    ...syncedBlocksProject,
    cartCheckout: {
      ...checkout,
      productCategoriesEnabled: enabled,
      updatedAt: Date.now(),
    },
  };
}

/**
 * Inserts a ready-made category_tabs block near the top of the canvas and ensures
 * productCategoriesEnabled is ON.
 */
export function insertDefaultCategoryTabsBlock(project: BuilderProject): {
  project: BuilderProject;
  blockId: string;
} {
  const newBlock = createBlock('category_tabs', project.theme);
  const checkout = resolveGlobalCartCheckout(project);
  // Insert right after hero/image block if present, otherwise at the top
  const heroIdx = project.blocks.findIndex(
    (b) => b.type === 'hero_profile' || b.type === 'image'
  );
  const insertAt = heroIdx >= 0 && heroIdx <= 2 ? heroIdx + 1 : 0;
  const nextBlocks = [...project.blocks];
  nextBlocks.splice(insertAt, 0, newBlock);

  return {
    blockId: newBlock.id,
    project: {
      ...project,
      blocks: nextBlocks,
      cartCheckout: {
        ...checkout,
        productCategoriesEnabled: true,
        updatedAt: Date.now(),
      },
    },
  };
}
