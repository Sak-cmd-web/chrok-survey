'use client';

import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import {
  CAMBODIA_BOUNDS,
  CAMBODIA_PROVINCE_CENTERS,
} from '@plov-chrok/shared';
import { CheckCircle2, MapPin, Navigation, Search, X } from 'lucide-react';
import { TRANSLATIONS, type Translations } from '@/lib/i18n';

export interface SelectedMapLocation {
  latitude: number;
  longitude: number;
  confirmed: boolean;
}

interface NominatimResult {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
}

interface RoadLocationPickerProps {
  value: SelectedMapLocation | null;
  onChange: (location: SelectedMapLocation | null) => void;
  focusProvince?: string;
  pinColor?: 'red' | 'green';
  instructionText: string;
  confirmLabel?: string;
  labels?: Translations['map'];
}

function createPinIcon(color: 'red' | 'green'): L.DivIcon {
  const fill = color === 'green' ? '#059669' : '#e11d48';
  const ring = color === 'green' ? '#a7f3d0' : '#fecdd3';

  return L.divIcon({
    className: 'plov-chrok-pin',
    html: `
      <div style="position:relative;width:34px;height:42px;display:flex;align-items:center;justify-content:center;filter:drop-shadow(0 4px 6px rgba(15,23,42,0.28));">
        <svg width="34" height="42" viewBox="0 0 32 40" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M16 1C8.268 1 2 7.268 2 15C2 25.5 16 39 16 39C16 39 30 25.5 30 15C30 7.268 23.732 1 16 1Z" fill="${fill}" stroke="#ffffff" stroke-width="2.5"/>
          <circle cx="16" cy="15" r="5.5" fill="${ring}"/>
        </svg>
      </div>
    `,
    iconSize: [34, 42],
    iconAnchor: [17, 42],
  });
}

function isInsideCambodia(lat: number, lng: number): boolean {
  return (
    lat >= CAMBODIA_BOUNDS.minLat &&
    lat <= CAMBODIA_BOUNDS.maxLat &&
    lng >= CAMBODIA_BOUNDS.minLng &&
    lng <= CAMBODIA_BOUNDS.maxLng
  );
}

export default function RoadLocationPicker({
  value,
  onChange,
  focusProvince,
  pinColor = 'red',
  instructionText,
  confirmLabel = 'Confirm this road location',
  labels = TRANSLATIONS.en.map,
}: RoadLocationPickerProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const labelsRef = useRef(labels);
  labelsRef.current = labels;

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<NominatimResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [boundsWarning, setBoundsWarning] = useState<string | null>(null);

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) {
      return;
    }

    const provinceCenter =
      focusProvince && focusProvince in CAMBODIA_PROVINCE_CENTERS
        ? CAMBODIA_PROVINCE_CENTERS[focusProvince]
        : undefined;
    const initialLat =
      value?.latitude ?? provinceCenter?.lat ?? CAMBODIA_BOUNDS.centerLat;
    const initialLng =
      value?.longitude ?? provinceCenter?.lng ?? CAMBODIA_BOUNDS.centerLng;
    const initialZoom = value
      ? 16
      : provinceCenter
        ? provinceCenter.zoom
        : CAMBODIA_BOUNDS.defaultZoom;

    const map = L.map(mapContainerRef.current, {
      center: [initialLat, initialLng],
      zoom: initialZoom,
      minZoom: 6,
      maxZoom: 19,
      maxBounds: [
        [CAMBODIA_BOUNDS.minLat - 0.5, CAMBODIA_BOUNDS.minLng - 0.5],
        [CAMBODIA_BOUNDS.maxLat + 0.5, CAMBODIA_BOUNDS.maxLng + 0.5],
      ],
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const placeOrMoveMarker = (lat: number, lng: number) => {
      if (!isInsideCambodia(lat, lng)) {
        setBoundsWarning(labelsRef.current.boundsClickWarning);
        return;
      }
      setBoundsWarning(null);

      const roundedLat = Number(lat.toFixed(6));
      const roundedLng = Number(lng.toFixed(6));

      if (!markerRef.current) {
        const marker = L.marker([roundedLat, roundedLng], {
          draggable: true,
          icon: createPinIcon(pinColor),
        }).addTo(map);

        marker.on('dragend', () => {
          const pos = marker.getLatLng();
          if (!isInsideCambodia(pos.lat, pos.lng)) {
            setBoundsWarning(labelsRef.current.boundsDragWarning);
            return;
          }
          setBoundsWarning(null);
          onChangeRef.current({
            latitude: Number(pos.lat.toFixed(6)),
            longitude: Number(pos.lng.toFixed(6)),
            confirmed: false,
          });
        });

        markerRef.current = marker;
      } else {
        markerRef.current.setLatLng([roundedLat, roundedLng]);
      }

      onChangeRef.current({
        latitude: roundedLat,
        longitude: roundedLng,
        confirmed: false,
      });
    };

    if (value) {
      const marker = L.marker([value.latitude, value.longitude], {
        draggable: true,
        icon: createPinIcon(pinColor),
      }).addTo(map);

      marker.on('dragend', () => {
        const pos = marker.getLatLng();
        if (!isInsideCambodia(pos.lat, pos.lng)) {
          setBoundsWarning(labelsRef.current.boundsDragWarning);
          return;
        }
        setBoundsWarning(null);
        onChangeRef.current({
          latitude: Number(pos.lat.toFixed(6)),
          longitude: Number(pos.lng.toFixed(6)),
          confirmed: false,
        });
      });

      markerRef.current = marker;
    }

    map.on('click', (event: L.LeafletMouseEvent) => {
      placeOrMoveMarker(event.latlng.lat, event.latlng.lng);
    });

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!mapRef.current || value) return;
    if (focusProvince && CAMBODIA_PROVINCE_CENTERS[focusProvince]) {
      const target = CAMBODIA_PROVINCE_CENTERS[focusProvince];
      mapRef.current.setView([target.lat, target.lng], target.zoom);
    }
  }, [focusProvince, value]);

  const handleAreaSearch = async () => {
    const trimmed = searchQuery.trim();
    if (!trimmed) return;

    setIsSearching(true);
    setSearchError(null);

    try {
      const params = new URLSearchParams({
        format: 'json',
        countrycodes: 'kh',
        limit: '5',
        q: trimmed,
      });

      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?${params.toString()}`,
        {
          headers: { Accept: 'application/json' },
        },
      );

      if (!response.ok) {
        throw new Error('Search service unavailable');
      }

      const data = (await response.json()) as NominatimResult[];
      setSearchResults(data);
      if (data.length === 0) {
        setSearchError(labels.noSearchResults);
      }
    } catch {
      setSearchError(labels.searchUnavailable);
    } finally {
      setIsSearching(false);
    }
  };

  const handleSelectSearchResult = (result: NominatimResult) => {
    const lat = Number(result.lat);
    const lon = Number(result.lon);
    if (!Number.isNaN(lat) && !Number.isNaN(lon) && mapRef.current) {
      mapRef.current.setView([lat, lon], 16);
      setSearchResults([]);
      setSearchError(null);
    }
  };

  const handleClearMarker = () => {
    if (markerRef.current && mapRef.current) {
      mapRef.current.removeLayer(markerRef.current);
      markerRef.current = null;
    }
    setBoundsWarning(null);
    onChange(null);
  };

  const handleConfirmLocation = () => {
    if (!value) return;
    onChange({
      ...value,
      confirmed: true,
    });
  };

  const bannerStyles =
    pinColor === 'green'
      ? 'bg-emerald-50/90 border-emerald-200 text-emerald-950'
      : 'bg-sky-50/90 border-sky-200 text-sky-950';

  const iconAccent = pinColor === 'green' ? 'text-emerald-700' : 'text-sky-700';

  return (
    <div className="space-y-3">
      <div
        className={`rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm flex items-start gap-2.5 ${bannerStyles}`}
      >
        <MapPin className={`w-4 h-4 mt-0.5 shrink-0 ${iconAccent}`} />
        <p>{instructionText}</p>
      </div>

      {/* Area Search */}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                void handleAreaSearch();
              }
            }}
            placeholder={labels.searchPlaceholder}
            className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-200"
          />
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
        </div>
        <button
          type="button"
          onClick={() => void handleAreaSearch()}
          disabled={isSearching || searchQuery.trim().length === 0}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 active:scale-[0.99] transition-all disabled:opacity-50"
        >
          <Navigation className="w-4 h-4 text-brand-700" />
          {isSearching ? labels.searching : labels.findArea}
        </button>
      </div>

      {searchResults.length > 0 && (
        <ul className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100 shadow-md max-h-48 overflow-y-auto">
          {searchResults.map((item) => (
            <li key={item.place_id}>
              <button
                type="button"
                onClick={() => handleSelectSearchResult(item)}
                className="w-full text-left px-3.5 py-2.5 text-xs sm:text-sm text-slate-700 hover:bg-brand-50 transition-colors"
              >
                {item.display_name}
              </button>
            </li>
          ))}
        </ul>
      )}

      {searchError && (
        <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
          {searchError}
        </p>
      )}

      {boundsWarning && (
        <p className="text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
          {boundsWarning}
        </p>
      )}

      {/* Interactive Map Canvas */}
      <div className="relative rounded-2xl overflow-hidden border-2 border-slate-200 shadow-inner bg-slate-100">
        <div ref={mapContainerRef} className="w-full h-72 sm:h-80" />
        <div className="pointer-events-none absolute bottom-2.5 left-2.5 z-[400] rounded-lg bg-slate-900/75 backdrop-blur-sm px-2.5 py-1 text-[11px] font-medium text-white shadow">
          {labels.hintOverlay}
        </div>
      </div>

      {/* Selected Coordinates & Confirmation Controls */}
      {value ? (
        <div
          className={`rounded-xl border-2 p-3.5 transition-all ${
            value.confirmed
              ? 'border-emerald-400 bg-emerald-50/80 shadow-sm'
              : 'border-amber-400 bg-amber-50/80 shadow-sm'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="text-xs sm:text-sm">
              <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                {value.confirmed ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    {labels.confirmedLabel}
                  </>
                ) : (
                  <>
                    <span className="inline-block h-2.5 w-2.5 rounded-full bg-amber-500 animate-pulse" />
                    {labels.pendingLabel}
                  </>
                )}
              </div>
              <p className="mt-1 font-mono text-xs text-slate-700">
                {labels.latShort} {value.latitude.toFixed(6)} · {labels.lngShort}{' '}
                {value.longitude.toFixed(6)}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleClearMarker}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <X className="w-3.5 h-3.5" />
                {labels.clearButton}
              </button>
              {!value.confirmed && (
                <button
                  type="button"
                  onClick={handleConfirmLocation}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-brand-700 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-brand-800 shadow-sm"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {confirmLabel}
                </button>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/80 px-3.5 py-2.5 text-xs text-slate-600">
          {labels.emptyHint}
        </div>
      )}
    </div>
  );
}
