import type { BlockContent, BuilderBlock } from '../types/builder.ts';
import { createId } from '../data/presets.ts';

export const MULTI_ITEM_CONTENT_KEYS = [
  'floatingStudioItems',
  'fnbSliderItems',
  'culinarySpinItems',
  'catalogItems',
  'fnbItems',
  'boxShowcaseItems',
  'boxRevealItems',
  'trainingPrograms',
  'carouselItems',
  'mixRasaFlavors',
  'slideMixFlavors',
  'orbitMenuItems',
] as const;

export type MultiItemContentKey = (typeof MULTI_ITEM_CONTENT_KEYS)[number];

interface ItemWithExtraBlocks {
  id: string;
  extraBlocks?: BuilderBlock[];
  [key: string]: unknown;
}

export function getPrimaryItemArrayKey(
  blockType: BuilderBlock['type']
): MultiItemContentKey | null {
  switch (blockType) {
    case 'floating_product_studio':
      return 'floatingStudioItems';
    case 'fnb_hero_slider':
      return 'fnbSliderItems';
    case 'culinary_spin_slider':
      return 'culinarySpinItems';
    case 'catalog':
      return 'catalogItems';
    case 'fnb_catalog':
      return 'fnbItems';
    case 'interactive_box_showcase':
      return 'boxShowcaseItems';
    case 'product_box_reveal':
      return 'boxRevealItems';
    case 'training_catalog':
      return 'trainingPrograms';
    case 'carousel':
      return 'carouselItems';
    case 'mix_rasa':
      return 'mixRasaFlavors';
    case 'slide_mix_rasa':
      return 'slideMixFlavors';
    case 'orbit_menu_showcase':
      return 'orbitMenuItems';
    default:
      return null;
  }
}

export function getBlockPrimaryItems(block: BuilderBlock): ItemWithExtraBlocks[] {
  const key = getPrimaryItemArrayKey(block.type);
  if (!key) return [];
  const arr = (block.content as Record<string, unknown> | undefined)?.[key];
  return Array.isArray(arr) ? (arr as ItemWithExtraBlocks[]) : [];
}

export function getItemExtraBlocks(block: BuilderBlock, itemId: string | null | undefined): BuilderBlock[] {
  if (!itemId) return [];
  const items = getBlockPrimaryItems(block);
  const found = items.find((it, idx) => String(it.id || idx) === String(itemId));
  return Array.isArray(found?.extraBlocks) ? found.extraBlocks : [];
}

function getAllItemExtraBlockLists(content?: BlockContent): BuilderBlock[][] {
  if (!content) return [];
  const out: BuilderBlock[][] = [];
  const rec = content as Record<string, unknown>;
  for (const key of MULTI_ITEM_CONTENT_KEYS) {
    const arr = rec[key];
    if (!Array.isArray(arr)) continue;
    for (const item of arr as ItemWithExtraBlocks[]) {
      if (Array.isArray(item?.extraBlocks) && item.extraBlocks.length > 0) {
        out.push(item.extraBlocks);
      }
    }
  }
  return out;
}

function mapMultiItemExtraBlocks(
  content: BlockContent,
  mapper: (list: BuilderBlock[], key: MultiItemContentKey, item: ItemWithExtraBlocks) => BuilderBlock[]
): BlockContent {
  let changed = false;
  const nextContent: Record<string, unknown> = { ...content };
  for (const key of MULTI_ITEM_CONTENT_KEYS) {
    const arr = nextContent[key];
    if (!Array.isArray(arr)) continue;
    let arrChanged = false;
    const nextArr = (arr as ItemWithExtraBlocks[]).map((item) => {
      if (!Array.isArray(item?.extraBlocks) || item.extraBlocks.length === 0) return item;
      const mapped = mapper(item.extraBlocks, key, item);
      if (mapped !== item.extraBlocks) {
        arrChanged = true;
        return { ...item, extraBlocks: mapped };
      }
      return item;
    });
    if (arrChanged) {
      changed = true;
      nextContent[key] = nextArr;
    }
  }
  return changed ? (nextContent as BlockContent) : content;
}

export function isContainerBlockType(type: BuilderBlock['type']): boolean {
  return (
    type === 'container' ||
    type === 'row' ||
    type === 'toggle_container' ||
    type === 'bottom_sheet' ||
    type === 'menu_icon' ||
    type === 'showcase_card' ||
    type === 'hero_profile' ||
    type === 'fnb_catalog'
  );
}

export function findBlockById(blocks: BuilderBlock[], id: string | null): BuilderBlock | null {
  if (!id) return null;
  for (const block of blocks) {
    if (block.id === id) return block;
    if (block.children) {
      const found = findBlockById(block.children, id);
      if (found) return found;
    }
    if (block.content?.topSlotBlocks?.length) {
      const foundInTop = findBlockById(block.content.topSlotBlocks, id);
      if (foundInTop) return foundInTop;
    }
    if (block.content?.actionSheetBlocks?.length) {
      const foundInSheet = findBlockById(block.content.actionSheetBlocks, id);
      if (foundInSheet) return foundInSheet;
    }
    if (block.content?.cardFooterBlocks?.length) {
      const foundInFooter = findBlockById(block.content.cardFooterBlocks, id);
      if (foundInFooter) return foundInFooter;
    }
    for (const extraList of getAllItemExtraBlockLists(block.content)) {
      const foundInItem = findBlockById(extraList, id);
      if (foundInItem) return foundInItem;
    }
  }
  return null;
}

export function findParentBlockId(
  blocks: BuilderBlock[],
  targetId: string | null,
  parentId: string | null = null
): string | null {
  if (!targetId) return null;
  for (const block of blocks) {
    if (block.id === targetId) return parentId;
    if (block.children?.length) {
      const found = findParentBlockId(block.children, targetId, block.id);
      if (found !== null) return found;
    }
    if (block.content?.topSlotBlocks?.length) {
      const found = findParentBlockId(block.content.topSlotBlocks, targetId, block.id);
      if (found !== null) return found;
    }
    if (block.content?.actionSheetBlocks?.length) {
      const found = findParentBlockId(block.content.actionSheetBlocks, targetId, block.id);
      if (found !== null) return found;
    }
    if (block.content?.cardFooterBlocks?.length) {
      const found = findParentBlockId(block.content.cardFooterBlocks, targetId, block.id);
      if (found !== null) return found;
    }
    for (const extraList of getAllItemExtraBlockLists(block.content)) {
      const found = findParentBlockId(extraList, targetId, block.id);
      if (found !== null) return found;
    }
  }
  return null;
}

export function findBlockItemOwner(
  blocks: BuilderBlock[],
  childBlockId: string | null
): { blockId: string; itemId: string; arrayKey: MultiItemContentKey } | null {
  if (!childBlockId) return null;
  for (const block of blocks) {
    const rec = block.content as Record<string, unknown> | undefined;
    if (rec) {
      for (const key of MULTI_ITEM_CONTENT_KEYS) {
        const arr = rec[key];
        if (!Array.isArray(arr)) continue;
        for (let idx = 0; idx < arr.length; idx++) {
          const item = arr[idx] as ItemWithExtraBlocks;
          if (!Array.isArray(item?.extraBlocks) || item.extraBlocks.length === 0) continue;
          if (findBlockById(item.extraBlocks, childBlockId)) {
            return {
              blockId: block.id,
              itemId: String(item.id || idx),
              arrayKey: key,
            };
          }
        }
      }
    }
    const nestedLists = [
      block.children,
      block.content?.topSlotBlocks,
      block.content?.cardFooterBlocks,
      block.content?.actionSheetBlocks,
    ];
    for (const list of nestedLists) {
      if (Array.isArray(list) && list.length > 0) {
        const found = findBlockItemOwner(list, childBlockId);
        if (found) return found;
      }
    }
  }
  return null;
}

export function updateBlockById(
  blocks: BuilderBlock[],
  id: string,
  updater: (block: BuilderBlock) => BuilderBlock
): BuilderBlock[] {
  return blocks.map((block) => {
    if (block.id === id) {
      return updater(block);
    }
    let next = block;
    if (block.children) {
      const updatedChildren = updateBlockById(block.children, id, updater);
      if (updatedChildren !== block.children) {
        next = { ...next, children: updatedChildren };
      }
    }
    if (block.content?.topSlotBlocks?.length) {
      const updatedTop = updateBlockById(block.content.topSlotBlocks, id, updater);
      if (updatedTop !== block.content.topSlotBlocks) {
        next = {
          ...next,
          content: {
            ...next.content,
            topSlotBlocks: updatedTop,
          },
        };
      }
    }
    if (block.content?.actionSheetBlocks?.length) {
      const updatedSheet = updateBlockById(block.content.actionSheetBlocks, id, updater);
      if (updatedSheet !== block.content.actionSheetBlocks) {
        next = {
          ...next,
          content: {
            ...next.content,
            actionSheetBlocks: updatedSheet,
          },
        };
      }
    }
    if (block.content?.cardFooterBlocks?.length) {
      const updatedFooter = updateBlockById(block.content.cardFooterBlocks, id, updater);
      if (updatedFooter !== block.content.cardFooterBlocks) {
        next = {
          ...next,
          content: {
            ...next.content,
            cardFooterBlocks: updatedFooter,
          },
        };
      }
    }
    if (next.content) {
      const updatedItemsContent = mapMultiItemExtraBlocks(next.content, (list) =>
        updateBlockById(list, id, updater)
      );
      if (updatedItemsContent !== next.content) {
        next = { ...next, content: updatedItemsContent };
      }
    }
    return next;
  });
}

export function deleteBlockById(blocks: BuilderBlock[], id: string): BuilderBlock[] {
  return blocks
    .filter((block) => block.id !== id)
    .map((block) => {
      let next = block;
      if (block.children) {
        const nextChildren = deleteBlockById(block.children, id);
        const nextOrder =
          block.type === 'fnb_catalog' && Array.isArray(block.content?.fnbItemOrder)
            ? block.content.fnbItemOrder.filter((k) => k !== `block:${id}`)
            : block.content?.fnbItemOrder;
        next = {
          ...next,
          children: nextChildren,
          content:
            nextOrder !== block.content?.fnbItemOrder
              ? { ...next.content, fnbItemOrder: nextOrder }
              : next.content,
        };
      }
      if (block.content?.topSlotBlocks?.length) {
        next = {
          ...next,
          content: {
            ...next.content,
            topSlotBlocks: deleteBlockById(block.content.topSlotBlocks, id),
          },
        };
      }
      if (block.content?.actionSheetBlocks?.length) {
        next = {
          ...next,
          content: {
            ...next.content,
            actionSheetBlocks: deleteBlockById(block.content.actionSheetBlocks, id),
          },
        };
      }
      if (block.content?.cardFooterBlocks?.length) {
        next = {
          ...next,
          content: {
            ...next.content,
            cardFooterBlocks: deleteBlockById(block.content.cardFooterBlocks, id),
          },
        };
      }
      if (next.content) {
        const nextItemsContent = mapMultiItemExtraBlocks(next.content, (list) =>
          deleteBlockById(list, id)
        );
        if (nextItemsContent !== next.content) {
          next = { ...next, content: nextItemsContent };
        }
      }
      return next;
    });
}

export function cloneBlockDeep(block: BuilderBlock): BuilderBlock {
  const fnbMenuIdMap = new Map<string, string>();
  const clonedFnbItems = block.content.fnbItems?.map((it, idx) => {
    const nextId = createId('fnb');
    fnbMenuIdMap.set(String(it.id || idx), nextId);
    return {
      ...it,
      id: nextId,
      extraBlocks: it.extraBlocks ? it.extraBlocks.map(cloneBlockDeep) : undefined,
    };
  });
  const childIdMap = new Map<string, string>();
  const clonedChildren = block.children
    ? block.children.map((ch) => {
        const cloned = cloneBlockDeep(ch);
        childIdMap.set(ch.id, cloned.id);
        return cloned;
      })
    : undefined;
  const clonedFnbItemOrder = Array.isArray(block.content.fnbItemOrder)
    ? block.content.fnbItemOrder.map((key) => {
        if (key.startsWith('menu:')) {
          const oldId = key.slice(5);
          const mapped = fnbMenuIdMap.get(oldId);
          return mapped ? `menu:${mapped}` : key;
        }
        if (key.startsWith('block:')) {
          const oldId = key.slice(6);
          const mapped = childIdMap.get(oldId);
          return mapped ? `block:${mapped}` : key;
        }
        return key;
      })
    : undefined;

  return {
    ...block,
    id: createId(block.type.slice(0, 3)),
    style: {
      ...block.style,
      themeOverrideTokens: block.style.themeOverrideTokens
        ? { ...block.style.themeOverrideTokens }
        : undefined,
      responsive: block.style.responsive
        ? {
            ...(block.style.responsive.tablet
              ? { tablet: { ...block.style.responsive.tablet } }
              : {}),
            ...(block.style.responsive.mobile
              ? { mobile: { ...block.style.responsive.mobile } }
              : {}),
          }
        : undefined,
    },
    content: {
      ...block.content,
      floatingStudioItems: block.content.floatingStudioItems?.map((it) => ({
        ...it,
        id: createId('fps'),
        extraBlocks: it.extraBlocks ? it.extraBlocks.map(cloneBlockDeep) : undefined,
      })),
      fnbSliderItems: block.content.fnbSliderItems?.map((it) => ({
        ...it,
        id: createId('hero'),
        extraBlocks: it.extraBlocks ? it.extraBlocks.map(cloneBlockDeep) : undefined,
      })),
      culinarySpinItems: block.content.culinarySpinItems?.map((it) => ({
        ...it,
        id: createId('spin'),
        extraBlocks: it.extraBlocks ? it.extraBlocks.map(cloneBlockDeep) : undefined,
      })),
      boxShowcaseItems: block.content.boxShowcaseItems?.map((it) => ({
        ...it,
        id: createId('ibs'),
        extraBlocks: it.extraBlocks ? it.extraBlocks.map(cloneBlockDeep) : undefined,
      })),
      boxRevealItems: block.content.boxRevealItems?.map((it) => ({
        ...it,
        id: createId('pbr'),
        extraBlocks: it.extraBlocks ? it.extraBlocks.map(cloneBlockDeep) : undefined,
      })),
      mixRasaFlavors: block.content.mixRasaFlavors?.map((it) => ({
        ...it,
        id: createId('mr'),
        extraBlocks: it.extraBlocks ? it.extraBlocks.map(cloneBlockDeep) : undefined,
      })),
      slideMixFlavors: block.content.slideMixFlavors?.map((it) => ({
        ...it,
        id: createId('smr'),
        extraBlocks: it.extraBlocks ? it.extraBlocks.map(cloneBlockDeep) : undefined,
      })),
      catalogItems: block.content.catalogItems?.map((it) => ({
        ...it,
        id: createId('item'),
        gallery: it.gallery ? [...it.gallery] : undefined,
        extraBlocks: it.extraBlocks ? it.extraBlocks.map(cloneBlockDeep) : undefined,
      })),
      socialItems: block.content.socialItems?.map((it) => ({
        ...it,
        id: createId(`soc_${it.platform}`),
      })),
      carouselItems: block.content.carouselItems?.map((it) => ({
        ...it,
        id: createId('slide'),
        extraBlocks: it.extraBlocks ? it.extraBlocks.map(cloneBlockDeep) : undefined,
      })),
      socialFeedPosts: block.content.socialFeedPosts?.map((it) => ({
        ...it,
        id: createId('sfp'),
      })),
      socialFollowerAccounts: block.content.socialFollowerAccounts?.map((it) => ({
        ...it,
        id: createId('sfa'),
      })),
      catalogShippingOptions: block.content.catalogShippingOptions?.map((it) => ({
        ...it,
        checklistItems: it.checklistItems ? [...it.checklistItems] : undefined,
      })),
      catalogCustomerFields: block.content.catalogCustomerFields?.map((it) => ({
        ...it,
        id: createId('cf'),
        options: it.options ? [...it.options] : undefined,
        requiredOptionIndexes: it.requiredOptionIndexes
          ? [...it.requiredOptionIndexes]
          : undefined,
      })),
      trainingPrograms: block.content.trainingPrograms?.map((it) => ({
        ...it,
        id: createId('trp'),
        extraBlocks: it.extraBlocks ? it.extraBlocks.map(cloneBlockDeep) : undefined,
      })),
      trainingCustomBoxes: block.content.trainingCustomBoxes?.map((it) => ({
        ...it,
        id: createId('trb'),
      })),
      trainingMedia: block.content.trainingMedia?.map((it) => ({
        ...it,
        id: createId('trm'),
      })),
      trainingChecklistItems: block.content.trainingChecklistItems
        ? [...block.content.trainingChecklistItems]
        : undefined,
      trainingFormFields: block.content.trainingFormFields?.map((it) => ({
        ...it,
        id: createId('tf'),
        options: it.options ? [...it.options] : undefined,
        requiredOptionIndexes: it.requiredOptionIndexes
          ? [...it.requiredOptionIndexes]
          : undefined,
      })),
      fnbItems: clonedFnbItems,
      fnbItemOrder: clonedFnbItemOrder,
      categoryButtons: block.content.categoryButtons?.map((it) => ({
        ...it,
        id: createId('catbtn'),
        targetIds: it.targetIds ? [...it.targetIds] : undefined,
      })),
      formFields: block.content.formFields?.map((it) => ({
        ...it,
        id: createId('fld'),
        options: it.options ? [...it.options] : undefined,
        requiredOptionIndexes: it.requiredOptionIndexes
          ? [...it.requiredOptionIndexes]
          : undefined,
      })),
      formChecklistItems: block.content.formChecklistItems
        ? [...block.content.formChecklistItems]
        : undefined,
      cardGalleryImages: block.content.cardGalleryImages
        ? [...block.content.cardGalleryImages]
        : undefined,
      cardFeeItems: block.content.cardFeeItems?.map((it) => ({
        ...it,
        id: createId('fee'),
      })),
      topSlotBlocks: block.content.topSlotBlocks
        ? block.content.topSlotBlocks.map(cloneBlockDeep)
        : undefined,
      actionSheetBlocks: block.content.actionSheetBlocks
        ? block.content.actionSheetBlocks.map(cloneBlockDeep)
        : undefined,
      cardFooterBlocks: block.content.cardFooterBlocks
        ? block.content.cardFooterBlocks.map(cloneBlockDeep)
        : undefined,
    },
    children: clonedChildren,
  };
}

export function duplicateBlockById(blocks: BuilderBlock[], id: string): {
  nextBlocks: BuilderBlock[];
  clonedId: string | null;
} {
  let clonedId: string | null = null;
  const nextBlocks: BuilderBlock[] = [];

  for (const block of blocks) {
    if (block.id === id) {
      const clone = cloneBlockDeep(block);
      clone.label = `${block.label} (Salinan)`;
      clonedId = clone.id;
      nextBlocks.push(block, clone);
    } else {
      let next = block;
      if (block.children) {
        const res = duplicateBlockById(block.children, id);
        if (res.clonedId) clonedId = res.clonedId;
        next = { ...next, children: res.nextBlocks };
      }
      if (block.content?.topSlotBlocks?.length) {
        const resTop = duplicateBlockById(block.content.topSlotBlocks, id);
        if (resTop.clonedId) clonedId = resTop.clonedId;
        next = {
          ...next,
          content: {
            ...next.content,
            topSlotBlocks: resTop.nextBlocks,
          },
        };
      }
      if (block.content?.actionSheetBlocks?.length) {
        const resSheet = duplicateBlockById(block.content.actionSheetBlocks, id);
        if (resSheet.clonedId) clonedId = resSheet.clonedId;
        next = {
          ...next,
          content: {
            ...next.content,
            actionSheetBlocks: resSheet.nextBlocks,
          },
        };
      }
      if (block.content?.cardFooterBlocks?.length) {
        const resFooter = duplicateBlockById(block.content.cardFooterBlocks, id);
        if (resFooter.clonedId) clonedId = resFooter.clonedId;
        next = {
          ...next,
          content: {
            ...next.content,
            cardFooterBlocks: resFooter.nextBlocks,
          },
        };
      }
      if (next.content) {
        const nextItemsContent = mapMultiItemExtraBlocks(next.content, (list) => {
          const resItem = duplicateBlockById(list, id);
          if (resItem.clonedId) clonedId = resItem.clonedId;
          return resItem.nextBlocks;
        });
        if (nextItemsContent !== next.content) {
          next = { ...next, content: nextItemsContent };
        }
      }
      nextBlocks.push(next);
    }
  }

  return { nextBlocks, clonedId };
}

export function moveBlockInTree(
  blocks: BuilderBlock[],
  id: string,
  direction: 'up' | 'down'
): BuilderBlock[] {
  const index = blocks.findIndex((b) => b.id === id);
  if (index !== -1) {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= blocks.length) return blocks;
    const copy = [...blocks];
    const [moved] = copy.splice(index, 1);
    copy.splice(targetIndex, 0, moved);
    return copy;
  }

  return blocks.map((block) => {
    let next = block;
    if (block.children) {
      next = { ...next, children: moveBlockInTree(block.children, id, direction) };
    }
    if (block.content?.topSlotBlocks?.length) {
      next = {
        ...next,
        content: {
          ...next.content,
          topSlotBlocks: moveBlockInTree(block.content.topSlotBlocks, id, direction),
        },
      };
    }
    if (block.content?.actionSheetBlocks?.length) {
      next = {
        ...next,
        content: {
          ...next.content,
          actionSheetBlocks: moveBlockInTree(block.content.actionSheetBlocks, id, direction),
        },
      };
    }
    if (block.content?.cardFooterBlocks?.length) {
      next = {
        ...next,
        content: {
          ...next.content,
          cardFooterBlocks: moveBlockInTree(block.content.cardFooterBlocks, id, direction),
        },
      };
    }
    if (next.content) {
      const nextItemsContent = mapMultiItemExtraBlocks(next.content, (list) =>
        moveBlockInTree(list, id, direction)
      );
      if (nextItemsContent !== next.content) {
        next = { ...next, content: nextItemsContent };
      }
    }
    return next;
  });
}

export function insertChildIntoContainer(
  blocks: BuilderBlock[],
  containerId: string,
  newChild: BuilderBlock,
  prepend = false
): BuilderBlock[] {
  return blocks.map((block) => {
    if (block.id === containerId && isContainerBlockType(block.type)) {
      const nextOrder =
        block.type === 'fnb_catalog' && Array.isArray(block.content?.fnbItemOrder)
          ? block.content.fnbItemOrder.includes(`block:${newChild.id}`)
            ? block.content.fnbItemOrder
            : prepend
            ? [`block:${newChild.id}`, ...block.content.fnbItemOrder]
            : [...block.content.fnbItemOrder, `block:${newChild.id}`]
          : block.content?.fnbItemOrder;
      return {
        ...block,
        children: prepend
          ? [newChild, ...(block.children ?? [])]
          : [...(block.children ?? []), newChild],
        content:
          nextOrder !== block.content?.fnbItemOrder
            ? { ...block.content, fnbItemOrder: nextOrder }
            : block.content,
      };
    }
    let next = block;
    if (block.children) {
      next = {
        ...next,
        children: insertChildIntoContainer(block.children, containerId, newChild, prepend),
      };
    }
    if (block.content?.topSlotBlocks?.length) {
      next = {
        ...next,
        content: {
          ...next.content,
          topSlotBlocks: insertChildIntoContainer(
            block.content.topSlotBlocks,
            containerId,
            newChild,
            prepend
          ),
        },
      };
    }
    if (block.content?.actionSheetBlocks?.length) {
      next = {
        ...next,
        content: {
          ...next.content,
          actionSheetBlocks: insertChildIntoContainer(
            block.content.actionSheetBlocks,
            containerId,
            newChild,
            prepend
          ),
        },
      };
    }
    if (block.content?.cardFooterBlocks?.length) {
      next = {
        ...next,
        content: {
          ...next.content,
          cardFooterBlocks: insertChildIntoContainer(
            block.content.cardFooterBlocks,
            containerId,
            newChild,
            prepend
          ),
        },
      };
    }
    if (next.content) {
      const nextItemsContent = mapMultiItemExtraBlocks(next.content, (list) =>
        insertChildIntoContainer(list, containerId, newChild, prepend)
      );
      if (nextItemsContent !== next.content) {
        next = { ...next, content: nextItemsContent };
      }
    }
    return next;
  });
}

export function insertBlockIntoActionSheet(
  blocks: BuilderBlock[],
  ownerId: string,
  newChild: BuilderBlock
): BuilderBlock[] {
  return updateBlockById(blocks, ownerId, (block) => ({
    ...block,
    content: {
      ...block.content,
      actionSheetBlocks: [...(block.content.actionSheetBlocks ?? []), newChild],
    },
  }));
}

export function insertBlockIntoCardFooter(
  blocks: BuilderBlock[],
  cardId: string,
  newChild: BuilderBlock
): BuilderBlock[] {
  return updateBlockById(blocks, cardId, (block) => ({
    ...block,
    content: {
      ...block.content,
      cardFooterBlocks: [...(block.content.cardFooterBlocks ?? []), newChild],
    },
  }));
}

/** Zona A: Masukkan satu atau beberapa blok ke atas visual / panggung sebuah blok */
export function insertBlocksIntoTopSlot(
  blocks: BuilderBlock[],
  targetBlockId: string,
  toInsert: BuilderBlock[]
): BuilderBlock[] {
  return updateBlockById(blocks, targetBlockId, (block) => ({
    ...block,
    content: {
      ...block.content,
      topSlotBlocks: [...(block.content.topSlotBlocks ?? []), ...toInsert],
    },
  }));
}

/** Zona B: Masukkan satu atau beberapa blok ke bawah foto item tertentu (atau cardFooterBlocks jika non-multi-item) */
export function insertBlocksIntoItemSlot(
  blocks: BuilderBlock[],
  targetBlockId: string,
  itemId: string | null | undefined,
  toInsert: BuilderBlock[]
): BuilderBlock[] {
  return updateBlockById(blocks, targetBlockId, (block) => {
    const arrayKey = getPrimaryItemArrayKey(block.type);
    if (arrayKey) {
      const rec = block.content as Record<string, unknown>;
      const list = Array.isArray(rec[arrayKey]) ? (rec[arrayKey] as ItemWithExtraBlocks[]) : [];
      if (list.length > 0) {
        const resolvedId = itemId ? String(itemId) : String(list[0].id || 0);
        let matched = false;
        const nextList = list.map((it, idx) => {
          if (String(it.id || idx) === resolvedId) {
            matched = true;
            return {
              ...it,
              extraBlocks: [...(Array.isArray(it.extraBlocks) ? it.extraBlocks : []), ...toInsert],
            };
          }
          return it;
        });
        if (!matched && nextList.length > 0) {
          nextList[0] = {
            ...nextList[0],
            extraBlocks: [
              ...(Array.isArray(nextList[0].extraBlocks) ? nextList[0].extraBlocks : []),
              ...toInsert,
            ],
          };
        }
        return {
          ...block,
          content: {
            ...block.content,
            [arrayKey]: nextList,
          },
        };
      }
    }
    return {
      ...block,
      content: {
        ...block.content,
        cardFooterBlocks: [...(block.content.cardFooterBlocks ?? []), ...toInsert],
      },
    };
  });
}

/** Salin seluruh extraBlocks dari 1 item ke semua item saudara di dalam blok multi-item yang sama */
export function copyItemExtraBlocksToAllItems(
  blocks: BuilderBlock[],
  blockId: string,
  sourceItemId: string
): BuilderBlock[] {
  return updateBlockById(blocks, blockId, (block) => {
    const arrayKey = getPrimaryItemArrayKey(block.type);
    if (!arrayKey) return block;
    const rec = block.content as Record<string, unknown>;
    const list = Array.isArray(rec[arrayKey]) ? (rec[arrayKey] as ItemWithExtraBlocks[]) : [];
    if (list.length <= 1) return block;
    const source = list.find((it, idx) => String(it.id || idx) === String(sourceItemId));
    const sourceExtras = Array.isArray(source?.extraBlocks) ? source.extraBlocks : [];
    if (sourceExtras.length === 0) return block;

    const nextList = list.map((it, idx) => {
      if (String(it.id || idx) === String(sourceItemId)) return it;
      return {
        ...it,
        extraBlocks: sourceExtras.map((blk) => cloneBlockDeep(blk)),
      };
    });
    return {
      ...block,
      content: {
        ...block.content,
        [arrayKey]: nextList,
      },
    };
  });
}

export function containsBlockId(node: BuilderBlock, id: string): boolean {
  if (node.id === id) return true;
  if (node.children?.some((child) => containsBlockId(child, id))) return true;
  if (node.content?.topSlotBlocks?.some((child) => containsBlockId(child, id))) return true;
  if (node.content?.actionSheetBlocks?.some((child) => containsBlockId(child, id))) return true;
  if (node.content?.cardFooterBlocks?.some((child) => containsBlockId(child, id))) return true;
  for (const extraList of getAllItemExtraBlockLists(node.content)) {
    if (extraList.some((child) => containsBlockId(child, id))) return true;
  }
  return false;
}

function extractBlockById(
  blocks: BuilderBlock[],
  id: string
): { extracted: BuilderBlock | null; remaining: BuilderBlock[] } {
  let extracted: BuilderBlock | null = null;
  const remaining: BuilderBlock[] = [];

  for (const block of blocks) {
    if (block.id === id) {
      extracted = block;
      continue;
    }
    let next = block;
    if (block.children) {
      const childRes = extractBlockById(block.children, id);
      if (childRes.extracted) {
        extracted = childRes.extracted;
        const nextOrder =
          block.type === 'fnb_catalog' && Array.isArray(block.content?.fnbItemOrder)
            ? block.content.fnbItemOrder.filter((k) => k !== `block:${id}`)
            : block.content?.fnbItemOrder;
        next = {
          ...next,
          children: childRes.remaining,
          content:
            nextOrder !== block.content?.fnbItemOrder
              ? { ...next.content, fnbItemOrder: nextOrder }
              : next.content,
        };
      }
    }
    if (!extracted && block.content?.topSlotBlocks?.length) {
      const topRes = extractBlockById(block.content.topSlotBlocks, id);
      if (topRes.extracted) {
        extracted = topRes.extracted;
        next = {
          ...next,
          content: {
            ...next.content,
            topSlotBlocks: topRes.remaining,
          },
        };
      }
    }
    if (!extracted && block.content?.actionSheetBlocks?.length) {
      const sheetRes = extractBlockById(block.content.actionSheetBlocks, id);
      if (sheetRes.extracted) {
        extracted = sheetRes.extracted;
        next = {
          ...next,
          content: {
            ...next.content,
            actionSheetBlocks: sheetRes.remaining,
          },
        };
      }
    }
    if (!extracted && block.content?.cardFooterBlocks?.length) {
      const footerRes = extractBlockById(block.content.cardFooterBlocks, id);
      if (footerRes.extracted) {
        extracted = footerRes.extracted;
        next = {
          ...next,
          content: {
            ...next.content,
            cardFooterBlocks: footerRes.remaining,
          },
        };
      }
    }
    if (!extracted && next.content) {
      const nextItemsContent = mapMultiItemExtraBlocks(next.content, (list) => {
        if (extracted) return list;
        const itemRes = extractBlockById(list, id);
        if (itemRes.extracted) {
          extracted = itemRes.extracted;
          return itemRes.remaining;
        }
        return list;
      });
      if (nextItemsContent !== next.content) {
        next = { ...next, content: nextItemsContent };
      }
    }
    remaining.push(next);
  }

  return { extracted, remaining };
}

export function insertBlocksAtTarget(
  blocks: BuilderBlock[],
  toInsert: BuilderBlock[],
  targetId: string,
  position: 'before' | 'after' | 'inside'
): BuilderBlock[] {
  if (position === 'inside') {
    return blocks.map((block) => {
      if (block.id === targetId) {
        if (isContainerBlockType(block.type)) {
          const nextOrder =
            block.type === 'fnb_catalog' && Array.isArray(block.content?.fnbItemOrder)
              ? [
                  ...block.content.fnbItemOrder,
                  ...toInsert
                    .map((ch) => `block:${ch.id}`)
                    .filter((k) => !block.content.fnbItemOrder!.includes(k)),
                ]
              : block.content?.fnbItemOrder;
          return {
            ...block,
            children: [...(block.children ?? []), ...toInsert],
            content:
              nextOrder !== block.content?.fnbItemOrder
                ? { ...block.content, fnbItemOrder: nextOrder }
                : block.content,
          };
        }
        // Universal drop ke dalam blok non-wadah (disimpan di cardFooterBlocks)
        return {
          ...block,
          content: {
            ...block.content,
            cardFooterBlocks: [...(block.content.cardFooterBlocks ?? []), ...toInsert],
          },
        };
      }
      let next = block;
      if (block.children) {
        next = {
          ...next,
          children: insertBlocksAtTarget(block.children, toInsert, targetId, position),
        };
      }
      if (block.content?.topSlotBlocks?.length) {
        next = {
          ...next,
          content: {
            ...next.content,
            topSlotBlocks: insertBlocksAtTarget(
              block.content.topSlotBlocks,
              toInsert,
              targetId,
              position
            ),
          },
        };
      }
      if (block.content?.actionSheetBlocks?.length) {
        next = {
          ...next,
          content: {
            ...next.content,
            actionSheetBlocks: insertBlocksAtTarget(
              block.content.actionSheetBlocks,
              toInsert,
              targetId,
              position
            ),
          },
        };
      }
      if (block.content?.cardFooterBlocks?.length) {
        next = {
          ...next,
          content: {
            ...next.content,
            cardFooterBlocks: insertBlocksAtTarget(
              block.content.cardFooterBlocks,
              toInsert,
              targetId,
              position
            ),
          },
        };
      }
      if (next.content) {
        const nextItemsContent = mapMultiItemExtraBlocks(next.content, (list) =>
          insertBlocksAtTarget(list, toInsert, targetId, position)
        );
        if (nextItemsContent !== next.content) {
          next = { ...next, content: nextItemsContent };
        }
      }
      return next;
    });
  }

  const next: BuilderBlock[] = [];
  for (const block of blocks) {
    if (block.id === targetId) {
      if (position === 'before') {
        next.push(...toInsert, block);
      } else {
        next.push(block, ...toInsert);
      }
    } else {
      let updated = block;
      if (block.children) {
        updated = {
          ...updated,
          children: insertBlocksAtTarget(block.children, toInsert, targetId, position),
        };
      }
      if (block.content?.topSlotBlocks?.length) {
        updated = {
          ...updated,
          content: {
            ...updated.content,
            topSlotBlocks: insertBlocksAtTarget(
              block.content.topSlotBlocks,
              toInsert,
              targetId,
              position
            ),
          },
        };
      }
      if (block.content?.actionSheetBlocks?.length) {
        updated = {
          ...updated,
          content: {
            ...updated.content,
            actionSheetBlocks: insertBlocksAtTarget(
              block.content.actionSheetBlocks,
              toInsert,
              targetId,
              position
            ),
          },
        };
      }
      if (block.content?.cardFooterBlocks?.length) {
        updated = {
          ...updated,
          content: {
            ...updated.content,
            cardFooterBlocks: insertBlocksAtTarget(
              block.content.cardFooterBlocks,
              toInsert,
              targetId,
              position
            ),
          },
        };
      }
      if (updated.content) {
        const nextItemsContent = mapMultiItemExtraBlocks(updated.content, (list) =>
          insertBlocksAtTarget(list, toInsert, targetId, position)
        );
        if (nextItemsContent !== updated.content) {
          updated = { ...updated, content: nextItemsContent };
        }
      }
      next.push(updated);
    }
  }
  return next;
}

export function reorderBlockInTree(
  blocks: BuilderBlock[],
  draggedId: string,
  targetId: string,
  position: 'before' | 'after' | 'inside'
): BuilderBlock[] {
  if (draggedId === targetId) return blocks;
  const draggedNode = findBlockById(blocks, draggedId);
  if (!draggedNode || containsBlockId(draggedNode, targetId)) {
    return blocks;
  }

  const { extracted, remaining } = extractBlockById(blocks, draggedId);
  if (!extracted) return blocks;

  return insertBlocksAtTarget(remaining, [extracted], targetId, position);
}

/** Pindahkan blok yang sudah ada di tree ke Zona A (top) atau Zona B (item) dari blok target */
export function moveBlockToBlockZone(
  blocks: BuilderBlock[],
  draggedId: string,
  targetBlockId: string,
  zone: 'top' | 'item',
  itemId?: string | null
): BuilderBlock[] {
  if (draggedId === targetBlockId) return blocks;
  const draggedNode = findBlockById(blocks, draggedId);
  if (!draggedNode || containsBlockId(draggedNode, targetBlockId)) {
    return blocks;
  }
  const { extracted, remaining } = extractBlockById(blocks, draggedId);
  if (!extracted) return blocks;
  // Reset melayang saat pindah zona agar default selalu Susun Rapi
  const normalized: BuilderBlock = extracted.content?.freePosition?.enabled
    ? {
        ...extracted,
        content: {
          ...extracted.content,
          freePosition: { ...extracted.content.freePosition, enabled: false },
        },
      }
    : extracted;

  if (zone === 'top') {
    return insertBlocksIntoTopSlot(remaining, targetBlockId, [normalized]);
  }
  return insertBlocksIntoItemSlot(remaining, targetBlockId, itemId, [normalized]);
}

export function moveBlockIntoCardFooter(
  blocks: BuilderBlock[],
  draggedId: string,
  cardId: string
): BuilderBlock[] {
  if (draggedId === cardId) return blocks;
  const draggedNode = findBlockById(blocks, draggedId);
  if (!draggedNode || containsBlockId(draggedNode, cardId)) {
    return blocks;
  }

  const { extracted, remaining } = extractBlockById(blocks, draggedId);
  if (!extracted) return blocks;

  return insertBlockIntoCardFooter(remaining, cardId, extracted);
}

export function moveBlockToRootEnd(
  blocks: BuilderBlock[],
  draggedId: string
): BuilderBlock[] {
  const { extracted, remaining } = extractBlockById(blocks, draggedId);
  if (!extracted) return blocks;
  const cleaned: BuilderBlock = extracted.content?.freePosition
    ? {
        ...extracted,
        content: {
          ...extracted.content,
          freePosition: { ...extracted.content.freePosition, enabled: false },
        },
      }
    : extracted;
  return [...remaining, cleaned];
}

export function hasBlockNestedChildren(block: BuilderBlock): boolean {
  return (
    (Array.isArray(block.children) && block.children.length > 0) ||
    (Array.isArray(block.content?.topSlotBlocks) &&
      block.content.topSlotBlocks.length > 0) ||
    (Array.isArray(block.content?.cardFooterBlocks) &&
      block.content.cardFooterBlocks.length > 0) ||
    (Array.isArray(block.content?.actionSheetBlocks) &&
      block.content.actionSheetBlocks.length > 0) ||
    getAllItemExtraBlockLists(block.content).length > 0
  );
}

export function countDirectNestedChildren(block: BuilderBlock): number {
  const itemExtrasCount = getAllItemExtraBlockLists(block.content).reduce(
    (sum, list) => sum + list.length,
    0
  );
  return (
    (Array.isArray(block.children) ? block.children.length : 0) +
    (Array.isArray(block.content?.topSlotBlocks) ? block.content.topSlotBlocks.length : 0) +
    (Array.isArray(block.content?.cardFooterBlocks) ? block.content.cardFooterBlocks.length : 0) +
    (Array.isArray(block.content?.actionSheetBlocks) ? block.content.actionSheetBlocks.length : 0) +
    itemExtrasCount
  );
}

export function findLayerAncestorGroupIds(
  blocks: BuilderBlock[],
  targetId: string | null
): string[] | null {
  if (!targetId) return null;
  for (const node of blocks) {
    if (node.id === targetId) {
      return hasBlockNestedChildren(node) ? [node.id] : [];
    }
    const childGroups = [
      node.children,
      node.content?.topSlotBlocks,
      node.content?.cardFooterBlocks,
      node.content?.actionSheetBlocks,
      ...getAllItemExtraBlockLists(node.content),
    ];
    for (const list of childGroups) {
      if (Array.isArray(list) && list.length > 0) {
        const sub = findLayerAncestorGroupIds(list, targetId);
        if (sub !== null) {
          return [node.id, ...sub];
        }
      }
    }
  }
  return null;
}

export function resolveExpandedLayerGroupsForSelection(
  blocks: BuilderBlock[],
  selectedId: string | null,
  navSheetEntries: { navId: string; children: BuilderBlock[] }[] = []
): Record<string, boolean> {
  if (!selectedId) return {};
  const mainPath = findLayerAncestorGroupIds(blocks, selectedId);
  if (mainPath !== null) {
    const next: Record<string, boolean> = {};
    for (const id of mainPath) {
      next[id] = true;
    }
    return next;
  }
  for (const entry of navSheetEntries) {
    const navPath = findLayerAncestorGroupIds(entry.children, selectedId);
    if (navPath !== null) {
      const next: Record<string, boolean> = {
        [`nav:${entry.navId}`]: true,
      };
      for (const id of navPath) {
        next[id] = true;
      }
      return next;
    }
  }
  return {};
}
