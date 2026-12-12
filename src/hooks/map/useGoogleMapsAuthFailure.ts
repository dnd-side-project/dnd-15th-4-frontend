"use client";

import { useSyncExternalStore } from "react";

declare global {
  interface Window {
    // 인증 실패 시 Maps JavaScript API가 호출하는 전역 콜백입니다.
    gm_authFailure?: () => void;
  }
}

let hasAuthFailed = false;
let isHandlerRegistered = false;
const listeners = new Set<() => void>();

const handleAuthFailure = () => {
  hasAuthFailed = true;
  for (const listener of listeners) listener();
};

const registerAuthFailureHandler = () => {
  if (isHandlerRegistered || typeof window === "undefined") return;

  isHandlerRegistered = true;
  // 다른 곳에서 등록한 핸들러가 있으면 함께 호출합니다.
  const previousHandler = window.gm_authFailure;
  window.gm_authFailure = () => {
    previousHandler?.();
    handleAuthFailure();
  };
};

const subscribe = (listener: () => void) => {
  registerAuthFailureHandler();
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
};

const getSnapshot = () => hasAuthFailed;
const getServerSnapshot = () => false;

/**
 * 구글 지도 인증 실패(잘못된 키, 리퍼러 차단 등) 여부를 구독합니다.
 *
 * Maps JavaScript API는 스크립트를 로드한 뒤에 키를 검증하므로, 인증에 실패해도
 * 스크립트 로드 자체는 성공합니다. 따라서 라이브러리의 로딩 상태만으로는
 * 인증 실패를 알 수 없고, 전역 콜백 gm_authFailure로만 감지할 수 있습니다.
 */
export const useGoogleMapsAuthFailure = () =>
  useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
