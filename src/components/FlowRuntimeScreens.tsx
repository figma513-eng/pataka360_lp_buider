import React, { useState } from 'react';
import {
  ArrowLeft,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  MessageCircle,
  QrCode,
  ShieldCheck,
  Sparkles,
  Upload,
  Wallet,
} from 'lucide-react';
import {
  FlowPaymentMethodItem,
  PageTheme,
  ProjectFlowConfig,
  SplashScreenConfig,
} from '../types/builder';
import { BuyerTransactionSession } from '../utils/flowConfig';
import { formatRupiah } from '../utils/cartHelpers';

/* ============================================================================
 * 1. SPLASH SCREEN OVERLAY (Instant loading cover on Live Web, iOS, Android, Flow)
 * ========================================================================== */
export function FlowSplashOverlay({
  splash,
  fadingOut = false,
  positionMode = 'fixed',
  compactPreview = false,
  onSkip,
}: {
  splash: SplashScreenConfig;
  fadingOut?: boolean;
  positionMode?: 'fixed' | 'absolute';
  compactPreview?: boolean;
  onSkip?: () => void;
}) {
  const showLogo = splash.showLogo !== false;
  const showTitle = splash.showTitle !== false;
  const showSubtitle = splash.showSubtitle !== false;
  const bgMode = splash.bgMode || (splash.bgImageUrl ? 'image' : 'gradient');
  const transitionMode = splash.transitionMode || 'auto';
  const overlayOpacity =
    typeof splash.bgOverlayOpacity === 'number'
      ? Math.max(0, Math.min(85, splash.bgOverlayOpacity)) / 100
      : 0.38;

  const bgStyle: React.CSSProperties = {
    backgroundColor: splash.bgColor || '#1F9D97',
    backgroundImage:
      bgMode === 'image' && splash.bgImageUrl
        ? `url("${splash.bgImageUrl}")`
        : bgMode === 'gradient' && splash.bgGradientTo
        ? `linear-gradient(160deg, ${splash.bgColor || '#1F9D97'} 0%, ${splash.bgGradientTo} 100%)`
        : undefined,
    backgroundSize: bgMode === 'image' && splash.bgImageUrl ? 'cover' : undefined,
    backgroundPosition: bgMode === 'image' && splash.bgImageUrl ? 'center' : undefined,
    color: splash.textColor || '#FFFFFF',
  };

  return (
    <div
      data-flow-splash="1"
      style={bgStyle}
      onClick={transitionMode === 'auto' ? onSkip : undefined}
      className={`${
        positionMode === 'fixed' ? 'fixed inset-0 z-[120]' : 'absolute inset-0 z-[70]'
      } flex flex-col items-center justify-between overflow-hidden select-none transition-opacity duration-300 ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Image background scrim for readable logo/text */}
      {bgMode === 'image' && splash.bgImageUrl && (
        <div
          aria-hidden="true"
          style={{ backgroundColor: `rgba(15, 23, 42, ${overlayOpacity})` }}
          className="pointer-events-none absolute inset-0"
        />
      )}

      {/* Subtle decorative radial highlights (non-image modes) */}
      {!(bgMode === 'image' && splash.bgImageUrl) && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 -right-20 w-64 h-64 rounded-full bg-white/12 blur-2xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -left-20 w-72 h-72 rounded-full bg-black/10 blur-2xl"
          />
        </>
      )}

      <div className="h-8 shrink-0" />

      {/* Center Brand Identity */}
      <div className="relative z-10 flex flex-col items-center text-center px-6 max-w-[320px]">
        {showLogo &&
          (splash.logoUrl ? (
            <img
              src={splash.logoUrl}
              alt={splash.title}
              className={`${
                compactPreview ? 'w-14 h-14' : 'w-20 h-20'
              } rounded-2xl object-cover shadow-lg ring-2 ring-white/25 mb-3 bg-white/15`}
            />
          ) : (
            <div
              className={`${
                compactPreview ? 'w-12 h-12 text-lg' : 'w-16 h-16 text-2xl'
              } rounded-2xl bg-white/18 backdrop-blur-xs border border-white/25 flex items-center justify-center font-extrabold tracking-tight shadow-lg mb-3`}
            >
              {(splash.title || 'ID').trim().slice(0, 2).toUpperCase()}
            </div>
          ))}
        {showTitle && (
          <h1
            className={`${
              compactPreview ? 'text-lg' : 'text-2xl'
            } font-extrabold tracking-tight leading-tight drop-shadow-xs`}
          >
            {splash.title || 'Toko Kami'}
          </h1>
        )}
        {showSubtitle && splash.subtitle && (
          <p
            className={`${
              compactPreview ? 'text-[10.5px] mt-1' : 'text-xs mt-1.5'
            } opacity-90 leading-snug max-w-[240px]`}
          >
            {splash.subtitle}
          </p>
        )}

        {/* Transition control: Auto Next dots OR explicit Tombol Next */}
        {transitionMode === 'button' ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSkip?.();
            }}
            style={{
              backgroundColor: splash.nextButtonBg || '#FFFFFF',
              color: splash.nextButtonTextColor || '#17243D',
            }}
            className={`${
              compactPreview ? 'mt-4 px-5 py-2 text-xs' : 'mt-6 px-7 py-2.5 text-sm'
            } rounded-full font-bold shadow-lg hover:opacity-95 active:scale-[0.98] transition-all cursor-pointer inline-flex items-center gap-1.5`}
          >
            <span>{splash.nextButtonLabel || 'Masuk'}</span>
            <span aria-hidden="true">→</span>
          </button>
        ) : (
          <div className="mt-4 flex items-center gap-1.5 opacity-85" aria-hidden="true">
            <span className="w-1.5 h-1.5 rounded-full bg-current animate-bounce [animation-delay:-0.2s]" />
            <span className="w-1.5 h-1.5 rounded-full bg-current animate-bounce [animation-delay:-0.1s]" />
            <span className="w-1.5 h-1.5 rounded-full bg-current animate-bounce" />
          </div>
        )}
      </div>

      {/* Optional Hero Accent Image at Bottom (Foodgo style) */}
      {splash.heroImageUrl ? (
        <div className="relative z-10 w-full flex justify-center pt-2 px-4">
          <img
            src={splash.heroImageUrl}
            alt=""
            className={`${
              compactPreview ? 'max-h-24' : 'max-h-44'
            } w-auto object-contain drop-shadow-2xl`}
          />
        </div>
      ) : (
        <div className="pb-6 text-[10px] font-medium opacity-70 tracking-wide relative z-10">
          {transitionMode === 'button' ? '' : 'Memuat tampilan terbaik…'}
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 2. PAYMENT METHOD ICON HELPER
 * ========================================================================== */
function PaymentMethodIcon({ type }: { type: FlowPaymentMethodItem['type'] }) {
  if (type === 'qris') return <QrCode className="w-4 h-4 shrink-0" />;
  if (type === 'ewallet') return <Wallet className="w-4 h-4 shrink-0" />;
  if (type === 'cod') return <CreditCard className="w-4 h-4 shrink-0" />;
  if (type === 'wa_confirm') return <MessageCircle className="w-4 h-4 shrink-0" />;
  return <Building2 className="w-4 h-4 shrink-0" />;
}

/* ============================================================================
 * 3. PAYMENT METHOD SELECTION SCREEN (Dedicated step when enabled)
 * ========================================================================== */
export function FlowPaymentMethodScreen({
  theme,
  flowConfig,
  totalAmount,
  itemCount,
  selectedMethodId,
  onSelectMethod,
  onBack,
  onContinue,
}: {
  theme: PageTheme;
  flowConfig: ProjectFlowConfig;
  totalAmount: number;
  itemCount: number;
  selectedMethodId: string;
  onSelectMethod: (id: string) => void;
  onBack: () => void;
  onContinue: () => void;
}) {
  const accent = theme.accentColor || '#1F9D97';
  const enabledMethods = flowConfig.paymentMethods.filter((m) => m.enabled);

  return (
    <div className="p-3.5 space-y-3 pb-24">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onBack}
          style={{ borderColor: theme.borderColor, color: theme.textColor }}
          className="w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 hover:opacity-80 cursor-pointer"
          aria-label="Kembali ke Checkout"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div className="min-w-0">
          <h2 className="text-sm font-bold leading-tight truncate">Pilih Metode Pembayaran</h2>
          <p className="text-[11px] opacity-65 truncate">
            {itemCount} item · {totalAmount > 0 ? formatRupiah(totalAmount) : 'Sesuai konfirmasi Admin'}
          </p>
        </div>
      </div>

      {/* Ringkasan Singkat */}
      <div
        style={{ backgroundColor: theme.cardBg, borderColor: theme.borderColor }}
        className="rounded-2xl border p-3 flex items-center justify-between gap-2"
      >
        <div>
          <div className="text-[10.5px] opacity-65">Total Pembayaran</div>
          <div className="text-base font-extrabold tabular-nums" style={{ color: accent }}>
            {totalAmount > 0 ? formatRupiah(totalAmount) : 'Konfirmasi Admin'}
          </div>
        </div>
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-semibold">
          <ShieldCheck className="w-3 h-3" />
          Aman &amp; Tersimpan
        </span>
      </div>

      {/* Daftar Metode Pembayaran */}
      <div className="space-y-2">
        {enabledMethods.map((method) => {
          const isSelected = method.id === selectedMethodId;
          return (
            <button
              key={method.id}
              type="button"
              onClick={() => onSelectMethod(method.id)}
              style={{
                backgroundColor: theme.cardBg,
                borderColor: isSelected ? accent : theme.borderColor,
              }}
              className={`w-full text-left rounded-2xl border p-3 flex items-start gap-3 transition-all cursor-pointer ${
                isSelected ? 'ring-2 ring-emerald-500/20 shadow-xs' : 'hover:opacity-95'
              }`}
            >
              <div
                style={{
                  backgroundColor: isSelected ? accent : undefined,
                  color: isSelected ? '#FFFFFF' : accent,
                }}
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                  isSelected ? '' : 'bg-slate-100'
                }`}
              >
                <PaymentMethodIcon type={method.type} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold leading-snug">{method.label}</div>
                {method.bankOrProvider && (
                  <div className="text-[10.5px] opacity-65 mt-0.5 truncate">
                    {method.bankOrProvider}
                    {method.accountNumber ? ` · ${method.accountNumber}` : ''}
                  </div>
                )}
                {method.instructions && (
                  <div className="text-[10px] opacity-60 mt-1 line-clamp-2 leading-snug">
                    {method.instructions}
                  </div>
                )}
              </div>
              <div
                style={{ borderColor: isSelected ? accent : '#CBD5E1' }}
                className="w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 mt-0.5"
              >
                {isSelected && (
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: accent }} />
                )}
              </div>
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={onContinue}
        style={{ backgroundColor: accent }}
        className="w-full py-3 px-4 rounded-xl text-white text-xs font-bold shadow-sm hover:opacity-95 transition-opacity cursor-pointer"
      >
        Lanjut ke Pembayaran
      </button>
    </div>
  );
}

/* ============================================================================
 * 4. PAYMENT & CONFIRMATION SCREEN (Resilient across reload / m-Banking switch)
 * ========================================================================== */
export function FlowPaymentConfirmScreen({
  theme,
  flowConfig,
  session,
  onChangeSession,
  onBack,
  onConfirmAndSendWa,
  onCancelOrder,
}: {
  theme: PageTheme;
  flowConfig: ProjectFlowConfig;
  session: BuyerTransactionSession;
  onChangeSession: (patch: Partial<BuyerTransactionSession>) => void;
  onBack: () => void;
  onConfirmAndSendWa: () => void;
  onCancelOrder: () => void;
}) {
  const [copiedAccount, setCopiedAccount] = useState(false);
  const [copiedTotal, setCopiedTotal] = useState(false);
  const accent = theme.accentColor || '#1F9D97';
  const enabledMethods = flowConfig.paymentMethods.filter((m) => m.enabled);
  const activeMethod =
    enabledMethods.find((m) => m.id === session.selectedPaymentId) ?? enabledMethods[0];

  const handleCopyText = async (text: string, kind: 'account' | 'total') => {
    try {
      await navigator.clipboard.writeText(text);
      if (kind === 'account') {
        setCopiedAccount(true);
        window.setTimeout(() => setCopiedAccount(false), 2000);
      } else {
        setCopiedTotal(true);
        window.setTimeout(() => setCopiedTotal(false), 2000);
      }
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="p-3.5 space-y-3 pb-24">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onBack}
            style={{ borderColor: theme.borderColor, color: theme.textColor }}
            className="w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 hover:opacity-80 cursor-pointer"
            aria-label="Kembali"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <h2 className="text-sm font-bold leading-tight truncate">
              {flowConfig.paymentConfirmTitle || 'Pembayaran & Konfirmasi'}
            </h2>
            <p className="text-[10.5px] font-mono opacity-65 truncate">{session.orderId}</p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[9.5px] font-bold shrink-0">
          <ShieldCheck className="w-3 h-3" />
          Tersimpan
        </span>
      </div>

      {/* Auto-Resume Reassurance Info */}
      <div className="rounded-xl bg-amber-50/90 border border-amber-200/80 px-3 py-2 text-[10.5px] text-amber-900 leading-snug">
        Aman pindah ke <strong>m-Banking / e-Wallet</strong> — halaman konfirmasi ini tetap tersimpan otomatis saat Anda kembali.
      </div>

      {/* Total Tagihan */}
      <div
        style={{ backgroundColor: theme.cardBg, borderColor: theme.borderColor }}
        className="rounded-2xl border p-3.5 space-y-2"
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="text-[10.5px] opacity-65">Total Tagihan ({session.itemCount} item)</div>
            <div className="text-lg font-extrabold tabular-nums mt-0.5" style={{ color: accent }}>
              {session.totalAmount > 0 ? formatRupiah(session.totalAmount) : 'Sesuai Konfirmasi Admin'}
            </div>
          </div>
          {session.totalAmount > 0 && (
            <button
              type="button"
              onClick={() => void handleCopyText(String(session.totalAmount), 'total')}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10.5px] font-semibold cursor-pointer"
            >
              {copiedTotal ? (
                <>
                  <Check className="w-3 h-3 text-emerald-600" />
                  <span className="text-emerald-700">Disalin</span>
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" />
                  <span>Salin Nominal</span>
                </>
              )}
            </button>
          )}
        </div>

        {/* Inline Switcher Metode Pembayaran jika ada > 1 */}
        {enabledMethods.length > 1 && (
          <div className="pt-2 border-t flex flex-wrap gap-1.5" style={{ borderColor: theme.borderColor }}>
            {enabledMethods.map((m) => {
              const active = m.id === activeMethod?.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() =>
                    onChangeSession({
                      selectedPaymentId: m.id,
                      selectedPaymentLabel: m.label,
                    })
                  }
                  style={active ? { backgroundColor: accent, color: '#FFFFFF', borderColor: accent } : { borderColor: theme.borderColor }}
                  className={`px-2.5 py-1 rounded-lg border text-[10.5px] font-semibold transition-colors cursor-pointer ${
                    active ? '' : 'opacity-75 hover:opacity-100'
                  }`}
                >
                  {m.bankOrProvider || m.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Detail Rekening / QRIS */}
      {activeMethod && (
        <div
          style={{ backgroundColor: theme.cardBg, borderColor: theme.borderColor }}
          className="rounded-2xl border p-3.5 space-y-2.5"
        >
          <div className="flex items-center gap-2">
            <div
              style={{ color: accent }}
              className="w-8 h-8 rounded-xl bg-slate-100 flex items-center justify-center shrink-0"
            >
              <PaymentMethodIcon type={activeMethod.type} />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold leading-tight">{activeMethod.label}</div>
              {activeMethod.bankOrProvider && (
                <div className="text-[10.5px] opacity-65">{activeMethod.bankOrProvider}</div>
              )}
            </div>
          </div>

          {activeMethod.type === 'qris' ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-3 flex flex-col items-center text-center gap-2">
              {activeMethod.qrisImageUrl ? (
                <img
                  src={activeMethod.qrisImageUrl}
                  alt="Kode QRIS"
                  className="w-44 h-44 object-contain rounded-lg bg-white p-1.5 border border-slate-200"
                />
              ) : (
                <div className="w-32 h-32 rounded-xl bg-white border border-slate-200 flex flex-col items-center justify-center text-slate-400 gap-1">
                  <QrCode className="w-12 h-12 text-slate-700" />
                  <span className="text-[9.5px] font-semibold">QRIS Toko</span>
                </div>
              )}
              {activeMethod.accountName && (
                <div className="text-[11px] font-bold text-slate-800">{activeMethod.accountName}</div>
              )}
            </div>
          ) : activeMethod.accountNumber ? (
            <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[10px] text-slate-500">Nomor Rekening / Akun</div>
                <div className="text-sm font-extrabold font-mono text-slate-900 tracking-wide truncate">
                  {activeMethod.accountNumber}
                </div>
                {activeMethod.accountName && (
                  <div className="text-[10.5px] text-slate-600 truncate">
                    a.n. {activeMethod.accountName}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() =>
                  void handleCopyText(activeMethod.accountNumber!.replace(/\s+/g, ''), 'account')
                }
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-[10.5px] font-semibold shrink-0 cursor-pointer"
              >
                {copiedAccount ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="text-emerald-700">Tersalin</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Salin</span>
                  </>
                )}
              </button>
            </div>
          ) : null}

          {activeMethod.instructions && (
            <p className="text-[10.5px] opacity-75 leading-relaxed">{activeMethod.instructions}</p>
          )}
        </div>
      )}

      {/* Bagian Konfirmasi Pembayaran */}
      <div
        style={{ backgroundColor: theme.cardBg, borderColor: theme.borderColor }}
        className="rounded-2xl border p-3.5 space-y-2.5"
      >
        <div className="text-xs font-bold">Konfirmasi Pembayaran</div>
        <p className="text-[10.5px] opacity-70 leading-snug">
          {flowConfig.paymentConfirmNote ||
            'Setelah transfer, isi nama pengirim lalu kirim konfirmasi ke WhatsApp Admin.'}
        </p>

        <div className="space-y-2">
          <div>
            <label className="block text-[10.5px] font-semibold opacity-80 mb-1">
              Nama Pengirim / Pemilik Rekening
            </label>
            <input
              type="text"
              value={session.senderName || ''}
              onChange={(e) => onChangeSession({ senderName: e.target.value })}
              placeholder={session.customerName || 'Contoh: Budi Santoso'}
              style={{ borderColor: theme.borderColor }}
              className="w-full px-3 py-2 rounded-xl border bg-white/80 text-slate-900 text-xs outline-none focus:ring-2 focus:ring-emerald-500/30"
            />
          </div>

          <div>
            <label className="block text-[10.5px] font-semibold opacity-80 mb-1">
              Lampiran Bukti Transfer (Opsional)
            </label>
            <label
              style={{ borderColor: theme.borderColor }}
              className="w-full px-3 py-2 rounded-xl border border-dashed bg-slate-50/70 hover:bg-slate-100/70 flex items-center justify-between gap-2 text-[11px] text-slate-600 cursor-pointer transition-colors"
            >
              <span className="inline-flex items-center gap-1.5 truncate">
                <Upload className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span className="truncate">
                  {session.proofFileName || 'Pilih screenshot bukti transfer'}
                </span>
              </span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    onChangeSession({ proofFileName: file.name });
                  }
                }}
              />
              <span className="text-[10px] font-bold text-emerald-700 shrink-0">Pilih</span>
            </label>
          </div>
        </div>

        <button
          type="button"
          onClick={onConfirmAndSendWa}
          style={{ backgroundColor: accent }}
          className="w-full py-3 px-4 rounded-xl text-white text-xs font-bold flex items-center justify-center gap-2 shadow-sm hover:opacity-95 transition-opacity cursor-pointer"
        >
          <MessageCircle className="w-4 h-4 shrink-0" />
          <span>Saya Sudah Bayar · Konfirmasi ke WA</span>
        </button>

        <button
          type="button"
          onClick={onCancelOrder}
          className="w-full py-1.5 text-[10.5px] font-medium opacity-60 hover:opacity-100 cursor-pointer"
        >
          Batalkan &amp; Kembali ke Beranda
        </button>
      </div>
    </div>
  );
}

/* ============================================================================
 * 5. SUCCESS / CONFIRMATION SCREEN (Foodgo-style crisp success card)
 * ========================================================================== */
export function FlowPaymentSuccessScreen({
  theme,
  flowConfig,
  session,
  onOpenWa,
  onBackHome,
}: {
  theme: PageTheme;
  flowConfig: ProjectFlowConfig;
  session: BuyerTransactionSession | null;
  onOpenWa?: () => void;
  onBackHome: () => void;
}) {
  const accent = theme.accentColor || '#1F9D97';

  return (
    <div className="min-h-[70%] flex items-center justify-center p-5">
      <div
        style={{ backgroundColor: theme.cardBg, borderColor: theme.borderColor }}
        className="w-full max-w-[340px] rounded-3xl border p-6 text-center shadow-[0_14px_34px_rgba(15,23,42,0.08)] space-y-4"
      >
        <div
          style={{ backgroundColor: accent }}
          className="w-16 h-16 rounded-full mx-auto flex items-center justify-center text-white shadow-lg"
        >
          <CheckCircle2 className="w-9 h-9" strokeWidth={2.2} />
        </div>

        <div className="space-y-1.5">
          <h2 className="text-lg font-extrabold tracking-tight" style={{ color: accent }}>
            {flowConfig.successTitle || 'Pesanan Berhasil!'}
          </h2>
          <p className="text-xs opacity-75 leading-relaxed">
            {flowConfig.successSubtitle ||
              'Terima kasih! Pesanan Anda sudah tercatat dan segera dikonfirmasi oleh Admin.'}
          </p>
        </div>

        {session && (
          <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3 text-left space-y-1.5 text-[11px] text-slate-700">
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-500">Kode Pesanan</span>
              <span className="font-mono font-bold text-slate-900">{session.orderId}</span>
            </div>
            {session.selectedPaymentLabel && (
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500">Metode</span>
                <span className="font-semibold text-slate-900 truncate">
                  {session.selectedPaymentLabel}
                </span>
              </div>
            )}
            {session.totalAmount > 0 && (
              <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200/70">
                <span className="text-slate-500">Total</span>
                <span className="font-extrabold tabular-nums" style={{ color: accent }}>
                  {formatRupiah(session.totalAmount)}
                </span>
              </div>
            )}
          </div>
        )}

        <div className="space-y-2 pt-1">
          {onOpenWa && session?.waUrl && (
            <button
              type="button"
              onClick={onOpenWa}
              className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Buka Chat WhatsApp Admin</span>
            </button>
          )}
          <button
            type="button"
            onClick={onBackHome}
            style={{ backgroundColor: accent }}
            className="w-full py-2.5 px-4 rounded-xl text-white text-xs font-bold hover:opacity-95 transition-opacity cursor-pointer"
          >
            {flowConfig.successBackLabel || 'Kembali ke Beranda'}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 6. PENDING TRANSACTION RESUME BANNER (Safety net on Beranda)
 * ========================================================================== */
export function FlowPendingTransactionBanner({
  session,
  accentColor,
  onResume,
  onDismiss,
}: {
  session: BuyerTransactionSession;
  accentColor?: string;
  onResume: () => void;
  onDismiss: () => void;
}) {
  const accent = accentColor || '#1F9D97';
  return (
    <div
      data-pending-tx-banner="1"
      className="mx-3 mt-2.5 mb-1 rounded-2xl bg-white border border-amber-200 shadow-sm px-3 py-2.5 flex items-center justify-between gap-2.5"
    >
      <div className="flex items-center gap-2 min-w-0">
        <span className="w-7 h-7 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
          <Sparkles className="w-3.5 h-3.5" />
        </span>
        <div className="min-w-0">
          <div className="text-[11px] font-bold text-slate-900 truncate">
            Pesanan {session.orderId} belum selesai
          </div>
          <div className="text-[10px] text-slate-500 truncate">
            {session.step === 'payment_confirm'
              ? 'Lanjutkan pembayaran & konfirmasi'
              : 'Lanjutkan pilih metode pembayaran'}
          </div>
        </div>
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onResume}
          style={{ backgroundColor: accent }}
          className="px-2.5 py-1.5 rounded-lg text-white text-[10.5px] font-bold cursor-pointer hover:opacity-95"
        >
          Lanjut
        </button>
        <button
          type="button"
          onClick={onDismiss}
          title="Hapus pengingat pesanan"
          className="px-1.5 py-1 text-[10px] text-slate-400 hover:text-slate-700 cursor-pointer"
        >
          ✕
        </button>
      </div>
    </div>
  );
}
