import {
  Layers,
  MessageCircle,
  Plus,
  ShoppingBag,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type {
  ConsultFormField,
  ConsultQuestionItem,
  FloatingCartPosition,
  GlobalCombinedCenterConfig,
  GlobalConsultCenterConfig,
} from '../types/builder';
import { ToggleSwitch } from './inspector/InspectorPrimitives';
import { ColorLibraryPicker } from './inspector/ColorLibraryPicker';

const POSITION_OPTIONS: { value: FloatingCartPosition; label: string }[] = [
  { value: 'bottom-floating', label: 'Bawah Tengah (Mengambang)' },
  { value: 'bottom-docked', label: 'Bawah Penuh (Menempel)' },
  { value: 'bottom-left', label: 'Bawah Kiri' },
  { value: 'bottom-right', label: 'Bawah Kanan' },
  { value: 'top-floating', label: 'Atas Tengah' },
  { value: 'top-left', label: 'Atas Kiri' },
  { value: 'top-right', label: 'Atas Kanan' },
];

function makeId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export function ConsultCenterSettingsPanel({
  consult,
  onChange,
}: {
  consult: GlobalConsultCenterConfig;
  onChange: (patch: Partial<GlobalConsultCenterConfig>) => void;
}) {
  const updateQuestion = (id: string, patch: Partial<ConsultQuestionItem>) => {
    onChange({
      questions: consult.questions.map((q) => (q.id === id ? { ...q, ...patch } : q)),
    });
  };

  const addQuestion = () => {
    onChange({
      questions: [
        ...consult.questions,
        { id: makeId('cq'), text: 'Pertanyaan baru...', tag: '' },
      ],
    });
  };

  const removeQuestion = (id: string) => {
    onChange({ questions: consult.questions.filter((q) => q.id !== id) });
  };

  const updateField = (id: string, patch: Partial<ConsultFormField>) => {
    onChange({
      formFields: consult.formFields.map((f) => (f.id === id ? { ...f, ...patch } : f)),
    });
  };

  const addField = () => {
    onChange({
      formFields: [
        ...consult.formFields,
        {
          id: makeId('cf'),
          label: 'Kolom Baru',
          placeholder: 'Masukkan keterangan...',
          type: 'text',
          required: false,
        },
      ],
    });
  };

  const removeField = (id: string) => {
    onChange({ formFields: consult.formFields.filter((f) => f.id !== id) });
  };

  return (
    <div className="space-y-4">
      {/* Master Switch Tanya Admin / Konsultasi */}
      <section className="bg-white rounded-2xl border border-[#DCE5EF] p-5 flex items-center justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-sm font-bold text-[#17243D]">
            Pengaturan Tanya Admin &amp; Konsultasi Global
          </h2>
          <p className="text-xs text-[#8FA4BF] mt-0.5 leading-relaxed">
            Atur bar melayang Tanya Admin, tampilan halaman penuh (tanpa pop-up), daftar pertanyaan cepat, formulir konsultasi, dan tombol kirim WhatsApp dari satu tempat.
          </p>
        </div>
        <ToggleSwitch
          checked={consult.enabled}
          onChange={(val) => onChange({ enabled: val })}
          label="Aktifkan Konsultasi Global"
        />
      </section>

      <div className={`space-y-4 ${!consult.enabled ? 'opacity-60' : ''}`}>
        {/* 1. Bar Melayang Tanya Admin (Gaya Gambar 2) */}
        <section className="bg-white rounded-2xl border border-[#DCE5EF] p-5 space-y-4">
          <div className="pb-3 border-b border-[#DCE5EF] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <MessageCircle className="w-4 h-4 text-[#00A873] shrink-0" />
              <div>
                <h3 className="text-sm font-bold text-[#17243D]">
                  Bar Melayang Tanya Admin
                </h3>
                <p className="text-xs text-[#8FA4BF]">
                  Pil mengambang di layar untuk membuka halaman Tanya Admin secara cepat.
                </p>
              </div>
            </div>
            <ToggleSwitch
              checked={consult.floatingEnabled}
              onChange={(val) => onChange({ floatingEnabled: val })}
              label="Tampilkan Bar Melayang"
            />
          </div>

          <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-[#F8FBFE] border border-[#DCE5EF]">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[#17243D]">
                Selalu Tampilkan di Semua Halaman
              </div>
              <p className="text-[11px] text-[#8FA4BF]">
                Tetap munculkan bar melayang Tanya Admin meskipun belum ada blok Konsultasi di kanvas.
              </p>
            </div>
            <ToggleSwitch
              checked={consult.floatingAlwaysShow}
              onChange={(val) => onChange({ floatingAlwaysShow: val })}
              label="Selalu tampilkan bar Tanya Admin"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#17243D] mb-1">
                Judul Bar
              </label>
              <input
                type="text"
                value={consult.floatingTitle}
                onChange={(e) => onChange({ floatingTitle: e.target.value })}
                placeholder="Tanya Admin"
                className="w-full px-3 py-2 text-xs rounded-xl border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#17243D] mb-1">
                Subjudul Kecil (Atas)
              </label>
              <input
                type="text"
                value={consult.floatingSubtitle}
                onChange={(e) => onChange({ floatingSubtitle: e.target.value })}
                placeholder="4 topik siap tanya"
                className="w-full px-3 py-2 text-xs rounded-xl border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#17243D] mb-1">
                Teks Tombol Kanan
              </label>
              <input
                type="text"
                value={consult.floatingActionLabel}
                onChange={(e) => onChange({ floatingActionLabel: e.target.value })}
                placeholder="Lihat Konsultasi"
                className="w-full px-3 py-2 text-xs rounded-xl border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <ColorLibraryPicker
              label="Warna Latar Bar"
              value={consult.floatingBg}
              onChange={(val) => onChange({ floatingBg: val })}
            />
            <ColorLibraryPicker
              label="Warna Teks Bar"
              value={consult.floatingTextColor}
              onChange={(val) => onChange({ floatingTextColor: val })}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#17243D] mb-1">
                Posisi Bar Melayang
              </label>
              <select
                value={consult.floatingPosition}
                onChange={(e) =>
                  onChange({ floatingPosition: e.target.value as FloatingCartPosition })
                }
                className="w-full px-3 py-2 text-xs rounded-xl border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
              >
                {POSITION_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#17243D] mb-1">
                Jarak dari Tepi ({consult.floatingOffsetY}px)
              </label>
              <input
                type="range"
                min={0}
                max={96}
                value={consult.floatingOffsetY}
                onChange={(e) => onChange({ floatingOffsetY: Number(e.target.value) })}
                className="w-full accent-[#00C98A] mt-2"
              />
            </div>
          </div>
        </section>

        {/* 2. Tampilan Halaman Penuh Tanya Admin (Bukan Pop-up) */}
        <section className="bg-white rounded-2xl border border-[#DCE5EF] p-5 space-y-4">
          <div className="pb-3 border-b border-[#DCE5EF]">
            <h3 className="text-sm font-bold text-[#17243D]">
              Tampilan Halaman Konsultasi &amp; Pengiriman WA
            </h3>
            <p className="text-xs text-[#8FA4BF] mt-0.5">
              Tampil sebagai halaman penuh dengan tombol Kembali, daftar pertanyaan, formulir, dan tombol kirim WhatsApp.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#17243D] mb-1">
                Judul Halaman
              </label>
              <input
                type="text"
                value={consult.pageTitle}
                onChange={(e) => onChange({ pageTitle: e.target.value })}
                placeholder="Konsultasi & Tanya Admin"
                className="w-full px-3 py-2 text-xs rounded-xl border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#17243D] mb-1">
                Teks Tombol Kembali
              </label>
              <input
                type="text"
                value={consult.backButtonLabel}
                onChange={(e) => onChange({ backButtonLabel: e.target.value })}
                placeholder="Kembali"
                className="w-full px-3 py-2 text-xs rounded-xl border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#17243D] mb-1">
                Keterangan Singkat
              </label>
              <input
                type="text"
                value={consult.pageSubtitle}
                onChange={(e) => onChange({ pageSubtitle: e.target.value })}
                placeholder="Pilih pertanyaan atau isi formulir di bawah lalu kirim ke WhatsApp."
                className="w-full px-3 py-2 text-xs rounded-xl border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#17243D] mb-1">
                Nomor WhatsApp Tujuan Tanya Admin
              </label>
              <input
                type="text"
                value={consult.whatsappNumber}
                onChange={(e) => onChange({ whatsappNumber: e.target.value })}
                placeholder="6281234567890"
                className="w-full px-3 py-2 text-xs rounded-xl border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#17243D] mb-1">
                Teks Tombol Kirim WA
              </label>
              <input
                type="text"
                value={consult.sendButtonLabel}
                onChange={(e) => onChange({ sendButtonLabel: e.target.value })}
                placeholder="Kirim ke WhatsApp"
                className="w-full px-3 py-2 text-xs rounded-xl border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#17243D] mb-1">
                Kalimat Pembuka Pesan WhatsApp
              </label>
              <textarea
                rows={2}
                value={consult.whatsappIntro}
                onChange={(e) => onChange({ whatsappIntro: e.target.value })}
                placeholder="Halo Admin, saya ingin berkonsultasi:"
                className="w-full px-3 py-2 text-xs rounded-xl border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
              />
            </div>
            <div className="sm:col-span-2">
              <ColorLibraryPicker
                label="Warna Aksen Halaman Konsultasi"
                value={consult.accentColor}
                onChange={(val) => onChange({ accentColor: val })}
              />
            </div>
          </div>
        </section>

        {/* 3. Daftar Pertanyaan Cepat */}
        <section className="bg-white rounded-2xl border border-[#DCE5EF] p-5 space-y-3">
          <div className="pb-3 border-b border-[#DCE5EF] flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-[#17243D]">
                Daftar Pertanyaan Cepat ({consult.questions.length})
              </h3>
              <p className="text-xs text-[#8FA4BF]">
                Pengunjung bisa memilih satu atau beberapa pertanyaan sebelum kirim ke WhatsApp.
              </p>
            </div>
            <button
              type="button"
              onClick={addQuestion}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#00C98A] hover:bg-[#00B37B] text-white text-xs font-semibold cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah</span>
            </button>
          </div>

          <div className="space-y-2">
            {consult.questions.map((q, idx) => (
              <div
                key={q.id}
                className="flex items-center gap-2 p-2.5 rounded-xl bg-[#FAFBFD] border border-[#DCE5EF]"
              >
                <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 text-[11px] font-bold flex items-center justify-center shrink-0">
                  {idx + 1}
                </span>
                <input
                  type="text"
                  value={q.text}
                  onChange={(e) => updateQuestion(q.id, { text: e.target.value })}
                  placeholder="Tulis pilihan pertanyaan..."
                  className="flex-1 min-w-0 px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
                />
                <button
                  type="button"
                  onClick={() => removeQuestion(q.id)}
                  aria-label="Hapus pertanyaan"
                  className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* 4. Formulir Konsultasi & Info Tambahan */}
        <section className="bg-white rounded-2xl border border-[#DCE5EF] p-5 space-y-4">
          <div className="pb-3 border-b border-[#DCE5EF] flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-[#17243D]">
                Formulir &amp; Info Tambahan
              </h3>
              <p className="text-xs text-[#8FA4BF]">
                Kolom data yang diisi pengunjung di halaman Tanya Admin.
              </p>
            </div>
            <button
              type="button"
              onClick={addField}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#17243D] hover:bg-[#233554] text-white text-xs font-semibold cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Kolom</span>
            </button>
          </div>

          <div className="space-y-2.5">
            {consult.formFields.map((field) => (
              <div
                key={field.id}
                className="p-3 rounded-xl bg-[#FAFBFD] border border-[#DCE5EF] space-y-2"
              >
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={field.label}
                    onChange={(e) => updateField(field.id, { label: e.target.value })}
                    placeholder="Label kolom"
                    className="px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
                  />
                  <input
                    type="text"
                    value={field.placeholder || ''}
                    onChange={(e) => updateField(field.id, { placeholder: e.target.value })}
                    placeholder="Contoh isian"
                    className="px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
                  />
                  <div className="flex items-center gap-1.5">
                    <select
                      value={field.type}
                      onChange={(e) =>
                        updateField(field.id, {
                          type: e.target.value as ConsultFormField['type'],
                        })
                      }
                      className="flex-1 px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
                    >
                      <option value="text">Teks</option>
                      <option value="tel">Nomor HP</option>
                      <option value="textarea">Catatan Panjang</option>
                    </select>
                    <label className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#51637D] px-1.5 cursor-pointer shrink-0">
                      <input
                        type="checkbox"
                        checked={Boolean(field.required)}
                        onChange={(e) => updateField(field.id, { required: e.target.checked })}
                        className="accent-[#00C98A]"
                      />
                      Wajib
                    </label>
                    <button
                      type="button"
                      onClick={() => removeField(field.id)}
                      aria-label="Hapus kolom"
                      className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="pt-2 border-t border-[#DCE5EF] grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#17243D] mb-1">
                Judul Info Tambahan
              </label>
              <input
                type="text"
                value={consult.extraInfoTitle}
                onChange={(e) => onChange({ extraInfoTitle: e.target.value })}
                placeholder="Jam Layanan Admin"
                className="w-full px-3 py-2 text-xs rounded-xl border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#17243D] mb-1">
                Isi Info Tambahan
              </label>
              <input
                type="text"
                value={consult.extraInfoText}
                onChange={(e) => onChange({ extraInfoText: e.target.value })}
                placeholder="Senin - Sabtu, 08.00 - 20.00 WIB"
                className="w-full px-3 py-2 text-xs rounded-xl border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
              />
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

export function CombinedCenterSettingsPanel({
  combined,
  shoppingCount,
  consultCount,
  onChange,
}: {
  combined: GlobalCombinedCenterConfig;
  shoppingCount: number;
  consultCount: number;
  onChange: (patch: Partial<GlobalCombinedCenterConfig>) => void;
}) {
  return (
    <div className="space-y-4">
      {/* Mode Kombinasi */}
      <section className="bg-white rounded-2xl border border-[#DCE5EF] p-5 space-y-4">
        <div className="pb-3 border-b border-[#DCE5EF] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Layers className="w-4 h-4 text-[#00A873] shrink-0" />
            <div>
              <h2 className="text-sm font-bold text-[#17243D]">
                Mode Kombinasi (Belanja + Konsultasi)
              </h2>
              <p className="text-xs text-[#8FA4BF] mt-0.5">
                Gabungkan bar melayang menjadi satu (Atas: Belanja, Bawah: Konsultasi) dan satukan halamannya saat diklik.
              </p>
            </div>
          </div>
          <span className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] text-[#17243D]">
            Terdeteksi: {shoppingCount} Belanja · {consultCount} Konsultasi
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {(
            [
              {
                id: 'auto' as const,
                title: 'Otomatis',
                desc: 'Gabung otomatis bila kanvas memiliki Belanja & Konsultasi.',
              },
              {
                id: 'always' as const,
                title: 'Selalu Gabung',
                desc: 'Selalu tampilkan bar kombinasi di halaman.',
              },
              {
                id: 'off' as const,
                title: 'Nonaktif (Pisah)',
                desc: 'Tampilkan bar Belanja dan Konsultasi secara terpisah.',
              },
            ]
          ).map((opt) => {
            const active = combined.mode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChange({ mode: opt.id })}
                className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                  active
                    ? 'border-[#00C98A] bg-[#ECFDF6]/60 ring-2 ring-[#00C98A]/15'
                    : 'border-[#DCE5EF] bg-[#FAFBFD] hover:border-[#8FA4BF]'
                }`}
              >
                <div className="text-xs font-bold text-[#17243D]">{opt.title}</div>
                <div className="text-[11px] text-[#51637D] mt-0.5 leading-snug">{opt.desc}</div>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <div>
            <label className="block text-xs font-semibold text-[#17243D] mb-1">
              Posisi Bar Kombinasi
            </label>
            <select
              value={combined.position}
              onChange={(e) =>
                onChange({ position: e.target.value as FloatingCartPosition })
              }
              className="w-full px-3 py-2 text-xs rounded-xl border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
            >
              {POSITION_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#17243D] mb-1">
              Jarak dari Tepi ({combined.offsetY}px)
            </label>
            <input
              type="range"
              min={0}
              max={96}
              value={combined.offsetY}
              onChange={(e) => onChange({ offsetY: Number(e.target.value) })}
              className="w-full accent-[#00C98A] mt-2"
            />
          </div>
        </div>
      </section>

      {/* Bagian Atas Bar: Belanja */}
      <section className="bg-white rounded-2xl border border-[#DCE5EF] p-5 space-y-4">
        <div className="pb-3 border-b border-[#DCE5EF] flex items-center gap-2">
          <ShoppingBag className="w-4 h-4 text-rose-500 shrink-0" />
          <div>
            <h3 className="text-sm font-bold text-[#17243D]">
              Bar Bagian Atas — Belanja
            </h3>
            <p className="text-xs text-[#8FA4BF]">
              Menampilkan jumlah item, total harga, dan tombol aksi cepat belanja.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[#17243D] mb-1">
              Teks Tombol Kanan
            </label>
            <input
              type="text"
              value={combined.shopActionLabel}
              onChange={(e) => onChange({ shopActionLabel: e.target.value })}
              placeholder="Lihat Pesanan"
              className="w-full px-3 py-2 text-xs rounded-xl border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#17243D] mb-1">
              Subjudul Saat Kosong
            </label>
            <input
              type="text"
              value={combined.shopEmptySubtitle}
              onChange={(e) => onChange({ shopEmptySubtitle: e.target.value })}
              placeholder="Keranjang Belanja"
              className="w-full px-3 py-2 text-xs rounded-xl border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#17243D] mb-1">
              Judul Saat Kosong
            </label>
            <input
              type="text"
              value={combined.shopEmptyTitle}
              onChange={(e) => onChange({ shopEmptyTitle: e.target.value })}
              placeholder="Belum ada pesanan"
              className="w-full px-3 py-2 text-xs rounded-xl border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <ColorLibraryPicker
            label="Warna Latar Belanja (Atas)"
            value={combined.shopBg}
            onChange={(val) => onChange({ shopBg: val })}
          />
          <ColorLibraryPicker
            label="Warna Teks Belanja (Atas)"
            value={combined.shopTextColor}
            onChange={(val) => onChange({ shopTextColor: val })}
          />
        </div>
      </section>

      {/* Bagian Bawah Bar: Konsultasi */}
      <section className="bg-white rounded-2xl border border-[#DCE5EF] p-5 space-y-4">
        <div className="pb-3 border-b border-[#DCE5EF] flex items-center gap-2">
          <MessageCircle className="w-4 h-4 text-[#00A873] shrink-0" />
          <div>
            <h3 className="text-sm font-bold text-[#17243D]">
              Bar Bagian Bawah — Konsultasi
            </h3>
            <p className="text-xs text-[#8FA4BF]">
              Menampilkan ajakan Tanya Admin di bagian bawah bar melayang.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[#17243D] mb-1">
              Subjudul Kecil
            </label>
            <input
              type="text"
              value={combined.consultSubtitle}
              onChange={(e) => onChange({ consultSubtitle: e.target.value })}
              placeholder="Butuh bantuan?"
              className="w-full px-3 py-2 text-xs rounded-xl border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#17243D] mb-1">
              Judul Konsultasi
            </label>
            <input
              type="text"
              value={combined.consultTitle}
              onChange={(e) => onChange({ consultTitle: e.target.value })}
              placeholder="Tanya Admin"
              className="w-full px-3 py-2 text-xs rounded-xl border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#17243D] mb-1">
              Teks Tombol Kanan
            </label>
            <input
              type="text"
              value={combined.consultActionLabel}
              onChange={(e) => onChange({ consultActionLabel: e.target.value })}
              placeholder="Lihat Konsultasi"
              className="w-full px-3 py-2 text-xs rounded-xl border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <ColorLibraryPicker
            label="Warna Latar Konsultasi (Bawah)"
            value={combined.consultBg}
            onChange={(val) => onChange({ consultBg: val })}
          />
          <ColorLibraryPicker
            label="Warna Teks Konsultasi (Bawah)"
            value={combined.consultTextColor}
            onChange={(val) => onChange({ consultTextColor: val })}
          />
        </div>
      </section>

      {/* Tampilan Halaman Penuh Kombinasi (Gaya Gambar 3) */}
      <section className="bg-white rounded-2xl border border-[#DCE5EF] p-5 space-y-4">
        <div className="pb-3 border-b border-[#DCE5EF] flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#00A873] shrink-0" />
          <div>
            <h3 className="text-sm font-bold text-[#17243D]">
              Halaman Penuh Kombinasi
            </h3>
            <p className="text-xs text-[#8FA4BF]">
              Tampil sebagai satu halaman penuh berisi Ringkasan Belanja di atas dan Konsultasi di bawah.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[#17243D] mb-1">
              Judul Halaman
            </label>
            <input
              type="text"
              value={combined.pageTitle}
              onChange={(e) => onChange({ pageTitle: e.target.value })}
              placeholder="Pesanan & Konsultasi"
              className="w-full px-3 py-2 text-xs rounded-xl border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#17243D] mb-1">
              Teks Tombol Kembali
            </label>
            <input
              type="text"
              value={combined.backButtonLabel}
              onChange={(e) => onChange({ backButtonLabel: e.target.value })}
              placeholder="Kembali"
              className="w-full px-3 py-2 text-xs rounded-xl border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#17243D] mb-1">
              Judul Kartu Atas (Belanja)
            </label>
            <input
              type="text"
              value={combined.shopSectionTitle}
              onChange={(e) => onChange({ shopSectionTitle: e.target.value })}
              placeholder="Ringkasan Belanja"
              className="w-full px-3 py-2 text-xs rounded-xl border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#17243D] mb-1">
              Judul Kartu Bawah (Konsultasi)
            </label>
            <input
              type="text"
              value={combined.consultSectionTitle}
              onChange={(e) => onChange({ consultSectionTitle: e.target.value })}
              placeholder="Konsultasi & Tanya Admin"
              className="w-full px-3 py-2 text-xs rounded-xl border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-[#17243D] mb-1">
              Teks Tombol Kirim WA Gabungan
            </label>
            <input
              type="text"
              value={combined.combinedSendLabel}
              onChange={(e) => onChange({ combinedSendLabel: e.target.value })}
              placeholder="Kirim Pesanan & Konsultasi via WhatsApp"
              className="w-full px-3 py-2 text-xs rounded-xl border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
            />
          </div>
          <div className="sm:col-span-2">
            <ColorLibraryPicker
              label="Warna Aksen Halaman Kombinasi"
              value={combined.accentColor}
              onChange={(val) => onChange({ accentColor: val })}
            />
          </div>
        </div>
      </section>
    </div>
  );
}
