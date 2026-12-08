# UI/UX Design System & Frontend Architecture Template (AI Studio Blueprint)

> **Tujuan Dokumen:** Dokumen ini adalah spesifikasi lengkap **UI/UX, Design Tokens, Layout Shell, Pola Komponen, dan Standar Interaksi** yang dapat langsung diunggah atau di-copy ke **Google AI Studio** sebagai template untuk membangun sistem manajemen/dashboard baru (ERP, CRM, HRIS, POS, Klinik, Sekolah, Properti, dll.) dengan tampilan dan pengalaman pengguna yang identik, bersih, modern, dan konsisten.

---

## 1. Instruksi Cepat untuk AI Studio (Copy-Paste Prompt)

Gunakan paragraf berikut saat memulai proyek baru di AI Studio dengan melampirkan file ini:

```text
Gunakan dokumen "UI_UX_DESIGN_SYSTEM_TEMPLATE.md" terlampir sebagai standar wajib UI/UX, palet warna, tipografi, layout sidebar-cutout, pola komponen, dan aturan interaksi untuk membangun aplikasi [NAMA SISTEM BARU, misal: Sistem Manajemen Klinik / ERP Retail / HRIS].
Pertahankan 100% gaya visual, token warna, struktur App Shell, tombol icon-only dengan hover tooltip, toggle Panduan minimalis, layout kartu, pola tabel CRUD, dan tampilan Timeline multi-skala. Sesuaikan hanya nama brand, menu modul, struktur data, dan bahasa domain bisnisnya.
```

---

## 2. Tech Stack & Setup Dasar

- **Framework:** React 19 + TypeScript + Vite
- **Styling:** Tailwind CSS v4 (`@import "tailwindcss";` pada `src/index.css`)
- **Iconography:** `lucide-react` (ukuran standar `w-4 h-4` di navigasi/header, `w-3.5 h-3.5` di tombol aksi/tabel)
- **Typography (Google Fonts di `index.html`):**
  - Primary UI Font: `Poppins` (weights: `400, 500, 600, 700`)
  - Monospace / Kode / Data: `JetBrains Mono` (weights: `400, 500, 600`)
- **Numeric Discipline:** Selalu terapkan utility `.tabular-nums` (`font-variant-numeric: tabular-nums`) pada semua KPI, angka nominal, persentase, tabel finansial, dan jadwal agar kolom angka rata sempurna.

```html
<!-- Google Fonts di index.html -->
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link
  href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&family=Poppins:wght@400;500;600;700&display=swap"
  rel="stylesheet"
/>
```

---

## 3. Design Tokens & Palet Warna (Visual Identity)

Sistem ini menggunakan gaya **Executive Clean Teal & Soft Aqua** dengan kontras tinggi yang nyaman dilihat dalam durasi kerja panjang:

| Peran Warna | Nama Token / Kegunaan | Kode HEX |
|---|---|---|
| **Primary Brand / Frame** | Teal Utama (Sidebar, Tombol Primer, Fokus, Aksen) | `#1F9D97` |
| **Primary Hover** | Teal Gelap (Hover tombol utama) | `#17827D` / `#178580` |
| **Primary Text / Heading** | Deep Indigo (Judul H1–H3, Teks Utama, Tooltip BG) | `#1F1D48` |
| **Main App Canvas** | Soft Mint Gray (Latar area kerja agar kartu putih menonjol) | `#EFF6F6` |
| **Surface / Card** | Pure White (Kartu KPI, Tabel, Form, Header, Footer) | `#FFFFFF` |
| **Card Border** | Crisp Aqua Slate (Garis tepi kartu yang tegas namun halus) | `#C5DCDC` |
| **Header/Footer Divider** | Soft Teal Divider | `#D5E6E6` |
| **Soft Accent Surface** | Ice Aqua (Badge aktif, background ikon, pill selector) | `#E4F7F6` / `#D5F2F6` |
| **Highlight CTA / Badge** | Butter Yellow (Tombol highlight sidebar, tab santai, badge) | `#FDE068` (Hover `#FAD341`) |
| **Decorative Soft Accent** | Coral Blush (Aksen dekoratif & fase 4) | `#F7B7C4` / `#D16B84` |
| **Danger / Destructive** | Red 600 (Hapus, Reset, Peringatan kritis) | `#DC2626` |

### Palet 4-Tahap / Kategori Harmonis (Untuk Timeline, Tahapan, atau Grafik)

| Tahap / Seri | Warna Utama | Background Halus | Track Bar | Border |
|---|---|---|---|---|
| **Tahap 1 (Teal)** | `#1F9D97` | `#E8F7F6` | `#B9EAE7` | `#A7DFDB` |
| **Tahap 2 (Warm Gold)** | `#D4950B` | `#FEF8DF` | `#F9E39B` | `#F3D775` |
| **Tahap 3 (Deep Indigo)** | `#363372` | `#EFEFF9` | `#C9C8EA` | `#C6C5E6` |
| **Tahap 4 (Coral Blush)** | `#D16B84` | `#FCEEF2` | `#F5C4D1` | `#F2BAC8` |

### Drop-in Global CSS (`src/index.css`)

```css
@import "tailwindcss";

@theme {
  --font-sans: "Poppins", ui-sans-serif, system-ui, sans-serif;
  --font-mono: "JetBrains Mono", ui-monospace, SFMono-Regular, monospace;

  /* Remap blue/emerald/sky/amber utilities agar seluruh komponen otomatis harmonis */
  --color-blue-50: #ECFAF9;
  --color-blue-100: #D2F3F2;
  --color-blue-200: #A7E7E5;
  --color-blue-300: #76D7D3;
  --color-blue-400: #42C1BC;
  --color-blue-500: #25ABA5;
  --color-blue-600: #1F9D97;
  --color-blue-700: #1F9D97;
  --color-blue-800: #17827D;
  --color-blue-900: #1F1D48;

  --color-emerald-50: #E4F7F6;
  --color-emerald-100: #C8EEEC;
  --color-emerald-200: #9CE0DC;
  --color-emerald-300: #6CCEC9;
  --color-emerald-400: #3DBAB4;
  --color-emerald-500: #24A6A0;
  --color-emerald-600: #1F9D97;
  --color-emerald-700: #17827D;
  --color-emerald-800: #136B67;
  --color-emerald-900: #1F1D48;

  --color-sky-50: #ECF9FB;
  --color-sky-100: #D5F2F6;
  --color-sky-200: #B3E7EE;
  --color-sky-300: #87D8E3;
  --color-sky-400: #59C4D3;
  --color-sky-500: #34AFC1;
  --color-sky-600: #1F9D97;
  --color-sky-700: #177D79;

  --color-amber-50: #FEF9E1;
  --color-amber-100: #FDF0B8;
  --color-amber-200: #FDE068;
  --color-amber-300: #FAD341;
  --color-amber-400: #EAB81B;
  --color-amber-500: #D49C08;
  --color-amber-600: #B58105;
  --color-amber-700: #8D6205;
  --color-amber-800: #6C4B06;
  --color-amber-900: #1F1D48;
}

@layer base {
  html { font-size: 14px; }
  @media (min-width: 1024px) { html { font-size: 14.5px; } }
  body {
    font-family: var(--font-sans);
    background-color: #1F9D97;
    color: #1F1D48;
    line-height: 1.5;
  }
  h1, h2, h3 {
    color: #1F1D48;
    letter-spacing: -0.015em;
    text-wrap: balance;
  }
}

.tabular-nums { font-variant-numeric: tabular-nums; }

/* Signature Seamless Cutout Active Tab pada Sidebar */
.nav-cutout-active {
  position: relative;
  background-color: #EFF6F6;
  color: #1F1D48;
  border-top-left-radius: 9999px;
  border-bottom-left-radius: 9999px;
}
.nav-cutout-active::before,
.nav-cutout-active::after {
  content: '';
  position: absolute;
  right: 0;
  width: 20px;
  height: 20px;
  pointer-events: none;
}
.nav-cutout-active::before {
  top: -20px;
  background: radial-gradient(circle at 0 0, transparent 20px, #EFF6F6 20.5px);
}
.nav-cutout-active::after {
  bottom: -20px;
  background: radial-gradient(circle at 0 20px, transparent 20px, #EFF6F6 20.5px);
}

/* Uniform Card Elevation & Outline di seluruh modul */
main div.bg-white[class*="rounded-xl"],
main div.bg-white[class*="rounded-2xl"],
main form.bg-white[class*="rounded-xl"],
main form.bg-white[class*="rounded-2xl"],
main section.bg-white[class*="rounded-xl"],
main section.bg-white[class*="rounded-2xl"] {
  border-width: 1px;
  border-style: solid;
  border-color: #C5DCDC;
  box-shadow:
    0 4px 18px rgba(31, 29, 72, 0.07),
    0 1px 3px rgba(31, 29, 72, 0.06);
}

/* Pill Buttons */
.btn-pin-teal {
  background-color: #1F9D97;
  color: #FFFFFF;
  border-radius: 9999px;
  transition: background-color 150ms ease, transform 150ms ease;
}
.btn-pin-teal:hover { background-color: #178580; }

.btn-pin-yellow {
  background-color: #FDE068;
  color: #1F1D48;
  border-radius: 9999px;
  transition: background-color 150ms ease, transform 150ms ease;
}
.btn-pin-yellow:hover { background-color: #FAD341; }

button[class*="bg-blue-700"],
button[class*="bg-blue-600"],
button[class*="bg-emerald-600"],
button[class*="bg-emerald-700"] {
  border-radius: 9999px;
  font-weight: 500;
}

/* Custom Subtle Scrollbars */
::-webkit-scrollbar { width: 6px; height: 6px; }
::-webkit-scrollbar-track { background: transparent; }
::-webkit-scrollbar-thumb { background: #BFD8D8; border-radius: 9999px; }
::-webkit-scrollbar-thumb:hover { background: #8EBABA; }
.sidebar-scroll::-webkit-scrollbar-thumb { background: rgba(255, 255, 255, 0.28); }
.sidebar-scroll::-webkit-scrollbar-thumb:hover { background: rgba(255, 255, 255, 0.48); }
```

---

## 4. Arsitektur Layout Utama (App Shell)

Aplikasi menggunakan pola **Locked-Viewport Rounded Workspace Frame**:

```
┌─────────────────────────────────────────────────────────────────────────┐
│ OUTER FRAME: h-screen overflow-hidden flex bg-[#1F9D97] lg:p-3 lg:pl-0  │
│ ┌───────────────┐ ┌───────────────────────────────────────────────────┐ │
│ │ LEFT SIDEBAR  │ │ MAIN COLUMN (bg-[#EFF6F6] lg:rounded-[28px])      │ │
│ │ bg-[#1F9D97]  │ │ ┌───────────────────────────────────────────────┐ │ │
│ │               │ │ │ TOP HEADER (h-14 sm:h-16 bg-white, sticky)    │ │ │
│ │ [Logo]  [<]───┼─┤ │ Breadcrumb: Brand / Modul   [?] [↓] [User]   │ │ │
│ │               │ │ └───────────────────────────────────────────────┘ │ │
│ │  Menu 1       │ │ ┌───────────────────────────────────────────────┐ │ │
│ │ ╭Menu 2 (Act)─┴─┤ │ SCROLLABLE WORKSPACE (flex-1 overflow-y-auto) │ │ │
│ │  Menu 3         │ │ <main class="p-5 sm:p-8 max-w-[1320px] mx-auto│ │ │
│ │  Menu 4         │ │   - Module Header + Sub-Tab Pills (A, B, C, D)│ │ │
│ │                 │ │   - KPI Summary Strip (4-5 cards)             │ │ │
│ │ ┌─────────────┐ │ │   - Main Content Cards / Tables / Timeline    │ │ │
│ │ │ Pulse Card  │ │ │                                               │ │ │
│ │ │ (Progress)  │ │ └───────────────────────────────────────────────┘ │ │
│ │ └─────────────┘ │ ┌───────────────────────────────────────────────┐ │ │
│ │ [Santai | Pro]  │ │ PINNED FOOTER (bg-white, shrink-0)            │ │ │
│ └───────────────┘ │ │ User Aktif: [Role ▾]   |  Audit Log · Riwayat │ │ │
│                   │ └───────────────────────────────────────────────┘ │ │
│                   └───────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────────────┘
```

### Detail Spesifik App Shell
1. **Desktop Sidebar Collapsible (`<aside>`):**
   - Lebar terbuka: `w-60` (`240px`), lebar minimize: `w-[74px]`.
   - Transisi halus: `transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]`.
   - **Zero Icon Jump:** Ikon logo (`pl-[19px]`) dan ikon menu (`pl-3.5` + `pl-4`) memiliki koordinat X tetap. Teks label disembunyikan dengan transisi `opacity`, `max-width`, dan `margin-left`.
   - **Floating Toggle Handle:** Tombol bulat `w-6 h-6` di tepi kanan sidebar (`-right-3 top-5`) dengan ikon `ChevronLeft` yang berotasi `180deg` saat collapse.
   - **Active Nav Cutout (`.nav-cutout-active`):** Menu aktif menyatu mulus ke kanvas `#EFF6F6` di sebelah kanan dengan lekukan terbalik atas & bawah menggunakan `radial-gradient` (bekerja baik saat expanded maupun collapsed).
   - **Bottom Smart Pulse Card:** Kartu mini progres target utama (`bg-white/15 rounded-2xl`) dengan aksen lingkaran `#F7B7C4`, progress bar `#FDE068`, dan tombol CTA kuning (`.btn-pin-yellow`). Menggunakan animasi CSS `grid-rows-[1fr]` -> `grid-rows-[0fr]` saat sidebar collapsed.
   - **Language / Tone Switcher:** Pilihan 2 gaya bahasa (`Santai` untuk operasional harian vs `Pro` untuk istilah formal/eksekutif), berubah menjadi tombol bulat compact (`ID`/`PRO`) saat sidebar collapsed.
2. **Mobile Navigation Drawer (`lg:hidden`):**
   - Overlay `bg-[#1F1D48]/40` dengan drawer `w-64 bg-[#1F9D97]`, tombol menu hamburger di sisi kiri Top Header.
3. **Top Header (`h-14 sm:h-16 bg-white border-b border-[#D5E6E6]`):**
   - **Kiri:** Breadcrumb minimalis `Brand / Nama Modul Aktif` (warna brand `#1F9D97`, separator `/`, nama modul `#1F1D48`).
   - **Kanan (Icon-Only dengan Hover Tooltip):**
     - Tombol **Panduan (`HelpCircle`)**: Toggle global `showGuides` (default `false` = tampilan minimalis bersih; `true` = tampilkan semua deskripsi & keterangan fungsi di tiap modul).
     - Tombol **Export & Data (`Download`)**: Dropdown menu (`Export JSON Global`, `Export HTML Offline`, `Import JSON / HTML`, `Reset Default`).
     - **User Profile Pill:** Nama user aktif + avatar inisial bulat (`w-8 h-8 bg-[#D5F2F6] text-[#1F1D48]`).
4. **Pinned Bottom Footer (`bg-white border-t border-[#D5E6E6]`):**
   - **Kiri:** Selector `User Aktif` (simulasi peran/role untuk pencatatan riwayat perubahan).
   - **Kanan:** Strip 1 baris aktivitas terakhir (`User · Aksi (Timestamp)`) + tombol `Riwayat (N)` yang membuka **Audit Log History Modal**.

---

## 5. Pola Komponen UI & Standar UX (Reusable Patterns)

### Pola A: Icon-Only Toolbar dengan Hover Tooltip (`IconTooltipButton`)
Semua tombol utilitas sekunder (`Panduan`, `Export & Data`, `Salin Teks`, `CSV`, `JSON`, `Export HTML`, `Import`) **wajib tampil sebagai ikon saja** agar header & toolbar tetap lega. Teks label hanya muncul dalam tooltip gelap (`#1F1D48`) saat hover atau keyboard focus.

```tsx
// src/components/IconTooltipButton.tsx
import React from 'react';

interface IconTooltipButtonProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'title'> {
  label: string;
  tooltipAlign?: 'center' | 'left' | 'right';
  tooltipPosition?: 'bottom' | 'top';
  children: React.ReactNode;
}

export const IconTooltipButton: React.FC<IconTooltipButtonProps> = ({
  label,
  tooltipAlign = 'center',
  tooltipPosition = 'bottom',
  className = '',
  children,
  ...rest
}) => {
  const alignClass =
    tooltipAlign === 'right'
      ? 'right-0'
      : tooltipAlign === 'left'
      ? 'left-0'
      : 'left-1/2 -translate-x-1/2';
  const posClass =
    tooltipPosition === 'top' ? 'bottom-full mb-2' : 'top-full mt-2';

  return (
    <button
      aria-label={label}
      className={`group relative inline-flex items-center justify-center cursor-pointer ${className}`}
      {...rest}
    >
      {children}
      <span
        role="tooltip"
        className={`pointer-events-none absolute ${posClass} ${alignClass} z-50 px-2.5 py-1 rounded-lg bg-[#1F1D48] text-white text-[11px] font-medium whitespace-nowrap shadow-md opacity-0 scale-95 group-hover:opacity-100 group-hover:scale-100 group-focus-visible:opacity-100 group-focus-visible:scale-100 transition-all duration-150`}
      >
        {label}
      </span>
    </button>
  );
};
```

### Pola B: Minimalist Preview & Toggle Panduan (`showGuides`)
- **Default (`showGuides = false`):** Hilangkan paragraf penjelasan panjang, kotak tips, atau keterangan berulang. Biarkan angka, judul bagian, input, dan tombol aksi berbicara langsung sehingga mata tidak cepat lelah.
- **Aktif (`showGuides = true`):** Saat user klik ikon `?` di header atas, seluruh keterangan singkat (`text-xs text-slate-500 mt-0.5`) di bawah judul modul, kartu, dan sub-panel muncul secara kontekstual.

### Pola C: Module Header + Segmented Sub-Tabs
Setiap modul kompleks memecah fiturnya menjadi sub-tab berurutan di kanan atas header (bukan menumpuk semua fitur di satu halaman panjang atau menyembunyikan modul analisa besar di dalam modal kecil):

```tsx
<div className="flex flex-wrap items-end justify-between gap-4">
  <div>
    <h1 className="text-xl font-bold text-slate-900">Judul Modul</h1>
    {showGuides && (
      <p className="text-xs text-slate-500 mt-0.5">Deskripsi singkat modul...</p>
    )}
  </div>
  <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
    {tabs.map((t) => (
      <button
        key={t.id}
        onClick={() => setSubTab(t.id)}
        className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
          subTab === t.id
            ? 'bg-white text-blue-700 shadow-xs'
            : 'text-slate-600 hover:text-slate-900'
        }`}
      >
        {t.label}
      </button>
    ))}
  </div>
</div>
```

### Pola D: Executive KPI Summary Strip (4–5 Kartu Metrik)
Diletakkan langsung di bawah Module Header sebagai jangkar data live:
- Grid responsif: `grid grid-cols-2 lg:grid-cols-5 gap-3 tabular-nums` (atau `lg:grid-cols-4`).
- Struktur setiap kartu (`bg-white border border-slate-200 rounded-xl p-4`):
  1. Label metrik (`text-[11px] text-slate-500`)
  2. Nilai utama (`mt-1 text-lg font-bold` — warna `#1F9D97` untuk highlight, `#1F1D48` untuk netral)
  3. Sub-konteks singkat 1 baris (`text-[11px] text-slate-400`)

### Pola E: Tabel Data & Modal CRUD Terfokus
- **Tabel:** Header `bg-slate-50 text-[11px] font-semibold text-slate-500`, baris `divide-y divide-slate-100 text-xs hover:bg-blue-50/25`, angka rata kanan (`text-right tabular-nums whitespace-nowrap`).
- **Kolom Aksi:** Ikon kecil (`w-3.5 h-3.5`) dengan hover warna semantik (Teal/Blue untuk Analisa/Edit, Red untuk Hapus).
- **Modal Form Terfokus:** Modal Tambah/Edit hanya berisi field inti data entitas tersebut (misal: nama, nominal, target, kategori) + ringkasan kalkulasi live di bagian bawah modal. Fitur analisa mendalam diletakkan pada **Sub-Tab tersendiri**, bukan dijejalkan ke dalam modal tambah data.
- **No Browser Dialogs:** Dilarang menggunakan `window.alert()`, `window.confirm()`, atau `window.prompt()`. Gunakan custom modal konfirmasi dan floating toast notification (`fixed bottom-16 right-5 z-50 bg-slate-900 text-white text-xs`).

### Pola F: Timeline / Jadwal Kerja Multi-Skala (Standar Jadwal Seragam)
Gunakan satu layout timeline yang identik di semua modul penjadwalan (jangan gunakan istilah "Gantt Chart" di label antarmuka — gunakan **"Timeline"** atau nama modul langsung):
- **Single-Row Toolbar:** `Expand All`, `Collapse All`, Dropdown Filter Tahap/Kategori (`<select>`), Dropdown Filter PIC/Status (`<select>`), Segmented Pill Skala Waktu **5 Level** (`Hari`, `Minggu`, `Bulan`, `Per-Semester`, `Per Tahun`), dan tombol `+ Tambah Item`.
- **Grid 12 Kolom:**
  - `col-span-4`: Nama Tahap (dengan chevron expand/collapse, tanpa awalan berulang seperti "Fase 1:" jika sudah jelas) & item sub-tugas (`font-mono` kode + judul).
  - `col-span-2`: PIC / Status dropdown (`Belum`, `Jalan`, `Beres`) + input progres `%` + aksi hapus.
  - `col-span-6`: Bar timeline horizontal interaktif (klik langsung pada grid slot untuk memindahkan tanggal mulai) + label rentang durasi rata kanan (`tabular-nums`).

### Pola G: Kartu Strategi & Kalkulator Interaktif
- **Multi-Column Equal-Height Cards (`grid-cols-1 lg:grid-cols-3 gap-4`):** Contoh pada atribusi channel/sumber, tiap kartu memiliki: Header + badge persentase, slider interaktif, ringkasan kalkulasi real-time, dan 1 tombol CTA terstruktur di bagian bawah (`mt-auto`) untuk membuka modal panduan/pipeline detail.
- **Auto-Normalize Action:** Selalu sediakan tombol bantu seperti `"Ratakan ke 100%"` bila user mengatur beberapa slider persentase yang totalnya harus 100%.

### Pola H: Persistensi, Export/Import & Audit Trail
- **Auto-Save:** Seluruh state aplikasi tersimpan otomatis ke `localStorage` dengan fungsi `mergeWithDefaults()` agar pembaruan struktur data tidak merusak data lama user.
- **Portabilitas Data:** Mendukung Export `JSON` (backup penuh), `CSV` (olah di Excel/Spreadsheet), `Standalone HTML` (laporan rapi offline yang juga menyisipkan `<script type="application/json">` agar bisa di-import kembali), dan `Salin Teks` (siap tempel ke WhatsApp/Email).
- **Audit Log:** Setiap aksi ubah/tambah/hapus melewati wrapper `commitChange(updater, actionLabel)` yang otomatis mencatat `user`, `action`, dan `timestamp` (maks. 40 entri terbaru).

---

## 6. Checklist Kualitas UI/UX (Wajib Dipenuhi AI Studio)

- [ ] **Palet Konsisten:** Frame luar & sidebar `#1F9D97`, kanvas kerja `#EFF6F6`, kartu putih `#FFFFFF` ber-border `#C5DCDC`, teks utama `#1F1D48`, highlight `#FDE068`.
- [ ] **Sidebar Seamless Cutout:** Tab aktif menyatu ke kanvas `#EFF6F6` dan sidebar dapat di-collapse halus (`w-60` <-> `w-[74px]`) tanpa ikon bergeser.
- [ ] **Minimalis by Default:** `showGuides` default `false`; tidak ada blok teks penjelas yang memenuhi layar kecuali tombol `?` (Panduan) diaktifkan.
- [ ] **Icon-Only Utilities:** Tombol utilitas (Panduan, Export/Import, Copy, CSV, JSON, HTML) hanya menampilkan ikon dengan hover tooltip gelap `#1F1D48`.
- [ ] **Tabular Numbers & Bahasa Natural:** Semua angka memakai `.tabular-nums` dan format lokal (`Rp`, `%`, singkatan `jt`/`rb`), serta data awal realistis berbahasa Indonesia.
- [ ] **Responsive & Scroll Terkontrol:** Viewport terkunci (`h-screen overflow-hidden`), hanya area `<main>` yang scroll; header dan footer tetap terlihat.
- [ ] **Interaksi Real-Time:** Perubahan angka pada satu modul langsung memperbarui KPI ringkasan dan modul lain yang terhubung tanpa reload halaman.
