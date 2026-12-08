import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import vm from 'node:vm';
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

describe('Multi-Action Buttons (2, 3, 4 Tombol pada Blok & Alat)', () => {
  function makeThreeOrderButtons(): OrderCanvasButton[] {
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
        id: 'btn_pre_order_cart',
        orderTypeKey: 'pre_order',
        label: 'Pre-Order',
        enabled: true,
        destination: 'loop_pesanan',
        waContactTarget: '6282222222222',
      },
      {
        id: 'btn_tanya_wa',
        orderTypeKey: 'konsultasi',
        label: 'Tanya Paket',
        enabled: true,
        destination: 'direct_wa',
        waContactTarget: '628999888777',
        waMessageTemplate: 'Halo, tanya paket {produk} ({harga})',
      },
    ];
  }

  it('resolves up to 4 buttons with distinct functions (2 Cart Types + WA + Detail/URL/Call) on Blok', () => {
    const cat = createBlock('catalog');
    cat.id = 'cat_multi_4';
    cat.content.catalogItems = [
      {
        id: 'kambing_utuh',
        title: 'Kepala Kambing Utuh',
        subtitle: 'Tongseng + Kaki Kambing',
        price: 'Rp 150.000',
        image: 'https://example.com/kepala.png',
        ctaLabel: 'Pesan',
        url: 'https://toko.example.com/kambing',
        unitSold: 25,
      },
    ];

    const checkout: GlobalCartCheckoutConfig = {
      enabled: true,
      storeName: 'Dapur Kambing',
      orderButtons: makeThreeOrderButtons(),
      itemOrderButtonMap: {
        'cat_multi_4::kambing_utuh': 'btn_siap_order',
      },
      itemButtonStyleMap: {
        'cat_multi_4::kambing_utuh': {
          enabled: true,
          label: 'Siap Order',
          bgColor: '#059669',
          textColor: '#FFFFFF',
          icon: 'shopping-cart',
          buttonsLayout: 'grid',
          extraButtons: [
            {
              id: 'slot_2',
              enabled: true,
              kind: 'order_type',
              orderButtonId: 'btn_pre_order_cart',
              label: 'Pre-Order',
              bgColor: '#EA580C',
              textColor: '#FFFFFF',
              icon: 'calendar',
            },
            {
              id: 'slot_3',
              enabled: true,
              kind: 'whatsapp',
              label: 'Chat WA',
              phone: '628777666555',
              waMessage: 'Halo mau tanya stok {produk}',
              bgColor: '#16A34A',
              textColor: '#FFFFFF',
              icon: 'message-circle',
            },
            {
              id: 'slot_4',
              enabled: true,
              kind: 'detail',
              label: 'Lihat Detail',
              bgColor: '#0F172A',
              textColor: '#FFFFFF',
              icon: 'eye',
            },
          ],
        },
      },
    };

    const resolved = resolveUnifiedCardButtons({
      blockType: 'catalog',
      blockId: cat.id,
      itemId: 'kambing_utuh',
      content: cat.content,
      cartCheckout: checkout,
      themeAccent: '#059669',
    });

    assert.equal(resolved.primary.enabled, true);
    assert.equal(resolved.primary.orderButton?.id, 'btn_siap_order');
    assert.equal(resolved.primary.destination, 'loop_pesanan');
    assert.equal(resolved.buttonsLayout, 'grid');
    assert.equal(resolved.extraButtons.length, 3);
    assert.equal((resolved.primary.enabled ? 1 : 0) + resolved.extraButtons.length, 4);
    assert.equal(resolved.hasVisibleButtons, true);

    const [b2, b3, b4] = resolved.extraButtons;
    assert.equal(b2.kind, 'order_type');
    assert.equal(b2.orderButton?.id, 'btn_pre_order_cart');
    assert.equal(b2.destination, 'loop_pesanan');
    assert.equal(b2.bgColor, '#EA580C');
    assert.equal(b2.icon, 'calendar');

    assert.equal(b3.kind, 'whatsapp');
    assert.equal(b3.waPhone, '628777666555');
    assert.equal(b3.label, 'Chat WA');

    assert.equal(b4.kind, 'detail');
    assert.equal(b4.icon, 'eye');
  });

  it('resolves 2, 3, and 4 buttons on standalone Alat (cart_button & button) and keeps visible when primary is OFF', () => {
    const cartTool = createBlock('cart_button');
    cartTool.id = 'tool_multi_1';

    const checkout: GlobalCartCheckoutConfig = {
      enabled: true,
      orderButtons: makeThreeOrderButtons(),
      itemButtonStyleMap: {
        tool_multi_1: {
          enabled: false,
          buttonsLayout: 'row',
          extraButtons: [
            {
              id: 't_slot_2',
              enabled: true,
              kind: 'order_type',
              orderButtonId: 'btn_pre_order_cart',
              label: 'Keranjang PO',
              bgColor: '#7C3AED',
              textColor: '#FFFFFF',
              icon: 'shopping-bag',
            },
            {
              id: 't_slot_3',
              enabled: true,
              kind: 'url',
              label: 'Katalog PDF',
              url: 'https://example.com/menu.pdf',
              bgColor: '#0284C7',
              textColor: '#FFFFFF',
              icon: 'external-link',
            },
            {
              id: 't_slot_4',
              enabled: true,
              kind: 'call',
              label: 'Telepon Toko',
              phone: '08123456789',
              bgColor: '#0F172A',
              textColor: '#FFFFFF',
              icon: 'phone',
            },
          ],
        },
      },
    };

    const toolStyle = resolveStandaloneToolButtonStyle({
      blockId: cartTool.id,
      blockExtraButtons: cartTool.content.cardActionButtons?.extraButtons,
      blockButtonsLayout: cartTool.content.cardActionButtons?.buttonsLayout,
      cartCheckout: checkout,
      theme: THEMES[0],
      fallbackLabel: 'Keranjang',
    });

    assert.equal(toolStyle.enabled, false);
    assert.equal(toolStyle.buttonsLayout, 'row');
    assert.equal(toolStyle.extraButtons.length, 3);
    assert.equal(toolStyle.hasAnyVisibleButton, true);
    assert.equal(toolStyle.extraButtons[0].orderButton?.id, 'btn_pre_order_cart');
    assert.equal(toolStyle.extraButtons[1].kind, 'url');
    assert.equal(toolStyle.extraButtons[1].url, 'https://example.com/menu.pdf');
    assert.equal(toolStyle.extraButtons[2].kind, 'call');
    assert.equal(toolStyle.extraButtons[2].phone, '08123456789');

    assert.equal(
      resolveOrderableItemButtonVisible(cartTool, cartTool.id, checkout, THEMES[0]),
      true
    );
  });

  it('preserves extraButtons, buttonsLayout, and new icons through sanitizeBuilderProject', () => {
    const blk = createBlock('button');
    blk.id = 'btn_san_1';
    blk.content.cardActionButtons = {
      primaryEnabled: true,
      buttonsLayout: 'stack',
      extraButtons: [
        {
          id: 'ex_1',
          enabled: true,
          kind: 'detail',
          label: 'Info Produk',
          icon: 'info',
          bgColor: '#1E293B',
          textColor: '#FFFFFF',
        },
        {
          id: 'ex_2',
          enabled: true,
          kind: 'url',
          label: 'Website',
          url: 'https://example.com/shop',
          icon: 'external-link',
          bgColor: '#2563EB',
          textColor: '#FFFFFF',
        },
        {
          id: 'ex_3',
          enabled: true,
          kind: 'call',
          label: 'Hubungi',
          phone: '+628123456789',
          icon: 'phone',
          bgColor: '#059669',
          textColor: '#FFFFFF',
        },
      ],
    };

    const proj = makeProject([blk], {
      enabled: true,
      orderButtons: makeThreeOrderButtons(),
      itemButtonStyleMap: {
        btn_san_1: {
          enabled: true,
          buttonsLayout: 'grid',
          extraButtons: [
            {
              id: 'm_ex_1',
              enabled: true,
              kind: 'order_type',
              orderButtonId: 'btn_pre_order_cart',
              label: 'Pre-Order Sekarang',
              icon: 'eye',
              bgColor: '#EA580C',
              textColor: '#FFFFFF',
            },
          ],
        },
      },
    });

    const sanitized = sanitizeBuilderProject(proj);
    const sanCard = sanitized.blocks[0].content.cardActionButtons;
    assert.equal(sanCard?.buttonsLayout, 'stack');
    assert.equal(sanCard?.extraButtons?.length, 3);
    assert.equal(sanCard?.extraButtons?.[0].icon, 'info');
    assert.equal(sanCard?.extraButtons?.[1].icon, 'external-link');
    assert.equal(sanCard?.extraButtons?.[2].icon, 'phone');

    const sanItemStyle = sanitized.cartCheckout?.itemButtonStyleMap?.btn_san_1;
    assert.equal(sanItemStyle?.buttonsLayout, 'grid');
    assert.equal(sanItemStyle?.extraButtons?.length, 1);
    assert.equal(sanItemStyle?.extraButtons?.[0].orderButtonId, 'btn_pre_order_cart');
    assert.equal(sanItemStyle?.extraButtons?.[0].icon, 'eye');
  });

  it('exports 4 multi-action buttons on Blok & Alat with valid JavaScript syntax in every <script> block', () => {
    const cat = createBlock('catalog');
    cat.id = 'cat_exp_4';
    cat.content.catalogItems = [
      {
        id: 'item_exp_1',
        title: 'Nasi Box Premium',
        subtitle: 'Ayam Bakar + Sambal',
        price: 'Rp 35.000',
        image: 'https://example.com/nasibox.png',
        ctaLabel: 'Pesan',
        url: 'https://example.com/nasibox',
        unitSold: 40,
      },
    ];

    const cartTool = createBlock('cart_button');
    cartTool.id = 'tool_exp_4';

    const fps = createBlock('floating_product_studio');
    fps.id = 'fps_exp_4';
    fps.content.floatingStudioItems = [
      {
        id: 'studio_1',
        title: 'Kambing Guling',
        price: 'Rp 2.500.000',
        image: 'https://example.com/kambing.png',
        gradientFrom: '#E11D48',
        gradientTo: '#BE123C',
      },
    ];

    const proj = makeProject([cat, cartTool, fps], {
      enabled: true,
      storeName: 'Catering Nusantara',
      orderButtons: makeThreeOrderButtons(),
      itemButtonStyleMap: {
        'cat_exp_4::item_exp_1': {
          enabled: true,
          label: 'Siap-Order',
          bgColor: '#059669',
          textColor: '#FFFFFF',
          buttonsLayout: 'grid',
          extraButtons: [
            {
              id: 'e2',
              enabled: true,
              kind: 'order_type',
              orderButtonId: 'btn_pre_order_cart',
              label: 'Pre-Order Box',
              bgColor: '#EA580C',
              textColor: '#FFFFFF',
              icon: 'calendar',
            },
            {
              id: 'e3',
              enabled: true,
              kind: 'url',
              label: 'Brosur Menu',
              url: 'https://example.com/brosur',
              bgColor: '#0284C7',
              textColor: '#FFFFFF',
              icon: 'external-link',
            },
            {
              id: 'e4',
              enabled: true,
              kind: 'call',
              label: 'Telpon Admin',
              phone: '081234567890',
              bgColor: '#0F172A',
              textColor: '#FFFFFF',
              icon: 'phone',
            },
          ],
        },
        tool_exp_4: {
          enabled: true,
          label: 'Buka Keranjang',
          extraButtons: [
            {
              id: 'te2',
              enabled: true,
              kind: 'whatsapp',
              label: 'Chat Cepat',
              phone: '628555444333',
              bgColor: '#16A34A',
              textColor: '#FFFFFF',
              icon: 'message-circle',
            },
          ],
        },
        'fps_exp_4::studio_1': {
          enabled: true,
          label: 'Pesan Sekarang',
          extraButtons: [
            {
              id: 'fe2',
              enabled: true,
              kind: 'order_type',
              orderButtonId: 'btn_pre_order_cart',
              label: 'Booking Tanggal',
              bgColor: '#D97706',
              textColor: '#FFFFFF',
              icon: 'calendar',
            },
          ],
        },
      },
    });

    const html = generateProjectHtml(proj);
    assert.match(html, /Pre-Order Box/);
    assert.match(html, /data-order-btn-id="btn_pre_order_cart"/);
    assert.match(html, /https:\/\/example\.com\/brosur/);
    assert.match(html, /tel:081234567890/);
    assert.match(html, /Chat Cepat/);
    assert.match(html, /Booking Tanggal/);
    assert.match(html, /__lynkRenderMultiBtns/);

    // Verify every inline <script> tag parses cleanly without JS SyntaxError
    const scriptRegex = /<script(?![^>]*type="application\/(?:json|ld\+json)")(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi;
    let match: RegExpExecArray | null;
    let checkedScripts = 0;
    while ((match = scriptRegex.exec(html)) !== null) {
      const code = match[1].trim();
      if (!code) continue;
      checkedScripts += 1;
      assert.doesNotThrow(
        () => new vm.Script(code),
        `Exported inline script #${checkedScripts} failed JS syntax validation`
      );
    }
    assert.ok(checkedScripts > 0, 'Expected at least one inline <script> in exported HTML');
  });
});

