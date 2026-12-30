'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Crosshair,
  ExternalLink,
  Link2,
  Loader2,
  MapPin,
  Search,
} from 'lucide-react';
import type { LeafletMouseEvent, Map as LeafletMap, Marker } from 'leaflet';
import 'leaflet/dist/leaflet.css';

interface MapAddressHint {
  addressLine?: string;
  city?: string;
  district?: string;
  province?: string;
}

interface VenueMapPickerProps {
  latitude: number;
  longitude: number;
  onChangeCoordinates: (lat: number, lng: number, hint?: MapAddressHint) => void;
}

interface NominatimResult {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
  address?: {
    road?: string;
    suburb?: string;
    neighbourhood?: string;
    city?: string;
    town?: string;
    village?: string;
    state_district?: string;
    county?: string;
    state?: string;
  };
}

function parseMapCoordinatesFromUrl(raw: string): { lat: number; lng: number } | null {
  const input = raw.trim();
  if (!input) return null;

  // Match patterns like @6.9038,79.8631 or q=6.9038,79.8631 or ll=6.9038,79.8631 or plain "6.9038, 79.8631"
  const patterns = [
    /@(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/,
    /[?&](?:q|query|ll|destination)=(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/,
    /#map=\d+\/(-?\d+(?:\.\d+)?)\/(-?\d+(?:\.\d+)?)/,
    /^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/,
  ];

  for (const regex of patterns) {
    const match = input.match(regex);
    if (match) {
      const lat = parseFloat(match[1]);
      const lng = parseFloat(match[2]);
      if (!isNaN(lat) && !isNaN(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
        return { lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) };
      }
    }
  }
  return null;
}

export const VenueMapPicker: React.FC<VenueMapPickerProps> = ({
  latitude,
  longitude,
  onChangeCoordinates,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const markerRef = useRef<Marker | null>(null);
  const onChangeRef = useRef(onChangeCoordinates);
  useEffect(() => {
    onChangeRef.current = onChangeCoordinates;
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<NominatimResult[]>([]);
  const [mapLinkInput, setMapLinkInput] = useState('');
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const safeLat = Number.isFinite(latitude) ? latitude : 6.9038;
  const safeLng = Number.isFinite(longitude) ? longitude : 79.8631;

  const initialPosition = useRef<[number, number]>([safeLat, safeLng]);

  // Initialize Leaflet map client-side
  useEffect(() => {
    let active = true;
    let resizeTimer: ReturnType<typeof setTimeout> | undefined;

    async function initMap() {
      if (!containerRef.current || mapRef.current) return;
      const L = (await import('leaflet')).default;
      if (!active || !containerRef.current) return;

      const mapInstance = L.map(containerRef.current, {
        center: initialPosition.current,
        zoom: 14,
        zoomControl: true,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap',
        maxZoom: 19,
      }).addTo(mapInstance);

      const pinIcon = L.divIcon({
        className: 'sportlk-venue-pin',
        html: `<div style="width:28px;height:28px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:#059669;border:3px solid #ffffff;box-shadow:0 4px 10px rgba(0,0,0,0.35);display:flex;align-items:center;justify-content:center;"><div style="width:8px;height:8px;border-radius:50%;background:#ffffff;transform:rotate(45deg);"></div></div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 28],
      });

      const marker = L.marker(initialPosition.current, {
        draggable: true,
        icon: pinIcon,
      }).addTo(mapInstance);

      marker.on('dragend', () => {
        const pos = marker.getLatLng();
        onChangeRef.current(Number(pos.lat.toFixed(6)), Number(pos.lng.toFixed(6)));
      });

      mapInstance.on('click', (e: LeafletMouseEvent) => {
        const { lat, lng } = e.latlng;
        marker.setLatLng([lat, lng]);
        onChangeRef.current(Number(lat.toFixed(6)), Number(lng.toFixed(6)));
      });

      mapRef.current = mapInstance;
      markerRef.current = marker;

      // Ensure tiles size correctly inside animated modal
      resizeTimer = setTimeout(() => {
        mapInstance.invalidateSize();
      }, 150);
    }

    initMap();

    return () => {
      active = false;
      clearTimeout(resizeTimer);
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        markerRef.current = null;
      }
    };
  }, []);

  // Keep map & marker synced when user types lat/lng or selects preset
  useEffect(() => {
    if (!mapRef.current || !markerRef.current) return;
    if (!Number.isFinite(safeLat) || !Number.isFinite(safeLng)) return;
    const current = markerRef.current.getLatLng();
    if (
      Math.abs(current.lat - safeLat) > 0.00001 ||
      Math.abs(current.lng - safeLng) > 0.00001
    ) {
      markerRef.current.setLatLng([safeLat, safeLng]);
      mapRef.current.setView([safeLat, safeLng], Math.max(mapRef.current.getZoom(), 14), {
        animate: true,
      });
    }
  }, [safeLat, safeLng]);

  const handleSearchPlace = async () => {
    const q = searchQuery.trim();
    if (!q) return;
    try {
      setSearching(true);
      setStatusNote(null);
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&limit=5&countrycodes=lk&q=${encodeURIComponent(q)}`,
        { headers: { Accept: 'application/json' } },
      );
      let results: NominatimResult[] = res.ok ? await res.json() : [];
      if (!results.length) {
        const globalRes = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&limit=5&q=${encodeURIComponent(q)}`,
          { headers: { Accept: 'application/json' } },
        );
        results = globalRes.ok ? await globalRes.json() : [];
      }
      setSearchResults(results);
      if (!results.length) {
        setStatusNote('No places matched that search. Click directly on the map to drop the pin.');
      }
    } catch {
      setStatusNote('Place search unavailable offline. Click directly on the map or enter coordinates.');
    } finally {
      setSearching(false);
    }
  };

  const handleSelectResult = (item: NominatimResult) => {
    const lat = Number(parseFloat(item.lat).toFixed(6));
    const lng = Number(parseFloat(item.lon).toFixed(6));
    const addr = item.address || {};
    const city = addr.city || addr.town || addr.village || '';
    const district = (addr.state_district || addr.county || '').replace(/\s+District$/i, '');
    const province = addr.state || '';
    const addressLine = [addr.road, addr.suburb || addr.neighbourhood]
      .filter(Boolean)
      .join(', ');

    onChangeCoordinates(lat, lng, {
      addressLine: addressLine || item.display_name.split(',').slice(0, 2).join(', ').trim(),
      city: city || undefined,
      district: district || undefined,
      province: province || undefined,
    });
    setSearchResults([]);
    setStatusNote(`Pinned: ${item.display_name.split(',').slice(0, 2).join(', ')}`);
  };

  const handleParseMapLink = () => {
    const parsed = parseMapCoordinatesFromUrl(mapLinkInput);
    if (!parsed) {
      setStatusNote('Could not detect coordinates. Paste a Google Maps URL with @lat,lng or lat, lng.');
      return;
    }
    onChangeCoordinates(parsed.lat, parsed.lng);
    setMapLinkInput('');
    setStatusNote(`Map coordinates applied (${parsed.lat}, ${parsed.lng})`);
  };

  const handleUseCurrentLocation = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setStatusNote('Browser geolocation is unavailable.');
      return;
    }
    setStatusNote('Locating your position...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        onChangeCoordinates(lat, lng);
        setStatusNote('Centered map on your current location.');
      },
      () => {
        setStatusNote('Location permission denied. Click on the map or search a stadium instead.');
      },
      { enableHighAccuracy: true, timeout: 8000 },
    );
  };

  const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${safeLat},${safeLng}`;

  return (
    <div className="space-y-2.5">
      {/* Place Search & Current Location Row */}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1 flex gap-1.5">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search venue or area on map (e.g. Sugathadasa Stadium)"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void handleSearchPlace();
                }
              }}
              className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>
          <button
            type="button"
            onClick={handleSearchPlace}
            disabled={searching}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold inline-flex items-center gap-1 shrink-0"
          >
            {searching ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Search Map'}
          </button>
        </div>

        <button
          type="button"
          onClick={handleUseCurrentLocation}
          className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-bold inline-flex items-center justify-center gap-1.5 shrink-0"
          title="Pin your current GPS location"
        >
          <Crosshair className="w-3.5 h-3.5 text-emerald-600" />
          <span>My Location</span>
        </button>
      </div>

      {/* Place Search Suggestions */}
      {searchResults.length > 0 && (
        <div className="rounded-lg border border-slate-200 bg-white divide-y divide-slate-100 shadow-sm max-h-36 overflow-y-auto">
          {searchResults.map((item) => (
            <button
              key={item.place_id}
              type="button"
              onClick={() => handleSelectResult(item)}
              className="w-full text-left px-3 py-2 hover:bg-emerald-50 text-xs text-slate-700 flex items-start gap-2"
            >
              <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
              <span className="line-clamp-2">{item.display_name}</span>
            </button>
          ))}
        </div>
      )}

      {/* Interactive Leaflet Map Canvas */}
      <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
        <div ref={containerRef} className="w-full h-56 z-0" />
        <div className="px-3 py-1.5 bg-white/95 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <span className="text-slate-600 font-medium">
            Click anywhere on the map or drag the green pin to set exact map location
          </span>
          <a
            href={googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-bold text-emerald-700 hover:text-emerald-800"
          >
            <span>Open in Google Maps</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>

      {/* Paste Google Maps Link Row */}
      <div className="flex gap-1.5">
        <div className="relative flex-1">
          <Link2 className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Or paste a Google Maps URL / coordinates (e.g. 6.9038, 79.8631)"
            value={mapLinkInput}
            onChange={(e) => setMapLinkInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleParseMapLink();
              }
            }}
            className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          />
        </div>
        <button
          type="button"
          onClick={handleParseMapLink}
          className="px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 text-emerald-800 text-xs font-bold shrink-0"
        >
          Apply Pin
        </button>
      </div>

      {statusNote && (
        <p className="text-[11px] font-medium text-emerald-700">{statusNote}</p>
      )}
    </div>
  );
};
