export type ActionCardKind =
  | 'zoom'
  | 'rotate'
  | 'move'
  | 'crop'
  | 'text_style'
  | 'background';

export interface AssistantChatEntry {
  id: string;
  role: 'assistant' | 'user';
  text: string;
  createdAt: number;
  actionCard?: ActionCardKind;
}

export type ParsedEditorCommand =
  | { type: 'scale'; factor: number; targetHint?: 'image' | 'text' | 'active'; card: 'zoom' }
  | { type: 'move'; dx: number; dy: number; targetHint?: 'image' | 'text' | 'active'; card: 'move' }
  | { type: 'rotate'; deltaDeg: number; card: 'rotate' }
  | { type: 'text_size'; deltaPx: number; card: 'text_style' }
  | { type: 'text_color'; color: string; colorLabel: string; card: 'text_style' }
  | { type: 'bg_brightness'; delta: number; card: 'background' }
  | { type: 'bg_color'; color: string; colorLabel: string; card: 'background' }
  | { type: 'add_text'; text: string }
  | { type: 'add_button'; text: string }
  | { type: 'center' }
  | { type: 'open_crop'; card: 'crop' }
  | { type: 'open_remove_bg' }
  | { type: 'open_pinterest' }
  | { type: 'delete_active' }
  | { type: 'undo' }
  | { type: 'redo' }
  | { type: 'guidance'; reply: string; card?: ActionCardKind };

const COLOR_MAP: Record<string, { hex: string; label: string }> = {
  putih: { hex: '#FFFFFF', label: 'putih' },
  hitam: { hex: '#0F172A', label: 'hitam' },
  merah: { hex: '#DC2626', label: 'merah' },
  biru: { hex: '#2563EB', label: 'biru' },
  hijau: { hex: '#059669', label: 'hijau' },
  teal: { hex: '#0D9488', label: 'teal' },
  kuning: { hex: '#FACC15', label: 'kuning' },
  emas: { hex: '#D97706', label: 'emas' },
  oranye: { hex: '#EA580C', label: 'oranye' },
  ungu: { hex: '#7C3AED', label: 'ungu' },
  pink: { hex: '#DB2777', label: 'pink' },
  abu: { hex: '#64748B', label: 'abu-abu' },
  krem: { hex: '#FEF3C7', label: 'krem' },
  navy: { hex: '#1E293B', label: 'navy' },
};

function detectColor(lower: string): { hex: string; label: string } | null {
  const hexMatch = lower.match(/#([0-9a-f]{6}|[0-9a-f]{3})\b/i);
  if (hexMatch) {
    return { hex: hexMatch[0].toUpperCase(), label: hexMatch[0].toUpperCase() };
  }
  for (const [key, val] of Object.entries(COLOR_MAP)) {
    if (lower.includes(key)) return val;
  }
  return null;
}

/**
 * Deterministic rule-based Assistant Engine (Master Prompt V2 Section 7.5).
 * Executes real editor commands without requiring Generative AI.
 */
export function parseAssistantCommand(rawInput: string): ParsedEditorCommand {
  const text = rawInput.trim();
  const lower = text.toLowerCase();

  if (/\b(undo|batalkan|urungkan)\b/.test(lower)) {
    return { type: 'undo' };
  }
  if (/\b(redo|ulangi)\b/.test(lower)) {
    return { type: 'redo' };
  }

  // Remove background
  if (/(hapus|hilangkan|buang).*(latar|background|bg)|\bremove\s*bg\b/.test(lower)) {
    return { type: 'open_remove_bg' };
  }

  // Pinterest inspiration
  if (/(pinterest|inspirasi|referensi)/.test(lower)) {
    return { type: 'open_pinterest' };
  }

  // Crop
  if (/\b(potong|crop)\b/.test(lower)) {
    return { type: 'open_crop', card: 'crop' };
  }

  // Add text
  const addTextMatch = text.match(/^(?:tambah|buat|tulis)\s+(?:teks|tulisan|judul)\s+(.+)$/i);
  if (addTextMatch && addTextMatch[1]) {
    return { type: 'add_text', text: addTextMatch[1].trim() };
  }

  // Add button
  const addBtnMatch = text.match(/^(?:tambah|buat)\s+(?:tombol|button|cta)\s*(.*)$/i);
  if (addBtnMatch) {
    return { type: 'add_button', text: addBtnMatch[1]?.trim() || 'Pesan Sekarang' };
  }

  // Background brightness / color
  if (/(latar|background|bg)/.test(lower)) {
    if (/(cerah|terang|lebih cerah|terangkan)/.test(lower)) {
      return { type: 'bg_brightness', delta: 24, card: 'background' };
    }
    if (/(gelap|redup|gelapkan)/.test(lower)) {
      return { type: 'bg_brightness', delta: -24, card: 'background' };
    }
    const foundColor = detectColor(lower);
    if (foundColor) {
      return {
        type: 'bg_color',
        color: foundColor.hex,
        colorLabel: foundColor.label,
        card: 'background',
      };
    }
  }

  // Text color
  if (/(warna|ganti warna|ubah warna)/.test(lower) && /(tulisan|teks|judul|huruf|font)/.test(lower)) {
    const foundColor = detectColor(lower);
    if (foundColor) {
      return {
        type: 'text_color',
        color: foundColor.hex,
        colorLabel: foundColor.label,
        card: 'text_style',
      };
    }
  }

  // Text sizing
  if (/(judul|teks|tulisan|huruf)/.test(lower)) {
    if (/(perbesar|besarkan|lebih besar|gede)/.test(lower)) {
      return { type: 'text_size', deltaPx: 10, card: 'text_style' };
    }
    if (/(perkecil|kecilkan|lebih kecil)/.test(lower)) {
      return { type: 'text_size', deltaPx: -8, card: 'text_style' };
    }
  }

  // Image / active scaling
  const targetHint: 'image' | 'text' | 'active' = /(foto|gambar|produk|image)/.test(lower)
    ? 'image'
    : /(judul|teks|tulisan)/.test(lower)
    ? 'text'
    : 'active';

  if (/(besarkan|perbesar|zoom in|lebih besar)/.test(lower)) {
    return { type: 'scale', factor: 1.18, targetHint, card: 'zoom' };
  }
  if (/(kecilkan|perkecil|zoom out|lebih kecil)/.test(lower)) {
    return { type: 'scale', factor: 0.85, targetHint, card: 'zoom' };
  }

  // Move
  if (/(geser|pindah|pindahkan)/.test(lower)) {
    const stepMatch = lower.match(/(\d+)\s*(px)?/);
    const step = stepMatch ? Math.min(240, Math.max(8, Number(stepMatch[1]))) : 36;
    if (lower.includes('kanan')) return { type: 'move', dx: step, dy: 0, targetHint, card: 'move' };
    if (lower.includes('kiri')) return { type: 'move', dx: -step, dy: 0, targetHint, card: 'move' };
    if (lower.includes('atas')) return { type: 'move', dx: 0, dy: -step, targetHint, card: 'move' };
    if (lower.includes('bawah')) return { type: 'move', dx: 0, dy: step, targetHint, card: 'move' };
    return { type: 'move', dx: 28, dy: 0, targetHint, card: 'move' };
  }

  // Rotate
  if (/(putar|rotasi|miringkan)/.test(lower)) {
    const degMatch = lower.match(/(-?\d+)/);
    const deg = degMatch ? Number(degMatch[1]) : lower.includes('kiri') ? -15 : 15;
    return { type: 'rotate', deltaDeg: deg, card: 'rotate' };
  }

  // Center
  if (/(tengah|pusatkan|center)/.test(lower)) {
    return { type: 'center' };
  }

  // Delete
  if (/(hapus elemen|hapus objek|delete)/.test(lower)) {
    return { type: 'delete_active' };
  }

  // Helpful Indonesian design guidance
  if (/(warna|palet|kombinasi)/.test(lower)) {
    return {
      type: 'guidance',
      reply:
        'Saran warna kak: pakai komposisi 60% latar netral (putih atau slate gelap), 30% elemen pendukung, dan 10% aksen kontras seperti teal atau kuning hangat agar judul mudah terbaca.',
      card: 'background',
    };
  }
  if (/(layout|tata letak|komposisi|rapi)/.test(lower)) {
    return {
      type: 'guidance',
      reply:
        'Tips layout kak: letakkan judul utama di sepertiga atas dengan ukuran besar, foto produk di tengah, dan tombol CTA di bagian bawah. Ketik "tengah" untuk memusatkan elemen terpilih.',
      card: 'move',
    };
  }

  return {
    type: 'guidance',
    reply:
      'Siap kak! Coba perintah langsung seperti: "Besarkan foto produk", "Geser gambar ke kanan", "Perbesar judul", "Ganti warna tulisan menjadi putih", "Cerahkan background", "Putar 15 derajat", atau "Tambah teks Diskon 30%".',
  };
}

export function adjustHexBrightness(hex: string, delta: number): string {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  if (!Number.isFinite(num)) return delta >= 0 ? '#E2E8F0' : '#0F172A';
  const r = Math.min(255, Math.max(0, ((num >> 16) & 255) + delta));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 255) + delta));
  const b = Math.min(255, Math.max(0, (num & 255) + delta));
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase()}`;
}

/**
 * Client-side WebP conversion pipeline (Master Prompt V2 Section 8.3).
 * Compresses uploaded raster images to WebP (with PNG fallback if browser lacks WebP encode).
 */
export async function convertImageFileToWebP(
  file: File,
  maxDimension = 1600,
  quality = 0.86
): Promise<{ dataUrl: string; filename: string; width: number; height: number }> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Gagal membaca file gambar.'));
      el.src = objectUrl;
    });

    const scale = Math.min(1, maxDimension / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    const width = Math.max(1, Math.round((img.naturalWidth || 1) * scale));
    const height = Math.max(1, Math.round((img.naturalHeight || 1) * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D tidak tersedia.');
    ctx.drawImage(img, 0, 0, width, height);

    const webpDataUrl = canvas.toDataURL('image/webp', quality);
    const isWebp = webpDataUrl.startsWith('data:image/webp');
    const dataUrl = isWebp ? webpDataUrl : canvas.toDataURL('image/png');
    const baseName = file.name.replace(/\.[^.]+$/, '') || 'asset';
    const filename = `${baseName}.${isWebp ? 'webp' : 'png'}`;
    return { dataUrl, filename, width, height };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Local edge-preserving background removal producing TRUE PNG alpha transparency
 * (Master Prompt V2 Section 12 — never draws checkerboard into output pixels).
 */
export async function removeBackgroundLocalAlpha(
  sourceUrl: string,
  tolerance = 42,
  feather = 14
): Promise<string> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.crossOrigin = 'anonymous';
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Gagal memuat gambar untuk hapus latar.'));
    el.src = sourceUrl;
  });

  const maxSide = 1200;
  const scale = Math.min(1, maxSide / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
  const w = Math.max(1, Math.round((img.naturalWidth || 1) * scale));
  const h = Math.max(1, Math.round((img.naturalHeight || 1) * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Canvas 2D tidak tersedia.');
  ctx.drawImage(img, 0, 0, w, h);

  const imageData = ctx.getImageData(0, 0, w, h);
  const data = imageData.data;

  // Sample average border background color from 4 corners
  const samplePoints = [
    [0, 0],
    [w - 1, 0],
    [0, h - 1],
    [w - 1, h - 1],
    [Math.floor(w / 2), 0],
    [Math.floor(w / 2), h - 1],
  ];
  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  for (const [sx, sy] of samplePoints) {
    const idx = (sy * w + sx) * 4;
    sumR += data[idx];
    sumG += data[idx + 1];
    sumB += data[idx + 2];
  }
  const bgR = sumR / samplePoints.length;
  const bgG = sumG / samplePoints.length;
  const bgB = sumB / samplePoints.length;

  // Connected-component flood fill starting from image edges so interior highlights are preserved
  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const hardLimit = tolerance * 1.732;
  const softLimit = (tolerance + Math.max(1, feather)) * 1.732;

  const colorDist = (pixelIdx: number) => {
    const p = pixelIdx * 4;
    const dr = data[p] - bgR;
    const dg = data[p + 1] - bgG;
    const db = data[p + 2] - bgB;
    return Math.sqrt(dr * dr + dg * dg + db * db);
  };

  const enqueueIfBg = (x: number, y: number) => {
    const idx = y * w + x;
    if (visited[idx]) return;
    if (colorDist(idx) <= softLimit) {
      visited[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < w; x++) {
    enqueueIfBg(x, 0);
    enqueueIfBg(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    enqueueIfBg(0, y);
    enqueueIfBg(w - 1, y);
  }

  while (head < tail) {
    const idx = queue[head++];
    const x = idx % w;
    const y = (idx - x) / w;
    const dist = colorDist(idx);

    const p = idx * 4;
    if (dist <= hardLimit) {
      data[p + 3] = 0;
    } else {
      const ratio = (dist - hardLimit) / Math.max(1, softLimit - hardLimit);
      data[p + 3] = Math.round(data[p + 3] * Math.min(1, Math.max(0, ratio)));
    }

    if (dist <= hardLimit + feather) {
      if (x > 0) enqueueIfBg(x - 1, y);
      if (x < w - 1) enqueueIfBg(x + 1, y);
      if (y > 0) enqueueIfBg(x, y - 1);
      if (y < h - 1) enqueueIfBg(x, y + 1);
    }
  }

  ctx.putImageData(imageData, 0, 0);
  return canvas.toDataURL('image/png');
}
