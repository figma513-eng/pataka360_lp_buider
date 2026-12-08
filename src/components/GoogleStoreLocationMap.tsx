import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  Map as GoogleMap,
  Pin,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  Check,
  ChevronDown,
  ChevronRight,
  Crosshair,
  ExternalLink,
  Loader2,
  MapPin,
  Maximize2,
  Minimize2,
  Search,
  X,
} from 'lucide-react';
import { extractGoogleMapsUrl, parseCoordinateInput } from '../utils/courierEstimator';

const GOOGLE_MAPS_API_KEY = String(import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '').trim();
const DEFAULT_ID_CENTER: google.maps.LatLngLiteral = { lat: -6.2088, lng: 106.8456 };

export function hasGoogleMapsApiKey(): boolean {
  return GOOGLE_MAPS_API_KEY.length > 0;
}

function isQuotaError(err: unknown): boolean {
  const msg = String(err instanceof Error ? err.message : err || '').toLowerCase();
  return (
    msg.includes('resource_exhausted') ||
    msg.includes('over_query_limit') ||
    msg.includes('quota') ||
    msg.includes('429')
  );
}

interface UsePlacesAutocompleteResult {
  suggestions: google.maps.places.AutocompleteSuggestion[];
  isLoading: boolean;
  error: Error | null;
  retry: () => void;
  resetSession: () => void;
}

function usePlacesAutocomplete(
  inputString: string,
  originLat?: number,
  originLng?: number
): UsePlacesAutocompleteResult {
  const placesLib = useMapsLibrary('places');
  const sessionTokenRef = useRef<google.maps.places.AutocompleteSessionToken | null>(null);
  const lastFetchedKeyRef = useRef<string | null>(null);

  const [suggestions, setSuggestions] = useState<google.maps.places.AutocompleteSuggestion[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  const trimmed = inputString.trim();
  const isLinkOrCoord =
    Boolean(extractGoogleMapsUrl(trimmed)) || Boolean(parseCoordinateInput(trimmed));
  const biasKey =
    typeof originLat === 'number' && typeof originLng === 'number'
      ? `${originLat.toFixed(2)},${originLng.toFixed(2)}`
      : '';

  useEffect(() => {
    if (!placesLib) return;

    if (trimmed.length < 2 || isLinkOrCoord) {
      lastFetchedKeyRef.current = null;
      setSuggestions((prev) => (prev.length > 0 ? [] : prev));
      setError(null);
      setIsLoading(false);
      return;
    }

    const requestKey = `${trimmed}::${biasKey}::${retryCount}`;
    if (lastFetchedKeyRef.current === requestKey) return;

    let cancelled = false;
    let completed = false;

    const timerId = window.setTimeout(() => {
      if (cancelled) return;
      lastFetchedKeyRef.current = requestKey;

      const { AutocompleteSessionToken, AutocompleteSuggestion } = placesLib;
      if (!sessionTokenRef.current) {
        sessionTokenRef.current = new AutocompleteSessionToken();
      }

      const request: google.maps.places.AutocompleteRequest = {
        input: trimmed,
        sessionToken: sessionTokenRef.current,
        language: 'id',
        includedRegionCodes: ['id'],
        ...(typeof originLat === 'number' && typeof originLng === 'number'
          ? {
              locationBias: {
                center: { lat: originLat, lng: originLng },
                radius: 35000,
              },
            }
          : {}),
      };

      setIsLoading(true);
      setError(null);

      AutocompleteSuggestion.fetchAutocompleteSuggestions(request)
        .then((res) => {
          if (cancelled) return;
          completed = true;
          setSuggestions(res?.suggestions ?? []);
          setIsLoading(false);
        })
        .catch((err: unknown) => {
          if (cancelled) return;
          completed = true;
          setSuggestions([]);
          setIsLoading(false);
          setError(err instanceof Error ? err : new Error(String(err)));
          if (isQuotaError(err) && typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          }
          console.error('Places Autocomplete request failed:', err);
        });
    }, 300);

    return () => {
      cancelled = true;
      window.clearTimeout(timerId);
      if (!completed) {
        if (lastFetchedKeyRef.current === requestKey) {
          lastFetchedKeyRef.current = null;
        }
        setIsLoading(false);
      }
    };
  }, [placesLib, trimmed, isLinkOrCoord, biasKey, originLat, originLng, retryCount]);

  const retry = useCallback(() => {
    lastFetchedKeyRef.current = null;
    setError(null);
    setRetryCount((c) => c + 1);
  }, []);

  const resetSession = useCallback(() => {
    sessionTokenRef.current = null;
    lastFetchedKeyRef.current = null;
    setError(null);
    setSuggestions([]);
    setIsLoading(false);
  }, []);

  return { suggestions, isLoading, error, retry, resetSession };
}

/* ============================================================================
 * 1. Merchant Store Location Picker (Compact Search + Save + Collapsible > Map)
 * ========================================================================== */
interface PendingStoreDraft {
  lat: number;
  lng: number;
  formattedAddress?: string;
  placeName?: string;
}

interface InnerGoogleStorePickerProps {
  lat?: number;
  lng?: number;
  hasCoords: boolean;
  pinLabel: string;
  placeholder?: string;
  onSelectLocation: (
    lat: number,
    lng: number,
    formattedAddress?: string,
    placeName?: string
  ) => void;
  onDirectMapsInput?: (rawInput: string) => void;
}

const InnerGoogleStorePicker: React.FC<InnerGoogleStorePickerProps> = ({
  lat,
  lng,
  hasCoords,
  pinLabel,
  placeholder = 'Ketik nama toko, gedung, jalan, atau kelurahan...',
  onSelectLocation,
  onDirectMapsInput,
}) => {
  const map = useMap();
  const placesLib = useMapsLibrary('places');

  const [query, setQuery] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [resolvingPlace, setResolvingPlace] = useState(false);
  const [placeError, setPlaceError] = useState<string | null>(null);
  const [pendingDraft, setPendingDraft] = useState<PendingStoreDraft | null>(null);
  const [justSaved, setJustSaved] = useState(false);
  const lastCenteredRef = useRef<string>('');
  const wrapperRef = useRef<HTMLDivElement | null>(null);

  const savedLat = typeof lat === 'number' && Number.isFinite(lat) ? lat : DEFAULT_ID_CENTER.lat;
  const savedLng = typeof lng === 'number' && Number.isFinite(lng) ? lng : DEFAULT_ID_CENTER.lng;
  const activeLat = pendingDraft ? pendingDraft.lat : savedLat;
  const activeLng = pendingDraft ? pendingDraft.lng : savedLng;
  const effectiveHasCoords = Boolean(pendingDraft) || hasCoords;

  const { suggestions, isLoading, error, retry, resetSession } = usePlacesAutocomplete(
    query,
    effectiveHasCoords ? activeLat : undefined,
    effectiveHasCoords ? activeLng : undefined
  );

  // Clear pending draft when parent saved coordinates change externally (e.g. manual link input)
  useEffect(() => {
    setPendingDraft(null);
  }, [lat, lng]);

  // Sync camera whenever active coordinates change while map is visible
  useEffect(() => {
    if (!showMap || !map || !effectiveHasCoords) return;
    const key = `${activeLat.toFixed(6)},${activeLng.toFixed(6)}`;
    if (lastCenteredRef.current === key) return;
    lastCenteredRef.current = key;
    map.panTo({ lat: activeLat, lng: activeLng });
    const currentZoom = map.getZoom() ?? 12;
    if (currentZoom < 15) {
      map.setZoom(16);
    }
  }, [showMap, map, effectiveHasCoords, activeLat, activeLng]);

  // Close autocomplete dropdown when clicking outside
  useEffect(() => {
    const onDocMouseDown = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocMouseDown);
    return () => document.removeEventListener('mousedown', onDocMouseDown);
  }, []);

  // Close expanded map overlay with Escape key
  useEffect(() => {
    if (!isExpanded) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsExpanded(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isExpanded]);

  const markSavedFeedback = useCallback(() => {
    setJustSaved(true);
    window.setTimeout(() => setJustSaved(false), 1800);
  }, []);

  const resolvePrediction = useCallback(
    async (
      suggestion: google.maps.places.AutocompleteSuggestion,
      commitImmediately: boolean
    ) => {
      if (!placesLib || !suggestion.placePrediction) return;
      const prediction = suggestion.placePrediction;
      const place = prediction.toPlace();
      setResolvingPlace(true);
      setPlaceError(null);
      setDropdownOpen(false);
      try {
        await place.fetchFields({
          fields: ['displayName', 'formattedAddress', 'location', 'viewport'],
        });
        const loc = place.location;
        if (!loc) {
          setPlaceError('Lokasi tidak memiliki titik koordinat. Coba pilih hasil lainnya.');
          setResolvingPlace(false);
          return;
        }
        const nextLat = loc.lat();
        const nextLng = loc.lng();
        const displayName =
          typeof place.displayName === 'string' && place.displayName.trim()
            ? place.displayName.trim()
            : prediction.mainText?.text || undefined;
        const formattedAddress =
          typeof place.formattedAddress === 'string' && place.formattedAddress.trim()
            ? place.formattedAddress.trim()
            : prediction.text?.text || undefined;

        lastCenteredRef.current = `${nextLat.toFixed(6)},${nextLng.toFixed(6)}`;
        if (map) {
          if (place.viewport) {
            map.fitBounds(place.viewport);
            map.panTo({ lat: nextLat, lng: nextLng });
          } else {
            map.panTo({ lat: nextLat, lng: nextLng });
            map.setZoom(17);
          }
        }

        setQuery(displayName || formattedAddress || '');
        resetSession();

        if (commitImmediately) {
          setPendingDraft(null);
          onSelectLocation(nextLat, nextLng, formattedAddress, displayName);
          markSavedFeedback();
        } else {
          setPendingDraft({
            lat: nextLat,
            lng: nextLng,
            formattedAddress,
            placeName: displayName,
          });
        }
      } catch (err: unknown) {
        if (isQuotaError(err) && typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        setPlaceError('Gagal mengambil detail lokasi dari Google Maps.');
        console.error('Place detail fetch failed:', err);
      } finally {
        setResolvingPlace(false);
      }
    },
    [placesLib, map, onSelectLocation, resetSession, markSavedFeedback]
  );

  const handleSaveClick = useCallback(async () => {
    setPlaceError(null);
    const trimmed = query.trim();

    // 1. If user pasted a direct Google Maps URL or coordinate
    if (
      trimmed &&
      onDirectMapsInput &&
      (extractGoogleMapsUrl(trimmed) || parseCoordinateInput(trimmed))
    ) {
      setQuery('');
      setDropdownOpen(false);
      setPendingDraft(null);
      onDirectMapsInput(trimmed);
      markSavedFeedback();
      return;
    }

    // 2. If there is a pending selected suggestion or dragged pin, commit it now
    if (pendingDraft) {
      onSelectLocation(
        pendingDraft.lat,
        pendingDraft.lng,
        pendingDraft.formattedAddress,
        pendingDraft.placeName
      );
      setPendingDraft(null);
      markSavedFeedback();
      return;
    }

    // 3. If user typed text without clicking a suggestion, auto-pick top suggestion & save
    if (suggestions.length > 0 && suggestions[0]?.placePrediction) {
      await resolvePrediction(suggestions[0], true);
      return;
    }

    // 4. If coordinates already exist, confirm save
    if (hasCoords) {
      onSelectLocation(savedLat, savedLng);
      markSavedFeedback();
      return;
    }

    setPlaceError('Ketik nama lokasi lalu pilih dari daftar saran sebelum klik Simpan.');
  }, [
    query,
    onDirectMapsInput,
    pendingDraft,
    suggestions,
    hasCoords,
    savedLat,
    savedLng,
    onSelectLocation,
    resolvePrediction,
    markSavedFeedback,
  ]);

  const handleMapClick = useCallback(
    (e: { detail?: { latLng?: google.maps.LatLngLiteral | null } }) => {
      const pt = e.detail?.latLng;
      if (!pt || !Number.isFinite(pt.lat) || !Number.isFinite(pt.lng)) return;
      lastCenteredRef.current = `${pt.lat.toFixed(6)},${pt.lng.toFixed(6)}`;
      setPendingDraft({ lat: pt.lat, lng: pt.lng });
    },
    []
  );

  const handleMarkerDragEnd = useCallback((e: google.maps.MapMouseEvent) => {
    const pt = e.latLng;
    if (!pt) return;
    const nextLat = pt.lat();
    const nextLng = pt.lng();
    if (!Number.isFinite(nextLat) || !Number.isFinite(nextLng)) return;
    lastCenteredRef.current = `${nextLat.toFixed(6)},${nextLng.toFixed(6)}`;
    setPendingDraft({ lat: nextLat, lng: nextLng });
  }, []);

  const mapsHref = effectiveHasCoords
    ? `https://www.google.com/maps/search/?api=1&query=${activeLat},${activeLng}`
    : 'https://www.google.com/maps';

  return (
    <>
      {isExpanded && (
        <div
          className="fixed inset-0 bg-slate-900/55 backdrop-blur-[2px] z-[9998]"
          onClick={() => setIsExpanded(false)}
          aria-hidden="true"
        />
      )}
      <div
        className={
          isExpanded
            ? 'fixed inset-3 sm:inset-6 z-[9999] bg-white rounded-2xl shadow-2xl border border-[#DCE5EF] p-3.5 sm:p-4 flex flex-col gap-2.5'
            : 'space-y-2'
        }
      >
        {isExpanded && (
          <div className="flex items-center justify-between gap-2 pb-1 border-b border-[#EEF3F8]">
            <div className="flex items-center gap-1.5 min-w-0">
              <MapPin className="w-4 h-4 text-[#00A873] shrink-0" />
              <span className="text-[12.5px] font-bold text-[#17243D] truncate">
                Pilih Titik Lokasi ({pinLabel})
              </span>
            </div>
            <button
              type="button"
              onClick={() => setIsExpanded(false)}
              className="inline-flex items-center gap-1 h-7 px-2.5 rounded-lg border border-[#DCE5EF] bg-[#F8FBFE] hover:bg-[#EEF3F8] text-[11px] font-semibold text-[#17243D] cursor-pointer shrink-0"
            >
              <Minimize2 className="w-3.5 h-3.5" />
              <span>Tutup</span>
            </button>
          </div>
        )}

        {/* Baris Utama: Ketik Nama Lokasi + Tombol Save */}
        <div ref={wrapperRef} className="relative">
          <div className="flex items-center gap-1.5">
            <div className="relative flex-1 min-w-0 flex items-center">
              <Search className="w-3.5 h-3.5 text-[#00A873] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onFocus={() => setDropdownOpen(true)}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setDropdownOpen(true);
                  setPlaceError(null);
                  setPendingDraft(null);
                }}
                onPaste={(e) => {
                  const pasted = e.clipboardData?.getData('text') || '';
                  if (
                    pasted &&
                    onDirectMapsInput &&
                    (extractGoogleMapsUrl(pasted) || parseCoordinateInput(pasted))
                  ) {
                    e.preventDefault();
                    setQuery('');
                    setDropdownOpen(false);
                    setPendingDraft(null);
                    onDirectMapsInput(pasted);
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    void handleSaveClick();
                  } else if (e.key === 'Escape') {
                    setDropdownOpen(false);
                  }
                }}
                placeholder={placeholder}
                className="w-full h-9 pl-8 pr-8 text-[11.5px] rounded-lg border border-[#CBD7E6] bg-white text-[#17243D] placeholder:text-[#8FA4BF] outline-none focus:border-[#00C98A] focus:ring-2 focus:ring-[#00C98A]/15"
              />
              {isLoading || resolvingPlace ? (
                <Loader2 className="w-3.5 h-3.5 text-[#00A873] animate-spin absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              ) : query ? (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setPlaceError(null);
                    setPendingDraft(null);
                    resetSession();
                  }}
                  aria-label="Hapus pencarian"
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 text-[#8FA4BF] hover:text-[#17243D] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              ) : null}
            </div>

            <button
              type="button"
              onClick={() => void handleSaveClick()}
              disabled={resolvingPlace}
              className={`h-9 px-3.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer shrink-0 whitespace-nowrap disabled:opacity-60 ${
                pendingDraft
                  ? 'bg-[#00A873] hover:bg-[#009465] text-white ring-2 ring-[#00C98A]/30'
                  : 'bg-[#00C98A] hover:bg-[#00B37B] text-white'
              }`}
            >
              {justSaved ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Tersimpan</span>
                </>
              ) : (
                <span>Simpan</span>
              )}
            </button>
          </div>

          {pendingDraft && (
            <p className="mt-1 text-[10px] text-[#059669] font-medium">
              Titik dipilih ({pendingDraft.lat.toFixed(5)}, {pendingDraft.lng.toFixed(5)}) — klik{' '}
              <strong>Simpan</strong> untuk menerapkan.
            </p>
          )}

          {/* Dropdown Saran Lokasi Google Places (New) */}
          {dropdownOpen && (suggestions.length > 0 || error) && (
            <div className="absolute left-0 right-0 mt-1 rounded-xl border border-[#DCE5EF] bg-white shadow-lg overflow-hidden z-30">
              {error ? (
                <div className="px-3 py-2 text-[10.5px] text-rose-700 bg-rose-50 flex items-center justify-between gap-2">
                  <span>Gagal memuat saran Google Maps.</span>
                  <button
                    type="button"
                    onClick={retry}
                    className="font-bold underline cursor-pointer shrink-0"
                  >
                    Coba lagi
                  </button>
                </div>
              ) : (
                <ul className="divide-y divide-[#EEF3F8] max-h-52 overflow-y-auto">
                  {suggestions.map((suggestion, idx) => {
                    const pred = suggestion.placePrediction;
                    if (!pred) return null;
                    const main = pred.mainText?.text || pred.text?.text || '';
                    const secondary = pred.secondaryText?.text || '';
                    return (
                      <li key={pred.placeId || `${main}-${idx}`}>
                        <button
                          type="button"
                          onClick={() => {
                            void resolvePrediction(suggestion, false);
                          }}
                          className="w-full text-left px-3 py-2 hover:bg-[#ECFDF6] flex items-start gap-2 transition-colors cursor-pointer"
                        >
                          <MapPin className="w-3.5 h-3.5 text-[#00A873] shrink-0 mt-0.5" />
                          <div className="min-w-0 flex-1">
                            <div className="text-[11px] font-bold text-[#17243D] truncate">
                              {main}
                            </div>
                            {secondary && (
                              <div className="text-[10px] text-[#64748B] truncate leading-snug">
                                {secondary}
                              </div>
                            )}
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}

          {placeError && (
            <p className="mt-1 text-[10px] text-rose-600 font-medium">{placeError}</p>
          )}
        </div>

        {/* Baris Toggle > Lihat Peta (ringkas secara default) */}
        {!isExpanded && (
          <div className="flex items-center justify-between gap-2 pt-0.5">
            <button
              type="button"
              onClick={() => setShowMap((v) => !v)}
              className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-[#17243D] hover:text-[#00A873] transition-colors cursor-pointer"
            >
              {showMap ? (
                <ChevronDown className="w-3.5 h-3.5 text-[#00A873]" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5 text-[#00A873]" />
              )}
              <span>{showMap ? 'Sembunyikan Peta' : 'Lihat Peta'}</span>
            </button>
            <a
              href={mapsHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#2563EB] hover:underline"
            >
              <span>Buka Maps</span>
              <ExternalLink className="w-2.5 h-2.5" />
            </a>
          </div>
        )}

        {/* Peta Google Maps Interaktif (tampil hanya jika user klik > Lihat Peta) */}
        {(showMap || isExpanded) && (
          <>
            <div
              className={`w-full rounded-xl overflow-hidden border border-[#DCE5EF] bg-[#EEF3F8] relative ${
                isExpanded ? 'flex-1 min-h-[300px]' : 'h-[220px]'
              }`}
            >
              <GoogleMap
                mapId="DEMO_MAP_ID"
                internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                defaultCenter={{ lat: activeLat, lng: activeLng }}
                defaultZoom={effectiveHasCoords ? 16 : 12}
                gestureHandling="greedy"
                streetViewControl={false}
                mapTypeControl={false}
                fullscreenControl={false}
                onClick={handleMapClick}
                style={{ width: '100%', height: '100%' }}
              >
                <AdvancedMarker
                  position={{ lat: activeLat, lng: activeLng }}
                  draggable={true}
                  onDragEnd={handleMarkerDragEnd}
                  title={pinLabel}
                >
                  <Pin background="#DC2626" borderColor="#991B1B" glyphColor="#FFFFFF" />
                </AdvancedMarker>
              </GoogleMap>
              <button
                type="button"
                onClick={() => setIsExpanded((v) => !v)}
                title={isExpanded ? 'Perkecil peta' : 'Perbesar peta'}
                aria-label={isExpanded ? 'Perkecil peta' : 'Perbesar peta'}
                className="absolute top-2.5 right-2.5 z-10 w-8 h-8 rounded-lg bg-white/95 hover:bg-white border border-[#DCE5EF] shadow-sm flex items-center justify-center text-[#17243D] transition-colors cursor-pointer"
              >
                {isExpanded ? (
                  <Minimize2 className="w-4 h-4" />
                ) : (
                  <Maximize2 className="w-4 h-4" />
                )}
              </button>
            </div>
            <p data-hub-guide="true" className="text-[10px] text-[#64748B] leading-snug">
              Klik peta atau geser <strong>Pin Merah ({pinLabel})</strong> untuk menyesuaikan titik,
              lalu tekan <strong>Simpan</strong>.
            </p>
          </>
        )}
      </div>
    </>
  );
};

export interface GoogleStoreLocationMapProps {
  lat?: number;
  lng?: number;
  hasCoords: boolean;
  pinLabel: string;
  placeholder?: string;
  onSelectLocation: (
    lat: number,
    lng: number,
    formattedAddress?: string,
    placeName?: string
  ) => void;
  onDirectMapsInput?: (rawInput: string) => void;
}

export const GoogleStoreLocationMap: React.FC<GoogleStoreLocationMapProps> = (props) => {
  if (!GOOGLE_MAPS_API_KEY) return null;
  return (
    <APIProvider apiKey={GOOGLE_MAPS_API_KEY} language="id" region="ID">
      <InnerGoogleStorePicker {...props} />
    </APIProvider>
  );
};

/* ============================================================================
 * 2. Customer Shipping Estimator Google Map (Ketik Lokasi + Pusatkan Lokasi + Rute)
 * ========================================================================== */
interface GoogleRoutePolylineProps {
  storeLat: number;
  storeLng: number;
  buyerLat?: number;
  buyerLng?: number;
  routePolyline?: [number, number][];
  routeIsFallback?: boolean;
  accentColor: string;
  recenterSignal: number;
}

const GoogleRoutePolylineOverlay: React.FC<GoogleRoutePolylineProps> = ({
  storeLat,
  storeLng,
  buyerLat,
  buyerLng,
  routePolyline,
  routeIsFallback,
  accentColor,
  recenterSignal,
}) => {
  const map = useMap();
  const polyRef = useRef<google.maps.Polyline | null>(null);

  useEffect(() => {
    if (!map || typeof google === 'undefined' || !google.maps?.Polyline) return;

    if (polyRef.current) {
      polyRef.current.setMap(null);
      polyRef.current = null;
    }

    if (typeof buyerLat !== 'number' || typeof buyerLng !== 'number') return;

    const path: google.maps.LatLngLiteral[] =
      routePolyline && routePolyline.length >= 2
        ? routePolyline.map(([latVal, lngVal]) => ({ lat: latVal, lng: lngVal }))
        : [
            { lat: storeLat, lng: storeLng },
            { lat: buyerLat, lng: buyerLng },
          ];

    const poly = new google.maps.Polyline({
      path,
      geodesic: true,
      strokeColor: accentColor,
      strokeOpacity: routeIsFallback ? 0.65 : 0.9,
      strokeWeight: 4,
      ...(routeIsFallback
        ? {
            icons: [
              {
                icon: {
                  path: 'M 0,-1 0,1',
                  strokeOpacity: 0.9,
                  scale: 3,
                },
                offset: '0',
                repeat: '12px',
              },
            ],
            strokeOpacity: 0,
          }
        : {}),
    });

    poly.setMap(map);
    polyRef.current = poly;

    const bounds = new google.maps.LatLngBounds();
    path.forEach((pt) => bounds.extend(pt));
    bounds.extend({ lat: storeLat, lng: storeLng });
    bounds.extend({ lat: buyerLat, lng: buyerLng });
    map.fitBounds(bounds, { top: 44, right: 44, bottom: 44, left: 44 });

    return () => {
      poly.setMap(null);
      if (polyRef.current === poly) {
        polyRef.current = null;
      }
    };
  }, [map, storeLat, storeLng, buyerLat, buyerLng, routePolyline, routeIsFallback, accentColor, recenterSignal]);

  return null;
};

interface InnerGoogleBuyerShippingMapProps {
  storeLat: number;
  storeLng: number;
  storePinLabel: string;
  buyerLat?: number;
  buyerLng?: number;
  routePolyline?: [number, number][];
  routeIsFallback?: boolean;
  accentColor?: string;
  compact?: boolean;
  gpsLoading?: boolean;
  gpsAccuracyMeters?: number | null;
  onSelectBuyerLocation: (
    lat: number,
    lng: number,
    formattedAddress?: string,
    placeName?: string
  ) => void;
  onCenterMyLocation: () => void;
  onDirectMapsInput?: (rawInput: string) => void;
}

const InnerGoogleBuyerShippingMap: React.FC<InnerGoogleBuyerShippingMapProps> = ({
  storeLat,
  storeLng,
  storePinLabel,
  buyerLat,
  buyerLng,
  routePolyline,
  routeIsFallback,
  accentColor = '#00A873',
  compact = false,
  gpsLoading = false,
  gpsAccuracyMeters,
  onSelectBuyerLocation,
  onCenterMyLocation,
  onDirectMapsInput,
}) => {
  const placesLib = useMapsLibrary('places');
  const map = useMap();

  const [query, setQuery] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [resolvingPlace, setResolvingPlace] = useState(false);
  const [placeError, setPlaceError] = useState<string | null>(null);
  const [recenterSignal, setRecenterSignal] = useState(0);
  const wrapperRef = useRef<HTMLDivElement | null>(null);

  const hasBuyer = typeof buyerLat === 'number' && typeof buyerLng === 'number';

  const { suggestions, isLoading, error, retry, resetSession } = usePlacesAutocomplete(
    query,
    storeLat,
    storeLng
  );

  // Automatically reveal map once buyer picks or centers a location
  useEffect(() => {
    if (hasBuyer) {
      setShowMap(true);
    }
  }, [hasBuyer]);

  useEffect(() => {
    const onDocMouseDown = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocMouseDown);
    return () => document.removeEventListener('mousedown', onDocMouseDown);
  }, []);

  useEffect(() => {
    if (!isExpanded) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsExpanded(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isExpanded]);

  const handleSelectPrediction = useCallback(
    async (suggestion: google.maps.places.AutocompleteSuggestion) => {
      if (!placesLib || !suggestion.placePrediction) return;
      const prediction = suggestion.placePrediction;
      const place = prediction.toPlace();
      setResolvingPlace(true);
      setPlaceError(null);
      setDropdownOpen(false);
      try {
        await place.fetchFields({
          fields: ['displayName', 'formattedAddress', 'location'],
        });
        const loc = place.location;
        if (!loc) {
          setPlaceError('Lokasi tidak memiliki titik koordinat. Coba pilih saran lain.');
          setResolvingPlace(false);
          return;
        }
        const nextLat = loc.lat();
        const nextLng = loc.lng();
        const displayName =
          typeof place.displayName === 'string' && place.displayName.trim()
            ? place.displayName.trim()
            : prediction.mainText?.text || undefined;
        const formattedAddress =
          typeof place.formattedAddress === 'string' && place.formattedAddress.trim()
            ? place.formattedAddress.trim()
            : prediction.text?.text || undefined;

        setQuery(displayName || formattedAddress || '');
        setShowMap(true);
        resetSession();
        onSelectBuyerLocation(nextLat, nextLng, formattedAddress, displayName);
      } catch (err: unknown) {
        if (isQuotaError(err) && typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        setPlaceError('Gagal mengambil titik lokasi dari Google Maps.');
        console.error('Buyer place fetch failed:', err);
      } finally {
        setResolvingPlace(false);
      }
    },
    [placesLib, onSelectBuyerLocation, resetSession]
  );

  const handleMapClick = useCallback(
    (e: { detail?: { latLng?: google.maps.LatLngLiteral | null } }) => {
      const pt = e.detail?.latLng;
      if (!pt || !Number.isFinite(pt.lat) || !Number.isFinite(pt.lng)) return;
      onSelectBuyerLocation(pt.lat, pt.lng);
    },
    [onSelectBuyerLocation]
  );

  const handleBuyerDragEnd = useCallback(
    (e: google.maps.MapMouseEvent) => {
      const pt = e.latLng;
      if (!pt) return;
      const nextLat = pt.lat();
      const nextLng = pt.lng();
      if (!Number.isFinite(nextLat) || !Number.isFinite(nextLng)) return;
      onSelectBuyerLocation(nextLat, nextLng);
    },
    [onSelectBuyerLocation]
  );

  const handleRecenterMap = useCallback(() => {
    setRecenterSignal((n) => n + 1);
    if (map && !hasBuyer) {
      map.panTo({ lat: storeLat, lng: storeLng });
      map.setZoom(14);
    }
  }, [map, hasBuyer, storeLat, storeLng]);

  return (
    <>
      {isExpanded && (
        <div
          className="fixed inset-0 bg-slate-900/55 backdrop-blur-[2px] z-[9998]"
          onClick={() => setIsExpanded(false)}
          aria-hidden="true"
        />
      )}
      <div
        className={
          isExpanded
            ? 'fixed inset-3 sm:inset-6 z-[9999] bg-white rounded-2xl shadow-2xl border border-[#DCE5EF] p-3.5 sm:p-4 flex flex-col gap-2.5'
            : 'space-y-2'
        }
      >
        {isExpanded && (
          <div className="flex items-center justify-between gap-2 pb-1 border-b border-[#EEF3F8]">
            <div className="flex items-center gap-1.5 min-w-0">
              <MapPin className="w-4 h-4 shrink-0" style={{ color: accentColor }} />
              <span className="text-[12.5px] font-bold text-[#17243D] truncate">
                Peta Jarak &amp; Akurasi Lokasi Pelanggan
              </span>
            </div>
            <button
              type="button"
              onClick={() => setIsExpanded(false)}
              className="inline-flex items-center gap-1 h-7 px-2.5 rounded-lg border border-[#DCE5EF] bg-[#F8FBFE] hover:bg-[#EEF3F8] text-[11px] font-semibold text-[#17243D] cursor-pointer shrink-0"
            >
              <Minimize2 className="w-3.5 h-3.5" />
              <span>Tutup</span>
            </button>
          </div>
        )}

        {/* Ketik Lokasi Pelanggan + Tombol Pusatkan Lokasi Saya */}
        <div ref={wrapperRef} className="relative space-y-1.5">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-1.5">
            <div className="relative flex-1 min-w-0 flex items-center">
              <Search
                className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                style={{ color: accentColor }}
              />
              <input
                type="text"
                value={query}
                onFocus={() => setDropdownOpen(true)}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setDropdownOpen(true);
                  setPlaceError(null);
                }}
                onPaste={(e) => {
                  const pasted = e.clipboardData?.getData('text') || '';
                  if (
                    pasted &&
                    onDirectMapsInput &&
                    (extractGoogleMapsUrl(pasted) || parseCoordinateInput(pasted))
                  ) {
                    e.preventDefault();
                    setQuery('');
                    setDropdownOpen(false);
                    onDirectMapsInput(pasted);
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    const trimmed = query.trim();
                    if (
                      trimmed &&
                      onDirectMapsInput &&
                      (extractGoogleMapsUrl(trimmed) || parseCoordinateInput(trimmed))
                    ) {
                      setQuery('');
                      setDropdownOpen(false);
                      onDirectMapsInput(trimmed);
                      return;
                    }
                    if (suggestions.length > 0 && suggestions[0]?.placePrediction) {
                      void handleSelectPrediction(suggestions[0]);
                    }
                  } else if (e.key === 'Escape') {
                    setDropdownOpen(false);
                  }
                }}
                placeholder="Ketik alamat tujuan, perumahan, gedung, atau jalan..."
                className="w-full h-9 pl-8 pr-8 text-[11px] rounded-lg border border-[#CBD7E6] bg-white text-[#17243D] placeholder:text-[#8FA4BF] outline-none focus:border-[#00C98A] focus:ring-2 focus:ring-[#00C98A]/15"
              />
              {isLoading || resolvingPlace ? (
                <Loader2
                  className="w-3.5 h-3.5 animate-spin absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  style={{ color: accentColor }}
                />
              ) : query ? (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setPlaceError(null);
                    resetSession();
                  }}
                  aria-label="Hapus pencarian"
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 text-[#8FA4BF] hover:text-[#17243D] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              ) : null}
            </div>

            <button
              type="button"
              onClick={() => {
                setShowMap(true);
                onCenterMyLocation();
              }}
              disabled={gpsLoading}
              className="h-9 px-3 rounded-lg border border-[#00C98A]/50 bg-[#ECFDF6] hover:bg-[#DCFCE7] text-[#059669] text-[11px] font-bold inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-60 cursor-pointer shrink-0 whitespace-nowrap"
            >
              {gpsLoading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
              ) : (
                <Crosshair className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>{gpsLoading ? 'Mendeteksi...' : 'Lokasi Saya'}</span>
            </button>
          </div>

          {/* Dropdown Saran Google Places */}
          {dropdownOpen && (suggestions.length > 0 || error) && (
            <div className="absolute left-0 right-0 mt-1 rounded-xl border border-[#DCE5EF] bg-white shadow-lg overflow-hidden z-30">
              {error ? (
                <div className="px-3 py-2 text-[10.5px] text-rose-700 bg-rose-50 flex items-center justify-between gap-2">
                  <span>Gagal memuat saran Google Maps.</span>
                  <button
                    type="button"
                    onClick={retry}
                    className="font-bold underline cursor-pointer shrink-0"
                  >
                    Coba lagi
                  </button>
                </div>
              ) : (
                <ul className="divide-y divide-[#EEF3F8] max-h-48 overflow-y-auto">
                  {suggestions.map((suggestion, idx) => {
                    const pred = suggestion.placePrediction;
                    if (!pred) return null;
                    const main = pred.mainText?.text || pred.text?.text || '';
                    const secondary = pred.secondaryText?.text || '';
                    return (
                      <li key={pred.placeId || `${main}-${idx}`}>
                        <button
                          type="button"
                          onClick={() => {
                            void handleSelectPrediction(suggestion);
                          }}
                          className="w-full text-left px-3 py-2 hover:bg-[#ECFDF6] flex items-start gap-2 transition-colors cursor-pointer"
                        >
                          <MapPin
                            className="w-3.5 h-3.5 shrink-0 mt-0.5"
                            style={{ color: accentColor }}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="text-[11px] font-bold text-[#17243D] truncate">
                              {main}
                            </div>
                            {secondary && (
                              <div className="text-[10px] text-[#64748B] truncate leading-snug">
                                {secondary}
                              </div>
                            )}
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}

          {placeError && (
            <p className="text-[10px] text-rose-600 font-medium">{placeError}</p>
          )}
        </div>

        {/* Toggle > Lihat Peta & Indikator Akurasi GPS */}
        {!isExpanded && (
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setShowMap((v) => !v)}
              className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-[#17243D] hover:text-[#00A873] transition-colors cursor-pointer"
            >
              {showMap ? (
                <ChevronDown className="w-3.5 h-3.5 text-[#00A873]" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5 text-[#00A873]" />
              )}
              <span>{showMap ? 'Sembunyikan Peta Jarak' : 'Lihat Peta & Geser Pin'}</span>
            </button>
            {typeof gpsAccuracyMeters === 'number' && Number.isFinite(gpsAccuracyMeters) && (
              <span className="text-[10px] font-semibold text-[#059669] bg-[#ECFDF6] border border-[#00C98A]/35 px-2 py-0.5 rounded-md tabular-nums">
                Akurasi GPS ±{Math.round(gpsAccuracyMeters)} m
              </span>
            )}
          </div>
        )}

        {/* Peta Google Maps Rute Outlet -> Pelanggan */}
        {(showMap || isExpanded) && (
          <>
            <div
              className={`w-full rounded-xl overflow-hidden border border-[#DCE5EF] bg-[#EEF3F8] relative ${
                isExpanded
                  ? 'flex-1 min-h-[300px]'
                  : compact
                    ? 'h-[190px]'
                    : 'h-[225px]'
              }`}
            >
              <GoogleMap
                mapId="DEMO_MAP_ID"
                internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                defaultCenter={{
                  lat: hasBuyer ? buyerLat! : storeLat,
                  lng: hasBuyer ? buyerLng! : storeLng,
                }}
                defaultZoom={hasBuyer ? 14 : 13}
                gestureHandling="greedy"
                streetViewControl={false}
                mapTypeControl={false}
                fullscreenControl={false}
                onClick={handleMapClick}
                style={{ width: '100%', height: '100%' }}
              >
                {/* Pin Merah: Lokasi Dapur / Outlet */}
                <AdvancedMarker
                  position={{ lat: storeLat, lng: storeLng }}
                  title={storePinLabel}
                >
                  <Pin background="#DC2626" borderColor="#991B1B" glyphColor="#FFFFFF" />
                </AdvancedMarker>

                {/* Pin Biru: Lokasi Pelanggan (dapat digeser) */}
                {hasBuyer && (
                  <AdvancedMarker
                    position={{ lat: buyerLat!, lng: buyerLng! }}
                    draggable={true}
                    onDragEnd={handleBuyerDragEnd}
                    title="Lokasi Pelanggan (geser untuk akurasi)"
                  >
                    <Pin background="#2563EB" borderColor="#1D4ED8" glyphColor="#FFFFFF" />
                  </AdvancedMarker>
                )}

                <GoogleRoutePolylineOverlay
                  storeLat={storeLat}
                  storeLng={storeLng}
                  buyerLat={buyerLat}
                  buyerLng={buyerLng}
                  routePolyline={routePolyline}
                  routeIsFallback={routeIsFallback}
                  accentColor={accentColor}
                  recenterSignal={recenterSignal}
                />
              </GoogleMap>

              {/* Floating Controls: Pusatkan Rute & Perbesar Peta */}
              <div className="absolute top-2.5 right-2.5 z-10 flex flex-col gap-1.5">
                <button
                  type="button"
                  onClick={() => setIsExpanded((v) => !v)}
                  title={isExpanded ? 'Perkecil peta' : 'Perbesar peta'}
                  aria-label={isExpanded ? 'Perkecil peta' : 'Perbesar peta'}
                  className="w-8 h-8 rounded-lg bg-white/95 hover:bg-white border border-[#DCE5EF] shadow-sm flex items-center justify-center text-[#17243D] transition-colors cursor-pointer"
                >
                  {isExpanded ? (
                    <Minimize2 className="w-4 h-4" />
                  ) : (
                    <Maximize2 className="w-4 h-4" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleRecenterMap}
                  title="Pusatkan tampilan rute & pin"
                  aria-label="Pusatkan tampilan rute & pin"
                  className="w-8 h-8 rounded-lg bg-white/95 hover:bg-white border border-[#DCE5EF] shadow-sm flex items-center justify-center text-[#059669] transition-colors cursor-pointer"
                >
                  <Crosshair className="w-4 h-4" />
                </button>
              </div>
            </div>
            <p data-hub-guide="true" className="text-[10px] text-[#64748B] leading-snug">
              <strong className="text-[#DC2626]">Pin Merah</strong> = {storePinLabel} ·{' '}
              <strong className="text-[#2563EB]">Pin Biru</strong> = Lokasi Anda (klik peta atau
              geser pin biru untuk jarak paling akurat).
            </p>
          </>
        )}
      </div>
    </>
  );
};

export interface GoogleBuyerShippingMapProps {
  storeLat: number;
  storeLng: number;
  storePinLabel: string;
  buyerLat?: number;
  buyerLng?: number;
  routePolyline?: [number, number][];
  routeIsFallback?: boolean;
  accentColor?: string;
  compact?: boolean;
  gpsLoading?: boolean;
  gpsAccuracyMeters?: number | null;
  onSelectBuyerLocation: (
    lat: number,
    lng: number,
    formattedAddress?: string,
    placeName?: string
  ) => void;
  onCenterMyLocation: () => void;
  onDirectMapsInput?: (rawInput: string) => void;
}

export const GoogleBuyerShippingMap: React.FC<GoogleBuyerShippingMapProps> = (props) => {
  if (!GOOGLE_MAPS_API_KEY) return null;
  return (
    <APIProvider apiKey={GOOGLE_MAPS_API_KEY} language="id" region="ID">
      <InnerGoogleBuyerShippingMap {...props} />
    </APIProvider>
  );
};
