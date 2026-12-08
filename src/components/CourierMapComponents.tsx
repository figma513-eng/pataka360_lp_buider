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
  ChevronRight,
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
  LocalCourierPricingConfig,
  LocalCourierPricingMode,
  StoreLocationConfig,
} from '../types/builder';
import {
  applyLocalCourierAndRegionToServices,
  buildMerchantCourierAppLinks,
  calculateCourierQuote,
  calculateCourierRoute,
  DEFAULT_FALLBACK_STORE_COORDS,
  extractGoogleMapsUrl,
  formatRpCourier,
  getBillingModeMeta,
  getRegionalOjolPerKmInfo,
  getStoreLocationMeta,
  hasValidStoreCoordinates,
  parseCoordinateInput,
  resolveCourierFeeLabel,
  resolveEffectiveBillingMode,
  resolveGoogleMapsInput,
  resolveLocalCourierPricing,
  resolveStoreCourierPricing,
  reverseGeocodeOsm,
  searchAddressOsm,
  type BuyerCourierSelection,
  type NominatimPlaceSuggestion,
  type RouteCalculationResult,
} from '../utils/courierEstimator';
import {
  GoogleBuyerShippingMap,
  GoogleStoreLocationMap,
  hasGoogleMapsApiKey,
} from './GoogleStoreLocationMap';
import { copyTextToClipboard } from '../utils/clipboardHelpers';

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
  buyerSelection?: BuyerCourierSelection | null;
  localCourierPhone?: string;
  feeLabel?: 'Ongkir' | 'Biaya Transport';
  compact?: boolean;
}

export const MerchantRealAppShortcutsBar: React.FC<MerchantRealAppShortcutsBarProps> = ({
  storeName,
  storeLocation,
  buyerSelection,
  localCourierPhone,
  feeLabel = 'Ongkir',
  compact = false,
}) => {
  const [customerInput, setCustomerInput] = useState('');
  const [parsedBuyer, setParsedBuyer] = useState<{ lat: number; lng: number } | null>(null);
  const [resolvingLink, setResolvingLink] = useState(false);
  const [copiedNotice, setCopiedNotice] = useState<string | null>(null);
  const [autoCopyBanner, setAutoCopyBanner] = useState<string | null>(null);
  const resolveSeqRef = useRef(0);
  const bannerTimerRef = useRef<number | null>(null);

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

  const hasManualOverride = Boolean(parsedBuyer) || Boolean(customerInput.trim());
  const syncedFromEstimator = !hasManualOverride && Boolean(buyerSelection);

  const effectiveBuyerLat = hasManualOverride
    ? parsedBuyer?.lat
    : buyerSelection?.buyerLat;
  const effectiveBuyerLng = hasManualOverride
    ? parsedBuyer?.lng
    : buyerSelection?.buyerLng;
  const effectiveBuyerAddress = hasManualOverride
    ? !parsedBuyer && customerInput.trim()
      ? customerInput.trim()
      : undefined
    : buyerSelection?.buyerAddress || undefined;

  const links = useMemo(
    () =>
      buildMerchantCourierAppLinks({
        storeName,
        storeLocation,
        buyerLat: effectiveBuyerLat,
        buyerLng: effectiveBuyerLng,
        buyerAddress: effectiveBuyerAddress,
        billedKm: syncedFromEstimator ? buyerSelection?.billedKm : undefined,
        estimatedFee: syncedFromEstimator ? buyerSelection?.fee : undefined,
        localCourierPhone,
        feeLabel,
      }),
    [
      storeName,
      storeLocation,
      effectiveBuyerLat,
      effectiveBuyerLng,
      effectiveBuyerAddress,
      syncedFromEstimator,
      buyerSelection?.billedKm,
      buyerSelection?.fee,
      localCourierPhone,
      feeLabel,
    ]
  );

  const buildSummaryText = (): string => {
    const sLat = storeLocation?.lat;
    const sLng = storeLocation?.lng;
    const parts: string[] = [];
    if (typeof sLat === 'number' && typeof sLng === 'number') {
      const storeAddrPart = storeLocation?.address ? `${storeLocation.address} — ` : '';
      parts.push(
        `Titik Jemput (${storeName || 'Toko'}): ${storeAddrPart}https://maps.google.com/?q=${sLat.toFixed(6)},${sLng.toFixed(6)}`
      );
    }
    if (typeof effectiveBuyerLat === 'number' && typeof effectiveBuyerLng === 'number') {
      const buyerAddrPart = effectiveBuyerAddress ? `${effectiveBuyerAddress} — ` : '';
      parts.push(
        `Tujuan Pembeli: ${buyerAddrPart}https://maps.google.com/?q=${effectiveBuyerLat.toFixed(6)},${effectiveBuyerLng.toFixed(6)}`
      );
    } else if (effectiveBuyerAddress) {
      parts.push(`Tujuan Pembeli: ${effectiveBuyerAddress}`);
    }
    return parts.join('\n');
  };

  const copySummary = (appLabel?: string) => {
    const text = buildSummaryText();
    if (!text) return;
    void copyTextToClipboard(text);
    if (appLabel) {
      if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
      setAutoCopyBanner(
        `Titik jemput${typeof effectiveBuyerLat === 'number' || effectiveBuyerAddress ? ' & tujuan' : ''} otomatis disalin — siap tempel di ${appLabel}.`
      );
      bannerTimerRef.current = window.setTimeout(() => setAutoCopyBanner(null), 4000);
    } else {
      setCopiedNotice('Titik disalin');
      window.setTimeout(() => setCopiedNotice(null), 2000);
    }
  };

  useEffect(() => {
    return () => {
      if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
    };
  }, []);

  const handleShortcutClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    item: (typeof links)[number]
  ) => {
    // Auto-copy pickup & destination points when opening Gojek, Grab, or Maxim
    if (item.id === 'gojek' || item.id === 'grab' || item.id === 'maxim') {
      copySummary(item.label);
    }

    if (item.mobileScheme && isLikelyMobileDevice()) {
      // Attempt native app deep link on mobile while letting universal link stay safe fallback
      const iframe = document.createElement('iframe');
      iframe.style.display = 'none';
      iframe.src = item.mobileScheme;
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

  const hasAnyPoint =
    hasValidStoreCoordinates(storeLocation) ||
    typeof effectiveBuyerLat === 'number' ||
    Boolean(effectiveBuyerAddress);

  return (
    <div className={`rounded-xl border border-[#DCE5EF] bg-white ${compact ? 'p-2.5 space-y-2' : 'p-3 space-y-2.5'}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[11.5px] font-bold text-[#17243D]">
            Cek {feeLabel} Asli di Aplikasi HP
          </div>
          <p data-hub-guide="true" className="text-[10px] text-[#64748B] leading-snug mt-0.5">
            Klik Gojek, Grab, atau Maxim untuk langsung membuka aplikasi—titik jemput &amp; tujuan otomatis tersalin agar mudah ditempel.
          </p>
        </div>
        {hasAnyPoint && (
          <button
            type="button"
            onClick={() => copySummary()}
            className="inline-flex items-center gap-1 h-7 px-2 rounded-md border border-[#DCE5EF] bg-[#F8FBFE] hover:border-[#00C98A] text-[10px] font-semibold text-[#17243D] cursor-pointer shrink-0 whitespace-nowrap"
          >
            {copiedNotice ? <Check className="w-3 h-3 text-[#00A873]" /> : <Copy className="w-3 h-3 text-[#5B708B]" />}
            <span>{copiedNotice || 'Salin Titik'}</span>
          </button>
        )}
      </div>

      {/* Status otomatis terhubung dari Cek Estimasi Ongkir */}
      {syncedFromEstimator && buyerSelection && (
        <div className="flex items-start gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#ECFDF6] border border-[#00C98A]/35 text-[10px] text-[#059669] leading-snug">
          <Check className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <div className="min-w-0">
            <span className="font-bold">Tujuan otomatis terhubung</span> dari Cek Estimasi Ongkir (
            {buyerSelection.bufferedKm.toFixed(1)} km)
            {buyerSelection.buyerAddress ? ` — ${buyerSelection.buyerAddress}` : ''}.
          </div>
        </div>
      )}

      {autoCopyBanner && (
        <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#EFF6FF] border border-[#BFDBFE] text-[10px] font-medium text-[#1D4ED8] leading-snug">
          <Check className="w-3.5 h-3.5 shrink-0" />
          <span>{autoCopyBanner}</span>
        </div>
      )}

      {/* Opsional tempel link/koordinat pembeli lain secara manual */}
      <div className="space-y-1">
        <div className="relative">
          <input
            type="text"
            value={customerInput}
            onChange={(e) => handleCustomerInputChange(e.target.value)}
            placeholder={
              syncedFromEstimator
                ? 'Opsional: tempel link Maps lain untuk mengganti tujuan di atas...'
                : 'Opsional: tempel link Google Maps (maps.app.goo.gl) / koordinat pembeli...'
            }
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
            Titik tujuan manual terbaca ({parsedBuyer.lat.toFixed(5)}, {parsedBuyer.lng.toFixed(5)}) — tombol rute &amp; kurir siap dibuka.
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
            onClick={(e) => handleShortcutClick(e, item)}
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
  const isEnabled = loc.enabled !== false;
  const hasCoords = hasValidStoreCoordinates(loc);

  const [pasteText, setPasteText] = useState('');
  const [pasteLoading, setPasteLoading] = useState(false);
  const useGoogleMaps = hasGoogleMapsApiKey();
  const [editorOpen, setEditorOpen] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const [showManualLink, setShowManualLink] = useState(false);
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
    const initialAddress =
      placeName &&
      explicitAddress &&
      !explicitAddress.toLowerCase().includes(placeName.toLowerCase().slice(0, 18))
        ? `${placeName} — ${explicitAddress}`
        : explicitAddress || placeName || loc.address;
    onChange({
      ...loc,
      lat: roundedLat,
      lng: roundedLng,
      address: initialAddress,
      label: meta.pinLabel,
    });
    setEditorOpen(false);
    setShowMap(false);
    setShowManualLink(false);
    setStatusMsg({
      type: 'ok',
      text: placeName
        ? `Titik tersimpan: ${placeName}`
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
    if (useGoogleMaps || !showMap || !mapDivRef.current) return;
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

  const handleToggleEnabled = () => {
    onChange({
      ...loc,
      enabled: !isEnabled,
    });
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
    <div
      className={`rounded-2xl border border-[#C5DCDC] bg-white shadow-[0_2px_4px_-1px_rgba(31,29,72,0.06)] p-4 space-y-3 ${
        editorOpen ? 'md:col-span-2' : ''
      }`}
    >
      {/* Header + Toggle ON/OFF */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <span className="w-7 h-7 rounded-lg bg-[#E4F7F6] text-[#1F9D97] flex items-center justify-center shrink-0 mt-0.5">
            <MapPin className="w-3.5 h-3.5" />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <h3 className="text-[12px] font-bold text-[#1F1D48]">
                3. {meta.title}
              </h3>
              {isEnabled && (
                <span
                  className={`text-[9.5px] font-bold px-2 py-0.5 rounded-full shrink-0 whitespace-nowrap ${
                    hasCoords
                      ? 'bg-[#E4F7F6] text-[#1F9D97] border border-[#1F9D97]/30'
                      : 'bg-amber-50 text-amber-800 border border-amber-200'
                  }`}
                >
                  {hasCoords ? 'Pin Aktif' : 'Belum Dipasang'}
                </span>
              )}
            </div>
            <p data-hub-guide="true" className="text-[10.5px] text-[#5A7575] mt-0.5 leading-snug">
              {isEnabled
                ? meta.subtitle
                : 'Lagi nonaktif — nyalain dulu biar titik lokasi & ongkir bisa kehitung.'}
            </p>
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={isEnabled}
          aria-label={`Aktifkan ${meta.title}`}
          onClick={handleToggleEnabled}
          className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer mt-0.5 ${
            isEnabled ? 'bg-[#1F9D97]' : 'bg-[#CBD5E1]'
          }`}
        >
          <span
            className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow-xs transition-transform ${
              isEnabled ? 'translate-x-[18px]' : 'translate-x-[3px]'
            }`}
          />
        </button>
      </div>

      {isEnabled && (
        <>
          {/* Mode Ringkas (Default Tertutup):
              - Sudah diisi: hanya tampilkan Alamat Terdeteksi (+ tombol Ubah >)
              - Belum diisi: hanya tampilkan Cari Lokasi di Google Maps (Tinggal Ketik) > */}
          {!editorOpen ? (
            hasCoords ? (
              <button
                type="button"
                onClick={() => setEditorOpen(true)}
                className="w-full text-left px-3 py-2.5 rounded-xl bg-[#F4FAFA] border border-[#C5DCDC] hover:border-[#1F9D97] hover:bg-[#E4F7F6]/45 transition-colors flex items-center justify-between gap-2.5 cursor-pointer group"
              >
                <div className="min-w-0 flex-1 text-[10.5px] text-[#334155] leading-snug">
                  <span className="font-bold text-[#1F1D48]">Alamat Terdeteksi: </span>
                  <span>
                    {loc.address || `${loc.lat!.toFixed(6)}, ${loc.lng!.toFixed(6)}`}
                  </span>
                </div>
                <span className="inline-flex items-center gap-0.5 text-[10.5px] font-semibold text-[#1F9D97] shrink-0 whitespace-nowrap">
                  <span>Ubah</span>
                  <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setEditorOpen(true)}
                className="w-full text-left px-3 py-2.5 rounded-xl bg-[#F4FAFA] border border-[#C5DCDC] hover:border-[#1F9D97] hover:bg-[#E4F7F6]/45 transition-colors flex items-center justify-between gap-2 cursor-pointer group"
              >
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#1F1D48]">
                  <Search className="w-3.5 h-3.5 text-[#1F9D97] shrink-0" />
                  <span>Cari Lokasi di Google Maps (Tinggal Ketik)</span>
                </span>
                <ChevronRight className="w-4 h-4 text-[#1F9D97] shrink-0 group-hover:translate-x-0.5 transition-transform" />
              </button>
            )
          ) : (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10.5px] font-bold text-[#17243D]">
                  Cari Lokasi di Google Maps (Tinggal Ketik)
                </span>
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#5B708B] hover:text-[#17243D] cursor-pointer"
                >
                  <span>Tutup</span>
                  <ChevronDown className="w-3.5 h-3.5" />
                </button>
              </div>

              {useGoogleMaps ? (
                <>
                  <div className="rounded-xl border border-[#DCE5EF] bg-white p-2.5">
                    <GoogleStoreLocationMap
                      lat={loc.lat}
                      lng={loc.lng}
                      hasCoords={hasCoords}
                      pinLabel={meta.pinLabel}
                      onSelectLocation={(nextLat, nextLng, formattedAddress, placeName) => {
                        void applyCoordinates(nextLat, nextLng, formattedAddress, placeName);
                      }}
                      onDirectMapsInput={(rawInput) => {
                        void handleApplyPaste(rawInput);
                      }}
                    />
                  </div>

                  {/* Input Maps Manual + Simpan */}
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => setShowManualLink((v) => !v)}
                      className="w-full inline-flex items-center justify-between gap-2 min-h-[34px] px-3 py-1.5 rounded-lg border border-[#DCE5EF] bg-white hover:border-[#00C98A] text-[#17243D] text-[11px] font-semibold transition-colors cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <Link2 className="w-3.5 h-3.5 text-[#00A873] shrink-0" />
                        <span>Input Maps Manual</span>
                      </span>
                      {showManualLink ? (
                        <ChevronDown className="w-3.5 h-3.5 text-[#64748B] shrink-0" />
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5 text-[#64748B] shrink-0" />
                      )}
                    </button>

                    {showManualLink && (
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
                            placeholder="Tempel link share Google Maps (maps.app.goo.gl) atau koordinat..."
                            className="w-full h-9 pl-7 pr-2.5 text-[11px] rounded-lg border border-[#CBD7E6] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleApplyPaste()}
                          disabled={pasteLoading}
                          className="h-9 px-3.5 rounded-lg bg-[#00C98A] hover:bg-[#00B37B] disabled:opacity-60 text-white text-[11px] font-bold cursor-pointer shrink-0"
                        >
                          {pasteLoading ? 'Menyimpan...' : 'Simpan'}
                        </button>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <>
                  {/* Fallback saat Google Maps API Key belum tersedia */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <label className="block text-[10.5px] font-bold text-[#17243D]">
                        Input Maps Manual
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
                        {pasteLoading ? 'Menyimpan...' : 'Simpan'}
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowMap((v) => !v)}
                    className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-[#17243D] hover:text-[#00A873] cursor-pointer"
                  >
                    {showMap ? (
                      <ChevronDown className="w-3.5 h-3.5 text-[#00A873]" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5 text-[#00A873]" />
                    )}
                    <span>{showMap ? 'Sembunyikan Peta' : 'Lihat Peta'}</span>
                  </button>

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
                      <p data-hub-guide="true" className="text-[10px] text-[#64748B]">
                        Klik titik di peta atau geser <strong>Pin Merah ({meta.pinLabel})</strong> agar posisi usaha akurat.
                      </p>
                    </div>
                  )}
                </>
              )}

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
            </div>
          )}
        </>
      )}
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
                <div data-hub-guide="true" className="text-[9.5px] text-[#64748B] mt-0.5 leading-snug">{pol.desc}</div>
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

  const { services: effectiveServices } = useMemo(
    () =>
      applyLocalCourierAndRegionToServices(
        config.services.filter((s) => s.enabled),
        storeLocation,
        businessCategory
      ),
    [config.services, storeLocation, businessCategory]
  );
  const enabledServices = effectiveServices;

  const useGoogleMaps = hasGoogleMapsApiKey();
  const [buyerCoords, setBuyerCoords] = useState<{ lat: number; lng: number } | null>(
    selection ? { lat: selection.buyerLat, lng: selection.buyerLng } : null
  );
  const [buyerAddress, setBuyerAddress] = useState<string>(selection?.buyerAddress || '');
  const [routeResult, setRouteResult] = useState<RouteCalculationResult | null>(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsAccuracyMeters, setGpsAccuracyMeters] = useState<number | null>(null);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [gmapLinkText, setGmapLinkText] = useState('');
  const [gmapLinkLoading, setGmapLinkLoading] = useState(false);
  const [gmapLinkError, setGmapLinkError] = useState<string | null>(null);
  const [showManualLinkInput, setShowManualLinkInput] = useState(false);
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
  const buyerExplicitAddressRef = useRef<string | undefined>(undefined);
  const buyerAutoTimerRef = useRef<number | null>(null);
  const buyerLastResolvedRef = useRef<string>('');

  const effectiveBillingMode = resolveEffectiveBillingMode(config, pickedBillingMode);

  // Recalculate route whenever buyerCoords or store coords or buffer changes
  useEffect(() => {
    if (!buyerCoords) return;
    let cancelled = false;
    setRouteLoading(true);
    const pendingPlace = buyerPlaceNameRef.current;
    const explicitAddr = buyerExplicitAddressRef.current;

    if (explicitAddr) {
      const combined =
        pendingPlace && !explicitAddr.toLowerCase().includes(pendingPlace.toLowerCase().slice(0, 18))
          ? `${pendingPlace} — ${explicitAddr}`
          : explicitAddr;
      setBuyerAddress(combined);
    } else {
      setBuyerAddress((prev) => pendingPlace || prev || 'Mencari nama jalan...');
      void reverseGeocodeOsm(buyerCoords.lat, buyerCoords.lng).then((addr) => {
        if (cancelled) return;
        if (pendingPlace && addr && !addr.toLowerCase().includes(pendingPlace.toLowerCase().slice(0, 18))) {
          setBuyerAddress(`${pendingPlace} — ${addr}`);
        } else {
          setBuyerAddress(pendingPlace || addr);
        }
      });
    }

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

  // Leaflet map initialization & live updates (fallback when Google Maps API key is unavailable)
  useEffect(() => {
    if (useGoogleMaps || !buyerCoords || !mapDivRef.current) return;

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
        buyerExplicitAddressRef.current = undefined;
        setGpsAccuracyMeters(null);
        const pos = buyerMarker.getLatLng();
        setBuyerCoords({ lat: Number(pos.lat.toFixed(6)), lng: Number(pos.lng.toFixed(6)) });
      });

      map.on('click', (e: L.LeafletMouseEvent) => {
        buyerPlaceNameRef.current = undefined;
        buyerExplicitAddressRef.current = undefined;
        setGpsAccuracyMeters(null);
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
  }, [useGoogleMaps, buyerCoords?.lat, buyerCoords?.lng, storeLat, storeLng]);

  // Draw OSRM route polyline (Leaflet fallback)
  useEffect(() => {
    if (useGoogleMaps || !mapRef.current || !routeResult) return;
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
  }, [useGoogleMaps, routeResult, accentColor]);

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
      setGpsError('Browser tidak mendukung GPS. Ketik nama lokasi atau geser pin di peta.');
      setShowManualSearch(true);
      return;
    }
    setGpsLoading(true);
    setGpsError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsLoading(false);
        buyerPlaceNameRef.current = undefined;
        buyerExplicitAddressRef.current = undefined;
        setGpsAccuracyMeters(
          typeof pos.coords.accuracy === 'number' && Number.isFinite(pos.coords.accuracy)
            ? pos.coords.accuracy
            : null
        );
        setBuyerCoords({
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        });
      },
      (err) => {
        setGpsLoading(false);
        setGpsAccuracyMeters(null);
        const msg =
          err?.code === 1
            ? 'Izin lokasi belum diberikan di browser. Aktifkan izin lokasi di browser Anda, atau ketik alamat / geser Pin Biru di peta.'
            : err?.code === 3
              ? 'Waktu deteksi lokasi habis. Coba klik Lokasi Saya lagi atau ketik alamat di atas.'
              : 'Sinyal lokasi sedang tidak tersedia. Anda tetap bisa ketik alamat di atas atau geser Pin Biru di peta.';
        setGpsError(msg);
        setShowManualSearch(true);
        if (!buyerCoords) {
          buyerPlaceNameRef.current = undefined;
          buyerExplicitAddressRef.current = undefined;
          setBuyerCoords({
            lat: Number((storeLat + 0.015).toFixed(6)),
            lng: Number((storeLng + 0.012).toFixed(6)),
          });
        }
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 15000 }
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
        {!useGoogleMaps && (
          <button
            type="button"
            onClick={handleOpenMapFallback}
            className="text-[10px] font-semibold text-[#51637D] hover:text-[#17243D] underline cursor-pointer shrink-0 whitespace-nowrap"
          >
            {showManualSearch ? 'Tutup Cari' : 'Cari Alamat / Peta'}
          </button>
        )}
      </div>

      {useGoogleMaps ? (
        <>
          {/* Google Maps Interaktif Pelanggan: Ketik Lokasi + Pusatkan Lokasi + Rute & Akurasi */}
          <div className="rounded-xl border border-[#DCE5EF] bg-white p-2.5">
            <GoogleBuyerShippingMap
              storeLat={storeLat}
              storeLng={storeLng}
              storePinLabel={storeMeta.pinLabel}
              buyerLat={buyerCoords?.lat}
              buyerLng={buyerCoords?.lng}
              routePolyline={routeResult?.polylineCoords}
              routeIsFallback={routeResult?.source === 'haversine_fallback'}
              accentColor={accentColor}
              compact={compact}
              gpsLoading={gpsLoading}
              gpsAccuracyMeters={gpsAccuracyMeters}
              onSelectBuyerLocation={(nextLat, nextLng, formattedAddress, placeName) => {
                buyerPlaceNameRef.current = placeName;
                buyerExplicitAddressRef.current = formattedAddress;
                setGpsAccuracyMeters(null);
                setGpsError(null);
                setGmapLinkError(null);
                setBuyerCoords({
                  lat: Number(nextLat.toFixed(6)),
                  lng: Number(nextLng.toFixed(6)),
                });
              }}
              onCenterMyLocation={handleActivateGps}
              onDirectMapsInput={(rawInput) => {
                void handleApplyBuyerGmapLink(rawInput);
              }}
            />
          </div>

          {/* Opsi Sekunder Ringkas: Input Maps Manual (Tempel Link) */}
          <div className="space-y-1.5">
            <button
              type="button"
              onClick={() => setShowManualLinkInput((v) => !v)}
              className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#5B708B] hover:text-[#17243D] cursor-pointer"
            >
              {showManualLinkInput ? (
                <ChevronDown className="w-3 h-3 text-[#00A873]" />
              ) : (
                <ChevronRight className="w-3 h-3 text-[#00A873]" />
              )}
              <span>Atau Input Maps Manual (Tempel Link Share)</span>
            </button>

            {showManualLinkInput && (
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
                    className="w-full h-8.5 pl-7 pr-2 text-[10.5px] rounded-lg border border-[#CBD7E6] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => void handleApplyBuyerGmapLink()}
                  disabled={gmapLinkLoading}
                  className="h-8.5 px-3 rounded-lg text-white text-[10.5px] font-bold shadow-2xs transition-opacity disabled:opacity-60 cursor-pointer shrink-0 whitespace-nowrap"
                  style={{ backgroundColor: accentColor }}
                >
                  {gmapLinkLoading ? 'Membaca...' : 'Pakai'}
                </button>
              </div>
            )}
          </div>

          {(gpsError || gmapLinkError) && (
            <div className="flex items-start gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-[10px] text-amber-900 leading-snug">
              <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
              <span>{gmapLinkError || gpsError}</span>
            </div>
          )}
        </>
      ) : (
        <>
          {/* Fallback saat Google Maps API Key belum tersedia */}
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

          <button
            type="button"
            onClick={handleActivateGps}
            disabled={gpsLoading}
            className="w-full min-h-[36px] px-3 py-1.5 rounded-lg border border-[#DCE5EF] bg-white hover:border-[#00C98A] text-[#17243D] text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-60 cursor-pointer"
          >
            {gpsLoading ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin shrink-0" style={{ color: accentColor }} />
                <span>Mendeteksi titik lokasi...</span>
              </>
            ) : (
              <>
                <Crosshair className="w-3.5 h-3.5 shrink-0" style={{ color: accentColor }} />
                <span>
                  {buyerCoords ? 'Perbarui Lokasi Saya' : 'Lokasi Saya'}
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
                        buyerPlaceNameRef.current = undefined;
                        buyerExplicitAddressRef.current = item.displayName;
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
        </>
      )}

      {/* Map (Leaflet fallback) + Info Akurasi Jarak + Estimasi Ongkir */}
      {buyerCoords && (
        <div className="space-y-2">
          {!useGoogleMaps && (
            <div className="relative">
              <div
                ref={mapDivRef}
                className={`w-full ${compact ? 'h-[175px]' : 'h-[215px]'} rounded-xl overflow-hidden border border-[#DCE5EF] z-0`}
              />
              <div className="mt-1 text-[9.5px] text-[#64748B] text-center">
                Geser <strong>Pin Biru (Lokasi Anda)</strong> atau klik peta jika titik kurang pas.
              </div>
            </div>
          )}

          {/* Info Jarak & Akurasi Lokasi */}
          <div className="rounded-xl bg-white border border-[#DCE5EF] px-2.5 py-2 space-y-1 text-[10.5px]">
            <div className="text-[#334155] leading-snug">
              <span className="font-bold text-[#17243D]">Alamat Tujuan: </span>
              <span>{buyerAddress || 'Mencari nama jalan...'}</span>
            </div>
            <div className="flex items-center justify-between gap-2 text-[9.5px] text-[#64748B]">
              <span>Titik Koordinat:</span>
              <span className="font-mono tabular-nums text-[#334155]">
                {buyerCoords.lat.toFixed(6)}, {buyerCoords.lng.toFixed(6)}
              </span>
            </div>
            {typeof gpsAccuracyMeters === 'number' && Number.isFinite(gpsAccuracyMeters) && (
              <div className="flex items-center justify-between gap-2 text-[9.5px] text-[#059669]">
                <span className="font-semibold">Akurasi Titik GPS:</span>
                <span className="font-bold tabular-nums">±{Math.round(gpsAccuracyMeters)} meter</span>
              </div>
            )}
            <div className="flex items-center justify-between gap-2 pt-0.5 border-t border-[#EEF3F8]">
              <span className="text-[#5B708B] font-semibold">Akurasi Jarak Rute:</span>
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
                  Estimasi {feeLabel} per Layanan
                </span>
                <span className="text-[9.5px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded">
                  Hanya Estimasi
                </span>
              </div>

              <div className="flex items-start gap-1.5 rounded-lg border border-amber-200 bg-amber-50/90 px-2.5 py-1.5 text-[10px] text-amber-900 leading-snug">
                <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                <span>
                  <strong>Catatan Estimasi:</strong> Tarif di bawah adalah perkiraan berdasarkan jarak rute (+{config.bufferPercent ?? 10}% buffer). <strong>Harga aktual bisa berbeda</strong> dengan tarif resmi di Aplikasi Ojek Online (Gojek, Grab, Maxim) maupun ekspedisi reguler saat pemesanan.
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
                        <div>
                          <div
                            className="text-[12px] font-extrabold tabular-nums"
                            style={{ color: q.exceedsMaxDistance ? '#94A3B8' : accentColor }}
                          >
                            {formatRpCourier(q.fee)}
                          </div>
                          <div className="text-[9px] font-semibold text-[#64748B]">Estimasi</div>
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

/* ============================================================================
 * 5. Separated Cards (B, C, D, E, F) for Profil Usaha & Menu Pelanggan
 * ========================================================================== */
export interface SharedCustomerShippingState {
  buyerCoords: { lat: number; lng: number } | null;
  buyerAddress: string;
  gpsAccuracyMeters: number | null;
  routeResult: RouteCalculationResult | null;
  routeLoading: boolean;
  selection: BuyerCourierSelection | null;
}

export const INITIAL_CUSTOMER_SHIPPING_STATE: SharedCustomerShippingState = {
  buyerCoords: null,
  buyerAddress: '',
  gpsAccuracyMeters: null,
  routeResult: null,
  routeLoading: false,
  selection: null,
};

/* --- B. Card: Cek Estimasi Ongkir (perilaku ringkas sama seperti Card A) --- */
export interface CustomerShippingLocationCardProps {
  businessCategory?: BusinessCategoryId;
  storeLocation?: StoreLocationConfig;
  courierConfig: CourierEstimatorConfig;
  accentColor?: string;
  enabled?: boolean;
  onToggleEnabled?: (next: boolean) => void;
  shippingState: SharedCustomerShippingState;
  onShippingStateChange: (
    updater:
      | SharedCustomerShippingState
      | ((prev: SharedCustomerShippingState) => SharedCustomerShippingState)
  ) => void;
}

export const CustomerShippingLocationCard: React.FC<CustomerShippingLocationCardProps> = ({
  businessCategory,
  storeLocation,
  courierConfig,
  accentColor = '#00A873',
  enabled,
  onToggleEnabled,
  shippingState,
  onShippingStateChange,
}) => {
  const meta = getStoreLocationMeta(businessCategory);
  const feeLabel = resolveCourierFeeLabel(courierConfig.feeLabelMode, businessCategory);
  const isEstimatorEnabled =
    typeof enabled === 'boolean' ? enabled : storeLocation?.shippingEstimatorEnabled !== false;
  const isStoreLocationEnabled = storeLocation?.enabled !== false;
  const hasStoreCoords = hasValidStoreCoordinates(storeLocation);
  const useGoogleMaps = hasGoogleMapsApiKey();

  const storeLat = hasStoreCoords ? storeLocation!.lat! : DEFAULT_FALLBACK_STORE_COORDS.lat;
  const storeLng = hasStoreCoords ? storeLocation!.lng! : DEFAULT_FALLBACK_STORE_COORDS.lng;

  const [editorOpen, setEditorOpen] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [showManualLink, setShowManualLink] = useState(false);
  const [gmapLinkText, setGmapLinkText] = useState('');
  const [gmapLinkLoading, setGmapLinkLoading] = useState(false);
  const [gmapLinkError, setGmapLinkError] = useState<string | null>(null);
  const buyerPlaceNameRef = useRef<string | undefined>(undefined);
  const buyerExplicitAddressRef = useRef<string | undefined>(undefined);

  const buyerCoords = shippingState.buyerCoords;

  // Recalculate route whenever buyerCoords or store coordinates change
  useEffect(() => {
    if (!buyerCoords || !hasStoreCoords || !isStoreLocationEnabled || !isEstimatorEnabled) return;
    let cancelled = false;
    const pendingPlace = buyerPlaceNameRef.current;
    const explicitAddr = buyerExplicitAddressRef.current;

    onShippingStateChange((prev) => ({
      ...prev,
      routeLoading: true,
      buyerAddress: explicitAddr
        ? pendingPlace && !explicitAddr.toLowerCase().includes(pendingPlace.toLowerCase().slice(0, 18))
          ? `${pendingPlace} — ${explicitAddr}`
          : explicitAddr
        : pendingPlace || prev.buyerAddress || 'Mencari nama jalan...',
    }));

    if (!explicitAddr) {
      void reverseGeocodeOsm(buyerCoords.lat, buyerCoords.lng).then((addr) => {
        if (cancelled) return;
        const resolvedAddr =
          pendingPlace && addr && !addr.toLowerCase().includes(pendingPlace.toLowerCase().slice(0, 18))
            ? `${pendingPlace} — ${addr}`
            : pendingPlace || addr;
        onShippingStateChange((prev) => ({
          ...prev,
          buyerAddress: resolvedAddr,
        }));
      });
    }

    void calculateCourierRoute(
      storeLat,
      storeLng,
      buyerCoords.lat,
      buyerCoords.lng,
      courierConfig.bufferPercent ?? 10
    ).then((res) => {
      if (cancelled) return;
      onShippingStateChange((prev) => ({
        ...prev,
        routeResult: res,
        routeLoading: false,
      }));
    });

    return () => {
      cancelled = true;
    };
  }, [
    buyerCoords?.lat,
    buyerCoords?.lng,
    storeLat,
    storeLng,
    hasStoreCoords,
    isStoreLocationEnabled,
    isEstimatorEnabled,
    courierConfig.bufferPercent,
  ]);

  const applyBuyerCoords = (
    lat: number,
    lng: number,
    explicitAddress?: string,
    placeName?: string,
    accuracyMeters: number | null = null,
    collapseAfter = true
  ) => {
    buyerPlaceNameRef.current = placeName;
    buyerExplicitAddressRef.current = explicitAddress;
    setGpsError(null);
    setGmapLinkError(null);
    onShippingStateChange((prev) => ({
      ...prev,
      buyerCoords: { lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) },
      gpsAccuracyMeters: accuracyMeters,
    }));
    if (collapseAfter) {
      setEditorOpen(false);
      setShowManualLink(false);
    }
  };

  const handleMyLocation = () => {
    if (!navigator.geolocation) {
      setGpsError('Browser tidak mendukung GPS. Ketik nama lokasi atau geser pin di peta.');
      return;
    }
    setGpsLoading(true);
    setGpsError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsLoading(false);
        const acc =
          typeof pos.coords.accuracy === 'number' && Number.isFinite(pos.coords.accuracy)
            ? pos.coords.accuracy
            : null;
        applyBuyerCoords(pos.coords.latitude, pos.coords.longitude, undefined, undefined, acc, true);
      },
      (err) => {
        setGpsLoading(false);
        const msg =
          err?.code === 1
            ? 'Izin lokasi belum diberikan di browser. Aktifkan izin lokasi di browser Anda, atau ketik alamat / geser Pin Biru di peta.'
            : err?.code === 3
              ? 'Waktu deteksi lokasi habis. Coba klik Lokasi Saya lagi atau ketik alamat di atas.'
              : 'Sinyal lokasi sedang tidak tersedia. Anda tetap bisa ketik alamat di atas atau geser Pin Biru di peta.';
        setGpsError(msg);
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 15000 }
    );
  };

  const handleApplyManualLink = async (rawOverride?: string) => {
    const raw = (rawOverride ?? gmapLinkText).trim();
    if (!raw) {
      setGmapLinkError('Tempel link share Google Maps (maps.app.goo.gl) atau koordinat lokasi tujuan.');
      return;
    }
    setGmapLinkLoading(true);
    setGmapLinkError(null);
    const resolved = await resolveGoogleMapsInput(raw);
    setGmapLinkLoading(false);
    if (!resolved.ok) {
      setGmapLinkError(resolved.error);
      return;
    }
    setGmapLinkText('');
    applyBuyerCoords(resolved.lat, resolved.lng, undefined, resolved.placeName, null, true);
  };

  return (
    <div
      className={`rounded-2xl border border-[#C5DCDC] bg-white shadow-[0_2px_4px_-1px_rgba(31,29,72,0.06)] p-4 space-y-3 ${
        editorOpen ? 'md:col-span-2' : ''
      }`}
    >
      {/* Header + Toggle ON/OFF */}
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex items-start gap-2.5 min-w-0">
          <span className="w-7 h-7 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center shrink-0 mt-0.5">
            <Navigation className="w-3.5 h-3.5" />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <h3 className="text-[12px] font-bold text-[#1F1D48]">
                4. Cek Estimasi {feeLabel}
              </h3>
              {isEstimatorEnabled && (
                <span className="text-[9.5px] font-bold px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200 shrink-0">
                  Menu Pelanggan
                </span>
              )}
            </div>
            <p data-hub-guide="true" className="text-[10.5px] text-[#5A7575] mt-0.5 leading-snug">
              {isEstimatorEnabled
                ? `Ketik alamat tujuan atau klik Lokasi Saya buat cek jarak & perkiraan ${feeLabel.toLowerCase()}.`
                : `Lagi nonaktif — nyalain biar pembeli bisa cek perkiraan ${feeLabel.toLowerCase()} sendiri.`}
            </p>
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={isEstimatorEnabled}
          aria-label={`Aktifkan Cek Estimasi ${feeLabel}`}
          onClick={() => onToggleEnabled?.(!isEstimatorEnabled)}
          className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer mt-0.5 ${
            isEstimatorEnabled ? 'bg-[#1F9D97]' : 'bg-[#CBD5E1]'
          }`}
        >
          <span
            className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow-xs transition-transform ${
              isEstimatorEnabled ? 'translate-x-[18px]' : 'translate-x-[3px]'
            }`}
          />
        </button>
      </div>

      {isEstimatorEnabled && (
        <>
          {!isStoreLocationEnabled ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[10.5px] text-amber-900 leading-snug">
              Nyalain dulu <strong>3. {meta.title}</strong> di sebelah biar perkiraan {feeLabel.toLowerCase()} bisa kehitung otomatis.
            </div>
          ) : !hasStoreCoords ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[10.5px] text-amber-900 leading-snug">
              Pasang pin lokasi dulu di <strong>3. {meta.title}</strong> biar jarak &amp; perkiraan {feeLabel.toLowerCase()} pas sama lokasimu.
            </div>
          ) : !editorOpen ? (
            /* Perilaku Ringkas sama dengan Card A:
               - Jika sudah diisi: hanya tampilkan Alamat Terdeteksi (+ tombol Ubah >)
               - Jika belum diisi: hanya tampilkan Cari Lokasi di Google Maps (Tinggal Ketik) > */
            buyerCoords ? (
              <button
                type="button"
                onClick={() => setEditorOpen(true)}
                className="w-full text-left px-3 py-2.5 rounded-xl bg-[#F4FAFA] border border-[#C5DCDC] hover:border-[#0EA5E9] hover:bg-sky-50/40 transition-colors flex items-center justify-between gap-2.5 cursor-pointer group"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="text-[10.5px] text-[#334155] leading-snug">
                    <span className="font-bold text-[#1F1D48]">Alamat Terdeteksi: </span>
                    <span>
                      {shippingState.buyerAddress ||
                        `${buyerCoords.lat.toFixed(6)}, ${buyerCoords.lng.toFixed(6)}`}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap text-[9.5px] text-[#5A7575]">
                    {shippingState.routeLoading ? (
                      <span className="italic">Menghitung jarak rute...</span>
                    ) : shippingState.routeResult ? (
                      <span className="font-semibold text-[#1F1D48] tabular-nums">
                        Jarak: {shippingState.routeResult.bufferedKm.toFixed(1)} km (dihitung{' '}
                        {shippingState.routeResult.billedKm} km)
                        {shippingState.routeResult.durationMinutes
                          ? ` · ±${shippingState.routeResult.durationMinutes} mnt`
                          : ''}
                      </span>
                    ) : null}
                    {typeof shippingState.gpsAccuracyMeters === 'number' &&
                      Number.isFinite(shippingState.gpsAccuracyMeters) && (
                        <span className="text-[#1F9D97] font-semibold">
                          · Akurasi GPS ±{Math.round(shippingState.gpsAccuracyMeters)} m
                        </span>
                      )}
                  </div>
                </div>
                <span className="inline-flex items-center gap-0.5 text-[10.5px] font-semibold text-sky-600 shrink-0 whitespace-nowrap">
                  <span>Ubah</span>
                  <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setEditorOpen(true)}
                className="w-full text-left px-3 py-2.5 rounded-xl bg-[#F4FAFA] border border-[#C5DCDC] hover:border-[#0EA5E9] hover:bg-sky-50/40 transition-colors flex items-center justify-between gap-2 cursor-pointer group"
              >
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#1F1D48]">
                  <Search className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                  <span>Cari Lokasi di Google Maps (Tinggal Ketik)</span>
                </span>
                <ChevronRight className="w-4 h-4 text-sky-600 shrink-0 group-hover:translate-x-0.5 transition-transform" />
              </button>
            )
          ) : (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10.5px] font-bold text-[#17243D]">
                  Cari Lokasi di Google Maps (Tinggal Ketik)
                </span>
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#5B708B] hover:text-[#17243D] cursor-pointer"
                >
                  <span>Tutup</span>
                  <ChevronDown className="w-3.5 h-3.5" />
                </button>
              </div>

              {useGoogleMaps ? (
                <div className="rounded-xl border border-[#DCE5EF] bg-white p-2.5">
                  <GoogleBuyerShippingMap
                    storeLat={storeLat}
                    storeLng={storeLng}
                    storePinLabel={meta.pinLabel}
                    buyerLat={buyerCoords?.lat}
                    buyerLng={buyerCoords?.lng}
                    routePolyline={shippingState.routeResult?.polylineCoords}
                    routeIsFallback={shippingState.routeResult?.source === 'haversine_fallback'}
                    accentColor={accentColor}
                    gpsLoading={gpsLoading}
                    gpsAccuracyMeters={shippingState.gpsAccuracyMeters}
                    onSelectBuyerLocation={(nextLat, nextLng, formattedAddress, placeName) => {
                      const pickedFromSearch = Boolean(formattedAddress || placeName);
                      applyBuyerCoords(
                        nextLat,
                        nextLng,
                        formattedAddress,
                        placeName,
                        null,
                        pickedFromSearch
                      );
                    }}
                    onCenterMyLocation={handleMyLocation}
                    onDirectMapsInput={(rawInput) => {
                      void handleApplyManualLink(rawInput);
                    }}
                  />
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleMyLocation}
                  disabled={gpsLoading}
                  className="w-full min-h-[36px] px-3 py-1.5 rounded-lg border border-[#00C98A]/50 bg-[#ECFDF6] hover:bg-[#DCFCE7] text-[#059669] text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-60 cursor-pointer"
                >
                  <Crosshair className="w-3.5 h-3.5 shrink-0" />
                  <span>{gpsLoading ? 'Mendeteksi...' : 'Lokasi Saya'}</span>
                </button>
              )}

              {/* Input Maps Manual + Simpan */}
              <div className="space-y-1.5">
                <button
                  type="button"
                  onClick={() => setShowManualLink((v) => !v)}
                  className="w-full inline-flex items-center justify-between gap-2 min-h-[34px] px-3 py-1.5 rounded-lg border border-[#DCE5EF] bg-white hover:border-[#00C98A] text-[#17243D] text-[11px] font-semibold transition-colors cursor-pointer"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Link2 className="w-3.5 h-3.5 text-[#00A873] shrink-0" />
                    <span>Input Maps Manual</span>
                  </span>
                  {showManualLink ? (
                    <ChevronDown className="w-3.5 h-3.5 text-[#64748B] shrink-0" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5 text-[#64748B] shrink-0" />
                  )}
                </button>

                {showManualLink && (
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
                            void handleApplyManualLink(pasted);
                          }
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            void handleApplyManualLink();
                          }
                        }}
                        placeholder="Tempel link share Maps (maps.app.goo.gl) atau koordinat..."
                        className="w-full h-9 pl-7 pr-2 text-[10.5px] rounded-lg border border-[#CBD7E6] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleApplyManualLink()}
                      disabled={gmapLinkLoading}
                      className="h-9 px-3.5 rounded-lg bg-[#00C98A] hover:bg-[#00B37B] text-white text-[10.5px] font-bold disabled:opacity-60 cursor-pointer shrink-0 whitespace-nowrap"
                    >
                      {gmapLinkLoading ? 'Membaca...' : 'Simpan'}
                    </button>
                  </div>
                )}
              </div>

              {(gpsError || gmapLinkError) && (
                <div className="flex items-start gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-[10px] text-amber-900 leading-snug">
                  <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                  <span>{gmapLinkError || gpsError}</span>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};

/* --- C. Card Terpisah: Estimasi Ongkir per Layanan --- */
export interface ShippingServiceEstimatesCardProps {
  businessCategory?: BusinessCategoryId;
  storeLocation?: StoreLocationConfig;
  courierConfig: CourierEstimatorConfig;
  accentColor?: string;
  shippingState: SharedCustomerShippingState;
  onSelectService?: (sel: BuyerCourierSelection) => void;
  onOpenCourierSettings?: () => void;
}

export const ShippingServiceEstimatesCard: React.FC<ShippingServiceEstimatesCardProps> = ({
  businessCategory,
  storeLocation,
  courierConfig,
  accentColor = '#00A873',
  shippingState,
  onSelectService,
  onOpenCourierSettings,
}) => {
  const feeLabel = resolveCourierFeeLabel(courierConfig.feeLabelMode, businessCategory);
  const { services: enabledServices, regionProfile } = useMemo(
    () =>
      applyLocalCourierAndRegionToServices(
        courierConfig.services.filter((s) => s.enabled),
        storeLocation,
        businessCategory
      ),
    [courierConfig.services, storeLocation, businessCategory]
  );

  const [pickedServiceId, setPickedServiceId] = useState<CourierServiceId>(
    shippingState.selection?.serviceId || enabledServices[0]?.id || 'kurir_toko'
  );

  const routeResult = shippingState.routeResult;
  const buyerCoords = shippingState.buyerCoords;
  const storeLat = hasValidStoreCoordinates(storeLocation)
    ? storeLocation!.lat!
    : DEFAULT_FALLBACK_STORE_COORDS.lat;
  const storeLng = hasValidStoreCoordinates(storeLocation)
    ? storeLocation!.lng!
    : DEFAULT_FALLBACK_STORE_COORDS.lng;

  const quotes = useMemo(() => {
    if (!routeResult) return [];
    return enabledServices.map((svc) => calculateCourierQuote(svc, routeResult.billedKm, 0));
  }, [enabledServices, routeResult]);

  // Sync selected courier quote upward into shared state
  useEffect(() => {
    if (!buyerCoords || !routeResult || quotes.length === 0 || !onSelectService) return;
    const validQuotes = quotes.filter((q) => !q.exceedsMaxDistance);
    const activeQuote =
      validQuotes.find((q) => q.service.id === pickedServiceId) || validQuotes[0] || quotes[0];
    if (!activeQuote) return;
    if (activeQuote.service.id !== pickedServiceId) {
      setPickedServiceId(activeQuote.service.id);
    }
    const billingMode = resolveEffectiveBillingMode(courierConfig);
    onSelectService({
      serviceId: activeQuote.service.id,
      serviceLabel: activeQuote.service.label,
      billingMode,
      feeLabel,
      fee: activeQuote.fee,
      rawFee: activeQuote.rawFee,
      isFree: activeQuote.isFree,
      bufferedKm: routeResult.bufferedKm,
      billedKm: routeResult.billedKm,
      routeSource: routeResult.source,
      buyerLat: buyerCoords.lat,
      buyerLng: buyerCoords.lng,
      buyerAddress:
        shippingState.buyerAddress && shippingState.buyerAddress !== 'Mencari nama jalan...'
          ? shippingState.buyerAddress
          : '',
      storeLat,
      storeLng,
    });
  }, [
    buyerCoords?.lat,
    buyerCoords?.lng,
    shippingState.buyerAddress,
    routeResult,
    quotes,
    pickedServiceId,
    courierConfig,
    feeLabel,
    storeLat,
    storeLng,
  ]);

  return (
    <div
      className={`rounded-2xl border border-[#C5DCDC] bg-white shadow-[0_2px_4px_-1px_rgba(31,29,72,0.06)] p-4 space-y-2.5 ${
        buyerCoords && quotes.length > 0 ? 'md:col-span-2' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2.5 min-w-0">
          <span className="w-7 h-7 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0 mt-0.5">
            <Navigation className="w-3.5 h-3.5" />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <h3 className="text-[12px] font-bold text-[#1F1D48]">
                Estimasi {feeLabel} per Layanan
              </h3>
              <span className="text-[9.5px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full shrink-0">
                Hanya Estimasi
              </span>
            </div>
            <p data-hub-guide="true" className="text-[10.5px] text-[#5A7575] mt-0.5 leading-snug">
              Bandingin perkiraan tarif dari jarak rute, zona kota, sampai tarif kurir lokalmu.
            </p>
          </div>
        </div>

        {onOpenCourierSettings && (
          <button
            type="button"
            onClick={onOpenCourierSettings}
            className="inline-flex items-center gap-1 h-7.5 px-3 rounded-full border border-[#C5DCDC] bg-[#F4FAFA] hover:border-[#1F9D97] hover:bg-[#E4F7F6] text-[10.5px] font-semibold text-[#1F1D48] transition-colors cursor-pointer shrink-0 whitespace-nowrap"
          >
            <SlidersHorizontal className="w-3 h-3 text-[#1F9D97]" />
            <span>Atur Tarif</span>
          </button>
        )}
      </div>

      {/* Info Zona Kota/Kabupaten Otomatis */}
      <div className="flex items-center justify-between gap-2 flex-wrap rounded-xl border border-[#C5DCDC] bg-[#F4FAFA] px-3 py-2 text-[10px]">
        <div className="flex items-center gap-1.5 min-w-0">
          <MapPin className="w-3 h-3 text-[#1F9D97] shrink-0" />
          <span className="text-[#5A7575] font-semibold shrink-0">Zona Tarif:</span>
          <span className="font-bold text-[#1F1D48] truncate">
            {regionProfile.detectedCity
              ? `${regionProfile.detectedCity} · ${regionProfile.zoneLabel}`
              : regionProfile.zoneLabel}
          </span>
        </div>
      </div>

      {/* Catatan Tegas Estimasi */}
      <div
        data-hub-guide="true"
        className="flex items-start gap-1.5 rounded-xl border border-amber-200 bg-amber-50/90 px-2.5 py-2 text-[10px] text-amber-900 leading-snug"
      >
        <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
        <span>
          <strong>Info Estimasi:</strong> Tarif Ojol &amp; Reguler otomatis ikut zona wilayah (+
          {courierConfig.bufferPercent ?? 10}% buffer), sedangkan Kurir Lokal ikut tarifmu sendiri.{' '}
          <strong>Harga asli bisa beda tipis</strong> sama aplikasi Gojek, Grab, Maxim, atau ekspedisi pas pesan.
        </span>
      </div>

      {!buyerCoords ? (
        <div
          data-hub-guide="true"
          className="rounded-xl border border-dashed border-[#C5DCDC] bg-[#F4FAFA] px-3 py-2.5 text-[10.5px] text-[#5A7575] leading-snug"
        >
          Isi alamat tujuan dulu di <strong>4. Cek Estimasi {feeLabel}</strong> buat lihat perkiraan tarif dari {enabledServices.length} layanan aktif (Kurir Lokal, Reguler, Maxim, Grab, GoSend).
        </div>
      ) : shippingState.routeLoading || !routeResult ? (
        <div className="rounded-lg border border-[#DCE5EF] bg-[#F8FBFE] px-3 py-2.5 text-[10.5px] text-[#5B708B] italic">
          Lagi hitung jarak rute &amp; perkiraan {feeLabel.toLowerCase()}...
        </div>
      ) : (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 px-0.5 text-[10px] text-[#5B708B]">
            <span className="font-semibold">Akurasi Jarak Rute:</span>
            <span className="font-bold text-[#17243D] tabular-nums">
              {routeResult.bufferedKm.toFixed(1)} km (dihitung {routeResult.billedKm} km)
              {routeResult.durationMinutes ? ` · ±${routeResult.durationMinutes} mnt` : ''}
            </span>
          </div>

          {quotes.map((q) => {
            const isSelected = pickedServiceId === q.service.id && !q.exceedsMaxDistance;
            const isLocalFixed =
              q.service.id === 'kurir_toko' ||
              q.service.id === 'kurir_toko_express' ||
              q.service.id === 'kurir_armada_toko' ||
              q.service.id === 'kurir_armada_toko_express';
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
                  <div
                    className="text-[12px] font-extrabold tabular-nums"
                    style={{ color: q.exceedsMaxDistance ? '#94A3B8' : accentColor }}
                  >
                    {formatRpCourier(q.fee)}
                  </div>
                  <div className="text-[9px] font-semibold text-[#64748B]">
                    {isLocalFixed
                      ? q.service.pricingMode === 'per_kota'
                        ? 'Flat Kota'
                        : 'Tarif Toko'
                      : 'Estimasi'}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

/* --- Shared Helper: Info Tarif Ojol (Gojek, Grab, Maxim per-kilo) per Kota/Kabupaten --- */
const RegionalOjolPerKmBanner: React.FC<{ address?: string }> = ({ address }) => {
  const info = useMemo(() => getRegionalOjolPerKmInfo(address), [address]);
  return (
    <div className="rounded-lg border border-[#DCE5EF] bg-white p-2.5 space-y-2">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1.5 min-w-0">
          <MapPin className="w-3.5 h-3.5 text-[#00A873] shrink-0" />
          <span className="text-[10.5px] font-bold text-[#17243D] truncate">
            Info Tarif Ojol di {info.cityLabel} (Per Kilo)
          </span>
        </div>
        <span className="text-[9px] font-semibold text-[#5B708B] bg-[#F8FBFE] border border-[#DCE5EF] px-1.5 py-0.5 rounded shrink-0">
          {info.regionProfile.zoneLabel}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
        <div className="rounded-md border border-[#BBF7D0] bg-[#ECFDF3] px-2.5 py-1.5">
          <div className="text-[9.5px] font-bold text-[#00880D]">Gojek / per-kilo</div>
          <div className="text-[11.5px] font-extrabold text-[#17243D] tabular-nums">
            ± {formatRpCourier(info.gojek.perKmFare)}
            <span className="text-[9.5px] font-semibold text-[#5B708B]"> /km</span>
          </div>
          <div className="text-[9px] text-[#475569] tabular-nums">
            Dasar {formatRpCourier(info.gojek.baseFare)} ({info.gojek.baseKm} km)
          </div>
        </div>

        <div className="rounded-md border border-[#A7F3D0] bg-[#ECFDF5] px-2.5 py-1.5">
          <div className="text-[9.5px] font-bold text-[#00B14F]">Grab / per-kilo</div>
          <div className="text-[11.5px] font-extrabold text-[#17243D] tabular-nums">
            ± {formatRpCourier(info.grab.perKmFare)}
            <span className="text-[9.5px] font-semibold text-[#5B708B]"> /km</span>
          </div>
          <div className="text-[9px] text-[#475569] tabular-nums">
            Dasar {formatRpCourier(info.grab.baseFare)} ({info.grab.baseKm} km)
          </div>
        </div>

        <div className="rounded-md border border-[#FDE68A] bg-[#FFFBEB] px-2.5 py-1.5">
          <div className="text-[9.5px] font-bold text-[#B45309]">Maxim / per-kilo</div>
          <div className="text-[11.5px] font-extrabold text-[#17243D] tabular-nums">
            ± {formatRpCourier(info.maxim.perKmFare)}
            <span className="text-[9.5px] font-semibold text-[#5B708B]"> /km</span>
          </div>
          <div className="text-[9px] text-[#475569] tabular-nums">
            Dasar {formatRpCourier(info.maxim.baseFare)} ({info.maxim.baseKm} km)
          </div>
        </div>
      </div>

      <p data-hub-guide="true" className="text-[9.5px] text-[#64748B] leading-snug">
        Acuan estimasi per-km di wilayah Anda sebagai pembanding saat menentukan tarif kurir.
      </p>
    </div>
  );
};

/* --- Shared Helper: Editor Setting Harga (Per Kilo / Per Kota + Reguler / Express) --- */
const MerchantCourierPricingFields: React.FC<{
  title: string;
  pricing: Required<LocalCourierPricingConfig>;
  onPatch: (patch: Partial<Required<LocalCourierPricingConfig>>) => void;
}> = ({ title, pricing, onPatch }) => {
  const isPerKota = pricing.pricingMode === 'per_kota';
  return (
    <div className="pt-2.5 border-t border-[#DCE5EF] space-y-2.5">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <span className="text-[10.5px] font-bold text-[#17243D]">{title}</span>
        <div className="inline-flex rounded-lg border border-[#DCE5EF] bg-white p-0.5">
          {(
            [
              { id: 'per_kilo', label: 'Per Kilo (km)' },
              { id: 'per_kota', label: 'Per Kota (Flat)' },
            ] as { id: LocalCourierPricingMode; label: string }[]
          ).map((opt) => {
            const active = pricing.pricingMode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onPatch({ pricingMode: opt.id })}
                className={`h-6.5 px-2.5 rounded-md text-[10px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#00C98A] text-white shadow-2xs'
                    : 'text-[#5B708B] hover:text-[#17243D]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Opsi 1: Reguler (Banyak orderan & rute) */}
      <div
        className={`rounded-lg border p-2.5 space-y-2 transition-colors ${
          pricing.regulerEnabled
            ? 'border-[#DCE5EF] bg-white'
            : 'border-[#E2E8F0] bg-[#F8FAFC] opacity-75'
        }`}
      >
        <label className="flex items-start justify-between gap-2 cursor-pointer">
          <div className="flex items-start gap-2 min-w-0">
            <input
              type="checkbox"
              checked={pricing.regulerEnabled}
              onChange={(e) => onPatch({ regulerEnabled: e.target.checked })}
              className="accent-[#00A873] mt-0.5 shrink-0"
            />
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-[#17243D] leading-snug">
                Reguler (Banyak orderan &amp; rute)
              </div>
              <div data-hub-guide="true" className="text-[9.5px] text-[#64748B] leading-snug">
                Lebih hemat — kurir mengantar beberapa pesanan dalam satu rute sekaligus.
              </div>
            </div>
          </div>
          <span className="text-[9.5px] font-semibold px-1.5 py-0.5 rounded bg-[#ECFDF6] text-[#059669] shrink-0">
            {isPerKota ? 'Flat Kota' : 'Per Km'}
          </span>
        </label>

        {pricing.regulerEnabled &&
          (isPerKota ? (
            <div>
              <label className="block text-[9.5px] font-semibold text-[#5B708B] mb-0.5">
                Tarif Flat Per Kota — Reguler (Rp)
              </label>
              <input
                type="number"
                min={0}
                step={500}
                value={pricing.regulerCityFare}
                onChange={(e) =>
                  onPatch({
                    regulerCityFare: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-full h-7.5 px-2.5 text-[11px] font-mono tabular-nums rounded-md border border-[#DCE5EF] bg-[#F8FBFE] focus:bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
              />
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-1.5">
              <div>
                <label className="block text-[9.5px] font-semibold text-[#5B708B] mb-0.5">
                  Tarif Dasar (Rp)
                </label>
                <input
                  type="number"
                  min={0}
                  step={500}
                  value={pricing.regulerBaseFare}
                  onChange={(e) =>
                    onPatch({
                      regulerBaseFare: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full h-7.5 px-2 text-[10.5px] font-mono tabular-nums rounded-md border border-[#DCE5EF] bg-[#F8FBFE] focus:bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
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
                  value={pricing.regulerBaseKm}
                  onChange={(e) =>
                    onPatch({
                      regulerBaseKm: Math.max(0, Math.min(50, Number(e.target.value) || 0)),
                    })
                  }
                  className="w-full h-7.5 px-2 text-[10.5px] font-mono tabular-nums rounded-md border border-[#DCE5EF] bg-[#F8FBFE] focus:bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
                />
              </div>
              <div>
                <label className="block text-[9.5px] font-semibold text-[#5B708B] mb-0.5">
                  Per Kilo (+Rp/km)
                </label>
                <input
                  type="number"
                  min={0}
                  step={500}
                  value={pricing.regulerPerKmFare}
                  onChange={(e) =>
                    onPatch({
                      regulerPerKmFare: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full h-7.5 px-2 text-[10.5px] font-mono tabular-nums rounded-md border border-[#DCE5EF] bg-[#F8FBFE] focus:bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
                />
              </div>
            </div>
          ))}
      </div>

      {/* Opsi 2: Express (Hanya Satu orderan) */}
      <div
        className={`rounded-lg border p-2.5 space-y-2 transition-colors ${
          pricing.expressEnabled
            ? 'border-[#DCE5EF] bg-white'
            : 'border-[#E2E8F0] bg-[#F8FAFC] opacity-75'
        }`}
      >
        <label className="flex items-start justify-between gap-2 cursor-pointer">
          <div className="flex items-start gap-2 min-w-0">
            <input
              type="checkbox"
              checked={pricing.expressEnabled}
              onChange={(e) => onPatch({ expressEnabled: e.target.checked })}
              className="accent-[#00A873] mt-0.5 shrink-0"
            />
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-[#17243D] leading-snug">
                Express (Hanya Satu orderan)
              </div>
              <div data-hub-guide="true" className="text-[9.5px] text-[#64748B] leading-snug">
                Prioritas langsung antar — 1 kurir khusus untuk 1 pesanan tanpa digabung.
              </div>
            </div>
          </div>
          <span className="text-[9.5px] font-semibold px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200 shrink-0">
            {isPerKota ? 'Flat Kota' : 'Per Km'}
          </span>
        </label>

        {pricing.expressEnabled &&
          (isPerKota ? (
            <div>
              <label className="block text-[9.5px] font-semibold text-[#5B708B] mb-0.5">
                Tarif Flat Per Kota — Express (Rp)
              </label>
              <input
                type="number"
                min={0}
                step={500}
                value={pricing.expressCityFare}
                onChange={(e) =>
                  onPatch({
                    expressCityFare: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-full h-7.5 px-2.5 text-[11px] font-mono tabular-nums rounded-md border border-[#DCE5EF] bg-[#F8FBFE] focus:bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
              />
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-1.5">
              <div>
                <label className="block text-[9.5px] font-semibold text-[#5B708B] mb-0.5">
                  Tarif Dasar (Rp)
                </label>
                <input
                  type="number"
                  min={0}
                  step={500}
                  value={pricing.expressBaseFare}
                  onChange={(e) =>
                    onPatch({
                      expressBaseFare: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full h-7.5 px-2 text-[10.5px] font-mono tabular-nums rounded-md border border-[#DCE5EF] bg-[#F8FBFE] focus:bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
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
                  value={pricing.expressBaseKm}
                  onChange={(e) =>
                    onPatch({
                      expressBaseKm: Math.max(0, Math.min(50, Number(e.target.value) || 0)),
                    })
                  }
                  className="w-full h-7.5 px-2 text-[10.5px] font-mono tabular-nums rounded-md border border-[#DCE5EF] bg-[#F8FBFE] focus:bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
                />
              </div>
              <div>
                <label className="block text-[9.5px] font-semibold text-[#5B708B] mb-0.5">
                  Per Kilo (+Rp/km)
                </label>
                <input
                  type="number"
                  min={0}
                  step={500}
                  value={pricing.expressPerKmFare}
                  onChange={(e) =>
                    onPatch({
                      expressPerKmFare: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full h-7.5 px-2 text-[10.5px] font-mono tabular-nums rounded-md border border-[#DCE5EF] bg-[#F8FBFE] focus:bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
                />
              </div>
            </div>
          ))}
      </div>
    </div>
  );
};

/* --- D. Card Terpisah: Kurir Lokal (Info Tarif Ojol Kota/Kabupaten + Setting Merchant + Chat Kurir Lokal Pembeli) --- */
export interface LocalCourierCardProps {
  businessCategory?: BusinessCategoryId;
  storeName?: string;
  storeLocation?: StoreLocationConfig;
  buyerSelection?: BuyerCourierSelection | null;
  onUpdateStoreLocation: (next: StoreLocationConfig) => void;
}

export const LocalCourierCard: React.FC<LocalCourierCardProps> = ({
  businessCategory,
  storeName,
  storeLocation,
  buyerSelection,
  onUpdateStoreLocation,
}) => {
  const meta = getStoreLocationMeta(businessCategory);
  const loc = storeLocation || {};
  const resolvedPricing = useMemo(() => resolveLocalCourierPricing(storeLocation), [storeLocation]);

  const [courierName, setCourierName] = useState(loc.localCourierName || '');
  const [courierPhone, setCourierPhone] = useState(loc.localCourierPhone || '');
  const [pricing, setPricing] = useState<Required<LocalCourierPricingConfig>>(resolvedPricing);
  const [savedNotice, setSavedNotice] = useState(false);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    setCourierName(loc.localCourierName || '');
    setCourierPhone(loc.localCourierPhone || '');
  }, [loc.localCourierName, loc.localCourierPhone]);

  useEffect(() => {
    setPricing(resolvedPricing);
  }, [resolvedPricing]);

  const patchPricing = (patch: Partial<Required<LocalCourierPricingConfig>>) => {
    setPricing((prev) => ({ ...prev, ...patch }));
  };

  const handleSave = () => {
    onUpdateStoreLocation({
      ...loc,
      localCourierName: courierName.trim(),
      localCourierPhone: courierPhone.trim(),
      localCourierPricing: { ...pricing },
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1800);
  };

  const localWaShortcut = useMemo(() => {
    const allLinks = buildMerchantCourierAppLinks({
      storeName,
      storeLocation: {
        ...loc,
        localCourierName: courierName.trim() || loc.localCourierName,
        localCourierPhone: courierPhone.trim() || loc.localCourierPhone,
      },
      buyerLat: buyerSelection?.buyerLat,
      buyerLng: buyerSelection?.buyerLng,
      buyerAddress: buyerSelection?.buyerAddress || undefined,
      billedKm: buyerSelection?.billedKm,
      estimatedFee: buyerSelection?.fee,
      localCourierPhone: courierPhone.trim() || loc.localCourierPhone,
      feeLabel: meta.defaultFeeLabel,
    });
    return allLinks.find((l) => l.id === 'local_wa')!;
  }, [storeName, loc, courierName, courierPhone, buyerSelection, meta.defaultFeeLabel]);

  return (
    <div
      className={`rounded-2xl border border-[#C5DCDC] bg-white shadow-[0_2px_4px_-1px_rgba(31,29,72,0.06)] p-4 ${
        expanded ? 'md:col-span-2' : ''
      }`}
    >
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
        className="w-full text-left flex items-center justify-between gap-2.5 cursor-pointer group"
      >
        <div className="flex items-start gap-2.5 min-w-0">
          <span className="w-7 h-7 rounded-lg bg-[#E4F7F6] text-[#1F9D97] flex items-center justify-center shrink-0 mt-0.5">
            <Phone className="w-3.5 h-3.5" />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <h3 className="text-[12px] font-bold text-[#1F1D48] group-hover:text-[#1F9D97] transition-colors">
                Kurir Lokal
              </h3>
              <span className="text-[9.5px] font-semibold px-2 py-0.5 rounded-full bg-[#DCEAEA]/70 text-[#1F1D48]/80 border border-[#C5DCDC] shrink-0">
                Merchant &amp; Pembeli
              </span>
            </div>
            <p data-hub-guide="true" className="text-[10.5px] text-[#5A7575] mt-0.5 leading-snug">
              Atur kontak &amp; tarif kurir lokal di kotamu, lengkap sama pembanding tarif ojol per km.
            </p>
          </div>
        </div>
        <span className="w-7 h-7 rounded-full bg-[#F4FAFA] group-hover:bg-[#E4F7F6] text-[#1F9D97] flex items-center justify-center shrink-0 transition-colors">
          {expanded ? (
            <ChevronDown className="w-4 h-4" />
          ) : (
            <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
          )}
        </span>
      </button>

      {expanded && (
        <div className="mt-3 pt-3 border-t border-[#D5E6E6] space-y-3">
          {/* Info Tarif Ojol per Kota/Kabupaten (Gojek/per-kilo, Grab/per-kilo, Maxim/per-kilo) */}
          <RegionalOjolPerKmBanner address={storeLocation?.address} />

      {/* Bagian 1: Setting Kurir (Merchant) */}
      <div className="rounded-lg border border-[#DCE5EF] bg-[#F8FBFE] p-3 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="text-[11px] font-bold text-[#17243D]">Setting Kurir Lokal (Merchant)</div>
          <button
            type="button"
            onClick={handleSave}
            className="h-7 px-3 rounded-md bg-[#00C98A] hover:bg-[#00B37B] text-white text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer shrink-0 whitespace-nowrap"
          >
            {savedNotice ? (
              <>
                <Check className="w-3 h-3" />
                <span>Tersimpan</span>
              </>
            ) : (
              <span>Simpan</span>
            )}
          </button>
        </div>

        {/* Kontak Kurir */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div>
            <label className="block text-[10px] font-semibold text-[#5B708B] mb-0.5">
              Nama Kurir Lokal / Driver
            </label>
            <input
              type="text"
              value={courierName}
              onChange={(e) => setCourierName(e.target.value)}
              placeholder="Mis. Kurir Lokal / Mas Budi"
              className="w-full h-8 px-2.5 text-[11px] rounded-lg border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
            />
          </div>
          <div>
            <label className="block text-[10px] font-semibold text-[#5B708B] mb-0.5">
              Nomor WA Kurir Lokal
            </label>
            <input
              type="text"
              value={courierPhone}
              onChange={(e) => setCourierPhone(e.target.value)}
              placeholder="0812xxxxxxxx"
              className="w-full h-8 px-2.5 text-[11px] font-mono tabular-nums rounded-lg border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
            />
          </div>
        </div>

        {/* Setting Harga Kurir Lokal */}
        <MerchantCourierPricingFields
          title="Setting Harga Kurir Lokal"
          pricing={pricing}
          onPatch={patchPricing}
        />
      </div>

      {/* Bagian 2: Chat Kurir Lokal (Pembeli) */}
      <div className="rounded-lg border border-[#00C98A]/30 bg-[#F0FDF4] p-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="min-w-0">
          <div className="text-[11px] font-bold text-[#065F46]">Chat Kurir Lokal (Pembeli)</div>
          <p data-hub-guide="true" className="text-[10px] text-[#047857] leading-snug mt-0.5">
            {buyerSelection
              ? `Chat WA otomatis keisi titik jemput toko & alamat pembeli (${buyerSelection.bufferedKm.toFixed(1)} km).`
              : 'Langsung buka WA kurir lokal lengkap sama titik jemput tokomu.'}
          </p>
        </div>
        <a
          href={localWaShortcut.href}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-1.5 h-8.5 px-3.5 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-[11px] font-bold transition-colors shrink-0 whitespace-nowrap"
        >
          <Phone className="w-3.5 h-3.5 shrink-0" />
          <span>{localWaShortcut.label}</span>
          <ExternalLink className="w-3 h-3 opacity-85 shrink-0" />
        </a>
      </div>
        </div>
      )}
    </div>
  );
};

/* --- D2. Card Terpisah: Setting Kurir Toko (Setting seperti Kurir Lokal + Chat Kurir Toko) --- */
export interface StoreCourierCardProps {
  businessCategory?: BusinessCategoryId;
  storeName?: string;
  storeLocation?: StoreLocationConfig;
  buyerSelection?: BuyerCourierSelection | null;
  onUpdateStoreLocation: (next: StoreLocationConfig) => void;
}

export const StoreCourierCard: React.FC<StoreCourierCardProps> = ({
  businessCategory,
  storeName,
  storeLocation,
  buyerSelection,
  onUpdateStoreLocation,
}) => {
  const meta = getStoreLocationMeta(businessCategory);
  const loc = storeLocation || {};
  const isEnabled = loc.storeCourierEnabled !== false;
  const resolvedPricing = useMemo(() => resolveStoreCourierPricing(storeLocation), [storeLocation]);

  const [courierName, setCourierName] = useState(loc.storeCourierName || '');
  const [courierPhone, setCourierPhone] = useState(loc.storeCourierPhone || '');
  const [pricing, setPricing] = useState<Required<LocalCourierPricingConfig>>(resolvedPricing);
  const [savedNotice, setSavedNotice] = useState(false);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    setCourierName(loc.storeCourierName || '');
    setCourierPhone(loc.storeCourierPhone || '');
  }, [loc.storeCourierName, loc.storeCourierPhone]);

  useEffect(() => {
    setPricing(resolvedPricing);
  }, [resolvedPricing]);

  const patchPricing = (patch: Partial<Required<LocalCourierPricingConfig>>) => {
    setPricing((prev) => ({ ...prev, ...patch }));
  };

  const handleToggleEnabled = () => {
    onUpdateStoreLocation({
      ...loc,
      storeCourierEnabled: !isEnabled,
    });
  };

  const handleSave = () => {
    onUpdateStoreLocation({
      ...loc,
      storeCourierEnabled: isEnabled,
      storeCourierName: courierName.trim(),
      storeCourierPhone: courierPhone.trim(),
      storeCourierPricing: { ...pricing },
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1800);
  };

  const storeCourierWaShortcut = useMemo(() => {
    const effectiveName = courierName.trim() || loc.storeCourierName || meta.localCourierLabel;
    const allLinks = buildMerchantCourierAppLinks({
      storeName,
      storeLocation: {
        ...loc,
        localCourierName: effectiveName,
        localCourierPhone: courierPhone.trim() || loc.storeCourierPhone,
      },
      buyerLat: buyerSelection?.buyerLat,
      buyerLng: buyerSelection?.buyerLng,
      buyerAddress: buyerSelection?.buyerAddress || undefined,
      billedKm: buyerSelection?.billedKm,
      estimatedFee: buyerSelection?.fee,
      localCourierPhone: courierPhone.trim() || loc.storeCourierPhone,
      feeLabel: meta.defaultFeeLabel,
    });
    return allLinks.find((l) => l.id === 'local_wa')!;
  }, [
    storeName,
    loc,
    courierName,
    courierPhone,
    buyerSelection,
    meta.defaultFeeLabel,
    meta.localCourierLabel,
  ]);

  return (
    <div
      className={`rounded-2xl border border-[#C5DCDC] bg-white shadow-[0_2px_4px_-1px_rgba(31,29,72,0.06)] p-4 ${
        isEnabled && expanded ? 'md:col-span-2' : ''
      }`}
    >
      <div className="flex items-center justify-between gap-2.5">
        <button
          type="button"
          onClick={() => {
            if (isEnabled) setExpanded((v) => !v);
          }}
          aria-expanded={isEnabled && expanded}
          className={`flex-1 min-w-0 text-left flex items-start gap-2.5 group ${
            isEnabled ? 'cursor-pointer' : 'cursor-default'
          }`}
        >
          <span className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0 mt-0.5">
            <SlidersHorizontal className="w-3.5 h-3.5" />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <h3 className="text-[12px] font-bold text-[#1F1D48] group-hover:text-indigo-600 transition-colors">
                Setting Kurir Toko
              </h3>
              <span className="text-[9.5px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 shrink-0">
                Armada Internal Toko
              </span>
            </div>
            <p data-hub-guide="true" className="text-[10.5px] text-[#5A7575] mt-0.5 leading-snug">
              {isEnabled
                ? 'Atur tarif kurir tokomu sendiri (Per Kilo / Per Kota, Reguler & Express) terpisah dari kurir luar.'
                : 'Lagi nonaktif — nyalain kalau tokomu punya kurir antar sendiri.'}
            </p>
          </div>
        </button>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            role="switch"
            aria-checked={isEnabled}
            aria-label="Aktifkan Kurir Toko"
            onClick={handleToggleEnabled}
            className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
              isEnabled ? 'bg-[#1F9D97]' : 'bg-[#CBD5E1]'
            }`}
          >
            <span
              className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow-xs transition-transform ${
                isEnabled ? 'translate-x-[18px]' : 'translate-x-[3px]'
              }`}
            />
          </button>

          {isEnabled && (
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              aria-expanded={expanded}
              aria-label={expanded ? 'Tutup Setting Kurir Toko' : 'Buka Setting Kurir Toko'}
              className="w-7 h-7 rounded-full bg-[#F4FAFA] hover:bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
            >
              {expanded ? (
                <ChevronDown className="w-4 h-4" />
              ) : (
                <ChevronRight className="w-4 h-4" />
              )}
            </button>
          )}
        </div>
      </div>

      {isEnabled && expanded && (
        <div className="mt-3 pt-3 border-t border-[#D5E6E6] space-y-3">
          <div className="rounded-lg border border-[#DCE5EF] bg-[#F8FBFE] p-3 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="text-[11px] font-bold text-[#17243D]">
                Setting Kurir Toko (Merchant)
              </div>
              <button
                type="button"
                onClick={handleSave}
                className="h-7 px-3 rounded-md bg-[#00C98A] hover:bg-[#00B37B] text-white text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer shrink-0 whitespace-nowrap"
              >
                {savedNotice ? (
                  <>
                    <Check className="w-3 h-3" />
                    <span>Tersimpan</span>
                  </>
                ) : (
                  <span>Simpan</span>
                )}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-semibold text-[#5B708B] mb-0.5">
                  Nama Kurir Toko / Armada
                </label>
                <input
                  type="text"
                  value={courierName}
                  onChange={(e) => setCourierName(e.target.value)}
                  placeholder={`Mis. ${meta.localCourierLabel}`}
                  className="w-full h-8 px-2.5 text-[11px] rounded-lg border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-[#5B708B] mb-0.5">
                  Nomor WA Kurir Toko
                </label>
                <input
                  type="text"
                  value={courierPhone}
                  onChange={(e) => setCourierPhone(e.target.value)}
                  placeholder="0812xxxxxxxx"
                  className="w-full h-8 px-2.5 text-[11px] font-mono tabular-nums rounded-lg border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
                />
              </div>
            </div>

            <MerchantCourierPricingFields
              title="Setting Harga Kurir Toko"
              pricing={pricing}
              onPatch={patchPricing}
            />
          </div>

          <div className="rounded-lg border border-[#00C98A]/30 bg-[#F0FDF4] p-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-[#065F46]">Chat Kurir Toko (Pembeli)</div>
              <p data-hub-guide="true" className="text-[10px] text-[#047857] leading-snug mt-0.5">
                {buyerSelection
                  ? `Chat WA otomatis keisi titik jemput toko & alamat pembeli (${buyerSelection.bufferedKm.toFixed(1)} km).`
                  : 'Langsung buka WA kurir toko lengkap sama titik jemput tokomu.'}
              </p>
            </div>
            <a
              href={storeCourierWaShortcut.href}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 h-8.5 px-3.5 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-[11px] font-bold transition-colors shrink-0 whitespace-nowrap"
            >
              <Phone className="w-3.5 h-3.5 shrink-0" />
              <span>{storeCourierWaShortcut.label}</span>
              <ExternalLink className="w-3 h-3 opacity-85 shrink-0" />
            </a>
          </div>
        </div>
      )}
    </div>
  );
};

/* --- E. Card Terpisah: Lihat Rute di Maps --- */
export interface ViewRouteMapsCardProps {
  businessCategory?: BusinessCategoryId;
  storeLocation?: StoreLocationConfig;
  buyerSelection?: BuyerCourierSelection | null;
}

export const ViewRouteMapsCard: React.FC<ViewRouteMapsCardProps> = ({
  businessCategory,
  storeLocation,
  buyerSelection,
}) => {
  const meta = getStoreLocationMeta(businessCategory);
  const [copiedRoute, setCopiedRoute] = useState(false);

  const routeLink = useMemo(() => {
    const allLinks = buildMerchantCourierAppLinks({
      storeLocation,
      buyerLat: buyerSelection?.buyerLat,
      buyerLng: buyerSelection?.buyerLng,
      buyerAddress: buyerSelection?.buyerAddress || undefined,
      feeLabel: meta.defaultFeeLabel,
    });
    return allLinks.find((l) => l.id === 'gmaps_route')!;
  }, [storeLocation, buyerSelection, meta.defaultFeeLabel]);

  const hasStore = hasValidStoreCoordinates(storeLocation);
  const hasBuyer = Boolean(buyerSelection);

  const handleCopyRoute = () => {
    void copyTextToClipboard(routeLink.href);
    setCopiedRoute(true);
    window.setTimeout(() => setCopiedRoute(false), 2000);
  };

  return (
    <div className="rounded-2xl border border-[#C5DCDC] bg-white shadow-[0_2px_4px_-1px_rgba(31,29,72,0.06)] p-4 space-y-2.5">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2.5 min-w-0">
          <span className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 mt-0.5">
            <MapPin className="w-3.5 h-3.5" />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <h3 className="text-[12px] font-bold text-[#1F1D48]">Lihat Rute di Maps</h3>
              {hasBuyer && buyerSelection && (
                <span className="text-[9.5px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 tabular-nums shrink-0">
                  {buyerSelection.bufferedKm.toFixed(1)} km
                </span>
              )}
            </div>
            <p data-hub-guide="true" className="text-[10.5px] text-[#5A7575] mt-0.5 leading-snug">
              {hasStore && hasBuyer
                ? 'Langsung lihat rute motor dari tokomu ke alamat pembeli.'
                : hasStore
                  ? 'Lihat pin tokomu di Google Maps. Isi tujuan di Cek Estimasi Ongkir biar muncul rute lengkapnya.'
                  : 'Pasang pin toko dulu di kartu 3 biar bisa buka rute di Google Maps.'}
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <a
          href={routeLink.href}
          target="_blank"
          rel="noopener noreferrer"
          className="flex-1 min-w-[180px] inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-lg bg-[#EFF6FF] hover:bg-[#DBEAFE] border border-[#BFDBFE] text-[#1D4ED8] text-[11px] font-bold transition-colors"
        >
          <MapPin className="w-3.5 h-3.5 shrink-0" />
          <span>{hasStore && hasBuyer ? 'Buka Rute di Google Maps' : 'Lihat Lokasi di Google Maps'}</span>
          <ExternalLink className="w-3 h-3 shrink-0" />
        </a>

        <button
          type="button"
          onClick={handleCopyRoute}
          className="inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-lg border border-[#DCE5EF] bg-[#F8FBFE] hover:border-[#2563EB] text-[10.5px] font-semibold text-[#17243D] cursor-pointer shrink-0 whitespace-nowrap"
        >
          {copiedRoute ? (
            <Check className="w-3.5 h-3.5 text-[#00A873]" />
          ) : (
            <Copy className="w-3.5 h-3.5 text-[#5B708B]" />
          )}
          <span>{copiedRoute ? 'Link Tersalin!' : 'Salin Link'}</span>
        </button>
      </div>
    </div>
  );
};

/* --- F. Card Terpisah: Cek Harga Ongkir — Klik Gojek, Grab, atau Maxim --- */
export interface OjolRateCheckCardProps {
  businessCategory?: BusinessCategoryId;
  storeName?: string;
  storeLocation?: StoreLocationConfig;
  buyerSelection?: BuyerCourierSelection | null;
}

export const OjolRateCheckCard: React.FC<OjolRateCheckCardProps> = ({
  businessCategory,
  storeName,
  storeLocation,
  buyerSelection,
}) => {
  const meta = getStoreLocationMeta(businessCategory);
  const [copiedTarget, setCopiedTarget] = useState<'pickup' | 'destination' | null>(null);
  const [autoCopyBanner, setAutoCopyBanner] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const copyTimerRef = useRef<number | null>(null);
  const bannerTimerRef = useRef<number | null>(null);

  const hasStoreCoords = hasValidStoreCoordinates(storeLocation);
  const pickupAddressText =
    storeLocation?.address?.trim() ||
    (hasStoreCoords
      ? `${storeLocation!.lat!.toFixed(6)}, ${storeLocation!.lng!.toFixed(6)}`
      : '');

  const destinationAddressText =
    buyerSelection?.buyerAddress?.trim() ||
    (buyerSelection
      ? `${buyerSelection.buyerLat.toFixed(6)}, ${buyerSelection.buyerLng.toFixed(6)}`
      : '');

  const ojolLinks = useMemo(() => {
    const all = buildMerchantCourierAppLinks({
      storeName,
      storeLocation,
      buyerLat: buyerSelection?.buyerLat,
      buyerLng: buyerSelection?.buyerLng,
      buyerAddress: buyerSelection?.buyerAddress || undefined,
      feeLabel: meta.defaultFeeLabel,
    });
    return all.filter((i) => i.id === 'gojek' || i.id === 'grab' || i.id === 'maxim');
  }, [storeName, storeLocation, buyerSelection, meta.defaultFeeLabel]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
      if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
    };
  }, []);

  const handleCopyField = (target: 'pickup' | 'destination', text: string) => {
    if (!text) return;
    void copyTextToClipboard(text);
    if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    setCopiedTarget(target);
    copyTimerRef.current = window.setTimeout(() => setCopiedTarget(null), 2000);
  };

  const handleOjolClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    item: (typeof ojolLinks)[number]
  ) => {
    const textToCopy = destinationAddressText || pickupAddressText;
    if (textToCopy) {
      void copyTextToClipboard(textToCopy);
      if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
      setAutoCopyBanner(
        `${destinationAddressText ? 'Alamat tujuan' : 'Alamat jemput'} disalin otomatis — tinggal tempel di kolom cari ${item.label}.`
      );
      bannerTimerRef.current = window.setTimeout(() => setAutoCopyBanner(null), 4000);
    }
    if (item.mobileScheme && isLikelyMobileDevice()) {
      const iframe = document.createElement('iframe');
      iframe.style.display = 'none';
      iframe.src = item.mobileScheme;
      document.body.appendChild(iframe);
      window.setTimeout(() => {
        try {
          document.body.removeChild(iframe);
        } catch {
          // ignore
        }
      }, 1200);
      e.preventDefault();
      const href = e.currentTarget.href;
      window.setTimeout(() => {
        if (!document.hidden) {
          window.location.href = href;
        }
      }, 700);
    }
  };

  return (
    <div
      className={`rounded-2xl border border-[#C5DCDC] bg-white shadow-[0_2px_4px_-1px_rgba(31,29,72,0.06)] p-4 ${
        expanded ? 'md:col-span-2' : ''
      }`}
    >
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
        className="w-full text-left flex items-center justify-between gap-2.5 cursor-pointer group"
      >
        <div className="flex items-start gap-2.5 min-w-0">
          <span className="w-7 h-7 rounded-lg bg-[#FEF9DC] text-[#1F1D48] flex items-center justify-center shrink-0 mt-0.5">
            <ExternalLink className="w-3.5 h-3.5" />
          </span>
          <div className="min-w-0">
            <h3 className="text-[12px] font-bold text-[#1F1D48] group-hover:text-[#1F9D97] transition-colors">
              Cek Harga Ongkir — Klik Gojek, Grab, atau Maxim
            </h3>
            <p data-hub-guide="true" className="text-[10.5px] text-[#5A7575] leading-snug mt-0.5">
              Tinggal salin alamat jemput &amp; tujuan di bawah, lalu cek harga langsung di aplikasi ojol.
            </p>
          </div>
        </div>
        <span className="w-7 h-7 rounded-full bg-[#F4FAFA] group-hover:bg-[#FEF9DC] text-[#1F1D48] flex items-center justify-center shrink-0 transition-colors">
          {expanded ? (
            <ChevronDown className="w-4 h-4" />
          ) : (
            <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
          )}
        </span>
      </button>

      {expanded && (
        <div className="mt-3 pt-3 border-t border-[#D5E6E6] space-y-2.5">
          {/* Baris Siap Tempel: Alamat Jemput & Alamat Tujuan (Sinkron otomatis dari Card 3 & Card 4) */}
          <div className="rounded-lg border border-[#DCE5EF] bg-[#F8FBFE] divide-y divide-[#E6EEF6] overflow-hidden">
        {/* 1. Alamat Jemput (Toko) */}
        <div className="px-2.5 py-2 flex items-center justify-between gap-2.5">
          <div className="min-w-0 flex-1">
            <div className="text-[9.5px] font-bold text-[#5B708B] uppercase tracking-wide">
              Alamat Jemput ({storeName || 'Toko'})
            </div>
            <div className="text-[10.5px] text-[#17243D] leading-snug mt-0.5 truncate">
              {pickupAddressText || (
                <span className="text-[#94A3B8] italic">
                  Belum diisi — pasang lokasi toko dulu di kartu 3 ya.
                </span>
              )}
            </div>
          </div>
          {pickupAddressText && (
            <button
              type="button"
              onClick={() => handleCopyField('pickup', pickupAddressText)}
              className="inline-flex items-center gap-1 h-7 px-2.5 rounded-md border border-[#DCE5EF] bg-white hover:border-[#00C98A] text-[10px] font-semibold text-[#17243D] cursor-pointer shrink-0 whitespace-nowrap"
            >
              {copiedTarget === 'pickup' ? (
                <Check className="w-3 h-3 text-[#00A873]" />
              ) : (
                <Copy className="w-3 h-3 text-[#5B708B]" />
              )}
              <span>{copiedTarget === 'pickup' ? 'Tersalin!' : 'Salin'}</span>
            </button>
          )}
        </div>

        {/* 2. Alamat Tujuan (dari Card 4 Cek Estimasi Ongkir) */}
        <div className="px-2.5 py-2 flex items-center justify-between gap-2.5">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[9.5px] font-bold text-[#5B708B] uppercase tracking-wide">
                Alamat Tujuan
              </span>
              {buyerSelection && (
                <span className="text-[9px] font-bold text-[#059669] bg-[#ECFDF6] border border-[#00C98A]/35 px-1.5 py-0.2 rounded tabular-nums">
                  {buyerSelection.bufferedKm.toFixed(1)} km
                </span>
              )}
            </div>
            <div className="text-[10.5px] text-[#17243D] leading-snug mt-0.5 truncate">
              {destinationAddressText || (
                <span className="text-[#94A3B8] italic">
                  Otomatis keisi setelah kamu pilih tujuan di 4. Cek Estimasi Ongkir.
                </span>
              )}
            </div>
          </div>
          {destinationAddressText && (
            <button
              type="button"
              onClick={() => handleCopyField('destination', destinationAddressText)}
              className="inline-flex items-center gap-1 h-7 px-2.5 rounded-md border border-[#DCE5EF] bg-white hover:border-[#00C98A] text-[10px] font-semibold text-[#17243D] cursor-pointer shrink-0 whitespace-nowrap"
            >
              {copiedTarget === 'destination' ? (
                <Check className="w-3 h-3 text-[#00A873]" />
              ) : (
                <Copy className="w-3 h-3 text-[#5B708B]" />
              )}
              <span>{copiedTarget === 'destination' ? 'Disalin' : 'Salin'}</span>
            </button>
          )}
        </div>
      </div>

      {autoCopyBanner && (
        <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#EFF6FF] border border-[#BFDBFE] text-[10px] font-medium text-[#1D4ED8] leading-snug">
          <Check className="w-3.5 h-3.5 shrink-0" />
          <span>{autoCopyBanner}</span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        {ojolLinks.map((item) => (
          <a
            key={item.id}
            href={item.href}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => handleOjolClick(e, item)}
            className="flex items-center justify-between gap-1.5 px-3 py-2.5 rounded-lg border border-[#DCE5EF] hover:border-[#00C98A] transition-colors text-left group min-h-[44px]"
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
              className="w-3.5 h-3.5 shrink-0 opacity-75 group-hover:opacity-100"
              style={{ color: item.brandColor }}
            />
          </a>
        ))}
      </div>
        </div>
      )}
    </div>
  );
};


