"use client";

import { useEffect, useState, useCallback, useRef } from 'react';
import {
  CONSTELLATION_DESIGNS,
  CUSTOM_COLORS,
  SEEDED_VISITORS,
  resolveVisitorDesign,
} from '@/lib/constellations';
import { useStore } from '@/store/useStore';
import { useGalleryStore } from '@/store/useGalleryStore';

const LOCAL_STORAGE_KEY = 'portfolio-visitor-stars';

function readLocalVisitors() {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function mergeVisitors(serverList, localList) {
  const seen = new Set();
  const merged = [];
  const all = [...(serverList || []), ...(localList || [])];
  for (let i = 0; i < all.length; i++) {
    const item = all[i];
    if (!item || !item.id || seen.has(item.id)) continue;
    seen.add(item.id);
    merged.push(item);
  }
  return merged;
}

function ConstellationPreviewSvg({ design, size = 48 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="-1.1 -1.1 2.2 2.2"
      className="overflow-visible"
      aria-hidden="true"
    >
      {design.edges.map(([a, b], idx) => {
        const sA = design.stars[a];
        const sB = design.stars[b];
        if (!sA || !sB) return null;
        return (
          <line
            key={idx}
            x1={sA[0]}
            y1={-sA[1]}
            x2={sB[0]}
            y2={-sB[1]}
            stroke={design.color}
            strokeOpacity="0.65"
            strokeWidth="0.09"
          />
        );
      })}
      {design.stars.map(([sx, sy], idx) => (
        <circle key={idx} cx={sx} cy={-sy} r="0.14" fill={design.color} />
      ))}
    </svg>
  );
}

export default function VisitorConstellation() {
  const isReducedMotion = useStore((s) => s.isReducedMotion);
  const isHydrated = useStore((s) => s.isHydrated);

  const visitors = useGalleryStore((s) => s.visitors);
  const setVisitors = useGalleryStore((s) => s.setVisitors);
  const selectedVisitorId = useGalleryStore((s) => s.selectedVisitorId);
  const setSelectedVisitorId = useGalleryStore((s) => s.setSelectedVisitorId);
  const hoveredVisitorId = useGalleryStore((s) => s.hoveredVisitorId);
  const setHoveredVisitorId = useGalleryStore((s) => s.setHoveredVisitorId);
  const setConstellationVisible = useGalleryStore((s) => s.setConstellationVisible);

  // Form & design rotator state (16 presets + 'custom')
  const [name, setName] = useState('');
  const [note, setNote] = useState('');
  const [designIndex, setDesignIndex] = useState(0);
  const [customStars, setCustomStars] = useState([]);
  const [customColor, setCustomColor] = useState(CUSTOM_COLORS[0]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const sectionRef = useRef(null);

  const totalChoices = CONSTELLATION_DESIGNS.length + 1; // +1 for 'custom'
  const isCustomMode = designIndex === CONSTELLATION_DESIGNS.length;
  const currentPreset = isCustomMode
    ? {
        id: 'custom',
        name: 'Create Your Own',
        subtitle: `${customStars.length}/12 stars`,
        color: customColor,
        stars: customStars,
        edges: customStars.slice(0, -1).map((_, i) => [i, i + 1]),
      }
    : CONSTELLATION_DESIGNS[designIndex];

  const prevDesign = () => {
    setDesignIndex((i) => (i - 1 + totalChoices) % totalChoices);
  };
  const nextDesign = () => {
    setDesignIndex((i) => (i + 1) % totalChoices);
  };

  // Track if #connect-the-stars is in viewport via scroll/resize (immune to Fast Refresh)
  useEffect(() => {
    const checkVisibility = () => {
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const visible = rect.top < window.innerHeight && rect.bottom > 0;
      if (useGalleryStore.getState().isConstellationVisible !== visible) {
        setConstellationVisible(visible);
      }
    };

    checkVisibility();
    window.addEventListener('scroll', checkVisibility, { passive: true });
    window.addEventListener('resize', checkVisibility, { passive: true });
    return () => {
      window.removeEventListener('scroll', checkVisibility);
      window.removeEventListener('resize', checkVisibility);
      setConstellationVisible(false);
    };
  }, [setConstellationVisible]);

  // Hydrate visitors from /api/visitors + localStorage
  useEffect(() => {
    let active = true;

    fetch('/api/visitors')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active) return;
        const local = readLocalVisitors();
        const base = data && Array.isArray(data.visitors) ? data.visitors : SEEDED_VISITORS;
        setVisitors(mergeVisitors(base, local));
      })
      .catch(() => {
        if (!active) return;
        const local = readLocalVisitors();
        if (local.length > 0) {
          setVisitors(mergeVisitors(SEEDED_VISITORS, local));
        }
      });

    return () => {
      active = false;
    };
  }, [setVisitors]);

  const handleCustomCanvasClick = (e) => {
    if (customStars.length >= 12) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = Number((((e.clientX - rect.left) / rect.width) * 2 - 1).toFixed(2));
    const ny = Number((-(((e.clientY - rect.top) / rect.height) * 2 - 1)).toFixed(2));
    setCustomStars((prev) => [...prev, [nx, ny]]);
  };

  const handleSubmit = useCallback(
    async (e) => {
      e.preventDefault();
      setErrorMsg('');
      setSuccessMsg('');

      const trimmedName = name.trim();
      const trimmedNote = note.trim();
      if (!trimmedName) {
        setErrorMsg('Please enter your name or handle.');
        return;
      }

      if (isCustomMode && customStars.length < 2) {
        setErrorMsg('Click the star pad to place at least 2 stars.');
        return;
      }

      const clientRequestId =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `req-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

      const payload = isCustomMode
        ? {
            clientRequestId,
            name: trimmedName,
            designId: 'custom',
            note: trimmedNote,
            customStars,
            customEdges: customStars.slice(0, -1).map((_, idx) => [idx, idx + 1]),
            customColor,
          }
        : {
            clientRequestId,
            name: trimmedName,
            designId: currentPreset.id,
            note: trimmedNote,
          };

      setIsSubmitting(true);
      try {
        const res = await fetch('/api/visitors', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });

        const data = await res.json();
        if (!res.ok) {
          setErrorMsg(data.error || 'Could not add your star.');
          return;
        }

        const created = data.visitor;
        const local = readLocalVisitors();
        const nextLocal = [...local, created].slice(-20);
        try {
          window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(nextLocal));
        } catch {
          // Ignore storage quota errors
        }

        setVisitors(mergeVisitors(data.visitors, nextLocal));
        setSelectedVisitorId(created.id);
        setName('');
        setNote('');
        if (isCustomMode) setCustomStars([]);
        setSuccessMsg(`"${resolveVisitorDesign(created).name}" joined the sky.`);
      } catch {
        setErrorMsg('Network unavailable. Please try again when connected.');
      } finally {
        setIsSubmitting(false);
      }
    },
    [
      name,
      note,
      isCustomMode,
      customStars,
      customColor,
      currentPreset.id,
      setVisitors,
      setSelectedVisitorId,
    ]
  );

  const showOpenWebGLSky = isHydrated && !isReducedMotion;
  const activeHoverVisitor = hoveredVisitorId
    ? visitors.find((v) => v.id === hoveredVisitorId)
    : null;
  const activeHoverDesign = activeHoverVisitor ? resolveVisitorDesign(activeHoverVisitor) : null;

  return (
    <section
      id="connect-the-stars"
      ref={sectionRef}
      className="pt-24 mt-20 border-t border-card-border/50 scroll-reveal relative"
      data-hud-target="CONNECT_THE_STARS"
    >
      <div className="mb-4 relative z-10">
        <h2 className="text-3xl md:text-4xl font-bold text-white mb-3 font-fira tracking-tight">
          Connect the Stars
        </h2>
        <p className="text-sm md:text-base italic text-accent-primary/85 mb-2 max-w-2xl">
          &ldquo;While reaching for the stars, we can sometimes miss the constellations already around us.&rdquo;
        </p>
        <p className="text-text-muted max-w-xl text-sm">
          {showOpenWebGLSky
            ? 'Hover any constellation to reveal its nameplate, or click and drag to move constellations across the sky.'
            : 'Hover or tap any constellation in the sky to reveal its nameplate, or add your own below.'}
        </p>
      </div>

      {/* Open Sky Stage (No Box; Hovering Nameplate clipped inside sky stage below heading) */}
      {showOpenWebGLSky ? (
        <div
          data-constellation-sky-stage
          className="relative w-full h-[380px] md:h-[440px] overflow-hidden pointer-events-none z-[5]"
        >
          <div
            data-constellation-hover-label
            style={{ opacity: 0 }}
            className="absolute top-0 left-0 px-3.5 py-2 bg-[#0d1117]/60 backdrop-blur-md border border-white/20 rounded-sm text-xs font-mono tracking-wider whitespace-nowrap shadow-xl transition-opacity duration-200 pointer-events-none"
          >
            {activeHoverVisitor && activeHoverDesign && (
              <>
                <span className="inline-flex items-center gap-2 text-white">
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: activeHoverDesign.color }}
                  />
                  <span>{activeHoverVisitor.name}</span>
                  <span className="text-text-muted font-normal">· {activeHoverDesign.name}</span>
                </span>
                {activeHoverVisitor.note && (
                  <span className="block text-[11px] font-sans font-normal text-text-main/85 mt-0.5 max-w-[220px] truncate">
                    {activeHoverVisitor.note}
                  </span>
                )}
              </>
            )}
          </div>
        </div>
      ) : (
        <div className="w-full py-8 grid grid-cols-2 sm:grid-cols-4 gap-5">
          {visitors.map((v) => {
            const d = resolveVisitorDesign(v);
            const isSel = v.id === selectedVisitorId || v.id === hoveredVisitorId;
            return (
              <button
                key={v.id}
                type="button"
                onMouseEnter={() => setHoveredVisitorId(v.id)}
                onMouseLeave={() => setHoveredVisitorId(null)}
                onClick={() => setSelectedVisitorId(v.id)}
                className="relative flex flex-col items-center justify-center p-4 rounded-sm transition-transform hover:-translate-y-1 cursor-pointer group"
              >
                <ConstellationPreviewSvg design={d} size={64} />
                {isSel && (
                  <div className="mt-2 px-3 py-1.5 bg-[#0d1117]/65 backdrop-blur-md border border-white/20 rounded-sm text-xs font-mono tracking-wider shadow-xl text-center">
                    <div className="text-white">{v.name}</div>
                    {v.note && (
                      <div className="text-[11px] font-sans text-text-main/80 mt-0.5 max-w-[160px] truncate">
                        {v.note}
                      </div>
                    )}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Add Your Star Panel — Below the Sky */}
      <form
        onSubmit={handleSubmit}
        className="mt-4 bg-[#0d1117]/75 backdrop-blur-md border border-white/10 rounded-sm p-6 md:p-8"
      >
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          {/* Rotator with Arrow Pointers (< / >) + Optional Custom Draw Pad */}
          <div className="md:col-span-5 flex flex-col items-center justify-center bg-[#090d13]/80 border border-white/10 rounded-sm p-5">
            <div className="flex items-center justify-between w-full gap-3">
              <button
                type="button"
                onClick={prevDesign}
                aria-label="Previous constellation design"
                className="w-10 h-10 flex items-center justify-center rounded-sm bg-white/5 border border-white/10 text-text-main hover:text-white hover:border-accent-primary/60 transition-colors cursor-pointer shrink-0"
              >
                <i className="fa-solid fa-chevron-left" aria-hidden="true"></i>
              </button>

              <div className="flex flex-col items-center text-center min-w-0">
                {isCustomMode ? (
                  <div
                    onClick={handleCustomCanvasClick}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Backspace' || e.key === 'Delete') {
                        setCustomStars((prev) => prev.slice(0, -1));
                      }
                    }}
                    title="Click to place stars"
                    className="w-28 h-28 rounded-sm border border-dashed border-accent-primary/50 bg-[#05080d] flex items-center justify-center cursor-crosshair relative"
                  >
                    {customStars.length === 0 ? (
                      <span className="text-[11px] font-mono text-text-muted px-2">
                        Click to place stars
                      </span>
                    ) : (
                      <ConstellationPreviewSvg design={currentPreset} size={96} />
                    )}
                  </div>
                ) : (
                  <div className="h-24 flex items-center justify-center">
                    <ConstellationPreviewSvg design={currentPreset} size={76} />
                  </div>
                )}

                <div className="mt-2">
                  <div className="text-sm font-mono font-semibold text-white">
                    {currentPreset.name}
                  </div>
                  <div className="text-xs font-mono text-text-muted">
                    {currentPreset.subtitle} · {designIndex + 1}/{totalChoices}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={nextDesign}
                aria-label="Next constellation design"
                className="w-10 h-10 flex items-center justify-center rounded-sm bg-white/5 border border-white/10 text-text-main hover:text-white hover:border-accent-primary/60 transition-colors cursor-pointer shrink-0"
              >
                <i className="fa-solid fa-chevron-right" aria-hidden="true"></i>
              </button>
            </div>

            {isCustomMode && (
              <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                {CUSTOM_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCustomColor(c)}
                    aria-label={`Select color ${c}`}
                    className={`w-4 h-4 rounded-full border cursor-pointer ${
                      customColor === c ? 'border-white scale-125' : 'border-transparent opacity-70'
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
                {customStars.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setCustomStars([])}
                    className="ml-2 text-[11px] font-mono text-text-muted hover:text-white underline cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Name, Note, and Submit */}
          <div className="md:col-span-7 flex flex-col gap-4">
            <div>
              <h3 className="text-lg font-bold text-white font-fira">Add Your Star</h3>
              <p className="text-xs text-text-muted">
                Use the arrows to rotate through 16 constellations or draw your own.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="visitor-name"
                  className="block text-xs font-mono uppercase tracking-wider text-accent-primary/80 mb-1.5"
                >
                  Name or Handle
                </label>
                <input
                  id="visitor-name"
                  type="text"
                  maxLength={24}
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Alex @ UIUC"
                  className="w-full bg-[#0d1117]/90 border border-white/15 rounded-sm px-3.5 py-2.5 text-sm text-white placeholder:text-text-muted/60 focus:outline-none focus:border-accent-primary"
                />
              </div>

              <div>
                <label
                  htmlFor="visitor-note"
                  className="block text-xs font-mono uppercase tracking-wider text-text-muted mb-1.5"
                >
                  Short Note <span className="lowercase">(optional)</span>
                </label>
                <input
                  id="visitor-note"
                  type="text"
                  maxLength={60}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="e.g. Loved the exoplanet paper!"
                  className="w-full bg-[#0d1117]/90 border border-white/15 rounded-sm px-3.5 py-2.5 text-sm text-white placeholder:text-text-muted/60 focus:outline-none focus:border-accent-primary"
                />
              </div>
            </div>

            {errorMsg && (
              <p role="alert" className="text-xs text-[#ff6b6b] font-mono">
                {errorMsg}
              </p>
            )}
            {successMsg && (
              <p role="status" className="text-xs text-accent-green font-mono flex items-center gap-1.5">
                <i className="fa-solid fa-circle-check" aria-hidden="true"></i>
                <span>{successMsg}</span>
              </p>
            )}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full sm:w-auto bg-text-bold text-bg-color py-2.5 px-8 rounded-md font-semibold text-sm transition-all duration-150 hover:-translate-y-0.5 active:scale-[0.97] hover:shadow-glow disabled:opacity-50 cursor-pointer"
              >
                {isSubmitting ? 'Launching Signal...' : 'Launch Constellation'}
              </button>
            </div>
          </div>
        </div>
      </form>
    </section>
  );
}
