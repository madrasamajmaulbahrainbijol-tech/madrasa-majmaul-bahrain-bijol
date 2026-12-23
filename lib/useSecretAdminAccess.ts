"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

type UseSecretAdminOptions = {
  targetPath?: string;
  requiredTaps?: number;
  longPressMs?: number;
  tapWindowMs?: number;
  onSingleTap?: () => void;
};

/**
 * Invisible multi-tap (default 5 rapid taps) + stationary long-press (default 1.5s)
 * gesture handler for opening the Admin login screen inside the installed PWA.
 */
export function useSecretAdminAccess({
  targetPath = "/admin",
  requiredTaps = 5,
  longPressMs = 1500,
  tapWindowMs = 2500,
  onSingleTap,
}: UseSecretAdminOptions = {}) {
  const router = useRouter();
  const tapCount = useRef(0);
  const tapResetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const singleTapTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const holdTriggered = useRef(false);
  const startPoint = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    return () => {
      if (tapResetTimer.current) clearTimeout(tapResetTimer.current);
      if (singleTapTimer.current) clearTimeout(singleTapTimer.current);
      if (holdTimer.current) clearTimeout(holdTimer.current);
    };
  }, []);

  function clearAllTimers() {
    if (tapResetTimer.current) {
      clearTimeout(tapResetTimer.current);
      tapResetTimer.current = null;
    }
    if (singleTapTimer.current) {
      clearTimeout(singleTapTimer.current);
      singleTapTimer.current = null;
    }
    if (holdTimer.current) {
      clearTimeout(holdTimer.current);
      holdTimer.current = null;
    }
  }

  function openAdminPortal() {
    clearAllTimers();
    tapCount.current = 0;
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      navigator.vibrate(35);
    }
    router.push(targetPath);
  }

  function cancelHold() {
    if (holdTimer.current) {
      clearTimeout(holdTimer.current);
      holdTimer.current = null;
    }
    startPoint.current = null;
  }

  const triggerProps = {
    onPointerDown: (e: React.PointerEvent<HTMLElement>) => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      holdTriggered.current = false;
      startPoint.current = { x: e.clientX, y: e.clientY };
      if (holdTimer.current) clearTimeout(holdTimer.current);
      holdTimer.current = setTimeout(() => {
        holdTriggered.current = true;
        startPoint.current = null;
        openAdminPortal();
      }, longPressMs);
    },
    onPointerMove: (e: React.PointerEvent<HTMLElement>) => {
      if (!startPoint.current || !holdTimer.current) return;
      const distance = Math.hypot(
        e.clientX - startPoint.current.x,
        e.clientY - startPoint.current.y
      );
      if (distance > 14) {
        cancelHold();
      }
    },
    onPointerUp: cancelHold,
    onPointerCancel: cancelHold,
    onPointerLeave: cancelHold,
    onContextMenu: (e: React.MouseEvent<HTMLElement>) => {
      e.preventDefault();
    },
    onClick: (e: React.MouseEvent<HTMLElement>) => {
      if (holdTriggered.current) {
        e.preventDefault();
        holdTriggered.current = false;
        return;
      }

      if (onSingleTap) {
        e.preventDefault();
      }

      tapCount.current += 1;
      if (tapResetTimer.current) clearTimeout(tapResetTimer.current);
      if (singleTapTimer.current) {
        clearTimeout(singleTapTimer.current);
        singleTapTimer.current = null;
      }

      if (tapCount.current >= requiredTaps) {
        openAdminPortal();
        return;
      }

      if (tapCount.current === 1 && onSingleTap) {
        singleTapTimer.current = setTimeout(() => {
          singleTapTimer.current = null;
          if (tapCount.current === 1) {
            tapCount.current = 0;
            onSingleTap();
          }
        }, 320);
      }

      tapResetTimer.current = setTimeout(() => {
        tapCount.current = 0;
      }, tapWindowMs);
    },
    style: {
      WebkitTouchCallout: "none",
      WebkitUserSelect: "none",
    } as React.CSSProperties,
  };

  return triggerProps;
}
