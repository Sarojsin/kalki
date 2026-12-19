"use client";

import { useEffect, useState } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  useMap,
  useMapEvents,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { LocateFixed } from "lucide-react";
import { useTranslations } from "next-intl";

// Leaflet's default marker images are resolved relative to the CSS file and
// break under bundlers, so we point at the CDN copies explicitly.
const defaultIcon = L.icon({
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  iconRetinaUrl:
    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});
L.Marker.prototype.options.icon = defaultIcon;

function MapClickHandler({
  onClick,
}: {
  onClick: (lat: number, lng: number) => void;
}) {
  useMapEvents({
    click: (event) => {
      onClick(event.latlng.lat, event.latlng.lng);
    },
  });
  return null;
}

/**
 * Leaflet only reads `center` when the map is created, so a pin dropped by the
 * browser's geolocation would sit off-screen while the view stayed over the
 * shop. This pans to it. Only geolocation moves the view - a map click must
 * leave the viewport exactly where the customer put it.
 */
function Recenter({
  target,
}: {
  target: { lat: number; lng: number; seq: number } | null;
}) {
  const map = useMap();

  useEffect(() => {
    if (!target) return;
    map.flyTo([target.lat, target.lng], Math.max(map.getZoom(), 16), {
      duration: 0.8,
    });
  }, [target, map]);

  return null;
}

/**
 * react-leaflet only applies `dragging`/`scrollWheelZoom`/… when the map is
 * created; changing the prop later is ignored. This child re-applies them on
 * the live map instance whenever the customer opts in or out.
 */
function GestureGate({ enabled }: { enabled: boolean }) {
  const map = useMap();

  useEffect(() => {
    const handlers = [
      map.dragging,
      map.scrollWheelZoom,
      map.doubleClickZoom,
      map.touchZoom,
      map.boxZoom,
      map.keyboard,
    ];
    for (const handler of handlers) {
      if (!handler) continue;
      if (enabled) handler.enable();
      else handler.disable();
    }
  }, [enabled, map]);

  return null;
}

interface LocationPickerProps {
  onLocationChange: (location: { lat: number; lng: number } | null) => void;
  initialLat: number;
  initialLng: number;
  /** A pin the customer already saved (home-page checker, earlier checkout). */
  initialPosition?: { lat: number; lng: number } | null;
  /** Height class for the map. Defaults to the checkout sizing. */
  mapClassName?: string;
}

export default function LocationPicker({
  onLocationChange,
  initialLat,
  initialLng,
  initialPosition = null,
  mapClassName = "h-64 w-full sm:h-[300px]",
}: LocationPickerProps) {
  const t = useTranslations("checkout");
  // The saved pin is shown straight away, and the map opens looking at it
  // rather than at the shop, so a returning customer recognises their spot.
  const [position, setPosition] = useState<[number, number] | null>(
    initialPosition ? [initialPosition.lat, initialPosition.lng] : null
  );
  const [locating, setLocating] = useState(false);
  const [target, setTarget] = useState<{
    lat: number;
    lng: number;
    seq: number;
  } | null>(
    initialPosition
      ? { lat: initialPosition.lat, lng: initialPosition.lng, seq: 0 }
      : null
  );
  const [locateFailed, setLocateFailed] = useState(false);
  // The map only takes over drag/zoom = gestures once the customer opts in,
  // so page scrolling over it still scrolls the form.
  const [interactive, setInteractive] = useState(false);

  // Tell the parent about the current pin. The parent owns delivery pricing.
  useEffect(() => {
    if (position) {
      onLocationChange({ lat: position[0], lng: position[1] });
    } else {
      onLocationChange(null);
    }
  }, [position, onLocationChange]);

  function useMyLocation() {
    if (!navigator.geolocation) {
      setLocateFailed(true);
      return;
    }
    setLocating(true);
    setLocateFailed(false);
    navigator.geolocation.getCurrentPosition(
      (result) => {
        const lat = result.coords.latitude;
        const lng = result.coords.longitude;
        setPosition([lat, lng]);
        setTarget({ lat, lng, seq: Date.now() });
        setLocating(false);
      },
      () => {
        setLocating(false);
        setLocateFailed(true);
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 60_000 }
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-gray-500">{t("enterLocation")}</p>
        <button
          type="button"
          onClick={useMyLocation}
          disabled={locating}
          className="flex min-h-11 items-center gap-1.5 rounded-lg bg-gray-100 px-3 text-xs font-medium text-gray-700 hover:bg-gray-200 disabled:opacity-60 sm:min-h-9"
        >
          <LocateFixed className="h-3.5 w-3.5" />
          {locating ? t("locating") : t("useMyLocation")}
        </button>
      </div>

      {/* Scroll/drag are off until the customer taps the map. Without this a
          finger that starts scrolling over the map pans it instead, so on a
          phone the checkout page feels stuck. Tapping "Use map" hands control
          to the map; the button below releases it again. */}
      <div
        className={`relative overflow-hidden rounded-lg border border-gray-200 transition-colors ${
          interactive ? "ring-2 ring-emerald-500 ring-offset-1" : ""
        }`}
      >
        <MapContainer
          center={[initialLat, initialLng]}
          zoom={13}
          // Height comes from the class, not inline style, so the responsive
          // h-64 / sm:h-[300px] sizing actually applies.
          className={mapClassName}
          dragging={false}
          scrollWheelZoom={false}
          doubleClickZoom={false}
          touchZoom={false}
          boxZoom={false}
          keyboard={false}
        >
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          />
          <GestureGate enabled={interactive} />
          <MapClickHandler onClick={(lat, lng) => setPosition([lat, lng])} />
          <Recenter target={target} />
          {position && <Marker position={position} />}
        </MapContainer>

        {!interactive && (
          <button
            type="button"
            onClick={() => setInteractive(true)}
            // `z-[900]` is required: Leaflet's tile/overlay panes and controls
            // run up to z-index 800 inside the map container, so a default
            // positioned sibling would sit *under* the tiles and never be hit.
            className="absolute inset-0 z-[900] flex items-start justify-center bg-transparent pt-3"
            aria-label={t("useMap")}
          >
            <span className="rounded-full bg-white/95 px-3 py-1.5 text-xs font-semibold text-emerald-800 shadow-sm ring-1 ring-emerald-200">
              {t("useMap")}
            </span>
          </button>
        )}
      </div>

      {interactive && (
        <button
          type="button"
          onClick={() => setInteractive(false)}
          className="min-h-11 text-xs font-medium text-emerald-700 hover:text-emerald-800"
        >
          {t("lockMap")}
        </button>
      )}

      {locateFailed && (
        <p className="text-xs text-red-600" role="alert">
          {t("locationError")}
        </p>
      )}

      {position && (
        <p className="text-xs text-gray-500">
          {t("pinSet", {
            lat: position[0].toFixed(5),
            lng: position[1].toFixed(5),
          })}
        </p>
      )}
    </div>
  );
}
