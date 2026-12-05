import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import {
  MapPin,
  Navigation,
  Search,
  Check,
  AlertCircle,
  ExternalLink,
  Copy,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  Gift,
  Phone,
  Crosshair,
  SlidersHorizontal,
  X,
  Link2,
} from 'lucide-react';
import type {
  BusinessCategoryId,
  CourierBillingMode,
  CourierBillingPolicy,
  CourierEstimatorConfig,
  CourierServiceConfig,
  CourierServiceId,
  StoreLocationConfig,
} from '../types/builder';
import {
  buildMerchantCourierAppLinks,
  calculateCourierQuote,
  calculateCourierRoute,
  DEFAULT_FALLBACK_STORE_COORDS,
  extractGoogleMapsUrl,
  formatRpCourier,
  getBillingModeMeta,
  getStoreLocationMeta,
  hasValidStoreCoordinates,
  parseCoordinateInput,
  resolveCourierFeeLabel,
  resolveEffectiveBillingMode,
  resolveGoogleMapsInput,
  reverseGeocodeOsm,
  searchAddressOsm,
  type BuyerCourierSelection,
  type NominatimPlaceSuggestion,
  type RouteCalculationResult,
} from '../utils/courierEstimator';

function createPinDivIcon(color: '#DC2626' | '#059669' | '#2563EB', label: string): L.DivIcon {
  return L.divIcon({
    className: 'lb-leaflet-pin-icon',
    html: `<div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%);pointer-events:auto;">
      <div style="background:${color};color:#fff;font-size:10px;font-weight:700;padding:2px 7px;border-radius:999px;white-space:nowrap;box-shadow:0 2px 6px rgba(15,23,42,0.28);border:1.5px solid #fff;margin-bottom:2px;font-family:system-ui,sans-serif;">${label}</div>
      <svg width="26" height="32" viewBox="0 0 26 32" fill="none" xmlns="http://www.w3.org/2000/svg" style="filter:drop-shadow(0 2px 4px rgba(15,23,42,0.35));">
        <path d="M13 1C6.925 1 2 5.925 2 12C2 19.65 13 31 13 31C13 31 24 19.65 24 12C24 5.925 19.075 1 13 1Z" fill="${color}" stroke="#FFFFFF" stroke-width="2"/>
        <circle cx="13" cy="12" r="4.2" fill="#FFFFFF"/>
      </svg>
    </div>`,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

function isLikelyMobileDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '');
}

/* ============================================================================
 * 1. Merchant Real-App Shortcut Bar (Gojek, Grab, Maxim, Chat Kurir Lokal, GMaps)
 * ========================================================================== */
export interface MerchantRealAppShortcutsBarProps {
  storeName?: string;
  storeLocation?: StoreLocationConfig;
  localCourierPhone?: string;
  feeLabel?: 'Ongkir' | 'Biaya Transport';
  compact?: boolean;
}

export const MerchantRealAppShortcutsBar: React.FC<MerchantRealAppShortcutsBarProps> = ({
  storeName,
  storeLocation,
  localCourierPhone,
  feeLabel = 'Ongkir',
  compact = false,
}) => {
  const [customerInput, setCustomerInput] = useState('');
  const [parsedBuyer, setParsedBuyer] = useState<{ lat: number; lng: number } | null>(null);
  const [resolvingLink, setResolvingLink] = useState(false);
  const [copiedNotice, setCopiedNotice] = useState<string | null>(null);
  const resolveSeqRef = useRef(0);

  const handleCustomerInputChange = (val: string) => {
    setCustomerInput(val);
    const seq = ++resolveSeqRef.current;
    const parsed = parseCoordinateInput(val);
    setParsedBuyer(parsed);
    if (!parsed && extractGoogleMapsUrl(val)) {
      setResolvingLink(true);
      void resolveGoogleMapsInput(val).then((res) => {
        if (resolveSeqRef.current !== seq) return;
        setResolvingLink(false);
        if (res.ok) {
          setParsedBuyer({ lat: res.lat, lng: res.lng });
        }
      });
    } else {
      setResolvingLink(false);
    }
  };

  const links = useMemo(
    () =>
      buildMerchantCourierAppLinks({
        storeName,
        storeLocation,
        buyerLat: parsedBuyer?.lat,
        buyerLng: parsedBuyer?.lng,
        buyerAddress: !parsedBuyer && customerInput.trim() ? customerInput.trim() : undefined,
        localCourierPhone,
        feeLabel,
      }),
    [storeName, storeLocation, parsedBuyer, customerInput, localCourierPhone, feeLabel]
  );

  const copySummary = () => {
    const sLat = storeLocation?.lat;
    const sLng = storeLocation?.lng;
    const parts: string[] = [];
    if (typeof sLat === 'number' && typeof sLng === 'number') {
      parts.push(`Titik Jemput (${storeName || 'Toko'}): https://maps.google.com/?q=${sLat.toFixed(6)},${sLng.toFixed(6)}`);
    }
    if (parsedBuyer) {
      parts.push(`Tujuan Pembeli: https://maps.google.com/?q=${parsedBuyer.lat.toFixed(6)},${parsedBuyer.lng.toFixed(6)}`);
    } else if (customerInput.trim()) {
      parts.push(`Tujuan Pembeli: ${customerInput.trim()}`);
    }
    if (parts.length === 0) return;
    navigator.clipboard?.writeText(parts.join('\n')).catch(() => {});
    setCopiedNotice('Titik koordinat disalin');
    window.setTimeout(() => setCopiedNotice(null), 2000);
  };

  const handleShortcutClick = (e: React.MouseEvent<HTMLAnchorElement>, mobileScheme?: string) => {
    if (mobileScheme && isLikelyMobileDevice()) {
      // Attempt native app deep link on mobile while letting universal link stay safe fallback
      const iframe = document.createElement('iframe');
      iframe.style.display = 'none';
      iframe.src = mobileScheme;
      document.body.appendChild(iframe);
      window.setTimeout(() => {
        try {
          document.body.removeChild(iframe);
        } catch {
          // ignore
        }
      }, 1200);
      e.preventDefault();
      // Fallback to universal link if app didn't intercept
      const href = e.currentTarget.href;
      window.setTimeout(() => {
        if (!document.hidden) {
          window.location.href = href;
        }
      }, 700);
    }
  };

  return (
    <div className={`rounded-xl border border-[#DCE5EF] bg-white ${compact ? 'p-2.5 space-y-2' : 'p-3 space-y-2.5'}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[11.5px] font-bold text-[#17243D]">
            Cek {feeLabel} Asli di Aplikasi HP
          </div>
          <p className="text-[10px] text-[#64748B] leading-snug mt-0.5">
            Klik untuk langsung membuka Gojek, Grab, Maxim, atau chat kurir lokal untuk cek tarif real-time.
          </p>
        </div>
        {(hasValidStoreCoordinates(storeLocation) || parsedBuyer || customerInput.trim()) && (
          <button
            type="button"
            onClick={copySummary}
            className="inline-flex items-center gap-1 h-7 px-2 rounded-md border border-[#DCE5EF] bg-[#F8FBFE] hover:border-[#00C98A] text-[10px] font-semibold text-[#17243D] cursor-pointer shrink-0 whitespace-nowrap"
          >
            {copiedNotice ? <Check className="w-3 h-3 text-[#00A873]" /> : <Copy className="w-3 h-3 text-[#5B708B]" />}
            <span>{copiedNotice || 'Salin Titik'}</span>
          </button>
        )}
      </div>

      {/* Opsional tempel link/koordinat pembeli dari WA untuk langsung buka rute / kirim ke kurir lokal */}
      <div className="space-y-1">
        <div className="relative">
          <input
            type="text"
            value={customerInput}
            onChange={(e) => handleCustomerInputChange(e.target.value)}
            placeholder="Opsional: tempel link Google Maps (maps.app.goo.gl) / koordinat pembeli..."
            className="w-full h-8 px-2.5 pr-7 text-[10.5px] rounded-lg border border-[#DCE5EF] bg-[#F8FBFE] focus:bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
          />
          {customerInput && (
            <button
              type="button"
              onClick={() => handleCustomerInputChange('')}
              aria-label="Hapus input"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded text-[#8FA4BF] hover:text-[#17243D] flex items-center justify-center cursor-pointer"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
        {resolvingLink && (
          <div className="text-[9.5px] text-[#5B708B]">Membaca titik koordinat dari link Google Maps...</div>
        )}
        {!resolvingLink && parsedBuyer && (
          <div className="text-[9.5px] font-medium text-[#059669]">
            Titik tujuan terbaca ({parsedBuyer.lat.toFixed(5)}, {parsedBuyer.lng.toFixed(5)}) — tombol rute & kurir siap dibuka.
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
        {links.map((item) => (
          <a
            key={item.id}
            href={item.href}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => handleShortcutClick(e, item.mobileScheme)}
            className="flex items-center justify-between gap-1.5 px-2.5 py-2 rounded-lg border border-[#DCE5EF] hover:border-[#00C98A] transition-colors text-left group min-h-[42px]"
            style={{ backgroundColor: item.brandBg }}
          >
            <div className="min-w-0">
              <div
                className="text-[11px] font-bold truncate leading-tight"
                style={{ color: item.brandColor }}
              >
                {item.label}
              </div>
              <div className="text-[9.5px] text-[#5B708B] truncate leading-tight mt-0.5">
                {item.sublabel}
              </div>
            </div>
            <ExternalLink
              className="w-3 h-3 shrink-0 opacity-70 group-hover:opacity-100"
              style={{ color: item.brandColor }}
            />
          </a>
        ))}
      </div>
    </div>
  );
};

/* ============================================================================
 * 2. Merchant Store Location Picker Card (Profil Usaha)
 * ========================================================================== */
export interface StoreLocationPickerCardProps {
  businessCategory?: BusinessCategoryId;
  storeName?: string;
  value?: StoreLocationConfig;
  onChange: (next: StoreLocationConfig) => void;
}

export const StoreLocationPickerCard: React.FC<StoreLocationPickerCardProps> = ({
  businessCategory,
  storeName,
  value,
  onChange,
}) => {
  const meta = getStoreLocationMeta(businessCategory);
  const loc = value || {};
  const hasCoords = hasValidStoreCoordinates(loc);

  const [pasteText, setPasteText] = useState('');
  const [pasteLoading, setPasteLoading] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'info' | 'err'; text: string } | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<NominatimPlaceSuggestion[]>([]);
  const [searching, setSearching] = useState(false);

  const mapDivRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const autoResolveTimerRef = useRef<number | null>(null);
  const lastAutoResolvedRef = useRef<string>('');

  const applyCoordinates = async (
    lat: number,
    lng: number,
    explicitAddress?: string,
    placeName?: string
  ) => {
    const roundedLat = Number(lat.toFixed(6));
    const roundedLng = Number(lng.toFixed(6));
    const initialAddress = explicitAddress || placeName || loc.address;
    onChange({
      ...loc,
      lat: roundedLat,
      lng: roundedLng,
      address: initialAddress,
      label: meta.pinLabel,
    });
    setStatusMsg({
      type: 'ok',
      text: placeName
        ? `Titik terbaca: ${placeName} (${roundedLat}, ${roundedLng})`
        : `Titik tersimpan (${roundedLat}, ${roundedLng})`,
    });
    if (!explicitAddress) {
      const addr = await reverseGeocodeOsm(roundedLat, roundedLng);
      const combinedAddr =
        placeName && addr && !addr.toLowerCase().includes(placeName.toLowerCase().slice(0, 18))
          ? `${placeName} — ${addr}`
          : placeName || addr;
      onChange({
        ...loc,
        lat: roundedLat,
        lng: roundedLng,
        address: combinedAddr,
        label: meta.pinLabel,
      });
    }
  };

  useEffect(() => {
    if (!showMap || !mapDivRef.current) return;
    const initLat = hasValidStoreCoordinates(loc) ? loc.lat! : DEFAULT_FALLBACK_STORE_COORDS.lat;
    const initLng = hasValidStoreCoordinates(loc) ? loc.lng! : DEFAULT_FALLBACK_STORE_COORDS.lng;

    if (!mapRef.current) {
      const map = L.map(mapDivRef.current, { zoomControl: true }).setView([initLat, initLng], 15);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap',
      }).addTo(map);

      const marker = L.marker([initLat, initLng], {
        draggable: true,
        icon: createPinDivIcon('#DC2626', meta.pinLabel),
      }).addTo(map);

      marker.on('dragend', () => {
        const pos = marker.getLatLng();
        void applyCoordinates(pos.lat, pos.lng);
      });

      map.on('click', (e: L.LeafletMouseEvent) => {
        marker.setLatLng(e.latlng);
        void applyCoordinates(e.latlng.lat, e.latlng.lng);
      });

      mapRef.current = map;
      markerRef.current = marker;
      window.setTimeout(() => map.invalidateSize(), 180);
    } else {
      markerRef.current?.setLatLng([initLat, initLng]);
      mapRef.current.setView([initLat, initLng], mapRef.current.getZoom());
      window.setTimeout(() => mapRef.current?.invalidateSize(), 120);
    }

    return () => {
      // Keep instance alive while open; destroy on unmount/hide via separate effect
    };
  }, [showMap]);

  useEffect(() => {
    if (!showMap && mapRef.current) {
      mapRef.current.remove();
      mapRef.current = null;
      markerRef.current = null;
    }
  }, [showMap]);

  useEffect(() => {
    if (showMap && mapRef.current && markerRef.current && hasValidStoreCoordinates(loc)) {
      markerRef.current.setLatLng([loc.lat!, loc.lng!]);
      mapRef.current.panTo([loc.lat!, loc.lng!]);
    }
  }, [loc.lat, loc.lng, showMap]);

  useEffect(() => {
    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        markerRef.current = null;
      }
    };
  }, []);

  const handleGetGps = () => {
    if (!navigator.geolocation) {
      setStatusMsg({ type: 'err', text: 'Browser tidak mendukung GPS.' });
      return;
    }
    setGpsLoading(true);
    setStatusMsg(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsLoading(false);
        setShowMap(true);
        void applyCoordinates(pos.coords.latitude, pos.coords.longitude);
      },
      () => {
        setGpsLoading(false);
        setStatusMsg({
          type: 'info',
          text: 'GPS tidak diizinkan di browser ini. Tempel link Google Maps atau klik langsung di peta di bawah.',
        });
        setShowMap(true);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleApplyPaste = async (rawOverride?: string) => {
    if (autoResolveTimerRef.current) {
      window.clearTimeout(autoResolveTimerRef.current);
      autoResolveTimerRef.current = null;
    }
    const trimmed = (rawOverride ?? pasteText).trim();
    if (!trimmed) {
      setStatusMsg({
        type: 'err',
        text: 'Tempel link Google Maps (termasuk maps.app.goo.gl) atau koordinat lokasi usaha.',
      });
      return;
    }
    lastAutoResolvedRef.current = trimmed;
    setPasteLoading(true);
    setStatusMsg(null);
    const resolved = await resolveGoogleMapsInput(trimmed);
    setPasteLoading(false);
    if (!resolved.ok) {
      setStatusMsg({
        type: 'err',
        text: resolved.error,
      });
      return;
    }
    setPasteText('');
    setShowMap(true);
    void applyCoordinates(resolved.lat, resolved.lng, undefined, resolved.placeName);
  };

  useEffect(() => {
    const trimmed = pasteText.trim();
    if (!trimmed || pasteLoading || trimmed === lastAutoResolvedRef.current) return;
    const looksComplete =
      Boolean(parseCoordinateInput(trimmed)) ||
      /(?:maps\.app\.goo\.gl|goo\.gl\/maps|g\.page|share\.google)\/[A-Za-z0-9_-]{6,}/i.test(trimmed);
    if (!looksComplete) return;
    autoResolveTimerRef.current = window.setTimeout(() => {
      void handleApplyPaste(trimmed);
    }, 450);
    return () => {
      if (autoResolveTimerRef.current) {
        window.clearTimeout(autoResolveTimerRef.current);
        autoResolveTimerRef.current = null;
      }
    };
  }, [pasteText, pasteLoading]);

  const handleSearchPlace = async () => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 3) return;
    // Smart fallback: if user pasted a Google Maps link or coordinate into search box
    if (extractGoogleMapsUrl(trimmed) || parseCoordinateInput(trimmed)) {
      setSearching(true);
      const resolved = await resolveGoogleMapsInput(trimmed);
      setSearching(false);
      if (resolved.ok) {
        setSearchQuery('');
        setSearchResults([]);
        void applyCoordinates(resolved.lat, resolved.lng, undefined, resolved.placeName);
        return;
      }
    }
    setSearching(true);
    const items = await searchAddressOsm(trimmed);
    setSearchResults(items);
    setSearching(false);
  };

  return (
    <div className="rounded-xl border border-[#DCE5EF] bg-[#F8FBFE] p-3.5 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-[#00A873] shrink-0" />
            <h3 className="text-[12px] font-bold text-[#17243D]">
              3. {meta.title}
            </h3>
          </div>
          <p className="text-[10.5px] text-[#5B708B] mt-0.5 leading-snug">
            {meta.subtitle}
          </p>
        </div>
        <span
          className={`text-[10px] font-bold px-2 py-0.5 rounded-md shrink-0 whitespace-nowrap ${
            hasCoords
              ? 'bg-[#ECFDF6] text-[#059669] border border-[#00C98A]/40'
              : 'bg-amber-50 text-amber-800 border border-amber-200'
          }`}
        >
          {hasCoords ? 'Titik Aktif' : 'Belum Diatur'}
        </span>
      </div>

      {/* Default #1: Masukkan Link Google Maps */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label className="block text-[10.5px] font-bold text-[#17243D]">
            Masukkan Link Lokasi Google Maps
          </label>
          <a
            href="https://www.google.com/maps"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#2563EB] hover:underline shrink-0"
          >
            <span>Buka Google Maps</span>
            <ExternalLink className="w-2.5 h-2.5" />
          </a>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="relative flex-1 min-w-0">
            <Link2 className="w-3.5 h-3.5 text-[#7C8FA6] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              onPaste={(e) => {
                const pasted = e.clipboardData?.getData('text') || '';
                if (pasted && (extractGoogleMapsUrl(pasted) || parseCoordinateInput(pasted))) {
                  e.preventDefault();
                  setPasteText(pasted);
                  void handleApplyPaste(pasted);
                }
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void handleApplyPaste();
                }
              }}
              placeholder="Tempel link share Google Maps (maps.app.goo.gl)..."
              className="w-full h-9 pl-7 pr-2.5 text-[11px] rounded-lg border border-[#CBD7E6] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
            />
          </div>
          <button
            type="button"
            onClick={() => void handleApplyPaste()}
            disabled={pasteLoading}
            className="h-9 px-3.5 rounded-lg bg-[#00C98A] hover:bg-[#00B37B] disabled:opacity-60 text-white text-[11px] font-bold cursor-pointer shrink-0"
          >
            {pasteLoading ? 'Membaca...' : 'Terapkan'}
          </button>
        </div>
      </div>

      {/* Sekunder #2: Ambil Titik Lokasi (GPS + Peta) */}
      <div className="space-y-1.5">
        <div className="text-[10px] font-semibold text-[#64748B]">
          Atau ambil titik lokasi langsung:
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleGetGps}
            disabled={gpsLoading}
            className="inline-flex items-center justify-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-lg border border-[#DCE5EF] bg-white hover:border-[#17243D] disabled:opacity-60 text-[#17243D] text-[11px] font-semibold transition-colors cursor-pointer"
          >
            <Crosshair className="w-3.5 h-3.5 text-[#17243D] shrink-0" />
            <span>{gpsLoading ? 'Mengambil GPS...' : 'Ambil Titik dari GPS'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowMap((v) => !v)}
            className="inline-flex items-center justify-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-lg border border-[#DCE5EF] bg-white hover:border-[#00C98A] text-[#17243D] text-[11px] font-semibold transition-colors cursor-pointer"
          >
            <MapPin className="w-3.5 h-3.5 text-[#00A873] shrink-0" />
            <span>{showMap ? 'Sembunyikan Peta' : 'Pilih / Geser Pin di Peta'}</span>
          </button>
        </div>
      </div>

      {statusMsg && (
        <div
          className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-[10.5px] font-medium ${
            statusMsg.type === 'ok'
              ? 'bg-[#ECFDF6] border border-[#00C98A]/40 text-[#059669]'
              : statusMsg.type === 'info'
                ? 'bg-amber-50 border border-amber-200 text-amber-900'
                : 'bg-rose-50 border border-rose-200 text-rose-700'
          }`}
        >
          <div className="flex items-center gap-1.5 min-w-0">
            {statusMsg.type === 'ok' ? (
              <Check className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            )}
            <span className="leading-snug">{statusMsg.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setStatusMsg(null)}
            aria-label="Tutup pesan"
            className="p-0.5 opacity-60 hover:opacity-100 cursor-pointer shrink-0"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      )}

      {/* Interactive Leaflet Map Picker */}
      {showMap && (
        <div className="space-y-2 rounded-xl border border-[#DCE5EF] bg-white p-2.5">
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void handleSearchPlace();
                }
              }}
              placeholder="Cari nama jalan / kelurahan / kota..."
              className="flex-1 min-w-0 h-8 px-2.5 text-[11px] rounded-lg border border-[#DCE5EF] bg-[#F8FBFE] focus:bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
            />
            <button
              type="button"
              onClick={() => void handleSearchPlace()}
              disabled={searching}
              className="h-8 px-2.5 rounded-lg bg-[#17243D] text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
            >
              <Search className="w-3 h-3" />
              <span>{searching ? '...' : 'Cari'}</span>
            </button>
          </div>
          {searchResults.length > 0 && (
            <div className="rounded-lg border border-[#DCE5EF] divide-y divide-[#EEF3F8] max-h-32 overflow-y-auto">
              {searchResults.map((r, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => {
                    setSearchResults([]);
                    setSearchQuery('');
                    void applyCoordinates(r.lat, r.lng, r.displayName);
                  }}
                  className="w-full text-left px-2.5 py-1.5 hover:bg-[#ECFDF6] text-[10.5px] text-[#17243D] leading-snug cursor-pointer"
                >
                  {r.displayName}
                </button>
              ))}
            </div>
          )}
          <div
            ref={mapDivRef}
            className="w-full h-[210px] rounded-lg overflow-hidden border border-[#DCE5EF] z-0"
          />
          <p className="text-[10px] text-[#64748B]">
            Klik titik di peta atau geser <strong>Pin Merah ({meta.pinLabel})</strong> agar posisi usaha akurat.
          </p>
        </div>
      )}

      {/* Alamat terdeteksi + Kontak Kurir Lokal default */}
      {loc.address && (
        <div className="px-2.5 py-2 rounded-lg bg-white border border-[#DCE5EF] text-[10.5px] text-[#334155] leading-snug">
          <span className="font-semibold text-[#17243D]">Alamat Terdeteksi: </span>
          {loc.address}
        </div>
      )}

      <div className="pt-1 border-t border-[#DCE5EF] grid grid-cols-1 sm:grid-cols-2 gap-2">
        <div>
          <label className="block text-[10px] font-semibold text-[#5B708B] mb-0.5">
            Nama Kurir Lokal / Driver (Opsional)
          </label>
          <input
            type="text"
            value={loc.localCourierName || ''}
            onChange={(e) => onChange({ ...loc, localCourierName: e.target.value })}
            placeholder="Mis. Kurir Mas Budi / Teknisi"
            className="w-full h-8 px-2.5 text-[11px] rounded-lg border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
          />
        </div>
        <div>
          <label className="block text-[10px] font-semibold text-[#5B708B] mb-0.5">
            Nomor WA Kurir Lokal (Untuk Tombol Chat)
          </label>
          <input
            type="text"
            value={loc.localCourierPhone || ''}
            onChange={(e) => onChange({ ...loc, localCourierPhone: e.target.value })}
            placeholder="0812xxxxxxxx"
            className="w-full h-8 px-2.5 text-[11px] font-mono tabular-nums rounded-lg border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
          />
        </div>
      </div>

      {/* Shortcut Cek Ongkir Asli langsung dari Profil Usaha */}
      <MerchantRealAppShortcutsBar
        storeName={storeName}
        storeLocation={loc}
        feeLabel={meta.defaultFeeLabel}
        compact
      />
    </div>
  );
};

/* ============================================================================
 * 3. Merchant Courier Option Editor (inside Shipping Option card)
 * ========================================================================== */
export interface MerchantCourierOptionEditorProps {
  config: CourierEstimatorConfig;
  businessCategory?: BusinessCategoryId;
  storeName?: string;
  storeLocation?: StoreLocationConfig;
  onChange: (next: CourierEstimatorConfig) => void;
  onDisable: () => void;
  onOpenStoreLocation?: () => void;
}

export const MerchantCourierOptionEditor: React.FC<MerchantCourierOptionEditorProps> = ({
  config,
  businessCategory,
  storeName,
  storeLocation,
  onChange,
  onDisable,
  onOpenStoreLocation,
}) => {
  const feeLabel = resolveCourierFeeLabel(config.feeLabelMode, businessCategory);
  const storeHasCoords = hasValidStoreCoordinates(storeLocation);
  const [expandedSvcId, setExpandedSvcId] = useState<CourierServiceId | null>('kurir_toko');
  const [showAppShortcuts, setShowAppShortcuts] = useState(false);

  const patchSvc = (id: CourierServiceId, patch: Partial<CourierServiceConfig>) => {
    onChange({
      ...config,
      services: config.services.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    });
  };

  const toggleAllowedBuyerMode = (mode: CourierBillingMode) => {
    const current = config.allowedBuyerBillingModes || ['seller_billed', 'seller_cod', 'buyer_self'];
    const exists = current.includes(mode);
    if (exists && current.length <= 1) return; // keep at least 1
    const next = exists ? current.filter((m) => m !== mode) : [...current, mode];
    onChange({ ...config, allowedBuyerBillingModes: next });
  };

  const localSvc = config.services.find((s) => s.id === 'kurir_toko');

  return (
    <div className="p-3 rounded-xl bg-[#F8FBFE] border border-[#DCE5EF] space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <Navigation className="w-3.5 h-3.5 text-[#00A873] shrink-0" />
          <span className="text-[11.5px] font-bold text-[#17243D] truncate">
            Kalkulator Jarak &amp; Estimasi {feeLabel} (Gratis · OSM + OSRM)
          </span>
        </div>
        <button
          type="button"
          onClick={onDisable}
          aria-label="Matikan kalkulator ongkir"
          title="Matikan kalkulator jarak & estimasi ongkir"
          className="w-6 h-6 rounded-md text-[#8FA4BF] hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center cursor-pointer shrink-0"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Status Titik Lokasi Usaha */}
      {!storeHasCoords ? (
        <div className="rounded-lg bg-amber-50 border border-amber-300 px-2.5 py-2 flex items-center justify-between gap-2">
          <div className="text-[10.5px] text-amber-950 leading-snug">
            <strong>Titik lokasi usaha belum diatur.</strong> Atur koordinat di Profil Usaha agar jarak rute akurat.
          </div>
          {onOpenStoreLocation && (
            <button
              type="button"
              onClick={onOpenStoreLocation}
              className="h-7 px-2.5 rounded-md bg-amber-600 hover:bg-amber-700 text-white text-[10px] font-bold cursor-pointer shrink-0 whitespace-nowrap"
            >
              Atur Titik
            </button>
          )}
        </div>
      ) : (
        <div className="rounded-lg bg-white border border-[#DCE5EF] px-2.5 py-1.5 flex items-center justify-between gap-2 text-[10.5px]">
          <div className="flex items-center gap-1.5 min-w-0 text-[#334155]">
            <MapPin className="w-3.5 h-3.5 text-[#00A873] shrink-0" />
            <span className="truncate font-mono text-[10px]">
              Titik Usaha: {storeLocation!.lat!.toFixed(5)}, {storeLocation!.lng!.toFixed(5)}
            </span>
          </div>
          {onOpenStoreLocation && (
            <button
              type="button"
              onClick={onOpenStoreLocation}
              className="text-[10px] font-bold text-[#059669] hover:underline cursor-pointer shrink-0"
            >
              Ubah
            </button>
          )}
        </div>
      )}

      {/* Label Biaya (Ongkir vs Biaya Transport) + Buffer Jarak */}
      <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-2 items-end">
        <div>
          <label className="block text-[10px] font-semibold text-[#5B708B] mb-1">
            Label Biaya di Checkout
          </label>
          <div className="inline-flex w-full sm:w-auto rounded-lg border border-[#DCE5EF] bg-white p-0.5">
            {(
              [
                { id: 'auto', label: 'Otomatis' },
                { id: 'ongkir', label: 'Ongkir' },
                { id: 'biaya_transport', label: 'Biaya Transport' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onChange({ ...config, feeLabelMode: item.id })}
                className={`flex-1 sm:flex-none px-2.5 py-1 rounded-md text-[10.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  (config.feeLabelMode || 'auto') === item.id
                    ? 'bg-[#17243D] text-white'
                    : 'text-[#5B708B] hover:text-[#17243D]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-[10px] font-semibold text-[#5B708B] mb-1">
            Buffer Jarak (%)
          </label>
          <div className="flex items-center gap-1">
            <input
              type="number"
              min={0}
              max={50}
              value={config.bufferPercent ?? 10}
              onChange={(e) =>
                onChange({
                  ...config,
                  bufferPercent: Math.max(0, Math.min(50, Number(e.target.value) || 0)),
                })
              }
              className="w-16 h-8 px-2 text-[11px] font-mono tabular-nums rounded-lg border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
            />
            <span className="text-[10px] text-[#64748B] whitespace-nowrap">% (bulat atas)</span>
          </div>
        </div>
      </div>

      {/* Skema Pemesanan & Pembayaran Biaya */}
      <div className="space-y-1.5">
        <label className="block text-[10.5px] font-bold text-[#17243D]">
          Skema Pemesanan &amp; Pembayaran {feeLabel}
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
          {(
            [
              {
                id: 'seller_billed' as CourierBillingPolicy,
                title: 'Dipesankan Penjual · Masuk Tagihan',
                desc: `Estimasi ${feeLabel.toLowerCase()} dijumlahkan ke Total Estimasi.`,
              },
              {
                id: 'seller_cod' as CourierBillingPolicy,
                title: 'Dipesankan Penjual · Bayar ke Kurir',
                desc: `Estimasi tampil, pembeli bayar langsung ke kurir/petugas.`,
              },
              {
                id: 'buyer_self' as CourierBillingPolicy,
                title: 'Pembeli Pesan Kurir Sendiri',
                desc: `Estimasi hanya panduan, tidak masuk tagihan produk.`,
              },
              {
                id: 'buyer_choice' as CourierBillingPolicy,
                title: 'Fleksibel (Pembeli Pilih Sendiri)',
                desc: `Pembeli memilih cara pesan & bayar saat Checkout.`,
              },
            ]
          ).map((pol) => {
            const active = (config.billingPolicy || 'buyer_choice') === pol.id;
            return (
              <button
                key={pol.id}
                type="button"
                onClick={() => onChange({ ...config, billingPolicy: pol.id })}
                className={`text-left p-2 rounded-lg border transition-colors cursor-pointer ${
                  active
                    ? 'border-[#00A873] bg-[#ECFDF6]'
                    : 'border-[#DCE5EF] bg-white hover:border-[#94A3B8]'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-[10.5px] font-bold text-[#17243D] leading-snug">
                    {pol.title}
                  </span>
                  {active && <Check className="w-3.5 h-3.5 text-[#00A873] shrink-0" />}
                </div>
                <div className="text-[9.5px] text-[#64748B] mt-0.5 leading-snug">{pol.desc}</div>
              </button>
            );
          })}
        </div>

        {(config.billingPolicy || 'buyer_choice') === 'buyer_choice' && (
          <div className="rounded-lg bg-white border border-[#DCE5EF] p-2 space-y-1">
            <div className="text-[10px] font-semibold text-[#5B708B]">
              Opsi yang boleh dipilih pembeli:
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(['seller_billed', 'seller_cod', 'buyer_self'] as CourierBillingMode[]).map((m) => {
                const checked = (
                  config.allowedBuyerBillingModes || ['seller_billed', 'seller_cod', 'buyer_self']
                ).includes(m);
                const meta = getBillingModeMeta(m, feeLabel);
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => toggleAllowedBuyerMode(m)}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[10px] font-semibold cursor-pointer ${
                      checked
                        ? 'bg-[#ECFDF6] border-[#00A873] text-[#059669]'
                        : 'bg-[#F8FBFE] border-[#DCE5EF] text-[#64748B]'
                    }`}
                  >
                    {checked && <Check className="w-3 h-3 shrink-0" />}
                    <span>{meta.shortLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Daftar Kurir & Tarif */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10.5px] font-bold text-[#17243D]">
            Armada / Kurir &amp; Tarif Estimasi
          </span>
          <span className="text-[9.5px] text-[#64748B]">
            {config.services.filter((s) => s.enabled).length} aktif
          </span>
        </div>

        <div className="space-y-1.5">
          {config.services.map((svc) => {
            const isExpanded = expandedSvcId === svc.id;
            return (
              <div
                key={svc.id}
                className={`rounded-lg border transition-colors ${
                  svc.enabled ? 'border-[#DCE5EF] bg-white' : 'border-[#E2E8F0] bg-[#F8FAFC] opacity-75'
                }`}
              >
                <div className="px-2.5 py-2 flex items-center justify-between gap-2">
                  <label className="flex items-center gap-2 min-w-0 cursor-pointer flex-1">
                    <input
                      type="checkbox"
                      checked={svc.enabled}
                      onChange={(e) => patchSvc(svc.id, { enabled: e.target.checked })}
                      className="accent-[#00A873] shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold text-[#17243D] truncate">
                        {svc.label}
                      </div>
                      <div className="text-[9.5px] text-[#64748B] tabular-nums truncate">
                        Min {formatRpCourier(svc.baseFare)} ({svc.baseKm} km) · +{formatRpCourier(svc.perKmFare)}/km
                        {svc.id === 'kurir_toko' && (svc.freeShippingMinSubtotal || 0) > 0
                          ? ` · Gratis ≥ ${formatRpCourier(svc.freeShippingMinSubtotal!)}`
                          : ''}
                      </div>
                    </div>
                  </label>

                  <button
                    type="button"
                    onClick={() => setExpandedSvcId(isExpanded ? null : svc.id)}
                    className="inline-flex items-center gap-1 h-7 px-2 rounded-md border border-[#DCE5EF] bg-[#F8FBFE] hover:border-[#00C98A] text-[10px] font-semibold text-[#51637D] cursor-pointer shrink-0"
                  >
                    <SlidersHorizontal className="w-3 h-3" />
                    <span>Atur</span>
                    {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                  </button>
                </div>

                {isExpanded && (
                  <div className="px-2.5 pb-2.5 pt-2 border-t border-[#EEF3F8] space-y-2 bg-[#FCFDFE]">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      <div>
                        <label className="block text-[9.5px] font-semibold text-[#5B708B] mb-0.5">
                          Nama Tampilan
                        </label>
                        <input
                          type="text"
                          value={svc.label}
                          onChange={(e) => patchSvc(svc.id, { label: e.target.value })}
                          className="w-full h-7 px-2 text-[10.5px] rounded-md border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
                        />
                      </div>
                      <div>
                        <label className="block text-[9.5px] font-semibold text-[#5B708B] mb-0.5">
                          Keterangan Singkat
                        </label>
                        <input
                          type="text"
                          value={svc.subtitle || ''}
                          onChange={(e) => patchSvc(svc.id, { subtitle: e.target.value })}
                          className="w-full h-7 px-2 text-[10.5px] rounded-md border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                      <div>
                        <label className="block text-[9.5px] font-semibold text-[#5B708B] mb-0.5">
                          Tarif Dasar (Rp)
                        </label>
                        <input
                          type="number"
                          min={0}
                          step={500}
                          value={svc.baseFare}
                          onChange={(e) =>
                            patchSvc(svc.id, { baseFare: Math.max(0, Number(e.target.value) || 0) })
                          }
                          className="w-full h-7 px-2 text-[10.5px] font-mono tabular-nums rounded-md border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
                        />
                      </div>
                      <div>
                        <label className="block text-[9.5px] font-semibold text-[#5B708B] mb-0.5">
                          Jarak Awal (km)
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={50}
                          value={svc.baseKm}
                          onChange={(e) =>
                            patchSvc(svc.id, { baseKm: Math.max(0, Number(e.target.value) || 0) })
                          }
                          className="w-full h-7 px-2 text-[10.5px] font-mono tabular-nums rounded-md border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
                        />
                      </div>
                      <div>
                        <label className="block text-[9.5px] font-semibold text-[#5B708B] mb-0.5">
                          Per km (+Rp)
                        </label>
                        <input
                          type="number"
                          min={0}
                          step={500}
                          value={svc.perKmFare}
                          onChange={(e) =>
                            patchSvc(svc.id, { perKmFare: Math.max(0, Number(e.target.value) || 0) })
                          }
                          className="w-full h-7 px-2 text-[10.5px] font-mono tabular-nums rounded-md border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
                        />
                      </div>
                      <div>
                        <label className="block text-[9.5px] font-semibold text-[#5B708B] mb-0.5">
                          Maks Jarak (km)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={svc.maxDistanceKm || 0}
                          onChange={(e) =>
                            patchSvc(svc.id, { maxDistanceKm: Math.max(0, Number(e.target.value) || 0) })
                          }
                          placeholder="0 = bebas"
                          className="w-full h-7 px-2 text-[10.5px] font-mono tabular-nums rounded-md border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
                        />
                      </div>
                    </div>

                    {svc.id === 'kurir_toko' && (
                      <div className="pt-1.5 border-t border-[#EEF3F8] grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        <div>
                          <label className="flex items-center gap-1 text-[9.5px] font-bold text-[#059669] mb-0.5">
                            <Gift className="w-3 h-3 shrink-0" />
                            <span>Gratis {feeLabel} Minimal Belanja (Rp)</span>
                          </label>
                          <input
                            type="number"
                            min={0}
                            step={5000}
                            value={svc.freeShippingMinSubtotal || 0}
                            onChange={(e) =>
                              patchSvc(svc.id, {
                                freeShippingMinSubtotal: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            placeholder="0 = tidak aktif (mis. 100000)"
                            className="w-full h-7 px-2 text-[10.5px] font-mono tabular-nums rounded-md border border-[#00C98A]/50 bg-[#ECFDF6]/40 text-[#17243D] outline-none focus:border-[#00C98A]"
                          />
                          <div className="text-[9px] text-[#64748B] mt-0.5">
                            Isi 0 jika tidak ada promo gratis {feeLabel.toLowerCase()}.
                          </div>
                        </div>
                        <div>
                          <label className="flex items-center gap-1 text-[9.5px] font-semibold text-[#5B708B] mb-0.5">
                            <Phone className="w-3 h-3 shrink-0" />
                            <span>No. WA Kurir Lokal (Opsional)</span>
                          </label>
                          <input
                            type="text"
                            value={svc.localWhatsappPhone || ''}
                            onChange={(e) => patchSvc(svc.id, { localWhatsappPhone: e.target.value })}
                            placeholder={storeLocation?.localCourierPhone || '0812xxxxxxxx'}
                            className="w-full h-7 px-2 text-[10.5px] font-mono tabular-nums rounded-md border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Collapsible Panel Penjual: Cek Ongkir Asli di Aplikasi HP */}
      <div>
        <button
          type="button"
          onClick={() => setShowAppShortcuts((v) => !v)}
          className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border border-[#DCE5EF] bg-white hover:border-[#00C98A] text-[11px] font-bold text-[#17243D] cursor-pointer transition-colors"
        >
          <span className="inline-flex items-center gap-1.5">
            <ExternalLink className="w-3.5 h-3.5 text-[#00A873]" />
            <span>Pintasan Penjual: Cek {feeLabel} Asli (Gojek, Grab, Maxim, WA Kurir)</span>
          </span>
          {showAppShortcuts ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
        {showAppShortcuts && (
          <div className="mt-1.5">
            <MerchantRealAppShortcutsBar
              storeName={storeName}
              storeLocation={storeLocation}
              localCourierPhone={localSvc?.localWhatsappPhone || storeLocation?.localCourierPhone}
              feeLabel={feeLabel}
              compact
            />
          </div>
        )}
      </div>
    </div>
  );
};

/* ============================================================================
 * 4. Buyer Courier Estimator Widget (Live Checkout Preview & PreviewModal)
 * ========================================================================== */
export interface BuyerCourierEstimatorWidgetProps {
  config: CourierEstimatorConfig;
  businessCategory?: BusinessCategoryId;
  storeLocation?: StoreLocationConfig;
  subtotal: number;
  accentColor?: string;
  compact?: boolean;
  selection: BuyerCourierSelection | null;
  onSelectionChange: (next: BuyerCourierSelection | null) => void;
}

export const BuyerCourierEstimatorWidget: React.FC<BuyerCourierEstimatorWidgetProps> = ({
  config,
  businessCategory,
  storeLocation,
  subtotal,
  accentColor = '#059669',
  compact = false,
  selection,
  onSelectionChange,
}) => {
  const feeLabel = resolveCourierFeeLabel(config.feeLabelMode, businessCategory);
  const storeMeta = getStoreLocationMeta(businessCategory);
  const storeLat = hasValidStoreCoordinates(storeLocation)
    ? storeLocation!.lat!
    : DEFAULT_FALLBACK_STORE_COORDS.lat;
  const storeLng = hasValidStoreCoordinates(storeLocation)
    ? storeLocation!.lng!
    : DEFAULT_FALLBACK_STORE_COORDS.lng;

  const enabledServices = useMemo(
    () => config.services.filter((s) => s.enabled),
    [config.services]
  );

  const [buyerCoords, setBuyerCoords] = useState<{ lat: number; lng: number } | null>(
    selection ? { lat: selection.buyerLat, lng: selection.buyerLng } : null
  );
  const [buyerAddress, setBuyerAddress] = useState<string>(selection?.buyerAddress || '');
  const [routeResult, setRouteResult] = useState<RouteCalculationResult | null>(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [gmapLinkText, setGmapLinkText] = useState('');
  const [gmapLinkLoading, setGmapLinkLoading] = useState(false);
  const [gmapLinkError, setGmapLinkError] = useState<string | null>(null);
  const [showManualSearch, setShowManualSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<NominatimPlaceSuggestion[]>([]);
  const [searching, setSearching] = useState(false);
  const [pickedServiceId, setPickedServiceId] = useState<CourierServiceId>(
    selection?.serviceId || enabledServices[0]?.id || 'maxim'
  );
  const [pickedBillingMode, setPickedBillingMode] = useState<CourierBillingMode>(
    resolveEffectiveBillingMode(config, selection?.billingMode)
  );

  const mapDivRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const storePinRef = useRef<L.Marker | null>(null);
  const buyerPinRef = useRef<L.Marker | null>(null);
  const routeLineRef = useRef<L.Polyline | null>(null);
  const buyerPlaceNameRef = useRef<string | undefined>(undefined);
  const buyerAutoTimerRef = useRef<number | null>(null);
  const buyerLastResolvedRef = useRef<string>('');

  const effectiveBillingMode = resolveEffectiveBillingMode(config, pickedBillingMode);

  // Recalculate route whenever buyerCoords or store coords or buffer changes
  useEffect(() => {
    if (!buyerCoords) return;
    let cancelled = false;
    setRouteLoading(true);
    const pendingPlace = buyerPlaceNameRef.current;
    setBuyerAddress((prev) => pendingPlace || prev || 'Mencari nama jalan...');

    void reverseGeocodeOsm(buyerCoords.lat, buyerCoords.lng).then((addr) => {
      if (cancelled) return;
      if (pendingPlace && addr && !addr.toLowerCase().includes(pendingPlace.toLowerCase().slice(0, 18))) {
        setBuyerAddress(`${pendingPlace} — ${addr}`);
      } else {
        setBuyerAddress(pendingPlace || addr);
      }
    });

    void calculateCourierRoute(
      storeLat,
      storeLng,
      buyerCoords.lat,
      buyerCoords.lng,
      config.bufferPercent ?? 10
    ).then((res) => {
      if (!cancelled) {
        setRouteResult(res);
        setRouteLoading(false);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [buyerCoords?.lat, buyerCoords?.lng, storeLat, storeLng, config.bufferPercent]);

  // Quotes for enabled services
  const quotes = useMemo(() => {
    if (!routeResult) return [];
    return enabledServices.map((svc) =>
      calculateCourierQuote(svc, routeResult.billedKm, subtotal)
    );
  }, [enabledServices, routeResult, subtotal]);

  // Keep selected service valid & push selection upward
  useEffect(() => {
    if (!buyerCoords || !routeResult || quotes.length === 0) {
      return;
    }
    const validQuotes = quotes.filter((q) => !q.exceedsMaxDistance);
    const currentQuote =
      validQuotes.find((q) => q.service.id === pickedServiceId) ||
      validQuotes[0] ||
      quotes[0];
    if (!currentQuote) return;
    if (currentQuote.service.id !== pickedServiceId) {
      setPickedServiceId(currentQuote.service.id);
    }

    onSelectionChange({
      serviceId: currentQuote.service.id,
      serviceLabel: currentQuote.service.label,
      billingMode: effectiveBillingMode,
      feeLabel,
      fee: currentQuote.fee,
      rawFee: currentQuote.rawFee,
      isFree: currentQuote.isFree,
      bufferedKm: routeResult.bufferedKm,
      billedKm: routeResult.billedKm,
      routeSource: routeResult.source,
      buyerLat: buyerCoords.lat,
      buyerLng: buyerCoords.lng,
      buyerAddress: buyerAddress && buyerAddress !== 'Mencari nama jalan...' ? buyerAddress : '',
      storeLat,
      storeLng,
    });
  }, [
    buyerCoords?.lat,
    buyerCoords?.lng,
    buyerAddress,
    routeResult,
    quotes,
    pickedServiceId,
    effectiveBillingMode,
    feeLabel,
    storeLat,
    storeLng,
  ]);

  // Leaflet map initialization & live updates
  useEffect(() => {
    if (!buyerCoords || !mapDivRef.current) return;

    if (!mapRef.current) {
      const map = L.map(mapDivRef.current, { zoomControl: true }).setView(
        [buyerCoords.lat, buyerCoords.lng],
        14
      );
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap',
      }).addTo(map);

      const storeMarker = L.marker([storeLat, storeLng], {
        draggable: false,
        icon: createPinDivIcon('#DC2626', storeMeta.pinLabel),
      })
        .addTo(map)
        .bindPopup(storeMeta.pinLabel);

      const buyerMarker = L.marker([buyerCoords.lat, buyerCoords.lng], {
        draggable: true,
        icon: createPinDivIcon('#2563EB', 'Lokasi Anda'),
      })
        .addTo(map)
        .bindPopup('Geser pin jika titik kurang pas');

      buyerMarker.on('dragend', () => {
        buyerPlaceNameRef.current = undefined;
        const pos = buyerMarker.getLatLng();
        setBuyerCoords({ lat: Number(pos.lat.toFixed(6)), lng: Number(pos.lng.toFixed(6)) });
      });

      map.on('click', (e: L.LeafletMouseEvent) => {
        buyerPlaceNameRef.current = undefined;
        buyerMarker.setLatLng(e.latlng);
        setBuyerCoords({
          lat: Number(e.latlng.lat.toFixed(6)),
          lng: Number(e.latlng.lng.toFixed(6)),
        });
      });

      mapRef.current = map;
      storePinRef.current = storeMarker;
      buyerPinRef.current = buyerMarker;

      const bounds = L.latLngBounds([
        [storeLat, storeLng],
        [buyerCoords.lat, buyerCoords.lng],
      ]);
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 15 });
      window.setTimeout(() => map.invalidateSize(), 200);
    } else {
      storePinRef.current?.setLatLng([storeLat, storeLng]);
      buyerPinRef.current?.setLatLng([buyerCoords.lat, buyerCoords.lng]);
      window.setTimeout(() => mapRef.current?.invalidateSize(), 120);
    }
  }, [buyerCoords?.lat, buyerCoords?.lng, storeLat, storeLng]);

  // Draw OSRM route polyline
  useEffect(() => {
    if (!mapRef.current || !routeResult) return;
    if (routeLineRef.current) {
      routeLineRef.current.remove();
      routeLineRef.current = null;
    }
    const line = L.polyline(routeResult.polylineCoords, {
      color: accentColor,
      weight: 4,
      opacity: 0.85,
      dashArray: routeResult.source === 'haversine_fallback' ? '6 6' : undefined,
    }).addTo(mapRef.current);
    routeLineRef.current = line;
    mapRef.current.fitBounds(line.getBounds(), { padding: [34, 34], maxZoom: 15 });
  }, [routeResult, accentColor]);

  useEffect(() => {
    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  const handleActivateGps = () => {
    if (!navigator.geolocation) {
      setGpsError('Browser tidak mendukung GPS. Gunakan pencarian alamat atau pilih titik di peta.');
      setShowManualSearch(true);
      return;
    }
    setGpsLoading(true);
    setGpsError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsLoading(false);
        setBuyerCoords({
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        });
      },
      () => {
        setGpsLoading(false);
        setGpsError('Izin GPS belum aktif. Anda tetap bisa cari nama jalan atau geser pin di peta.');
        setShowManualSearch(true);
        // Open map near store (~2.2 km offset) so buyer can immediately drag pin
        if (!buyerCoords) {
          setBuyerCoords({
            lat: Number((storeLat + 0.015).toFixed(6)),
            lng: Number((storeLng + 0.012).toFixed(6)),
          });
        }
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleOpenMapFallback = () => {
    setShowManualSearch((v) => !v);
    if (!buyerCoords) {
      setBuyerCoords({
        lat: Number((storeLat + 0.016).toFixed(6)),
        lng: Number((storeLng + 0.012).toFixed(6)),
      });
    }
  };

  const handleSearchAddress = async () => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 3) return;
    // Smart fallback: if buyer pasted a Google Maps link or coordinate into search box
    if (extractGoogleMapsUrl(trimmed) || parseCoordinateInput(trimmed)) {
      setSearching(true);
      const resolved = await resolveGoogleMapsInput(trimmed);
      setSearching(false);
      if (resolved.ok) {
        buyerPlaceNameRef.current = resolved.placeName;
        setSearchQuery('');
        setSearchResults([]);
        setBuyerCoords({
          lat: Number(resolved.lat.toFixed(6)),
          lng: Number(resolved.lng.toFixed(6)),
        });
        return;
      }
    }
    setSearching(true);
    const res = await searchAddressOsm(trimmed);
    setSearchResults(res);
    setSearching(false);
  };

  const handleApplyBuyerGmapLink = async (rawOverride?: string) => {
    if (buyerAutoTimerRef.current) {
      window.clearTimeout(buyerAutoTimerRef.current);
      buyerAutoTimerRef.current = null;
    }
    const raw = (rawOverride ?? gmapLinkText).trim();
    if (!raw) {
      setGmapLinkError('Tempel link share Google Maps (maps.app.goo.gl) atau koordinat lokasi Anda.');
      return;
    }
    buyerLastResolvedRef.current = raw;
    setGmapLinkLoading(true);
    setGmapLinkError(null);
    setGpsError(null);
    const resolved = await resolveGoogleMapsInput(raw);
    setGmapLinkLoading(false);
    if (!resolved.ok) {
      setGmapLinkError(resolved.error);
      return;
    }
    buyerPlaceNameRef.current = resolved.placeName;
    setGmapLinkText('');
    setBuyerCoords({
      lat: Number(resolved.lat.toFixed(6)),
      lng: Number(resolved.lng.toFixed(6)),
    });
  };

  useEffect(() => {
    const trimmed = gmapLinkText.trim();
    if (!trimmed || gmapLinkLoading || trimmed === buyerLastResolvedRef.current) return;
    const looksComplete =
      Boolean(parseCoordinateInput(trimmed)) ||
      /(?:maps\.app\.goo\.gl|goo\.gl\/maps|g\.page|share\.google)\/[A-Za-z0-9_-]{6,}/i.test(trimmed);
    if (!looksComplete) return;
    buyerAutoTimerRef.current = window.setTimeout(() => {
      void handleApplyBuyerGmapLink(trimmed);
    }, 450);
    return () => {
      if (buyerAutoTimerRef.current) {
        window.clearTimeout(buyerAutoTimerRef.current);
        buyerAutoTimerRef.current = null;
      }
    };
  }, [gmapLinkText, gmapLinkLoading]);

  const allowedBuyerModes: CourierBillingMode[] =
    config.billingPolicy === 'buyer_choice'
      ? config.allowedBuyerBillingModes && config.allowedBuyerBillingModes.length > 0
        ? config.allowedBuyerBillingModes
        : ['seller_billed', 'seller_cod', 'buyer_self']
      : [effectiveBillingMode];

  const activeBillingMeta = getBillingModeMeta(effectiveBillingMode, feeLabel);

  return (
    <div className="rounded-xl border border-[#DCE5EF] bg-[#F8FBFE] p-2.5 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <Navigation className="w-3.5 h-3.5 shrink-0" style={{ color: accentColor }} />
          <span className="text-[11px] font-bold text-[#17243D] truncate">
            Cek Estimasi {feeLabel} Otomatis
          </span>
        </div>
        <button
          type="button"
          onClick={handleOpenMapFallback}
          className="text-[10px] font-semibold text-[#51637D] hover:text-[#17243D] underline cursor-pointer shrink-0 whitespace-nowrap"
        >
          {showManualSearch ? 'Tutup Cari' : 'Cari Alamat / Peta'}
        </button>
      </div>

      {/* Default #1: Masukkan Link Lokasi Google Maps */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label className="text-[10.5px] font-bold text-[#17243D]">
            Masukkan Link Lokasi Google Maps
          </label>
          <a
            href="https://www.google.com/maps"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[9.5px] font-semibold text-[#2563EB] hover:underline shrink-0"
          >
            <span>Buka Google Maps</span>
            <ExternalLink className="w-2.5 h-2.5" />
          </a>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="relative flex-1 min-w-0">
            <Link2 className="w-3.5 h-3.5 text-[#7C8FA6] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={gmapLinkText}
              onChange={(e) => {
                setGmapLinkText(e.target.value);
                if (gmapLinkError) setGmapLinkError(null);
              }}
              onPaste={(e) => {
                const pasted = e.clipboardData?.getData('text') || '';
                if (pasted && (extractGoogleMapsUrl(pasted) || parseCoordinateInput(pasted))) {
                  e.preventDefault();
                  setGmapLinkText(pasted);
                  void handleApplyBuyerGmapLink(pasted);
                }
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void handleApplyBuyerGmapLink();
                }
              }}
              placeholder="Tempel link share Maps (maps.app.goo.gl)..."
              className="w-full h-9 pl-7 pr-2 text-[10.5px] rounded-lg border border-[#CBD7E6] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
            />
          </div>
          <button
            type="button"
            onClick={() => void handleApplyBuyerGmapLink()}
            disabled={gmapLinkLoading}
            className="h-9 px-3 rounded-lg text-white text-[10.5px] font-bold shadow-2xs transition-opacity disabled:opacity-60 cursor-pointer shrink-0 whitespace-nowrap"
            style={{ backgroundColor: accentColor }}
          >
            {gmapLinkLoading ? 'Membaca...' : 'Pakai Link'}
          </button>
        </div>
      </div>

      {/* Sekunder #2: Ambil Titik Lokasi GPS */}
      <button
        type="button"
        onClick={handleActivateGps}
        disabled={gpsLoading}
        className="w-full min-h-[36px] px-3 py-1.5 rounded-lg border border-[#DCE5EF] bg-white hover:border-[#00C98A] text-[#17243D] text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-60 cursor-pointer"
      >
        {gpsLoading ? (
          <>
            <RefreshCw className="w-3.5 h-3.5 animate-spin shrink-0" style={{ color: accentColor }} />
            <span>Mendeteksi titik GPS...</span>
          </>
        ) : (
          <>
            <Crosshair className="w-3.5 h-3.5 shrink-0" style={{ color: accentColor }} />
            <span>
              {buyerCoords
                ? 'Atau Perbarui Titik Lokasi via GPS'
                : 'Atau Ambil Titik Lokasi via GPS'}
            </span>
          </>
        )}
      </button>

      {(gpsError || gmapLinkError) && (
        <div className="flex items-start gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-[10px] text-amber-900 leading-snug">
          <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
          <span>{gmapLinkError || gpsError}</span>
        </div>
      )}

      {/* Fallback Manual Address Search */}
      {showManualSearch && (
        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void handleSearchAddress();
                }
              }}
              placeholder="Ketik nama jalan / kelurahan / patokan..."
              className="flex-1 min-w-0 h-8 px-2.5 text-[10.5px] rounded-lg border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
            />
            <button
              type="button"
              onClick={() => void handleSearchAddress()}
              disabled={searching}
              className="h-8 px-2.5 rounded-lg bg-[#17243D] text-white text-[10.5px] font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
            >
              <Search className="w-3 h-3" />
              <span>{searching ? '...' : 'Cari'}</span>
            </button>
          </div>
          {searchResults.length > 0 && (
            <div className="rounded-lg border border-[#DCE5EF] bg-white divide-y divide-[#EEF3F8] max-h-28 overflow-y-auto">
              {searchResults.map((item, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setBuyerCoords({ lat: item.lat, lng: item.lng });
                    setBuyerAddress(item.displayName);
                    setSearchResults([]);
                    setSearchQuery('');
                  }}
                  className="w-full text-left px-2.5 py-1.5 hover:bg-[#ECFDF6] text-[10px] text-[#17243D] leading-snug cursor-pointer"
                >
                  {item.displayName}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Leaflet Map + Route Info + Courier Cards */}
      {buyerCoords && (
        <div className="space-y-2">
          <div className="relative">
            <div
              ref={mapDivRef}
              className={`w-full ${compact ? 'h-[175px]' : 'h-[215px]'} rounded-xl overflow-hidden border border-[#DCE5EF] z-0`}
            />
            <div className="mt-1 text-[9.5px] text-[#64748B] text-center">
              Geser <strong>Pin Biru (Lokasi Anda)</strong> atau klik peta jika titik kurang pas.
            </div>
          </div>

          {/* Info Jarak & Alamat */}
          <div className="rounded-xl bg-white border border-[#DCE5EF] px-2.5 py-2 space-y-1 text-[10.5px]">
            <div className="text-[#334155] leading-snug">
              <span className="font-bold text-[#17243D]">Alamat Terdeteksi: </span>
              <span>{buyerAddress || 'Mencari nama jalan...'}</span>
            </div>
            <div className="flex items-center justify-between gap-2 text-[9.5px] text-[#64748B]">
              <span>Titik Koordinat:</span>
              <span className="font-mono tabular-nums text-[#334155]">
                {buyerCoords.lat.toFixed(6)}, {buyerCoords.lng.toFixed(6)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 pt-0.5 border-t border-[#EEF3F8]">
              <span className="text-[#5B708B] font-semibold">Jarak Rute:</span>
              {routeLoading || !routeResult ? (
                <span className="text-[#64748B] italic">Menghitung rute jalan...</span>
              ) : (
                <span className="font-bold text-[#17243D] tabular-nums">
                  {routeResult.bufferedKm.toFixed(1)} km (dihitung {routeResult.billedKm} km)
                  {routeResult.durationMinutes ? ` · ±${routeResult.durationMinutes} mnt` : ''}
                </span>
              )}
            </div>
          </div>

          {/* Perbandingan Estimasi Kurir */}
          {quotes.length > 0 && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 px-0.5">
                <span className="text-[10.5px] font-bold text-[#17243D]">
                  Pilih Kurir / Armada ({feeLabel})
                </span>
                <span className="text-[9.5px] text-[#64748B]">
                  Estimasi +{config.bufferPercent ?? 10}% buffer
                </span>
              </div>

              {quotes.map((q) => {
                const isSelected = pickedServiceId === q.service.id && !q.exceedsMaxDistance;
                return (
                  <button
                    key={q.service.id}
                    type="button"
                    disabled={q.exceedsMaxDistance}
                    onClick={() => setPickedServiceId(q.service.id)}
                    className={`w-full text-left px-2.5 py-2 rounded-xl border transition-all flex items-center justify-between gap-2 ${
                      q.exceedsMaxDistance
                        ? 'border-[#E2E8F0] bg-[#F8FAFC] opacity-60 cursor-not-allowed'
                        : isSelected
                        ? 'border-[#00A873] bg-[#ECFDF6]/80 shadow-2xs cursor-pointer'
                        : 'border-[#DCE5EF] bg-white hover:border-[#94A3B8] cursor-pointer'
                    }`}
                  >
                    <div className="flex items-start gap-2 min-w-0">
                      <span
                        className={`mt-0.5 w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                          isSelected
                            ? 'border-[#00A873] bg-[#00A873] text-white'
                            : 'border-[#CBD5E1] bg-white'
                        }`}
                      >
                        {isSelected && <Check className="w-2.5 h-2.5" />}
                      </span>
                      <div className="min-w-0">
                        <div className="text-[11px] font-bold text-[#17243D] leading-snug truncate">
                          {q.service.label}
                        </div>
                        {q.exceedsMaxDistance ? (
                          <div className="text-[9.5px] text-rose-600 font-medium leading-snug">
                            Di luar jangkauan maks {q.maxDistanceKm} km
                          </div>
                        ) : q.isFree ? (
                          <div className="text-[9.5px] text-[#059669] font-semibold leading-snug">
                            Gratis {feeLabel.toLowerCase()} (min. belanja {formatRpCourier(q.freeMinSubtotal)} tercapai)
                          </div>
                        ) : q.remainingForFree > 0 ? (
                          <div className="text-[9.5px] text-[#059669] font-medium leading-snug">
                            Tambah {formatRpCourier(q.remainingForFree)} lagi untuk Gratis {feeLabel}!
                          </div>
                        ) : (
                          q.service.subtitle && (
                            <div className="text-[9.5px] text-[#64748B] leading-snug truncate">
                              {q.service.subtitle}
                            </div>
                          )
                        )}
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      {q.isFree ? (
                        <div>
                          <div className="text-[11.5px] font-extrabold text-[#059669]">GRATIS</div>
                          <div className="text-[9.5px] text-[#94A3B8] line-through tabular-nums">
                            {formatRpCourier(q.rawFee)}
                          </div>
                        </div>
                      ) : (
                        <div
                          className="text-[12px] font-extrabold tabular-nums"
                          style={{ color: q.exceedsMaxDistance ? '#94A3B8' : accentColor }}
                        >
                          {formatRpCourier(q.fee)}
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Skema Pembayaran & Pemesanan Ongkir (Setting Penjual vs Opsi Pembeli) */}
          {quotes.length > 0 && (
            <div className="rounded-xl bg-white border border-[#DCE5EF] p-2.5 space-y-1.5">
              {config.billingPolicy === 'buyer_choice' && allowedBuyerModes.length > 1 ? (
                <>
                  <div className="text-[10.5px] font-bold text-[#17243D]">
                    Cara Pemesanan &amp; Bayar {feeLabel}:
                  </div>
                  <div className="space-y-1">
                    {allowedBuyerModes.map((mode) => {
                      const mMeta = getBillingModeMeta(mode, feeLabel);
                      const active = effectiveBillingMode === mode;
                      return (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => setPickedBillingMode(mode)}
                          className={`w-full text-left px-2 py-1.5 rounded-lg border transition-colors cursor-pointer ${
                            active
                              ? 'border-[#00A873] bg-[#ECFDF6]/70'
                              : 'border-[#E2E8F0] bg-[#F8FBFE] hover:bg-white'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1.5">
                            <span className="text-[10.5px] font-bold text-[#17243D]">
                              {mMeta.buyerTitle}
                            </span>
                            {active && <Check className="w-3 h-3 text-[#00A873] shrink-0" />}
                          </div>
                          <div className="text-[9.5px] text-[#64748B] leading-snug mt-0.5">
                            {mMeta.buyerDesc}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </>
              ) : (
                <div className="space-y-0.5">
                  <div className="text-[10.5px] font-bold text-[#17243D]">
                    Info {feeLabel}: {activeBillingMeta.buyerTitle}
                  </div>
                  <p className="text-[10px] text-[#5B708B] leading-snug">
                    {activeBillingMeta.buyerDesc}
                  </p>
                </div>
              )}

              {effectiveBillingMode === 'buyer_self' && (
                <a
                  href={`https://maps.google.com/?q=${storeLat.toFixed(6)},${storeLng.toFixed(6)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[10px] font-bold text-[#1D4ED8] hover:underline pt-0.5"
                >
                  <MapPin className="w-3 h-3 shrink-0" />
                  <span>Lihat Titik Jemput ({storeMeta.pinLabel}) di Google Maps</span>
                  <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                </a>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
