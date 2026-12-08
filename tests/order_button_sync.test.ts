import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type {
  BuilderBlock,
  BuilderProject,
  GlobalCartCheckoutConfig,
  OrderCanvasButton,
} from '../src/types/builder.ts';
import { createBlock, THEMES } from '../src/data/presets.ts';
import {
  isBlockAnyOrderButtonEnabled,
  resolveOrderableItemButtonVisible,
  resolveStandaloneToolButtonStyle,
  resolveUnifiedCardButtons,
  syncBlockPrimaryVisibilityPatch,
} from '../src/utils/cardActionResolver.ts';
import {
  extractOrderableCanvasItems,
  resolveItemButtonStyle,
} from '../src/utils/cartCheckoutCenter.ts';
import { generateProjectHtml } from '../src/utils/htmlExporter.ts';
import { sanitizeBuilderProject } from '../src/utils/htmlSanitizer.ts';

function makeOrderButtons(): OrderCanvasButton[] {
  return [
    {
      id: 'btn_siap_order',
      orderTypeKey: 'siap_order',
      label: 'Siap-Order',
      enabled: true,
      isPrimary: true,
      destination: 'loop_pesanan',
      waContactTarget: '6281111111111',
    },
    {
      id: 'btn_direct_wa',
      orderTypeKey: 'pre_order',
      label: 'Order WA Cepat',
      enabled: true,
      destination: 'direct_wa',
      waContactTarget: '628999888777',
      waMessageTemplate: 'Halo, saya mau pesan {produk} ({harga}) via {tipe}',
    },
  ];
}

function makeProject(
  blocks: BuilderBlock[],
  cartCheckout?: GlobalCartCheckoutConfig
): BuilderProject {
  return {
    title: 'Audit Order Button Sync',
    theme: THEMES[0],
    blocks,
    advanceOptions: {
      blockLayout: 'default',
      showUnitSold: true,
    },
    cartCheckout,
  };
}

describe('Order Button Audit & Pre-Update Compatibility Sync', () => {
  it('overrides legacy hidden flags on pre-update FloatingProductStudio & InteractiveBoxShowcase when enabled via Pusat Atur Pesanan', () => {
    const fps = createBlock('floating_product_studio');
    fps.id = 'fps_legacy_1';
    fps.content.studioShowCartButton = false;
    fps.content.hiddenSubLayers = ['studio_cta', 'fps_cart'];
    fps.content.floatingStudioItems = [
      {
        id: 'item_kambing_50',
        title: 'Kambing Guling 50 Porsi',
        price: 'Rp 3.000.000',
        image: 'https://example.com/kambing.png',
        gradientFrom: '#E11D48',
        gradientTo: '#BE123C',
      },
    ];

    const ibs = createBlock('interactive_box_showcase');
    ibs.id = 'ibs_legacy_1';
    ibs.content.boxShowcaseShowCartButton = false;
    ibs.content.hiddenSubLayers = ['ibs_cart'];
    ibs.content.boxShowcaseItems = [
      {
        id: 'paket_a',
        title: 'Paket A',
        price: 'Rp 2.350.000',
        image: 'https://example.com/aqiqah.png',
      },
    ];

    // Before enabling in Pusat Atur Pesanan, legacy hidden flags keep buttons hidden
    const baseCheckout: GlobalCartCheckoutConfig = {
      enabled: true,
      storeName: 'Dapur Aqiqah',
      orderButtons: makeOrderButtons(),
    };
    const beforeFps = resolveUnifiedCardButtons({
      blockType: 'floating_product_studio',
      blockId: fps.id,
      itemId: 'item_kambing_50',
      content: fps.content,
      cartCheckout: baseCheckout,
      themeAccent: '#059669',
    });
    assert.equal(beforeFps.primary.enabled, false);

    const beforeIbs = resolveUnifiedCardButtons({
      blockType: 'interactive_box_showcase',
      blockId: ibs.id,
      itemId: 'paket_a',
      content: ibs.content,
      cartCheckout: baseCheckout,
      themeAccent: '#059669',
    });
    assert.equal(beforeIbs.primary.enabled, false);

    // Turning ON via Pusat Atur Pesanan (itemButtonStyleMap) immediately overrides legacy hidden flags
    const syncedCheckout: GlobalCartCheckoutConfig = {
      ...baseCheckout,
      itemButtonStyleMap: {
        'fps_legacy_1::item_kambing_50': {
          enabled: true,
          label: 'Pesan Kambing',
          bgColor: '#EA580C',
          textColor: '#FFFFFF',
          icon: 'shopping-cart',
          iconColor: '#FEF08A',
          iconOnly: false,
          buttonPosition: 'bottom-center',
          paddingX: 20,
          paddingY: 12,
        },
        'ibs_legacy_1::paket_a': {
          enabled: true,
          bgColor: '#059669',
          icon: 'message-circle',
          iconColor: '#FFFFFF',
          iconOnly: true,
          buttonPosition: 'bottom-right',
        },
      },
    };

    const afterFps = resolveUnifiedCardButtons({
      blockType: 'floating_product_studio',
      blockId: fps.id,
      itemId: 'item_kambing_50',
      content: fps.content,
      cartCheckout: syncedCheckout,
      themeAccent: '#059669',
    });
    assert.equal(afterFps.primary.enabled, true);
    assert.equal(afterFps.hasVisibleButtons, true);
    assert.equal(afterFps.primary.label, 'Pesan Kambing');
    assert.equal(afterFps.primary.bgColor, '#EA580C');
    assert.equal(afterFps.primary.icon, 'shopping-cart');
    assert.equal(afterFps.primary.iconColor, '#FEF08A');
    assert.equal(afterFps.primary.iconOnly, false);
    assert.equal(afterFps.buttonPosition, 'bottom-center');
    assert.equal(afterFps.primary.paddingX, 20);
    assert.equal(afterFps.primary.paddingY, 12);

    const afterIbs = resolveUnifiedCardButtons({
      blockType: 'interactive_box_showcase',
      blockId: ibs.id,
      itemId: 'paket_a',
      content: ibs.content,
      cartCheckout: syncedCheckout,
      themeAccent: '#059669',
    });
    assert.equal(afterIbs.primary.enabled, true);
    assert.equal(afterIbs.primary.icon, 'message-circle');
    assert.equal(afterIbs.primary.iconOnly, true);
    assert.equal(afterIbs.buttonPosition, 'bottom-right');

    assert.equal(
      resolveOrderableItemButtonVisible(
        fps,
        'fps_legacy_1::item_kambing_50',
        syncedCheckout,
        THEMES[0]
      ),
      true
    );
    assert.equal(isBlockAnyOrderButtonEnabled(fps, syncedCheckout, THEMES[0]), true);
    assert.equal(isBlockAnyOrderButtonEnabled(ibs, syncedCheckout, THEMES[0]), true);
  });

  it('gives Pusat Atur Pesanan itemButtonStyleMap precedence over legacy cardActionButtons overrides and card_click mode', () => {
    const cat = createBlock('catalog');
    cat.id = 'cat_legacy_1';
    cat.content.catalogItems = [
      {
        id: 'prod_1',
        title: 'Nasi Tumpeng 20 Porsi',
        subtitle: 'Tumpeng Komplit',
        price: 'Rp 850.000',
        image: 'https://example.com/tumpeng.png',
        ctaLabel: 'Pesan',
        url: '#',
        unitSold: 12,
      },
    ];
    cat.content.cardActionButtons = {
      layout: 'card_click',
      primaryEnabled: false,
      primaryLabel: 'Old Label',
      buttonPosition: 'top-left',
      primaryStyleOverride: {
        bgColor: '#111111',
        icon: 'utensils',
        iconOnly: true,
      },
    };

    const checkout: GlobalCartCheckoutConfig = {
      enabled: true,
      orderButtons: makeOrderButtons(),
      defaultOrderButtonStyle: {
        iconOnly: true,
        bgColor: '#334155',
      },
      itemOrderButtonMap: {
        'cat_legacy_1::prod_1': 'btn_direct_wa',
      },
      itemButtonStyleMap: {
        'cat_legacy_1::prod_1': {
          enabled: true,
          label: 'Order WA Sekarang',
          bgColor: '#16A34A',
          icon: 'zap',
          iconOnly: false,
          buttonPosition: 'bottom-right',
        },
      },
    };

    const resolved = resolveUnifiedCardButtons({
      blockType: 'catalog',
      blockId: cat.id,
      itemId: 'prod_1',
      content: cat.content,
      cartCheckout: checkout,
      themeAccent: '#059669',
    });

    assert.equal(resolved.isCardClickMode, false);
    assert.equal(resolved.primary.enabled, true);
    assert.equal(resolved.primary.label, 'Order WA Sekarang');
    assert.equal(resolved.primary.bgColor, '#16A34A');
    assert.equal(resolved.primary.icon, 'zap');
    assert.equal(resolved.primary.iconOnly, false);
    assert.equal(resolved.buttonPosition, 'bottom-right');
    assert.equal(resolved.primary.destination, 'direct_wa');
    assert.equal(resolved.primary.waPhone, '628999888777');
  });

  it('syncBlockPrimaryVisibilityPatch cleans legacy hidden flags and hiddenSubLayers when turned ON/OFF', () => {
    const fps = createBlock('floating_product_studio');
    fps.content.studioShowCartButton = false;
    fps.content.hiddenSubLayers = ['studio_cta', 'fps_cart', 'studio_desc'];
    fps.content.cardActionButtons = { layout: 'card_click', primaryEnabled: false };

    const onPatch = syncBlockPrimaryVisibilityPatch(fps, true);
    assert.equal(onPatch.studioShowCartButton, true);
    assert.deepEqual(onPatch.hiddenSubLayers, ['studio_desc']);
    assert.equal(onPatch.cardActionButtons?.primaryEnabled, true);
    assert.equal(onPatch.cardActionButtons?.layout, 'full');

    const offPatch = syncBlockPrimaryVisibilityPatch(fps, false);
    assert.equal(offPatch.studioShowCartButton, false);
    assert.equal(offPatch.cardActionButtons?.primaryEnabled, false);

    const showcase = createBlock('showcase_card');
    showcase.content.cardEnableCart = false;
    const scOn = syncBlockPrimaryVisibilityPatch(showcase, true);
    assert.equal(scOn.cardEnableCart, true);
    const scOff = syncBlockPrimaryVisibilityPatch(showcase, false);
    assert.equal(scOff.cardEnableCart, false);
  });

  it('preserves enabled/iconOnly booleans, label, and buttonPosition through sanitizeBuilderProject', () => {
    const blk = createBlock('showcase_card');
    blk.id = 'sc_1';
    blk.content.cardVariant = 'store_card';
    blk.content.cardEnableCart = false;
    blk.content.cardTitle = 'Paket Nasi Box';
    blk.content.cardPrice = 'Rp 35.000';

    const proj = makeProject([blk], {
      enabled: true,
      orderButtons: makeOrderButtons(),
      defaultOrderButtonStyle: {
        enabled: true,
        iconOnly: true,
        bgColor: '#0F172A',
        icon: 'shopping-bag',
        buttonPosition: 'bottom-left',
      },
      itemButtonStyleMap: {
        sc_1: {
          enabled: false,
          iconOnly: false,
          label: 'Beli Paket',
          bgColor: '#DC2626',
          icon: 'package',
          buttonPosition: 'top-right',
          paddingX: 16,
          paddingY: 10,
        },
      },
    });

    const sanitized = sanitizeBuilderProject(proj);
    assert.equal(sanitized.cartCheckout?.defaultOrderButtonStyle?.enabled, true);
    assert.equal(sanitized.cartCheckout?.defaultOrderButtonStyle?.iconOnly, true);
    assert.equal(sanitized.cartCheckout?.defaultOrderButtonStyle?.buttonPosition, 'bottom-left');

    const itemStyle = sanitized.cartCheckout?.itemButtonStyleMap?.sc_1;
    assert.equal(itemStyle?.enabled, false);
    assert.equal(itemStyle?.iconOnly, false);
    assert.equal(itemStyle?.label, 'Beli Paket');
    assert.equal(itemStyle?.buttonPosition, 'top-right');
    assert.equal(itemStyle?.paddingX, 16);
    assert.equal(itemStyle?.paddingY, 10);

    // Ensure resolveItemButtonStyle preserves explicit iconOnly: false over default iconOnly: true
    const resolvedStyle = resolveItemButtonStyle(sanitized.cartCheckout, 'sc_1');
    assert.equal(resolvedStyle?.enabled, false);
    assert.equal(resolvedStyle?.iconOnly, false);

    // Ensure showcase_card remains discoverable in Pusat Atur Pesanan even when toggled OFF
    const extracted = extractOrderableCanvasItems(sanitized);
    assert.equal(
      extracted.some((item) => item.blockId === 'sc_1'),
      true
    );
  });

  it('resolves standalone tools and mix_rasa flavor keys accurately', () => {
    const cartTool = createBlock('cart_button');
    cartTool.id = 'tool_cart_1';

    const checkoutOff: GlobalCartCheckoutConfig = {
      enabled: true,
      orderButtons: makeOrderButtons(),
      itemButtonStyleMap: {
        tool_cart_1: {
          enabled: false,
          bgColor: '#9333EA',
          icon: 'shopping-cart',
          iconOnly: true,
        },
      },
    };
    const toolOff = resolveStandaloneToolButtonStyle({
      blockId: cartTool.id,
      cartCheckout: checkoutOff,
      theme: THEMES[0],
      fallbackLabel: 'Keranjang',
    });
    assert.equal(toolOff.enabled, false);

    const checkoutOn: GlobalCartCheckoutConfig = {
      enabled: true,
      orderButtons: makeOrderButtons(),
      itemOrderButtonMap: {
        tool_cart_1: 'btn_direct_wa',
      },
      itemButtonStyleMap: {
        tool_cart_1: {
          enabled: true,
          label: 'Pesan Sekarang',
          bgColor: '#9333EA',
          icon: 'zap',
          iconOnly: false,
          buttonPosition: 'bottom-right',
          paddingX: 22,
          paddingY: 11,
        },
      },
    };
    const toolOn = resolveStandaloneToolButtonStyle({
      blockId: cartTool.id,
      cartCheckout: checkoutOn,
      theme: THEMES[0],
      fallbackLabel: 'Keranjang',
    });
    assert.equal(toolOn.enabled, true);
    assert.equal(toolOn.label, 'Pesan Sekarang');
    assert.equal(toolOn.bgColor, '#9333EA');
    assert.equal(toolOn.icon, 'zap');
    assert.equal(toolOn.destination, 'direct_wa');
    assert.equal(toolOn.buttonPosition, 'bottom-right');
    assert.equal(toolOn.paddingX, 22);
    assert.equal(toolOn.paddingY, 11);

    // mix_rasa per-flavor key resolution
    const mix = createBlock('mix_rasa');
    mix.id = 'mix_1';
    mix.content.mixRasaFlavors = [
      { id: 'flv_coklat', name: 'Coklat', price: 'Rp 25.000', image: '' },
      { id: 'flv_keju', name: 'Keju', price: 'Rp 28.000', image: '' },
    ];
    const mixCheckout: GlobalCartCheckoutConfig = {
      enabled: true,
      orderButtons: makeOrderButtons(),
      itemButtonStyleMap: {
        'mix_1::flv_coklat': {
          enabled: true,
          label: 'Pilih Coklat',
          bgColor: '#78350F',
          icon: 'utensils',
        },
        'mix_1::flv_keju': {
          enabled: false,
        },
      },
    };
    const coklatRes = resolveUnifiedCardButtons({
      blockType: 'mix_rasa',
      blockId: mix.id,
      itemId: 'flv_coklat',
      content: mix.content,
      cartCheckout: mixCheckout,
      themeAccent: '#059669',
    });
    assert.equal(coklatRes.primary.enabled, true);
    assert.equal(coklatRes.primary.label, 'Pilih Coklat');
    assert.equal(coklatRes.primary.bgColor, '#78350F');

    const kejuRes = resolveUnifiedCardButtons({
      blockType: 'mix_rasa',
      blockId: mix.id,
      itemId: 'flv_keju',
      content: mix.content,
      cartCheckout: mixCheckout,
      themeAccent: '#059669',
    });
    assert.equal(kejuRes.primary.enabled, false);
  });

  it('syncs HTML exporter output with ON/OFF, colors, icons, and direct_wa links on legacy blocks', () => {
    const fps = createBlock('floating_product_studio');
    fps.id = 'fps_export_1';
    fps.content.studioShowCartButton = false;
    fps.content.hiddenSubLayers = ['fps_cart', 'studio_cta'];
    fps.content.floatingStudioItems = [
      {
        id: 'kambing_1',
        title: 'Kambing Guling BBQ',
        price: 'Rp 3.000.000',
        image: 'https://example.com/kambing.png',
        gradientFrom: '#E11D48',
        gradientTo: '#BE123C',
      },
    ];

    const projectEnabled = makeProject([fps], {
      enabled: true,
      storeName: 'Catering Juara',
      orderButtons: makeOrderButtons(),
      itemOrderButtonMap: {
        'fps_export_1::kambing_1': 'btn_direct_wa',
      },
      itemButtonStyleMap: {
        'fps_export_1::kambing_1': {
          enabled: true,
          label: 'Pesan Kambing WA',
          bgColor: '#15803D',
          icon: 'message-circle',
          iconOnly: false,
        },
      },
    });

    const htmlOn = generateProjectHtml(projectEnabled);
    assert.match(htmlOn, /Pesan Kambing WA/);
    assert.match(htmlOn, /#15803D/i);
    assert.match(htmlOn, /wa\.me\/628999888777/);
    assert.match(htmlOn, /data-fps-show-cart="1"/);

    // Now disable via Pusat Atur Pesanan
    const projectDisabled = makeProject([fps], {
      enabled: true,
      storeName: 'Catering Juara',
      orderButtons: makeOrderButtons(),
      itemButtonStyleMap: {
        'fps_export_1::kambing_1': {
          enabled: false,
          label: 'Pesan Kambing WA',
        },
      },
    });
    const htmlOff = generateProjectHtml(projectDisabled);
    assert.match(htmlOff, /data-fps-show-cart="0"/);
  });
});
