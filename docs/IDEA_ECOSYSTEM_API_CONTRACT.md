# IDEA Ecosystem Backend — API Contract (Cross-Subdomain / Cross-Domain Ready)

Dokumen ini menjadi acuan integrasi untuk frontend terpisah (**IDEA Design PWA** dan **IDEA Control Center**) yang berjalan di subdomain atau domain berbeda (misalnya `https://design.idea.id`, `https://admin.idea.id`, atau domain eksternal).

## 1. Prinsip Arsitektur & Kompatibilitas
- **Login & Akun Existing Terjaga**: Menggunakan tabel `users` dan `sessions` IDEA Studio yang sudah ada. Endpoint lama `/api/auth/login`, `/api/auth/me`, `/api/auth/register`, dan `/api/auth/logout` tidak diubah.
- **Role & SaaS IDEA Studio Tidak Diubah**: Control Center hanya menampilkan role & plan IDEA Studio secara *read-only*.
- **Isolasi Data**: Seluruh data IDEA Design & Control Center tersimpan terpisah (`idea_eco_*` di PostgreSQL atau `.data/idea-ecosystem.json` di dev/local).

## 2. Pengaturan CORS untuk Frontend Terpisah
Set variabel environment di server backend:
```env
ECOSYSTEM_ALLOWED_ORIGINS=https://design.idea.id,https://admin.idea.id,https://*.idea.id
ECOSYSTEM_ENCRYPTION_KEY=<minimal-32-karakter-acak-untuk-enkripsi-api-key>
```
Atau kelola dinamis melalui Control Center: `PATCH /api/ecosystem/admin/settings` dengan field `allowedOrigins`.
- Pola wildcard `*` ditolak otomatis untuk keamanan autentikasi.
- Untuk permintaan cross-domain, gunakan **`Authorization: Bearer <accessToken>`** (disimpan di memory React/state SPA, bukan `localStorage`).

## 3. Auth Compatibility & Profil Ekosistem
| Method | Endpoint | Auth | Fungsi |
|---|---|---|---|
| `POST` | `/api/ecosystem/auth/exchange` | Public (Allowlisted Origin) | Login akun existing dan menerima `accessToken` (`Bearer`) + profil lengkap `/api/ecosystem/me` |
| `POST` | `/api/ecosystem/auth/logout` | Bearer / Cookie | Mengakhiri sesi aktif |
| `GET` | `/api/ecosystem/me` | Signed-in | Profil akun, akses IDEA Studio (read-only), entitlement paket IDEA Design, akses Control Center, daftar produk |
| `GET` | `/api/design/packages` | Public | Daftar paket aktif IDEA Design (`IDEA Basic`, `IDEA Plus Asisten`, `IDEA Plus Setting API`) |

## 4. IDEA Control Center API (`/api/ecosystem/admin/*`)
Seluruh endpoint di bawah ini wajib login dengan role **`super_admin`**.
- **Dashboard**: `GET /api/ecosystem/admin/dashboard`
- **Products**: `GET /api/ecosystem/admin/products`, `PATCH /api/ecosystem/admin/products/:productId`
- **Users (Read-Only terhadap role IDEA Studio)**: `GET /api/ecosystem/admin/users`, `GET /api/ecosystem/admin/users/:userId`
- **Packages**: `GET /api/ecosystem/admin/packages`, `POST /api/ecosystem/admin/packages`, `PATCH /api/ecosystem/admin/packages/:packageId`, `DELETE /api/ecosystem/admin/packages/:packageId`
- **Subscriptions**: `GET /api/ecosystem/admin/subscriptions`, `POST /api/ecosystem/admin/subscriptions`, `PATCH /api/ecosystem/admin/subscriptions/:subscriptionId` (mendukung `action: activate | renew | suspend | cancel`, `packageId`, `graceDays`, `customAccess`, `customStorageLimitMb`)
- **Payments**: `GET /api/ecosystem/admin/payments`, `POST /api/ecosystem/admin/payments`, `POST /api/ecosystem/admin/payments/:paymentId/confirm`, `POST /api/ecosystem/admin/payments/:paymentId/reconcile`
- **AI & API Providers**: `GET /api/ecosystem/admin/ai-providers`, `POST /api/ecosystem/admin/ai-providers`, `PATCH /api/ecosystem/admin/ai-providers/:providerId`, `POST /api/ecosystem/admin/ai-providers/:providerId/test`, `DELETE /api/ecosystem/admin/ai-providers/:providerId`
- **Storage**: `GET /api/ecosystem/admin/storage`, `PATCH /api/ecosystem/admin/storage/limits`, `DELETE /api/ecosystem/admin/storage/assets/:assetId`
- **Analytics**: `GET /api/ecosystem/admin/analytics`
- **Audit Logs**: `GET /api/ecosystem/admin/audit-logs?limit=100`
- **Settings**: `GET /api/ecosystem/admin/settings`, `PATCH /api/ecosystem/admin/settings`
- **Template Engine (Superadmin)**: `GET /api/ecosystem/admin/design-templates`, `POST /api/ecosystem/admin/design-templates`, `PATCH /api/ecosystem/admin/design-templates/:templateId`, `DELETE /api/ecosystem/admin/design-templates/:templateId`

## 5. IDEA Design API (`/api/design/*`)
Seluruh endpoint di bawah ini wajib login (`Authorization: Bearer <token>` atau cookie sesi) dan menerapkan isolasi kepemilikan per pengguna + validasi paket aktif.

### Projects (Fabric.js JSON + Autosave/Restore)
- `GET /api/design/projects` (tetap bisa dibaca *read-only* walau langganan berakhir)
- `POST /api/design/projects` (opsional kirim `sourceTemplateId` untuk membuat dari template)
- `GET /api/design/projects/:projectId` (termasuk daftar metadata revisi)
- `PATCH /api/design/projects/:projectId`
- `POST /api/design/projects/:projectId/autosave` (`{ fabricJson, thumbnailDataUrl?, assistantHistory? }`)
- `POST /api/design/projects/:projectId/restore` (`{ revision? }`)
- `DELETE /api/design/projects/:projectId`

### Templates
- `GET /api/design/templates?category=&platform=` (otomatis menandai `locked: true` untuk template Premium pada paket Basic)
- `GET /api/design/templates/:templateId`

### Pinterest Explore (Resmi, Tanpa Scraping)
- `GET /api/design/pinterest/search-link?q=&category=`
- `GET /api/design/projects/:projectId/pinterest-refs`
- `POST /api/design/projects/:projectId/pinterest-refs` (hanya menerima URL resmi `https://www.pinterest.com/...` atau `https://pin.it/...`)
- `DELETE /api/design/projects/:projectId/pinterest-refs/:refId`

### BYO AI API Keys & AI Proxy (Khusus Paket `IDEA Plus Setting API`)
- `GET /api/design/ai-keys` (hanya mengembalikan `maskedApiKey`, tidak pernah plaintext)
- `POST /api/design/ai-keys` (disimpan terenkripsi AES-256-GCM; default `enabled: false` hingga lolos test koneksi)
- `POST /api/design/ai-keys/:keyId/test` (memvalidasi koneksi ke provider resmi & mengaktifkan key jika sukses)
- `PATCH /api/design/ai-keys/:keyId`
- `DELETE /api/design/ai-keys/:keyId`
- `POST /api/design/ai/execute` (`action`: `generate_image | generate_background | edit_image | enhance_image | image_variations | assistant_copy`)

### Assets (WebP / PNG / JPEG) & Remove Background
- `GET /api/design/assets`
- `POST /api/design/assets` (`{ dataUrl, filename, projectId? }` — validasi magic bytes & kuota storage paket)
- `GET /api/design/assets/:assetId/file` (khusus pemilik aset atau Super Admin)
- `DELETE /api/design/assets/:assetId`
- `POST /api/design/remove-background` (`{ mode: "local" | "cloud" }`)
