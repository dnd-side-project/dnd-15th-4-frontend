"use client";

import type { ReactNode } from "react";
import { useEffect } from "react";

import {
  APILoadingStatus,
  APIProvider,
  Map,
  useApiLoadingStatus,
  useMap,
} from "@vis.gl/react-google-maps";

import { useGoogleMapsAuthFailure } from "@/hooks/map/useGoogleMapsAuthFailure";
import { cn } from "@/lib/utils";

const DEMO_MAP_ID = "DEMO_MAP_ID";

export interface MeetingMapFocusLocation {
  lat: number;
  lng: number;
  // 지도 픽셀 기준으로 pin을 중심보다 위로 밀어올릴 거리(바텀시트에 가려지는 높이의 절반)
  offsetY?: number;
}

export interface MeetingMapProps {
  center: { lat: number; lng: number };
  zoom?: number;
  focusLocation?: MeetingMapFocusLocation | null;
  className?: string;
  children?: ReactNode;
}

interface MapFocusControllerProps {
  location: MeetingMapFocusLocation | null | undefined;
}

const getShiftedCenter = (
  map: google.maps.Map,
  target: google.maps.LatLngLiteral,
  offsetY: number
): google.maps.LatLngLiteral | null => {
  const projection = map.getProjection();
  const zoom = map.getZoom();
  if (!projection || zoom === undefined) return null;

  const scale = 2 ** zoom;
  const worldPoint = projection.fromLatLngToPoint(target);
  if (!worldPoint) return null;

  const shiftedPoint = new google.maps.Point(
    worldPoint.x,
    worldPoint.y + offsetY / scale
  );
  const shiftedLatLng = projection.fromPointToLatLng(shiftedPoint);
  if (!shiftedLatLng) return null;

  return { lat: shiftedLatLng.lat(), lng: shiftedLatLng.lng() };
};

const MapFocusController = ({ location }: MapFocusControllerProps) => {
  const map = useMap();

  useEffect(() => {
    if (!map || !location) return;

    const target = { lat: location.lat, lng: location.lng };
    const shiftedCenter = location.offsetY
      ? getShiftedCenter(map, target, location.offsetY)
      : null;

    map.panTo(shiftedCenter ?? target);
  }, [map, location]);

  return null;
};

const MapFallback = ({ className }: { className?: string }) => (
  <div
    className={cn(
      "bg-bg-gray flex size-full items-center justify-center",
      className
    )}
  >
    <p className="body3 text-disable">지도를 불러오지 못했어요</p>
  </div>
);

interface MapLoadGuardProps {
  className?: string;
  children: ReactNode;
}

const MapLoadGuard = ({ className, children }: MapLoadGuardProps) => {
  const status = useApiLoadingStatus();
  const hasAuthFailed = useGoogleMapsAuthFailure();
  // AUTH_FAILURE 는 현재 라이브러리 버전이 설정하지 않지만, 추후 버전이 이를
  // 설정하면서 gm_authFailure 핸들러를 덮어쓰는 경우에 대비해 함께 확인합니다.
  const hasFailed =
    hasAuthFailed ||
    status === APILoadingStatus.AUTH_FAILURE ||
    status === APILoadingStatus.FAILED;

  if (hasFailed) return <MapFallback className={className} />;

  return <>{children}</>;
};

export const MeetingMap = ({
  center,
  zoom = 15,
  focusLocation,
  className,
  children,
}: MeetingMapProps) => {
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

  if (!apiKey) return <MapFallback className={className} />;

  return (
    <APIProvider apiKey={apiKey}>
      <MapLoadGuard className={className}>
        <Map
          mapId={DEMO_MAP_ID}
          defaultCenter={center}
          defaultZoom={zoom}
          disableDefaultUI
          gestureHandling="greedy"
          className={cn("size-full", className)}
        >
          <MapFocusController location={focusLocation} />
          {children}
        </Map>
      </MapLoadGuard>
    </APIProvider>
  );
};
