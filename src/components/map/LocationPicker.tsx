"use client";

import { useEffect, useState } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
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

interface LocationPickerProps {
  onLocationChange: (location: { lat: number; lng: number } | null) => void;
  initialLat: number;
  initialLng: number;
}

export default function LocationPicker({
  onLocationChange,
  initialLat,
  initialLng,
}: LocationPickerProps) {
  const t = useTranslations("checkout");
  const [position, setPosition] = useState<[number, number] | null>(null);
  const [locating, setLocating] = useState(false);

  // Tell the parent about the current pin. The parent owns delivery pricing.
  useEffect(() => {
    if (position) {
      onLocationChange({ lat: position[0], lng: position[1] });
    } else {
      onLocationChange(null);
    }
  }, [position, onLocationChange]);

  function useMyLocation() {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (result) => {
        setPosition([result.coords.latitude, result.coords.longitude]);
        setLocating(false);
      },
      () => setLocating(false),
      { enableHighAccuracy: true, timeout: 8000 }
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
          className="flex items-center gap-1.5 rounded-lg bg-gray-100 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-200 disabled:opacity-60"
        >
          <LocateFixed className="h-3.5 w-3.5" />
          {locating ? t("locating") : t("useMyLocation")}
        </button>
      </div>

      <div className="overflow-hidden rounded-lg border border-gray-200">
        <MapContainer
          center={[initialLat, initialLng]}
          zoom={13}
          style={{ height: 300, width: "100%" }}
          scrollWheelZoom
        >
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          />
          <MapClickHandler onClick={(lat, lng) => setPosition([lat, lng])} />
          {position && <Marker position={position} />}
        </MapContainer>
      </div>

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
