"use client";

import { useEffect } from 'react';
import { useStore } from '@/store/useStore';

function detectAutoReason() {
  if (typeof window === 'undefined') return null;

  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return 'os-reduced-motion';
  }

  const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  if (conn) {
    if (conn.saveData) return 'save-data';
    if (
      conn.effectiveType === 'slow-2g' ||
      conn.effectiveType === '2g' ||
      conn.effectiveType === '3g'
    ) {
      return 'slow-network';
    }
    if ((typeof conn.downlink === 'number' && conn.downlink > 0 && conn.downlink < 1.5) ||
        (typeof conn.rtt === 'number' && conn.rtt > 300)) {
      return 'slow-network';
    }
  }

  // Fallback for browsers without Network Information API (e.g., iPadOS / iOS Safari):
  // check initial navigation timing if already available.
  if (typeof performance !== 'undefined' && performance.getEntriesByType) {
    const navEntries = performance.getEntriesByType('navigation');
    if (navEntries && navEntries.length > 0) {
      const nav = navEntries[0];
      const responseTime = nav.responseEnd - nav.fetchStart;
      if (responseTime > 2500) {
        return 'slow-network';
      }
    }
  }

  return null;
}

export default function PerformanceWatcher() {
  const hydrateMotionMode = useStore((s) => s.hydrateMotionMode);
  const setAutoReduced = useStore((s) => s.setAutoReduced);

  useEffect(() => {
    hydrateMotionMode();

    const evaluate = () => {
      const reason = detectAutoReason();
      setAutoReduced(reason);
    };

    evaluate();

    const mql = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    if (mql) {
      mql.addEventListener('change', evaluate);
    }

    const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    if (conn && conn.addEventListener) {
      conn.addEventListener('change', evaluate);
    }

    return () => {
      if (mql) mql.removeEventListener('change', evaluate);
      if (conn && conn.removeEventListener) conn.removeEventListener('change', evaluate);
    };
  }, [hydrateMotionMode, setAutoReduced]);

  return null;
}
