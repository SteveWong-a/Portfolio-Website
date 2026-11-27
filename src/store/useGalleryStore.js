import { create } from 'zustand';
import { SEEDED_VISITORS } from '@/lib/constellations';

export const useGalleryStore = create((set) => ({
  activeProjectIndex: null,
  activeShape: 'DEFAULT_FIELD',
  isIntroFinished: false,
  isGravityEnabled: false,
  setActiveProject: (index, shape) => set({ activeProjectIndex: index, activeShape: shape }),
  setIntroFinished: (finished) => set({ isIntroFinished: finished }),
  setGravity: (enabled) => set({ isGravityEnabled: enabled }),

  // Connect the Stars (Visitor Constellation) shared state
  visitors: SEEDED_VISITORS,
  selectedVisitorId: SEEDED_VISITORS[0].id,
  hoveredVisitorId: null,
  isConstellationVisible: false,
  setVisitors: (visitors) => set({ visitors }),
  setSelectedVisitorId: (id) => set({ selectedVisitorId: id }),
  setHoveredVisitorId: (id) => set({ hoveredVisitorId: id }),
  setConstellationVisible: (visible) => set({ isConstellationVisible: visible }),
}));
