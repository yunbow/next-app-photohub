"use client";

import { useEffect, useRef } from "react";

interface Photo {
  id: string;
  latitude: number;
  longitude: number;
  thumbnailUrl: string | null;
  caption: string | null;
}

interface PhotoMapProps {
  photos: Photo[];
  center?: { lat: number; lng: number };
  zoom?: number;
  onPhotoClick?: (photoId: string) => void;
}

export function PhotoMap({ photos, center, zoom = 10, onPhotoClick: _onPhotoClick }: PhotoMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!mapRef.current) return;

    // Leaflet を使用する場合の実装例
    // 実際の実装では Leaflet や Google Maps API を使用
    const mapElement = mapRef.current;
    mapElement.innerHTML = `
      <div style="width: 100%; height: 100%; background: #e5e7eb; display: flex; align-items: center; justify-content: center; border-radius: 8px;">
        <div style="text-align: center; color: #6b7280;">
          <p style="font-size: 18px; margin-bottom: 8px;">地図表示</p>
          <p style="font-size: 14px;">${photos.length}件の写真</p>
          <p style="font-size: 12px; margin-top: 8px;">※地図ライブラリ（Leaflet等）の統合が必要です</p>
        </div>
      </div>
    `;

    // クリーンアップ
    return () => {
      mapElement.innerHTML = "";
    };
  }, [photos, center, zoom]);

  return (
    <div
      ref={mapRef}
      className="w-full h-[400px] rounded-lg overflow-hidden"
      role="region"
      aria-label="写真の位置情報マップ"
    />
  );
}
