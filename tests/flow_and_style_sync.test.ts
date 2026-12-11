import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import vm from 'node:vm';
import type { BuilderProject } from '../src/types/builder.ts';
import { createBlock, THEMES } from '../src/data/presets.ts';
import {
  applyFlowMethodPreset,
  resolveProductDetailConfig,
  resolveProjectFlowConfig,
} from '../src/utils/flowConfig.ts';
import { generateProjectHtml } from '../src/utils/htmlExporter.ts';

function assertAllExportedScriptsValid(html: string) {
  const scriptRegex =
    /<script(?![^>]*type="application\/(?:json|ld\+json)")(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi;
  let match: RegExpExecArray | null;
  let count = 0;
  while ((match = scriptRegex.exec(html)) !== null) {
    const code = match[1].trim();
    if (!code) continue;
    count += 1;
    assert.doesNotThrow(
      () => new vm.Script(code),
      `Exported inline <script> #${count} must parse with zero JS syntax errors`
    );
  }
  assert.ok(count > 0);
}

describe('6-Stage Flow Config, Detail Produk & Standalone Splash HTML Export', () => {
  it('resolves 6-stage flow defaults including product_detail and enhanced Splash options', () => {
    const project: BuilderProject = {
      title: 'Dapur Kangendari',
      theme: THEMES[0],
      blocks: [createBlock('catalog')],
      advanceOptions: { blockLayout: 'default', showUnitSold: false },
    };

    const resolved = resolveProjectFlowConfig(project);
    assert.equal(resolved.method, 'wa_only');
    assert.equal(resolved.screens.product_detail, true);
    assert.equal(resolved.screens.order_popup, true);
    assert.equal(resolved.screens.checkout, true);
    assert.equal(resolved.screens.payment_success, true);

    assert.equal(resolved.splash.showLogo, true);
    assert.equal(resolved.splash.showTitle, true);
    assert.equal(resolved.splash.showSubtitle, true);
    assert.equal(resolved.splash.bgMode, 'gradient');
    assert.equal(resolved.splash.transitionMode, 'auto');
    assert.equal(resolved.splash.nextButtonLabel, 'Masuk');

    const detail = resolveProductDetailConfig(resolved.productDetail);
    assert.equal(detail.showGallery, true);
    assert.equal(detail.showDescription, true);
    assert.equal(detail.photoAspect, '4/3');
    assert.equal(detail.ctaLabel, 'Tambah ke Keranjang');

    const switched = applyFlowMethodPreset(resolved, 'app_payment');
    assert.equal(switched.screens.splash, true);
    assert.equal(switched.screens.product_detail, true);
    assert.equal(switched.splash.enabled, true);
  });

  it('exports Splash Screen in button transition mode with image background and custom toggles', () => {
    const project: BuilderProject = {
      title: 'Warung Berkah',
      theme: THEMES[0],
      blocks: [createBlock('catalog')],
      advanceOptions: { blockLayout: 'default', showUnitSold: false },
      flowConfig: {
        method: 'app_payment',
        screens: {
          splash: true,
          product_detail: true,
          subpages: false,
          order_popup: true,
          checkout: true,
          payment_method: false,
          payment_confirm: false,
          payment_success: true,
        },
        splash: {
          enabled: true,
          showLogo: true,
          showTitle: true,
          showSubtitle: false,
          title: 'Warung Berkah',
          subtitle: 'Tagline tersembunyi',
          bgMode: 'image',
          bgColor: '#0F766E',
          bgGradientTo: '#134E4A',
          bgImageUrl: 'https://example.com/hero-bg.jpg',
          bgOverlayOpacity: 50,
          textColor: '#FFFFFF',
          logoUrl: 'https://example.com/logo.png',
          transitionMode: 'button',
          nextButtonLabel: 'Mulai Belanja',
          nextButtonBg: '#FACC15',
          nextButtonTextColor: '#1E293B',
          durationMs: 1500,
          oncePerSession: true,
          skipWhenTransactionActive: true,
        },
        productDetail: {
          showGallery: true,
          showBadge: true,
          showCategory: false,
          showPriceStrike: true,
          showDescription: true,
          showVariants: true,
          showStock: true,
          showShipping: true,
          showRating: false,
          showQty: true,
          showWishlist: false,
          ctaLabel: 'Pesan Sekarang',
          photoAspect: '1/1',
        },
        paymentMethods: [],
      },
    };

    const html = generateProjectHtml(project);

    assert.ok(html.includes('id="lynk-flow-splash"'));
    assert.ok(html.includes('data-splash-mode="button"'));
    assert.ok(html.includes('id="lynk-flow-splash-next"'));
    assert.ok(html.includes('Mulai Belanja'));
    assert.ok(html.includes('https://example.com/hero-bg.jpg'));
    assert.ok(html.includes('https://example.com/logo.png'));
    assert.ok(!html.includes('Tagline tersembunyi'));

    assertAllExportedScriptsValid(html);
  });

  it('exports Splash Screen in auto transition mode with solid background and omits Splash when disabled', () => {
    const baseProject: BuilderProject = {
      title: 'Kopi Senja',
      theme: THEMES[0],
      blocks: [createBlock('catalog')],
      advanceOptions: { blockLayout: 'default', showUnitSold: false },
    };

    const autoProject: BuilderProject = {
      ...baseProject,
      flowConfig: {
        ...resolveProjectFlowConfig(baseProject),
        screens: {
          ...resolveProjectFlowConfig(baseProject).screens,
          splash: true,
        },
        splash: {
          ...resolveProjectFlowConfig(baseProject).splash,
          enabled: true,
          bgMode: 'solid',
          bgColor: '#111827',
          transitionMode: 'auto',
          durationMs: 1400,
        },
      },
    };

    const htmlAuto = generateProjectHtml(autoProject);
    assert.ok(htmlAuto.includes('id="lynk-flow-splash"'));
    assert.ok(htmlAuto.includes('data-splash-mode="auto"'));
    assert.ok(htmlAuto.includes('background-color:#111827;'));
    assert.ok(!htmlAuto.includes('id="lynk-flow-splash-next"'));
    assertAllExportedScriptsValid(htmlAuto);

    const htmlDisabled = generateProjectHtml(baseProject);
    assert.ok(!htmlDisabled.includes('id="lynk-flow-splash"'));
    assertAllExportedScriptsValid(htmlDisabled);
  });
});
