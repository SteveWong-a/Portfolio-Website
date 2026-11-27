import { create } from 'zustand';

const STORAGE_KEY = 'portfolio-motion-mode';

function readStoredMode() {
  if (typeof window === 'undefined') return 'auto';
  try {
    const val = window.localStorage.getItem(STORAGE_KEY);
    if (val === 'auto' || val === 'reduced' || val === 'full') return val;
  } catch {
    // Ignore storage errors (e.g., private browsing)
  }
  return 'auto';
}

export const useStore = create((set, get) => ({
  isPanelOpen: false,
  setPanelOpen: (isOpen) => set({ isPanelOpen: isOpen }),
  isHudActive: false,
  toggleHud: () => set((state) => ({ isHudActive: !state.isHudActive })),

  // 'auto' | 'reduced' | 'full'
  motionMode: 'auto',
  isReducedMotion: false,
  autoReason: null, // null | 'slow-network' | 'save-data' | 'os-reduced-motion' | 'load-timeout' | 'webgl-unavailable'
  isHydrated: false,

  hydrateMotionMode: () => {
    const stored = readStoredMode();
    set({
      motionMode: stored,
      isReducedMotion: stored === 'reduced',
      isHydrated: true,
    });
  },

  setMotionMode: (mode) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, mode);
    } catch {
      // Ignore storage errors
    }
    set((state) => ({
      motionMode: mode,
      isReducedMotion:
        mode === 'reduced' ? true : mode === 'full' ? false : state.autoReason !== null,
    }));
  },

  cycleMotionMode: () => {
    const current = get().motionMode;
    const next = current === 'auto' ? 'reduced' : current === 'reduced' ? 'full' : 'auto';
    get().setMotionMode(next);
  },

  setAutoReduced: (reason) => {
    set((state) => {
      if (state.motionMode !== 'auto') {
        return { autoReason: reason };
      }
      return {
        autoReason: reason,
        isReducedMotion: reason !== null,
      };
    });
  },
}));
