import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import vm from 'node:vm';
import type { BuilderProject } from '../src/types/builder.ts';
import { createBlock, THEMES } from '../src/data/presets.ts';
import {
  DEFAULT_IMAGE_FALLBACK_OPAQUE_URI,
  DEFAULT_IMAGE_FALLBACK_PNG_URI,
  buildExportImageFallbackScript,
  getDefaultImageFallbackUri,
  isPngLikeImage,
} from '../src/utils/imageFallback.ts';
import { generateProjectHtml } from '../src/utils/htmlExporter.ts';

describe('Adaptive Default Image Fallback (PNG vs Non-PNG)', () => {
  it('detects PNG/transparent URLs vs opaque photo URLs accurately', () => {
    assert.equal(isPngLikeImage('https://cdn.example.com/menu/kambing.png'), true);
    assert.equal(isPngLikeImage('https://cdn.example.com/menu/logo.PNG?v=2'), true);
    assert.equal(isPngLikeImage('https://cdn.example.com/icon.svg'), true);
    assert.equal(isPngLikeImage('data:image/png;base64,iVBORw0KGgo='), true);
    assert.equal(isPngLikeImage('https://images.example.com/photo?fm=png&w=400'), true);

    assert.equal(isPngLikeImage('https://cdn.example.com/banner.jpg'), false);
    assert.equal(isPngLikeImage('https://cdn.example.com/banner.jpeg?q=80'), false);
    assert.equal(isPngLikeImage('data:image/jpeg;base64,/9j/4AAQ'), false);
    assert.equal(isPngLikeImage('https://cdn.example.com/media/12345'), false);
    assert.equal(isPngLikeImage(''), false);
  });

  it('produces transparent SVG for PNG fallback and opaque framed SVG for non-PNG fallback', () => {
    const pngSvg = decodeURIComponent(DEFAULT_IMAGE_FALLBACK_PNG_URI.split(',')[1]);
    const opaqueSvg = decodeURIComponent(DEFAULT_IMAGE_FALLBACK_OPAQUE_URI.split(',')[1]);

    // Transparent PNG fallback removes outer #DA9658 background while preserving the center Polaroid card
    assert.equal(pngSvg.includes('fill="#DA9658"'), false);
    assert.ok(pngSvg.includes('fill="#FFFFFF"'));
    assert.ok(pngSvg.includes('fill="#7AB5D6"'));
    assert.ok(pngSvg.includes('fill="#F5D183"'));
    assert.ok(pngSvg.includes('fill="#515B71"'));

    // Non-PNG opaque fallback keeps full outer #DA9658 background + center Polaroid card
    assert.ok(opaqueSvg.includes('fill="#DA9658"'));
    assert.ok(opaqueSvg.includes('fill="#FFFFFF"'));
    assert.ok(opaqueSvg.includes('fill="#7AB5D6"'));
    assert.ok(opaqueSvg.includes('fill="#F5D183"'));
    assert.ok(opaqueSvg.includes('fill="#515B71"'));

    assert.equal(
      getDefaultImageFallbackUri('https://example.com/cutout.png'),
      DEFAULT_IMAGE_FALLBACK_PNG_URI
    );
    assert.equal(
      getDefaultImageFallbackUri('https://example.com/photo.jpg'),
      DEFAULT_IMAGE_FALLBACK_OPAQUE_URI
    );
    assert.equal(getDefaultImageFallbackUri('/api/media/no-ext', true), DEFAULT_IMAGE_FALLBACK_PNG_URI);
    assert.equal(
      getDefaultImageFallbackUri('/api/media/no-ext', false),
      DEFAULT_IMAGE_FALLBACK_OPAQUE_URI
    );
  });

  it('embeds valid adaptive image fallback script into standalone exported HTML', () => {
    const js = buildExportImageFallbackScript();
    assert.doesNotThrow(() => new vm.Script(js));

    const project: BuilderProject = {
      title: 'Test Fallback Gambar',
      theme: THEMES[0],
      blocks: [createBlock('catalog')],
      advanceOptions: { blockLayout: 'default', showUnitSold: false },
    };
    const html = generateProjectHtml(project);
    assert.ok(html.includes('initIdeaImageFallback'));

    const scriptRegex =
      /<script(?![^>]*type="application\/(?:json|ld\+json)")(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi;
    let match: RegExpExecArray | null;
    let count = 0;
    while ((match = scriptRegex.exec(html)) !== null) {
      const code = match[1].trim();
      if (!code) continue;
      count += 1;
      assert.doesNotThrow(() => new vm.Script(code));
    }
    assert.ok(count > 0);
  });
});
